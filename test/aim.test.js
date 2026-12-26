import test from 'node:test'
import assert from 'node:assert/strict'
import { dragTarget, targetFor } from '../src/aim.js'
import { Rally } from '../src/sport.js'

const match = () => new Rally({ online: true, player: 0, rival: 1 }, () => {})
test('both players can aim every shot at corners, sidelines, short and deep centre', () => {
  for (const index of [0, 1])
    for (const shot of ['clear', 'drop', 'smash', 'dive']) {
      for (const x of [-2.54, 0, 2.54])
        for (const depth of [0.56, 3.55, 6.59]) {
          const game = match()
          const side = game.players[index].side
          game.phase = 'play'
          game.pos = { x: 2 * side, y: 2.2, z: 4.8 * side }
          game.strike(index, shot, { x, depth })
          const f = game.flight
          const end = f.at(f.time)
          assert.ok(Math.abs(end.x - x * side) < 1e-5 && Math.abs(end.z + side * depth) < 1e-5)
          assert.ok(f.at(f.netTime()).y > 1.55)
          assert.equal(f.out, false)
        }
    }
})
test('thumb aiming is independent of movement and persists until contact', () => {
  const game = match()
  game.phase = 'serve'
  game.action('clear')
  while (game.flight.t < 0.79) game.update(1 / 60, { x: 1, z: 0 })
  const marker = dragTarget(40, -40, 40)
  game.action('drop', 1, marker)
  marker.x = 0
  for (let i = 0; i < 60 && game.hits < 2; i++) game.update(1 / 60, { x: -1, z: 0 })
  assert.equal(game.hits, 2)
  assert.equal(game.flight.x, -2.54)
  assert.equal(game.flight.z, 6.59)
})
test('service targets stay diagonal and invalid network targets cannot leave court', () => {
  assert.equal(targetFor({ x: Infinity, depth: 3 }), null)
  assert.equal(targetFor({ x: 0, depth: '3' }), null)
  assert.deepEqual(targetFor({ x: 900, depth: -50 }), { x: 2.54, depth: 0.56 })
  for (const i of [0, 1])
    for (const points of [0, 1]) {
      const g = match()
      g.phase = 'serve'
      g.receiver = i
      g.score.points[i] = points
      g.action('smash', i, { x: -25, depth: 0.3 })
      assert.equal(g.flight.kind, 'serve')
      assert.equal(Math.sign(g.flight.x), (points ? 1 : -1) * g.players[i].side)
      assert.equal(Math.abs(g.flight.z), 2.06)
      assert.equal(g.flight.out, false)
    }
})
