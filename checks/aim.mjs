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
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e))
  await page.addInitScript(() => {
    localStorage.badminton1 = JSON.stringify({ quality: 0, bn: false })
  })
  await page.route('https://appassets.androidplatform.net/**', (route) =>
    route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }),
  )
  await page.goto('https://appassets.androidplatform.net/index.html')
  await page.locator('[data-do=play]').tap()
  await page.waitForSelector('#faceoff')
  await page.waitForSelector('#hint:not(.big)', { timeout: 60000 })
  assert.deepEqual(await page.locator('#score b').allTextContents(), ['0', '0'])
  const marker = () =>
    page.locator('#aim').evaluate((el) => {
      const box = el.getBoundingClientRect()
      return el.hidden ? null : [box.x, box.y]
    })
  await page.touchscreen.tap(127, 340)
  const tap = await marker()
  assert.ok(Math.abs(tap[0] - 127) < 4 && Math.abs(tap[1] - 340) < 4)
  await page.touchscreen.tap(205, 490)
  assert.equal(await marker(), null)
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const { x, y, width, height } = await page.locator('#clear').boundingBox()
  const button = { x: x + width / 2, y: y + height / 2, id: 1 }
  await touch('touchStart', button)
  await touch('touchMove', { ...button, x: button.x - 36, y: button.y - 45 })
  const deep = await marker()
  assert.ok(deep[0] < 155 && deep[1] < 345)
  await touch('touchMove', { ...button, x: button.x + 34, y: button.y + 35 })
  const short = await marker()
  assert.ok(short[0] > deep[0] + 50 && short[1] > deep[1] + 24)
  await touch('touchCancel')
  assert.equal(await marker(), null)
  await page.keyboard.press('7')
  assert.ok((await marker())[0] < 155)
  await touch('touchStart', button)
  await touch('touchMove', { ...button, x: button.x - 24, y: button.y - 28 })
  await touch('touchEnd')
  assert.equal(await marker(), null)
  await page.waitForFunction(() => document.querySelector('#score .scored b')?.textContent === '1', null, {
    timeout: 60000,
  })
  assert.deepEqual(errors, [])
  console.log(
    'Ready animation, court projection, drag depth and width, cancel, number keys, service and point verified',
  )
} finally {
  await browser.close()
}
