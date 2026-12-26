import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { Rally } from '../src/sport.js'
import { footfall, plantLeg } from '../src/footwork.js'
import { cameraZoom, defaultPeriod, validPeriod } from '../src/environment.js'

function match(events = []) {
  const g = new Rally({ player: 0, rival: 1, online: true }, (type, side) => events.push([type, side]))
  g.phase = 'serve'
  return g
}
const idle = { x: 0, z: 0 }
const speed = (p) => Math.hypot(p.vx, p.vz)

test('split step, acceleration, direction changes and bounded stopping distance', () => {
  const g = match(),
    p = g.players[0],
    q = g.players[1]
  const forward = { x: 0, z: -1 },
    right = { x: 1, z: 0 }
  g.update(1 / 120, forward, right)
  const start = speed(p)
  assert.ok(start > 0 && start < 2)
  for (let n = 1; n < 40; n++) g.update(1 / 120, forward, right)
  assert.ok(speed(p) > start * 2)
  assert.ok(speed(p) > speed(q))
  const top = speed(p)
  g.update(1 / 120, { x: 0, z: 1 }, idle)
  assert.ok(p.vz < 0 && speed(p) < top)
  assert.ok(speed(q) > 0)
  const before = q.x
  for (let n = 0; n < 30; n++) g.update(1 / 120, { x: 0, z: 1 }, idle)
  assert.ok(p.vz > 0 && speed(p) < top)
  assert.ok(q.x > before && q.x < before + 0.55)
  assert.equal(speed(q), 0)
  const last = p.z
  for (let n = 0; n < 12; n++) g.update(1 / 60, idle, idle)
  assert.ok(p.z > last && p.z < last + 0.45)
  assert.equal(speed(p), 0)
})

test('running is consistent at both simulation rates and diagonal input is speed limited', () => {
  const sim = (hz) => {
    const g = match(),
      p = g.players[0]
    for (let k = 0; k < hz / 2; k++) g.update(1 / hz, { x: -1, z: 1 })
    assert.ok(speed(p) < 5.73)
    return p
  }
  const a = sim(60),
    b = sim(120)
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.04)
  assert.ok(Math.abs(a.step - b.step) < 0.1)
})

test('feet and footsteps stop at the boundary and do not cycle in flight', () => {
  const log = [],
    g = match(log),
    p = g.players[0]
  for (let n = 0; n < 50; n++) g.update(1 / 60, { x: 1, z: 0 })
  assert.equal(p.x, 3.03)
  assert.ok(log.some(([type]) => type === 'step'))
  const phase = p.step
  log.length = 0
  for (let n = 0; n < 90; n++) g.update(1 / 60, { x: 1, z: 0 })
  assert.equal(speed(p), 0)
  assert.equal(p.step, phase)
  assert.equal(log.length, 0)
  g.action('clear')
  g.action('jump')
  for (let n = 0; n < 27; n++) g.update(1 / 60, { x: -1, z: 0 })
  assert.ok(p.jump > 0)
  assert.equal(p.step, phase)
  assert.ok(!log.some(([type, side]) => type === 'step' && side === p.side))
  assert.ok(log.some(([type, side]) => type === 'step' && side === -p.side))
})

test('feet alternate contact, the planted ankle is level and the joints remain finite', () => {
  const hips = new Group(),
    leg = new Group(),
    knee = new Group(),
    shoe = new Group()
  hips.add(leg)
  leg.add(knee)
  knee.add(shoe)
  hips.position.y = 0.846
  leg.position.set(-0.092, 0.008, 0)
  knee.position.y = -0.438
  shoe.position.y = -0.41
  for (let n = 0; n < 100; n++) {
    const step = (n * Math.PI) / 50
    const p = { step, vx: 0, vz: -5, side: 1 }
    const a = footfall(step, 0, 5),
      b = footfall(step, 1, 5)
    assert.ok(a.lift > 0 || b.lift > 0)
    plantLeg(hips, { leg, knee, shoe }, 0, p, 5)
    const foot = shoe.getWorldPosition(new Vector3())
    assert.ok(Number.isFinite(foot.length()))
    if (a.lift === 0) assert.ok(Math.abs(foot.y - 0.092) < 0.002)
  }
})
test('zoom limits survive invalid persisted values, all venues start at night', () => {
  assert.deepEqual([50, 119.5, 210, NaN].map(cameraZoom), [80, 120, 160, 100])
  assert.deepEqual([0, 1, 2, 3].map(defaultPeriod), [2, 2, 2, 2])
  assert.deepEqual([0, 1, 2, 3].map(validPeriod), [false, true, true, false])
})
