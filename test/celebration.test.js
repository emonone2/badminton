import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { celebration, cheerDelay, standLeg } from '../src/celebration.js'
import { pointDelay, replayDuration } from '../src/replay.js'
import { Sound } from '../src/sound.js'
import { reactions } from '../src/audio/cues.js'

test('crowd rises once, holds through the replay and settles before service', () => {
  for (const replay of [false, true]) {
    const length = pointDelay + (replay ? replayDuration : 0)
    const at = (seconds, delay = cheerDelay) =>
      celebration(
        {
          phase: 'point',
          timer: length - seconds,
          reason: 'in',
          replay: { flight: replay },
          replaying: replay && seconds < replayDuration,
        },
        delay,
      )
    assert.equal(at(0).rise, 0)
    assert.ok(at(0.31).rise > at(0.31, 0.27).rise)
    assert.ok(at(0.31).lean > 0.9)
    assert.equal(at(0.86).rise, 1)
    if (replay) assert.equal(at(replayDuration + 0.05).rise, 1)
    assert.equal(at(length).rise, 0)
    assert.equal(at(length).cheer, 0)
  }
})

test('feet stay planted as the audience leans, stands and sits', () => {
  const hips = new Group(),
    leg = new Group(),
    knee = new Group(),
    shoe = new Group()
  hips.add(leg)
  leg.add(knee)
  knee.add(shoe)
  leg.position.set(0.092, 0.008, 0)
  knee.position.y = -0.438
  shoe.position.y = -0.41
  for (let i = 0; i <= 100; i++) {
    const { rise, lean } = celebration({ phase: 'point', timer: pointDelay * (1 - i / 100) }, cheerDelay)
    hips.position.set(0, 0.544 + 0.363 * rise - 0.026 * lean, -0.336 * rise - 0.075 * lean)
    standLeg({ leg, knee, shoe }, 1, hips, -0.336)
    const foot = shoe.getWorldPosition(new Vector3())
    assert.ok(foot.distanceTo(new Vector3(0.153, 0.091, -0.336)) < 0.00001)
    assert.ok(shoe.localToWorld(new Vector3(0, 1, 0)).sub(foot).y > 0.999)
    assert.ok(knee.rotation.x <= 0 && knee.rotation.x > -2.15)
  }
})

test('recorded crowd responses start with the animation and never play over one another', () => {
  const sound = Object.create(Sound.prototype)
  for (const id of Object.keys(reactions)) {
    const clips = []
    sound.sample = (slot, name, delay) =>
      clips.push([delay, delay + reactions[name][1] - reactions[name][0]])
    sound.celebrate(id)
    assert.equal(clips[0][0], cheerDelay)
    if (clips[1]) assert.ok(clips[1][0] >= clips[0][1] - 0.00001 && clips[1][1] < pointDelay)
  }
})
