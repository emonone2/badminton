import { Vector3, Quaternion } from 'three'
import { sweetSpot } from './racket.js'
import { limit } from './sport.js'

const down = new Vector3(0, -1, 0),
  up = new Vector3(0, 1, 0)
const shoulder = new Vector3(),
  wrist = new Vector3(),
  pole = new Vector3(),
  upper = new Vector3(),
  lower = new Vector3()
const inverse = new Quaternion(),
  goal = new Quaternion(),
  orientation = new Quaternion()
const impact = new Vector3(),
  shaft = new Vector3(),
  target = new Vector3(),
  offset = new Vector3()
const ease = (x) => {
  const u = limit(x, 0, 1)
  return u * u * (3 - 2 * u)
}

// Solve in world coordinates, then rotate the upper arm in the torso frame
// and the forearm in the upper arm's frame. The pole keeps elbows outwards.
function reach({ arm, elbow, hand }, point, side, weight, high) {
  arm.getWorldPosition(shoulder)
  arm.parent.getWorldQuaternion(inverse).invert()
  const a = -elbow.position.y,
    b = -hand.position.y
  wrist.subVectors(point, shoulder)
  const d = limit(wrist.length(), 0.045, a + b - 0.001)
  wrist.normalize()
  pole.set(side, high ? 0.18 : -0.84, side * 0.43)
  pole.addScaledVector(wrist, -pole.dot(wrist)).normalize()
  const x = (a * a - b * b + d * d) / (2 * d)
  upper
    .copy(wrist)
    .multiplyScalar(x)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - x * x)))
  lower.copy(wrist).multiplyScalar(d).sub(upper)
  goal.setFromUnitVectors(down, upper.normalize()).premultiply(inverse)
  arm.quaternion.slerp(goal, weight)
  lower.applyQuaternion(inverse).applyQuaternion(goal.invert())
  elbow.quaternion.slerp(goal.setFromUnitVectors(down, lower.normalize()), weight)
}

export function poseArms(avatar, p, t, preview, serving, run, swing, dive, hit, load) {
  const { arms, bat, root } = avatar
  const s = p.side,
    age = p.hitAge
  const high = p.reach > 1.63,
    back = p.lean < 0
  const follow = ease(age / (p.powerHit ? 0.245 : 0.31))
  const through = hit ? follow * (1 - ease((age - 0.24) / 0.32)) : 0
  const bounce = Math.sin(t * 2.4 + avatar.base.number) * 0.035
  const jump = limit(p.jump * 2.1, 0, 1)
  for (let j = 0; j < 2; j++) {
    const dir = j ? 1 : -1
    const { arm, elbow, hand } = arms[j]
    const pump = swing * dir * run * p.vz * s
    let lift = (j ? 0.34 : 0.25) - pump * 0.109 + bounce,
      wide = (j ? 0.39 : 0.24) + Math.abs(p.vx) * 0.043,
      flex = j ? 1.26 : 0.93
    arm.position.y = 0.483 + 0.01 * run * Math.cos(p.step) * dir
    if (preview) {
      lift = (j ? 0.19 : 0.06) + bounce
      wide = j ? 0.46 : 0.18
      flex = j ? 1.15 : 0.29
    } else if (j) {
      // Cock the elbow behind the shoulder, then accelerate across the chest.
      lift += load * 1.85
      wide += load * 0.47
      flex += load * 0.24
      if (hit) {
        const blend = p.approach ?? 1 - ease((age - 0.24) / 0.32)
        lift += ((high ? 2.58 : 1.11) + (high ? -1.47 : 0.49) * follow - lift) * blend
        wide += ((back ? -0.68 : 0.6) + (back ? 1.14 : -1.39) * follow - wide) * blend
        flex += (0.17 + 0.72 * follow - flex) * blend
      }
      if (dive) {
        lift += dive * (1.25 - lift)
        flex += dive * (0.15 - flex)
      }
      arm.position.y += 0.052 * (load * 0.66 + hit * (high ? 1 : 0))
    } else {
      lift += (0.8 * jump + load * 0.85) * (1 - hit)
      wide += jump * 0.38 + load * 0.12 + through * 0.16
      flex -= load * 0.45
    }
    if (p.mood > 0) {
      wide = 0.48
      lift = 2.48 + 0.26 * Math.sin(8 * t + dir * 0.55)
      flex = 0.49
    }
    if (p.mood < 0) {
      lift = -0.08
      wide = 0.16
      flex = 0.24
    }
    arm.rotation.set(lift, 0, dir * wide, 'XZY')
    elbow.rotation.set(flex, 0, 0)
    hand.rotation.set(0, j ? 0.12 * through : 0, j ? -0.13 * load : 0.06)
  }
  if (serving) reach(arms[0], target.set(p.x - 0.23 * s, 1.084, p.z - 0.32 * s), -s, 1, false)
  const right = arms[1]
  root.getWorldQuaternion(orientation)
  const contactWeight = p.approach ?? (hit ? 1 - ease(age / (p.powerHit ? 0.158 : 0.2)) : 0)
  if (contactWeight > 0) {
    right.arm.getWorldPosition(shoulder)
    impact
      .set(p.hitX, p.reach + p.jump, p.hitZ)
      .applyQuaternion(orientation)
      .add(root.position)
    // A slightly angled wrist allows the string bed to meet a close shot
    // without driving the handle into the shoulder.
    shaft.subVectors(impact, shoulder)
    const dist = shaft.length()
    const bend = limit((1.11 - dist) * 1.15, 0, 0.81)
    shaft.normalize()
    offset.set(-s * 0.68, high ? 0.23 : 0.58, -s * 0.69)
    offset.addScaledVector(shaft, -offset.dot(shaft)).normalize()
    shaft.addScaledVector(offset, bend).normalize()
    target.copy(impact).addScaledVector(shaft, -sweetSpot)
    reach(right, target, s, contactWeight, high)
  }
  // Convert the desired racket axis into the hand frame, including the
  // wrist snap after contact and the return to a ready grip.
  const hand = right.hand
  hand.getWorldQuaternion(inverse).invert()
  target.set(preview ? -0.055 : 0.31 + bounce, 1, preview ? -0.048 : -0.42)
  if (load) target.lerp(offset.set(0.29, 0.6, 0.84), load)
  if (serving) target.set(0.42, -0.72, -0.46)
  if (through) target.lerp(offset.set(back ? 0.87 : -0.87, high ? -0.56 : 0.39, -0.73), through)
  if (dive || p.mood < 0) target.set(0.38, -0.81, -0.63)
  target.normalize().applyQuaternion(orientation)
  if (contactWeight) {
    hand.localToWorld(offset.copy(bat.position))
    shaft.subVectors(impact, offset).normalize()
    target.lerp(shaft, contactWeight).normalize()
  }
  // Use a consistent court-relative frame for both players.
  target.applyQuaternion(goal.copy(orientation).invert())
  bat.quaternion.copy(inverse).multiply(orientation).multiply(goal.setFromUnitVectors(up, target))
  bat.rotateY((preview ? 0.16 : 0.24) + 0.36 * load - 0.63 * through)
}
