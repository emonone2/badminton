import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { attachRooms } from '../server/rooms.mjs'
import assert from 'node:assert/strict'
const html = await readFile('dist/index.html')
const server = createServer((req, res) => res.writeHead(200, { 'Content-Type': 'text/html' }).end(html))
const wss = attachRooms(server)
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const url = 'http://127.0.0.1:' + server.address().port
const errors = []
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
})
async function page(mobile) {
  const p = await browser.newPage({
    viewport: mobile ? { width: 360, height: 640 } : { width: 800, height: 490 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  p.on('pageerror', (err) => {
    console.error(err)
    errors.push(err)
  })
  await p.addInitScript((mobile) => {
    localStorage.setItem(
      'badminton1',
      JSON.stringify({
        bn: false,
        quality: 0,
        assist: mobile,
        kit: mobile
          ? { nickname: 'নীল', racket: 1, shirt: 0x009afa }
          : { nickname: 'Zara', racket: 2, frame: 0xfa4532 },
      }),
    )
    const native = AudioBufferSourceNode.prototype.start
    window.clips = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 39) clips.push(args[1])
      return native.apply(this, args)
    }
    window.matchLog = []
    window.WebSocket = class extends WebSocket {
      constructor(...a) {
        super(...a)
        this.addEventListener('message', (event) => {
          const m = JSON.parse(event.data)
          if (m.type === 'frame' && m.match) matchLog.push({ ...m.match, players: m.players })
        })
      }
    }
  }, mobile)
  p.pressButton = async (action) => {
    const b = p.locator('[data-do="' + action + '"]')
    return mobile ? b.tap() : b.click()
  }
  await p.goto(url)
  await p.pressButton('online')
  return p
}
try {
  const [a, b] = await Promise.all([page(false), page(true)])
  await a.pressButton('create')
  const code = await a.locator('.roomcode').innerText()
  console.log('Created room', code)
  await b.locator('#roomCode').fill(code)
  await b.pressButton('join')
  await Promise.all([a.pressButton('ready'), b.pressButton('ready')])
  console.log('Both ready')
  await Promise.all([a, b].map((p) => p.waitForFunction(() => matchLog.at(-1)?.phase === 'serve')))
  await a.keyboard.down('a')
  await a.waitForTimeout(165)
  await a.keyboard.up('a')
  await a.keyboard.press('j')
  await Promise.all([a, b].map((p) => p.waitForFunction(() => matchLog.at(-1)?.score.points[0] === 1)))
  for (const [i, p] of [a, b].entries()) {
    const names = await p.locator('#score span').allTextContents()
    assert.deepEqual(names, i ? ['নীল', 'Zara'] : ['Zara', 'নীল'])
    const points = await p.locator('#score b').allTextContents()
    assert.deepEqual(points, i ? ['0', '1'] : ['1', '0'])
    const data = await p.evaluate(() => ({
      clips,
      matchLog,
      info: document.querySelector('#netInfo').textContent,
    }))
    console.log('Player', i, points, data.info, data.clips)
    assert.ok(data.clips.some((t) => Math.abs(t - 0.518) < 0.04))
    assert.ok(data.clips.some((t) => [18.71, 3.259, 26.801].some((t0) => Math.abs(t - t0) < 0.04)))
    assert.match(data.info, /Live.*ms/)
    assert.equal(data.matchLog.filter((f) => f.phase === 'play').length, 1)
    const start = data.matchLog.find((f) => f.phase === 'play').players[1]
    const end = data.matchLog.find((f) => f.phase === 'point').players[1]
    const distance = Math.hypot(end[0] - start[0], end[1] - start[1])
    assert.ok(distance > 1.5 && distance < 2.15)
    const target = data.matchLog.find((f) => f.phase === 'play').flight
    assert.ok(Math.hypot(target.x - end[0], target.z - end[1]) < 0.25)
  }
  await a.pressButton('pause')
  await b.waitForFunction(() => document.querySelector('#netInfo').textContent.includes('paused'))
  await a.pressButton('resume')
  await b.waitForFunction(() => document.querySelector('#netInfo').textContent.includes('Live'))
  const rejoined = new Promise((resolve) => wss.once('connection', resolve))
  ;[...wss.clients][1].terminate()
  await rejoined
  await b.waitForFunction(
    () => matchLog.length >= 5 && document.querySelector('#netInfo').textContent.includes('Live'),
  )
  await b.pressButton('pause')
  await b.pressButton('home')
  await a.waitForSelector('[role=alert]')
  assert.match(await a.locator('[role=alert]').innerText(), /left/)
  console.log('Pause, reconnection and leave verified')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  wss.close()
  server.close()
}
