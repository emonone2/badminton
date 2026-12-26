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
