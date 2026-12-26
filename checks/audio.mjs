// Run against an actual Web Audio implementation, including the production
// standalone game. CHROMIUM_PATH may point to an installed system Chromium.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'],
})
const errors = []
function monitor(page) {
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('Could not ')) errors.push(msg.text())
  })
}
async function mixer() {
  const script = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      import {Sound} from './src/sound.js'
      import mp3 from './src/audio/badminton.mp3'
      import {impacts,calls,reactions} from './src/audio/cues.js'
      window.banks={hit:impacts,voice:calls,fans:reactions}
      window.s=new Sound({music:60,effects:80,crowd:60,voice:75,mute:false},mp3)
      document.querySelector('button').onclick=()=>s.begin()
    `,
    },
    bundle: true,
    write: false,
    loader: { '.mp3': 'binary' },
  })
  const p = await browser.newPage()
  monitor(p)
  await p.setContent('<button>Audio</button>')
  await p.addScriptTag({ content: script.outputFiles[0].text })
  await p.click('button')
  await p.waitForFunction(() => window.s.recording && s.musicScene === 'menu')
  const results = await p.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const check = (ok, message) => {
      if (!ok) throw Error(message)
    }
    const meters = {}
    for (const [key, node] of Object.entries({ ...s.bus, master: s.master })) {
      const analyzer = (meters[key] = s.ctx.createAnalyser())
      analyzer.fftSize = 8192
      node.connect(analyzer)
    }
    const peaks = (id) => {
      const samples = new Float32Array(meters[id].fftSize)
      meters[id].getFloatTimeDomainData(samples)
      return Math.max(...samples.map(Math.abs))
    }
    check(s.recording.duration > 39.95 && s.recording.duration < 40.1, 'MP3 duration')
    check(s.recording.numberOfChannels === 2, 'stereo')
    await wait(480)
    for (const id of ['music', 'crowd']) check(peaks(id) > 0.001, id + ' inaudible')
    const ambient = s.active.get('background').source
    check(ambient.loop, 'ambient loop')
    const bed = ambient.buffer.getChannelData(0)
    check(Math.abs(bed[0] - bed.at(-1)) < 0.03, 'ambient seam')
    const played = {}
    for (const [slot, bank] of Object.entries(banks)) {
      const bus = { hit: 'effects', fans: 'crowd', voice: 'voice' }[slot]
      for (const [id, [from, to]] of Object.entries(bank)) {
        check(from >= 0 && to > from && to + s.offset < s.recording.duration, id + ' beyond recording')
        s.sample(slot, id)
        const before = s.active.get(slot)
        check(before.source.buffer === s.recording, 'recording not used')
        if (slot === 'voice') {
          s.call('wellDone')
          check(before === s.active.get(slot), 'overlapping speech')
        }
        await wait(128)
        played[id] = peaks(bus)
        check(played[id] > 0.003, id + ' silent')
        if (slot === 'voice') check(s.backing.gain.value < 0.6, 'music ducking')
        s.stop(slot)
        if (slot === 'voice') s.balance()
        await wait(220)
      }
    }
    for (const event of ['jump', 'step', 'dive', 'land', 'tick', 'tap', 'net', 'winPoint', 'losePoint']) {
      s.play(event, 1)
      await wait(110)
      const value = peaks('effects')
      check(value > 0.001, event + ' silent')
      played[event] = value
      await wait(460)
    }
    for (const bus of Object.keys(s.bus)) {
      const v = s.opt[bus]
      s.opt[bus] = 0
      s.sync()
      await wait(365)
      s.preview(bus)
      await wait(90)
      check(peaks(bus) < 0.0001, bus + ' volume zero failed')
      s.opt[bus] = v
      s.sync()
      await wait(220)
    }
    s.startMatch()
    await wait(540)
    check(s.active.has('voice') && peaks('voice') > 0.005, 'intro')
    s.set('menu')
    check(!s.active.has('voice'), 'scene transition did not stop voice')
    s.set('court')
    s.finish(true)
    await wait(470)
    check(s.active.has('voice') && s.musicScene === 'win', 'win')
    s.finish(false)
    await wait(450)
    check(s.musicScene === 'loss', 'loss music')
    for (const [id, theme] of s.themes) {
      const { buffer, end } = await theme
      const m = buffer.getChannelData(0)
      check(Math.abs(m[0] - m[Math.round(end * buffer.sampleRate) - 1]) < 0.01, id + ' music seam')
    }
    const loop = s.active.get('music').source
    check(loop.loop && loop.loopEnd > 5, 'theme loop')
    s.preview('voice')
    s.opt.mute = true
    s.sync()
    await wait(420)
    check(peaks('master') < 0.0001 && !s.active.has('voice'), 'mute')
    s.opt.mute = false
    s.sync()
    await wait(420)
    check(peaks('master') > 0.001, 'unmute')
    return {
      rate: s.recording.sampleRate,
      duration: s.recording.duration,
      offset: s.offset,
      events: Object.keys(played).length,
      loops: s.themes.size + 1,
    }
  })
  console.log('Mixer playback verified', results)
  await p.close()
}

async function game(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 360, height: 640 } : { width: 760, height: 480 },
    isMobile: touch,
    hasTouch: touch,
  })
  monitor(p)
  const html = await readFile('dist/index.html')
  await p.route('https://badminton.test/**', (route) =>
    route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }),
  )
  await p.addInitScript(() => {
    const log = (window.log = { decodes: 0, cues: [], loops: 0 })
    const decode = AudioContext.prototype.decodeAudioData
    AudioContext.prototype.decodeAudioData = function (...args) {
      window.ctx = this
      log.decodes++
      return decode.apply(this, args)
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.context === window.ctx) {
        if (this.buffer?.duration > 39) log.cues.push(args[1])
        if (this.loop && this.loopEnd > 0) log.loops++
      }
      return start.apply(this, args)
    }
  })
  await p.goto('https://badminton.test/')
  const press = async (id) => {
    const el = p.locator('[data-do="' + id + '"]')
    await (touch ? el.tap() : el.click())
  }
  await p.waitForSelector('.home')
  assert.equal(await p.evaluate(() => window.log.decodes), 0)
  await press('settings')
  await p.waitForFunction(() => log.loops === 2 && ctx.state === 'running')
  for (const [id, v] of Object.entries({ effects: 66, crowd: 48, voice: 73, music: 25 }))
    await p.locator('#' + id).fill(String(v))
  await p.waitForFunction(() => log.cues.length >= 3)
  await press('done')
  await press('mode-next')
  await press('play')
  await p.waitForSelector('#hint:not(.big)')
  if (touch) await p.locator('#clear').tap()
  else await p.keyboard.press('KeyJ')
  await p.waitForFunction(() => log.cues.some((t) => Math.abs(t - 0.518) < 0.04))
  await p.waitForFunction(() => document.querySelector('#rally').textContent.length > 0)
  await p.waitForFunction(() => document.querySelector('#hint').classList.contains('big'))
  await press('mute')
  await press('mute')
  await press('pause')
  await press('resume')
  await press('pause')
  await press('home')
  const log = await p.evaluate(() => window.log)
  assert.equal(log.decodes, 1)
  assert.ok(log.loops >= 4)
  assert.ok(
    log.cues.some((t) => Math.abs(t - 31.421) < 0.04),
    'No intro recorded',
  )
  assert.ok(
    log.cues.some(
      (t) => Math.abs(t - 18.71) < 0.04 || Math.abs(t - 26.801) < 0.04 || Math.abs(t - 3.259) < 0.04,
    ),
    'No score reaction',
  )
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.badminton1).voice), 73)
  console.log(touch ? 'Touch' : 'Keyboard', log)
  await p.close()
}
try {
  await mixer()
  await game(false)
  await game(true)
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
