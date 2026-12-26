import test from 'node:test'
import assert from 'node:assert/strict'
import { Score, Flight, Rally } from '../src/sport.js'

const base = { level: 1, quick: false, player: 0, rival: 1 }
const idle = { x: 0, z: 0 }
function stepUntil(game, condition, seconds = 10) {
  for (let n = 0; n < 120 * seconds; n++) {
    if (condition()) return
    game.update(1 / 120, idle)
  }
  assert.fail('Timed out in ' + game.phase)
}
test('deuce, service change, cap and two games to win', () => {
  const score = new Score()
  score.points = [20, 20]
  assert.equal(score.award(1), 'point')
  assert.equal(score.server, 1)
  assert.equal(score.award(0), 'point')
  assert.equal(score.server, 0)
  assert.equal(score.award(0), 'point')
  assert.equal(score.award(0), 'game')
  score.points = [29, 29]
  assert.equal(score.award(1), 'game')
  score.points = [20, 5]
  assert.equal(score.award(0), 'match')
  assert.deepEqual(score.games, [2, 1])
  assert.deepEqual(score.history, [
    [23, 21],
    [29, 30],
    [21, 5],
  ])
})
test('quick game ends at seven even when the margin is one', () => {
  const score = new Score(true)
  score.points = [6, 6]
  assert.equal(score.award(1), 'match')
})
test('flight decelerates, clears the net and reaches the specified landing spot', () => {
  for (const [kind, t] of [
    ['smash', 0.65],
    ['clear', 1.7],
    ['drop', 1.1],
  ]) {
    const f = new Flight({ x: 1, z: 4.5, y: 2.18 }, -1, kind === 'drop' ? -1 : -5.7, t, kind)
    const net = f.at(f.netTime()),
      end = f.at(f.time)
    assert.ok(Math.abs(net.z) < 0.00001 && net.y > 1.55)
    assert.ok(Math.abs(end.y - 0.032) < 0.00001 && Math.abs(end.z - f.z) < 0.00001)
    assert.ok(Math.abs(f.at(0.1).z - f.from.z) > Math.abs(f.at(f.time - 0.1).z - end.z))
    assert.ok(f.at(f.time - 0.05).y > 0.1)
  }
})
test('serve waits for a shot and crosses diagonally into the correct service box', () => {
  const game = new Rally(base, () => {})
  stepUntil(game, () => game.phase === 'serve')
  for (let i = 0; i < 500; i++) game.update(1 / 60, idle)
  assert.equal(game.phase, 'serve')
  game.action('drop')
  assert.ok(game.flight.x < 0 && game.flight.z < -1.98)
  game.point(0, 'in')
  stepUntil(game, () => game.phase === 'serve')
  game.action('clear')
  assert.ok(game.flight.x > 0 && game.flight.z < -1.98)
})
test('a net fault and an out shuttle award the point to the receiver', () => {
  for (const fault of ['net', 'out']) {
    const events = []
    const game = new Rally(base, (e, d) => {
      if (e === 'score') events.push(d)
    })
    game.phase = 'play'
    game.receiver = 0
    game.flight = new Flight(
      { x: 1, y: 1, z: -3 },
      fault === 'out' ? 3 : 0.3,
      4,
      fault === 'out' ? 1.8 : 0.35,
      'clear',
      fault === 'net',
    )
    stepUntil(game, () => game.phase === 'point')
    assert.equal(events[0].reason, fault)
    assert.equal(game.winner, 0)
  }
})
test('manual movement, jumping and dive cooldown', () => {
  const game = new Rally(base, () => {})
  game.phase = 'serve'
  game.action('clear')
  for (let i = 0; i < 13; i++) game.update(1 / 120, { x: -1, z: 1 })
  game.action('jump')
  const launch = game.players[0].vx
  for (let i = 0; i < 30; i++) game.update(1 / 120, { x: 1, z: -1 })
  assert.equal(game.players[0].vx, launch)
  assert.ok(game.players[0].x < 0.4 && game.players[0].z > 3 && game.players[0].jump > 0.45)
  stepUntil(game, () => !game.receiver && game.flight.t > 0.13)
  game.action('dive')
  assert.ok(game.players[0].rest > 3)
  for (let i = 0; i < 18; i++) game.update(1 / 120, idle)
  game.action('dive')
  assert.ok(game.players[0].dive < 0.7)
})
test('AI can return a serve and finish a complete best of three', (t) => {
  let seed = 135
  t.mock.method(Math, 'random', () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  const g = new Rally({ ...base, level: 3 }, () => {})
  stepUntil(g, () => g.phase === 'serve')
  g.action('clear')
  stepUntil(g, () => g.hits >= 2)
  stepUntil(g, () => g.phase === 'end', 400)
  assert.deepEqual(g.score.games, [0, 2])
  assert.equal(g.winner, 1)
})
test('manual stick inputs support a full quick match at each difficulty', (t) => {
  let seed = 97
  t.mock.method(Math, 'random', () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  for (let level = 0; level < 4; level++) {
    let returned = 0
    const g = new Rally({ ...base, quick: true, level }, (e, d) => {
      if (e === 'hit' && d.i === 0 && d.shot !== 'serve') returned++
    })
    for (let n = 0; n < 120 * 500 && g.phase !== 'end'; n++) {
      if (!g.receiver && n % 28 === 0) g.action('smash')
      const goal = !g.receiver && g.flight ? g.flight : { x: 0, z: 3.28 }
      g.update(1 / 120, { x: (goal.x - g.players[0].x) * 2, z: (goal.z - g.players[0].z) * 2 })
      assert.ok(Number.isFinite(g.pos.y))
    }
    assert.equal(g.phase, 'end')
    assert.ok(returned > 0)
    assert.equal(Math.max(...g.score.points), 7)
    if (level === 0) assert.equal(g.winner, 0)
  }
})

test('auto-follow accelerates, reaches the shuttle, brakes and leaves the hit to the receiver', () => {
  for (const [online, hz] of [
    [false, 120],
    [true, 60],
  ]) {
    const game = new Rally({ ...base, online }, () => {})
    const receiver = online ? 1 : 0
    game.score.server = 1 - receiver
    game.reset(true)
    game.phase = 'serve'
    game.strike(1 - receiver, 'clear')
    const p = game.players[receiver],
      server = game.players[1 - receiver]
    const pos = (p) => [p.x, p.z]
    const [x, z] = pos(p),
      start = pos(server)
    const { x: tx, z: tz } = game.flight
    let peak = 0
    for (let n = 0; n < hz * 1.5; n++) {
      game.update(1 / hz, idle, idle)
      if (n < hz * 0.06) assert.deepEqual(pos(p), [x, z])
      const speed = Math.hypot(p.vx, p.vz)
      peak = Math.max(peak, speed)
      assert.ok(speed <= 7.25)
      if (n > hz * 0.85) assert.equal(speed, 0)
      if (online) assert.deepEqual(pos(server), start)
    }
    const travel = Math.hypot(p.x - x, p.z - z)
    assert.ok(peak > 4.5)
    assert.ok(travel > 1.5)
    assert.ok(Math.hypot(tx - p.x, tz - p.z) < 0.24)
    assert.ok(p.step > 0)
    const stopped = pos(p)
    stepUntil(game, () => game.phase === 'serve')
    assert.deepEqual(pos(p), stopped)
    assert.equal(game.score.points[1 - receiver], 1)
  }
})

test('the receiver steps forward for a drop, back for a clear and leaves net faults alone', (t) => {
  t.mock.method(Math, 'random', () => 0.5)
  for (const kind of ['drop', 'clear', 'smash', 'net']) {
    const g = new Rally({ ...base, online: true }, () => {})
    g.phase = 'play'
    g.pos = { x: 1, z: 3, y: kind === 'net' ? 0.4 : 2.1 }
    const p = g.players[1],
      { x, z } = p
    g.strike(0, kind === 'net' ? 'smash' : kind)
    stepUntil(g, () => g.phase === 'point')
    if (kind === 'drop') assert.ok(p.z > z)
    if (kind === 'clear') assert.ok(p.z < z)
    if (kind === 'smash') assert.ok(p.x > x)
    if (kind === 'net') {
      assert.equal(g.reason, kind)
      assert.deepEqual([p.x, p.z], [x, z])
    }
  }
})

test('manual movement cancels follow and brakes before reversing', () => {
  const game = new Rally({ ...base, online: true }, () => {})
  game.phase = 'serve'
  game.action('clear')
  const p = game.players[1]
  stepUntil(game, () => game.flight.t > 0.43)
  assert.ok(p.vz < 0)
  const velocity = p.vz
  game.update(1 / 120, idle, { x: 0, z: 1 })
  assert.equal(game.assist, null)
  assert.ok(p.vz > velocity && p.vz < 0)
  for (let n = 0; n < 35; n++) game.update(1 / 120, idle, { x: 0, z: 1 })
  assert.ok(p.vz > 0)
  for (let n = 0; n < 24; n++) game.update(1 / 120, idle)
  const { x, z } = p
  stepUntil(game, () => game.phase === 'point')
  assert.deepEqual([p.x, p.z], [x, z])
})

test('either player can turn off the assist independently', () => {
  for (const i of [0, 1]) {
    const game = new Rally({ ...base, online: true, assists: [i !== 0, i !== 1] }, () => {})
    game.score.server = 1 - i
    game.reset(true)
    game.phase = 'serve'
    const p = game.players[i],
      { x, z } = p
    game.action('clear', 1 - i)
    stepUntil(game, () => game.phase === 'point')
    assert.deepEqual([p.x, p.z], [x, z])
  }
})

test('players brake, carry dive momentum and keep the final position for service', () => {
  const game = new Rally({ ...base, online: true }, () => {})
  stepUntil(game, () => game.phase === 'serve')
  for (let i = 0; i < 10; i++) game.update(1 / 60, { x: -1, z: 1 }, { x: 1, z: -1 })
  const pos = () => game.players.map((p) => [p.x, p.z])
  const before = pos()
  game.update(1 / 60, idle, idle)
  for (const [i, p] of game.players.entries()) {
    const diff = Math.hypot(p.x - before[i][0], p.z - before[i][1])
    assert.ok(diff > 0 && diff < 0.1)
  }
  for (let n = 0; n < 11; n++) game.update(1 / 60, idle, idle)
  for (const p of game.players) assert.equal(Math.hypot(p.vx, p.vz), 0)
  game.action('smash', 1)
  assert.equal(game.phase, 'serve')
  game.action('clear')
  stepUntil(game, () => game.flight.t > 0.16)
  // Auto-follow has already started by the time a dive becomes available.
  const atDive = pos()
  assert.notDeepEqual(atDive[1], before[1])
  game.action('jump', 0)
  game.action('dive', 1)
  stepUntil(game, () => game.phase === 'point')
  const landed = pos()
  assert.deepEqual(landed[0], atDive[0])
  assert.ok(landed[1][1] < atDive[1][1] && landed[1][1] > atDive[1][1] - 0.6)
  stepUntil(game, () => game.phase === 'serve')
  assert.deepEqual(pos(), landed)
  assert.equal(game.score.server, 0)
})
test('online guest can return a shuttle, score and serve, without AI', () => {
  const events = []
  const g = new Rally({ ...base, online: true }, (type, d) => events.push([type, d]))
  stepUntil(g, () => g.phase === 'serve')
  g.action('clear')
  while (g.receiver === 1 && g.phase === 'play') {
    if (g.flight.t > 0.6 && !g.request) g.action('smash', 1)
    const p = g.players[1]
    g.update(1 / 60, idle, { x: g.flight.x - p.x, z: g.flight.z - p.z })
  }
  assert.equal(g.hits, 2)
  assert.equal(g.receiver, 0)
  assert.equal(g.last, 'smash')
  stepUntil(g, () => g.phase === 'serve')
  assert.deepEqual(g.score.points, [0, 1])
  assert.equal(g.receiver, 1)
  for (let j = 0; j < 200; j++) g.update(1 / 60, idle)
  assert.equal(g.phase, 'serve')
  g.action('drop', 1)
  assert.equal(g.hits, 1)
  assert.ok(g.flight.z > 0)
  assert.deepEqual(
    events.filter(([e]) => e === 'hit').map(([, d]) => d.i),
    [0, 1, 1],
  )
})

test('changing follow during a rally affects the selected receiver immediately', () => {
  const game = new Rally({ ...base, online: true, assists: [true, false] }, () => {})
  game.phase = 'serve'
  game.action('clear')
  const p = game.players[1]
  const z = p.z
  stepUntil(game, () => game.flight.t > 0.2)
  assert.equal(p.z, z)
  game.setAssist(1, true)
  stepUntil(game, () => game.flight.t > 0.42)
  assert.ok(p.z < z && p.vz < 0)
  const stop = p.z
  game.setAssist(1, false)
  stepUntil(game, () => game.phase === 'point')
  assert.ok(p.z < stop && p.z > stop - 0.6)
  assert.equal(p.vz, 0)
})

test('an assisted diagonal sprint can reach a return, but only a shot actually hits it', () => {
  const game = new Rally({ ...base, online: true }, () => {})
  game.phase = 'serve'
  game.players[1].x = 2.4
  game.players[1].z = -1.7
  game.action('clear')
  stepUntil(game, () => game.flight.t > 1.26)
  assert.ok(game.players[1].x < -0.5 && game.players[1].z < -4.8)
  assert.equal(game.hits, 1)
  game.action('drop', 1)
  stepUntil(game, () => game.hits === 2)
  assert.equal(game.last, 'drop')
  assert.equal(game.receiver, 0)
})
