import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { celebration, cheerDelay, standLeg, track, applaud } from '../src/celebration.js'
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
    sound.sample = (slot, name, delay) => clips.push([delay, delay + reactions[name][1] - reactions[name][0]])
    sound.celebrate(id)
    assert.equal(clips[0][0], cheerDelay)
    if (clips[1]) assert.ok(clips[1][0] >= clips[0][1] - 0.00001 && clips[1][1] < pointDelay)
  }
})

test('crowd gaze eases into a new target consistently at different frame rates and holds on pause', () => {
  const samples = [18, 30, 60, 120].map((fps) => {
    const state = { angle: -0.86, speed: 0 }
    let last = state.angle
    for (let i = 0; i < fps; i++) {
      const angle = track(state, 0.95, 1 / fps, 12)
      assert.ok(angle > last && angle <= 0.95)
      last = angle
    }
    assert.ok(Math.abs(last - 0.95) < 0.001)
    assert.equal(track(state, -0.7, 0, 12), last)
    return last
  })
  assert.ok(Math.max(...samples) - Math.min(...samples) < 1e-9)
})
test('palms converge during applause, elbows bend and hands never cross', () => {
  const torso = new Group()
  const arms = [-1, 1].map((s) => {
    const arm = new Group(),
      elbow = new Group(),
      hand = new Group()
    torso.add(arm)
    arm.position.set(0.19 * s, 0.483, 0)
    arm.add(elbow)
    elbow.position.y = -0.307
    elbow.add(hand)
    hand.position.y = -0.306
    return { arm, elbow, hand }
  })
  for (let style = 0; style < 6; style++) {
    let closest = Infinity,
      widest = 0
    for (let i = 0; i <= 240; i++) {
      const t = i / 120
      const { rise, lean, cheer, time } = celebration({ phase: 'point', timer: pointDelay - t }, cheerDelay)
      applaud(arms, style, 1.55, 1 - rise, lean, 0, cheer, time, 0.1)
      const hands = arms.map(({ arm, elbow, hand }) => {
        const wrist = hand.getWorldPosition(new Vector3())
        assert.ok(wrist.distanceTo(arm.position) < 0.613)
        assert.ok(Math.abs(wrist.distanceTo(elbow.getWorldPosition(new Vector3())) - 0.306) < 1e-6)
        return hand.localToWorld(new Vector3(0, -0.035, 0))
      })
      const gap = hands[1].x - hands[0].x
      assert.ok(gap > 0.04)
      if (cheer === 1) {
        closest = Math.min(closest, gap)
        widest = Math.max(widest, gap)
      }
    }
    if ([0, 2, 5].includes(style)) assert.ok(closest < 0.05 && widest > 0.28)
    else assert.ok(closest > 0.32)
  }
})
