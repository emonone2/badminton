import { fields } from './protocol.js'

export const pointDelay = 2.05
export const replayDuration = 1.85

export function strongSmash(f) {
  if (f?.kind !== 'smash') return false
  if (f.curve) return true
  const distance = Math.hypot(f.from.x - f.x, f.from.z - f.z)
  return (distance * f.drag) / -Math.expm1(-f.drag * f.time) >= 19
}

const copyFlight = (f) => Object.assign(Object.create(Object.getPrototypeOf(f)), f)
function interpolate(frames, t) {
  const j = frames.findIndex((frame) => frame.t >= t)
  const b = frames[j < 0 ? frames.length - 1 : j],
    a = j > 0 ? frames[j - 1] : b
  const mix = b === a ? 0 : (t - a.t) / (b.t - a.t)
  return a.players.map((p, i) => {
    const pose = { ...p }
    for (const k of fields)
      if (Number.isFinite(p[k]) && Number.isFinite(b.players[i][k])) pose[k] += mix * (b.players[i][k] - p[k])
    return pose
  })
}

// The short takeoff buffer belongs to the incoming flight. Keep it separate
// from the winning stroke, including when a smash returns another smash.
export class Replay {
  frames = []
  takeoff = []
  record(game, poses = game.players) {
    const f = game.flight
    if (this.source !== f) {
      this.lead = null
      if (f.curve && this.takeoff.length > 1 && this.source && this.lastHits + 1 === game.hits) {
        this.lead = { flight: copyFlight(this.source), frames: this.takeoff }
      }
      this.lastHits = game.hits
      this.takeoff = []
      this.frames = []
      this.source = f
      this.flight = strongSmash(f) ? copyFlight(f) : null
    }
    const jumping = poses[game.receiver].air > 0
    if (!jumping && !this.flight) return
    const prev = (this.flight ? this.frames : this.takeoff).at(-1)
    if (prev && f.t - prev.t < 1 / 40 && f.t < f.time) return
    const sample = { t: f.t, players: game.players.map((p, i) => ({ ...p, ...poses[i] })) }
    if (jumping) {
      this.takeoff.push(sample)
      while (this.takeoff[0].t < f.t - 0.24) this.takeoff.shift()
    }
    if (this.flight) this.frames.push(sample)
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
    const progress = Math.max(0, Math.min(1, elapsed / replayDuration))
    const start = this.lead ? 0.27 : 0
    const intro = progress < start
    const { flight: f, frames } = intro ? this.lead : this
    const first = frames[0].t
    f.t = intro
      ? first + ((frames.at(-1).t - first) * progress) / start
      : first + ((f.time - first) * (progress - start)) / (1 - start)
    const players = interpolate(frames, f.t)
    if (intro) {
      // Ease the arm into the recorded contact pose over the last part of
      // the backswing, without modifying either the samples or the rally.
      const u = Math.max(0, (progress / start - 0.54) / 0.46)
      const i = 1 - game.receiver
      const swing = players[i],
        impact = this.frames[0].players[i]
      if (u > 0) {
        swing.approach = u * u * (3 - 2 * u)
        swing.hitAge = 0
        for (const k of ['hitX', 'hitZ', 'lean', 'reach', 'powerHit']) swing[k] = impact[k]
      }
    }
    return {
      ...game,
      phase: 'play',
      replaying: true,
      progress,
      receiver: intro ? 1 - game.receiver : game.receiver,
      players,
      flight: f,
      pos: f.at(f.t),
    }
  }
}
