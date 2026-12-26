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
  const wide = 0.061 * side,
    forward = hips.position.z - footZ
  const vertical = Math.hypot(down, wide)
  const d = Math.hypot(vertical, forward)
  const thigh =
    Math.atan2(forward, vertical) + Math.acos(limit((d * d + a * a - b * b) / (2 * d * a), -1, 1))
  const bend = -Math.acos(limit((d * d - a * a - b * b) / (2 * a * b), -1, 1))
  const roll = Math.atan2(wide, down)
  leg.rotation.set(thigh, 0, roll, 'ZXY')
  knee.rotation.x = bend
  shoe.rotation.set(-thigh - bend, -0.09 * side, -roll, 'XZY')
}
