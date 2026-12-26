import { cheerDelay } from './celebration.js'
import { impacts, reactions, calls, crowdLoop, encoderOffset, racketCue } from './audio/cues.js'
import { renderTheme, noiseBuffer, noise, tone } from './audio/music.js'

const channels = ['effects', 'voice', 'music', 'crowd']
const clampVolume = (v) => Math.min(1, Math.max(0, v / 100))

function level(ctx, dest, value = 1) {
  const node = ctx.createGain()
  node.gain.value = value
  node.connect(dest)
  return node
}
function smooth(node, value, time, seconds = 0.018) {
  node.gain.cancelScheduledValues(time)
  node.gain.setTargetAtTime(value, time, seconds)
}

export class Sound {
  constructor(settings, mp3) {
    this.opt = settings
    this.mp3 = mp3
    this.scene = 'menu'
    this.themes = new Map()
    this.active = new Map()
    this.last = new Map()
    this.generation = 0
    this.opportunities = 0
    this.points = 0
    this.speech = null
    const voices = () => {
      const list = window.speechSynthesis?.getVoices() || []
      this.english =
        list.find(
          (v) => v.lang.startsWith('en') && /natural|premium|Google|Samantha|Daniel|Aria/i.test(v.name),
        ) || list.find((v) => v.lang.startsWith('en') && !/espeak|robot/i.test(v.name))
    }
    voices()
    window.speechSynthesis?.addEventListener('voiceschanged', voices)
  }
  get muted() {
    return this.opt.mute || document.hidden
  }
  // Always called directly from the input handler, including the first tap
  // after an iOS interruption. Game state never waits on audio permission.
  begin() {
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context || document.hidden) return
    if (!this.ctx) {
      const ctx = (this.ctx = new Context({ latencyHint: 'interactive' }))
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -9
      limiter.ratio.value = 8
      limiter.knee.value = 6
      limiter.attack.value = 0.003
      limiter.release.value = 0.15
      limiter.connect(ctx.destination)
      this.master = level(ctx, limiter, this.muted ? 0 : 0.91)
      this.bus = Object.fromEntries(
        channels.map((id) => [id, level(ctx, this.master, clampVolume(this.opt[id]))]),
      )
      this.backing = level(ctx, this.bus.music)
      this.ambience = level(ctx, this.bus.crowd)
      this.noise = noiseBuffer(ctx)
      this.startMusic()
      // One native MP3 decode. All short cues reference windows of this buffer.
      this.ready = ctx
        .decodeAudioData(this.mp3.buffer.slice(0))
        .then((buffer) => {
          this.recording = buffer
          this.offset = encoderOffset(buffer)
          const loop = crowdLoop(ctx, buffer, this.offset)
          this.loop('background', loop, this.ambience, loop.duration)
          this.balance()
        })
        .catch((err) => console.warn('Could not decode the badminton recording', err))
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
  }
  sync() {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    smooth(this.master, this.muted ? 0 : 0.91, now, 0.008)
    for (const id of channels) smooth(this.bus[id], clampVolume(this.opt[id]), now)
    if (this.muted || !this.opt.voice) this.cancelVoice()
    if (this.muted || !this.opt.crowd) {
      this.stop('fans')
      this.stop('ovation')
    }
    if (this.muted || !this.opt.effects) this.stop('hit')
    if (this.speech && this.speech.volume !== clampVolume(this.opt.voice)) this.cancelVoice()
  }
  visibility() {
    this.sync()
    if (!this.ctx) return
    if (document.hidden) this.ctx.suspend().catch(() => {})
    else this.begin()
  }
  balance() {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const talking = this.active.has('voice') || this.speech
    smooth(this.backing, talking ? 0.38 : 1, now, talking ? 0.025 : 0.11)
    const crowd = { menu: 0.43, court: 0.92, win: 0.72, loss: 0.48 }[this.scene]
    smooth(this.ambience, crowd * (talking ? 0.45 : 1), now, 0.08)
  }
  stop(slot, fade = 0.018) {
    const current = this.active.get(slot)
    if (!current) return
    this.active.delete(slot)
    const now = this.ctx.currentTime
    const param = current.gain.gain
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now)
    else {
      const v = param.value
      param.cancelScheduledValues(now)
      param.setValueAtTime(v, now)
    }
    param.linearRampToValueAtTime(0, now + fade)
    current.source.stop(now + fade)
  }
  source(slot, buffer, destination) {
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    const gain = level(this.ctx, destination, 0)
    source.connect(gain)
    const entry = { source, gain }
    this.active.set(slot, entry)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      if (this.active.get(slot) !== entry) return
      this.active.delete(slot)
      if (slot === 'voice') this.balance()
    }
    return entry
  }
  loop(slot, buffer, destination, end) {
    const { source, gain } = this.source(slot, buffer, destination)
    source.loop = true
    source.loopEnd = end
    const t = this.ctx.currentTime
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(1, t + 0.28)
    source.start(t)
  }
  async startMusic() {
    const scene = this.scene
    if (!this.themes.has(scene)) this.themes.set(scene, renderTheme(scene))
    try {
      const { buffer, end } = await this.themes.get(scene)
      if (this.scene !== scene || this.musicScene === scene) return
      this.stop('music', 0.16)
      this.musicScene = scene
      this.loop('music', buffer, this.backing, end)
    } catch (err) {
      this.themes.delete(scene)
      console.warn('Could not render the game theme', err)
    }
  }
  set(scene) {
    this.generation++
    this.cancelVoice()
    this.stop('fans', 0.07)
    this.stop('ovation', 0.07)
    this.stop('hit')
    this.scene = scene
    if (!this.ctx) return
    this.balance()
    this.startMusic()
  }
  // Short-lived requests made while the recording is being decoded expire
  // instead of playing a backlog of late gameplay events.
  sample(slot, id, delay = 0, scale = 1) {
    const [bank, bus] =
      slot === 'voice'
        ? [calls, 'voice']
        : slot === 'fans' || slot === 'ovation'
          ? [reactions, 'crowd']
          : [impacts, 'effects']
    if (!this.ctx || this.muted || !this.opt[bus]) return
    if (!this.recording) {
      const generation = this.generation,
        requested = this.ctx.currentTime
      this.ready.then(() => {
        const age = this.ctx.currentTime - requested
        if (this.recording && generation === this.generation && age < delay + 0.13)
          this.sample(slot, id, Math.max(0, delay - age), scale)
      })
      return
    }
    if (slot === 'voice' && this.active.has(slot)) return
    const [a, b, volume] = bank[id]
    const now = this.ctx.currentTime
    const start = now + delay
    const length = b - a
    const attack = slot === 'hit' ? 0.002 : 0.012
    const release = Math.min(length * 0.26, slot === 'hit' ? 0.065 : 0.099)
    this.stop(slot, 0.008)
    const { source, gain } = this.source(slot, this.recording, this.bus[bus])
    const param = gain.gain
    param.setValueAtTime(0, start)
    param.linearRampToValueAtTime(volume * scale, start + attack)
    param.setValueAtTime(volume * scale, start + length - release)
    param.linearRampToValueAtTime(0, start + length)
    source.start(start, a + this.offset, length)
    if (slot === 'voice') this.balance()
  }
  cancelVoice() {
    this.stop('voice')
    if (this.speech) {
      this.speech = null
      window.speechSynthesis.cancel()
    }
    this.balance()
  }
  // The uploaded Bangla track is the default in either interface language.
  // Keep the previous English device voice as an opt-in accessibility option.
  get useDevice() {
    return this.opt.deviceVoice && this.english
  }
  call(id, english, delay = 0) {
    if (!this.ctx || this.muted || !this.opt.voice || this.speech || this.active.has('voice')) return
    if (!this.useDevice) {
      if (id) this.sample('voice', id, delay)
      return
    }
    if (!english) return
    const line = (this.speech = new SpeechSynthesisUtterance(english))
    line.voice = this.english
    line.volume = clampVolume(this.opt.voice)
    line.rate = 1.04
    line.onend = line.onerror = () => {
      if (this.speech === line) {
        this.speech = null
        this.balance()
      }
    }
    this.balance()
    window.speechSynthesis.speak(line)
  }
  startMatch() {
    this.points = this.opportunities = 0
    this.last.clear()
    this.set('court')
    this.call('smashIt', 'Ready!', 0.24)
  }
  serve(first) {
    if (first) this.call(null, "Let's play!")
  }
  hit(d, hits, flightTime) {
    this.sample('hit', racketCue(d), 0, d.i ? 0.86 : 1)
    if (d.shot === 'smash' && this.allowed('smashCrowd', 1.35)) this.sample('fans', 'clap', 0.06, 0.48)
    // Encouragement is only useful while the human can prepare a return.
    if (d.i === 1 && flightTime > 1.4 && (hits === 1 || hits === 2 || hits % 6 === 0)) {
      const count = this.opportunities++
      if (count % 3 === 0 && this.allowed('coach', 5)) {
        const cue = ['attack', 'goForIt', 'harder'][(count / 3) % 3]
        this.call(cue, null, 0.095)
      }
    }
  }
  celebrate(opening) {
    // The first reaction follows the lean. As the crowd reaches its feet,
    // let the original recording swell under the commentator. Schedule the
    // second excerpt on the audio clock only after the first clip ends.
    this.sample('fans', opening, cheerDelay)
    const [from, to] = reactions[opening]
    const duration = to - from
    if (duration < 1.3) {
      this.sample('ovation', duration < 0.57 ? 'roar' : 'applause', cheerDelay + duration, 0.55)
    }
  }
  point({ winner, reason, last, outcome }, hits) {
    const won = winner === 0
    const big = won && reason === 'in' && (last === 'smash' || last === 'jumpSmash')
    if (reason === 'net') this.play('net')
    this.play(won ? 'winPoint' : 'losePoint')
    if (!won) {
      this.celebrate(outcome === 'match' ? 'applause' : reason === 'out' ? 'laugh' : 'whistle')
      return
    }
    this.points++
    const praise =
      outcome === 'game'
        ? 'bravo'
        : last === 'jumpSmash' && big
          ? 'amazed'
          : big
            ? 'greatShot'
            : hits >= 6
              ? 'bravo'
              : 'wellDone'
    // The praise clips have cheering baked in. Avoid stacking a full roar
    // on top of them, and let the final result line follow the last point.
    const speak = outcome !== 'match' && (big || hits >= 6 || this.points % 2 === 1 || outcome === 'game')
    const recorded = speak && this.opt.voice && !this.useDevice
    this.celebrate(recorded ? (big ? 'applause' : 'clap') : outcome === 'match' ? 'roar' : 'cheer')
    if (speak || this.useDevice) {
      this.call(
        speak ? praise : null,
        last === 'jumpSmash'
          ? 'Great smash!'
          : hits > 5
            ? 'Excellent!'
            : hits > 2
              ? 'Nice shot!'
              : 'Point!',
        0.105,
      )
    }
  }
  finish(win) {
    this.set(win ? 'win' : 'loss')
    if (win) {
      this.sample('fans', 'applause')
      this.call('team', 'You win!', 0.16)
    } else this.call(null, 'Game over!')
  }
  preview(bus) {
    if (this.muted || !this.opt[bus]) return
    if (bus === 'voice') this.call('wellDone', 'Nice shot!')
    if (bus === 'effects') this.sample('hit', 'smash')
    if (bus === 'crowd') this.sample('fans', 'cheer')
  }
  allowed(id, spacing) {
    if (!this.ctx) return false
    const now = this.ctx.currentTime
    if (now - (this.last.get(id) ?? -Infinity) < spacing) return false
    this.last.set(id, now)
    return true
  }
  // Original movement, UI, countdown and score cues fill gaps in the recording.
  play(event, data) {
    if (!this.ctx || this.muted || !this.opt.effects) return
    const ctx = this.ctx,
      dest = this.bus.effects,
      t = ctx.currentTime
    const note = (from, to, duration, v, offset = 0) =>
      tone(ctx, dest, from, to, duration, v, 'sine', t + offset)
    const rush = (d, v, a, b) => noise(ctx, this.noise, dest, d, v, a, b, t)
    if (event === 'tap' && this.allowed('tap', 0.066)) {
      note(550, 840, 0.09, 0.13)
      rush(0.06, 0.12, 3500, 1900)
    } else if (event === 'step' && this.allowed('step', 0.092)) {
      const level = data === -1 ? 0.45 : 1
      rush(0.085, 0.16 * level, 450, 290)
      if (this.allowed('squeak', 1.32)) note(1090, 1790, 0.1, 0.036 * level)
    } else if ((event === 'jump' || event === 'dive') && this.allowed('move', 0.16))
      rush(0.36, 0.24, 1750, 500)
    else if (event === 'land' && this.allowed('land', 0.1)) rush(0.17, 0.47, 430, 170)
    else if (event === 'net') rush(0.29, 0.38, 560, 1220)
    else if (event === 'winPoint' || event === 'losePoint') {
      const won = event === 'winPoint'
      for (let i = 0; i < 3; i++) {
        const f = (won ? 660 : 330) * 2 ** ((won ? i : -i) * 0.25)
        note(f, f, 0.33, 0.093, i * 0.098)
      }
    } else if (event === 'tick') note(580, 510, 0.18, 0.21)
  }
}
