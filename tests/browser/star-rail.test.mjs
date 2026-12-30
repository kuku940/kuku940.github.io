import './annotations.mjs';
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { preview } from 'astro'
import { chromium } from 'playwright'
import sharp from 'sharp'

let server, browser, url
before(async () => {
  server = await preview({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' })
  url = 'http://127.0.0.1:' + server.port + '/'
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
})
after(async () => {
  await browser?.close()
  await server?.stop()
})

async function open(t) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(9000)
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  return page
}

async function board(t) {
  const page = await open(t)
  const now = Date.now()
  await page.clock.install({ time: now })
  await page.clock.pauseAt(now + 1000)
  await page.goto(url + 'play/star-rail/')
  await page.tap('#board')
  await page.waitForSelector('#go')
  return page
}

async function lastStation(page) {
  for (let i = 0; i < 5; i++) await page.tap('#next')
  assert.equal(await page.innerText('#location'), '宇宙尽头')
}

test('星轨特快按需上车，途中改线，停靠后带车票与亲手画的轨道回家', async (t) => {
  const page = await open(t)
  const requests = []
  page.on('request', (r) => {
    if (r.url().includes('/play/star-rail/')) requests.push(new URL(r.url()).pathname)
  })
  await page.goto(url)
  await page.waitForSelector('.star-express')
  assert.equal(requests.filter((u) => u.endsWith('.webp')).length, 0)
  await page.tap('.star-express')
  await page.tap('#board')
  await page.tap('[data-line=spiral]')
  assert.equal(await page.evaluate(() => localStorage.getItem('bubu:recent:/play/star-rail/')), null)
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
  assert.equal(await page.getAttribute('#continue-play', 'href'), '/play/star-rail/')
  await page.goto(url + 'games/?recent')
  const card = page.locator('#arcade .row:visible')
  assert.equal(await card.locator('h3 a').getAttribute('href'), '/play/star-rail/')
  await card.locator('.bookmark').tap()
  await page.goto(url + 'favorites/')
  assert.equal(await page.innerText('.row:visible h3'), '星轨特快')
})

test('短轨道到站即可触碰微光，重新检票仍能读回原轨道', async (t) => {
  const page = await board(t)
  await page.mouse.move(40, 230)
  await page.mouse.down()
  await page.mouse.move(56, 230, { steps: 4 })
  await page.mouse.up()
  assert.equal(await page.innerText('#lineName'), '自由航线')
  await page.tap('#go')
  await lastStation(page)
  await page.clock.runFor(96)
  await page.touchscreen.tap(195, 388)
  assert.equal(await page.getAttribute('body', 'data-mode'), 'reveal')
  await page.clock.runFor(650)
  assert.equal(await page.isVisible('#finish'), true)
  await page.reload()
  await page.tap('#board')
  await page.waitForSelector('#map')
  assert.equal(await page.innerText('#lineName'), '自由航线')
})

test('改轨道期间不消耗加速，回到车上后才继续计时', async (t) => {
  const page = await board(t)
  await page.tap('#go')
  await page.tap('#boost')
  await page.clock.runFor(400)
  const progress = () => page.locator('#measure').evaluate((el) => el.style.transform)
  const before = await progress()
  await page.tap('#edit')
  await page.clock.runFor(3500)
  await page.tap('#go')
  assert.equal(await progress(), before)
  await page.clock.runFor(200)
  assert.equal(await page.innerText('#boost'), '疾驰中')
  assert.notEqual(await progress(), before)
  await page.clock.runFor(2200)
  assert.equal(await page.innerText('#boost'), '加速')
})

test('自然抵达终点后快捷键不能覆盖照片，存储写入失败仍可领票', async (t) => {
  const page = await board(t)
  await page.evaluate(() => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'bubu:railway:v1') throw new DOMException('Full', 'QuotaExceededError')
      write.call(this, key, value)
    }
  })
  await page.tap('#go')
  await page.clock.runFor(300)
  await page.keyboard.press('p')
  assert.equal(await page.isVisible('#tip'), true)
  await lastStation(page)
  await page.clock.runFor(12300)
  assert.equal(await page.getAttribute('body', 'data-mode'), 'light')
  assert.equal(await page.isVisible('#photo'), false)
  await page.keyboard.press('p')
  assert.equal(await page.isVisible('#tip'), false)
  await page.touchscreen.tap(195, 388)
  await page.clock.runFor(650)
  assert.equal(await page.isVisible('#saveWarning'), true)
  await page.tap('#print')
  assert.equal(await page.isVisible('#save'), true)
  assert.equal(await page.evaluate(() => localStorage.getItem('bubu:railway:v1')), null)
})

test('开启动效时可以从游乐场上车再返回首页', async (t) => {
  const page = await open(t)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(url + 'games/')
  await page.click('[data-entry=star-rail] h3 a')
  await page.waitForSelector('#board')
  await page.click('#home')
  await page.waitForSelector('.star-express')
})

test('中途回家后从原车站和轨道继续，抵达终点后清除续程入口', async (t) => {
  const page = await board(t)
  await page.tap('[data-line=heart]')
  await page.tap('#go')
  await page.tap('#act')
  await page.tap('#next')
  await page.tap('#photo')
  await page.tap('#home')
  await page.waitForSelector('#continue-play[href]')
  const savedPhoto = () => page.evaluate(() => JSON.parse(localStorage['bubu:railway:resume:v1']).image)
  const first = await savedPhoto()
  assert.match(first, /^data:image\//)
  assert.equal(await page.getAttribute('#continue-play', 'href'), '/play/star-rail/#resume')
  assert.match(await page.innerText('#continue-play'), /继续上次/)
  await page.tap('#continue-play')
  await page.waitForSelector('#ride:visible')
  assert.equal(await page.innerText('#location'), '土星大弯道')
  await page.tap('#edit')
  assert.equal(await page.innerText('#lineName'), '双星相遇')
  await page.tap('[data-line=bolt]')
  await page.tap('#go')
  await page.tap('#next')
  await page.goto(url + 'games/?recent')
  assert.ok((await savedPhoto()) === first, '再次中断旅程后保留手动拍下的车票照片')
  await page.tap('[data-entry=star-rail] h3 a')
  await page.waitForSelector('#ride:visible')
  assert.equal(await page.innerText('#location'), '天空之海')
  await page.tap('#edit')
  assert.equal(await page.innerText('#lineName'), '闪电风暴')
  await page.tap('#go')
  for (let i = 0; i < 3; i++) await page.tap('#next')
  await page.tap('#act')
  await page.clock.runFor(650)
  await page.tap('#print')
  await page.tap('#return')
  await page.waitForSelector('#continue-play[href]')
  assert.equal(await page.getAttribute('#continue-play', 'href'), '/play/star-rail/')
  assert.match(await page.innerText('#continue-play'), /再玩一次/)
})
