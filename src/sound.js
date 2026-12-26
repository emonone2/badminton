// Original Web Audio arrangements and impact sounds. No network or audio files.
const themes = {
  menu: [
    96,
    [
      50, 57, 62, 64, 66, 69, 64, 57, 47, 54, 61, 62, 66, 69, 66, 62, 43, 50, 59, 62, 66, 64, 59, 50, 45,
      52, 59, 61, 64, 69, 61, 57,
    ],
  ],
  court: [
    118,
    [
      42, 54, 61, 54, 45, 54, 59, 61, 38, 50, 57, 62, 45, 57, 59, 57, 40, 52, 59, 64, 43, 52, 57, 55, 45,
      57, 64, 61, 45, 59, 57, 52,
    ],
  ],
  win: [140, [50, 54, 57, 62, 66, 69, 74, 78, 81, 78, 74, 69, 71, 73, 74, 86]],
  loss: [76, [47, 54, 62, 61, 59, 57, 54, 50, 43, 50, 55, 59, 57, 54, 50, 47]],
}
export class Sound {
  constructor(settings) {
    this.opt = settings
    this.scene = 'menu'
    this.idx = 0
    this.voice = null
    const load = () => {
      const voices = window.speechSynthesis?.getVoices() || []
      this.voice =
        voices.find(
          (v) => v.lang.startsWith('en') && /natural|premium|Google|Samantha|Daniel|Aria/i.test(v.name),
        ) || voices.find((v) => v.lang.startsWith('en') && !/espeak|robot/i.test(v.name))
    }
    load()
    window.speechSynthesis?.addEventListener('voiceschanged', load)
  }
  begin() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume()
      return
    }
    if (!window.AudioContext) return
    const ctx = (this.ctx = new AudioContext())
    this.master = ctx.createDynamicsCompressor()
    this.master.connect(ctx.destination)
    this.bus = {}
    for (let id of ['music', 'effects', 'crowd']) {
      const g = (this.bus[id] = ctx.createGain())
      g.connect(this.master)
      let delay = ctx.createDelay()
      delay.delayTime.value = 0.147
      const reverb = ctx.createGain()
      reverb.gain.value = 0.115
      g.connect(delay).connect(reverb).connect(this.master)
    }
    this.sync()
    this.buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = this.buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const bed = ctx.createBufferSource()
    bed.buffer = this.buffer
    bed.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 690
    const gain = ctx.createGain()
    gain.gain.value = 0.085
    bed.connect(filter).connect(gain).connect(this.bus.crowd)
    bed.start()
    this.next = ctx.currentTime
    setInterval(() => this.schedule(), 90)
  }
  sync() {
    if (!this.ctx) return
    for (let key in this.bus)
      this.bus[key].gain.setTargetAtTime(
        this.opt.mute || document.hidden ? 0 : this.opt[key] / 100,
        this.ctx.currentTime,
        0.026,
      )
    if (this.opt.mute || document.hidden) window.speechSynthesis?.cancel()
  }
  set(id) {
    this.scene = id
    this.idx = 0
  }
  schedule() {
    let now = this.ctx.currentTime
    if (this.next < now) this.next = now
    const [bpm, notes] = themes[this.scene]
    while (this.next < now + 0.15) {
      const i = this.idx++ % notes.length,
        n = notes[i],
        f = 440 * 2 ** ((n - 69) / 12),
        t = this.next - now
      if (i % 2 === 0 || i % 5 === 0) this.tone(f, f, 0.55, 0.12, 'sine', t, 'music')
      if (i % 4 === 0) {
        this.tone(f / 2, f / 2, 1, 0.13, 'triangle', t, 'music')
        this.tone(145, 45, 0.19, 0.28, 'sine', t, 'music')
      }
      if (i % 4 === 2) this.noise(0.16, 0.062, 2500, 1700, t, 'music')
      if (i % 2 === 1) this.noise(0.066, 0.045, 8100, 4400, t, 'music')
      this.next += 30 / bpm
    }
  }
  envelope(node, dur, vol, start, bus, attack = 0.006) {
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(vol, start + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
    node.connect(gain).connect(this.bus[bus])
  }
  tone(f, to, d, v, type = 'sine', delay = 0, bus = 'effects') {
    if (!this.ctx) return
    const t = this.ctx.currentTime + delay,
      o = this.ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(to, t + d)
    this.envelope(o, d, v, t, bus)
    o.start(t)
    o.stop(t + d + 0.01)
  }
  noise(d, v, f, to, delay = 0, bus = 'effects', attack) {
    if (!this.ctx) return
    const t = this.ctx.currentTime + delay,
      s = this.ctx.createBufferSource(),
      filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 1.6
    filter.frequency.setValueAtTime(f, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + d)
    s.buffer = this.buffer
    s.loop = true
    s.connect(filter)
    this.envelope(filter, d, v, t, bus, attack)
    s.start(t, Math.random())
    s.stop(t + d + 0.01)
  }
  play(event, data) {
    if (!this.ctx || this.opt.mute) return
    const tone = this.tone.bind(this),
      noise = this.noise.bind(this)
    if (event === 'tap') {
      tone(550, 840, 0.09, 0.15)
      noise(0.06, 0.15, 3500, 1900)
    }
    if (event === 'hit') {
      const big = data.shot === 'smash',
        v = big ? 1 : 0.63
      tone(big ? 470 : 770, 125, 0.14, 0.52 * v, 'triangle')
      tone(1380, 650, 0.063, 0.26 * v)
      noise(0.115, v, 6100, 1200)
      noise(big ? 0.58 : 0.43, 0.25 * v, 3200, 450, 0.015)
      if (big) noise(0.29, 0.68, 850, 135)
    }
    if (event === 'step') {
      noise(0.085, 0.17, 450, 290)
      if (Math.random() < 0.19) tone(1090, 1790, 0.1, 0.05)
    }
    if (event === 'jump' || event === 'dive') noise(0.36, 0.3, 1750, 500)
    if (event === 'land') noise(0.17, 0.55, 430, 170)
    if (event === 'net') noise(0.29, 0.43, 560, 1220)
    if (event === 'point') {
      for (let i = 0; i < 6; i++) noise(1.78, 0.27, 570 + i * 260, 820 + i * 185, 0.045 * i, 'crowd', 0.23)
      for (let i = 0; i < 25; i++)
        noise(0.13, 0.15, 1300 + Math.random() * 1200, 720, Math.random() * 1.27, 'crowd')
      for (let i = 0; i < 3; i++) {
        let f = (data ? 660 : 330) * 2 ** ((data ? i : -i) * 0.25)
        tone(f, f, 0.38, 0.18, 'sine', i * 0.112)
      }
    }
    if (event === 'tick') tone(580, 510, 0.18, 0.24)
  }
  say(str) {
    if (!this.voice || !this.opt.voice || this.opt.mute || document.hidden) return
    const u = new SpeechSynthesisUtterance(str)
    u.voice = this.voice
    u.volume = this.opt.voice / 100
    u.rate = 1.04
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  }
}
