import { fields } from './protocol.js'

export const pointDelay = 2.05
export const replayDuration = 1.85

// Use the horizontal release speed from the flight's exponential drag law.
export function strongSmash(f) {
  if (f?.kind !== 'smash') return false
  const distance = Math.hypot(f.from.x - f.x, f.from.z - f.z)
  return (distance * f.drag) / -Math.expm1(-f.drag * f.time) >= 19
}

// Record just the current smash, at physics or network ticks. Each screen
// already has the correct perspective. No extra packets or video buffers.
export class Replay {
  frames = []
  record(game, poses = game.players) {
    const f = game.flight
    if (this.source !== f) {
      this.frames.length = 0
      this.source = f
      this.flight = strongSmash(f) ? Object.assign(Object.create(Object.getPrototypeOf(f)), f) : null
    }
    if (!this.flight) return
    const prev = this.frames.at(-1)
    if (prev && f.t - prev.t < 1 / 40 && f.t < f.time) return
    this.frames.push({ t: f.t, players: game.players.map((p, i) => ({ ...p, ...poses[i] })) })
  }
  sample(game) {
    const elapsed = pointDelay + replayDuration - game.timer
    if (
      game.phase !== 'point' ||
      game.reason !== 'in' ||
      !this.flight ||
      game.timer <= pointDelay ||
      this.frames.length < 2
    )
      return null
    const f = this.flight
    const first = this.frames[0].t
    f.t = first + (f.time - first) * Math.max(0, Math.min(1, elapsed / replayDuration))
    const j = this.frames.findIndex((frame) => frame.t >= f.t)
    const b = this.frames[j < 0 ? this.frames.length - 1 : j],
      a = j > 0 ? this.frames[j - 1] : b
    const mix = b === a ? 0 : (f.t - a.t) / (b.t - a.t)
    const players = a.players.map((p, i) => {
      const pose = { ...p }
      for (const k of fields)
        if (Number.isFinite(p[k]) && Number.isFinite(b.players[i][k]))
          pose[k] += mix * (b.players[i][k] - p[k])
      return pose
    })
    return { ...game, phase: 'play', replaying: true, players, flight: f, pos: f.at(f.t) }
  }
}
