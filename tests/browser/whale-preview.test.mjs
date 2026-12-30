import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preview } from 'astro';
import { chromium } from 'playwright';

test('whale storyboard loads only the selected scene and supports direct links and a silent echo', async t => {
  const server = await preview({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  t.after(() => server.stop());
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
  const errors = [], images = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', req => {
    const pathname = new URL(req.url()).pathname;
    if (pathname.endsWith('.webp')) images.push(pathname.split('/').at(-1));
  });
  p.setDefaultTimeout(5000);
  const route = 'http://127.0.0.1:' + server.port + '/preview/whale/';
  await p.goto(route + '#planet-2');
  await p.locator('.pin[aria-pressed=true]').waitFor();
  assert.deepEqual(images, ['planet-small.webp']);
  assert.equal(await p.locator('h2').textContent(), '给水找一条路');
  assert.ok(await p.locator('.next').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
  await p.locator('.next').tap();
  await p.reload();
  assert.equal(new URL(p.url()).hash, '#planet-3');
  assert.equal(await p.locator('h2').textContent(), '让黄昏多停一会儿');
  await p.locator('nav button').last().tap();
  await p.locator('.pin').nth(2).tap();
  await p.getByText(/鲸背上的星光跟着你闪了 1 下/).waitFor();
  await p.keyboard.press('ArrowRight');
  assert.equal(new URL(p.url()).hash, '#train-4');
  await p.locator('.next').tap();
  assert.equal(new URL(p.url()).hash, '#backstage-1');
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:568}});
  await plain.goto(route);
  for(const selector of ['h1','.head p','#tag','#counter','h2','#story','.hint']){
    assert.equal(await plain.innerText(selector),await p.innerText(selector));
  }
  assert.ok(await plain.locator('.art img').evaluate(img=>img.naturalWidth>0&&img.currentSrc.endsWith('/backstage-small.webp')));
  assert.equal(await plain.locator('button:visible').count(),0);
  assert.deepEqual(errors, []);
});
