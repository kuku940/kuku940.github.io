import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preview} from 'astro';
import {chromium} from 'playwright';

test('vending machine dispenses every product, recovers after two taps and resets effects',async t=>{
  const server=await preview({server:{host:'127.0.0.1',port:0},logLevel:'silent'});
  t.after(()=>server.stop());
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  t.after(()=>browser.close());
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.goto('http://127.0.0.1:'+server.port+'/games/');
  await p.getByRole('link',{name:/星际自动贩卖机/}).tap();
  const shop=p.locator('#vend');
  const action=shop.locator('.vm-action');
  const goods=shop.locator('.vm-good');
  const phase=name=>p.waitForSelector('#vend[data-phase="'+name+'"]');
  await phase('idle');
  assert.equal(await goods.count(),7);
  await goods.first().tap();
  await phase('idle');
  let jams=0, previous;
  for(const [i,expected] of ['float','sunset','rain','moon','cats','crt','odd','odd'].entries()){
    await action.tap();
    await phase('ready');
    await goods.nth(Math.min(i,6)).tap();
    await p.waitForSelector('#vend[data-phase=delivered],#vend[data-phase=jam]');
    if(await shop.getAttribute('data-phase')==='jam'){
      assert.ok(i>0);
      jams++;
      await shop.locator('.vm-knock').tap();
      await phase('jam');
      await shop.locator('.vm-knock').tap();
    }
    await phase('delivered');
    await shop.locator('.vm-tray').tap();
    await phase('active');
    const effect=await shop.getAttribute('data-effect');
    if(['sunset','cats','crt'].includes(effect)){
      assert.equal(await shop.locator('.vm-arrived .vm-front').count(),1);
      assert.equal(await shop.locator('.vm-side').count(),3);
    }
    if(effect==='cats')assert.ok(await shop.locator('.vm-passenger').count()>0);
    if(['rain','moon','sunset'].includes(effect))assert.ok(await shop.locator('.vm-fx canvas').isVisible());
    if(expected==='odd'){
      assert.ok(['coins','clones','eclipse'].includes(effect));
      assert.notEqual(effect,previous);
    }else assert.equal(effect,expected);
    previous=effect;
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
    await shop.locator('.vm-undo').tap();
    await phase('idle');
    assert.equal(await shop.getAttribute('data-effect'),null);
    assert.equal(await shop.locator('.vm-fx>*').count(),0);
    assert.equal(await shop.locator('.vm-track>*').count(),0);
  }
  assert.ok(jams>0);
  assert.deepEqual(errors,[]);
});
