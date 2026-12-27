import { Vector3, Quaternion, Euler } from 'three'
import { limit } from './sport.js'
import { pointDelay, replayDuration } from './replay.js'

// All timing is relative to the scoring event, including the extra time
// before a winning smash replay ends. The match clock freezes on pause.
export const cheerDelay = 0.09
function ease(t) {
  const x = limit(t, 0, 1)
  return x * x * (3 - 2 * x)
}
export function celebration(game, delay) {
  if (game.phase !== 'point' && !game.replaying) return { rise: 0, lean: 0, cheer: 0, time: 0 }
  const remaining = game.timer + delay
  const replay = game.replaying || game.timer > pointDelay || (game.reason === 'in' && game.replay?.flight)
  const time = pointDelay + (replay ? replayDuration : 0) - remaining
  // Shift the centre of mass over the feet first, extend the legs, then
  // reverse the transfer before sitting back down.
  const rise = ease((time - 0.1) / 0.44) * ease((remaining - 0.29) / 0.49)
  const lean = Math.sin(Math.PI * ease(time / 0.48)) + Math.sin(Math.PI * ease((remaining - 0.28) / 0.52))
  const cheer = ease(time / 0.32) * ease((remaining - 0.35) / 0.43)
  return { rise, lean, cheer, time }
}

// Solve the hip and knee angles around a fixed ankle. The shoe cancels
// the two rotations so its sole stays flat while the pelvis moves.
export function standLeg({ leg, knee, shoe }, side, hips, footZ) {
  const a = -knee.position.y,
    b = -shoe.position.y
  const down = hips.position.y + leg.position.y - 0.091
  const wide = 0.061 * side - hips.position.x,
    forward = hips.position.z - footZ
  const vertical = Math.hypot(down, wide)
  const d = Math.hypot(vertical, forward)
  const thigh = Math.atan2(forward, vertical) + Math.acos(limit((d * d + a * a - b * b) / (2 * d * a), -1, 1))
  const bend = -Math.acos(limit((d * d - a * a - b * b) / (2 * a * b), -1, 1))
  const roll = Math.atan2(wide, down)
  leg.rotation.set(thigh, 0, roll, 'ZXY')
  knee.rotation.x = bend
  shoe.rotation.set(-thigh - bend, -0.09 * side, -roll, 'XZY')
}

// Critically damped tracking. An abrupt change of direction after a smash
// shouldn't snap a spectator's neck or make it overshoot the shuttle.
export function track(state, target, dt, frequency) {
  if (dt <= 0) return state.angle
  const error = state.angle - target
  const v = state.speed + frequency * error
  const decay = Math.exp(-frequency * dt)
  state.speed = (state.speed - frequency * v * dt) * decay
  state.angle = target + (error + v * dt) * decay
  return state.angle
}

const down = new Vector3(0, -1, 0),
  axis = new Vector3(),
  pole = new Vector3()
const upper = new Vector3(),
  lower = new Vector3()
const turn = new Quaternion(),
  palm = new Euler()

// In the ribcage frame, solve wrist targets with a bent elbow. Only the
// wrist orientation is independent, so the palms can really meet.
function reach({ arm, elbow, hand }, side, x, y, z, pitch, roll, lift) {
  const a = -elbow.position.y,
    b = -hand.position.y
  axis.set(side * x, y, z).sub(arm.position)
  const distance = limit(axis.length(), 0.07, a + b - 0.001)
  axis.normalize()
  pole.set(side * 0.73, -0.96 + 0.89 * lift, 0.4)
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  const along = (a * a - b * b + distance * distance) / (2 * distance)
  upper
    .copy(axis)
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
  lower.copy(axis).multiplyScalar(distance).sub(upper)
  arm.quaternion.setFromUnitVectors(down, upper.normalize())
  turn.copy(arm.quaternion).invert()
  elbow.quaternion.setFromUnitVectors(down, lower.applyQuaternion(turn).normalize())
  turn.multiplyQuaternions(arm.quaternion, elbow.quaternion).invert()
  hand.quaternion.setFromEuler(palm.set(pitch, 0, side * roll, 'ZXY')).premultiply(turn)
}

export function applaud(arms, style, phase, sit, lean, gasp, cheer, time, pulse) {
  const rhythm = time * (2.74 + 0.083 * phase) + 0.047 * Math.sin(5 * time + phase)
  const beat = 0.5 - 0.5 * Math.cos(2 * Math.PI * rhythm)
  const open = Math.sqrt(0.02 + 0.98 * beat) - 0.14142
  const pump = Math.sin(2 * Math.PI * rhythm * 0.55 + phase)
  const clap = style === 0 || style === 2 || style === 5
  for (let j = 0; j < 2; j++) {
    const s = j * 2 - 1
    // Rest on the thighs while seated, with a forward swing on take-off.
    const idle = 0.5 + 0.5 * Math.sin(phase * 4)
    let x = 0.226 + sit * (-0.083 + 0.026 * idle) + 0.009 * pulse
    let y = -0.077 + sit * (0.243 + 0.02 * idle) + 0.043 * gasp
    let z = -0.12 - sit * (0.128 + 0.04 * idle) - 0.095 * lean - 0.034 * gasp
    let pitch = 0.2 + 1.45 * sit,
      roll = -0.12 * sit
    let lift = 0
    if (clap) {
      const height = style === 2 ? 0.704 : style === 5 ? 0.405 : 0.51
      const arch = Math.sin(Math.PI * cheer)
      x += cheer * (0.022 + 0.166 * open - x)
      y += cheer * (height + 0.034 * pump + 0.011 * open - y)
      z += cheer * (-0.445 + 0.072 * open + 0.013 * pump - z) - 0.126 * arch
      pitch += cheer * (2.56 + 0.11 * open - pitch)
      roll += cheer * (open * 0.19 - roll)
    } else if (style !== 1 || j === 1) {
      lift = cheer
      const wave = Math.sin(time * 9.4 + phase + j * 0.6)
      const high = style === 4 ? 0.82 + 0.109 * pump : 0.945 + 0.038 * pump
      x += lift * ((style === 4 ? 0.32 : 0.375) + wave * 0.093 - x)
      y += lift * (high - y)
      z += lift * (-0.151 - 0.049 * pump - z) - 0.295 * Math.sin(Math.PI * lift)
      pitch += lift * (2.9 + 0.16 * wave - pitch)
      roll += lift * (-0.14 - 0.28 * wave - roll)
    }
    reach(arms[j], s, x, y, z, pitch, roll, lift)
  }
}
