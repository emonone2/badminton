import assert from 'node:assert/strict'
import test from 'node:test'
import { Rally, Flight } from '../src/sport.js'
import { Online } from '../src/online.js'
import { snapshot } from '../src/protocol.js'
import { replayDuration, pointDelay } from '../src/replay.js'

const idle = { x: 0, z: 0 }
function launch(racket, events = [], online = false) {
  const game = new Rally({ player: 0, rival: 1, level: 0, kits: [{ racket }], online }, (name, d) =>
    events.push([name, d]),
  )
  game.phase = 'play'
  game.pos = { x: 0.5, y: 2.32, z: 4.6 }
  game.players[0].z = 4.9
  game.strike(0, 'smash')
  game.aiDelay = 5
  game.players[1].z = -0.4
  game.aiTime = 10
  return game
}
test('power shortens smash flight, while unrecognized rackets use the balanced model', (t) => {
  t.mock.method(Math, 'random', () => 0.5)
  const times = [0, 1, 2, 999].map((id) => launch(id).flight.time)
  assert.ok(times[2] < times[0] && times[0] < times[1])
  assert.equal(times[3], times[0])
})
test('successful strong smash replays the shuttle and player swing without changing score or repeating events', () => {
  const events = []
  const game = launch(2, events)
  const f = game.flight
  while (game.phase === 'play') game.update(1 / 120, idle)
  assert.equal(game.timer, pointDelay + replayDuration)
  const originalEvents = events.slice()
  const start = game.replay.sample(game)
  assert.equal(start.players[0].hitAge, 0)
  assert.equal(start.pos.z, f.from.z)
  const freeze = game.players[0].z
  game.update(replayDuration / 2, idle)
  const middle = game.replay.sample(game)
  assert.ok(Math.abs(middle.pos.z - f.at(f.time / 2).z) < 0.001)
  assert.ok(middle.players[0].hitAge > 0 && middle.players[0].hitAge < f.time)
  assert.equal(game.players[0].z, freeze)
  assert.equal(game.flight, null)
  game.update(replayDuration / 2 + 0.01, idle)
  assert.equal(game.replay.sample(game), null)
  assert.deepEqual(game.score.points, [1, 0])
  assert.deepEqual(events, originalEvents)
  assert.deepEqual(
    events.map((e) => e[0]).filter((e) => e !== 'step'),
    ['hit', 'score'],
  )
  game.update(pointDelay, idle)
  assert.equal(game.phase, 'serve')
})
test('a weak smash, fault, or returned smash gives no replay', () => {
  for (const reason of ['net', 'out', 'weak', 'return']) {
    const game = launch(0)
    if (reason === 'weak') game.flight = new Flight({ x: 0, y: 2, z: 1 }, 0, -2, 0.92, 'smash')
    if (reason === 'return') game.strike(1, 'drop')
    game.point(1, reason === 'net' || reason === 'out' ? reason : 'in')
    assert.equal(game.timer, pointDelay)
    assert.equal(game.replay.sample(game), null)
  }
})
test('guest replay mirrors the actual hit with the two players in the correct kits', () => {
  const events = []
  const game = launch(2, events, true)
  const guest = Object.assign(Object.create(Online.prototype), {
    room: { seat: 1, seats: game.players },
    ui: { start() {}, event() {}, refresh() {} },
  })
  function receive(full) {
    guest.receive(JSON.parse(JSON.stringify(snapshot(game, full, events.splice(0)))))
  }
  receive(true)
  const f = game.flight
  while (game.phase === 'play') {
    game.update(0.05, idle, idle)
    receive(!!events.length)
  }
  const replay = guest.game.replay.sample(guest.game)
  assert.equal(replay.pos.z, -f.from.z)
  assert.equal(replay.players[1].kit.racket, 2)
  assert.deepEqual(guest.game.score.points, [0, 1])
})

function highReturn(jump, racket = 0) {
  const game = new Rally({ player: 0, rival: 1, level: 0, kits: [{ racket }] }, () => {})
  const f = new Flight({ x: 0, y: 1.9, z: -4 }, 0.2, 5.05, 1.8, 'clear')
  f.crossed = true
  f.t = f.contact(2.72) - 0.24
  Object.assign(game, { phase: 'play', hits: 1, receiver: 0, flight: f, pos: f.at(f.t) })
  Object.assign(game.players[0], { x: 0, z: 5.15 })
  if (jump) game.action('jump')
  game.action('smash', 0, { x: 2.2, depth: 5.7 })
  while (game.hits === 1 && game.phase === 'play') game.update(1 / 120, idle)
  assert.equal(game.hits, 2)
  game.aiDelay = game.aiTime = 10
  return game
}

test('jump and smash on the same tick accelerate a high shot and keep its chosen landing point', () => {
  const plain = highReturn(false).flight
  const g = highReturn(true)
  const f = g.flight
  assert.equal(g.last, 'jumpSmash')
  assert.ok(f.time < plain.time * 0.6)
  assert.ok(f.launchSpeed > 50 && f.launchSpeed < highReturn(true, 2).flight.launchSpeed)
  assert.ok(f.launchSpeed > highReturn(true, 1).flight.launchSpeed)
  assert.ok(f.at(f.netTime()).y > 1.55)
  const step = (t) => {
    const a = f.at(t),
      b = f.at(t + 0.005)
    return Math.hypot(b.x - a.x, b.z - a.z)
  }
  assert.ok(step(0) > 2 * step(f.time - 0.005))
  const landing = f.at(f.time)
  assert.ok(
    Math.abs(landing.x - 2.2) < 1e-6 &&
      Math.abs(landing.z + 5.7) < 1e-6 &&
      Math.abs(landing.y - 0.032) < 1e-6,
  )
})
test('a clean jump winner shows takeoff, contact and landing and awards exactly one point', () => {
  const g = highReturn(true)
  const winner = g.flight
  while (g.phase === 'play') g.update(1 / 120, idle)
  const intro = g.replay.sample(g)
  assert.equal(intro.receiver, 0)
  assert.equal(intro.flight.kind, 'clear')
  assert.ok(intro.players[0].air > 0)
  g.update(0.55, idle)
  const hit = g.replay.sample(g)
  assert.equal(hit.receiver, 1)
  assert.equal(hit.players[0].powerHit, 1)
  assert.equal(hit.flight.launchSpeed, winner.launchSpeed)
  g.update(replayDuration - 0.56, idle)
  assert.ok(Math.abs(g.replay.sample(g).pos.z - winner.z) < 0.1)
  g.update(0.02, idle)
  assert.equal(g.replay.sample(g), null)
  assert.deepEqual(g.score.points, [1, 0])
})
test('low shots cannot earn jump power, and a returned jump smash does not replay', () => {
  const g = highReturn(true)
  g.strike(1, 'clear')
  g.point(1, 'in')
  assert.equal(g.replay.sample(g), null)
  const low = launch(0)
  low.players[1].air = 0.6
  low.pos = { x: 0, y: 0.72, z: -3 }
  low.strike(1, 'smash')
  assert.equal(low.last, 'smash')
  assert.equal(low.players[1].powerHit, 0)
  assert.equal(low.flight.curve, undefined)
})
