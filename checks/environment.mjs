import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const html = await readFile('dist/index.html')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 640 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await page.route('https://badminton.test/**', (route) =>
    route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }),
  )
  await page.addInitScript(() => {
    if (!localStorage.badminton1) localStorage.badminton1 = JSON.stringify({ period: 0 })
  })
  await page.goto('https://badminton.test/')
  const button = (action) => page.locator('[data-do="' + action + '"]')
  const zoom = async (value) =>
    page.waitForFunction((v) => JSON.parse(localStorage.badminton1).zoom === v, value)
  const selected = async (index) =>
    assert.equal(await button('set-period-' + index).getAttribute('aria-pressed'), 'true')
  await selected(2)
  assert.equal(await button('set-period-0').count(), 0)
  await button('mode-next').tap()
  assert.equal(await page.locator('.match-mode').getAttribute('data-mode'), '1')
  await button('mode-prev').tap()
  await button('settings').tap()
  const tint = page.locator('#netColor')
  assert.equal(await tint.inputValue(), '#ffda25')
  await page.locator('[data-net="#46caff"]').tap()
  assert.equal(await tint.inputValue(), '#46caff')
  assert.equal(await page.locator('.net-label output').textContent(), 'আকাশি')
  assert.equal(await page.locator('[data-net][aria-pressed=true]').count(), 1)
  assert.ok(await button('set-assist-1').evaluate((b) => b.classList.contains('chosen')))
  await button('set-assist-0').tap()
  await button('done').tap()
  await button('setup').tap()
  assert.equal(await button('set-period-0').count(), 0)
  assert.ok(await button('set-assist-0').evaluate((b) => b.classList.contains('chosen')))
  await button('close').tap()
  await button('set-period-1').tap()
  await selected(1)
  await button('play').tap()
  assert.ok(await page.locator('#jump svg').isVisible())
  await button('zoom-in').tap()
  await zoom(110)
  await button('zoom-reset').tap()
  await zoom(100)

  // Browser-generated multi-touch events trigger the normal pointer capture
  // and cancellation paths, including simultaneous stick and shot input.
  const session = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const left = { x: 120, y: 302, id: 1 }
  await touch('touchStart', left, { x: 220, y: 302, id: 2 })
  await touch('touchMove', left, { x: 260, y: 302, id: 2 })
  await touch('touchEnd')
  await zoom(140)
  const center = async (id, n) => {
    const { x, y, width, height } = await page.locator('#' + id).boundingBox()
    return { x: x + width / 2, y: y + height / 2, id: n }
  }
  const stick = await center('stick', 1),
    clear = await center('clear', 2)
  await touch('touchStart', stick, clear)
  await touch('touchMove', { ...stick, x: stick.x + 28 }, clear)
  await touch('touchEnd')
  await zoom(140)
  await button('pause').tap()
  await button('settings').tap()
  assert.equal(await tint.inputValue(), '#46caff')
  await tint.fill('#ad20fc')
  assert.equal(await page.locator('.net-label output').textContent(), '#AD20FC')
  assert.equal(await page.locator('[data-net][aria-pressed=true]').count(), 0)
  await button('done').tap()
  await selected(1)
  assert.equal(await button('set-period-0').count(), 0)
  await button('set-period-2').tap()
  await selected(2)
  await button('zoom-in').tap()
  await zoom(150)
  await button('resume').tap()
  await page.setViewportSize({ width: 850, height: 510 })
  await page.keyboard.press('=')
  await zoom(160)
  assert.ok(await button('zoom-in').isDisabled())
  await page.keyboard.press('0')
  await zoom(100)
  await page.mouse.wheel(0, 120)
  await zoom(90)
  await page.keyboard.press('-')
  await zoom(80)
  assert.ok(await button('zoom-out').isDisabled())
  await page.reload()
  await button('settings').tap()
  assert.equal(await tint.inputValue(), '#ad20fc')
  await page.locator('[data-net="#ffda25"]').tap()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.badminton1).netColor), 0xffda25)
  await button('done').tap()
  await button('setup').tap()
  assert.equal(await button('set-period-0').count(), 0)
  assert.ok(await button('set-assist-0').evaluate((b) => b.classList.contains('chosen')))
  await button('set-assist-1').tap()
  await button('close').tap()
  await selected(2)
  await button('play').tap()
  assert.ok(await button('zoom-out').isDisabled())
  // At 0.8x in landscape both fixtures must be visible, even on the low
  // graphics path. Sample the game canvas before the HUD is composited.
  await page.waitForFunction(() => {
    const court = document.querySelector('#stage canvas')
    const { width, height } = court
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    ctx.drawImage(court, (width - height) / 2, height * 0.28, height, height * 0.2, 0, 0, 320, 64)
    return [64, 184].every((x) => {
      const { data } = ctx.getImageData(x, 0, 72, 64)
      let golden = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] > 240 && data[i + 1] > 210 && data[i + 2] > 120 && data[i + 2] < 244) golden++
      }
      return golden >= 12
    })
  })
  assert.deepEqual(errors, [])
  console.log(
    'Net color presets, custom color on pause, saved day fallback, dusk, night floodlights, pause, touch zoom, stick + shot, keyboard, wheel and reload passed',
  )
} finally {
  await browser.close()
}
