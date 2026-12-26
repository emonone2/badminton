import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calls, encoderOffset, impacts, racketCue, reactions } from '../src/audio/cues.js'
import { Sound } from '../src/sound.js'

test('both players, all five strokes and jumping smashes have recorded cues', () => {
  const names = []
  for (const i of [0, 1]) {
    for (const shot of ['serve', 'drop', 'clear', 'dive', 'smash']) {
      names.push(racketCue({ i, shot }))
    }
    assert.equal(racketCue({ i, shot: 'smash', jumping: true }), 'jumpSmash')
    names.push('jumpSmash')
  }
  assert.deepEqual(new Set(names), new Set(Object.keys(impacts)))
})

test('encoder padding does not move the first racket attack, including 48 kHz playback', () => {
  for (const sampleRate of [44100, 48000]) {
    for (const shift of [0, 1105 / 44100]) {
      const x = new Float32Array(sampleRate)
      x[Math.round((0.53333 + shift) * sampleRate)] = 0.65
      const offset = encoderOffset({ sampleRate, getChannelData: () => x })
      assert.ok(Math.abs(offset - shift) < 1 / sampleRate)
    }
  }
})

// Capture the production decision logic, independent of Web Audio playback
// (which is exercised separately in checks/audio.mjs).
function events() {
  const log = []
  const sound = Object.assign(Object.create(Sound.prototype), {
    opt: { voice: 75 },
    ctx: { currentTime: 0 },
    last: new Map(),
    set(id) {
      log.push(id)
    },
    call(id) {
      if (id) log.push(id)
    },
    sample(slot, id) {
      log.push(id)
    },
    play(id) {
      log.push(id)
    },
  })
  sound.startMatch()
  return { sound, log }
}
test('encouragement waits for a long opponent return and is rate limited', () => {
  const { sound, log } = events()
  assert.deepEqual(log, ['court', 'smashIt'])
  sound.hit({ shot: 'clear', i: 0 }, 1, 1.75)
  sound.hit({ shot: 'smash', i: 1 }, 2, 0.7)
  assert.deepEqual(log.slice(2), ['clear', 'hardReply', 'clap'])
  for (let n = 0; n < 7; n++) {
    sound.hit({ shot: 'clear', i: 1 }, 2, 1.72)
    sound.ctx.currentTime += 2
  }
  assert.deepEqual(
    log.filter((id) => id in calls),
    ['smashIt', 'attack', 'goForIt', 'harder'],
  )
  sound.hit({ shot: 'clear', i: 1 }, 6, 1.72)
  sound.hit({ shot: 'clear', i: 1 }, 6, 1.72)
  sound.hit({ shot: 'clear', i: 1 }, 6, 1.72)
  assert.equal(log.at(-1), 'reply')
})
test('match results, net faults, game wins and normal points use appropriate clips', () => {
  const { sound, log } = events()
  function score(winner, reason, last, outcome = 'point', hits = 3) {
    log.length = 0
    sound.point({ winner, reason, last, outcome }, hits)
    return [...log]
  }
  const used = new Set()
  for (const [args, expected] of [
    [
      [0, 'in', 'drop'],
      ['winPoint', 'clap', 'roar', 'wellDone'],
    ],
    [
      [0, 'in', 'clear'],
      ['winPoint', 'cheer'],
    ],
    [
      [0, 'in', 'smash'],
      ['winPoint', 'applause', 'roar', 'greatShot'],
    ],
    [
      [0, 'in', 'jumpSmash'],
      ['winPoint', 'applause', 'roar', 'amazed'],
    ],
    [
      [0, 'in', 'clear', 'game'],
      ['winPoint', 'clap', 'roar', 'bravo'],
    ],
    [
      [1, 'net', 'smash'],
      ['net', 'losePoint', 'whistle', 'applause'],
    ],
    [
      [1, 'out', 'smash'],
      ['losePoint', 'laugh', 'applause'],
    ],
    [
      [1, 'in', 'drop', 'match'],
      ['losePoint', 'applause', 'roar'],
    ],
    [
      [0, 'in', 'jumpSmash', 'match'],
      ['winPoint', 'roar'],
    ],
  ]) {
    assert.deepEqual(score(...args), expected)
    for (const id of log) if (id in reactions) used.add(id)
  }
  assert.deepEqual(used, new Set(Object.keys(reactions)))
  log.length = 0
  sound.finish(true)
  assert.deepEqual(log, ['win', 'applause', 'team'])
  log.length = 0
  sound.finish(false)
  assert.deepEqual(log, ['loss'])
})
