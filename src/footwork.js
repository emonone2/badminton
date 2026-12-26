import { Vector3, Quaternion } from 'three'
import { limit, strideLength } from './sport.js'

// A cycle has two contacts. The stance foot travels back by the distance
// the hips advance, then lifts and recovers for the next step.
export function footfall(step, index, speed) {
  const phase = (step / (2 * Math.PI) + index * 0.5) % 1
  const drive = limit(speed / 5, 0, 1)
  const stance = 0.54 - 0.25 * drive
  const length = strideLength(speed) * stance
  const recovery = limit((phase - stance) / (1 - stance), 0, 1)
  const lift = Math.sin(Math.PI * recovery)
  const travel = phase < stance ? 1 - (2 * phase) / stance : 2 * recovery * recovery * (3 - 2 * recovery) - 1
  return { travel: travel * length, lift }
}

const down = new Vector3(0, -1, 0)
const line = new Vector3(),
  goal = new Vector3(),
  bend = new Vector3()
const thigh = new Vector3(),
  shin = new Vector3(),
  undo = new Quaternion()

// Solve the hip and knee rotations in pelvis space using the actual GLB
// bone lengths. Maintain the shoe's world pitch while the hips lean.
export function plantLeg(hips, { leg, knee, shoe }, index, p, speed) {
  const side = index ? 1 : -1
  const { travel, lift } = footfall(p.step, index, speed)
  const stride = limit(speed / 1.18, 0, 1)
  const across = (p.side * p.vx) / Math.max(speed, 0.01)
  const forward = (p.side * p.vz) / Math.max(speed, 0.01)
  const step = travel * stride
  // A fast recovery folds the heel behind the hip. Shorten the lateral
  // stride on crossovers to keep the ankles from passing through each other.
  const height = lift * stride * (0.071 + 0.135 * limit(speed / 5.6, 0, 1))
  const width = 0.183 + Math.abs(across) * 0.052 + Math.abs(p.tiltX || 0) * 0.04
  const lateral = Math.max(0.074, width + side * across * step * 0.72)
  const heel = -forward * lift * 0.12 * stride
  goal.set(side * lateral, 0.092 + height - hips.position.y, -0.033 + forward * step + heel)
  undo.copy(hips.quaternion).invert()
  const upper = -knee.position.y,
    lower = -shoe.position.y
  // Keep the sole on the ground at full extension by shortening the
  // horizontal reach instead of shortening the entire IK vector.
  line.copy(leg.position).applyQuaternion(hips.quaternion)
  line.subVectors(goal, line)
  const reach = Math.sqrt(Math.max(0, (upper + lower - 0.002) ** 2 - line.y ** 2))
  const alongGround = Math.hypot(line.x, line.z)
  if (alongGround > reach) {
    line.x *= reach / alongGround
    line.z *= reach / alongGround
  }
  line.applyQuaternion(undo)
  const length = limit(line.length(), Math.abs(upper - lower) + 0.001, upper + lower - 0.002)
  line.normalize()
  bend.set(0.22 * side + 0.38 * across, 0, -1)
  bend.addScaledVector(line, -bend.dot(line)).normalize()
  const along = (upper * upper - lower * lower + length * length) / (2 * length)
  thigh
    .copy(line)
    .multiplyScalar(along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - along * along)))
  shin.copy(line).multiplyScalar(length).sub(thigh)
  leg.quaternion.setFromUnitVectors(down, thigh.normalize())
  undo.copy(leg.quaternion).invert()
  knee.quaternion.setFromUnitVectors(down, shin.normalize().applyQuaternion(undo))
  shoe.rotation.set(-height * 1.45, -0.11 * side - 0.27 * across, 0)
  undo.copy(hips.quaternion).multiply(leg.quaternion).multiply(knee.quaternion).invert()
  shoe.quaternion.premultiply(undo)
}
