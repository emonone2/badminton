import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { courtNet } from '../src/net.js'
import { defaultNetColor, netColor } from '../src/environment.js'
import { pointDelay } from '../src/replay.js'

test('saved net color accepts black and custom shades and defaults to yellow on older saves', () => {
  for (const c of [0, 0xffffff, 0x1283fa]) assert.equal(netColor(c), c)
  for (const c of [undefined, null, 'blue', false, -1, 0x1000000, 1.2, NaN])
    assert.equal(netColor(c), defaultNetColor)
})
test('net tint, posts and impact direction update on the existing court without changing the match', () => {
  const scene = new Scene()
  const draw = courtNet(scene)
  const net = scene.children[0]
  const mesh = net.children.find((child) => child.material.isShaderMaterial)
  const { dye, impact } = mesh.material.uniforms
  const point = Object.freeze({
    phase: 'point',
    timer: pointDelay - 0.07,
    reason: 'net',
    receiver: 0,
    pos: Object.freeze({ x: 1.1, y: 0.97 }),
  })
  draw(point, 3, 0x35ebba)
  assert.equal(dye.value.getHex(), 0x35ebba)
  assert.equal(impact.value.w, 1)
  assert.ok(Math.abs(impact.value.x * net.scale.x - 1.1) < 1e-5)
  assert.equal(impact.value.y, 0.97)
  draw({ ...point, receiver: 1 }, 0, 0)
  assert.equal(impact.value.w, -1)
  assert.equal(dye.value.getHex(), 0)
  assert.equal(net.scale.x, 1)
  for (const change of [{ phase: 'play' }, { reason: 'out' }, { timer: pointDelay - 1 }]) {
    draw({ ...point, ...change }, 1, 0x46caff)
    assert.equal(impact.value.w, 0)
  }
  assert.equal(scene.children.length, 1)
  assert.equal(mesh.parent, net)
})
