import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const html = await readFile(process.env.GAME_HTML || 'dist/index.html')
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
    localStorage.badminton1 = JSON.stringify({ quality: 0 })
    window.opening = []
    document.addEventListener('animationstart', (e) => {
      if (e.target.closest('#loader')) window.opening.push(e.animationName)
    })
  })
  await page.route('https://appassets.androidplatform.net/**', (route) =>
    route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }),
  )
  const ready = async () => {
    await page.waitForSelector('#loader', { state: 'detached', timeout: 60000 })
    await page.waitForSelector('.home #portrait[data-loaded]')
  }
  const tap = (action) => page.locator('[data-do="' + action + '"]').tap()
  const portrait = async (side) => {
    const canvas = page.locator('#portrait[data-full=' + side + '][data-loaded]:not([data-spinning])')
    await canvas.waitFor()
    return canvas.evaluate((el) => el.toDataURL())
  }
  await page.goto('https://appassets.androidplatform.net/index.html')
  await ready()
  const events = await page.evaluate(() => window.opening)
  for (const name of ['shuttle-in', 'court-ink', 'opening-out']) assert.ok(events.includes(name), name)
  await tap('profile')
  await tap('locker')
  const front = await portrait('front')
  await tap('turn')
  const back = await portrait('back')
  assert.ok(front !== back)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await tap('turn')
  assert.ok((await portrait('front')) !== back)
  await page.reload()
  await ready()
  assert.deepEqual(await page.evaluate(() => window.opening), ['opening-out'])
  assert.equal(await page.locator('.home').evaluate((el) => el.getAnimations({ subtree: true }).length), 0)
  assert.deepEqual(errors, [])
  console.log('Opening, mobile menu, locker rotation and reduced motion verified')
} finally {
  await browser.close()
}
