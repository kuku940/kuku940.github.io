import { test } from 'node:test'
import assert from 'node:assert/strict'
import { preview } from 'astro'
import { chromium } from 'playwright'
import sharp from 'sharp'

test('星轨特快按需上车，途中改线，停靠后带车票与亲手画的轨道回家', async (t) => {
  const server = await preview({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' })
  t.after(() => server.stop())
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const errors = [],
    requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (r.url().includes('/play/star-rail/')) requests.push(new URL(r.url()).pathname)
  })
  page.setDefaultTimeout(6500)
  await page.goto('http://127.0.0.1:' + server.port + '/')
  await page.waitForSelector('.star-express')
  assert.equal(requests.filter((u) => u.endsWith('.webp')).length, 0)
  await page.tap('.star-express')
  await page.tap('#board')
  await page.tap('[data-line=spiral]')
  await page.tap('#go')
  await page.tap('#act')
  await page.tap('#edit')
  await page.mouse.move(24, 248)
  await page.mouse.down()
  await page.mouse.move(196, 525, { steps: 16 })
  await page.mouse.move(360, 295, { steps: 16 })
  await page.mouse.up()
  await page.tap('#go')
  await page.tap('#stop')
  assert.equal(await page.isVisible('#pause'), true)
  await page.tap('#play')
  await page.tap('#next')
  await page.tap('#act')
  await page.tap('#next')
  await page.tap('#act')
  for (const [x, y] of [
    [0.22, 0.41],
    [0.72, 0.54],
    [0.44, 0.66],
  ])
    await page.touchscreen.tap(x * 390, y * 844)
  assert.match(await page.innerText('#talk'), /三颗/)
  await page.tap('#act')
  await page.tap('#next')
  await page.tap('#act')
  await page.tap('#photo')
  await page.tap('#act')
  await page.tap('#next')
  assert.match(await page.innerText('#location'), /时间/)
  await page.tap('#next')
  await page.tap('#act')
  await page.tap('#print')
  const [ticket] = await Promise.all([page.waitForEvent('download'), page.tap('#save')])
  const file = await sharp(await ticket.path()).metadata()
  assert.deepEqual([file.width, file.height], [1080, 1320])
  const line = await page.evaluate(() => JSON.parse(localStorage.getItem('bubu:railway:v1')).line)
  assert.equal(line.length, 193)
  assert.ok(line[0].x < 0.1 && line.at(-1).x > 0.9)
  await page.tap('#return')
  await page.waitForSelector('.rail-line.changed')
  assert.deepEqual(errors, [])
})
