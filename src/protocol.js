// Compact snapshots carry pose state only. Score, history and trajectory are
// reliable state changes at rally boundaries, not repeated on every tick.
export const fields = [
  'x',
  'z',
  'vx',
  'vz',
  'jump',
  'step',
  'dive',
  'rest',
  'hitAge',
  'lean',
  'wind',
  'mood',
  'reach',
  'hitX',
  'hitZ',
  'air',
  'tiltX',
  'tiltZ',
  'impact',
  'powerHit',
]
export const actions = ['jump', 'clear', 'drop', 'smash', 'dive']
export function snapshot(g, full, events) {
  const state = {
    type: 'frame',
    clock: g.clock,
    timer: g.timer,
    players: g.players.map((p) => fields.map((k) => Math.round((p[k] || 0) * 1000) / 1000)),
    pending: g.request?.shot,
    events,
  }
  if (g.flight) state.time = g.flight.t
  else state.pos = g.pos
  if (full) {
    const { phase, hits, score, receiver, last, reason, winner, outcome, flight } = g
    state.match = { phase, hits, score, receiver, last, reason, winner, outcome, flight }
  }
  return state
}
