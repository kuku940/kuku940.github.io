import './annotations.mjs';
import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {preview} from 'astro';
import {chromium} from 'playwright';
import sharp from 'sharp';

let server,browser,url;
before(async()=>{
  server=await preview({server:{host:'127.0.0.1',port:0},logLevel:'silent'});
  url='http://127.0.0.1:'+server.port+'/';
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
});
after(async()=>{
  await browser?.close();
  await server?.stop();
});

async function open(t,options={}){
  const page=await browser.newPage(options);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(9000);
  t.after(async()=>{
    await page.close();
    assert.deepEqual(errors,[]);
  });
  return page;
}

test('不卜 branding and lab settings survive reload and a shared link',async t=>{
  const p=await open(t,{viewport:{width:360,height:800}});
  await p.goto(url);
  assert.equal(await p.locator('.brand b').innerText(),'不卜');
  assert.equal(await p.locator('h1').first().innerText(),'不卜');
  await p.goto(url+'2026/12/16/thread-pool/');
  const lab=p.locator('[data-model=pool]');
  await lab.locator('[name=queue]').fill('8');
  await lab.locator('[data-action=delivery]').click();
  await p.reload();
  await lab.locator('.share-lab').waitFor();
  assert.equal(await lab.locator('[name=queue]').inputValue(),'8');
  assert.deepEqual(await lab.locator('.measures b').allTextContents(),['4','6','0']);
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.testLink=text}}}));
  await lab.locator('.share-lab').click();
  const shared=await p.evaluate(()=>window.testLink);
  const other=await open(t);
  await other.goto(shared);
  await other.locator('[data-model=pool] .share-lab').waitFor();
  assert.deepEqual(await other.locator('[data-model=pool] .measures b').allTextContents(),['4','6','0']);
  await other.locator('[data-model=pool] [data-action=reset]').click();
  await other.reload();
  await other.locator('[data-model=pool] .share-lab').waitFor();
  assert.equal(await other.locator('[name=queue]').first().inputValue(),'4');
  await p.goto(url+'2026/12/16/redis-avalanche/#lab=redis-lab&qps=20000&hit=80&limited=1');
  await p.locator('redis-lab .share-lab').waitFor();
  assert.equal(await p.locator('redis-lab [data-v=rejected]').innerText(),'2,400');
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
});

test('deleting consecutive drafts never resurrects a removed document',async t=>{
  const p=await open(t);
  await p.goto(url+'editor/');
  p.on('dialog',dialog=>dialog.accept());
  for(const title of ['draft A','draft B']){
    await p.click('#new');
    await p.fill('#title',title);
  }
  await p.click('#drafts');
  for(const title of ['draft A','draft B']){
    await p.locator('#documents .switch').filter({hasText:title}).locator('..').locator('.remove').click();
  }
  await p.reload();
  await p.click('#drafts');
  assert.equal(await p.locator('#documents .switch').count(),0);
});

test('article navigation goes through the game room, with independent releases and a non-indexable 404',async t=>{
  const p=await open(t,{viewport:{width:360,height:800}});
  await p.goto(url+'2026/12/16/redis-avalanche/');
  assert.equal(await p.locator('a[rel=prev]').getAttribute('href'),'/games/neon-overpass/');
  await p.locator('a[rel=prev]').click();
  await p.locator('.game details summary').click();
  const dates=await p.locator('.game details time').evaluateAll(els=>els.map(el=>el.dateTime));
  assert.deepEqual(dates.slice(-3),['2026-12-16','2026-12-15','2026-12-14']);
  assert.equal(await p.locator('.game details a[href*="/commit/"]').count(),0);
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  await p.goto(url+'404.html');
  assert.equal(await p.locator('link[rel=canonical]').count(),0);
  assert.match(await p.locator('meta[name=robots]').getAttribute('content'),/noindex/);
});

test('content filters, original favorites, game progress and recent plays',async t=>{
  const p=await open(t,{viewport:{width:390,height:844}});
  await p.goto(url+'journal/',{waitUntil:'domcontentloaded'});
  await p.click('[data-filter="article"]');
  assert.equal(await p.locator('.row[data-kind=game]:visible').count(),0);
  await p.click('[data-filter="game"]');
  const row=p.locator('.row[data-kind=game]').filter({hasText:'霓虹超车'});
  assert.doesNotMatch(await row.innerText(),/分钟/);
  await row.locator('.bookmark').click();
  await p.evaluate(()=>localStorage.setItem('neon-overpass-1-backup',JSON.stringify({record:888,bestCombo:10})));
  const launch=row.locator('.content-action');
  assert.ok(await launch.evaluate(el=>{
    const button=el.getBoundingClientRect(),container=el.closest('.row').getBoundingClientRect();
    return button.left>=container.left && button.right<=container.right+1 && getComputedStyle(el).transform==='none';
  }));
  await launch.click();
  const canvas=p.frameLocator('#stage iframe').locator('canvas');
  await canvas.waitFor();
  await p.waitForFunction(()=>localStorage.getItem('bubu:recent:/articles/neon-overpass.html'));
  await p.click('#quit');
  assert.equal(await p.locator('[data-score=record]').textContent(),'888');
  assert.equal(await p.locator('.earned').count(),1);
  assert.equal(await p.locator('#discussion').getAttribute('data-post'),'/articles/neon-overpass.html');
  await p.click('.game .back');
  for(const key of ['recent','favorite']){
    await p.click('[data-games='+key+']');
    assert.equal(await p.locator('#arcade .row:visible').count(),1);
  }
  await p.click('.row .bookmark');
  assert.ok(await p.isVisible('#empty'));
});

test('editor imports isolated HTML, replaces a repository entry and confirms the original path',async t=>{
  const p=await open(t);
  const path='public/articles/sample.html';
  const old='<head><title>old</title><meta name="date" content="2026-12-12"></head>';
  let writes=0;
  await p.route('https://api.github.com/**',route=>{
    const req=route.request(),pathname=new URL(req.url()).pathname;
    if(req.method()!=='GET')writes++;
    const json=pathname==='/user'?{login:'kuku940'}:
      pathname.endsWith('master')?{object:{sha:'head'}}:
      pathname.endsWith('/commits/head')?{tree:{sha:'base'}}:
      pathname.endsWith('/trees/base')?{tree:[{type:'blob',mode:'100644',path,sha:'file',size:old.length}]}:
      pathname.endsWith('/blobs/file')?{encoding:'base64',size:old.length,content:Buffer.from(old).toString('base64')}:
      {permissions:{push:true}};
    return route.fulfill({json});
  });
  await p.goto(url+'editor/',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('.cm-editor');
  await p.click('#manage');
  await p.fill('#access','github_pat_fake');
  await p.click('#login');
  await p.locator('.remote-row').evaluate(row=>{
    const dataTransfer=new DataTransfer();
    dataTransfer.items.add(new File(['<head><title>updated</title></head><p>Hello</p><script>document.querySelector("p").textContent="preview"</script>'],'new.html'));
    row.dispatchEvent(new DragEvent('drop',{dataTransfer,bubbles:true,cancelable:true}));
  });
  await p.waitForSelector('#preferences[open]');
  assert.equal(await p.inputValue('[name=path]'),'articles/sample.html');
  assert.equal(await p.inputValue('[name=date]'),'2026-12-12');
  await p.click('#meta button[type=submit]');
  await p.frameLocator('#html-preview').getByText('preview').waitFor();
  assert.equal(await p.locator('#html-preview').getAttribute('sandbox'),'allow-scripts');
  let message='';
  p.once('dialog',async d=>{message=d.message();await d.dismiss()});
  await p.click('#publish');
  await p.waitForSelector('#workspace[open]:not([aria-busy])');
  assert.ok(message.includes(path),await p.innerText('#work-status'));
  assert.equal(writes,0);
});

test('atlas: deep links, sector history, cross-sector search and filtered jump',async t=>{
  const p=await open(t,{viewport:{width:360,height:780}});
  await p.goto(url+'archives/#logs',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#atlas[data-sector=logs]');
  assert.equal(await p.locator('#atlas .row[data-kind=game]:visible').count(),0);
  assert.ok(await p.isVisible('#atlas h3 a[href="/2026/12/12/relaunch/"]'));
  await p.click('[data-sector-link=games]');
  await p.waitForSelector('#atlas[data-sector=games]');
  assert.ok(await p.isVisible('#atlas .row[data-kind=game]'));
  assert.equal(await p.locator('#atlas .row:not([data-kind=game]):visible').count(),0);
  await p.goBack();
  await p.waitForSelector('#atlas[data-sector=logs]');
  await p.click('[data-sector-link=timeline]');
  await p.waitForSelector('#atlas[data-sector=timeline]');
  await p.fill('#atlas-search','zzzero-match');
  assert.ok(await p.isVisible('#empty-sector'));
  assert.ok(await p.isDisabled('#atlas-random'));
  await p.fill('#atlas-search','十年后');
  assert.equal(await p.locator('#atlas .row:visible').count(),1);
  await p.click('#atlas-random');
  await p.waitForURL(url+'2026/12/12/relaunch/',{waitUntil:'domcontentloaded'});
});

test('atlas: no JavaScript retains the chronological archive and taxonomy links',async t=>{
  const p=await open(t,{javaScriptEnabled:false});
  await p.goto(url+'archives/',{waitUntil:'domcontentloaded'});
  assert.equal(await p.locator('.planet:visible').count(),0);
  assert.ok(await p.locator('[data-archive-year] .row:visible').count()>0);
  assert.ok(await p.isVisible('.browse a[href="/tags/"]'));
  for(const width of [320,390,1280]){
    await p.setViewportSize({width,height:844});
    for(const [parent,link] of [['#top','#nav a'],['.chart','.tune']]){
      assert.ok(await p.evaluate(([parent,link])=>{
        const box=document.querySelector(parent).getBoundingClientRect();
        return [...document.querySelectorAll(link)].every(el=>{
          const b=el.getBoundingClientRect();
          return b.top>=box.top&&b.bottom<=box.bottom&&b.height>=44&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
        });
      },[parent,link]),link+' at '+width);
    }
  }
});

test('architecture articles and labs stay accessible by link only',async t=>{
  const p=await open(t);
  const article='/2026/12/16/thread-pool/';
  await p.goto(url);
  await p.evaluate(path=>localStorage.setItem('bubu:reading:v1',JSON.stringify({path,ratio:0.5})),article);
  for(const path of ['','journal/','archives/','stats/','favorites/','log/','tags/','categories/','2026/12/12/relaunch/']){
    await p.goto(url+path,{waitUntil:'domcontentloaded'});
    assert.equal(await p.locator('a[href^="/labs/"], a[href^="/2026/12/16/"]').count(),0,path);
    assert.equal(await p.locator('#resume-reading:visible').count(),0,path);
    assert.equal(await p.locator('meta[name=robots][content*=noindex]').count(),0,path);
  }
  for(const file of ['rss.xml','sitemap-0.xml','threads.json']){
    const response=await p.request.get(url+file);
    assert.ok(response.ok(),file);
    const content=await response.text();
    assert.ok(content.includes('/2026/12/12/relaunch/'),file);
    assert.doesNotMatch(content,/\/(labs|2026\/12\/16)\//,file);
  }
  for(const path of [article,'/labs/','/labs/thread-pool/']){
    const response=await p.goto(new URL(path,url).href);
    assert.ok(response.ok(),path);
    assert.match(await p.locator('meta[name=robots]').getAttribute('content'),/noindex/,path);
  }
});

test('architecture series: every experiment opens, changes and resets on mobile',async t=>{
  const p=await open(t,{viewport:{width:360,height:780}});
  await p.goto(url+'2026/12/16/redis-avalanche/');
  const links=await p.locator('.lab-series a').evaluateAll(els=>els.map(el=>el.href));
  assert.equal(new Set(links).size,10);
  for(const link of links.slice(1)){
    await p.goto(link,{waitUntil:'domcontentloaded'});
    const lab=p.locator('architecture-lab').first();
    const reset=lab.locator('[data-action=reset]');
    await reset.waitFor();
    const before=await lab.locator('.measures').innerText();
    const next=lab.locator('[data-action=next]');
    if(await next.count())await next.click();
    else if(await lab.getAttribute('data-model')==='rag')await lab.locator('[name=join]').check();
    else {
      const range=lab.locator('input[type=range]').first();
      await range.press(await range.inputValue()===await range.getAttribute('max')?'Home':'End');
    }
    assert.notEqual(await lab.locator('.measures').innerText(),before,link);
    await reset.click();
    assert.equal(await lab.locator('.measures').innerText(),before);
    assert.ok(await lab.evaluate(el=>el.scrollWidth<=el.clientWidth));
  }
});

test('thread pool: follow individual reports from admission to deadline',async t=>{
  const p=await open(t,{viewport:{width:360,height:800}});
  await p.goto(url+'2026/12/16/thread-pool/');
  const lab=p.locator('architecture-lab[data-model=pool]');
  const rows=()=>lab.locator('.bar-row b').allTextContents();
  const adjust=(name,n)=>lab.locator('[name='+name+']').fill(String(n));
  await lab.locator('[data-action=delivery]').click();
  assert.deepEqual(await rows(),['#1 · #2 · #7 · #8','#3 · #4 · #5 · #6','空','#9 · #10']);
  await adjust('queue',8);
  assert.deepEqual(await rows(),['#1 · #2','#3 · #4','#5 · #6 · #7 · #8 · #9 · #10','空']);
  await adjust('max',8);
  assert.deepEqual(await lab.locator('.measures b').allTextContents(),['4','6','0']);
  await lab.locator('[data-action=admission]').click();
  assert.equal((await rows())[2],'空');
  await adjust('max',3);
  await adjust('core',5);
  assert.equal(await lab.locator('[name=max]').inputValue(),'5');
  await adjust('max',2);
  assert.equal(await lab.locator('[name=core]').inputValue(),'2');
  await lab.locator('[data-action=reset]').click();
  assert.equal((await rows())[2],'#7 · #8');
});

test('thread pool incident: compare the same second across five configurations',async t=>{
  const p=await open(t,{viewport:{width:360,height:800}});
  await p.goto(url+'2026/12/16/thread-pool/');
  const panel=p.locator('pool-timeline');
  assert.equal(await panel.isVisible(),false);
  const tables=p.locator('.content > table');
  assert.deepEqual(await tables.first().locator('tbody td:first-child').allTextContents(),
    ['核心线程数','等待队列','最大线程数','拒绝策略']);
  assert.deepEqual(await tables.nth(1).locator('tbody td:last-child').allTextContents(),['8','8','6']);
  assert.ok(await tables.evaluateAll(els=>els.every(el=>el.getBoundingClientRect().right<=window.innerWidth)));
  await p.locator('.content details:has(pool-timeline) summary').click();
  await panel.waitFor();
  const value=field=>panel.locator('[data-field='+field+']').innerText();
  assert.equal(await value('active'),'16');
  await panel.locator('input').fill('12');
  assert.equal(await value('pending'),'90');
  for(const [index,count] of ['4,830','4,630','8,880','0','0'].entries()){
    await panel.locator('select').selectOption(String(index));
    assert.equal(await value('rejected'),count);
    assert.equal(await panel.locator('.cohort b').innerText(),['0 / 2,000 (0.0%)','0 / 2,000 (0.0%)',
      '1,250 / 2,000 (62.5%)','2,000 / 2,000 (100.0%)','2,000 / 2,000 (100.0%)'][index]);
  }
  assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await panel.locator('.rewind').click();
  assert.equal(await panel.locator('input').inputValue(),'1');
  assert.equal(await panel.locator('.cohort b').innerText(),'等待满 1 秒');
  assert.equal(await p.locator('architecture-lab').count(),2);
});

test('Redis article: overload, shedding, refill and a low-traffic counterexample',async t=>{
  const p=await open(t,{viewport:{width:375,height:812}});
  await p.goto(url+'2026/12/16/redis-avalanche/');
  const lab=p.locator('redis-lab');
  const metric=key=>lab.locator('[data-v='+key+']').first().innerText();
  await lab.locator('.pause').click();
  assert.equal(await metric('admitted'),'200');
  await lab.locator('.fault').click();
  assert.equal(await metric('overdue'),'8,000');
  assert.equal(await metric('success'),'20%');
  await lab.locator('[name=limited]').check();
  assert.equal(await metric('overdue'),'0');
  assert.equal(await metric('rejected'),'8,400');
  assert.equal(await metric('success'),'16%');
  await lab.locator('.warm').click();
  for(let i=0;i<5;i++)await lab.locator('.next').click();
  assert.equal(await metric('hit'),'84%');
  assert.equal(await metric('success'),'100%');
  await lab.locator('.next').click();
  await lab.locator('[name=limited]').uncheck();
  assert.equal(await metric('admitted'),'200');
  assert.equal(await lab.getAttribute('data-status'),'正常');
  const hit=lab.locator('[name=hit]');
  await hit.fill('79');
  assert.equal(await metric('minHit'),'80%');
  assert.equal(await metric('overdue'),'100');
  await hit.fill('80');
  assert.equal(await metric('overdue'),'0');
  await lab.locator('[name=limited]').check();
  assert.equal(await metric('minHit'),'84%');
  assert.equal(await metric('rejected'),'400');
  await hit.fill('84');
  assert.equal(await metric('rejected'),'0');
  await lab.locator('[name=qps]').fill('20000');
  assert.equal(await metric('minHit'),'92%');
  assert.equal(await p.locator('.prose table tbody tr').count(),5);
  await lab.locator('.reset').click();
  assert.equal(await hit.inputValue(),'98');
  await lab.locator('[name=qps]').fill('1000');
  assert.equal(await metric('minHit'),'0%');
  await lab.locator('.fault').click();
  assert.equal(await metric('success'),'100%');
  assert.ok(await lab.evaluate(el=>el.scrollWidth<=el.clientWidth));
});

test('binary: moving stars, personalized link, orbit, music and PNG card',async t=>{
  const p=await open(t);
  await p.goto(url+'archives/');
  await p.click('a[href="/binary/"].tune');
  await p.waitForSelector('#number:not(:empty)');
  for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
    await p.setViewportSize(viewport);
    await p.waitForFunction(()=>document.querySelector('canvas').width===innerWidth);
    const stars=()=>p.evaluate(()=>{
      const c=document.querySelector('canvas').getContext('2d');
      return [...document.querySelectorAll('.star')].map(el=>{
        const box=el.getBoundingClientRect();
        const x=box.x+box.width/2,y=box.y+box.height/2;
        return {x,y,bright:Math.max(...c.getImageData(x,y,1,1).data.slice(0,3))};
      });
    });
    const before=await stars();
    assert.ok(before.every(s=>s.bright>140));
    await p.waitForTimeout(450);
    assert.notEqual((await stars())[0].y,before[0].y);
  }
  await p.click('#play');
  await p.click('.star');
  await p.click('#create');
  await p.fill('[name=a]','北辰');
  await p.fill('[name=b]','南星');
  await p.click('form .primary');
  await p.click('#wish');
  await p.fill('[name=wish]','心愿 & +');
  await p.click('form .primary');
  const id=await p.innerText('#number');
  await p.click('#share');
  const link=await p.inputValue('#link input');
  await p.click('#close');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.goto(link);
  await p.reload();
  assert.equal(await p.innerText('#number'),id);
  assert.equal(await p.textContent('#verse'),'心愿 & +');
  assert.deepEqual(await p.locator('.star bdi').allTextContents(),['北辰','南星']);
  assert.equal(await p.getAttribute('#play','aria-pressed'),'false');
  await p.click('#sound');
  await p.waitForSelector('#sound[aria-pressed=true]');
  await p.click('#skip');
  assert.equal(await p.innerText('#turn'),'2');
  await p.click('#sound');
  const pending=p.waitForEvent('download');
  await p.click('#save');
  const card=sharp(await (await pending).path());
  const {width,height}=await card.metadata();
  assert.deepEqual([width,height],[1440,1920]);
  assert.ok((await card.stats()).channels[0].stdev>10);
});

test('radio: the receiver stands alone and the dial still works',async t=>{
  const p=await open(t,{viewport:{width:360,height:740}});
  await p.goto(url+'radio/');
  assert.equal(await p.locator('#fm-studio,#sequence,#toggle-song').count(),0);
  assert.equal(await p.getByText('旋律工作台').count(),0);
  const frequency=await p.locator('#fm-value').textContent();
  await p.locator('.fm-keys [data-fm]').nth(1).click();
  assert.notEqual(await p.locator('#fm-value').textContent(),frequency);
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  await p.goto(url+'radio/?news=mail');
  assert.equal(await p.locator('#fm-station').textContent(),'银河快讯');
  await p.getByRole('button',{name:'接通 233.3'}).click();
  assert.equal(await p.locator('#fm-slot').textContent(),'隐藏频道');
});

test('retired tools have no route, navigation, atlas sector or search results',async t=>{
  const p=await open(t);
  assert.equal((await p.request.get(url+'tools/')).status(),404);
  assert.doesNotMatch(await (await p.request.get(url+'sitemap-0.xml')).text(),/\/tools\//);
  for(const path of ['archives/#tools','journal/','labs/','']){
    await p.goto(url+path,{waitUntil:'domcontentloaded'});
    assert.equal(await p.locator('a[href^="/tools/"], [data-sector-link=tools]').count(),0,path);
    if(path.startsWith('archives/')){
      await p.waitForSelector('#atlas-search');
      assert.equal(await p.getAttribute('#atlas','data-sector'),'timeline');
      assert.deepEqual(await p.locator('#atlas .planet').evaluateAll(nodes=>nodes.map(a=>a.hash)),['#logs','#games']);
    }
  }
  await p.click('#open');
  for(const term of ['开发工具','Base64','JSON 格式化']){
    await p.fill('[data-index] input',term);
    await p.waitForFunction(()=>!document.querySelector('[data-index] section').textContent.includes('搜索中'));
    assert.equal(await p.locator('[data-index] a[href*="/tools/"]').count(),0,term);
    assert.doesNotMatch(await p.locator('[data-index] section').textContent(),/全文搜索暂不可用|轨道实验室/);
  }
});

for(const [width,height,palette] of [[1280,820,'mars'],[390,844,'night'],[320,568,'sky']]){
  test('home ignores old flight and palette settings at '+width,async t=>{
    const p=await open(t,{viewport:{width,height},timezoneId:'Asia/Shanghai'});
    await p.clock.setFixedTime(new Date('2026-12-24T02:00:00Z'));
    await p.addInitScript(value=>{
      localStorage.setItem('bubu-scene','flight');
      localStorage.setItem('bubu-art','space');
      localStorage.setItem('bubu-density','160');
      localStorage.setItem('bubu-theme',value);
    },palette);
    const requests=[];
    p.on('request',r=>{
      if(/\/orbits\/(sky|night|mars)[.-]|\/scene\./.test(r.url()))requests.push(r.url());
    });
    await p.goto(url);
    await p.waitForSelector('.scene-art video.playing');
    assert.equal(await p.getAttribute('html','data-theme'),'day');
    assert.equal(await p.locator('html:is([data-scene],[data-art],[data-density],[data-theme-mode]), .flight, #change-scene, .cockpit, [data-route]').count(),0);
    const settings=p.getByRole('button',{name:'显示设置'});
    await settings.click();
    assert.deepEqual(await p.locator('#choices input').evaluateAll(list=>list.map(el=>el.id)),['motion','reading']);
    assert.equal(await p.locator('#choices [data-value]').count(),0);
    await p.keyboard.press('Escape');
    assert.equal(await settings.getAttribute('aria-expanded'),'false');
    await p.reload();
    await p.waitForSelector('.scene-art video.playing');
    assert.deepEqual(requests,[]);
    assert.equal(await p.evaluate(()=>document.body.scrollWidth),width);
  });
}

test('journal view choice persists and keyboard search navigates to games',async t=>{
  const p=await open(t);
  await p.goto(url+'journal/',{waitUntil:'domcontentloaded'});
  await p.click('[data-layout=list]');
  await p.reload({waitUntil:'domcontentloaded'});
  assert.equal(await p.locator('[data-layout=list]').getAttribute('aria-pressed'),'true');
  await p.keyboard.press('Control+k');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  await p.waitForURL(url+'games/',{waitUntil:'domcontentloaded'});
});

test('mobile homepage links to the journal which restores the selected filter on return',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url);
  assert.ok(await p.locator('#articles h3 a[href="/2026/12/12/relaunch/"]').isVisible());
  const games=await p.locator('.launchpad').boundingBox();
  assert.ok(games.y+games.height<844);
  await p.click('#articles a[href="/journal/"]');
  await p.waitForURL(url+'journal/');
  const articles=p.locator('#stream .row[data-kind=article]:visible h3 a');
  assert.ok(await articles.count()>0);
  assert.equal(await p.getAttribute('[data-filter=""]','aria-pressed'),'true');
  const title=await articles.first().boundingBox();
  assert.ok(title.y+title.height<=844);
  await p.click('[data-filter=game]');
  await p.click('[data-filter=article]');
  assert.equal(await p.getAttribute('[data-filter=article]','aria-pressed'),'true');
  const count=await p.locator('#stream .row[data-kind=article]').count();
  assert.equal(await articles.count(),Math.min(10,count));
  assert.equal(await p.isVisible('#more'),count>10);
  if(count>10){
    await p.click('#more');
    assert.equal(await articles.count(),Math.min(20,count));
  }
  const href=await articles.last().getAttribute('href');
  await articles.last().click();
  await p.waitForURL(new URL(href,url).href);
  await p.goBack();
  assert.equal(await p.getAttribute('[data-filter=article]','aria-pressed'),'true');
  assert.equal(await articles.last().getAttribute('href'),href);
  await p.waitForFunction(href=>{
    const title=document.querySelector('#stream h3 a[href="'+href+'"]');
    const box=title.getBoundingClientRect();
    return box.top>=0 && box.bottom<=innerHeight;
  },href);
});

test('search finds named pages, aliases and content without duplicate destinations',async t=>{
  const p=await open(t);
  await p.goto(url);
  await p.click('#open');
  const entries=p.locator('[data-index] section a');
  for(const [term,path] of [['像素星港','/games/'],['游戏','/games/'],['关于我','/about/'],['我的收藏','/favorites/'],
    ['访问统计','/stats/'],['标签','/tags/'],['分类','/categories/'],['星际电台','/radio/'],
    ['奇趣实验室','/games/'],['宇宙游乐场','/games/'],['创造星系','/play/galaxy/'],['随笔','/journal/'],
    ['星轨特快','/play/star-rail/'],['车票','/play/star-rail/'],['环星列车','/play/whale/'],
    ['我的小宇宙','/#haven'],['明信片','/#haven'],['夜钓','/play/moon/'],['最近玩过','/games/?recent'],['双星邮局','/binary/?play']]){
    await p.fill('[data-index] input',term);
    await p.waitForFunction(()=>!document.querySelector('[data-index] section').textContent.includes('搜索中'));
    const urls=await entries.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
    assert.equal(urls[0],path,term);
    assert.equal(new Set(urls).size,urls.length);
  }
  await p.fill('[data-index] input','静态站');
  await p.waitForSelector('[data-index] section a[href="/2026/12/12/relaunch/"]');
  for(const term of ['线程池','架构实验室','Redis 雪崩']){
    await p.fill('[data-index] input',term);
    await p.waitForFunction(()=>!document.querySelector('[data-index] section').textContent.includes('搜索中'));
    const urls=await entries.evaluateAll(nodes=>nodes.map(n=>n.pathname));
    assert.ok(urls.every(path=>!path.startsWith('/labs/') && !path.startsWith('/2026/12/16/')),term);
    assert.doesNotMatch(await p.locator('[data-index] section').textContent(),/全文搜索暂不可用|架构实验室|Java 线程池|Redis 雪崩/);
  }
  await p.fill('[data-index] input','探索星图');
  await p.keyboard.press('Enter');
  await p.waitForURL(url+'archives/');
});

test('mobile navigation and article outline support keyboard and section jumps',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url+'2026/12/16/thread-pool/');
  await p.focus('#mobile');
  await p.keyboard.press('Enter');
  assert.ok(await p.locator('#nav a:first-child:focus').count());
  await p.keyboard.press('Escape');
  assert.ok(await p.locator('#mobile:focus').count());
  const toc=p.locator('aside details').first();
  assert.ok((await toc.boundingBox()).y<(await p.locator('.prose').boundingBox()).y);
  await toc.locator('summary').click();
  await toc.locator('a').nth(2).click();
  await p.waitForFunction(()=>Math.abs(document.querySelectorAll('.prose h2')[2].getBoundingClientRect().top)<60);
  assert.equal(await toc.evaluate(d=>d.open),false);
  await p.setViewportSize({width:1200,height:800});
  await p.waitForSelector('aside details[open]');
});

test('automatic local daylight changes at 06 and 19 and survives reload',async t=>{
  const p=await open(t,{timezoneId:'Asia/Shanghai',reducedMotion:'reduce'});
  await p.clock.install({time:new Date('2026-12-23T21:59:30Z')});
  await p.goto(url+'tags/');
  const check=async theme=>assert.equal(await p.getAttribute('html','data-theme'),theme);
  await check('night');
  await p.clock.fastForward(31000);
  await check('day');
  await p.clock.fastForward(13*60*60*1000);
  await check('night');
  await p.reload();
  await check('night');
});

test('tablet hero and headline stay aligned across former breakpoints',async t=>{
  const p=await open(t,{reducedMotion:'reduce',viewport:{width:620,height:950}});
  await p.goto(url);
  const sizes=new Map();
  for(const width of [620,621,760,761,1024,1049,1050,1280]){
    await p.setViewportSize({width,height:950});
    const hero=await p.locator('.home').boundingBox();
    const heading=await p.locator('#today').boundingBox();
    sizes.set(width,{hero:hero.height,title:heading.y});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await p.goto(url+'journal/');
  for(const width of sizes.keys()){
    await p.setViewportSize({width,height:950});
    const article=p.locator('#stream .row[data-kind=article]:visible').first();
    const title=await article.locator('h3').boundingBox();
    const cover=await article.locator('.cover').boundingBox();
    if(width<1050)assert.ok(title.x+title.width<=cover.x);
    else assert.ok(title.y+title.height<=cover.y);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  assert.ok(Math.abs(sizes.get(620).hero-sizes.get(621).hero)<2);
  assert.ok(Math.abs(sizes.get(760).title-sizes.get(761).title)<12);
  await p.setViewportSize({width:390,height:844});
  await p.goto(url+'labs/');
  const lab=p.locator('.directory .grid a').first();
  assert.ok((await lab.boundingBox()).height<210);
  assert.ok((await lab.locator('img').boundingBox()).x<(await lab.locator('h3').boundingBox()).x);
  await lab.focus();
  await p.keyboard.press('Enter');
  await p.waitForURL(url+'labs/redis-avalanche/');
});

test('category and tag planets match the selected destination',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url+'categories/');
  const planets=await p.locator('.categories .planet').evaluateAll(els=>els.map(e=>e.innerHTML));
  assert.ok(planets.length>=2);
  assert.equal(new Set(planets).size,planets.length);
  await p.locator('.categories a').first().click();
  assert.equal(await p.locator('.chapter-art.planet').innerHTML(),planets[0]);
  await p.goto(url+'tags/');
  const icons=await p.locator('.tag-cloud a').evaluateAll(links=>links.map(a=>a.querySelector('.planet').innerHTML));
  assert.equal(new Set(icons).size,icons.length);
  const astro=p.locator('.tag-cloud a[href="/tags/Astro/"]');
  const tilt=await astro.locator('.planet>g').first().getAttribute('transform');
  await astro.click();
  assert.equal(await p.locator('.chapter-art.planet>g[transform]').first().getAttribute('transform'),tilt);
});

test('night mode follows the site palette across launch cards, banners and embedded posters',async t=>{
  const p=await open(t,{colorScheme:'light',reducedMotion:'reduce',timezoneId:'Asia/Shanghai'});
  await p.clock.install({time:new Date('2026-12-24T04:00:00Z')});
  const halfDay=()=>p.clock.fastForward(12*60*60*1000);
  await p.goto(url);
  const backgrounds=()=>p.locator('.launchpad a').evaluateAll(cards=>cards.map(a=>getComputedStyle(a).backgroundColor));
  const day=await backgrounds();
  await halfDay();
  const night=await backgrounds();
  assert.equal(new Set(night).size,3);
  assert.ok(night.every((color,i)=>color!==day[i]));
  await p.goto(url+'labs/');
  assert.equal(await p.getAttribute('html','data-theme'),'night');
  assert.equal(await p.locator('.chapter').evaluate(el=>getComputedStyle(el).backgroundColor),night[2]);
  const image=p.locator('.directory img').first();
  const brightness=async()=>{
    const pixels=await sharp(await image.screenshot()).resize(1,1).greyscale().raw().toBuffer();
    return pixels[0];
  };
  const dim=await brightness();
  await halfDay();
  assert.ok(await brightness()>dim+45);
  await halfDay();
  assert.ok(Math.abs(await brightness()-dim)<5);
});

test('tablet reading preserves line width and mobile tables follow the reading control',async t=>{
  const p=await open(t,{viewport:{width:860,height:920},reducedMotion:'reduce'});
  await p.goto(url+'2026/12/16/thread-pool/');
  const prose=p.locator('.prose');
  const toc=p.locator('.reader aside details').first();
  const width=(await prose.boundingBox()).width;
  assert.ok(width>=680);
  for(const w of [861,1024,1049]){
    await p.setViewportSize({width:w,height:920});
    assert.equal((await prose.boundingBox()).width,width);
    assert.equal(await toc.evaluate(el=>el.open),false);
  }
  await p.setViewportSize({width:1050,height:920});
  await p.waitForSelector('.reader aside details[open]');
  assert.ok((await prose.boundingBox()).width>640);
  await p.setViewportSize({width:390,height:844});
  await p.waitForSelector('.reader aside details:not([open]) summary');
  assert.equal(await p.locator('.article-title h1').textContent(),'Java 线程池：队列加倍，为什么反而更慢？');
  assert.equal(await p.locator('.trail .demo-link').getAttribute('href'),'/labs/thread-pool/');
  await p.click('#display-settings');
  const table=p.locator('.content > table').first();
  for(const [key,size] of [['Home',14],['End',18]]){
    await p.locator('#reading').press(key);
    assert.equal(await table.evaluate(el=>getComputedStyle(el).fontSize),size+'px');
  }
  await p.setViewportSize({width:320,height:800});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.goto(url+'journal/');
  const card=p.locator('#stream .row[data-kind=article]:visible').first();
  const title=await card.locator('h3').boundingBox();
  assert.ok(title.y+title.height<=(await card.locator('.cover').boundingBox()).y);
});

test('cat banner follows motion preferences and retains the original still',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.clock.setFixedTime(new Date(2026,11,27,10));
  const loops=[];
  p.on('request',r=>{if(r.url().endsWith('/typing.mp4'))loops.push(r.url())});
  const still=()=>p.waitForFunction(()=>{
    const img=document.querySelector('.scene-art img');
    const video=document.querySelector('.scene-art video');
    return img?.complete && img.naturalWidth>0 && img.currentSrc.endsWith('/orbits/takeoff.webp')
      && video.paused && !video.classList.contains('playing');
  });
  const playing=()=>p.waitForFunction(()=>{
    const v=document.querySelector('.scene-art video');
    return v.muted && v.loop && v.playsInline && !v.paused && v.currentTime>0 && v.classList.contains('playing');
  });
  await p.goto(url);
  await still();
  assert.ok(await p.isHidden('#cat-wave'));
  assert.deepEqual(loops,[]);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await playing();
  await p.click('#cat-wave');
  await p.waitForSelector('.wave-art.active');
  assert.ok(loops.some(path=>path.endsWith('/typing.mp4')));
  await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
  await p.waitForFunction(()=>document.querySelector('.scene-art video').paused);
  await p.waitForSelector('#cat-wave',{state:'hidden'});
  assert.equal(await p.locator('.wave-art.active').count(),0);
  await p.evaluate(()=>window.scrollTo(0,0));
  await playing();
  await p.click('#display-settings');
  await p.uncheck('#motion');
  await still();
  loops.length=0;
  await p.reload();
  await still();
  assert.deepEqual(loops,[]);
  await p.click('#display-settings');
  await p.check('#motion');
  await playing();
  loops.length=0;
  await p.goto(url+'about/');
  assert.equal(await p.getAttribute('.chapter-art','src'),'/orbits/takeoff.webp');
  await p.goto(url+'404.html');
  await p.locator('#navigator-cat img').evaluate(img=>img.decode());
  assert.deepEqual(loops,[]);
});

test('lost cat turns the map and offers two routes from a nested 404',async t=>{
  const p=await open(t,{viewport:{width:320,height:568},reducedMotion:'reduce'});
  const response=await p.goto(url+'missing/constellation/');
  assert.equal(response.status(),404);
  const cat=p.getByRole('button',{name:'帮太空猫转动星图'});
  const frame=()=>cat.locator('img').evaluate(img=>getComputedStyle(img).objectPosition);
  const lost=await frame();
  await cat.press('Enter');
  assert.equal(await cat.getAttribute('aria-pressed'),'true');
  assert.notEqual(await frame(),lost);
  assert.match(await p.locator('#directions').innerText(),/家在这边/);
  await cat.press('Space');
  assert.equal(await frame(),lost);
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  assert.notEqual(await p.getAttribute('[data-surprise]','href'),'/games/');
  await p.getByRole('link',{name:'带我回家'}).click();
  await p.waitForURL(url);
});

test('data saving skips animation and media errors leave the original cover usable',async t=>{
  const p=await open(t,{reducedMotion:'no-preference'});
  await p.clock.setFixedTime(new Date(2026,11,27,10));
  const requests=[];
  p.on('request',r=>{if(r.url().endsWith('/typing.mp4'))requests.push(r.url())});
  await p.addInitScript(()=>{
    if(location.search==='?save')Object.defineProperty(navigator,'connection',{value:{saveData:true}});
  });
  await p.goto(url+'?save');
  await p.waitForSelector('.scene-art img');
  assert.deepEqual(requests,[]);
  await p.route('**/typing.mp4',r=>r.abort());
  await p.goto(url);
  await p.waitForFunction(()=>!!document.querySelector('.scene-art video').error);
  assert.equal(await p.locator('.scene-art video').evaluate(v=>getComputedStyle(v).opacity),'0');
  assert.ok(await p.locator('.scene-art img').evaluate(i=>i.naturalWidth>1000));
  assert.ok(await p.locator('.home-links .cta').isVisible());
});

test('cat, cloud whale, favicon and project links fit mobile and desktop',async t=>{
  const p=await open(t,{viewport:{width:390,height:844}});
  const requests=[];
  p.on('request',r=>{if(r.url().includes('/scene.'))requests.push(r.url())});
  await p.goto(url);
  await p.waitForSelector('.scene-art img');
  assert.equal(await p.locator('.brand img').getAttribute('src'),'/orbits/cat.png');
  assert.equal(await p.locator('link[rel=icon]').getAttribute('href'),'/favicon.svg?cat');
  assert.ok(await p.locator('.scene-art img').evaluate(img=>img.naturalWidth>1000));
  assert.deepEqual(await p.locator('.launchpad a').evaluateAll(links=>links.map(a=>a.pathname)),
    ['/games/neon-overpass/','/binary/','/radio/']);
  const whale=p.locator('.cloud-whale');
  await whale.evaluate(img=>img.decode());
  for(const width of [320,390,620,701,820,1280]){
    await p.setViewportSize({width,height:800});
    assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),String(width));
    const hero=await p.locator('.banner').boundingBox();
    const fin=await whale.boundingBox();
    const title=await p.locator('#today').boundingBox();
    assert.ok(fin.y+fin.height>hero.y+hero.height && fin.y+fin.height<title.y,String(width));
    await p.locator('.camp-link').click({trial:true});
    await p.locator('.home-links .cta').click({trial:true});
    const card=await p.locator('.launchpad a').nth(1).boundingBox();
    assert.ok(card.x+card.width<=hero.x+hero.width+1);
    assert.ok(hero.height<=hero.width);
  }
  assert.deepEqual(requests,[]);
});

test('illustrated indexes share covers, link to filtered lists and fit small screens',async t=>{
  const p=await open(t,{viewport:{width:320,height:710}});
  await p.goto(url+'labs/');
  const covers=await p.locator('.directory .grid img').evaluateAll(async images=>{
    await Promise.all(images.map(img=>{img.loading='eager';return img.decode()}));
    return images.map(img=>img.getAttribute('src'));
  });
  assert.equal(new Set(covers).size,10);
  assert.ok(covers.every(path=>path.startsWith('/orbits/')&&path.endsWith('.svg')));
  await p.goto(url+'tags/');
  await p.locator('.tag-cloud a[href="/tags/Astro/"]').click();
  const cover=p.locator('.cover[href$="/relaunch/"] img');
  await cover.waitFor();
  assert.equal(await cover.getAttribute('src'),'/orbits/takeoff.webp');
  await p.locator('.browse a[href="/categories/"]').click();
  await p.locator('.categories a').filter({hasText:'小游戏'}).click();
  await p.locator('.row[data-kind=game]').first().waitFor();
  for(const path of ['categories/','tags/','log/','favorites/','stats/','about/','games/']){
    await p.goto(url+path);
    assert.equal(await p.locator('.chapter-art').count(),1,path);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path);
  }
});

test('short screens keep the cat banner and the following section in view',async t=>{
  const p=await open(t);
  await p.goto(url,{waitUntil:'domcontentloaded'});
  for(const [width,height] of [[844,390],[320,568]]){
    await p.setViewportSize({width,height});
    const rect=await p.locator('.banner.home').boundingBox();
    assert.ok(rect.y+rect.height<height);
    assert.ok((await p.locator('#latest').boundingBox()).y<height);
  }
});

test('mobile: loading the typing animation does not move the following section',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},deviceScaleFactor:3});
  await p.clock.setFixedTime(new Date(2026,11,27,10));
  let release;
  const wait=new Promise(r=>release=r);
  await p.route('**/typing.mp4',async route=>{await wait;await route.continue()});
  const video=p.waitForRequest('**/typing.mp4');
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await video;
  const top=async()=>(await p.locator('#latest').boundingBox()).y;
  const before=await top();
  release();
  await p.waitForSelector('.scene-art video.playing');
  assert.equal(await top(),before);
  assert.ok(before<844);
});

test('no JavaScript: no inert controls and a usable article link',async t=>{
  const p=await open(t,{javaScriptEnabled:false});
  await p.goto(url);
  assert.equal(await p.locator('#display-settings:visible, .scene-art button:visible').count(),0);
  assert.equal(await p.locator('.cta').getAttribute('href'),'/games/');
  assert.ok(await p.locator('#articles h3 a').first().isVisible());
  assert.equal(await p.locator('.home-links a[href="#haven"]:visible').count(),0);
  await p.click('.cta');
  await p.waitForURL(url+'games/');
  assert.equal(await p.locator('#arcade h3 a:visible').count(),10);
  assert.equal(await p.locator('.port :is(.portal,button):visible').count(),0);
  await p.goto(url+'play/');
  await p.waitForURL(url+'games/');
  await p.goto(url+'journal/');
  assert.ok(await p.locator('.shortcuts a').first().isVisible());
});

test('updates, RSS destinations, social covers and log filters',async t=>{
  const p=await open(t,{viewport:{width:360,height:760}});
  await p.goto(url+'journal/',{waitUntil:'domcontentloaded'});
  const row=p.locator('#stream .row[data-kind=game]').filter({hasText:'霓虹超车'});
  await p.click('[data-filter=game]');
  await row.waitFor({state:'visible'});
  assert.match(await row.locator('time').innerText(),/更新于/);
  const rss=await (await p.request.get(url+'rss.xml')).text();
  assert.ok(rss.includes('<link>https://kuku940.github.io/games/neon-overpass/</link>'));
  await p.click('#more-links');
  await p.click('.shortcuts a[href="/log/"]');
  await p.click('[data-event="游戏更新"]');
  assert.equal(await p.locator('.day article:not([data-kind="游戏更新"]):visible').count(),0);
  await p.locator('.day article:visible a').filter({hasText:'暂存续玩'}).click();
  assert.equal(await p.locator('meta[property="og:image"]').getAttribute('content'),'https://kuku940.github.io/articles/neon-overpass.png');
});

test('independent lab panels, mobile layout, shared parameters and original article',async t=>{
  const p=await open(t,{viewport:{width:360,height:800}});
  await p.goto(url+'labs/');
  const topics=await p.locator('.directory .grid a').evaluateAll(links=>links.map(a=>a.href));
  assert.equal(topics.length,10);
  let panels=0;
  for(const href of topics){
    await p.goto(href,{waitUntil:'domcontentloaded'});
    await p.locator('architecture-lab .share-lab').first().waitFor();
    panels+=await p.locator('.content .share-lab:visible').count();
    assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),href);
  }
  assert.equal(panels,21);
  await p.goto(url+'labs/thread-pool/#lab=pool&queue=8&delivery=1');
  await p.locator('[data-model=pool] .share-lab').waitFor();
  assert.equal(await p.locator('[name=queue]').inputValue(),'8');
  assert.deepEqual(await p.locator('[data-model=pool] .measures b').allTextContents(),['4','6','0']);
  await p.click('.bench .links a:first-child');
  await p.waitForURL(url+'2026/12/16/thread-pool/');
  assert.equal(await p.locator('meta[property="og:type"]').getAttribute('content'),'article');
});

test('continue reading restores progress, respects ordinary links and clears on completion',async t=>{
  const p=await open(t);
  const article=url+'2026/12/12/relaunch/';
  await p.goto(article);
  const halfway=await p.evaluate(()=>Math.round((document.querySelector('.prose .content').getBoundingClientRect().bottom-innerHeight)/2));
  await p.evaluate(y=>scrollTo(0,y),halfway);
  await p.waitForFunction(()=>localStorage.getItem('bubu:reading:v1'));
  const progress=p.locator('.reader .journey');
  const percent=Number(await progress.getAttribute('aria-valuenow'));
  assert.ok(Math.abs(percent-50)<=1);
  assert.ok(await progress.locator('i.reached:visible').count()>0);
  const planet=await progress.locator('.planet').innerHTML();
  await p.goto(article);
  assert.equal(await p.evaluate(()=>scrollY),0);
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#resume-reading .planet');
  assert.equal(await p.locator('#resume-reading .planet').innerHTML(),planet);
  assert.equal(Number(await p.getAttribute('#resume-reading .journey','aria-valuenow')),percent);
  await p.click('#resume-reading a');
  await p.waitForFunction(y=>Math.abs(scrollY-y)<15,halfway);
  await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));
  await p.waitForFunction(()=>!localStorage.getItem('bubu:reading:v1'));
  assert.equal(await progress.getAttribute('aria-valuenow'),'100');
  await p.goto(url,{waitUntil:'domcontentloaded'});
  assert.ok(await p.isHidden('#resume-reading'));
});

test('my universe: a new sky and a collectible reply after local midnight',async t=>{
  const p=await open(t,{viewport:{width:320,height:745},reducedMotion:'reduce',timezoneId:'Asia/Shanghai'});
  await p.clock.setFixedTime(new Date('2026-12-31T23:57:00+08:00'));
  await p.goto(url);
  assert.ok(await p.isHidden('#post-alert'));
  const today=await p.locator('.skyline span').innerText();
  await p.click('#rename');
  await p.fill('#naming input','汽水星');
  await p.click('#naming button');
  await p.click('#mailbox');
  await p.click('[data-send=cloud]');
  assert.ok(await p.isVisible('#in-transit'));
  await p.keyboard.press('Escape');
  await p.reload();
  assert.equal(await p.innerText('#rename b'),'汽水星');
  assert.equal(await p.innerText('#mailbox span'),'查看信箱');
  await p.clock.setFixedTime(new Date('2027-01-01T00:01:00+08:00'));
  await p.reload();
  assert.notEqual(await p.innerText('.skyline span'),today);
  await p.click('#post-alert');
  assert.equal(await p.innerText('#mailbox span'),'拆开回信');
  await p.click('#mailbox');
  const story=await p.innerText('#letter .story');
  assert.match(story,/云/);
  await p.click('#take');
  assert.match(await p.innerText('#greeting'),/云朵树/);
  const snap=()=>p.locator('#globe').evaluate(c=>c.toDataURL());
  const before=await snap();
  await p.press('#spin','ArrowRight');
  assert.notEqual(await snap(),before);
  const download=p.waitForEvent('download');
  await p.click('#souvenir');
  const png=await sharp(await (await download).path()).metadata();
  assert.deepEqual([png.width,png.height],[1600,1120]);
  await p.reload();
  await p.click('#mailbox');
  await p.click('#history');
  assert.equal(await p.locator('#album button').count(),1);
  await p.click('#album button');
  assert.equal(await p.innerText('#letter .story'),story);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

test('my universe: listening and a real twin-star delivery appear on the home planet',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url+'radio/');
  assert.equal(await p.evaluate(()=>localStorage.getItem('bubu:recent:/radio/')),null);
  await p.click('#fm-next');
  await p.goto(url);
  assert.match(await p.innerText('#greeting'),/电台/);
  await p.goto(url+'binary/?play');
  await p.click('#g-flight');
  await p.waitForSelector('#g-letter:visible');
  await p.goto(url);
  await p.click('#mailbox');
  assert.match(await p.innerText('#in-transit'),/纸飞机/);
});

test('home keeps three picks and one surprise link that skips the last stop',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url);
  assert.deepEqual(await p.locator('#nav a').allTextContents(),['首页','游乐场','星际电台','随笔','关于我']);
  assert.equal(await p.locator('.launchpad a').count(),3);
  assert.equal(await p.locator('#universe,.portal,a[href="/play/"]').count(),0);
  const stops=['/games/neon-overpass/?play','/binary/?play','/radio/','/play/black-hole/','/play/galaxy/','/play/particles/','/play/moon/','/play/whale/','/play/star-rail/'];
  for(const last of stops){
    await p.evaluate(last=>sessionStorage.setItem('bubu:last-stop',last),last);
    await p.reload();
    const targets=await p.locator('[data-surprise]').evaluateAll(links=>links.map(a=>a.pathname+a.search));
    assert.equal(targets.length,1);
    assert.ok(targets[0]!==last&&stops.includes(targets[0]));
  }
  await p.click('.home-links a[href="#haven"]');
  await p.waitForURL(url+'#haven');
  await p.click('#nav a[href="/games/"]');
  await p.waitForURL(url+'games/');
  assert.equal(await p.innerText('h1'),'宇宙游乐场');
  assert.equal(await p.locator('.portal[data-surprise]').count(),1);
  assert.ok(await p.isVisible('.gateway .ship use'));
  assert.deepEqual(await p.locator('#by-mood h2').allTextContents(),['来点刺激','随心创造','治愈一下']);
  assert.equal(await p.getAttribute('#by-mood .feature h3 a','href'),stops[6]);
  const groups=()=>p.locator('#by-mood section').evaluateAll(groups=>groups.map(group=>
    [...group.querySelectorAll('h3 a')].map(a=>a.pathname+a.search)));
  const expected=[['/games/lunar-watch/?play',stops[0],stops[3]],[stops[4],stops[5],stops[7]],[stops[1],stops[2],stops[8]]];
  assert.deepEqual(await groups(),expected);
  await p.click('#relax ~ [data-entry=radio] .bookmark');
  await p.locator('#by-mood .row').filter({hasText:'霓虹超车'}).locator('.bookmark').click();
  await p.click('[data-games=favorite]');
  assert.deepEqual(await p.locator('#arcade .row:visible h3').allTextContents(),['霓虹超车','星际电台']);
  assert.equal(await p.locator('#arcade h2:visible').count(),0);
  await p.click('[data-games=all]');
  assert.deepEqual(await groups(),expected);
  assert.equal(await p.locator('#arcade .bookmark[aria-pressed=true]').count(),2);
  for(const width of [320,375,700,701,830,960,961,1280]){
    await p.setViewportSize({width,height:830});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
});

test('five surprises play without blocking taps, changing the page layout or consuming the random draw',async t=>{
  const p=await open(t,{viewport:{width:375,height:812},reducedMotion:'no-preference'});
  await p.clock.install();
  for(const [name,selector,count] of [
    ['blackout','.torch',1],['whales','canvas',1],['ufo','.tractor',1],['gravity','.orbit-speck',3],['snow','.powder',3]
  ]){
    await p.goto(url+(name==='snow'?'games/':'')+'?event='+name);
    const top=await p.locator('main').boundingBox();
    await p.clock.fastForward(600);
    const scene=p.locator('#flyby[data-event='+name+']');
    await scene.waitFor();
    assert.ok(await scene.locator(selector).count()>=count,name);
    assert.ok(await scene.evaluate(el=>el.inert&&el.getAnimations({subtree:true}).length>0));
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),375);
    assert.deepEqual(await p.locator('main').boundingBox(),top);
    assert.equal(await p.evaluate(()=>localStorage.getItem('bubu:surprise:v1')),null);
    if(name==='gravity'){
      assert.ok(await p.locator('.brand img').evaluate(el=>el.getAnimations().length));
      await p.click('#open');
      assert.ok(await p.isVisible('dialog[data-index]'));
      assert.equal(await p.locator('.brand img').evaluate(el=>el.getAnimations().length),0);
    }else if(name==='whales')await p.clock.fastForward(11000);
    else if(name==='blackout')await p.emulateMedia({reducedMotion:'reduce'});
    else await p.keyboard.press('Escape');
    await scene.waitFor({state:'detached'});
    assert.equal(await p.locator('#reconnect,html[data-encounter]').count(),0);
    const gift=await p.evaluate(id=>localStorage.getItem('bubu:keepsake:v1:'+id),name);
    assert.equal(gift,name==='whales'?'1':null);
    await p.emulateMedia({reducedMotion:'no-preference'});
  }
});

test('completed surprises add five keepsakes to the planet without changing the mailbox or games',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'no-preference'});
  await p.clock.install();
  const world=()=>p.evaluate(()=>localStorage.getItem('bubu:haven:v1'));
  let saved;
  for(const [id,selector] of [
    ['blackout','#reconnect'],['whales','.upturn img'],['gravity','#flyby canvas'],['ufo','.stolen'],['snow','.wool']
  ]){
    await p.goto(url+'?event='+id);
    await p.clock.fastForward(650);
    await p.waitForSelector(selector,{state:'attached'});
    saved??=await world();
    assert.ok(saved);
    if(id==='blackout'){
      await p.tap('#reconnect');
      assert.equal(await p.innerText('.rescuer span'),'来电啦！');
      await p.clock.fastForward(1600);
    }else{
      await p.clock.fastForward(2100);
      if(id==='whales'){
        assert.ok(await p.locator('.cat-frame video').evaluate(el=>el.paused));
        assert.equal(await p.locator('.upturn img').evaluate(el=>el.clientHeight===el.parentElement.clientHeight),true);
      }
      if(id==='snow'){
        const n=await p.locator('.snow-print').count();
        await p.touchscreen.tap(8,320);
        assert.equal(await p.locator('.snow-print').count(),n+1);
      }
      if(id==='ufo')assert.equal(await p.innerText('.stolen'),'卜');
      await p.clock.fastForward(9300);
    }
    await p.locator('#flyby').waitFor({state:'detached'});
    assert.equal(await p.evaluate(id=>localStorage.getItem('bubu:keepsake:v1:'+id),id),'1');
    assert.equal(await p.innerText('.intro h1'),'不卜');
    assert.equal(await world(),saved);
  }
  await p.goto(url+'#haven');
  const keys=await p.evaluate(()=>Object.keys(localStorage));
  assert.equal(keys.filter(key=>key.startsWith('bubu:keepsake:v1:')).length,5);
  assert.equal(keys.some(key=>key.startsWith('bubu:recent:')||key==='bubu:surprise:v1'),false);
  const [photo]=await Promise.all([p.waitForEvent('download'),p.tap('#souvenir')]);
  const png=await sharp(await photo.path()).metadata();
  assert.deepEqual([png.width,png.height],[1600,1120]);
});

test('surprises return the cat to its scheduled pose on exit',async t=>{
  const p=await open(t,{timezoneId:'Asia/Shanghai',reducedMotion:'no-preference'});
  await p.clock.install({time:new Date('2026-12-25T02:25:00+08:00')});
  for(const [name,pose] of [['whales','game'],['snow','nap']]){
    await p.goto(url+'?event='+name);
    await p.clock.fastForward(720);
    await p.waitForSelector('#flyby');
    assert.ok(await p.isHidden('#wake'));
    await p.keyboard.press('Escape');
    await p.waitForSelector('.cat-frame[data-'+pose+'] #wake');
    await p.clock.fastForward(10*3600000);
  }
});

test('natural surprises respect the cooldown across pages, motion settings and protected activities',async t=>{
  const p=await open(t,{reducedMotion:'no-preference'});
  await p.clock.install();
  await p.addInitScript(()=>{Math.random=()=>.04});
  await p.goto(url+'journal/');
  await p.clock.fastForward(5400);
  await p.evaluate(()=>window.dispatchEvent(new Event('scroll')));
  await p.clock.fastForward(1900);
  assert.equal(await p.locator('#flyby').count(),0);
  await p.clock.fastForward(2400);
  await p.waitForSelector('#flyby');
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('bubu:surprise:v1')));
  const first=await read();
  assert.equal(first.name,'blackout');
  await p.goto(url+'games/');
  await p.clock.fastForward(15000);
  assert.equal(await p.locator('#flyby').count(),0);
  assert.deepEqual(await read(),first);
  await p.clock.fastForward(1800000);
  await p.goto(url+'journal/');
  await p.clock.fastForward(14000);
  await p.waitForSelector('#flyby[data-event=whales]');
  await p.evaluate(()=>{localStorage.setItem('bubu-motion','off');document.documentElement.dataset.motion='off'});
  await p.locator('#flyby').waitFor({state:'detached'});
  await p.goto(url+'games/?event=ufo');
  await p.clock.fastForward(3000);
  assert.equal(await p.locator('#flyby').count(),0);
  await p.evaluate(()=>localStorage.removeItem('bubu-motion'));
  const q=await open(t,{reducedMotion:'reduce'});
  await q.clock.install();
  await q.goto(url+'?event=whales');
  await q.clock.fastForward(4000);
  assert.equal(await q.locator('#flyby').count(),0);
  await q.emulateMedia({reducedMotion:'no-preference'});
  for(const route of ['play/black-hole/','2026/12/12/relaunch/','editor/']){
    await q.goto(url+route+'?event=blackout');
    await q.clock.fastForward(3000);
    assert.equal(await q.locator('#flyby').count(),0,route);
  }
});

test('old lab bookmarks lead to the park and individual toy addresses stay playable',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url+'play/?favorite#arcade');
  await p.waitForURL(url+'games/?favorite#arcade');
  assert.equal(await p.getAttribute('[data-games=favorite]','aria-pressed'),'true');
  await p.click('[data-games=all]');
  await p.click('#arcade h3 a[href="/play/black-hole/"]');
  await p.waitForURL(url+'play/black-hole/');
  assert.equal(await p.getAttribute('#nav a[aria-current]','href'),'/games/');
  assert.equal(await p.getAttribute('.rail a','href'),'/games/');
});

test('black hole supports touch, pause, restart, favorites and recent plays',async t=>{
  const p=await open(t,{hasTouch:true,reducedMotion:'reduce',viewport:{width:375,height:812}});
  await p.goto(url+'play/black-hole/');
  assert.equal(await p.getAttribute('#toggle','data-paused'),'true');
  assert.equal(await p.getAttribute('[data-toy]','data-count'),'0');
  await p.tap('canvas');
  assert.equal(await p.getAttribute('#toggle','data-paused'),'false');
  await p.tap('#special');
  await p.waitForFunction(()=>Number(document.querySelector('[data-toy]').dataset.count)>0);
  await p.tap('#toggle');
  await p.tap('#restart');
  assert.equal(await p.getAttribute('[data-toy]','data-count'),'0');
  await p.tap('[data-bookmark]');
  await p.goto(url+'games/');
  for(const key of ['recent','favorite']){
    await p.tap('[data-games='+key+']');
    assert.deepEqual(await p.locator('#arcade .row:visible h3').allTextContents(),['黑洞吞噬']);
  }
  await p.goto(url+'favorites/');
  assert.deepEqual(await p.locator('.row:visible h3').allTextContents(),['黑洞吞噬']);
  await p.tap('.row:visible .bookmark');
  assert.ok(await p.isVisible('[data-empty]'));
});

test('repeated gravity bursts clear the whole field and the next round waits for input',async t=>{
  const p=await open(t,{viewport:{width:1280,height:800}});
  await p.clock.install();
  await p.goto(url+'play/black-hole/');
  await p.clock.runFor(900);
  assert.equal(await p.getAttribute('[data-toy]','data-count'),'0');
  for(let i=0;i<8&&!await p.isVisible('#again');i++){
    await p.click('#special');
    await p.clock.runFor(600);
  }
  assert.equal(await p.getAttribute('[data-toy]','data-count'),'48');
  await p.clock.runFor(1400);
  assert.equal(await p.locator('#special').innerText(),'重放星爆');
  assert.match(await p.getAttribute('#follow','href'),/^\/play\/galaxy\/#seed=\d+$/);
  await p.click('#special');
  assert.ok(await p.isHidden('#again'));
  await p.clock.runFor(1400);
  await p.click('#again');
  assert.equal(await p.getAttribute('[data-toy]','data-count'),'0');
  assert.equal(await p.locator('#toggle').innerText(),'开始');
});

test('a galaxy keeps the black hole seed, names, and a downloadable letter from the lake',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url+'play/galaxy/#seed=0');
  assert.match(await p.innerText('#score'),/星系 0/);
  await p.click('#wide');
  await p.click('#name-star');
  await p.keyboard.press('Escape');
  assert.equal(await p.getAttribute('#wide','aria-pressed'),'true');
  await p.click('#wide');
  await p.click('#name-star');
  await p.fill('#star-name','晚风号 🐾');
  await p.click('#save-star');
  await p.goto(url+'play/galaxy/#seed=65521');
  await p.reload();
  assert.doesNotMatch(await p.innerText('#score'),/星系/);
  await p.click('#my-stars');
  assert.match(await p.innerText('#score'),/星系 0/);
  await p.click('#name-star');
  assert.equal(await p.inputValue('#star-name'),'晚风号 🐾');
  await p.click('#celebrate');
  await p.waitForSelector('.toy[data-wish]');
  assert.equal(await p.inputValue('#words'),'晚风号 🐾');
  const ready=p.waitForEvent('download');
  await p.click('#postcard');
  const png=await ready;
  const {width,height,format}=await sharp(await png.path()).metadata();
  assert.deepEqual([width,height,format],[1800,1260,'png']);
});

test('the illustrated home and campsite share today’s sky, rain and accessible links',async t=>{
  const p=await open(t,{viewport:{width:1280,height:890},timezoneId:'Asia/Shanghai',reducedMotion:'reduce'});
  await p.clock.setFixedTime(new Date('2026-12-25T08:00:00+08:00'));
  await p.goto(url);
  const sky=await p.innerText('.sky-badge b');
  assert.equal(sky,await p.innerText('.skyline span'));
  assert.equal(await p.getAttribute('html','data-daylight'),'sunrise');
  for(const width of [1280,760,640,390,320]){
    await p.setViewportSize({width,height:890});
    const [race,stars,radio]=await p.locator('.launchpad a').evaluateAll(cards=>cards.map(a=>a.getBoundingClientRect().toJSON()));
    assert.ok(race.height>stars.height*1.9 && stars.bottom<radio.top && race.right<stars.left);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await p.locator('footer .land').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  }
  await p.click('#weather');
  assert.ok(await p.isVisible('.shore .drizzle'));
  await p.goto(url+'journal/');
  assert.ok(await p.isVisible('.shore .drizzle'));
  assert.equal(await p.innerText('.sky-badge b'),sky);
  await p.click('.sky-badge');
  await p.waitForURL(url+'#haven');
  await p.waitForFunction(()=>document.getElementById('haven').getBoundingClientRect().top<innerHeight);
  await p.click('#weather');
  assert.equal(await p.getAttribute('html','data-shower'),null);
  await p.click('.shore .up');
  await p.waitForFunction(()=>scrollY===0);
  await p.clock.setFixedTime(new Date('2026-12-26T19:10:00+08:00'));
  await p.reload();
  assert.equal(await p.getAttribute('html','data-daylight'),'night');
  assert.notEqual(await p.innerText('.sky-badge b'),sky);
  assert.equal(await p.innerText('.sky-badge b'),await p.innerText('.skyline span'));
});

test('bookmark feedback fires only on save and respects the motion setting',async t=>{
  const p=await open(t);
  await p.goto(url);
  await p.evaluate(()=>{
    window.stars=0;
    new MutationObserver(records=>{
      for(const r of records)for(const el of r.addedNodes)if(el.classList?.contains('saved-star'))window.stars++;
    }).observe(document.body,{childList:true});
  });
  const button=p.locator('#articles .bookmark').first();
  await button.click();
  assert.equal(await button.getAttribute('aria-pressed'),'true');
  await p.waitForFunction(()=>window.stars===1);
  await p.waitForSelector('.saved-star',{state:'detached'});
  await button.click();
  await p.emulateMedia({reducedMotion:'reduce'});
  await button.click();
  assert.equal(await p.evaluate(()=>window.stars),1);
});

test('the home sky responds to idle time, waking, weather, visitors and reduced motion',async t=>{
  const p=await open(t,{viewport:{width:390,height:844}});
  await p.clock.install({time:new Date(2026,11,27,10)});
  await p.goto(url);
  await p.waitForSelector('#cat-wave');
  const thought=await p.innerText('#murmur span');
  await p.click('#murmur');
  assert.notEqual(await p.innerText('#murmur span'),thought);
  await p.click('#weather');
  await p.waitForSelector('.home[data-rain] .rain');
  await p.clock.fastForward(62000);
  await p.waitForSelector('#wake');
  assert.ok(await p.locator('.cat-frame video').evaluate(v=>v.paused));
  await p.click('#wake');
  await p.waitForSelector('#cat-wave');
  await p.waitForSelector('.wave-art.active');
  await p.click('#visitor');
  await p.waitForSelector('#island[open]');
  await p.keyboard.press('Escape');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForSelector('#cat-wave',{state:'hidden'});
  assert.equal(await p.evaluate(()=>document.querySelector('.dream').getAnimations({subtree:true}).length),0);
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
});

test('a delivered postmark reaches the station only once, then becomes fireworks',async t=>{
  const p=await open(t,{viewport:{width:320,height:780},reducedMotion:'reduce'});
  await p.goto(url+'binary/?play');
  await p.click('#g-flight');
  await p.click('#g-letter');
  await p.waitForSelector('#fm-news');
  assert.equal(await p.innerText('#fm-heading'),'橘围巾湾的回信');
  assert.match(await p.innerText('#fm-copy'),/第 1 封信/);
  await p.getByText('用烟花回信').click();
  await p.waitForSelector('.toy[data-wish]');
  assert.equal(await p.inputValue('#words'),'等你回家');
  await p.goto(url+'radio/?news=mail');
  await p.waitForSelector('#fm-news');
  assert.equal(await p.innerText('#fm-heading'),'一封绕过双星的信');
});

test('galaxy launches, particle bursts, keyboard controls and motion preference',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url+'play/galaxy/');
  const count=async()=>Number(await p.getAttribute('[data-toy]','data-count'));
  assert.equal(await count(),3);
  const rect=await p.locator('canvas').boundingBox();
  const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  await p.mouse.move(x+120,y);
  await p.mouse.down();
  await p.mouse.move(x+120,y+62,{steps:3});
  await p.mouse.up();
  assert.equal(await count(),4);
  await p.click('#special');
  assert.equal(await p.locator('#special').innerText(),'显示轨迹');
  await p.locator('canvas').press('Space');
  assert.equal(await p.getAttribute('#toggle','data-paused'),'true');
  await p.click('#restart');
  assert.equal(await count(),3);
  await p.click('.rail .next');
  await p.waitForURL(url+'play/particles/');
  await p.click('#restart');
  assert.equal(await count(),0);
  await p.locator('canvas').press('ArrowRight');
  await p.keyboard.press('Enter');
  assert.ok(await count()>0);
  await p.click('#special');
  assert.equal(await p.locator('#score').textContent(),'冰蓝星尘');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.click('#display-settings');
  await p.uncheck('#motion');
  await p.waitForSelector('#toggle[data-paused=true]');
  for(const width of [320,375,768,1280]){
    await p.setViewportSize({width,height:760});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
});

test('a long press makes a cat firework and a clean photo survives immersive mode',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true});
  await p.clock.install();
  await p.goto(url+'play/particles/');
  const canvas=p.locator('.stage canvas');
  const rect=await canvas.boundingBox();
  await p.mouse.move(rect.x+rect.width*.5,rect.y+rect.height*.42);
  await p.mouse.down();
  await p.clock.runFor(760);
  await p.mouse.up();
  await p.clock.runFor(740);
  await p.click('#toggle');
  assert.equal(await p.getAttribute('[data-toy]','data-count'),'256');
  await p.tap('#wide');
  assert.equal(await p.getAttribute('#wide','aria-pressed'),'true');
  assert.equal((await canvas.boundingBox()).width,390);
  const [photo]=await Promise.all([p.waitForEvent('download'),p.tap('#photo')]);
  assert.match(photo.suggestedFilename(),/^粒子沙盒-\d+\.png$/);
  const png=sharp(await photo.path());
  const {width,height}=await png.metadata();
  assert.deepEqual([width,height],await canvas.evaluate(el=>[el.width,el.height]));
  assert.ok((await png.stats()).channels[0].stdev>10);
  await p.keyboard.press('Escape');
  assert.equal(await p.getAttribute('#wide','aria-pressed'),'false');
  assert.equal(await p.getAttribute('[data-toy]','data-count'),'256');
  await p.click('#restart');
  assert.equal(await p.getAttribute('[data-toy]','data-count'),'0');
});

test('surprise links exhaust all nine destinations and skip motion on request',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  // Stop at the destination URL so a shuffle never starts the game or the radio.
  await p.route('**/*',r=>{
    const path=new URL(r.request().url()).pathname;
    if(!r.request().isNavigationRequest()||path==='/games/'||path==='/')return r.continue();
    // Match the transition opt-in so Chrome can complete navigation.
    return r.fulfill({contentType:'text/html',body:'<style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style><p>Arrived</p>'});
  });
  const stops=new Set();
  for(let i=0;i<9;i++){
    await p.goto(i%2?url:url+'games/');
    const next=await p.locator('[data-surprise]').evaluate(link=>link.href);
    await p.click('[data-surprise]');
    await p.waitForURL(next);
    stops.add(next);
  }
  assert.equal(stops.size,9);
  assert.ok(stops.has(url+'play/star-rail/'));
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.goto(url+'games/');
  const next=await p.locator('.portal').evaluate(link=>link.href);
  await p.click('.portal');
  await p.waitForSelector('#warp:visible');
  assert.ok((await p.locator('#warp strong').textContent()).length>0);
  await p.waitForURL(next);
});

test('black hole rewinds and branches even without WebGL',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)};
  });
  await p.clock.install();
  await p.goto(url+'play/black-hole/');
  assert.equal(await p.getAttribute('.toy','data-renderer'),'canvas');
  await p.click('#special');
  await p.clock.runFor(1260);
  await p.click('#toggle');
  const count=()=>p.getAttribute('.toy','data-count');
  assert.ok(Number(await count())>0);
  await p.click('#rewind');
  await p.clock.runFor(60);
  assert.equal(await count(),'0');
  await p.click('#special');
  await p.clock.runFor(900);
  await p.locator('#history').press('Home');
  assert.equal(await count(),'0');
  await p.locator('#history').press('End');
  assert.ok(Number(await count())>0);
  await p.locator('#history').press('Home');
  await p.click('#toggle');
  assert.equal(await p.getAttribute('#toggle','data-paused'),'false');
});

test('galaxy lets users launch a comet, change the camera and merge two planets',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.clock.install();
  await p.goto(url+'play/galaxy/');
  await p.click('[data-body=comet]');
  await p.locator('#tilt').press('End');
  const sky=p.locator('.stage canvas');
  const box=await sky.boundingBox();
  await sky.click({position:{x:box.width*.3,y:box.height*.5}});
  assert.equal(await p.getAttribute('.toy','data-count'),'4');
  await p.click('[data-body=rings]');
  await sky.focus();
  await p.keyboard.press('Enter');
  await p.keyboard.press('Enter');
  await p.waitForSelector('.toy[data-mergers]');
  await p.click('#restart');
  assert.equal(await p.getAttribute('.toy','data-count'),'3');
});

test('a short sky message round-trips through a fragment without executing markup',async t=>{
  const p=await open(t,{reducedMotion:'reduce',viewport:{width:375,height:810}});
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.published=s}}}));
  await p.goto(url+'play/particles/');
  await p.fill('#words','小猫🐾 <b>啊多一个');
  await p.click('#send');
  assert.equal(await p.inputValue('#words'),'小猫🐾 <b>啊');
  await p.click('#share');
  const link=new URL(await p.evaluate(()=>window.published));
  assert.equal(link.search,'');
  assert.equal(new URLSearchParams(link.hash.slice(1)).get('wish'),'小猫🐾 <b>啊');
  await p.goto(url+'games/');
  await p.goto(link.href);
  assert.equal(await p.getAttribute('.toy','data-wish'),'小猫🐾 <b>啊');
  assert.equal(await p.getAttribute('#toggle','data-paused'),'true');
  await p.click('#restart');
  assert.equal(await p.getAttribute('.toy','data-count'),'0');
});

test('all ten activities, recent filter and saved star survive a round trip',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url);
  assert.equal(await p.isVisible('#continue-play'),false);
  await p.goto(url+'games/');
  const titles=()=>p.locator('#arcade .row:visible h3').allTextContents();
  assert.deepEqual(await titles(),['把月亮钓回家','月港防线','霓虹超车','黑洞吞噬','创造星系','粒子沙盒','捏一个星球','双星邮局','星际电台','星轨特快']);
  await p.goto(url+'play/galaxy/#seed=7');
  await p.click('#name-star');
  await p.fill('#star-name','一颗糖');
  await p.click('#save-star');
  await p.click('.bookmark');
  await p.goto(url);
  assert.match(await p.innerText('#continue-play'),/创造星系/);
  await p.click('#continue-play');
  await p.waitForURL(url+'play/galaxy/#seed=7');
  await p.click('#name-star');
  assert.equal(await p.inputValue('#star-name'),'一颗糖');
  await p.goto(url+'games/?recent');
  assert.deepEqual(await titles(),['创造星系']);
  assert.equal(await p.getAttribute('#arcade .row:visible h3 a','href'),'/play/galaxy/#saved');
  await p.click('[data-games=favorite]');
  await p.reload();
  assert.deepEqual(await titles(),['创造星系']);
  await p.click('.row:visible .bookmark');
  assert.ok(await p.isVisible('#empty'));
  await p.click('[data-games=recent]');
  assert.deepEqual(await titles(),['创造星系']);
  await p.goto(url+'play/particles/');
  await p.fill('#words','晚安');
  await p.click('#send');
  await p.goto(url+'games/?recent');
  assert.deepEqual(await titles(),['粒子沙盒','创造星系']);
});

test('post office defers card assets and shares bookmarks and history with the radio',async t=>{
  const p=await open(t,{viewport:{width:320,height:760},reducedMotion:'reduce'});
  const files=[];
  p.on('request',request=>files.push(new URL(request.url()).pathname));
  await p.goto(url+'binary/?play');
  assert.ok(files.includes('/post/sky-tall.webp'));
  assert.ok(!files.includes('/orbits/binary.webp'));
  await p.click('#gravity .bookmark');
  await p.click('#g-flight');
  await p.waitForSelector('#g-letter:visible');
  await p.click('#leave-gravity');
  await p.waitForFunction(()=>performance.getEntriesByName(location.origin+'/orbits/binary.webp').length);
  await p.goto(url);
  assert.equal(await p.getAttribute('#continue-play','href'),'/binary/?play');
  await p.goto(url+'radio/');
  await p.locator('.fm-keys [data-fm]').first().click();
  await p.click('#receiver .bookmark');
  for(const path of ['games/?recent','games/?favorite','favorites/']){
    await p.goto(url+path);
    assert.deepEqual((await p.locator('.row:visible h3').allTextContents()).sort(),['双星邮局','星际电台']);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await p.goto(url+'games/?recent');
  assert.equal(await p.locator('.row:visible h3').first().innerText(),'星际电台');
});

test('mobile launchpad and planet stay in place while scripts load on a return visit',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.addInitScript(()=>localStorage.setItem('bubu:recent:/play/galaxy/','1'));
  let release;
  const ready=new Promise(resolve=>{release=resolve});
  await p.route('**/*.js',async route=>{await ready;await route.continue()});
  const tops=()=>p.evaluate(()=>['.launchpad','#globe'].map(selector=>document.querySelector(selector).getBoundingClientRect().top));
  let before;
  try{
    await p.goto(url,{waitUntil:'commit'});
    await p.waitForSelector('#articles',{state:'attached'});
    await p.waitForFunction(()=>Array.from(document.querySelectorAll('link[rel=stylesheet]')).every(link=>link.sheet)
      &&getComputedStyle(document.querySelector('.launchpad')).display==='grid');
    before=await tops();
  }finally{release()}
  await p.waitForSelector('#continue-play[href]');
  await p.waitForSelector('#globe');
  assert.deepEqual(await tops(),before);
});

test('borrowed skies follow visitors, respect rain, expire and leave no layout shift',async t=>{
  const p=await open(t,{viewport:{width:320,height:800},timezoneId:'Asia/Shanghai',reducedMotion:'reduce'});
  await p.clock.install({time:new Date('2026-12-25T16:20:00+08:00')});
  await p.goto(url);
  const top=async()=>Math.round((await p.locator('#today').boundingBox()).y);
  const before=await top();
  for(const [sky,label] of [['eclipse','猫眼日环食'],['comet','蓝莓彗星'],['honey','蜂蜜流星雨'],['aurora','鲸尾极光']]){
    await p.click('#look-up');
    assert.ok(await p.isVisible('.sky-art .'+sky));
    assert.equal(await p.innerText('.sky-badge b'),label);
    assert.equal(await p.innerText('.skyline span'),label);
    assert.equal(await top(),before);
    assert.equal(await p.locator('.skylight').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  }
  await p.goto(url+'journal/');
  assert.ok(await p.isVisible('.shore .aurora'));
  await p.clock.fastForward(121000);
  assert.equal(await p.getAttribute('html','data-preview'),null);
  assert.equal(await p.innerText('.sky-badge b'),'蜂蜜流星雨');
  await p.goto(url);
  await p.click('#look-up');
  await p.click('#weather');
  assert.ok(await p.isVisible('.shore .drizzle'));
  assert.ok(await p.isHidden('.skylight'));
  await p.click('#look-up');
  assert.equal(await p.getAttribute('html','data-shower'),null);
  await p.click('#live-sky');
  assert.equal(await p.getAttribute('html','data-preview'),null);
});

test('local sky changes at an hour boundary and seasonal letters open matching fireworks',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},timezoneId:'Asia/Shanghai',reducedMotion:'reduce'});
  await p.clock.install({time:new Date('2026-10-31T12:00:00+08:00')});
  for(const [date,season,wish] of [['2026-10-31','pumpkin','不给糖就捣蛋'],['2026-12-24','winter','圣诞快乐'],['2026-12-31','newyear','新年快乐']]){
    await p.clock.setFixedTime(new Date(date+'T12:00:00+08:00'));
    await p.goto(url);
    await p.clock.fastForward(2600);
    await p.waitForSelector('#visitor.gift .'+season);
    assert.ok(await p.isVisible('.shore .festive .'+season));
    await p.click('#visitor');
    assert.equal(new URLSearchParams(new URL(await p.getAttribute('#island a','href'),url).hash.slice(1)).get('wish'),wish);
    await p.click('#island a');
    await p.waitForSelector('.toy[data-wish]');
    assert.equal(await p.inputValue('#words'),wish);
  }
  const q=await open(t,{timezoneId:'Asia/Shanghai',reducedMotion:'reduce'});
  await q.clock.install({time:new Date('2026-12-27T13:59:40+08:00')});
  await q.goto(url);
  await q.clock.fastForward(22000);
  assert.equal(await q.getAttribute('html','data-phenomenon'),'eclipse');
  assert.ok(await q.isVisible('.shore .eclipse'));
  assert.equal(await q.innerText('.skyline span'),'猫眼日环食');
});

test('the home routine rolls over without reload and keeps rain separate from the cat',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},timezoneId:'Asia/Shanghai',reducedMotion:'reduce'});
  await p.clock.install({time:new Date('2026-12-27T05:59:40+08:00')});
  await p.goto(url);
  const phase=async name=>assert.equal(await p.getAttribute('html','data-routine'),name);
  const hours=n=>p.clock.fastForward(n*3600000);
  await phase('game');
  assert.equal(await p.innerText('#murmur span'),'你怎么也没睡？');
  await p.clock.fastForward(22000);
  await phase('dawn');
  assert.equal(await p.getAttribute('html','data-theme'),'day');
  assert.ok(await p.isVisible('.sky-art .morning-rays'));
  assert.ok(await p.isHidden('#wake'));
  await hours(6);
  await phase('nap');
  assert.ok(await p.isVisible('.pillow'));
  await p.click('#weather');
  await p.click('#wake');
  assert.ok(await p.isHidden('.pillow'));
  assert.ok(await p.isVisible('.dream .rain'));
  await hours(1);
  assert.ok(await p.isHidden('#wake'));
  await p.click('#weather');
  await hours(5);
  await phase('return');
  assert.ok(await p.isVisible('.fleet'));
  await p.click('#look-up');
  assert.ok(await p.isHidden('.fleet'));
  await p.click('#live-sky');
  await hours(4);
  await phase('camp');
  assert.ok(await p.isVisible('.shore .fireflies'));
  assert.ok(await p.isVisible('.shore .honey'));
  await hours(4);
  await phase('game');
  assert.ok(await p.isVisible('.arcade'));
  assert.equal(await p.innerText('#murmur span'),'你怎么也没睡？');
  assert.equal(await p.locator('.after-hours,.land,.sky-art').evaluateAll(els=>els.flatMap(el=>el.getAnimations({subtree:true})).length),0);
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
});

test('returning shuttles travel across the sky and pause away from the banner',async t=>{
  const p=await open(t,{timezoneId:'Asia/Shanghai',viewport:{width:390,height:844}});
  await p.clock.setFixedTime(new Date('2026-12-27T18:00:00+08:00'));
  await p.goto(url);
  const ship=p.locator('.home[data-onscreen] .ship').first();
  const distance=await ship.evaluate(el=>{
    const animation=el.getAnimations()[0];
    const {duration,delay}=animation.effect.getTiming();
    const at=t=>{
      animation.currentTime=duration*t-delay;
      return el.getBoundingClientRect().left;
    };
    return at(.18)-at(.66);
  });
  assert.ok(distance>20);
  await p.locator('.shore').scrollIntoViewIfNeeded();
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('.ship')).animationPlayState==='paused');
});

test('the cat can be woken or caught gaming before fetching the typing video',async t=>{
  const p=await open(t,{viewport:{width:320,height:800},timezoneId:'Asia/Shanghai'});
  await p.clock.install({time:new Date('2026-12-27T12:00:00+08:00')});
  for(const [hour,pose] of [['12','pillow'],['02','arcade']]){
    await p.clock.setFixedTime(new Date('2026-12-27T'+hour+':00:00+08:00'));
    await p.goto(url);
    await p.waitForSelector('#wake');
    assert.ok(await p.isVisible('.'+pose));
    assert.ok(await p.locator('.cat-frame video').evaluate(v=>v.paused&&!v.src));
    await p.click('#wake');
    await p.waitForSelector('.wave-art.active');
    assert.ok(await p.isHidden('.'+pose));
    assert.ok(await p.isVisible('#cat-wave'));
  }
});

test('a hiding cat travels with its clue and stays clear of navigation',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url+'games/');
  for(const route of ['journal','favorites','log','games']){
    await p.waitForSelector('#peeker');
    for(const width of [320,390,701,960,1024,1440]){
      await p.setViewportSize({width,height:880});
      assert.ok(await p.evaluate(()=>{
        const cat=document.querySelector('#peeker').getBoundingClientRect();
        return [...document.querySelectorAll('.gateway h1,.gateway .portal,.chapter h1')].every(el=>{
          const r=el.getBoundingClientRect();
          return r.right<=cat.left||r.left>=cat.right||r.top>=cat.bottom||r.bottom<=cat.top;
        });
      }),route+' '+width);
    }
    await p.click('#peeker');
    await p.click('#paw-note a');
    await p.waitForURL(url+route+'/');
  }
  await p.goto(url+'journal/');
  assert.ok(await p.isHidden('#peeker'));
});

test('moon trip turns a photo into a catch, a furnished home and a downloadable postcard',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const art=new Set();
  p.on('request',req=>{if(req.url().includes('/moon/')&&req.resourceType()==='image')art.add(new URL(req.url()).pathname)});
  const ready=n=>p.waitForSelector('[data-tab="'+n+'"][aria-current=true]');
  const home=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('bubu:moon:v1')));
  await p.goto(url+'play/moon/');
  await ready(0);
  assert.deepEqual([...art],['/moon/whale.webp']);
  await p.tap('#spots button:last-child');
  await p.tap('#action');
  await p.waitForSelector('#print[open]');
  assert.equal((await home()).light,2);
  assert.equal(await p.evaluate(()=>localStorage.getItem('bubu:moon:room')),'#lake');
  await p.tap('#next');
  await ready(1);
  assert.match(await p.innerText('#spots'),/湖上晚霞/);
  await p.tap('#action');
  await p.waitForSelector('#action.ready');
  await p.keyboard.down('Space');
  await p.waitForSelector('#action[aria-label^="带月亮"]');
  await p.keyboard.up('Space');
  assert.match(await p.innerText('#story'),/桃花月/);
  await p.tap('#action');
  await ready(2);
  assert.equal(art.size,3);
  const box=await p.locator('#fx').boundingBox();
  const point=(x,y)=>[box.x+x*box.width/1672,box.y+y*box.height/941];
  const {moon,caught}=await home();
  assert.equal(caught,2);
  await p.mouse.move(...point(moon.x,moon.y));
  await p.mouse.down();
  await p.mouse.move(...point(800,520),{steps:5});
  await p.mouse.up();
  assert.match(await p.innerText('#story'),/小鱼/);
  for(const [i,tool] of ['lantern','print','bloom'].entries()){
    await p.tap('[data-tool="'+tool+'"]');
    await p.touchscreen.tap(...point(500+i*300,350));
  }
  await p.tap('#undo');
  assert.deepEqual((await home()).items.map(i=>i.type),['lantern','print']);
  await p.tap('#action');
  const downloaded=p.waitForEvent('download');
  await p.tap('#save');
  const postcard=await downloaded;
  assert.match(postcard.suggestedFilename(),/^月亮住在我家-.*\.png$/);
  const {width,height}=await sharp(await postcard.path()).metadata();
  assert.deepEqual([width,height],[1792,1204]);
  await p.tap('#close');
  await p.tap('header .bookmark');
  await p.goto(url+'games/?recent');
  assert.equal(await p.getAttribute('#arcade h3 a:visible','href'),'/play/moon/#home');
  await p.goto(url);
  assert.equal(await p.getAttribute('#continue-play','href'),'/play/moon/#home');
  await p.click('#continue-play');
  await ready(2);
  assert.equal(await p.innerText('#album'),'我的相片');
  await p.tap('#clear');
  assert.deepEqual((await home()).items,[]);
  await p.tap('#undo');
  assert.equal((await home()).items.length,2);
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
});

test('moon trip can retry a failed scene and play without local storage',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('unavailable')}}));
  await p.route('**/moon/lake.webp',r=>r.abort());
  await p.goto(url+'play/moon/#lake');
  await p.waitForSelector('#retry');
  await p.unroute('**/moon/lake.webp');
  await p.click('#retry');
  await p.waitForSelector('[data-tab="1"][aria-current=true]');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.click('#action');
  await p.click('#action.ready');
  assert.match(await p.innerText('#cue'),/再拉一点/);
  await p.click('[data-tab="2"]');
  await p.waitForSelector('[data-tab="2"][aria-current=true]');
  await p.click('[data-tool=print]');
  await p.click('#fx');
  assert.match(await p.innerText('#toast'),/第一幕/);
  await p.click('#album');
  await p.waitForSelector('[data-tab="0"][aria-current=true]');
  await p.click('#action');
  await p.waitForSelector('#print[open]');
});

test('backstage releases a whale, rides through a saved planet and sends a keepsake home', async t => {
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const loaded=[];
  p.on('request',r=>loaded.push(new URL(r.url()).pathname));
  await p.goto(url);
  const old=await p.evaluate(()=>localStorage.getItem('bubu:haven:v1'));
  assert.ok(old);
  assert.ok(!loaded.some(path=>path.includes('/whale/')||path.includes('three.module')));
  const tap=selector=>p.locator(selector).tap();
  await tap('#paper-tab');
  await tap('#letgo');
  assert.match(await p.innerText('#stage-line'),/星灯/);
  await tap('#windup');
  await tap('#breeze');
  assert.ok(await p.locator('#rig[data-wind]').count());
  await tap('#bulb');
  await tap('#letgo');
  assert.equal(await p.evaluate(()=>localStorage.getItem('bubu:whale:free')),'1');
  await tap('#cue-strip a');
  await p.waitForURL(url+'play/whale/#free');
  await p.waitForSelector('#loading',{state:'hidden'});
  assert.equal(await p.isVisible('#error'),false);
  const expectEdits=n=>p.waitForFunction(expected=>JSON.parse(localStorage.getItem('bubu:whale:world:v1'))?.edits.length===expected,n);
  await tap('[data-tool=raise]');
  await p.touchscreen.tap(197,413);
  await expectEdits(1);
  await tap('#undo');
  await expectEdits(0);
  await tap('[data-tool=sink]');
  await p.touchscreen.tap(198,412);
  await tap('#save');
  assert.match(await p.innerText('#hint'),/留在首页/);
  await p.reload();
  await p.waitForSelector('#loading',{state:'hidden'});
  await expectEdits(1);
  await tap('#board');
  await tap('#faster');
  await p.getByText(/是那条云鲸/).waitFor({timeout:20000});
  await tap('#cord');
  await p.getByText(/云鲸跟着你唱了 1 声/).waitFor();
  await tap('#pause');
  const card=p.waitForEvent('download');
  await tap('#ticket');
  assert.match((await card).suggestedFilename(),/车票\.png$/);
  await tap('#exit');
  await tap('.back');
  await p.waitForURL(url+'#haven');
  assert.equal(await p.evaluate(()=>localStorage.getItem('bubu:haven:v1')),old);
  assert.equal(await p.getAttribute('#continue-play','href'),'/play/whale/');
  assert.ok((await p.evaluate(()=>localStorage.getItem('bubu:whale:portrait'))).startsWith('data:image/'));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

test('the backstage stays usable with storage disabled and WebGL unavailable',async t=>{
  const p=await open(t,{viewport:{width:320,height:568},reducedMotion:'reduce'});
  await p.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}});
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)};
  });
  await p.goto(url+'#backstage');
  await p.click('#bulb');
  await p.click('#letgo');
  await p.click('#cue-strip a');
  await p.waitForSelector('#error');
  assert.ok(await p.isVisible('#error a'));
  await p.click('#error a');
  await p.waitForSelector('#rig:visible');
  await p.keyboard.press('Escape');
  assert.equal(await p.getAttribute('#paper-tab','aria-expanded'),'false');
});

test('whale menu shows only controls in bounds on phone, landscape and desktop', async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url+'play/whale/');
  await p.waitForSelector('#loading',{state:'hidden'});
  for(const [width,height] of [[390,844],[844,390],[320,568],[1366,768]]){
    await p.setViewportSize({width,height});
    await p.click('#menu');
    const report=await p.locator('#sheet').evaluate(sheet=>{
      const b=sheet.getBoundingClientRect();
      return {
        fits:b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,
        visible:[...sheet.children].filter(el=>el.getClientRects().length).map(el=>el.tagName)
      };
    });
    assert.deepEqual(report,{fits:true,visible:['BUTTON','BUTTON','BUTTON','BUTTON','A']});
    await p.keyboard.press('Escape');
  }
  await p.click('#board');
  await p.click('#menu');
  assert.equal(await p.locator('#sheet > :visible').count(),2);
  await p.click('#sheet a');
  await p.waitForSelector('#rig:visible');
});

test('whale stays away until deliberately recalled, even after closing or restoring the stage',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url+'#backstage');
  await p.click('#bulb');
  await p.click('#letgo');
  assert.equal(await p.isVisible('#ropes img'),false);
  assert.ok(await p.isDisabled('#letgo'));
  await p.click('#paper-tab');
  await p.click('#paper-tab');
  assert.equal(await p.isVisible('#ropes img'),false);
  await p.reload();
  await p.click('#paper-tab');
  assert.equal(await p.isVisible('#ropes img'),false);
  await p.click('#windup');
  assert.ok(await p.isVisible('#ropes img'));
  assert.ok(await p.isVisible('#bulb'));
  assert.equal(await p.getAttribute('#cue-strip a','href'),'/play/whale/');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.click('#bulb');
  await p.click('#letgo');
  await p.click('#paper-tab');
  await p.waitForSelector('#rig',{state:'hidden'});
  await p.click('#paper-tab');
  await p.waitForSelector('#rig:visible');
  assert.equal(await p.isVisible('#ropes img'),false);
});

test('whale saves preserve another tab’s strokes, light and undo groups',async t=>{
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  t.after(()=>context.close());
  context.setDefaultTimeout(9000);
  const p=await context.newPage(),q=await context.newPage();
  // Register before the game. The second tab must miss the storage event itself.
  await q.addInitScript(()=>window.addEventListener('storage',e=>e.stopImmediatePropagation()));
  for(const tab of [p,q]){
    await tab.goto(url+'play/whale/');
    await tab.waitForSelector('#loading',{state:'hidden'});
    await tab.click('[data-tool=raise]');
  }
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('bubu:whale:world:v1')));
  for(const x of [171,200,230])await p.mouse.click(x,420);
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('bubu:whale:world:v1'))?.edits.length===3);
  const original=await state();
  await q.waitForFunction(()=>JSON.parse(localStorage.getItem('bubu:whale:world:v1'))?.edits.length===3);
  assert.ok(await q.isDisabled('#undo'));
  await q.click('#day');
  await q.waitForFunction(()=>JSON.parse(localStorage.getItem('bubu:whale:world:v1')).sun===1);
  assert.deepEqual((await state()).edits,original.edits);
  await p.waitForFunction(()=>document.body.dataset.time==='1');
  await q.mouse.click(185,410);
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('bubu:whale:world:v1')).edits.length===4);
  await p.click('#undo');
  await q.waitForFunction(()=>JSON.parse(localStorage.getItem('bubu:whale:world:v1')).edits.length===3);
  // q missed the undo. Its own stale undo must not remove another stroke.
  await q.click('#undo');
  await q.getByText(/另一页刚改过地形/).waitFor();
  await q.reload();
  await q.waitForSelector('#loading',{state:'hidden'});
  assert.deepEqual(await state(),{...original,sun:1});
  await q.click('[data-tool=raise]');
  await Promise.all([p.mouse.click(170,412),q.mouse.click(216,397)]);
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('bubu:whale:world:v1')).edits.length===5);
  assert.deepEqual((await state()).steps,[0,1,2,3,4]);
});

test('whale drawing saves a river as one stroke and works without browser storage',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  const river=async()=>{
    await p.click('[data-tool=sink]');
    await p.mouse.move(112,416);
    await p.mouse.down();
    await p.mouse.move(250,386,{steps:18});
    await p.mouse.up();
  };
  await p.goto(url+'play/whale/');
  await p.waitForSelector('#loading',{state:'hidden'});
  await river();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('bubu:whale:world:v1'))?.edits.length>1);
  await p.reload();
  await p.waitForSelector('#loading',{state:'hidden'});
  await p.click('#undo');
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('bubu:whale:world:v1')).edits.length===0);
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}}));
  await p.goto(url+'#backstage');
  await p.click('#bulb');
  await p.click('#letgo');
  await p.click('#cue-strip a');
  await p.waitForSelector('#loading',{state:'hidden'});
  assert.ok(await p.isVisible('#local'));
  assert.equal(await p.isVisible('#meet'),false);
  await river();
  await p.click('#undo');
  assert.ok(await p.isDisabled('#undo'));
});

test('whale sculpting schedules only one scene render per animation frame',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'no-preference'});
  await p.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    let frame;
    window.requestAnimationFrame=cb=>raf(t=>{frame=t;cb(t)});
    const gl=WebGL2RenderingContext.prototype,clear=gl.clear;
    gl.clear=function(...args){
      if(this.canvas.id==='orbit'&&window.renderTimes)window.renderTimes.push(frame);
      return clear.apply(this,args);
    };
  });
  await p.goto(url+'play/whale/');
  await p.waitForSelector('#loading',{state:'hidden'});
  await p.click('[data-tool=raise]');
  await p.mouse.move(190,420);
  await p.mouse.down();
  await p.evaluate(()=>{window.renderTimes=[]});
  await p.mouse.move(190,350,{steps:24});
  await p.mouse.up();
  const times=await p.evaluate(()=>window.renderTimes);
  assert.ok(times.length>0);
  assert.equal(times.length,new Set(times).size);
});

test('whale railway follows the last terrain stroke and keeps the first reunion exposure on the ticket',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'no-preference'});
  const errors=[];
  p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL/i.test(m.text()))errors.push(m.text())});
  await p.goto(url+'play/whale/#free');
  await p.waitForSelector('#loading',{state:'hidden'});
  const tap=s=>p.locator(s).tap();
  await tap('[data-tool=raise]');
  await p.touchscreen.tap(197,413);
  await p.getByText('去极光岭').waitFor();
  await tap('[data-tool=rain]');
  await p.touchscreen.tap(197,407);
  await p.getByText('去雨后桥').waitFor();
  await tap('#undo');
  await p.getByText('去极光岭').waitFor();
  await tap('#board');
  assert.match(await p.innerText('#route-label'),/开往 · 极光岭/);
  await tap('#volume');
  await tap('#faster');
  assert.equal(await p.getAttribute('#volume','aria-pressed'),'false');
  await p.waitForSelector('#ticket[data-ready]',{timeout:25000});
  assert.match(await p.innerText('#route-label'),/抵达 · 极光岭/);
  await tap('#pause');
  for(let i=0;i<3;i++)await tap('#cord');
  await p.getByText(/唱了 3 声/).waitFor();
  const print=async selector=>{
    const event=p.waitForEvent('download');
    await tap(selector);
    const download=await event;
    return sharp(await download.path()).resize(180).png().toBuffer();
  };
  const first=await print('#ticket');
  await tap('#day');
  await tap('#pause');
  await p.waitForTimeout(1480);
  assert.deepEqual(await print('#ticket'),first);
  assert.notDeepEqual(await print('#camera'),first);
  assert.deepEqual(errors,[]);
  await tap('#exit');
  await p.waitForSelector('#ticket[data-ready]',{state:'detached'});
  await p.reload();
  await p.getByText('去极光岭').waitFor();
  await tap('#board');
  assert.equal(await p.getAttribute('#volume','aria-pressed'),'false');
});

test('park review: category art stays in its card and navigation hits the intended link',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url+'categories/');
  for(const width of [1366,768,390,320]){
    await p.setViewportSize({width,height:768});
    const errors=await p.locator('main a').evaluateAll(links=>links.flatMap(a=>{
      const r=a.getBoundingClientRect(),art=a.querySelector('.planet')?.getBoundingClientRect();
      if(!a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return a.innerText;
      if(art&&(art.top<r.top-1||art.bottom>r.bottom+1||art.left<a.querySelector('strong').getBoundingClientRect().right))return a.innerText;
      return [];
    }));
    assert.deepEqual(errors,[],String(width));
  }
  await p.setViewportSize({width:1366,height:768});
  await p.click('main a[href="/tags/"]');
  await p.waitForURL(url+'tags/');
});

test('park review: short screens can tap the paper plane without hitting the hint',async t=>{
  const p=await open(t,{hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  for(const [width,height] of [[320,568],[360,640],[375,667],[430,760],[390,844],[844,390]]){
    await p.setViewportSize({width,height});
    await p.goto(url+'binary/?play');
    const plane=await p.locator('#g-flight').boundingBox();
    const hint=await p.locator('#g-hint').boundingBox();
    assert.ok(plane.y+plane.height<=hint.y,width+'px');
    await p.touchscreen.tap(plane.x+plane.width/2,plane.y+plane.height/2);
    await p.waitForSelector('#g-flight',{state:'hidden',timeout:1500});
    assert.equal(await p.innerText('#g-mail'),'1');
  }
});

test('park review: exiting the train allows immediate pinning and reduced motion finishes the camera move',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'no-preference'});
  await p.goto(url+'play/whale/');
  await p.click('#board');
  await p.waitForTimeout(1700);
  await p.click('#exit');
  await p.waitForTimeout(200);
  await p.click('#save');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>localStorage.getItem('bubu:whale:portrait'),null,{timeout:2200});
  await p.waitForTimeout(150); // Allow the motion change to render, still well inside the normal exit animation.
  await p.click('[data-tool=raise]');
  await p.locator('#orbit').press('Enter');
  await p.waitForSelector('#undo:enabled');
  await p.click('#board');
  await p.waitForSelector('#riding:visible',{timeout:1500});
});

test('park review: a pinned planet keeps the mail gift visible at the same rotation',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url+'play/whale/');
  await p.click('#save');
  await p.goto(url+'#haven');
  await p.waitForSelector('#spin');
  await p.evaluate(()=>{
    const w=JSON.parse(localStorage['bubu:haven:v1']);
    w.pending={day:w.born-1,kind:'cloud'};
    localStorage['bubu:haven:v1']=JSON.stringify(w);
  });
  await p.reload();
  await p.waitForSelector('#mailbox[data-ready]');
  await p.click('#mailbox');
  await p.click('#take');
  await p.locator('#spin').press('Home');
  const canvas=()=>p.locator('#globe').evaluate(c=>c.toDataURL());
  const withGift=await canvas();
  await p.evaluate(()=>{
    const k='bubu:haven:v1',w=JSON.parse(localStorage[k]);
    if(!w.plants.includes('cloud'))throw Error('未收到云朵树');
    w.plants=[];
    localStorage[k]=JSON.stringify(w);
    dispatchEvent(new StorageEvent('storage',{key:k}));
  });
  await p.locator('#spin').press('Home');
  assert.ok(await canvas()!==withGift,'the cloud tree must change the pinned portrait');
});

test('park review: named stories and the vending machine have their own search destinations',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url);
  await p.click('#open');
  for(const [q,href] of [['星际自动贩卖机','/play/vending/'],['月背末班车','/play/vending/'],['售货机','/play/vending/'],['捏星球','/play/whale/'],['云鲸出逃记','/#backstage'],['网页的背面','/#backstage']]){
    await p.fill('[data-index] input',q);
    await p.waitForFunction(()=>!document.querySelector('[data-index] section').textContent.includes('搜索中'));
    assert.equal(await p.locator('[data-index] section a').first().getAttribute('href',{timeout:1000}),href,q);
  }
  await p.keyboard.press('Enter');
  await p.waitForSelector('#rig:visible');
});

test('park review: just visiting a planet does not replace the last play or promise a nonexistent save',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url);
  await p.evaluate(()=>localStorage.setItem('bubu:recent:/play/star-rail/',String(Date.now())));
  await p.goto(url+'play/whale/');
  await p.click('.back');
  await p.waitForSelector('#continue-play[href]');
  assert.equal(await p.getAttribute('#continue-play','href'),'/play/star-rail/');
  assert.match(await p.innerText('#continue-play'),/再玩一次/);
  await p.goto(url+'play/whale/');
  await p.click('#board');
  await p.click('.back');
  await p.waitForSelector('#continue-play[href]');
  assert.equal(await p.getAttribute('#continue-play','href'),'/play/whale/');
});

test('park review: the race starts directly from the homepage',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url);
  await p.click('.launchpad .race');
  await p.waitForSelector('#stage.running iframe',{timeout:2500});
});

test('park review: opening the backstage pauses the typing loop and closing restores it',async t=>{
  const p=await open(t,{reducedMotion:'no-preference'});
  await p.clock.setFixedTime(new Date(2026,11,27,10));
  await p.goto(url);
  const paused=value=>p.waitForFunction(v=>document.querySelector('.cat-frame video').paused===v,value,{timeout:3500});
  await paused(false);
  await p.click('#paper-tab');
  await paused(true);
  await p.click('#paper-tab');
  await paused(false);
});

test('park review: favorites handle unavailable storage without a sync exception',async t=>{
  const p=await open(t);
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('unavailable','SecurityError')}}));
  await p.goto(url+'favorites/');
  assert.match(await p.innerText('[data-favorites]'),/未开启本地存储/);
  assert.equal(await p.isVisible('#backup'),false);
});

test('site review: short landscape dialogs keep primary actions in view',async t=>{
  const p=await open(t,{viewport:{width:568,height:320},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const clipped=[];
  for(const [route,buttons,action] of [
    ['play/galaxy/',['#wide','#name-star'],'#celebrate'],
    ['',['#mailbox'],'[data-send=cloud]'],
    ['favorites/',['#backup'],'#vault button[type=submit]'],
  ]){
    await p.goto(url+route);
    for(const button of buttons)await p.tap(button);
    await p.waitForSelector(action);
    const visible=await p.locator(action).evaluate(el=>{
      const box=el.getBoundingClientRect(),dialog=el.closest('dialog').getBoundingClientRect();
      return box.top>=dialog.top&&box.bottom<=dialog.bottom&&box.bottom<=innerHeight;
    });
    if(!visible)clipped.push(action);
  }
  assert.deepEqual(clipped,[]);
});

test('site review: search suspends the home video and back restores the front of the page',async t=>{
  const p=await open(t,{reducedMotion:'no-preference'});
  await p.clock.setFixedTime(new Date(2026,11,27,10));
  await p.goto(url);
  const paused=value=>p.waitForFunction(v=>document.querySelector('.cat-frame video').paused===v,value,{timeout:3500});
  await paused(false);
  await p.click('#open');
  await paused(true);
  await p.keyboard.press('Escape');
  await paused(false);
  await p.evaluate(()=>location.hash='backstage');
  await p.waitForSelector('.home[data-fold]');
  await p.goBack();
  await p.waitForSelector('.home:not([data-fold])');
  await paused(false);
});

test('site review: covered toys stop drawing and preserve manual pauses and immersion',async t=>{
  const p=await open(t,{reducedMotion:'no-preference'});
  await p.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    window.paints=0;
    CanvasRenderingContext2D.prototype.drawImage=function(...args){
      if(this.canvas.parentElement?.classList.contains('stage'))window.paints++;
      return draw.apply(this,args);
    };
  });
  const still=async()=>{
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.paints=0;resolve()}))));
    await p.waitForTimeout(180);
    assert.equal(await p.evaluate(()=>window.paints),0);
  };
  const moving=()=>p.waitForFunction(()=>window.paints>0,null,{timeout:2500});
  for(const toy of ['black-hole','galaxy']){
    await p.goto(url+'play/'+toy+'/');
    if(toy==='black-hole')await p.click('#toggle');
    await p.click('#wide');
    await moving();
    await p.keyboard.press('Control+k');
    await p.waitForSelector('dialog[data-index][open]');
    await still();
    await p.keyboard.press('Escape');
    await p.waitForSelector('dialog[data-index]',{state:'hidden'});
    assert.equal(await p.getAttribute('#wide','aria-pressed'),'true');
    await moving();
    if(toy==='galaxy'){
      const r=await p.locator('.player canvas').boundingBox();
      await p.mouse.move(r.x+r.width*.35,r.y+r.height*.45);
      await p.mouse.down();
      await still();
      await p.mouse.move(r.x+r.width*.6,r.y+r.height*.7);
      await moving();
      await still();
      await p.mouse.up();
      await moving();
    }
    await p.click('#toggle');
    await p.keyboard.press('Control+k');
    await p.waitForSelector('dialog[data-index][open]');
    await p.keyboard.press('Escape');
    assert.equal(await p.getAttribute('#toggle','data-paused'),'true');
    await still();
  }
});

test('site review: arcade focus stays in game and returns to the launch button',async t=>{
  const p=await open(t);
  await p.goto(url+'games/neon-overpass/');
  await p.click('#daily');
  await p.frameLocator('#stage iframe').locator('canvas').first().waitFor();
  await p.focus('#full');
  await p.keyboard.press('Shift+Tab');
  assert.equal(await p.evaluate(()=>document.activeElement===document.body||!!document.activeElement.closest('#stage')),true);
  await p.click('#quit');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'daily');
  await p.click('#open');
  await p.waitForSelector('dialog[data-index][open]');
});

test('site review: mobile editing defers diagrams and updates the next visible preview',async t=>{
  const p=await open(t,{viewport:{width:390,height:844}});
  const diagrams=[];
  p.on('request',r=>{if(/\/(mermaid|elk)[.-]/i.test(new URL(r.url()).pathname))diagrams.push(r.url())});
  await p.goto(url+'editor/');
  await p.waitForSelector('#studio[data-view=source] .cm-editor');
  await p.waitForTimeout(650);
  assert.deepEqual(diagrams,[]);
  assert.equal(await p.innerHTML('#output'),'');
  await p.click('[data-mode=render]');
  await p.waitForSelector('#output .diagram svg');
  await p.click('[data-mode=source]');
  await p.click('.cm-content');
  await p.keyboard.press('ControlOrMeta+a');
  await p.keyboard.insertText('# 满载而归');
  await p.click('[data-mode=render]');
  assert.equal(await p.locator('#output .diagram').count(),0,'no stale preview while the new draft renders');
  await p.getByRole('heading',{name:'满载而归',exact:true}).waitFor();
  assert.equal(await p.locator('#output .diagram').count(),0);
});

test('site review: phone thumbnails avoid fetching full scene illustrations',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},deviceScaleFactor:2});
  const art=[];
  p.on('request',r=>{
    if(/\/(orbits\/cat\.png|play\/star-rail\/express\.webp|preview\/whale\/planet-small\.webp|moon\/cover\.webp)$/.test(r.url()))art.push(r.url());
  });
  await p.goto(url+'games/');
  for(const img of await p.locator('.brand img,.row .cover img').all()){
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(e=>e.decode());
  }
  assert.deepEqual(art,[]);
});

test('site review: opening search mid-rewind suspends the clock until closing',async t=>{
  const p=await open(t,{reducedMotion:'no-preference'});
  await p.goto(url+'play/black-hole/');
  await p.click('#toggle');
  await p.waitForFunction(()=>Number.parseFloat(document.querySelector('#stamp').value)>1);
  await p.click('#rewind');
  await p.keyboard.press('Control+k');
  await p.waitForSelector('dialog[data-index][open]');
  const time=await p.innerText('#stamp');
  await p.waitForTimeout(800);
  assert.equal(await p.innerText('#stamp'),time);
  assert.ok(await p.isVisible('[data-rewinding]'));
  await p.keyboard.press('Escape');
  await p.waitForSelector('[data-rewinding]',{state:'detached'});
  assert.ok(parseFloat(await p.innerText('#stamp'))<parseFloat(time));
  assert.equal(await p.getAttribute('#toggle','data-paused'),'true');
});

test('park map: real stops, guide, arrow keys and mobile hit areas',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url);
  await p.click('.tour');
  await p.waitForURL(url+'map/');
  const stops=p.locator('.waypoints .station');
  assert.equal(await stops.count(),9);
  assert.equal(await p.innerText('#tally'),'0');
  assert.equal(await p.locator('.station[aria-current]').getAttribute('data-id'),'moon');
  await p.evaluate(()=>{
    localStorage.setItem('bubu:recent:/play/star-rail/','1234');
    dispatchEvent(new StorageEvent('storage',{key:'bubu:recent:/play/star-rail/'}));
  });
  assert.equal(await p.innerText('#tally'),'1');
  await p.click('#guide');
  assert.equal(await p.locator('#depart').getAttribute('href'),'/play/whale/');
  await p.locator('[data-id=whale]').press('ArrowDown');
  await p.waitForURL(url+'map/#binary');
  await p.reload();
  await p.waitForSelector('#depart[href="/binary/?play"]');
  await p.locator('[data-id=binary]').press('ArrowLeft');
  assert.equal(await p.locator('#depart').getAttribute('href'),'/play/galaxy/');
  assert.equal(await p.locator('#pilot').evaluate(s=>s.getAnimations().length),0);
  const narrow=await p.addStyleTag({content:'.atlas-book header *{letter-spacing:-.4em!important}'});
  for(const width of [320,390,580,610,620,621,700,820,1024,1440]){
    await p.setViewportSize({width,height:900});
    const ok=await stops.evaluateAll(nodes=>nodes.every(node=>[node,node.querySelector('span')].every(el=>{
      const r=el.getBoundingClientRect();
      return r.x>=0 && r.right<=innerWidth && node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    })));
    assert.ok(ok,'tap targets '+width);
    assert.ok(await p.locator('.atlas-book header a,#print-pass,.marquee a').evaluateAll(links=>
      links.every(el=>el.offsetWidth>=44&&el.offsetHeight>=44)));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await narrow.evaluate(el=>el.remove());
  await p.click('.station[data-id=race]');
  await p.click('#depart');
  await p.locator('#stage iframe').waitFor();
});

test('park map: all links work without scripting, no visit is fabricated when storage is unavailable',async t=>{
  const p=await open(t,{javaScriptEnabled:false});
  await p.goto(url+'map/');
  assert.equal(await p.locator('.station[href]:visible').count(),9);
  assert.equal(await p.locator('.pass:visible').count(),0);
  const q=await open(t);
  await q.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('unavailable')}}));
  await q.goto(url+'map/#radio');
  await q.waitForSelector('#depart[href="/radio/"]');
  assert.match(await q.innerText('.legend'),/无法读取/);
  assert.equal(await q.innerText('#tally'),'0');
  await q.click('.station[data-id=radio]');
  await q.waitForURL(url+'radio/');
});

test('souvenir ticket: local name, stamp count, download and short screens',async t=>{
  const p=await open(t,{viewport:{width:320,height:640}});
  await p.goto(url+'map/');
  await p.evaluate(()=>{
    for(const link of document.querySelectorAll('.waypoints a'))localStorage.setItem('bubu:recent:'+link.dataset.key,'123456');
    dispatchEvent(new StorageEvent('storage'));
  });
  await p.waitForFunction(()=>document.querySelector('#tally').textContent==='9');
  await p.click('#print-pass');
  await p.waitForSelector('#save-pass:enabled');
  const preview=p.locator('#print-booth canvas');
  const namePixels=()=>preview.evaluate(canvas=>
    Array.from(canvas.getContext('2d').getImageData(182,315,488,74).data));
  const initial=await namePixels();
  // A system without CJK fonts draws both four-character names as four
  // identical boxes. Use a mixed name and compare just the printed name.
  await p.fill('#print-booth input','云朵 42');
  const after=await namePixels();
  assert.ok(after.some((value,i)=>value!==initial[i]),'the name is printed on the ticket');
  for(const [width,height] of [[320,640],[667,320],[1280,720]]){
    await p.setViewportSize({width,height});
    const box=await p.locator('#save-pass').boundingBox();
    assert.ok(box.x>=0 && box.y>=0 && box.x+box.width<=width && box.y+box.height<=height);
    assert.equal(await p.locator('#print-booth').evaluate(el=>el.scrollWidth-el.clientWidth),0);
  }
  const download=p.waitForEvent('download');
  await p.click('#save-pass');
  const png=await download;
  const file=await png.path();
  const meta=await sharp(file).metadata();
  const printed=await sharp(file).extract({left:182,top:315,width:488,height:74}).ensureAlpha().raw().toBuffer();
  assert.ok(printed.equals(Buffer.from(after)),'the download matches the named preview');
  assert.deepEqual([meta.format,meta.width,meta.height],['png',1080,1440]);
  await p.keyboard.press('Escape');
  await p.waitForSelector('#print-booth',{state:'hidden'});
  assert.equal(await p.inputValue('#print-booth input'),'');
  assert.equal(await p.evaluate(()=>localStorage.getItem('bubu:recent:/radio/')),'123456');
});

test('screening room: switch reels, finish on the homepage and return to the selected print',async t=>{
  const p=await open(t,{viewport:{width:360,height:740},hasTouch:true,reducedMotion:'no-preference'});
  await p.clock.install();
  await p.goto(url+'map/#cinema');
  const strip=p.locator('#cinema .strip');
  const picks=strip.locator('button');
  assert.equal(await picks.count(),5);
  const stripY=()=>strip.evaluate(el=>el.getBoundingClientRect().y+scrollY);
  const h=await stripY();
  await picks.first().press('ArrowRight');
  assert.equal(await p.innerText('[data-shown] h3'),'谁关了星星');
  assert.equal(await p.locator('[data-film=blackout]').getAttribute('aria-pressed'),'true');
  assert.ok(Math.abs(await stripY()-h)<1,'changing stories keeps the strip in place');
  await p.tap('[data-shown] .watch a');
  await p.waitForURL(url+'?event=blackout&from=cinema');
  await p.clock.fastForward(650);
  await p.tap('#reconnect');
  await p.clock.fastForward(1600);
  assert.equal(await p.innerText('#film-return span'),'收到纪念物');
  assert.equal(await p.evaluate(()=>localStorage.getItem('bubu:surprise:v1')),null);
  await p.tap('#film-return a');
  await p.waitForURL(url+'map/?film=blackout#cinema');
  await p.waitForSelector('[data-reel=blackout][data-shown][data-seen]');
  assert.equal(await p.innerText('#collection strong'),'1');
  assert.equal(await p.innerText('#tally'),'0');
  assert.equal(await p.innerText('[data-shown] .watch a'),'重映');
  await p.tap('[data-film=whales]');
  await p.tap('[data-shown] .watch a');
  await p.waitForURL(url+'?event=whales&from=cinema');
  await p.clock.fastForward(700);
  await p.waitForSelector('#flyby');
  await p.keyboard.press('Escape');
  assert.equal(await p.innerText('#film-return span'),'放映已结束');
  assert.equal(await p.evaluate(()=>localStorage.getItem('bubu:keepsake:v1:whales')),null);
  await p.tap('#film-return button');
  assert.equal(await p.isVisible('#film-return'),false);
});

test('screening room: quiet illustrated editions, storage failure and no JavaScript',async t=>{
  const p=await open(t,{viewport:{width:320,height:667},reducedMotion:'reduce'});
  await p.goto(url+'map/?film=snow#cinema');
  await p.waitForSelector('[data-reel=snow][data-shown] .read button');
  assert.equal(await p.locator('.watch a:visible').count(),0);
  for(const button of await p.locator('[data-film]').all()){
    await button.click();
    await p.locator('[data-shown] img').evaluate(img=>img.decode());
    await p.click('[data-shown] .read button');
    assert.equal(await p.locator('[data-shown] .read button').isDisabled(),true);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
  }
  await p.reload();
  await p.waitForSelector('#collection:visible');
  assert.equal(await p.innerText('#collection strong'),'5');
  assert.equal(await p.innerText('#tally'),'0');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.waitForSelector('[data-shown] .watch a');
  await p.evaluate(()=>document.documentElement.dataset.motion='off');
  await p.waitForSelector('[data-shown] .read button');
  const q=await open(t,{reducedMotion:'reduce'});
  await q.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('unavailable')}}));
  await q.goto(url+'map/?film=__proto__#cinema');
  await q.click('[data-shown] .read button');
  assert.match(await q.innerText('#cinema .instructions'),/无法保存/);
  const plain=await open(t,{javaScriptEnabled:false,viewport:{width:360,height:720}});
  await plain.goto(url+'map/#cinema');
  assert.equal(await plain.locator('#cinema article:visible').count(),5);
  assert.equal(await plain.locator('#cinema button:visible,#cinema .watch a:visible').count(),0);
});

test('arcade: balanced rows, an uncollected screening and useful empty shelves',async t=>{
  const p=await open(t,{viewport:{width:768,height:900},reducedMotion:'reduce'});
  await p.goto(url+'games/?favorite');
  await p.waitForSelector('#empty button');
  assert.match(await p.innerText('#empty p'),/书签/);
  assert.equal(await p.isVisible('.matinee'),false);
  await p.click('#empty button');
  assert.equal(await p.locator('[data-games=all]').evaluate(el=>el===document.activeElement),true);
  assert.equal(await p.locator('#arcade .row:visible').count(),10);
  for(const width of [320,390,680,681,768,960,961,1440]){
    await p.setViewportSize({width,height:900});
    const state=await p.evaluate(()=>{
      const dims=e=>e.getBoundingClientRect();
      const targets=[...document.querySelectorAll('.gateway .portal,.browse > *,#by-mood .bookmark')];
      const sections=[...document.querySelectorAll('#by-mood section')];
      const groups=sections.map(group=>[...group.querySelectorAll(':scope > .row,:scope > .matinee')].map(dims));
      return {
        overflow:document.documentElement.scrollWidth-innerWidth,
        minHit:Math.min(...targets.map(el=>Math.min(dims(el).width,dims(el).height))),
        aligned:innerWidth>960?groups.every(g=>Math.abs(g.at(-1).bottom-groups[0].at(-1).bottom)<1):
          innerWidth<=680||groups.every(g=>g.every(r=>Math.abs(g[0].top-r.top)<1))
      };
    });
    assert.equal(state.overflow,0,String(width));
    assert.ok(state.minHit>=44,String(width));
    assert.ok(state.aligned,String(width));
  }
  await p.evaluate(()=>{
    localStorage.setItem('bubu:keepsake:v1:blackout','1');
    dispatchEvent(new StorageEvent('storage'));
  });
  await p.click('[data-games=recent]');
  assert.match(await p.innerText('#empty'),/游玩记录/);
  await p.click('#empty button');
  await p.click('.matinee');
  await p.waitForURL(url+'map/?film=whales#cinema');
  await p.waitForSelector('[data-shown][data-reel=whales]');
  assert.equal(await p.innerText('#collection strong'),'1');
  const q=await open(t);
  await q.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('off')}}));
  await q.goto(url+'games/?recent');
  await q.waitForSelector('#empty button');
  assert.match(await q.innerText('#empty'),/未开启本地存储/);
  await q.click('#empty button');
  assert.equal(await q.locator('#by-mood .row:visible').count(),10);
});

test('lake lookout: campsite entrance, three viewpoints, drag, paused frames and small screens',async t=>{
  const p=await open(t,{viewport:{width:320,height:640},reducedMotion:'reduce'});
  const loaded=[];
  p.on('request',r=>{if(r.url().includes('/orbits/lake.jpg')||/\/lake\..*\.js/.test(r.url()))loaded.push(r.url())});
  await p.goto(url);
  const doors=p.locator('.horizon-links a');
  assert.equal(await doors.count(),3);
  for(const door of await doors.all())await door.click({trial:true});
  assert.deepEqual(loaded,[]);
  await p.click('.lake-door');
  await p.waitForURL(url+'lake/');
  await p.waitForSelector('#motion[data-still]');
  const view=p.locator('#lake');
  const sample=()=>view.evaluate(c=>{
    const ctx=c.getContext('2d');
    // Sample a grid instead of copying full resolution PNGs between processes.
    const colors=[];
    for(let y=1;y<10;y++)for(let x=1;x<10;x++)
      colors.push(...ctx.getImageData(c.width*x/10,c.height*y/10,1,1).data.slice(0,3));
    return colors;
  });
  const camp=await sample();
  assert.ok(Math.max(...camp)-Math.min(...camp)>100);
  await view.press('ArrowLeft');
  assert.equal(await p.getAttribute('[data-view=dome]','aria-pressed'),'true');
  const dome=await sample();
  assert.notDeepEqual(dome,camp);
  await view.press('End');
  await p.waitForURL(url+'lake/#beacon');
  assert.notDeepEqual(await sample(),dome);
  await p.reload();
  await p.waitForSelector('[data-view=beacon][aria-pressed=true]');
  await p.click('[data-view=camp]');
  // A freshly rasterized gradient can round a color channel up or down.
  const change=colors=>colors.reduce((sum,value,i)=>sum+Math.abs(value-camp[i]),0)/camp.length;
  assert.ok(change(await sample())<1,'reload keeps the same landscape');
  await p.mouse.move(264,245);
  await p.mouse.down();
  await p.mouse.move(47,254,{steps:6});
  await p.mouse.up();
  assert.ok(change(await sample())>5,'dragging moves the panorama');
  await p.click('#motion');
  await p.waitForSelector('#motion:not([data-still])');
  await p.click('#motion');
  const still=await sample();
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.deepEqual(await sample(),still);
  for(const [width,height] of [[320,568],[568,320],[844,390],[1440,900],[1840,720]]){
    await p.setViewportSize({width,height});
    const fits=await p.evaluate(()=>[...document.querySelectorAll('a,button')].filter(el=>el.offsetWidth).every(el=>{
      const b=el.getBoundingClientRect();
      return b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5;
    }));
    assert.ok(fits,String(width));
  }
});

test('lake lookout: static panorama remains available without scripting or canvas',async t=>{
  for(const js of [false,true]){
    const p=await open(t,{javaScriptEnabled:js});
    if(js)await p.addInitScript(()=>HTMLCanvasElement.prototype.getContext=()=>null);
    await p.goto(url+'lake/');
    assert.equal(await p.locator('.guide:visible,#motion:visible').count(),0);
    assert.match(await p.locator('main').evaluate(m=>getComputedStyle(m).backgroundImage),/lake\.jpg/);
    assert.equal(await p.getAttribute('header a','href'),'/');
  }
});

test('lake lookout: light a constellation, release lanterns and greet the whale with motion off',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true});
  await p.addInitScript(()=>localStorage.setItem('bubu-motion','off'));
  await p.goto(url+'lake/#dome');
  await p.waitForSelector('#motion[data-still]');
  const lake=p.locator('#lake');
  const frame=()=>lake.evaluate(el=>el.toDataURL('image/jpeg',.62));
  const before=await frame();
  for(const name of ['猫咪座','纸飞机座','帆船座','已收起星图']){
    await lake.press('Space');
    assert.ok((await p.innerText('#response')).includes(name));
    if(name==='猫咪座')assert.ok(await frame()!==before);
  }
  assert.equal(await p.innerText('#action'),'点亮星座');
  await p.tap('[data-view=camp]');
  const camp=await frame();
  await p.tap('#action');
  const lamps=await frame();
  assert.ok(lamps!==camp);
  assert.match(await p.innerText('#response'),/星灯/);
  await p.tap('[data-view=beacon]');
  await p.tap('#action');
  const whale=await frame();
  assert.equal(await p.innerText('#action'),'告别星鲸');
  await p.tap('#action');
  assert.ok(await frame()!==whale);
  await p.tap('[data-view=camp]');
  await p.touchscreen.tap(170,360);
  assert.ok(await frame()!==lamps);
  assert.equal(await p.evaluate(()=>localStorage.getItem('bubu:recent:/lake/')),null);
});

test('lake studio: one frame for both finishes, even during input and rotation',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'lake/#beacon');
  await p.tap('#action');
  const storage=await p.evaluate(()=>JSON.stringify(localStorage));
  const requests=[];
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().includes('favicon'))requests.push(r.url())});
  await p.locator('#lake').press('s');
  await p.waitForSelector('#studio[open]');
  assert.ok(await p.locator('#leave-studio').evaluate(el=>el===document.activeElement));
  const download=async()=>{
    const [d]=await Promise.all([p.waitForEvent('download'),p.tap('#keep-photo')]);
    assert.match(d.suggestedFilename(),/^星湖-灯塔湾-\d{4}\.\d{2}\.\d{2}\.png$/);
    return sharp(await d.path());
  };
  const caption=p.locator('#caption');
  await caption.fill('来自灯塔湾');
  await caption.press('Space');
  await caption.press('s');
  await caption.press('Home');
  assert.equal(await caption.inputValue(),'来自灯塔湾 s');
  assert.ok(p.url().endsWith('#beacon'));
  const paper=await download();
  const {width,height,format}=await paper.metadata();
  assert.equal(format,'png');
  assert.ok(height>2048);
  await p.setViewportSize({width:844,height:390});
  await p.tap('[data-finish=plain]');
  assert.ok(await caption.isDisabled());
  const plain=await download();
  const size=await plain.metadata();
  assert.equal(size.height,2048);
  assert.ok(Math.abs(size.width-2048*390/844)<1);
  const edge=(width-size.width)/2;
  const crop=await paper.extract({left:edge,top:edge,width:size.width,height:size.height}).removeAlpha().raw().toBuffer();
  assert.ok(crop.equals(await plain.removeAlpha().raw().toBuffer()),'identical pixels inside the paper border');
  await p.tap('[data-finish=paper]');
  assert.equal(await caption.inputValue(),'来自灯塔湾 s');
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>document.activeElement===document.querySelector('#shutter')&&!document.querySelector('#caption').value);
  assert.equal(await p.locator('#print').evaluate(c=>c.width*c.height),1);
  assert.equal(await p.locator('#motion[data-still]').count(),1);
  assert.deepEqual(requests,[]);
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),storage);
});

test('lake studio: failed or cancelled exports keep the lake usable and discard stale photos',async t=>{
  const p=await open(t,{viewport:{width:568,height:320}});
  await p.goto(url+'lake/');
  await p.click('#shutter');
  await p.evaluate(()=>document.querySelector('#print').toBlob=()=>{throw Error('PNG unavailable')});
  await p.click('#keep-photo');
  await p.waitForSelector('#keep-photo:enabled');
  assert.match(await p.innerText('#studio [role=status]'),/没有生成/);
  await p.evaluate(()=>document.querySelector('#print').toBlob=cb=>window.exportPhoto=cb);
  await p.click('#keep-photo');
  await p.click('#leave-studio');
  await p.waitForFunction(()=>document.querySelector('#print').width===1);
  await p.click('#shutter');
  await p.evaluate(()=>window.exportPhoto(null));
  assert.match(await p.innerText('#studio [role=status]'),/只在这台设备/);
  await p.click('#leave-studio');
  await p.click('[data-view=dome]');
  await p.click('#action');
  assert.match(await p.innerText('#response'),/猫咪座/);
});

test('lake snapshots: the album opens from the cover without blocking the paper tab or weather strip',async t=>{
  const p=await open(t,{viewport:{width:1280,height:880}});
  await p.goto(url);
  await p.waitForSelector('#murmur');
  const album=p.locator('.snapshots');
  assert.equal(await album.getAttribute('href'),'/lake/');
  for(const width of [1280,941,940,701,501,390,320]){
    await p.setViewportSize({width,height:880});
    const hits=await album.evaluate(el=>{
      const r=el.getBoundingClientRect();
      const text=el.querySelector('.invitation').getBoundingClientRect();
      const fold=document.querySelector('#paper-tab').getBoundingClientRect();
      const forecast=document.querySelector('.forecast').getBoundingClientRect();
      return r.height>=44&&r.bottom<=forecast.top&&text.top>fold.bottom&&
        [r.left+5,r.left+r.width/2,r.right-5].every(x=>el.contains(document.elementFromPoint(x,r.top+r.height/2)));
    });
    assert.ok(hits,String(width));
  }
  await album.focus();
  await p.keyboard.press('Enter');
  await p.waitForURL(url+'lake/');
  await p.waitForSelector('#shutter');
  await p.click('#shutter');
  await p.waitForSelector('#studio[open]');
});

test('the home preload, banner and article thumbnail use one cover per screen size',async t=>{
  for(const [width,dpr] of [[390,3],[720,2],[721,2],[1440,1]]){
    const p=await open(t,{viewport:{width,height:900},deviceScaleFactor:dpr,reducedMotion:'reduce'});
    const covers=[];
    p.on('request',r=>{if(r.url().includes('/takeoff')&&r.resourceType()==='image')covers.push(r.url())});
    await p.goto(url);
    await p.locator('.scene-art img').evaluate(img=>img.decode());
    await p.locator('.note img').evaluateAll(async images=>{
      await Promise.all(images.map(img=>{img.loading='eager';return img.decode()}));
    });
    const info=await p.evaluate(()=>{
      const img=document.querySelector('.scene-art img');
      const resources=[...document.querySelectorAll('link[rel=preload][as=image]')];
      return {
        width:img.naturalWidth,src:img.currentSrc,
        preloaded:resources.filter(l=>matchMedia(l.media).matches).map(l=>l.href)
      };
    });
    assert.deepEqual(info.preloaded,[info.src]);
    assert.deepEqual(covers,[info.src]);
    assert.ok(width<=720?info.width>=1200&&info.width<=1500:info.width===2041);
  }
});

test('the cat falls back once on a broken compact clip and skips it on inefficient decoders',async t=>{
  const p=await open(t);
  await p.clock.setFixedTime(new Date(2026,11,27,10));
  await p.addInitScript(()=>{
    const native=HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType=function(type){
      return type.includes('av01')?'probably':native.call(this,type);
    };
    Object.defineProperty(navigator,'mediaCapabilities',{value:{
      decodingInfo:async()=>{
        if(location.search==='?missing')throw Error('unavailable');
        return {supported:true,smooth:true,powerEfficient:location.search==='?compact'};
      }
    }});
  });
  const videos=[];
  await p.route('**/typing.mp4',r=>{
    const path=new URL(r.request().url()).pathname;
    videos.push(path);
    return path.includes('/av1/')?r.abort():r.continue();
  });
  for(const variant of ['?compact','?battery','?missing']){
    videos.length=0;
    await p.goto(url+variant);
    await p.waitForFunction(()=>document.querySelector('.scene-art video').currentTime>0);
    await p.waitForSelector('video.playing');
    assert.equal(videos.filter(path=>path.includes('/av1/')).length,variant==='?compact'?1:0);
    assert.equal(videos.at(-1),'/orbits/typing.mp4');
  }
});

test('home planet: railway and mountain tunnel follow their own visits, including with motion off',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.goto(url+'#haven');
  await p.waitForSelector('#spin');
  const planet=async path=>p.evaluate(path=>{
    for(const id of ['whale','star-rail']){
      const key='bubu:recent:/play/'+id+'/';
      if(path===id)localStorage.setItem(key,String(Date.now()));
      else localStorage.removeItem(key);
    }
    dispatchEvent(new StorageEvent('storage'));
    const canvas=document.createElement('canvas');
    canvas.width=400;canvas.height=320;
    const c=canvas.getContext('2d');
    c.translate(200,160);
    document.dispatchEvent(new CustomEvent('bubu:planet',{detail:c}));
    const count=(x,y,w,h)=>{
      const pixels=c.getImageData(x,y,w,h).data;
      let n=0;
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]>215)n++;
      return n;
    };
    return {rails:count(15,100,35,120),tunnel:count(188,261,54,40)};
  },path);
  const empty=await planet('none');
  const tunnel=await planet('whale');
  assert.ok(tunnel.tunnel>empty.tunnel+140);
  assert.equal(tunnel.rails,empty.rails);
  const train=await planet('star-rail');
  assert.ok(train.rails>empty.rails+100);
  assert.equal(train.tunnel,empty.tunnel);
  assert.deepEqual(await planet('none'),empty);
});

test('planet guidebook: 18 illustrations load on demand, point to the real routes and preserve focus',async t=>{
  const p=await open(t,{viewport:{width:320,height:568},hasTouch:true,reducedMotion:'reduce'});
  const loaded=[];
  p.on('request',r=>{if(r.url().includes('/handbook.'))loaded.push(r.url())});
  await p.goto(url+'#haven');
  await p.waitForSelector('#open-guidebook');
  assert.deepEqual(loaded,[]);
  assert.equal(await p.innerText('#open-guidebook b'),'0 / 18');
  const inventory=()=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('bubu:recent:')||k.startsWith('bubu:keepsake:')));
  await p.tap('#open-guidebook');
  await p.waitForSelector('#guidebook [data-pin]');
  const names=new Set();
  for(const [i,n] of [9,5,4].entries()){
    await p.locator('#guidebook .chapters button').nth(i).tap();
    const pins=p.locator('#guidebook [data-pin]');
    assert.equal(await pins.count(),n);
    for(const item of await pins.all()){
      const icon=await item.locator('svg').first().evaluate(svg=>svg.getBBox().width);
      assert.ok(icon>40);
      names.add(await item.getAttribute('data-pin'));
    }
    const ok=await p.locator('#guidebook').evaluate(d=>d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth);
    assert.ok(ok,'fits on 320 '+i);
  }
  assert.equal(names.size,18);
  await p.locator('.slots [data-pin=cloud]').focus();
  await p.keyboard.press('ArrowDown');
  assert.equal(await p.getAttribute('.slots [aria-pressed=true]','data-pin'),'rain');
  await p.tap('#guidebook .find-piece');
  await p.waitForSelector('#writing:visible');
  await p.keyboard.press('Escape');
  await p.tap('#open-guidebook');
  await p.locator('.chapters button').first().tap();
  await p.tap('[data-pin=race]');
  assert.equal(await p.getAttribute('#guidebook .find-piece','href'),'/games/neon-overpass/?play');
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>document.activeElement.id==='open-guidebook');
  assert.deepEqual(await inventory(),[]);
  await p.tap('#open-guidebook');
  await p.locator('.chapters button').nth(1).tap();
  await p.tap('[data-pin=gift-ufo]');
  assert.equal(loaded.length,1);
  await p.tap('#guidebook .find-piece');
  await p.waitForSelector('[data-reel=ufo][data-shown]');
});

test('planet guidebook: real visits, earned gifts and a caught moon update independently across tabs',async t=>{
  const context=await browser.newContext({viewport:{width:568,height:320},reducedMotion:'reduce'});
  const errors=[];
  context.setDefaultTimeout(9000);
  context.on('weberror',event=>errors.push(event.error().message));
  t.after(async()=>{await context.close();assert.deepEqual(errors,[])});
  const other=await context.newPage();
  const p=await context.newPage();
  await other.goto(url+'radio/');
  await other.click('#fm-next');
  await p.goto(url+'#guidebook');
  await p.waitForSelector('[data-pin=radio] i');
  assert.equal(await p.innerText('#guidebook header b'),'1 / 18');
  await other.evaluate(()=>{
    localStorage.setItem('bubu:recent:/play/moon/',String(Date.now()));
    localStorage.setItem('bubu:keepsake:v1:whales','1');
    localStorage.setItem('bubu:recent:/play/star-rail/','Infinity');
    const key='bubu:haven:v1';
    localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),plants:['rain','rain','unknown']}));
  });
  await p.waitForFunction(()=>document.querySelector('#guidebook header b').textContent==='3 / 18');
  assert.equal(await p.locator('[data-pin=moon] i').count(),0);
  await other.evaluate(()=>localStorage.setItem('bubu:moon:v1',JSON.stringify({moon:{x:10,y:10,phase:0},light:1,caught:2,items:[]})));
  await p.waitForSelector('[data-pin=moon] i');
  assert.equal(await p.innerText('#guidebook header b'),'4 / 18');
  await p.keyboard.press('Escape');
  await p.waitForURL(url+'#haven');
});

test('planet guidebook: browsing is still possible without local storage',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('unavailable')}}));
  await p.goto(url+'#guidebook');
  await p.waitForSelector('#guidebook .guide-note');
  assert.match(await p.innerText('.guide-note'),/无法保存/);
  await p.locator('.chapters button').last().click();
  assert.equal(await p.getAttribute('#guidebook .find-piece','href'),null);
  await p.locator('.chapters button').first().click();
  assert.equal(await p.getAttribute('#guidebook .find-piece','href'),'/play/star-rail/');
});

test('planet postcards: six sky stamps, click-time framing and recovery from an unavailable print module',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  const helpers=[];
  p.on('request',r=>{if(/\/postcard\..*\.js/.test(r.url()))helpers.push(r.url())});
  await p.goto(url+'#haven');
  await p.waitForSelector('#spin');
  assert.equal(helpers.length,0);
  const stamps=new Set();
  for(const sky of ['aurora','honey','halo','snow','comet','eclipse']){
    const waiting=p.waitForEvent('download');
    await p.evaluate(async id=>{
      document.documentElement.dataset.skyscape=id;
      await Promise.resolve();
      document.querySelector('#souvenir').click();
      document.documentElement.dataset.skyscape='aurora';
    },sky);
    const file=await waiting;
    assert.match(file.suggestedFilename(),/-星球明信片\.png$/);
    const stamp=await sharp(await file.path()).extract({left:1400,top:855,width:100,height:129}).resize(30).removeAlpha().raw().toBuffer();
    stamps.add(stamp.toString('base64'));
  }
  assert.equal(stamps.size,6,'all printed stamps differ');
  assert.equal(helpers.length,1);
  const q=await open(t,{reducedMotion:'reduce'});
  await q.route('**/postcard.*.js',r=>r.abort());
  await q.goto(url+'#haven');
  const [file]=await Promise.all([q.waitForEvent('download'),q.click('#souvenir')]);
  assert.match(file.suggestedFilename(),/-星球照片\.png$/);
  const {width,height}=await sharp(await file.path()).metadata();
  assert.deepEqual([width,height],[1600,1120]);
  assert.match(await q.innerText('#greeting'),/无边框/);
});

test('planet guidebook: the viewfinder visits only owned models, keyboard and drag return to the same page',async t=>{
  const p=await open(t,{viewport:{width:320,height:568},reducedMotion:'reduce'});
  await p.goto(url+'#guidebook');
  await p.waitForSelector('#guidebook [data-pin]');
  const inspect=p.locator('#guidebook .inspect');
  const photo=p.locator('.finder canvas');
  const caption=()=>p.innerText('.field-copy h3');
  const add=async key=>p.evaluate(key=>{
    localStorage.setItem(key,'1');
    window.dispatchEvent(new StorageEvent('storage',{key}));
  },key);
  assert.equal(await inspect.isVisible(),false);
  await add('bubu:recent:/play/star-rail/');
  await inspect.click();
  const right=p.locator('.finder button').last();
  assert.equal(await right.isVisible(),false);
  await add('bubu:keepsake:v1:ufo');
  await add('bubu:keepsake:v1:snow');
  const storage=()=>p.evaluate(()=>JSON.stringify(localStorage));
  const before=await storage();
  assert.equal(await right.isVisible(),true);
  await p.keyboard.press('ArrowRight');
  assert.equal(await caption(),'小飞碟');
  assert.match(await photo.getAttribute('aria-label'),/小飞碟/);
  await right.click();
  assert.equal(await caption(),'围巾雪人');
  const box=await photo.boundingBox();
  await p.mouse.move(box.x+box.width*.8,box.y+box.height/2);
  await p.mouse.down();
  await p.mouse.move(box.x+box.width*.2,box.y+box.height/2,{steps:5});
  await p.mouse.up();
  assert.equal(await caption(),'星轨特快');
  await p.waitForFunction(()=>{
    const c=document.querySelector('.finder canvas');
    return c.width>180&&c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]===255;
  });
  assert.equal(await storage(),before);
  for(let i=0;i<4;i++){
    await p.keyboard.press('Escape');
    assert.equal(await inspect.evaluate(b=>document.activeElement===b),true);
    assert.equal(await photo.isVisible(),false);
    await inspect.click();
  }
  await p.evaluate(()=>{
    localStorage.removeItem('bubu:recent:/play/star-rail/');
    window.dispatchEvent(new StorageEvent('storage'));
  });
  assert.equal(await photo.isVisible(),false);
  assert.equal(await inspect.isVisible(),false);
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.pin),'star-rail');
  await p.keyboard.press('Escape');
  await p.waitForURL(url+'#haven');
});

test('favorites: visual, reading and keyboard order agree within a second, removal can be undone',async t=>{
  const p=await open(t,{viewport:{width:320,height:568},reducedMotion:'reduce',hasTouch:true});
  const paths=['/play/star-rail/','/radio/','/binary/'];
  await p.addInitScript(paths=>{
    paths.forEach((path,i)=>localStorage.setItem('bubu:favorite:'+path,String(1777000000012-i)));
    localStorage.setItem('bubu:favorite:/play/moon/','Infinity');
  },paths);
  await p.goto(url+'favorites/');
  const buttons=p.locator('#shelf-items .row:visible [data-bookmark]');
  const keys=()=>buttons.evaluateAll(all=>all.map(b=>b.dataset.bookmark));
  assert.deepEqual(await keys(),paths);
  const second=buttons.nth(1);
  assert.match(await second.getAttribute('aria-label'),/星际电台/);
  await second.press('Enter');
  const undo=p.locator('[data-undo]');
  assert.equal(await undo.evaluate(b=>document.activeElement===b),true);
  assert.deepEqual(await keys(),[paths[0],paths[2]]);
  assert.match(await p.innerText('.restore'),/星际电台/);
  await undo.press('Enter');
  assert.deepEqual(await keys(),[paths[1],paths[0],paths[2]]);
  assert.equal(await buttons.first().evaluate(b=>document.activeElement===b),true);
  assert.equal(await undo.isVisible(),false);
  await buttons.first().tap();
  await p.tap('[data-dismiss]');
  assert.equal(await undo.isVisible(),false);
  await buttons.first().tap();
  await buttons.first().tap();
  assert.equal(await p.isVisible('[data-empty]'),true);
  await undo.tap();
  assert.deepEqual(await keys(),[paths[2]]);
  assert.equal(await p.isVisible('[data-empty]'),false);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
});

test('favorites: stale undo does not overwrite a later action in another tab',async t=>{
  const context=await browser.newContext({reducedMotion:'reduce'});
  context.setDefaultTimeout(9000);
  const errors=[];
  context.on('weberror',e=>errors.push(e.error().message));
  t.after(async()=>{await context.close();assert.deepEqual(errors,[])});
  const p=await context.newPage();
  const key='bubu:favorite:/radio/';
  await p.goto(url+'favorites/');
  const other=await context.newPage();
  await other.goto(url+'favorites/');
  await other.evaluate(k=>localStorage.setItem(k,'123'),key);
  await p.click('.row:visible [data-bookmark]');
  await p.waitForSelector('[data-undo]');
  await other.evaluate(k=>localStorage.setItem(k,'-1900000000111'),key);
  await p.waitForSelector('[data-undo]',{state:'hidden'});
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'-1900000000111');
  assert.equal(await p.isVisible('[data-empty]'),true);
  await other.close();
});

test('favorites: ticket stubs keep the game, its discussion and the essay independently reachable',async t=>{
  const p=await open(t,{viewport:{width:320,height:568},reducedMotion:'reduce',hasTouch:true});
  await p.addInitScript(()=>{
    localStorage.setItem('bubu:favorite:/articles/neon-overpass.html','1777000000023');
    localStorage.setItem('bubu:favorite:/2026/12/12/relaunch/','1777000000001');
  });
  await p.goto(url+'favorites/');
  const race=p.locator('[data-entry=race]');
  const dest='/games/neon-overpass/';
  assert.deepEqual(await race.locator('a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),[dest,dest+'?play',dest+'#discussion']);
  for(const width of [320,390,820,1024]){
    await p.setViewportSize({width,height:640});
    const ok=await p.locator('#shelf-items .row:visible').evaluateAll(rows=>rows.every(row=>{
      const button=row.querySelector('button'),img=row.querySelector('.stub svg');
      const hit=e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)};
      return row.querySelector('time').dateTime&&img.getBBox().width>30&&button.offsetHeight>=44&&button.offsetWidth>=44
        &&button.contains(hit(button))&&hit(img).closest('a')===row.querySelector('h3 a')
        &&[...row.querySelectorAll('.extras a')].every(a=>a.contains(hit(a)));
    }));
    assert.equal(ok,true,'independent hit areas at '+width);
  }
  await p.locator('#shelf-items .row:visible').last().locator('h3 a').tap();
  await p.waitForURL(url+'2026/12/12/relaunch/');
});

test('favorites: the travel case draws all nine rides before repeating, and saves only on request',async t=>{
  const p=await open(t,{viewport:{width:480,height:320},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'favorites/');
  const draw=p.locator('#draw-ticket');
  await draw.waitFor();
  const state=()=>p.evaluate(()=>JSON.stringify(localStorage));
  const before=await state();
  const draws=await p.evaluate(()=>{
    const draws=[];
    for(let i=0;i<19;i++){
      document.querySelector('#draw-ticket').click();
      const offer=document.querySelector('#case .offer'),r=offer.getBoundingClientRect();
      draws.push({href:offer.querySelector('a').getAttribute('href'),visible:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,
        pin:document.querySelector('#ticket-art .emblem').getBBox().width>32});
    }
    return draws;
  });
  const routes=['/binary/?play','/games/neon-overpass/?play','/play/black-hole/','/play/galaxy/','/play/moon/','/play/particles/','/play/star-rail/','/play/whale/','/radio/'];
  for(const index of [0,9])assert.deepEqual(draws.slice(index,index+9).map(d=>d.href).sort(),routes);
  assert.ok(draws.every((v,i)=>v.visible&&v.pin&&v.href!==draws[i-1]?.href));
  assert.equal(await p.locator('#case').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  await p.tap('#put-back');
  assert.equal(await p.isVisible('#case .destinations'),true);
  assert.equal(await state(),before);
  await p.setViewportSize({width:320,height:568});
  await draw.tap();
  const name=await p.innerText('#case h2');
  await p.tap('#pack');
  assert.equal(await p.isVisible('[data-empty]'),false);
  assert.equal(await p.locator('#shelf-items .row:visible').count(),1);
  assert.ok((await p.innerText('#shelf-items .row:visible h3')).includes(name));
  assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('bubu:recent:')).length),0);
  await p.reload();
  assert.equal(await p.locator('#shelf-items .row:visible').count(),1);
  await p.tap('#shelf-items .row:visible button');
  assert.equal(await p.isVisible('#draw-ticket'),true);
  assert.equal(await p.isVisible('#case .offer'),false);
});

test('lake drawing: hang a hand-drawn star chart, undo a clear, rotate and photograph it',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  const loaded=[];
  p.on('request',r=>{if(r.url().includes('/observatory.'))loaded.push(r.url())});
  await p.goto(url+'lake/#dome');
  await p.waitForSelector('#motion[data-still]');
  const lake=p.locator('#lake');
  const pixels=()=>lake.evaluate(c=>c.toDataURL('image/jpeg',.45));
  const before=await pixels();
  assert.equal(loaded.length,0);
  await p.tap('#starmaker');
  const board=p.locator('#slate');
  await board.waitFor();
  assert.equal(await p.isDisabled('#hang'),true);
  const r=await board.boundingBox();
  const move=(x,y)=>p.mouse.move(r.x+x*r.width,r.y+y*r.height,{steps:3});
  await move(.22,.3);await p.mouse.down();
  await move(.5,.7);await move(.8,.3);await move(.22,.3);await p.mouse.up();
  const title=()=>p.innerText('#balance');
  const n=await title();
  assert.ok(parseInt(n)>3);
  await p.touchscreen.tap(r.x+r.width*.5,r.y+r.height*.17);
  assert.equal(parseInt(await title()),parseInt(n)+1);
  await p.tap('#wipe');assert.equal(await p.isDisabled('#hang'),true);
  await p.tap('#step-back');await p.tap('#step-back');assert.equal(await title(),n);
  await p.tap('#step-forward');
  await p.setViewportSize({width:1170,height:320});
  await p.tap('#hang');
  await p.waitForURL(url+'lake/#dome');
  await p.waitForFunction(()=>document.querySelector('#action span').textContent==='收起星图');
  await p.setViewportSize({width:390,height:844});
  await p.waitForFunction(()=>document.getElementById('lake').width===390);
  assert.notEqual(await pixels(),before);
  await p.tap('#shutter');
  await p.waitForSelector('#studio[open]');
  const offer=p.waitForEvent('download');
  await p.tap('#keep-photo');
  assert.match((await offer).suggestedFilename(),/观星台/);
  await p.tap('#leave-studio');
  for(const name of ['已收起星图','猫咪座','纸飞机座','帆船座','我的星座']){
    await p.tap('#action');
    assert.ok((await p.innerText('#response')).includes(name));
  }
  await p.tap('#starmaker');
  assert.equal(parseInt(await title()),parseInt(n)+1);
  assert.equal(loaded.length,1);
});

test('lake drawing: the keyboard operates the chart independently of the lake, without storage',async t=>{
  const p=await open(t,{viewport:{width:450,height:350},reducedMotion:'reduce'});
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}}));
  await p.goto(url+'lake/#draw');
  await p.waitForSelector('#observatory[open]');
  const chart=p.locator('#slate');
  await chart.focus();
  for(const key of ['Space','ArrowLeft','ArrowLeft','ArrowUp','Space'])await p.keyboard.press(key);
  assert.equal(await p.innerText('#balance'),'3 / 72');
  await p.keyboard.press('Control+z');
  assert.equal(await p.isDisabled('#hang'),true);
  await p.keyboard.press('Control+Shift+z');
  assert.equal(await p.isDisabled('#hang'),false);
  await p.keyboard.press('s');
  assert.equal(await p.isVisible('#studio'),false);
  await p.keyboard.press('Escape');
  await p.waitForURL(url+'lake/#camp');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'starmaker');
  await p.keyboard.press('d');
  await p.waitForSelector('#slate');
  assert.equal(await p.innerText('#balance'),'3 / 72');
  assert.equal(await p.locator('#observatory').evaluate(d=>d.scrollHeight<=d.clientHeight+1),true);
});

test('lake drawing: palette and optional name reach the sky without changing the photograph or local data early',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'lake/#draw');
  const slate=p.locator('#slate');
  await slate.waitFor();
  const storage=()=>p.evaluate(()=>JSON.stringify(localStorage));
  const before=await storage();
  await slate.tap();
  const images=new Set();
  for(let i=0;i<3;i++){
    const drop=p.locator('.pigments button').nth(i);
    await drop.tap();
    assert.equal(await drop.getAttribute('aria-pressed'),'true');
    const input=p.locator('#star-name');
    await input.fill('<b>长尾星</b>');
    await input.press('ArrowLeft');
    assert.equal(await p.isVisible('#studio'),false);
    await p.tap('#hang');
    await p.waitForFunction(()=>document.querySelector('#response').textContent.includes('长尾星'));
    assert.equal(await p.locator('#response b').count(),0);
    images.add(await p.locator('#lake').evaluate(c=>c.toDataURL('image/png')));
    await p.tap('#starmaker');
    assert.equal(await input.inputValue(),'<b>长尾星</b>');
  }
  assert.equal(images.size,3);
  assert.equal(await storage(),before);
});

test('lake drawing: a local album survives reload, restores the previous draft and confirms removal',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'lake/#draw');
  const board=p.locator('#slate'),ink=p.locator('.pigments button');
  const name=p.locator('#star-name');
  await board.tap();await ink.nth(2).tap();
  await name.fill('星湖月色');
  await p.tap('#open-folio');
  await p.tap('#file-work');
  assert.equal(await p.isDisabled('#file-work'),true);
  assert.equal(await p.locator('.sheet:enabled').count(),1);
  await p.reload();
  await board.tap({position:{x:60,y:50}});
  await board.tap({position:{x:80,y:60}});
  await name.fill('原稿');
  await p.tap('#open-folio');
  await p.tap('.sheet:enabled');
  assert.equal(await name.inputValue(),'星湖月色');
  assert.equal(await ink.nth(2).getAttribute('aria-pressed'),'true');
  assert.equal(await p.innerText('#balance'),'1 / 72');
  await p.tap('#step-back');
  assert.equal(await name.inputValue(),'原稿');
  assert.equal(await p.innerText('#balance'),'2 / 72');
  await p.tap('#step-forward');
  assert.equal(await name.inputValue(),'星湖月色');
  await p.tap('#open-folio');await p.tap('#manage');await p.tap('.sheet:enabled');
  await p.tap('#leave-file');
  assert.equal(await p.locator('.sheet:enabled').count(),1);
  await p.tap('.sheet:enabled');await p.tap('#remove-file');
  assert.equal(await p.locator('.sheet:enabled').count(),0);
  await p.keyboard.press('Escape');
  assert.equal(await board.isVisible(),true);
  await p.tap('#hang');
  await p.waitForFunction(()=>document.querySelector('#response').textContent.includes('星湖月色'));
});

test('lake drawing: a missing or read-only local album does not destroy the current drawing',async t=>{
  for(const mode of ['blocked','quota']){
    const p=await open(t,{viewport:{width:480,height:320},reducedMotion:'reduce'});
    await p.addInitScript(mode=>{
      if(mode==='blocked')Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}});
      else Storage.prototype.setItem=()=>{throw new DOMException('quota','QuotaExceededError')};
    },mode);
    await p.goto(url+'lake/#draw');
    await p.click('#slate');
    await p.click('#open-folio');
    if(mode==='quota')await p.click('#file-work');
    assert.match(await p.innerText('#file-note'),/存储不可用|未能保存/);
    await p.click('#folio-back');
    assert.equal(await p.innerText('#balance'),'1 / 72');
    await p.click('#hang');
    await p.waitForFunction(()=>document.querySelector('#action span').textContent==='收起星图');
  }
});

test('park shortcuts: the drawing desk, sky album and suitcase can be found without a full-text index',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.route('**/pagefind/**',r=>r.abort());
  await p.goto(url+'log/');
  await p.waitForSelector('.log a[href="/lake/#draw"]');
  await p.waitForSelector('.log a[href="/album/"]');
  await p.waitForSelector('.log a[href="/reef/"]');
  await p.waitForSelector('.log a[href="/reef/#paint"]');
  await p.click('#open');
  for(const [key,href] of [['水族馆','/reef/'],['喂鱼','/reef/'],['海底纪念票','/reef/'],['水母','/reef/#deep'],['深海','/reef/#deep'],['aquarium','/reef/'],
    ['画小鱼','/reef/#paint'],['我的鱼','/reef/#paint'],['小鱼画室','/reef/#paint'],['锦鲤','/reef/#paint'],['paint fish','/reef/#paint'],
    ['钟楼','/clock/'],['跨年','/clock/#midnight'],['倒计时','/clock/#midnight'],['新年贺卡','/clock/#card'],['游园相册','/album/'],['我的照片','/album/'],['星标照片','/album/'],['photo album','/album/'],['灯光秀','/lights/'],['无人机','/lights/'],['星座加演','/lights/'],['加演','/lights/'],['夜游','/games/#wheel'],['Ferris Wheel','/games/#wheel'],['星湖来信','/lake/#letter'],
    ['云鲸座','/lake/#letter'],['行李箱','/favorites/'],['星球特写','/#guidebook'],['邮票','/#haven'],
    ['星湖观景台','/lake/'],['星图册','/lake/#draw'],['画星座','/lake/#draw'],['星座','/lake/#draw']]){
    await p.fill('[data-index] input',key);
    assert.equal(await p.locator('[data-index] section a').first().getAttribute('href'),href,key);
  }
  await p.keyboard.press('Enter');
  await p.waitForURL(url+'lake/#draw');
  await p.waitForSelector('#observatory[open] #slate');
  await p.click('#open-folio');
  assert.equal(await p.locator('#folio .sheet').count(),6);
});

test('search keeps keyboard choices in view, resets the scroll and ignores IME navigation',async t=>{
  const p=await open(t,{viewport:{width:375,height:520},reducedMotion:'reduce'});
  await p.goto(url);
  await p.keyboard.press('Control+k');
  const field=p.locator('[data-index] input');
  await field.waitFor();
  await field.dispatchEvent('keydown',{key:'ArrowUp',isComposing:true});
  assert.equal(await p.locator('[data-index] .selected').count(),0);
  const tour=async selector=>p.locator('[data-index] '+selector).evaluate(box=>{
    const input=box.closest('dialog').querySelector('input');
    const links=box.querySelectorAll('a');
    const failures=[];
    for(const key of ['ArrowDown','ArrowUp'])for(let i=0;i<links.length;i++){
      input.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
      const item=box.querySelector('.selected');
      const bounds=item.getBoundingClientRect(),area=box.getBoundingClientRect();
      if(bounds.top<area.top-1||bounds.bottom>area.bottom+1||bounds.height<44)failures.push(item.href);
    }
    return {count:links.length,failures};
  });
  const glyphs=await p.locator('[data-index] .jump a').evaluateAll(links=>links.map(link=>{
    const path=link.querySelector('svg[aria-hidden=true] path');
    return path?.getTotalLength()>0?path.getAttribute('d'):null;
  }));
  assert.ok(glyphs.every(Boolean));
  assert.equal(new Set(glyphs).size,glyphs.length);
  const grid=await tour('.jump');
  assert.ok(grid.count>=25);
  assert.deepEqual(grid.failures,[]);
  assert.match(await p.innerText('[data-index] .spoken'),/首页/);
  await p.keyboard.press('Escape');
  await p.keyboard.press('Control+k');
  assert.equal(await p.locator('[data-index] .jump').evaluate(el=>el.scrollTop),0);
  await field.fill('星');
  await p.waitForFunction(()=>!document.querySelector('[data-index] section').textContent.includes('搜索中'));
  const list=await tour('section');
  assert.ok(list.count>10);
  assert.deepEqual(list.failures,[]);
  await field.fill('');
  await p.keyboard.press('ArrowUp');
  assert.equal(await p.getAttribute('[data-index] .selected','href'),'/');
});

test('search handles multi-word destinations and lets a visitor recover from an empty result',async t=>{
  const p=await open(t,{viewport:{width:320,height:540},reducedMotion:'reduce'});
  await p.goto(url+'log/');
  await p.click('#open');
  const field=p.locator('[data-index] input');
  const list=p.locator('[data-index] section');
  for(const [term,destination] of [['星湖','/lake/'],['星湖 画星座','/lake/#draw'],['画板 星湖','/lake/#draw'],
    ['车票　轨道','/play/star-rail/'],['ＯｒＢｉｔ　ＦＭ','/radio/'],['晚霞','/play/moon/'],
    ['鲸鱼','/#backstage'],['Galaxy Maker','/play/galaxy/'],['Neon Overpass','/games/neon-overpass/']]){
    await field.fill(term);
    assert.equal(await list.locator('a').first().getAttribute('href'),destination,term);
  }
  await field.fill('zznonexistentzz');
  const suggestions=list.locator('.try-search button');
  await suggestions.first().waitFor();
  assert.equal(await suggestions.count(),3);
  assert.equal(await list.locator('a').count(),0);
  assert.ok(await suggestions.evaluateAll(items=>items.every(item=>item.clientHeight>=44&&item.getBoundingClientRect().right<=innerWidth)));
  await suggestions.last().click();
  assert.equal(await field.inputValue(),'放烟花');
  assert.equal(await field.evaluate(el=>el===document.activeElement),true);
  await p.keyboard.press('Enter');
  await p.waitForURL(url+'play/particles/');
});

test('logbook filters, date jumps and back navigation share the same history',async t=>{
  const p=await open(t,{viewport:{width:360,height:640},reducedMotion:'reduce'});
  await p.goto(url+'log/?source=test');
  const days=p.locator('.log .day:visible');
  const initial=await days.count();
  const select=p.locator('#log-day');
  const choices=p.locator('#log-day option');
  assert.ok(initial>=5);
  assert.equal(await choices.count(),initial+1);
  await p.click('[data-event="游戏更新"]');
  const filtered=await days.count();
  assert.ok(filtered>1&&filtered<initial);
  assert.equal(await choices.count(),filtered+1);
  assert.equal(new URL(p.url()).searchParams.get('kind'),'游戏更新');
  assert.equal(new URL(p.url()).searchParams.get('source'),'test');
  const target=await days.nth(1).getAttribute('id');
  await select.selectOption(target);
  const shared=p.url();
  assert.equal(new URL(shared).hash,'#'+target);
  const reached=()=>p.waitForFunction(id=>{
    const heading=document.getElementById(id);
    const pos=heading.getBoundingClientRect();
    return pos.top>=document.querySelector('.log .browse').getBoundingClientRect().bottom-1&&pos.top<innerHeight;
  },target);
  await reached();
  assert.equal(await p.evaluate(()=>document.activeElement.closest('.day')?.id),target);
  await p.click('[data-event="全部"]');
  assert.equal(await days.count(),initial);
  assert.equal(new URL(p.url()).hash,'');
  await p.goBack();
  await reached();
  assert.equal(await days.count(),filtered);
  await p.goto(url);
  await p.goto(shared);
  await reached();
  assert.equal(await days.count(),filtered);
  assert.equal(await p.locator('.log article:not([data-kind="游戏更新"]):visible').count(),0);
  assert.equal(await p.locator('.log .browse [aria-pressed=true]').getAttribute('data-event'),'游戏更新');
  await p.locator('#'+target+' article:visible a').first().click();
  await p.waitForURL(url+'games/neon-overpass/');
  await p.goBack();
  await reached();
  assert.equal(await days.count(),filtered);
  await p.goto(url+'log/?kind=不存在#d2000-01-01');
  assert.equal(await days.count(),initial);
  assert.equal(await p.locator('.log .browse [aria-pressed=true]').getAttribute('data-event'),'全部');
});

test('logbook is a readable itinerary without JavaScript',async t=>{
  const p=await open(t,{javaScriptEnabled:false,viewport:{width:320,height:620}});
  await p.goto(url+'log/');
  assert.equal(await p.locator('.log .browse:visible').count(),0);
  const entries=p.locator('.log article');
  assert.ok(await entries.count()>20);
  assert.equal(await p.locator('.log article:visible a[href]').count(),await entries.count());
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
});

test('logbook shares one release without query parameters and falls back to selectable text',async t=>{
  const p=await open(t,{viewport:{width:375,height:720},reducedMotion:'reduce'});
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{async writeText(text){
      if(window.deny)throw Error('no clipboard');
      window.lastLink=text;
    }}});
  });
  await p.goto(url+'log/?source=private');
  await p.click('[data-event="网站更新"]');
  const entries=p.locator('.log article');
  const names=await entries.evaluateAll(list=>list.map(row=>row.id));
  assert.ok(names.every(Boolean));
  assert.equal(names.length,new Set(names).size);
  assert.equal(await p.locator('.log article:not([hidden])').evaluateAll(rows=>rows.every(row=>{
    const copy=row.querySelector('.copy').getBoundingClientRect();
    const title=row.querySelector('h3 a').getBoundingClientRect();
    return copy.height>=44&&title.height>=44&&copy.right<=title.left;
  })),true);
  const entry=entries.filter({hasText:'小猫的旅行箱'});
  const target=await entry.getAttribute('id');
  await entry.locator('.copy').click();
  await p.waitForFunction(()=>!!window.lastLink);
  assert.equal(await p.evaluate(()=>window.lastLink),url+'log/#'+target);
  assert.match(await entry.locator('.copy').innerText(),/已复制/);
  await p.goto(url+'log/#'+target);
  await p.waitForFunction(id=>document.activeElement.id===id,target);
  assert.ok(await entry.evaluate(el=>{
    const box=el.getBoundingClientRect();
    return el.matches(':target')&&box.top>=document.querySelector('.log .browse').getBoundingClientRect().bottom&&box.bottom<=innerHeight;
  }));
  await p.evaluate(()=>window.deny=true);
  await entry.locator('.copy').click();
  const field=p.locator('#log-link[open] input');
  await field.waitFor();
  assert.equal(await field.inputValue(),url+'log/#'+target);
  assert.ok(await field.evaluate(el=>el.selectionStart===0&&el.selectionEnd===el.value.length));
  await p.keyboard.press('Escape');
  assert.ok(await entry.locator('.copy:focus').count());
  await entry.locator('h3 a').click();
  await p.waitForURL(url+'favorites/');
});

test('lake gift: a recipient opens a drawing without storage or an upload, then chooses whether to edit it',async t=>{
  const {wrapSky}=await import('../../src/lake/gift.mjs');
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true});
  const work={name:'纸飞机',ink:1,lines:[[[-145,-51],[158,-79],[-28,87],[-59,5],[-145,-51]],[[-59,5],[158,-79],[-15,27],[-28,87]]]};
  const message='<b>只是一句问候</b>';
  const hash=wrapSky(work,message);
  const requests=[];
  p.on('request',r=>requests.push([r.method(),r.url()]));
  await p.goto(url+'lake/'+hash);
  await p.waitForSelector('#untie:focus');
  assert.equal(await p.isVisible('.guide'),false);
  await p.keyboard.press('d');
  assert.equal(await p.isVisible('#slate'),false);
  await p.keyboard.press('Enter');
  await p.waitForSelector('#unsealed');
  assert.equal(await p.innerText('#sky-words'),message);
  assert.equal(await p.locator('#sky-words *').count(),0);
  assert.equal(await p.isVisible('#again'),false);
  assert.equal(await p.isVisible('#motion'),true);
  assert.equal(await p.isVisible('#starmaker'),false);
  assert.equal(await p.evaluate(()=>localStorage.length),0);
  assert.ok(requests.every(([method,link])=>method==='GET'&&link.startsWith(url)&&!link.includes('sky=')&&!link.includes('/observatory.')));
  await p.tap('#shutter');
  await p.waitForSelector('#studio[open]');
  await p.tap('#leave-studio');
  await p.tap('#take-gift');
  await p.waitForSelector('#slate');
  assert.equal(await p.inputValue('#star-name'),work.name);
  assert.equal(await p.getAttribute('[data-ink="1"]','aria-pressed'),'true');
  assert.equal(await p.innerText('#balance'),'9 / 72');
  await p.tap('#step-back');
  assert.equal(await p.innerText('#balance'),'0 / 72');
  assert.equal(await p.evaluate(()=>localStorage.length),0);
  await p.tap('#step-forward');
  await p.tap('#open-folio');
  await p.tap('#file-work');
  assert.equal(await p.locator('#folio .sheet:enabled').count(),1);
  const record=await p.evaluate(()=>JSON.parse(localStorage.getItem(localStorage.key(0))));
  assert.deepEqual(record.lines,work.lines);
  assert.ok(!JSON.stringify(record).includes(message));
});

test('lake gift: invalid, replaced and skipped gifts leave a navigable lake',async t=>{
  const p=await open(t,{viewport:{width:650,height:370}});
  const {wrapSky}=await import('../../src/lake/gift.mjs');
  const hash=wrapSky({name:'一颗星',lines:[[[0,0]]],ink:2});
  await p.goto(url+'lake/#sky=1.broken');
  await p.waitForSelector('#camera-warning');
  assert.ok(await p.isVisible('.guide'));
  await p.goto(url+'lake/'+hash);
  await p.click('#skip-letter');
  await p.waitForURL(url+'lake/#dome');
  assert.equal(await p.isVisible('#camera-warning'),false);
  await p.goto(url+'lake/'+hash);
  await p.click('#untie');
  await p.click('#again');
  await p.setViewportSize({width:320,height:480});
  assert.ok(await p.isVisible('#see-lake'));
  await p.keyboard.press('Escape');
  await p.waitForSelector('#action:focus');
  assert.equal(await p.innerText('#action span'),'收起星图');
  await p.click('[data-view=beacon]');
  await p.waitForURL(url+'lake/#beacon');
  assert.equal(await p.evaluate(()=>document.getElementById('lake').inert),false);
});

test('lake gift: the first frame and replay do not reveal future strokes',async t=>{
  const {wrapSky}=await import('../../src/lake/gift.mjs');
  const p=await open(t,{viewport:{width:360,height:690},reducedMotion:'no-preference'});
  const work={name:'小山',ink:1,lines:[[[-112,62],[-57,-90],[-8,40]],[[0,72],[52,-94],[131,72]]]};
  await p.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype;
    const {beginPath,lineTo,stroke}=proto;
    window.chartSegments=[];
    proto.beginPath=function(){this.giftEdges=0;return beginPath.call(this)};
    proto.lineTo=function(...xy){this.giftEdges++;return lineTo.apply(this,xy)};
    proto.stroke=function(...args){
      if(this.canvas.id==='lake'&&this.strokeStyle==='#81ffe2')window.chartSegments.push(this.giftEdges);
      return stroke.apply(this,args);
    };
  });
  await p.goto(url+'lake/'+wrapSky(work));
  await p.waitForSelector('#untie');
  const reveal=id=>p.evaluate(id=>{
    window.chartSegments=[];
    document.getElementById(id).click();
    return window.chartSegments.reduce((a,b)=>a+b,0);
  },id);
  assert.equal(await reveal('untie'),0);
  await p.waitForFunction(()=>window.chartSegments.filter(n=>n===2).length>0);
  assert.ok(await p.evaluate(()=>window.chartSegments.includes(1)));
  assert.equal(await reveal('again'),0);
});

test('lake gift: from the desk to another browser, only the selected work and message are included',async t=>{
  const {openSky}=await import('../../src/lake/gift.mjs');
  const p=await open(t,{viewport:{width:320,height:530},hasTouch:true,reducedMotion:'reduce'});
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:async link=>{window.copied=link}
  }}));
  await p.goto(url+'lake/?source=test#draw');
  await p.waitForSelector('#slate');
  assert.equal(await p.isDisabled('#give'),true);
  await p.locator('#slate').focus();
  for(const key of ['Space','ArrowDown','ArrowRight','Space'])await p.keyboard.press(key);
  await p.fill('#star-name','一颗糖');
  await p.tap('[data-ink="2"]');
  assert.ok(await p.locator('#draw-title').evaluate(el=>el.offsetHeight<=27));
  await p.tap('#give');
  assert.equal(await p.innerText('#gift-name'),'一颗糖');
  await p.fill('#gift-message','好梦。🌙');
  const preview=await p.getAttribute('#try-sky','href');
  assert.ok(preview.startsWith('/lake/#sky=1.'));
  assert.equal(await p.getAttribute('#try-sky','rel'),'noopener noreferrer');
  await p.tap('#copy-sky');
  const link=await p.evaluate(()=>window.copied);
  assert.equal(link,new URL(preview,url).href);
  const record=openSky(new URL(link).hash);
  assert.equal(record.work.name,'一颗糖');
  assert.equal(record.work.ink,2);
  assert.equal(record.message,'好梦。🌙');
  assert.ok(record.work.lines[0].length>=2);
  assert.equal(await p.evaluate(()=>localStorage.length),0);
  const recipient=await open(t,{reducedMotion:'reduce'});
  await recipient.goto(link);
  await recipient.click('#untie');
  assert.equal(await recipient.innerText('#sky-words'),record.message);
  await recipient.click('#take-gift');
  await recipient.waitForSelector('#observatory[open] #slate');
  assert.equal(await recipient.inputValue('#star-name'),record.work.name);
  assert.equal(await recipient.innerText('#balance'),await p.locator('#balance').textContent());
  assert.equal(await recipient.getAttribute('[data-ink="2"]','aria-pressed'),'true');
  await p.keyboard.press('Escape');
  assert.ok(await p.isVisible('#slate'));
  assert.equal(await p.inputValue('#star-name'),'一颗糖');
  assert.equal(await p.inputValue('#gift-message'),'');
  assert.equal(await p.getAttribute('#try-sky','href'),null);
  await p.click('#step-back');
  assert.equal(await p.isDisabled('#give'),true);
});

test('lake gift: denial, message edits and slow clipboard results leave the current draft intact',async t=>{
  const p=await open(t,{viewport:{width:412,height:301},reducedMotion:'reduce'});
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:()=>window.delay?new Promise(resolve=>window.finish=resolve):Promise.reject(Error('denied'))
  }}));
  await p.goto(url+'lake/#draw');
  await p.click('#slate');
  await p.click('#give');
  await p.click('#copy-sky');
  await p.waitForSelector('#sky-url:visible');
  const previous=await p.inputValue('#sky-url');
  assert.match(previous,/#sky=1\./);
  assert.ok(await p.locator('#sky-url').evaluate(el=>el.selectionStart===0&&el.selectionEnd===el.value.length));
  assert.ok(await p.locator('#observatory').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
  await p.fill('#gift-message','只把夜空送给你');
  assert.ok(await p.isHidden('#sky-url'));
  assert.notEqual(await p.locator('#try-sky').evaluate(el=>el.href),previous);
  await p.evaluate(()=>window.delay=true);
  await p.click('#copy-sky');
  await p.fill('#gift-message','新的祝福');
  await p.evaluate(()=>window.finish());
  assert.equal(await p.innerText('#wrap-note'),'');
  await p.fill('#gift-message','\u202e');
  assert.ok(await p.isDisabled('#copy-sky'));
  assert.equal(await p.getAttribute('#try-sky','href'),null);
  await p.click('#gift-back');
  assert.equal(await p.innerText('#balance'),'1 / 72');
});

test('lake gift: editor load failure keeps the letter, message, controls and original link',async t=>{
  const {wrapSky}=await import('../../src/lake/gift.mjs');
  const p=await open(t,{reducedMotion:'reduce'});
  const link=url+'lake/'+wrapSky({name:'星芒',ink:2,lines:[[[0,0]]]},'还在这里。');
  await p.route('**/observatory.*.js',r=>r.abort());
  await p.goto(link);
  await p.click('#untie');
  await p.click('#take-gift');
  await p.waitForSelector('#camera-warning');
  assert.equal(p.url(),link);
  assert.equal(await p.isVisible('#unsealed'),true);
  assert.equal(await p.getAttribute('#take-gift','aria-busy'),null);
  assert.equal(await p.innerText('#sky-words'),'还在这里。');
  await p.click('#shutter');
  await p.waitForSelector('#studio[open]');
  await p.keyboard.press('Escape');
  await p.click('#see-lake');
  await p.waitForURL(url+'lake/#dome');
  assert.ok(await p.isVisible('.guide'));
});

test('lake gift: leaving a pending import cannot open the editor later',async t=>{
  const {wrapSky}=await import('../../src/lake/gift.mjs');
  const p=await open(t,{reducedMotion:'reduce'});
  const link=url+'lake/'+wrapSky({name:'星芒',ink:1,lines:[[[0,0]]]});
  let done;
  const hold=new Promise(resolve=>{done=resolve});
  await p.route('**/observatory.*.js',async r=>{await hold;await r.continue()});
  await p.goto(link);
  await p.click('#untie');
  const request=p.waitForRequest('**/observatory.*.js');
  await p.click('#take-gift');
  await request;
  try{
    assert.equal(await p.getAttribute('#take-gift','aria-busy'),'true');
    await p.keyboard.press('Escape');
    await p.waitForURL(url+'lake/#dome');
  }finally{done()}
  await p.waitForFunction(()=>!document.querySelector('#take-gift').hasAttribute('aria-busy'));
  assert.ok(await p.isHidden('#observatory'));
  await p.click('#starmaker');
  await p.waitForSelector('#slate');
  assert.equal(await p.innerText('#balance'),'0 / 72');
});

test('lake gift: the public whale letter can be redrawn and sent again as a standalone gift',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  const {openSky}=await import('../../src/lake/gift.mjs');
  await p.goto(url+'log/');
  await p.click('.day a[href="/lake/#letter"]');
  await p.waitForSelector('#untie');
  await p.click('#untie');
  assert.match(await p.innerText('#sky-words'),/小鲸鱼/);
  await p.click('#take-gift');
  await p.waitForSelector('#slate');
  assert.equal(await p.inputValue('#star-name'),'云鲸座');
  const points=parseInt(await p.innerText('#balance'));
  assert.ok(points>30&&points<60);
  await p.click('#slate');
  assert.equal(parseInt(await p.innerText('#balance')),points+1);
  await p.click('#give');
  assert.equal(await p.inputValue('#gift-message'),'');
  const newLink=await p.locator('#try-sky').evaluate(el=>el.href);
  const gift=openSky(new URL(newLink).hash);
  assert.equal(gift.work.name,'云鲸座');
  assert.equal(gift.work.lines.flat(1).length,points+1);
  assert.equal(gift.message,'');
  assert.equal(await p.evaluate(()=>localStorage.length),0);
});

test('the illustrated passes open the whale letter, light show, screening room, album and aquarium from home',async t=>{
  const p=await open(t,{viewport:{width:320,height:660},reducedMotion:'reduce'});
  await p.goto(url);
  const passes=p.locator('.passes a');
  assert.deepEqual(await passes.locator('strong').allTextContents(),['云鲸座来信','云鲸灯光秀','奇遇放映室','游园相册','星海水族馆']);
  await passes.first().press('Enter');
  await p.waitForURL(url+'lake/#letter');
  await p.waitForSelector('#untie');
  await p.goBack();
  await p.setViewportSize({width:1024,height:740});
  await passes.nth(1).click();
  await p.waitForURL(url+'lights/');
  await p.waitForSelector('#stage:visible');
  await p.goBack();
  await passes.nth(2).click();
  await p.waitForURL(url+'map/#cinema');
  assert.equal(await p.locator('#cinema .strip button').count(),5);
  await p.goto(url);
  await passes.last().click();
  await p.waitForURL(url+'reef/');
  await p.waitForSelector('#reef #feed');
  await p.click('#return');
  await passes.nth(3).click();
  await p.waitForURL(url+'album/');
  assert.equal(await p.locator('#guide .print').count(),6);
});

test('a chosen star drawing lights up the home sky and print, removal in another tab restores both',async t=>{
  const {pinKey,prefix}=await import('../../src/lake/folios.mjs');
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors=[];
  context.setDefaultTimeout(9000);
  context.on('weberror',event=>errors.push(event.error().message));
  t.after(async()=>{await context.close();assert.deepEqual(errors,[])});
  const p=await context.newPage();
  await p.goto(url+'#haven');
  const other=await context.newPage();
  await other.goto(url+'lake/');
  const saved=prefix+'test';
  const snap=()=>p.locator('#globe').evaluate(async c=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    return c.toDataURL();
  });
  const print=async()=>{
    const file=p.waitForEvent('download');
    await p.click('#souvenir');
    const image=sharp(await (await file).path());
    const {width,height}=await image.metadata();
    assert.deepEqual([width,height],[1600,1120]);
    return image.extract({left:86,top:96,width:286,height:275}).raw().toBuffer();
  };
  await p.waitForSelector('#spin');
  const before=await snap(),paper=await print();
  await other.evaluate(key=>localStorage.setItem(key,JSON.stringify({at:12345,ink:1,name:'点灯',
    lines:[[[-45,-80],[0,30],[75,-40],[55,52],[-25,90]]]})),saved);
  assert.equal(await snap(),before);
  await other.evaluate(([key,id])=>localStorage.setItem(key,id),[pinKey,saved]);
  await p.waitForSelector('#haven[data-starred]');
  assert.notEqual(await snap(),before);
  assert.ok(!(await print()).equals(paper));
  await other.evaluate(key=>localStorage.removeItem(key),saved);
  await p.waitForSelector('#haven:not([data-starred])');
  assert.equal(await snap(),before);
  assert.ok((await print()).equals(paper));
  await other.close();
});

test('star room: a preview is temporary, an explicit loan persists and can be returned',async t=>{
  const {pinKey,prefix}=await import('../../src/lake/folios.mjs');
  const {loans}=await import('../../src/haven/constellations.mjs');
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'#star-room');
  const slots=p.locator('#exhibit .rack button');
  await slots.first().waitFor();
  assert.equal(await slots.count(),3);
  const preview=()=>p.locator('#star-window').evaluate(c=>c.toDataURL());
  const first=await preview();
  await slots.first().press('ArrowRight');
  assert.equal(await slots.nth(1).getAttribute('aria-pressed'),'true');
  assert.match(await p.innerText('#star-note'),/眯眼猫座/);
  assert.notEqual(await preview(),first);
  await p.keyboard.press('Escape');
  await p.waitForURL(url+'#haven');
  await p.waitForSelector('#pick-star:focus');
  const pin=()=>p.evaluate(k=>localStorage.getItem(k),pinKey);
  assert.equal(await pin(),null);
  await p.tap('#pick-star');
  await slots.last().tap();
  await p.tap('#place-star');
  await p.waitForSelector('#haven[data-starred]');
  assert.equal(await pin(),loans[2].key);
  assert.equal(await p.evaluate(prefix=>Object.keys(localStorage).some(k=>k.startsWith(prefix)),prefix),false);
  await p.reload();
  await p.waitForSelector('#haven[data-starred]');
  assert.match(await p.getAttribute('#pick-star','aria-label'),/晚风帆船座/);
  await p.tap('#pick-star');
  assert.equal(await slots.last().getAttribute('aria-pressed'),'true');
  assert.equal(await p.innerText('#place-star'),'摘下星座');
  await p.tap('#place-star');
  await p.waitForSelector('#haven:not([data-starred])');
  assert.equal(await pin(),null);
});

test('star room: select a local drawing, switch shelves, handle stale changes and keep the original',async t=>{
  const {pinKey,prefix}=await import('../../src/lake/folios.mjs');
  const {loans}=await import('../../src/haven/constellations.mjs');
  const p=await open(t,{viewport:{width:568,height:320},reducedMotion:'reduce'});
  await p.goto(url+'#haven');
  const own=prefix+'mine',name='<i>小猫</i>';
  await p.evaluate(({own,name})=>localStorage.setItem(own,JSON.stringify({name,at:1,ink:2,lines:[[[12,13]]]})),{own,name});
  await p.click('#pick-star');
  const act=p.locator('#place-star'),selected=p.locator('#exhibit .rack [aria-pressed=true]');
  assert.equal(await selected.innerText(),name);
  assert.equal(await selected.locator('i').count(),0);
  await p.click('#borrowed');
  assert.equal(await selected.innerText(),loans[0].work.name);
  await p.click('#own-stars');
  await act.click();
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),pinKey),own);
  await p.click('#pick-star');
  await p.evaluate(({key,value})=>{
    localStorage.setItem(key,value);
    dispatchEvent(new StorageEvent('storage',{key,newValue:value}));
  },{key:pinKey,value:loans[0].key});
  assert.match(await p.innerText('#star-note'),/重新选择/);
  assert.ok(await act.isDisabled());
  await p.click('#own-stars');
  assert.ok(await act.isEnabled());
  await act.click();
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),pinKey),own);
  await p.click('#pick-star');
  await act.click();
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),pinKey),null);
  assert.ok(await p.evaluate(k=>localStorage.getItem(k),own));
});

test('star room: no storage still allows previews and a trip to the lake',async t=>{
  const p=await open(t,{viewport:{width:320,height:580},reducedMotion:'reduce'});
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('unavailable')}}));
  await p.goto(url+'#star-room');
  const art=p.locator('#exhibit .rack button');
  await art.last().click();
  assert.match(await p.innerText('#star-note'),/存储不可用/);
  assert.equal(await p.locator('#place-star').isDisabled(),true);
  await p.click('#exhibit a');
  await p.waitForURL(url+'lake/#draw');
  await p.waitForSelector('#slate');
});

test('star room: the album hands off exactly the displayed work, without adding it to the URL or pinning early',async t=>{
  const {pinKey,prefix,previewKey}=await import('../../src/lake/folios.mjs');
  const {loans}=await import('../../src/haven/constellations.mjs');
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'lake/#draw');
  await p.tap('#slate');
  await p.fill('#star-name','小小夜航');
  await p.tap('#open-folio');
  assert.equal(await p.isVisible('#try-star'),false);
  await p.tap('#file-work');
  assert.equal(await p.getAttribute('#try-star','href'),'/#star-room');
  const mine=await p.evaluate(prefix=>Object.keys(localStorage).find(k=>k.startsWith(prefix)),prefix);
  await p.evaluate(({pinKey,loan,prefix})=>{
    localStorage.setItem(pinKey,loan.key);
    localStorage.setItem(prefix+'new',JSON.stringify({...loan.work,at:Date.now()+1000}));
    window.dispatchEvent(new StorageEvent('storage',{key:pinKey}));
  },{pinKey,loan:loans[1],prefix});
  await p.tap('#try-star');
  await p.waitForURL(url+'#star-room');
  await p.waitForSelector('#exhibit .rack button');
  const read=()=>p.evaluate(k=>localStorage.getItem(k),pinKey);
  assert.equal(await read(),loans[1].key);
  assert.equal(await p.evaluate(k=>sessionStorage.getItem(k),previewKey),null);
  assert.equal(await p.innerText('#exhibit .rack [aria-pressed=true]'),'小小夜航');
  await p.tap('#place-star');
  await p.waitForSelector('#haven[data-starred]');
  assert.equal(await read(),mine);
  await p.goto(url+'lake/#draw');
  await p.tap('#open-folio');
  assert.equal(await p.innerText('.sheet[data-pinned] b'),'小小夜航');
  await p.tap('.sheet[data-pinned]');
  await p.tap('#open-folio');
  assert.match(await p.innerText('#try-star'),/看星座/);
  await p.tap('#manage');
  await p.tap('.sheet[data-pinned]');
  assert.match(await p.innerText('#file-note'),/同时从小宇宙摘下/);
  await p.tap('#remove-file');
  assert.equal(await read(),null);
  assert.equal(await p.locator('.sheet:enabled').count(),1);
});

test('star room: follow a changelog link or search for an activity by its name',async t=>{
  const p=await open(t,{viewport:{width:375,height:712},reducedMotion:'reduce'});
  await p.goto(url+'log/');
  await p.click('.day a[href="/#star-room"]');
  await p.waitForSelector('#star-window');
  await p.keyboard.press('Escape');
  await p.waitForURL(url+'#haven');
  await p.click('#open');
  for(const word of ['星座馆','挂星座','眯眼猫','换星座','帆船座']){
    await p.fill('[data-index] input',word);
    assert.equal(await p.locator('[data-index] section a').first().getAttribute('href'),'/#star-room',word);
  }
  await p.keyboard.press('Enter');
  await p.waitForSelector('#star-room[open] #place-star');
});

test('homepage controls: room for touch targets with a pending reply, the sky dial and a return trip',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.addInitScript(()=>{
    localStorage.setItem('bubu:recent:/play/star-rail/',Date.now().toString());
    localStorage.setItem('bubu:haven:v1',JSON.stringify({seed:45678,born:20020,name:'小猫岛',pending:{day:20022,kind:'cloud'}}));
  });
  await p.goto(url);
  await p.waitForSelector('#post-alert');
  await p.tap('#look-up');
  await p.waitForSelector('#live-sky');
  // Also exercise platforms where fallback CJK glyphs advance less than an em.
  for(const compact of [false,true]){
    if(compact)await p.addStyleTag({content:'#articles .bookmark span,#open-guidebook,#open-guidebook b{letter-spacing:-.35em}'});
    for(const width of [280,320,360,390,430,568,768,960,1280]){
      await p.setViewportSize({width,height:1900});
      const miss=await p.evaluate(()=>{
        const items=document.querySelectorAll('.forecast button,.latest .section a,.souvenirs-bar>*,#return-trip a,.vista button,.actions a,#articles .bookmark');
        return [...items].filter(el=>{
          const {width:w,height:h,x,y}=el.getBoundingClientRect();
          if(!w||!h)return false;
          return w<44||h<44||!el.contains(document.elementFromPoint(x+w/2,y+h/2));
        }).map(el=>el.id||el.className||el.innerText);
      });
      assert.deepEqual(miss,[],width+'px');
    }
  }
  await p.tap('#live-sky');
  assert.equal(await p.locator('#look-up').evaluate(el=>el===document.activeElement),true);
  await p.tap('#weather');
  assert.equal(await p.getAttribute('#weather','aria-pressed'),'true');
});

test('camp: the radio sky badge stays readable and lower navigation fits a thumb',async t=>{
  const p=await open(t,{viewport:{width:390,height:780},reducedMotion:'reduce'});
  await p.goto(url+'radio/');
  await p.waitForSelector('.sky-badge');
  const contrast=await p.locator('.sky-badge').evaluate(el=>{
    const cs=getComputedStyle(el);
    const light=value=>value.match(/\d+/g).slice(0,3).map(v=>Number(v)/255)
      .map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4))
      .reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
    const a=light(cs.color),b=light(cs.backgroundColor);
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  });
  assert.ok(contrast>=4.5);
  for(const width of [280,320,390,640,641,720,1280]){
    await p.setViewportSize({width,height:780});
    await p.locator('footer').scrollIntoViewIfNeeded();
    const issues=await p.locator('footer a').evaluateAll(items=>items.filter(a=>{
      const r=a.getBoundingClientRect();
      return a.offsetHeight<44||a.offsetWidth<44||r.right>innerWidth||r.left<0||
        !a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }).map(a=>a.href));
    assert.deepEqual(issues,[],width+'px');
  }
});

test('header: thumb-sized links, rotation, settings focus and readable size feedback',async t=>{
  const p=await open(t,{viewport:{width:280,height:650},hasTouch:true});
  await p.goto(url);
  for(const width of [280,320,390,680,700]){
    await p.setViewportSize({width,height:width>=600?320:700});
    await p.tap('#mobile');
    const ok=await p.locator('#top').evaluate(top=>{
      const brand=top.querySelector('.brand');
      return brand.clientHeight===44&&[...top.querySelectorAll('a,button')].filter(el=>el.offsetWidth).every(el=>{
        const r=el.getBoundingClientRect();
        return el.offsetHeight>=44&&el.offsetWidth>=44&&r.right<=innerWidth&&r.bottom<=innerHeight&&
          el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
    });
    assert.ok(ok,'width '+width);
    await p.setViewportSize({width:900,height:600});
    await p.waitForSelector('#mobile[aria-expanded=false]',{state:'attached'});
    assert.equal(await p.locator('#nav.expanded').count(),0);
  }
  await p.setViewportSize({width:320,height:660});
  await p.tap('#display-settings');
  await p.locator('#reading').press('End');
  assert.equal(await p.innerText('#point-size'),'20 px');
  assert.equal(await p.getAttribute('#reading','aria-valuetext'),'20 像素');
  await p.keyboard.press('Tab');
  assert.equal(await p.isVisible('#choices'),false);
  await p.reload();
  await p.tap('#display-settings');
  assert.equal(await p.innerText('#point-size'),'20 px');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#display-settings:focus');
});

test('banner: the random ride leaves the tent clickable and the story focus ring leaves room for the bookmark',async t=>{
  const p=await open(t,{viewport:{width:280,height:800},reducedMotion:'reduce'});
  await p.goto(url);
  for(const saved of [false,true]){
    if(saved)await p.click('#articles .bookmark');
    for(const width of [280,320,360,390,411,768,1280]){
      await p.setViewportSize({width,height:800});
      const fit=await p.evaluate(()=>{
        const el=s=>document.querySelector(s);
        const ticket=el('.home-links .cta').getBoundingClientRect();
        const camp=el('.camp-link').getBoundingClientRect();
        const story=el('#articles h3 a'),area=story.closest('.note').getBoundingClientRect();
        const edge=area.right-parseFloat(getComputedStyle(story,'::after').right);
        const bookmark=el('#articles .bookmark').getBoundingClientRect();
        return ticket.height>=44&&(ticket.right<camp.left||ticket.bottom<camp.top)&&
          edge+4<bookmark.left&&story.offsetHeight>=44;
      });
      assert.ok(fit,'width '+width);
    }
  }
});

test('voyage: three illuminated islands, explicit buttons and touch flight with motion reduced',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'voyage/');
  await p.waitForSelector('#helm');
  assert.equal(await p.getAttribute('#motion','aria-label'),'开启动效');
  await p.mouse.move(118,317);await p.mouse.down();
  await p.mouse.move(120,166,{steps:4});await p.mouse.up();
  assert.equal(await p.locator('nav [data-lit]').count(),0);
  await p.touchscreen.tap(170,220);
  assert.equal(await p.locator('[data-port=mill][data-lit]').count(),1);
  await p.tap('#send');
  assert.equal(new URL(p.url()).hash,'#grove');
  await p.tap('#send');
  assert.equal(await p.locator('nav [data-lit]').count(),2);
  await p.tap('#send');
  assert.equal(new URL(p.url()).hash,'#beacon');
  await p.tap('#send');
  assert.equal(await p.locator('nav [data-lit]').count(),3);
  assert.match(await p.innerText('#story'),/三座岛/);
  assert.equal(await p.evaluate(()=>localStorage.length),0);
  for(const [width,height] of [[280,320],[320,480],[375,375],[390,844],[568,320],[768,1024],[1280,800]]){
    await p.setViewportSize({width,height});
    const issues=await p.evaluate(()=>{
      const bad=[...document.querySelectorAll('main a,main button')].filter(el=>{
        const r=el.getBoundingClientRect();
        if(!r.width||!r.height)return false;
        return r.width<44||r.height<44||r.x<0||r.right>innerWidth||r.bottom>innerHeight||
          !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
      return bad.map(el=>el.id||el.dataset.port||el.nodeName);
    });
    assert.deepEqual(issues,[],width+'px');
  }
  await p.tap('header a');
  await p.waitForURL(url);
});

test('voyage: deep link, keyboard, real-time light, pause during a flight and rotation',async t=>{
  const p=await open(t,{viewport:{width:920,height:600},reducedMotion:'no-preference'});
  await p.goto(url+'voyage/#beacon');
  await p.waitForSelector('[data-port=beacon][aria-pressed=true]');
  await p.focus('#flight');
  await p.keyboard.press('Space');
  await p.waitForSelector('#send[aria-disabled=true]');
  await p.keyboard.press('p');
  await p.waitForSelector('[data-port=beacon][data-lit]');
  assert.equal(await p.getAttribute('#send','aria-disabled'),'false');
  await p.keyboard.press('ArrowRight');
  assert.equal(new URL(p.url()).hash,'#mill');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('nav [data-lit]').count(),2);
  await p.setViewportSize({width:375,height:812});
  await p.waitForFunction(()=>document.querySelector('#flight').height>document.querySelector('#flight').width);
  await p.focus('[data-port=mill]');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.port),'grove');
  await p.keyboard.press('p');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForSelector('#motion[data-paused]');
  await p.click('#send');
  assert.equal(await p.locator('nav [data-lit]').count(),3);
});

test('voyage: no canvas or no script still offers a picture and a way home',async t=>{
  for(const javaScriptEnabled of [true,false]){
    const p=await open(t,{javaScriptEnabled,viewport:{width:360,height:780}});
    if(javaScriptEnabled)await p.addInitScript(()=>HTMLCanvasElement.prototype.getContext=()=>null);
    await p.goto(url+'voyage/');
    await p.waitForSelector(javaScriptEnabled?'#still':'noscript');
    assert.match(await p.locator('main').evaluate(el=>getComputedStyle(el).backgroundImage),/voyage-tall\.jpg/);
    assert.equal(await p.isVisible('#helm'),false);
    assert.equal(await p.getAttribute('header a','href'),'/');
  }
});

test('voyage: board from the lantern or the whale without covering the other destinations',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  const requests=[];
  p.on('request',req=>{if(/\/(?:voyage\/|[^/]*voyage[^/]*\.(?:js|jpg))/.test(req.url()))requests.push(req.url())});
  await p.goto(url);
  await p.waitForSelector('#murmur');
  for(const width of [280,320,390,501,768,942,1280]){
    await p.setViewportSize({width,height:900});
    const ok=await p.evaluate(()=>{
      const b=document.querySelector('.home-front').getBoundingClientRect();
      const a=document.querySelector('a.boarding');
      const r=a.getBoundingClientRect();
      if(!a.contains(document.elementFromPoint(b.x+.16*b.width,r.y-.047*b.width)))return false;
      return [...document.querySelectorAll('.boarding,.camp-link,.snapshots,.home-front a[href="/clock/"],.cta,#paper-tab,#murmur')].every(el=>{
        const box=el.getBoundingClientRect();
        return box.width>=44&&box.height>=44&&el.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
      });
    });
    assert.ok(ok,width+'px');
  }
  assert.deepEqual(requests,[]);
  await p.tap('.boarding');
  await p.waitForURL(url+'voyage/');
  await p.waitForSelector('#helm');
});

test('voyage: search names a destination and the log opens the full trip',async t=>{
  const p=await open(t,{viewport:{width:320,height:520},reducedMotion:'reduce'});
  await p.goto(url+'log/');
  assert.ok(await p.isVisible('.day a[href="/crystal/"]'));
  await p.click('.day a[href="/voyage/"]');
  await p.waitForSelector('[data-port=mill][aria-pressed=true]');
  await p.click('header a');
  await p.click('#open');
  for(const [q,dest] of [['手机壁纸','/crystal/'],['水晶球 萤火树','/crystal/#grove'],['壁纸 灯塔','/crystal/#beacon'],
    ['骑云鲸','/voyage/'],['VOYAGE','/voyage/'],['星湖 望远镜','/lake/#dome'],
    ['篝火营地','/lake/#camp'],['星湖 灯塔','/lake/#beacon'],['风车港','/voyage/#mill'],
    ['云鲸 灯塔','/voyage/#beacon'],['萤火虫','/voyage/#grove']]){
    await p.fill('[data-index] input',q);
    assert.equal(await p.locator('[data-index] section a').first().getAttribute('href'),dest,q);
  }
  await p.keyboard.press('Enter');
  await p.waitForSelector('[data-port=grove][aria-pressed=true]');
});

test('search: quick links and typing work before the layout script finishes loading',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  let release;
  const unblock=new Promise(r=>{release=r});
  await p.route(/\/_astro\/Layout[^/]+\.js/,async route=>{await unblock;await route.continue()});
  await p.goto(url+'log/',{waitUntil:'commit'});
  try{
    await p.locator('#site-search').waitFor({state:'attached'});
    await p.tap('#open');
    await p.waitForSelector('#site-search[open] .jump a[href="/voyage/"]');
    await p.fill('#site-search input','萤火树');
  }finally{release()}
  await p.waitForSelector('#site-search section a[href="/voyage/#grove"]');
  await p.keyboard.press('Enter');
  await p.waitForSelector('[data-port=grove][aria-pressed=true]');
});

test('voyage: photograph the reunion, switch formats and leave with no text or extra file',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'voyage/');
  for(let i=0;i<5;i++)await p.tap('#send');
  assert.match(await p.innerText('#story'),/小鲸们/);
  await p.keyboard.press('s');
  await p.waitForSelector('#download:enabled');
  assert.match(await p.innerText('#detail'),/三枚/);
  await p.fill('#inscription','星星落在第 3 站');
  await p.locator('#inscription').press('p');
  await p.locator('#inscription').press('s');
  const note=await p.inputValue('#inscription');
  assert.equal(note,'星星落在第 3 站ps');
  await p.tap('#photo');
  assert.equal(await p.isVisible('#inscription'),false);
  const size=()=>p.locator('#sample').evaluate(el=>[el.width,el.height]);
  assert.deepEqual(await size(),[946,2048]);
  await p.tap('#paper');
  assert.equal(await p.inputValue('#inscription'),note);
  assert.deepEqual(await size(),[1800,1120]);
  const [download]=await Promise.all([p.waitForEvent('download'),p.tap('#download')]);
  assert.match(download.suggestedFilename(),/^云鲸夜航-月亮灯塔-纪念票-.*\.png$/);
  const meta=await sharp(await download.path()).metadata();
  assert.deepEqual([meta.format,meta.width,meta.height],['png',1800,1120]);
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>document.activeElement.id==='shutter');
  assert.equal(await p.inputValue('#inscription'),'');
  assert.deepEqual(await size(),[1,1]);
  assert.equal(await p.getAttribute('#motion','aria-label'),'开启动效');
  assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
});

test('voyage: a missing camera module still leaves a downloadable snapshot',async t=>{
  const p=await open(t,{viewport:{width:640,height:360},reducedMotion:'reduce'});
  await p.route(/\/_astro\/camera[^/]+\.js/,route=>route.abort());
  await p.goto(url+'voyage/');
  await p.click('#shutter');
  await p.waitForSelector('#darkroom.simple #download:enabled');
  assert.equal(await p.isVisible('#inscription'),false);
  const [download]=await Promise.all([p.waitForEvent('download'),p.click('#download')]);
  const meta=await sharp(await download.path()).metadata();
  assert.deepEqual([meta.width,meta.height],[640,360]);
  await p.click('#leave');
  await p.click('[data-port=grove]');
  assert.equal(new URL(p.url()).hash,'#grove');
});

test('voyage: late encoding cannot download an abandoned ticket or edit its successor',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.addInitScript(()=>{
    HTMLCanvasElement.prototype.toBlob=receive=>{window.late=()=>receive(new Blob(['expired']))};
    HTMLAnchorElement.prototype.click=()=>{window.saved=true};
  });
  await p.goto(url+'voyage/');
  await p.click('#shutter');
  await p.fill('#inscription','旧照片');
  await p.click('#download');
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>document.activeElement.id==='shutter');
  await p.click('[data-port=grove]');
  await p.click('#shutter');
  await p.waitForSelector('#download:enabled');
  assert.equal(await p.evaluate(()=>{window.late();return !!window.saved}),false);
  assert.match(await p.getAttribute('#sample','aria-label'),/萤火树/);
  assert.equal(await p.inputValue('#inscription'),'');
  assert.match(await p.innerText('#developed'),/这台设备/);
});

test('journal keeps articles and games in place before scripts run',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true});
  await p.route('**/journal/',async route=>{
    const response=await route.fetch();
    await route.fulfill({response,headers:{...response.headers(),'content-security-policy':"script-src 'none'"}});
  });
  await p.goto(url+'journal/');
  for(const kind of ['article','game'])assert.ok(await p.isVisible('#stream .row[data-kind='+kind+']'));
  for(const width of [320,390,768,1280]){
    await p.setViewportSize({width,height:844});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
      [...document.querySelectorAll('#articles button,#articles .content-action,#articles .shortcuts a')]
        .every(el=>!el.offsetHeight||(el.offsetWidth>=44&&el.offsetHeight>=44))),String(width));
  }
});

test('crystal: tap for snow, swipe to the next island and navigate across the seam in quiet mode',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'crystal/#beacon');
  await p.waitForSelector('#glass');
  const scene=()=>p.locator('[data-scene]:visible').getAttribute('data-scene');
  assert.equal(await scene(),'beacon');
  assert.equal(await p.getAttribute('#pause','aria-label'),'开启动效');
  const picture=()=>p.locator('#bay').evaluate(c=>c.toDataURL('image/jpeg',.8));
  const before=await picture();
  await p.tap('#glass');
  assert.match(await p.innerText('#feedback'),/第 1 次/);
  const after=await picture();
  assert.notEqual(before===after,true);
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  assert.ok(after===await picture());
  const {x,y,width,height}=await p.locator('#glass').boundingBox();
  await p.mouse.move(x+width*.71,y+height*.5);
  await p.mouse.down();
  await p.mouse.move(x+width*.23,y+height*.6,{steps:5});
  await p.mouse.up();
  assert.equal(await scene(),'mill');
  assert.ok(p.url().endsWith('#mill'));
  await p.keyboard.press('ArrowLeft');
  assert.equal(await scene(),'beacon');
  await p.tap('#next');
  await p.tap('#previous');
  assert.equal(await scene(),'beacon');
  await p.reload();
  await p.waitForSelector('#glass');
  assert.equal(await scene(),'beacon');
});

test('crystal: no scripting or missing canvas keeps the winter illustration and exit',async t=>{
  for(const javaScriptEnabled of [true,false]){
    const p=await open(t,{javaScriptEnabled,viewport:{width:320,height:568}});
    if(javaScriptEnabled)await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null});
    await p.goto(url+'crystal/');
    assert.ok(await p.isHidden('#bay'));
    assert.ok(await p.isHidden('#dial'));
    assert.match(await p.locator('.shelf').evaluate(el=>getComputedStyle(el).backgroundImage),/crystal\.jpg/);
    assert.equal(await p.getAttribute('header a','href'),'/');
  }
});

test('crystal: a background load draws on reveal and pause survives a landscape resize',async t=>{
  const p=await open(t,{viewport:{width:375,height:812},reducedMotion:'no-preference'});
  await p.addInitScript(()=>Object.defineProperty(document,'hidden',{get:()=>!window.revealed}));
  await p.goto(url+'crystal/#grove');
  await p.evaluate(()=>{window.revealed=true;document.dispatchEvent(new Event('visibilitychange'))});
  await p.waitForFunction(()=>document.querySelector('#bay').height>=812);
  await p.waitForSelector('[data-scene=grove]:visible');
  await p.keyboard.press('p');
  await p.waitForSelector('#pause[data-off]');
  await p.setViewportSize({width:812,height:375});
  await p.waitForFunction(()=>document.querySelector('#bay').width>=812);
  assert.ok(await p.isVisible('[data-scene=grove]'));
  assert.ok(await p.isVisible('#pause[data-off]'));
});

test('crystal: wallpaper sizes, a withdrawn drawing and encoder callbacks from an earlier choice',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce',acceptDownloads:true});
  await p.addInitScript(()=>{
    const key='bubu:sky-drawing:v1:test';
    localStorage.setItem(key,JSON.stringify({at:21,name:'折线星',ink:1,lines:[[[16,-2],[30,18],[48,-12]]]}));
    localStorage.setItem('bubu:haven-drawing:v1',key);
    const blob=HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob=function(callback,type){
      if(this.id==='proof'&&this.width===1170){
        window.releaseOld=()=>callback(new Blob(['stale']));
        return;
      }
      return blob.call(this,callback,type);
    };
  });
  await p.goto(url+'crystal/#grove');
  await p.waitForSelector('#print');
  await p.keyboard.press('s');
  await p.waitForFunction(()=>!!window.releaseOld);
  const link=p.locator('#wallpaper[href]');
  await p.click('[data-size="2"]');
  await link.waitFor();
  const square=await link.getAttribute('href');
  await p.selectOption('#ornament',{label:'折线星'});
  await link.waitFor();
  const star=await link.getAttribute('href');
  assert.notEqual(star,square);
  await p.evaluate(()=>{
    const key='bubu:sky-drawing:v1:test';
    localStorage.removeItem(key);
    dispatchEvent(new StorageEvent('storage',{key}));
  });
  await link.waitFor();
  assert.equal(await p.inputValue('#ornament'),'');
  const clear=await link.getAttribute('href');
  assert.notEqual(clear,star);
  await p.evaluate(()=>window.releaseOld());
  assert.equal(await link.getAttribute('href'),clear);
  const [file]=await Promise.all([p.waitForEvent('download'),link.click()]);
  const {format,width,height}=await sharp(await file.path()).metadata();
  assert.deepEqual([format,width,height],['png',1600,1600]);
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>document.querySelector('#proof').width===1);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'print');
  assert.ok(await p.isVisible('[data-scene=grove]'));
});

test('voyage: reunite, turn the last island into a crystal and return without losing the lights',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true});
  await p.goto(url+'voyage/#grove');
  for(let i=0;i<5;i++){
    assert.ok(await p.isHidden('#crystal-gift'));
    await p.tap('#send');
  }
  assert.equal(await p.getAttribute('#crystal-gift','href'),'/crystal/#mill');
  await p.tap('[data-port=grove]');
  await p.tap('#crystal-gift');
  await p.waitForURL(url+'crystal/#grove');
  await p.waitForSelector('[data-scene=grove]:visible');
  await p.goBack();
  await p.waitForSelector('#crystal-gift');
  assert.equal(await p.locator('nav [data-lit]').count(),3);
  assert.equal(await p.evaluate(()=>localStorage.length),0);
  await p.goto(url+'voyage/');
  await p.waitForSelector('#helm');
  assert.ok(await p.isHidden('#crystal-gift'));
  assert.equal(await p.locator('nav [data-lit]').count(),0);
});

test('home planet: a near-screen still is ready before scrolling and waits for the viewport to move',async t=>{
  const p=await open(t,{viewport:{width:1366,height:860},reducedMotion:'no-preference'});
  await p.goto(url);
  await p.waitForSelector('#globe');
  const gap=await p.locator('#globe').evaluate(el=>el.getBoundingClientRect().top-innerHeight);
  if(gap<50||gap>320)await p.setViewportSize({width:1366,height:Math.round(860+gap-160)});
  await p.waitForFunction(()=>{
    const c=document.querySelector('#globe');
    return c.getBoundingClientRect().top>innerHeight&&c.getContext('2d').getImageData(40,40,1,1).data[3]>0;
  });
  const quiet=await p.locator('#globe').evaluate(async c=>{
    const tick=()=>new Promise(r=>requestAnimationFrame(r));
    for(let i=0;i<4;i++)await tick();
    const before=c.toDataURL('image/jpeg',.8);
    for(let i=0;i<9;i++)await tick();
    return before===c.toDataURL('image/jpeg',.8);
  });
  assert.ok(quiet);
});

test('night wheel: six direct links, a full first tour and arrow navigation with motion disabled',async t=>{
  const paths=['/voyage/','/lake/','/lake/#draw','/lake/#letter','/#star-room','/crystal/'];
  const p=await open(t,{hasTouch:true,reducedMotion:'reduce',viewport:{width:320,height:760}});
  await p.goto(url+'games/?recent');
  await p.tap('.night-link');
  await p.waitForURL(url+'games/#wheel');
  await p.waitForSelector('#wheel button');
  assert.deepEqual(await p.locator('.rim a').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),paths);
  const tour=new Set();
  for(let i=0;i<paths.length;i++){
    if(i)await p.tap('#wheel button');
    const car=p.locator('.rim [data-picked]');
    tour.add(await car.getAttribute('href'));
    assert.equal(await p.innerText('#recommend strong'),await car.innerText());
    assert.equal(await p.locator('#recommend a').evaluate(a=>a.href),await car.evaluate(a=>a.href));
  }
  assert.deepEqual(tour,new Set(paths));
  assert.equal(await p.locator('.rim').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  await p.click('[data-games=recent]');
  assert.ok(await p.isHidden('#wheel'));
  await p.click('[data-games=all]');
  await p.focus('.rim a');
  await p.keyboard.press('ArrowLeft');
  assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('href')),'/crystal/');
  await p.keyboard.press('Enter');
  await p.waitForURL(url+'crystal/');
  const plain=await open(t,{javaScriptEnabled:false});
  await plain.goto(url+'map/#wheel');
  assert.equal(await plain.locator('#wheel .rim a:visible').count(),6);
  assert.ok(await plain.isHidden('#wheel button'));
});

test('night wheel: aligned cabins and interruption when switching off animations',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'no-preference'});
  await p.goto(url+'map/#wheel');
  await p.waitForSelector('#wheel button');
  await p.focus('#wheel button');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.getAttribute('.rim [data-picked]','href'),'/lake/');
  const counts=await p.evaluate(()=>{
    const wheel=document.querySelector('#wheel');
    const rim=wheel.querySelector('.rim');
    wheel.querySelector('button').click();
    const flights=rim.getAnimations({subtree:true});
    for(const a of flights){a.pause();a.currentTime=237}
    const level=[...rim.querySelectorAll('a')].every(a=>Math.abs(a.getBoundingClientRect().width-a.offsetWidth)<=1);
    document.documentElement.dataset.motion='off';
    return [flights.length,level];
  });
  assert.deepEqual(counts,[7,true]);
  assert.equal(await p.locator('.rim').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  await p.press('#wheel button','ArrowLeft');
  assert.equal(await p.locator('.rim').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  for(const width of [280,320,390,720,1120]){
    await p.setViewportSize({width,height:844});
    const hits=await p.evaluate(()=>{
      const wheel=document.querySelector('#wheel');
      wheel.scrollIntoView({behavior:'instant',block:'center'});
      return [...wheel.querySelectorAll('a,button')].every(a=>{
        const r=a.getBoundingClientRect();
        return r.width>=44&&r.height>=44&&a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
    });
    assert.ok(hits,'night wheel targets at '+width);
  }
});


test('night wheel: return to the same stop after a document reload without changing other tours',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url+'map/#wheel');
  await p.waitForSelector('#wheel button');
  await p.press('#wheel button','ArrowLeft');
  await p.click('#recommend a');
  await p.waitForSelector('#glass');
  await p.goBack();
  await p.reload();
  await p.waitForSelector('#wheel button');
  assert.equal(await p.getAttribute('.rim [data-picked]','href'),'/crystal/');
  assert.deepEqual(await p.evaluate(()=>history.state.nightWheel.choices),[1,2,3,4]);
  assert.equal(await p.innerText('#tally'),'0');
  await p.goto(url+'games/#wheel');
  await p.waitForSelector('#wheel button');
  assert.equal(await p.getAttribute('.rim [data-picked]','href'),'/voyage/');
});

test('sky toys: toolbar targets and galaxy tilt survive compact immersive mode',async t=>{
  const p=await open(t,{viewport:{width:320,height:568},reducedMotion:'reduce',hasTouch:true});
  for(const id of ['galaxy','particles','black-hole']){
    await p.setViewportSize({width:320,height:568});
    await p.goto(url+'play/'+id+'/');
    await p.waitForSelector('#toggle[data-paused]');
    assert.ok(await p.locator('.toy').evaluate(root=>
      [...root.querySelectorAll('a,button,input')].every(el=>!el.offsetHeight||Math.min(el.offsetWidth,el.offsetHeight)>=44)));
    await p.tap('#wide');
    for(const [width,height] of [[320,280],[390,320],[568,320],[844,390],[390,844]]){
      await p.setViewportSize({width,height});
      const ok=await p.locator('.player.expanded').evaluate(player=>{
        const controls=[...player.querySelectorAll('button,input')].filter(el=>el.offsetHeight);
        return player.querySelector('canvas').offsetHeight>=140&&controls.every(el=>{
          const d=el.getBoundingClientRect();
          return Math.min(d.width,d.height)>=43.99&&[.2,.5,.8].every(f=>el.contains(document.elementFromPoint(d.x+d.width*f,d.y+d.height/2)));
        });
      });
      assert.ok(ok,id+' '+width);
      if(id==='galaxy')assert.ok(await p.isVisible('#tilt'));
    }
    await p.tap('#wide');
  }
});

test('light show: pick an act, scrub, hide the interface, turn and photograph a paused frame',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'lights/');
  await p.waitForSelector('#stage:visible');
  assert.ok(await p.isVisible('#toggle[data-paused]'));
  assert.ok(!await p.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('lights.webp'))));
  await p.tap('[data-cue="2"]');
  assert.equal(await p.inputValue('#desk input'),'20');
  await p.focus('#desk input');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.inputValue('#desk input'),'20.1');
  const scene=()=>p.locator('#stage').evaluate(c=>c.toDataURL('image/png'));
  const original=await scene();
  await p.mouse.move(80,250);
  await p.mouse.down();
  await p.mouse.move(230,210,{steps:5});
  await p.mouse.up();
  assert.ok(await scene()!==original);
  await p.tap('#stage');
  assert.ok(!await p.isVisible('#desk'));
  await p.keyboard.press('Escape');
  assert.ok(await p.isVisible('#desk'));
  const [photo]=await Promise.all([p.waitForEvent('download'),p.tap('#camera')]);
  assert.equal(photo.suggestedFilename(),'云鲸灯光秀-太空猫招手.png');
  const {width,height}=await sharp(await photo.path()).metadata();
  assert.deepEqual([width,height],[887,1920]);
  await p.tap('#front');
  assert.ok(await scene()===original);
  await p.tap('#toggle');
  await p.waitForFunction(()=>Number(document.querySelector('#desk input').value)>20.3);
  await p.keyboard.press('p');
  assert.ok(await p.isVisible('#toggle[data-paused]'));
  await p.keyboard.press('4');
  assert.equal(await p.inputValue('#desk input'),'30');
});

test('light show: an unavailable renderer leaves the poster and an exit, failed export can be retried',async t=>{
  for(const script of [false,true]){
    const p=await open(t,{javaScriptEnabled:script});
    if(script)await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null});
    await p.goto(url+'lights/');
    assert.ok(await p.isVisible('#fallback'));
    assert.ok(await p.isHidden('#desk'));
    assert.match(await p.locator('main').evaluate(el=>getComputedStyle(el).backgroundImage),/lights\.webp/);
    assert.equal(await p.getAttribute('header a','href'),'/games/#wheel');
  }
  const p=await open(t);
  await p.addInitScript(()=>{
    localStorage.setItem('bubu-motion','off');
    const encode=HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob=function(callback){
      HTMLCanvasElement.prototype.toBlob=encode;
      callback(null);
    };
  });
  await p.goto(url+'lights/');
  await p.waitForSelector('#toggle[data-paused]');
  await p.click('#camera');
  assert.match(await p.innerText('#notice'),/重试/);
  await Promise.all([p.waitForEvent('download'),p.click('#camera')]);
});

test('light show: all four cues fit above a short screen edge and the system setting stops a running show',async t=>{
  const p=await open(t,{viewport:{width:844,height:390},reducedMotion:'no-preference'});
  await p.goto(url+'lights/');
  await p.waitForFunction(()=>Number(document.querySelector('#desk input').value)>.1);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForSelector('#toggle[data-paused]');
  for(const [width,height] of [[280,320],[315,390],[395,424],[568,320],[390,844],[768,1024],[1440,900]]){
    await p.setViewportSize({width,height});
    const ok=await p.evaluate(()=>[...document.querySelectorAll('button,a,input')].every(el=>{
      if(el.hidden||!el.offsetWidth)return true;
      const d=el.getBoundingClientRect();
      return Math.min(d.width,d.height)>=43.99&&d.left>=0&&d.right<=innerWidth&&
        el.contains(document.elementFromPoint(d.x+d.width/2,d.y+d.height/2));
    }));
    assert.ok(ok,String(width));
  }
});


test('light show: both midway entrances go back to their own wheel and the log also reaches the show',async t=>{
  const p=await open(t,{viewport:{width:320,height:680},hasTouch:true,reducedMotion:'reduce'});
  for(const path of ['games/','map/']){
    await p.goto(url+path+'#wheel');
    await p.tap('#wheel .lights');
    await p.waitForSelector('#stage:visible');
    assert.equal(await p.getAttribute('header a','href'),'/'+path+'#wheel');
    await p.tap('header a');
    await p.waitForURL(url+path+'#wheel');
    await p.waitForSelector('#wheel button');
  }
  await p.goto(url+'log/');
  await p.tap('.day a[href="/lights/"]');
  await p.waitForSelector('#stage:visible');
});

test('light show: drawings stay local and changing the album in a second tab preserves keyboard focus',async t=>{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  context.on('weberror',event=>errors.push(event.error().message));
  context.setDefaultTimeout(9000);
  t.after(async()=>{await context.close();assert.deepEqual(errors,[])});
  const p=await context.newPage();
  const prefix='bubu:sky-drawing:v1:';
  const saved=JSON.stringify({at:1,name:'夏季三角',ink:1,lines:[[[-34,60],[27,60],[1,-48],[-34,60]]]});
  await p.goto(url+'lights/');
  const other=await context.newPage();
  await other.goto(url+'lights/');
  await other.evaluate(([key,raw])=>localStorage.setItem(key,raw),[prefix+'first',saved]);
  await p.tap('#cast');
  await p.focus('#works button');
  await other.evaluate(([key,raw])=>localStorage.setItem(key,raw),[prefix+'later',saved.replace('夏季三角','晚星').replace('"at":1','"at":2')]);
  await p.waitForFunction(()=>document.querySelectorAll('#works button').length===2);
  assert.equal(await p.evaluate(()=>document.activeElement.title),'夏季三角');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#casting',{state:'hidden'});
  assert.equal(await p.inputValue('#desk input'),'30');
  assert.equal(await p.getAttribute('[data-cue="3"]','aria-label'),'星座加演');
  assert.equal(await p.evaluate(([key])=>localStorage.getItem(key),[prefix+'first']),saved);
  assert.equal(p.url(),url+'lights/');
  assert.ok(!await p.evaluate(()=>document.body.textContent.includes('夏季三角')));
  const [photo]=await Promise.all([p.waitForEvent('download'),p.tap('#camera')]);
  assert.equal(photo.suggestedFilename(),'云鲸灯光秀-星座加演.png');
  const meta=await sharp(await photo.path()).metadata();
  assert.deepEqual([meta.width,meta.height,meta.exif,meta.xmp],[887,1920,undefined,undefined]);
  await other.evaluate(key=>localStorage.removeItem(key),prefix+'first');
  await p.waitForSelector('[data-cue="3"][aria-label="心形航线"]');
  await p.tap('#cast');
  assert.deepEqual(await p.locator('#works button').allTextContents(),['晚星']);
  await p.focus('#works button');
  await other.evaluate(key=>localStorage.removeItem(key),prefix+'later');
  await p.waitForSelector('#works button',{state:'detached'});
  assert.equal(await p.evaluate(()=>document.activeElement.id),'original');
  await other.close();
});

test('light show: presets work with storage blocked and the picker pauses a running show',async t=>{
  const p=await open(t,{viewport:{width:568,height:320},reducedMotion:'no-preference'});
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('private')}}));
  await p.goto(url+'lights/');
  await p.waitForFunction(()=>Number(document.querySelector('#desk input').value)>.1);
  await p.click('#cast');
  const position=await p.inputValue('#desk input');
  assert.match(await p.innerText('#availability'),/读不到/);
  assert.equal(await p.locator('#loan button').count(),3);
  await p.keyboard.press('4');
  await p.keyboard.press('p');
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
  assert.equal(await p.inputValue('#desk input'),position);
  await p.keyboard.press('Escape');
  await p.waitForFunction(old=>Number(document.querySelector('#desk input').value)>Number(old),position);
  await p.click('#toggle');
  await p.click('#cast');
  await p.locator('#loan button').last().click();
  assert.equal(await p.inputValue('#desk input'),'30');
  assert.equal(await p.getAttribute('[data-cue="3"]','aria-label'),'星座加演');
  await p.click('#cast');
  assert.equal(await p.locator('#loan button').last().getAttribute('aria-pressed'),'true');
  await p.click('#original');
  assert.equal(await p.getAttribute('[data-cue="3"]','aria-label'),'心形航线');
  assert.ok(await p.isVisible('#toggle[data-paused]'));
});

test('light show: take one drawing straight from the album, never another work, then reload the regular show',async t=>{
  const {pinKey,prefix,previewKey,encoreKey}=await import('../../src/lake/folios.mjs');
  const p=await open(t,{viewport:{width:320,height:568},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'lake/#draw');
  await p.tap('#slate');
  assert.ok(await p.isVisible('#open-folio span'));
  assert.ok(await p.isVisible('#give span'));
  await p.fill('#star-name','我的王冠');
  await p.tap('#open-folio');
  assert.ok(await p.isHidden('#send-to-show'));
  await p.tap('#file-work');
  assert.equal(await p.getAttribute('#send-to-show','href'),'/lights/#cast');
  await p.evaluate(prefix=>{
    localStorage.setItem(prefix+'new',JSON.stringify({at:Date.now()+1000,name:'雪花',ink:1,lines:[[[0,0],[30,-40]]]}));
    window.dispatchEvent(new StorageEvent('storage',{key:prefix+'new'}));
  },prefix);
  assert.equal(await p.locator('.sheet b').first().innerText(),'雪花');
  await p.tap('#manage');
  assert.ok(await p.isHidden('#send-to-show'));
  await p.tap('#manage');
  await p.tap('#send-to-show');
  await p.waitForSelector('[data-cue="3"][aria-pressed=true]');
  assert.equal(p.url(),url+'lights/');
  assert.equal(await p.inputValue('#desk input'),'30');
  assert.equal(await p.getAttribute('[data-cue="3"]','aria-label'),'星座加演');
  assert.deepEqual(await p.evaluate(([a,b,c])=>[localStorage.getItem(a),sessionStorage.getItem(b),sessionStorage.getItem(c)],
    [pinKey,previewKey,encoreKey]),[null,null,null]);
  await p.tap('#cast');
  assert.equal(await p.innerText('#works [aria-pressed=true]'),'我的王冠');
  await p.reload();
  await p.waitForSelector('#stage:visible');
  assert.equal(await p.inputValue('#desk input'),'0');
  assert.equal(await p.getAttribute('[data-cue="3"]','aria-label'),'心形航线');
});

test('light show: a missing drawing or unavailable session opens a picker instead of guessing',async t=>{
  const {prefix,encoreKey}=await import('../../src/lake/folios.mjs');
  for(const blocked of [true,false]){
    const p=await open(t,{viewport:{width:280,height:320},hasTouch:true,reducedMotion:'reduce'});
    await p.addInitScript(({blocked,prefix,encoreKey})=>{
      localStorage.setItem(prefix+'other',JSON.stringify({at:8,name:'纸船',ink:0,lines:[[[0,0]]]}));
      if(blocked)Object.defineProperty(window,'sessionStorage',{get(){throw Error('unavailable')}});
      else sessionStorage.setItem(encoreKey,prefix+'gone');
    },{blocked,prefix,encoreKey});
    await p.goto(url+'lights/#cast');
    await p.waitForSelector('#casting[open]');
    assert.equal(p.url(),url+'lights/');
    assert.equal(await p.locator('#works [aria-pressed=true]').count(),0);
    assert.equal(await p.innerText('#works button'),'纸船');
    await p.tap('#works button');
    assert.equal(await p.inputValue('#desk input'),'30');
  }
});

test('light show: a gift carries only lines and ink through the curtain, with no storage or upload',async t=>{
  const {wrapSky,openSky}=await import('../../src/lake/gift.mjs');
  const work={name:'我的画',ink:2,lines:[[[-55,-76],[20,68],[40,-76]],[[0,12]]]};
  for(const motion of ['reduce','no-preference']){
    const p=await open(t,{viewport:{width:320,height:568},hasTouch:true,reducedMotion:motion});
    await p.addInitScript(()=>{window.arrival=location.hash});
    const requests=[];
    p.on('request',r=>requests.push([r.url(),r.method()]));
    await p.goto(url+'lake/'+wrapSky(work,'只给收信人的留言'));
    await p.tap('#untie');
    await p.tap('#show-gift');
    await p.waitForSelector('[data-cue="3"][aria-label="星座加演"]');
    assert.equal(p.url(),url+'lights/');
    assert.deepEqual(openSky(await p.evaluate(()=>window.arrival)),{work:{...work,name:''},message:''});
    assert.equal(await p.evaluate(()=>sessionStorage.length+localStorage.length),0);
    assert.ok(requests.every(([path,method])=>method==='GET'&&path.startsWith(url)&&!path.includes('sky=')));
    await p.tap('#cast');
    assert.equal(await p.getAttribute('#invited','aria-pressed'),'true');
    await p.tap('#original');
    await p.tap('#cast');
    assert.equal(await p.getAttribute('#invited','aria-pressed'),'false');
    await p.tap('#invited');
    assert.equal(await p.getAttribute('[data-cue="3"]','aria-label'),'星座加演');
    await p.reload();
    await p.tap('#cast');
    assert.ok(await p.isHidden('#invited'));
    assert.equal(await p.getAttribute('[data-cue="3"]','aria-label'),'心形航线');
  }
});

test('light show: an invalid fragment leaves the regular performance intact',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url+'lights/#sky=1.broken');
  await p.waitForSelector('#stage:visible');
  assert.equal(p.url(),url+'lights/');
  assert.equal(await p.inputValue('#desk input'),'0');
  assert.equal(await p.getAttribute('[data-cue="3"]','aria-label'),'心形航线');
  await p.click('#cast');
  assert.ok(await p.isHidden('#invited'));
  assert.equal(await p.locator('#loan button').count(),3);
});

test('reader: the outline matches breakpoints before external modules arrive and still works without JavaScript',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.route('**/*.js',r=>r.abort());
  for(const width of [320,390,1049,1050,1366]){
    await p.setViewportSize({width,height:844});
    await p.goto(url+'2026/12/12/relaunch/');
    const toc=p.locator('.reader aside details').first();
    assert.equal(await toc.evaluate(el=>el.open),width>=1050);
    if(width<1050)await toc.locator('summary').click();
    assert.ok(await toc.locator('a').first().isVisible());
  }
  const plain=await open(t,{javaScriptEnabled:false,viewport:{width:320,height:640}});
  await plain.goto(url+'2026/12/12/relaunch/');
  assert.ok(await plain.locator('.reader aside details a').first().isVisible());
});

async function openClock(t,opts={}){
  const p=await open(t,{hasTouch:true,timezoneId:'America/New_York',viewport:{width:390,height:844},reducedMotion:'reduce',...opts});
  await p.clock.install({time:new Date('2026-12-31T01:24:00Z')});
  await p.clock.pauseAt(new Date('2026-12-31T01:24:15Z'));
  await p.goto(url+'clock/');
  await p.locator('#clock-face').waitFor();
  return p;
}

test('clock: real touch, keyboard and pointer capture agree on the tower, with no media or poster preload',async t=>{
  const p=await openClock(t);
  const digital=()=>p.innerText('#digital');
  assert.equal(await digital(),'09:24:15');
  assert.match(await p.innerText('#caption'),/北京时间/);
  assert.equal(await p.locator('#pause').getAttribute('aria-label'),'开启动效');
  assert.deepEqual(await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('/orbits/')).map(r=>r.name)),[]);
  const box=await p.locator('#clock-face').boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2,r=box.width*.39;
  await p.touchscreen.tap(x,y);
  assert.match(await p.textContent('#status'),/铜铃/);
  await p.touchscreen.tap(x+r,y);
  assert.equal(await digital(),'03:00:00');
  await p.mouse.move(x,y-r);await p.mouse.down();
  await p.mouse.move(x+r,y,{steps:7});await p.mouse.up();
  assert.equal(await digital(),'06:00:00');
  await p.keyboard.press('ArrowLeft');
  assert.equal(await digital(),'05:55:00');
  await p.keyboard.press('End');
  assert.equal(await digital(),'23:59:00');
  await p.clock.runFor(2493);
  assert.equal(await digital(),'23:59:00');
  await p.keyboard.press('Escape');
  assert.equal(await digital(),'09:24:17');
  await p.keyboard.press('p');
  assert.equal(await p.getAttribute('#pause','aria-label'),'暂停动效');
});

test('clock: dropping one of two fingers cannot cancel the first and cancelling restores live time',async t=>{
  const p=await openClock(t);
  const input=await p.context().newCDPSession(p);
  const send=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints});
  const a={x:195,y:328,id:11},b={x:289,y:422,id:11},d={x:188,y:368,id:12};
  await send('touchStart',a);await send('touchMove',b);
  await send('touchStart',b,d);await send('touchEnd',d);
  await send('touchMove',{x:195,y:516,id:11});await send('touchEnd');
  await p.clock.runFor(60);
  assert.equal(await p.innerText('#digital'),'15:24:00');
  await p.keyboard.press('Escape');
  await send('touchStart',a);await send('touchMove',b);await send('touchCancel');
  await p.clock.runFor(60);
  assert.equal(await p.innerText('#digital'),'09:24:15');
});

test('clock: rehearsal finishes, replays, and never changes the system clock',async t=>{
  const p=await openClock(t);
  await p.locator('#rehearse').dispatchEvent('click');
  assert.match(await p.innerText('#caption'),/彩排/);
  assert.equal(await p.innerText('#digital'),'23:59:50');
  await p.clock.runFor(10042);
  assert.equal(await p.innerText('#digital'),'00:00:00');
  assert.match(await p.innerText('#hint'),/2027/);
  await p.clock.runFor(16020);
  assert.equal(await p.innerText('#digital'),'00:00:16');
  await p.clock.runFor(4500);
  assert.equal(await p.innerText('#digital'),'00:00:16');
  await p.locator('#rehearse').dispatchEvent('click');
  assert.equal(await p.innerText('#digital'),'23:59:50');
  await p.locator('#now').dispatchEvent('click');
  assert.equal(await p.innerText('#digital'),'09:24:45');
});

test('clock: live midnight catches up when visibility returns, then the clock is usable again',async t=>{
  const p=await openClock(t);
  const visible=hidden=>p.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
  await visible(true);
  await p.clock.setSystemTime(new Date('2026-12-31T15:59:59Z'));
  await p.clock.runFor(150);
  assert.equal(await p.innerText('#digital'),'09:24:15');
  await visible(false);
  assert.equal(await p.innerText('#digital'),'23:59:59');
  await p.clock.runFor(1060);
  assert.match(await p.innerText('#hint'),/2027/);
  assert.ok(await p.isHidden('#rehearse'));
  await p.clock.runFor(16055);
  assert.ok(await p.isVisible('#rehearse'));
  await p.locator('#clock-face').focus();
  await p.keyboard.press('Home');
  assert.match(await p.innerText('#caption'),/预览/);
});

test('clock: static art and home remain available when scripting or Canvas is unavailable',async t=>{
  for(const js of [false,true]){
    const p=await open(t,{javaScriptEnabled:js,viewport:{width:320,height:568}});
    if(js)await p.addInitScript(()=>HTMLCanvasElement.prototype.getContext=()=>null);
    await p.goto(url+'clock/');
    assert.ok(await p.isVisible(js?'#rest':'main noscript'));
    assert.ok(await p.isVisible('header a[href="/"]'));
    assert.ok(await p.isHidden('#actions'));
    assert.match(await p.locator('main').evaluate(el=>getComputedStyle(el).backgroundImage),/clock-tall/);
  }
});

test('clock: rehearsal and hourly bells are silent, explicit taps work even with blocked audio',async t=>{
  const p=await openClock(t);
  await p.evaluate(()=>{
    window.starts=0;
    window.AudioContext=class {
      constructor(){window.starts++;throw new Error('disabled')}
    };
  });
  await p.locator('#rehearse').dispatchEvent('click');
  await p.clock.runFor(11500);
  assert.equal(await p.evaluate(()=>window.starts),0);
  await p.locator('#now').dispatchEvent('click');
  await p.clock.setSystemTime(new Date('2026-12-31T01:59:59Z'));
  await p.clock.runFor(1500);
  assert.equal(await p.evaluate(()=>window.starts),0);
  for(let i=0;i<5;i++)await p.locator('#chime').dispatchEvent('click');
  assert.equal(await p.evaluate(()=>window.starts),1);
  assert.match(await p.innerText('#status'),/铜铃/);
  assert.ok(await p.isVisible('#snow-town'));
});

test('clock: the pocket watch sits between the cover shortcuts without loading the tower',async t=>{
  const p=await open(t,{viewport:{width:280,height:844},hasTouch:true,reducedMotion:'reduce'});
  const requested=[];
  p.on('request',r=>{if(/clock|tower|midnight/i.test(r.url()))requested.push(r.url())});
  await p.goto(url);
  const pocket=p.locator('.home-front a[href="/clock/"]');
  for(const width of [280,320,350,351,390,501,700,701,1024,1366]){
    await p.setViewportSize({width,height:920});
    const ok=await pocket.evaluate(a=>{
      const r=a.getBoundingClientRect(),box=s=>document.querySelector(s).getBoundingClientRect();
      return r.height>=44&&r.width>=44&&box('.boarding').right<r.left&&r.right<box('.snapshots').left
        &&a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    assert.ok(ok,width+'px');
  }
  assert.deepEqual(requested,[]);
  await pocket.tap();
  await p.waitForURL(url+'clock/');
  await p.locator('#clock-face').waitFor();
});

test('clock: opening a camera holds only the rehearsal, not the actual local time',async t=>{
  const p=await openClock(t);
  const press=id=>p.locator(id).dispatchEvent('click');
  await press('#rehearse');
  await p.clock.runFor(5390);
  assert.equal(await p.innerText('#digital'),'23:59:55');
  await press('#camera');
  await p.clock.runFor(35000);
  await press('#dismiss');
  assert.equal(await p.innerText('#digital'),'23:59:55');
  await p.clock.runFor(5000);
  assert.equal(await p.innerText('#digital'),'00:00:00');
  await press('#now');
  await press('#camera');
  await p.clock.runFor(21000);
  await p.keyboard.press('Escape');
  assert.equal(await p.innerText('#digital'),'09:25:21');
});

test('clock: exports all three local PNG sizes, preserves the photo and discards the message after closing',async t=>{
  const p=await open(t,{viewport:{width:320,height:568},reducedMotion:'reduce'});
  const requests=[];
  p.on('request',req=>{if(req.method()!=='GET'||req.url().includes('Hello2027'))requests.push(req.url())});
  await p.goto(url+'clock/');
  await p.click('#camera');
  await p.waitForSelector('#print[href]');
  const get=async(name,width,height)=>{
    await p.waitForSelector('#print[href]');
    const [file]=await Promise.all([p.waitForEvent('download'),p.click('#print')]);
    assert.equal(file.suggestedFilename(),'星光钟楼-'+name+'.png');
    const img=sharp(await file.path());
    const meta=await img.metadata();
    assert.deepEqual([meta.format,meta.width,meta.height],['png',width,height]);
    return img;
  };
  const original=await get('明信片',1200,1600);
  await p.fill('#note','Hello2027');
  const written=await get('明信片',1200,1600);
  const upper=img=>img.clone().extract({left:0,top:0,width:1200,height:1240}).raw().toBuffer();
  assert.ok((await upper(original)).equals(await upper(written)));
  assert.ok(!(await original.clone().raw().toBuffer()).equals(await written.clone().raw().toBuffer()));
  await p.click('[data-format="1"]');
  await get('手机',1080,1920);
  await p.click('[data-format="2"]');
  await get('电脑',1920,1080);
  await p.click('[data-format="0"]');
  assert.equal(await p.inputValue('#note'),'Hello2027');
  await p.keyboard.press('Escape');
  await p.keyboard.press('s');
  await p.waitForSelector('#print[href]');
  assert.equal(await p.inputValue('#note'),'');
  assert.deepEqual(requests,[]);
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes('Hello2027')),false);
});

test('light show: drag from the tower, hide all controls, or follow the clock and return to the lake',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'lights/');
  const link=p.locator('#bell-door');
  await link.waitFor();
  const box=await link.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  const picture=()=>p.locator('#stage').evaluate(el=>el.toDataURL());
  const initial=await picture();
  await p.mouse.move(x,y);await p.mouse.down();
  await p.mouse.move(x+101,y-130,{steps:6});await p.mouse.up();
  assert.equal(p.url(),url+'lights/');
  assert.ok(await picture()!==initial);
  await p.tap('#front');assert.ok(await picture()===initial);
  await p.keyboard.press('h');
  assert.ok(!await link.isVisible());
  await p.keyboard.press('Escape');
  await link.locator('span').tap();
  await p.waitForURL(url+'clock/');
  assert.equal(await p.getAttribute('header a','href'),'/lights/');
  await p.tap('header a');
  await p.waitForURL(url+'lights/');
});

test('clock: a postcard link loads a still cat, respects the message and returns to live time',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.clock.setFixedTime(new Date('2026-12-31T09:16:12Z'));
  const downloads=[];p.on('download',file=>downloads.push(file.suggestedFilename()));
  await p.goto(url+'clock/#card');
  await p.waitForSelector('#print[href]');
  assert.equal(await p.inputValue('#take'),'ginger');
  assert.equal(await p.inputValue('#note'),'');
  await p.fill('#note','愿明年与你相见');
  await p.selectOption('#take','blue');
  await p.waitForSelector('#print[href]');
  assert.equal(await p.inputValue('#note'),'愿明年与你相见');
  assert.equal(p.url(),url+'clock/#card');
  await p.keyboard.press('Escape');
  assert.equal(p.url(),url+'clock/');
  assert.equal(await p.innerText('#digital'),'17:16:12');
  assert.deepEqual(downloads,[]);
  await p.goto(url+'clock/#midnight');
  await p.waitForSelector('#now');
  assert.match(await p.innerText('#caption'),/彩排/);
  await p.click('#now');
  assert.equal(p.url(),url+'clock/');
});

test('album: no script keeps all six photo stops, a blocked shelf still permits a download',async t=>{
  const still=await open(t,{javaScriptEnabled:false,viewport:{width:280,height:580}});
  await still.goto(url+'album/');
  const routes=await still.locator('#guide .print').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
  assert.deepEqual(routes,['/clock/#card','/reef/','/lake/','/crystal/','/voyage/','/lights/']);
  assert.equal(await still.evaluate(()=>document.documentElement.scrollWidth),280);
  const p=await open(t,{viewport:{width:320,height:568},reducedMotion:'reduce'});
  await p.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw Error('off')}}));
  await p.goto(url+'album/');
  await p.getByText('暂时读不到相册').waitFor();
  await p.click('.feature');
  await p.click('[data-collect]');
  await p.getByText('相册暂不可用，请直接下载。').waitFor();
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#print')]);
  assert.equal(file.suggestedFilename(),'星光钟楼-明信片.png');
});

test('album: keep a postcard explicitly, find the original, zoom, star, cancel and confirm removal',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  const requests=[];
  p.on('request',r=>{if(r.method()!=='GET'||r.url().includes('albumPrivate'))requests.push(r.url())});
  const image=async query=>{
    const [file]=await Promise.all([p.waitForEvent('download'),p.tap(query)]);
    return sharp(await file.path()).raw().toBuffer();
  };
  await p.goto(url+'clock/#card');
  await p.waitForSelector('#print[href]');
  await p.fill('#note','albumPrivate');
  const original=await image('#print[href]');
  assert.deepEqual(await p.evaluate(()=>indexedDB.databases()),[]);
  await p.tap('[data-collect]');
  await p.waitForSelector('[data-saved="1"]');
  await p.tap('[data-format="1"]');
  await p.waitForSelector('[data-collect]:enabled:not([data-saved])');
  await p.tap('[data-format="0"]');
  await p.tap('[data-collect]');
  await p.waitForSelector('[data-saved="1"]');
  assert.match(await p.innerText('#info'),/已经/);
  await p.tap('[data-saved]');
  const copy=await image('#download[href]');
  assert.ok(original.equals(copy));
  assert.equal(await p.innerText('#counter'),'1 / 1');
  await p.tap('#inspect');
  await p.tap('#scale');
  assert.equal(await p.locator('#full').evaluate(img=>img.offsetWidth),1200);
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'inspect');
  await p.tap('#star');
  await p.waitForSelector('#star[aria-pressed=true]');
  await p.reload();
  await p.waitForSelector('#star[aria-pressed=true]');
  await p.selectOption('#filter','star');
  await p.tap('#discard');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'cancel-remove');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('.thumb:visible').count(),1);
  await p.tap('#discard');
  await p.tap('#remove-now');
  await p.waitForSelector('#guide:not([hidden])');
  await p.reload();
  const counts=await p.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('bubu-park-album');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    const stores=['entries','images','previews'];
    const tx=db.transaction(stores);
    const result=await Promise.all(stores.map(store=>new Promise((resolve,reject)=>{
      const req=tx.objectStore(store).count();
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    })));
    db.close();
    return result;
  });
  assert.deepEqual(counts,[0,0,0]);
  assert.equal(await p.locator('#photos').isVisible(),false);
  assert.deepEqual(requests,[]);
});

test('album: the last light-show photo survives a scene change, mixing views does not change the file',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url+'lake/');
  await p.tap('#shutter');
  await p.fill('#caption','夏天的星湖');
  await p.tap('[data-collect]');
  await p.waitForSelector('[data-saved="1"]');
  await p.goto(url+'lights/');
  await p.tap('[data-cue="2"]');
  const [cat]=await Promise.all([p.waitForEvent('download'),p.tap('#camera')]);
  await p.tap('[data-cue="3"]');
  await p.tap('[data-collect]');
  await p.tap('[data-saved="2"]');
  await p.waitForSelector('#download[href]');
  assert.equal(await p.getAttribute('#return-spot','href'),'/lights/');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.getAttribute('#return-spot','href'),'/lake/');
  await p.click('#order');
  assert.equal(await p.getAttribute('#return-spot','href'),'/lake/');
  await p.selectOption('#filter','lights');
  const [again]=await Promise.all([p.waitForEvent('download'),p.tap('#download[href]')]);
  const pixels=async f=>sharp(await f.path()).raw().toBuffer();
  assert.ok((await pixels(cat)).equals(await pixels(again)));
  await p.tap('header .to-guide');
  await p.waitForSelector('#guide:not([hidden])');
  await p.tap('#to-photos');
  await p.waitForSelector('#download[href]');
  assert.equal(await p.getAttribute('#return-spot','href'),'/lights/');
});

test('album: a late render cannot replace a new poster, only the download button sends a file',async t=>{
  const p=await open(t,{viewport:{width:320,height:568},reducedMotion:'reduce',hasTouch:true});
  const files=[],leaked=[];
  p.on('download',f=>files.push(f.suggestedFilename()));
  p.on('request',r=>{if(r.method()!=='GET'||r.url().includes('draftPrivate'))leaked.push(r.url())});
  await p.goto(url+'clock/#card');
  await p.tap('[data-collect]');
  await p.waitForSelector('[data-saved="1"]');
  await p.tap('[data-format="2"]');
  await p.tap('[data-collect]');
  await p.tap('[data-saved="2"]');
  await p.waitForSelector('#download[href]');
  assert.ok(!(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>/\/_astro\/editor\.[^/]+\.js/.test(r.name)))));
  await p.tap('#compose');
  await p.waitForSelector('#expose:enabled');
  assert.equal(await p.locator('.shot[aria-pressed=true]').count(),1);
  await p.tap('.shot:nth-child(2)');
  await p.tap('#reverse');
  assert.equal(await p.innerText('.shot:first-child b'),'2');
  await p.evaluate(()=>{
    const original=HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob=function(receive,...args){
      HTMLCanvasElement.prototype.toBlob=original;
      original.call(this,file=>{window.finishOld=()=>receive(file)},...args);
    };
  });
  await p.tap('#expose');
  await p.waitForFunction(()=>window.finishOld!==undefined);
  await p.fill('#motto','draftPrivate');
  await p.waitForSelector('#expose:enabled');
  await p.evaluate(()=>window.finishOld());
  assert.equal(await p.getAttribute('#save-issue','href'),null);
  await p.setViewportSize({width:520,height:320});
  await p.tap('#decorate');
  await p.tap('[data-edition="2"]');
  await p.tap('#expose');
  await p.waitForSelector('#save-issue[href]');
  assert.deepEqual(files,[]);
  const [file]=await Promise.all([p.waitForEvent('download'),p.tap('#save-issue')]);
  assert.deepEqual(files,['不卜-游园画报.png']);
  const {width,height,format}=await sharp(await file.path()).metadata();
  assert.ok(width>=1200&&height>=1200&&format==='png');
  await p.keyboard.press('Escape');
  assert.equal(await p.inputValue('#motto'),'');
  assert.equal(await p.locator('.shot img[src]').count(),0);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'compose');
  assert.deepEqual(leaked,[]);
});

async function aquariumPage(t,options={}){
  const p=await open(t,{hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce',...options});
  await p.addInitScript(()=>{
    window.reefFrames=0;
    const count=(proto,fn)=>{
      const impl=proto[fn];
      proto[fn]=function(...args){
        if(this.canvas.closest('#water'))window.reefFrames++;
        return impl.apply(this,args);
      };
    };
    if(window.WebGL2RenderingContext)count(WebGL2RenderingContext.prototype,'clear');
    count(CanvasRenderingContext2D.prototype,'setTransform');
  });
  return p;
}

test('reef: a touch feeds once, dragging only changes the view, keyboard shortcuts follow motion preference',async t=>{
  const p=await aquariumPage(t);
  await p.goto(url+'reef/');
  await p.waitForSelector('#controls');
  assert.equal(await p.getAttribute('#pause','aria-label'),'开启动效');
  const mode=await p.getAttribute('#reef','data-mode');
  assert.ok(['tank','paper'].includes(mode));
  if(mode==='tank'){
    assert.ok(await p.evaluate(()=>performance.getEntriesByType('resource').every(r=>!r.name.includes('/orbits/reef'))));
  }
  await p.mouse.move(120,440);await p.mouse.down();
  await p.mouse.move(267,337,{steps:4});await p.mouse.up();
  assert.equal(await p.innerText('#status'),'');
  const start=await p.evaluate(()=>window.reefFrames);
  await p.touchscreen.tap(147,481);
  if(mode==='tank')assert.equal(await p.evaluate(()=>window.reefFrames),start+1);
  assert.match(await p.innerText('#status'),/四条小鱼/);
  await p.keyboard.press('d');
  assert.equal(await p.getAttribute('#deep','aria-pressed'),'true');
  await p.locator('#glass').focus();
  for(const key of ['Home','ArrowDown','ArrowRight','Space'])await p.keyboard.press(key);
  assert.match(await p.innerText('#status'),/投下/);
  await p.keyboard.press('p');
  await p.waitForFunction(n=>window.reefFrames>n+3,await p.evaluate(()=>window.reefFrames));
  assert.equal(await p.getAttribute('#pause','aria-label'),'暂停动效');
  await p.tap('#pause');
  const frames=await p.evaluate(()=>window.reefFrames);
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  assert.equal(await p.evaluate(()=>window.reefFrames),frames);
});

test('reef: hiding stops the animation and a lost WebGL context keeps navigation, zone and food functional',async t=>{
  const p=await aquariumPage(t,{reducedMotion:'no-preference',viewport:{width:844,height:390}});
  await p.goto(url+'reef/#deep');
  await p.waitForFunction(()=>window.reefFrames>=3);
  assert.equal(await p.getAttribute('#deep','aria-pressed'),'true');
  const toggle=hidden=>p.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{value:hidden,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
    return window.reefFrames;
  },hidden);
  const frames=await toggle(true);
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  assert.equal(await p.evaluate(()=>window.reefFrames),frames);
  await toggle(false);await p.waitForFunction(n=>window.reefFrames>=n+3,frames);
  if(await p.getAttribute('#reef','data-mode')==='tank'){
    await p.evaluate(()=>{
      const canvas=document.querySelector('#water canvas');
      const loss=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
      if(loss)loss.loseContext();
      else canvas.dispatchEvent(new Event('webglcontextlost'));
    });
  }
  await p.waitForSelector('#reef[data-mode=paper]');
  assert.equal(await p.getAttribute('#deep','aria-pressed'),'true');
  await p.tap('#shoal');await p.tap('#feed');
  assert.match(await p.innerText('#status'),/投下/);
  assert.equal(await p.getAttribute('#shoal','aria-pressed'),'true');
  await p.setViewportSize({width:280,height:525});
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&
    [...document.querySelectorAll('main button:not([hidden]),header a')].every(b=>{
      const {width,height,left,right}=b.getBoundingClientRect();
      return width>=44&&height>=44&&left>=0&&right<=innerWidth;
    })));
});

test('reef: a browser without Canvas or scripts still has a portrait aquarium and a working exit',async t=>{
  for(const js of [false,true]){
    const p=await open(t,{javaScriptEnabled:js,viewport:{width:320,height:568}});
    if(js)await p.addInitScript(()=>HTMLCanvasElement.prototype.getContext=()=>null);
    await p.goto(url+'reef/');
    assert.ok(await p.isVisible(js?'#rest':'main noscript'));
    assert.ok(await p.isVisible('header a[href="/"]'));
    assert.ok(await p.isHidden('#controls'));
    assert.match(await p.locator('main').evaluate(el=>getComputedStyle(el).backgroundImage),/reef-tall/);
  }
});

test('reef: a shutter press holds the current water and downloads the same ticket as the local album',async t=>{
  const p=await aquariumPage(t);
  const bad=[];
  p.on('request',r=>{if(r.method()!=='GET'||r.url().includes('reefPrivate'))bad.push(r.url())});
  const save=async selector=>{
    const [f]=await Promise.all([p.waitForEvent('download'),p.tap(selector+'[href]')]);
    return (await import('node:fs/promises')).readFile(await f.path());
  };
  await p.goto(url+'reef/#deep');
  await p.tap('#feed');
  await p.tap('#camera');
  await p.waitForSelector('#print[href]');
  await p.fill('#note','reefPrivate 星星晚餐');
  const ticket=await save('#print');
  const {width,height,format}=await sharp(ticket).metadata();
  assert.equal(format,'png');assert.ok(height>width&&height>=2160);
  await p.tap('[data-collect]');await p.waitForSelector('[data-saved="1"]');
  await p.tap('#plain');
  const raw=await save('#print');
  const scene=await sharp(raw).metadata();
  assert.equal(scene.width,998);assert.equal(scene.height,2160);
  await p.tap('#ticket');
  await p.tap('[data-collect]:enabled');await p.waitForSelector('[data-saved="1"]');
  assert.match(await p.innerText('#info'),/已经/);
  await p.tap('[data-saved]');
  const copy=await save('#download');
  assert.ok(copy.equals(ticket));
  assert.equal(await p.innerText('#counter'),'1 / 1');
  assert.deepEqual(bad,[]);
});

test('reef: a fast rotation and a late PNG cannot replace the next print, even without WebGL',async t=>{
  const p=await aquariumPage(t);
  await p.addInitScript(()=>{
    const proto=HTMLCanvasElement.prototype;
    const old=proto.getContext;
    proto.getContext=function(type,...args){return type==='webgl2'?null:old.call(this,type,...args)};
    const encode=proto.toBlob;
    proto.toBlob=function(cb,...args){
      if(this.id==='proof'&&window.hold){
        window.finish=()=>encode.call(this,cb,...args);
        return;
      }
      return encode.call(this,cb,...args);
    };
  });
  await p.goto(url+'reef/');
  await p.waitForSelector('#reef[data-mode=paper]');
  await p.evaluate(()=>window.hold=true);
  await p.tap('#camera');
  await p.fill('#note','上一张的题字');
  await p.waitForFunction(()=>window.finish!==undefined);
  await p.keyboard.press('Escape');
  await p.evaluate(()=>window.hold=false);
  await p.setViewportSize({width:844,height:390});
  await p.keyboard.press('s');
  await p.waitForSelector('#print[href]');
  assert.equal(await p.inputValue('#note'),'');
  assert.ok(await p.locator('#proof').evaluate(c=>c.width>c.height));
  const href=await p.getAttribute('#print','href');
  await p.evaluate(()=>window.finish());
  await p.evaluate(()=>new Promise(done=>document.querySelector('#proof').toBlob(()=>done())));
  assert.equal(await p.getAttribute('#print','href'),href);
  await p.click('#dismiss');
  assert.equal(await p.getAttribute('#pause','aria-label'),'开启动效');
  assert.ok(await p.isHidden('#studio'));
});

test('reef: a painted fish can be called, fed, edited and removed only after confirmation',async t=>{
  const p=await aquariumPage(t);
  const leaks=[];
  p.on('request',r=>{if(r.method()!=='GET'||r.url().includes('reefSketch'))leaks.push(r.url())});
  await p.goto(url+'reef/#paint');
  await p.waitForSelector('#atelier[open]');
  assert.equal(await p.locator('[data-pattern] canvas').count(),6);
  await p.tap('[data-pattern="4"]');
  await p.tap('#wipe');
  await p.tap('[data-coat="2"]');
  await p.tap('[data-tool="1"]');
  await p.tap('[data-ink="1"]');
  await p.tap('[data-size="2"]');
  const b=await p.locator('#paper').boundingBox();
  assert.ok(b.width>270&&b.height>160);
  await p.touchscreen.tap(b.x+.58*b.width,b.y+.52*b.height);
  await p.tap('#step-back');
  assert.ok(await p.isDisabled('#wipe'));
  await p.tap('#step-next');
  assert.ok(await p.isEnabled('#wipe'));
  await p.fill('#fish-name','reefSketch');
  await p.tap('#release');
  await p.waitForFunction(()=>document.querySelector('#hint').innerText.includes('游过来'));
  assert.equal(new URL(p.url()).hash,'');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'brush');
  await p.tap('#feed');
  assert.match(await p.innerText('#status'),/四条小鱼/);
  await p.reload();
  await p.waitForSelector('#brush');
  await p.keyboard.press('b');
  await p.waitForSelector('#atelier[open]');
  await p.tap('#switch-desk');
  assert.equal(await p.innerText('article h3'),'reefSketch');
  await p.tap('[data-call]');
  await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('reefSket'));
  await p.tap('#brush');await p.tap('[data-edit]');
  assert.equal(await p.getAttribute('[data-coat="2"]','aria-pressed'),'true');
  assert.ok(await p.isEnabled('#wipe'));
  await p.fill('#fish-name','<b>小白</b>');
  await p.tap('#release');
  await p.waitForFunction(()=>document.querySelector('#hint').innerText.includes('小白'));
  await p.tap('#brush');await p.tap('#switch-desk');
  assert.equal(await p.locator('article b').count(),0);
  assert.equal(await p.innerText('article h3'),'<b>小白</b>');
  await p.tap('[data-remove]');await p.keyboard.press('Escape');
  assert.equal(await p.locator('article').count(),1);
  await p.tap('[data-remove]');await p.tap('#remove-fish');
  await p.waitForFunction(()=>document.querySelector('#occupied').textContent==='0/6');
  assert.equal(await p.locator('article').count(),0);
  await p.reload();await p.tap('#brush');await p.waitForSelector('#atelier[open]');
  assert.equal(await p.innerText('#occupied'),'0/6');
  assert.deepEqual(leaks,[]);
});

test('reef: keyboard drawing works without WebGL or persistent storage',async t=>{
  const p=await aquariumPage(t,{viewport:{width:320,height:568}});
  await p.addInitScript(()=>{
    Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('Denied','SecurityError')}});
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return kind==='webgl2'?null:get.call(this,kind,...args);
    };
  });
  await p.goto(url+'reef/#paint');
  await p.waitForSelector('#atelier[open]');
  assert.equal(await p.getAttribute('#reef','data-mode'),'paper');
  assert.match(await p.innerText('#paint-status'),/本页/);
  await p.click('#wipe');await p.locator('#paper').focus();
  for(const key of ['Home','Enter','ArrowRight','ArrowUp','Enter'])await p.keyboard.press(key);
  assert.ok(await p.isEnabled('#wipe'));
  await p.keyboard.press('Control+z');assert.ok(await p.isDisabled('#wipe'));
  await p.keyboard.press('Control+Shift+z');assert.ok(await p.isEnabled('#wipe'));
  await p.click('#release');
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('本页'));
  await p.click('#brush');await p.waitForSelector('#atelier[open]');
  assert.equal(await p.innerText('#occupied'),'1/6');
  await p.reload();await p.tap('#brush');await p.waitForSelector('#atelier[open]');
  assert.equal(await p.innerText('#occupied'),'0/6');
});

test('reef: group photographs retain the same caption and let the visitor return to the original shot',async t=>{
  const p=await aquariumPage(t,{viewport:{width:812,height:375}});
  await p.goto(url+'reef/');
  await p.tap('#camera');await p.waitForSelector('#print[href]');
  assert.ok(await p.isHidden('#gather'));
  await p.keyboard.press('Escape');await p.waitForSelector('#studio',{state:'hidden'});
  for(const i of [1,3,4]){
    await p.tap('#brush');await p.tap('[data-pattern="'+i+'"]');
    await p.tap('#release');await p.waitForSelector('#atelier',{state:'hidden'});
  }
  await p.tap('#brush');await p.tap('#switch-desk');await p.tap('#pose-together');
  await p.waitForSelector('#gather[aria-pressed=true]');await p.waitForSelector('#print[href]');
  const file=async()=>{
    const [f]=await Promise.all([p.waitForEvent('download'),p.tap('#print[href]')]);
    return (await import('node:fs/promises')).readFile(await f.path());
  };
  await p.fill('#note','刚好遇见你们');
  const portrait=await file();
  assert.match(await p.getAttribute('#print','download'),/小鱼合影/);
  await p.tap('#gather');
  const ordinary=await file();assert.ok(!ordinary.equals(portrait));
  await p.tap('#plain');await p.tap('#gather');await p.tap('#ticket');
  assert.equal(await p.inputValue('#note'),'刚好遇见你们');
  assert.ok(portrait.equals(await file()));
  await p.tap('#gather');
  assert.ok(ordinary.equals(await file()));
  await p.keyboard.press('Escape');await p.waitForSelector('#studio',{state:'hidden'});
  assert.equal(await p.evaluate(()=>document.activeElement.id),'brush');
  await p.tap('#camera');await p.waitForSelector('#print[href]');
  assert.equal(await p.inputValue('#note'),'');
  assert.equal(await p.getAttribute('#gather','aria-pressed'),'false');
});

test('tour: nine stations, touch orbit, intentional ride and return to a still map',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  const posters=[];
  p.on('request',r=>{if(r.url().includes('/orbits/tour/'))posters.push(r.url())});
  await p.goto(url);
  await p.tap('a.sight');
  await p.waitForSelector('[data-screen=map]');
  assert.equal(await p.locator('#islands a').count(),9);
  assert.equal(await p.getAttribute('#pause','aria-label'),'开启动效');
  assert.equal(posters.length,0);
  await p.tap('[data-stop=clock]');
  await p.waitForSelector('#tour[data-screen=stop] #orbit');
  assert.equal(await p.getAttribute('#enter','href'),'/clock/');
  const before=await p.getAttribute('#orbit','aria-valuenow');
  const cdp=await p.context().newCDPSession(p);
  // CDP can acknowledge the touch before the compositor delivers the move.
  // Wait for each turn to reach the slider before ending the gesture.
  let angle=before;
  for(const [type,x] of [['touchStart',74],['touchMove',124],['touchMove',182],['touchEnd',182]]){
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:316}]});
    if(type==='touchMove'){
      await p.waitForFunction(previous=>document.querySelector('#orbit').getAttribute('aria-valuenow')!==previous,angle);
      angle=await p.getAttribute('#orbit','aria-valuenow');
    }
  }
  const after=await p.getAttribute('#orbit','aria-valuenow');
  assert.notEqual(after,before);
  await p.tap('#enter');await p.waitForURL(url+'clock/');
  await p.goBack();await p.waitForSelector('#orbit');
  assert.equal(after,await p.getAttribute('#orbit','aria-valuenow'));
  await p.tap('#back');
  await p.tap('#board');
  await p.waitForSelector('[data-screen=ride]');
  assert.equal(await p.getAttribute('#pause','aria-label'),'暂停动效');
  await p.tap('#pause');
  await p.waitForSelector('#pause[data-off]');
  await p.setViewportSize({width:844,height:390});
  await p.waitForFunction(()=>innerWidth===844&&innerHeight===390&&document.querySelector('#world').clientWidth>390);
  await p.tap('#enter');
  await p.waitForSelector('#tour[data-screen=stop] #orbit');
  assert.equal(await p.getAttribute('#tour','data-screen'),'stop');
  await p.tap('#back');
  assert.equal(await p.getAttribute('#pause','aria-label'),'开启动效');
  await p.tap('#index');
  await p.locator('#directory:modal').waitFor();
  assert.equal(await p.locator('#directory .tiles a').count(),9);
  await p.keyboard.press('Escape');
  await p.locator('#directory').waitFor({state:'hidden'});
  assert.equal(await p.getAttribute('#tour','data-screen'),'map');
});

test('tour: keyboard selection follows the layout and the camera remains operable on pause',async t=>{
  const p=await open(t,{reducedMotion:'no-preference'});
  await p.addInitScript(()=>localStorage.setItem('bubu-motion','off'));
  await p.goto(url+'tour/');
  assert.equal(await p.getAttribute('#pause','aria-label'),'开启动效');
  await p.locator('[data-stop=reef]').focus();
  await p.keyboard.press('ArrowUp');await p.keyboard.press('Enter');
  assert.ok(p.url().endsWith('/tour/#crystal'));
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.getAttribute('#enter','href'),'/crystal/');
  await p.keyboard.press('ArrowDown');
  assert.equal(await p.getAttribute('#enter','href'),'/map/#wheel');
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.stop),'wheel');
  await p.keyboard.press('p');
  assert.equal(await p.getAttribute('#pause','aria-label'),'暂停动效');
  assert.equal(await p.evaluate(()=>localStorage.getItem('bubu-motion')),'off');
});

test('tour: local links survive no script, module failure, blocked WebGL and context loss',async t=>{
  for(const mode of ['plain','failed','flat','lost']){
    const p=await open(t,{javaScriptEnabled:mode!=='plain',viewport:{width:320,height:590}});
    if(mode==='failed')await p.route(/\/_astro\/tour\..+\.js$/,r=>r.abort());
    if(mode==='flat')await p.addInitScript(()=>{
      const context=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name==='webgl2'?null:context.call(this,name,...args);
      };
    });
    await p.goto(url+'tour/');
    if(mode==='lost'){
      await p.waitForSelector('[data-screen=map]');
      await p.locator('#night').evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    }
    await p.locator('#directory[open] .tiles a').first().waitFor();
    const links=await p.locator('#directory .tiles a').evaluateAll(all=>all.map(a=>a.getAttribute('href')));
    assert.equal(new Set(links).size,9);
    assert.deepEqual(links,['/reef/','/album/','/map/#cinema','/lights/','/voyage/','/clock/','/lake/','/crystal/','/map/#wheel']);
    await p.locator('.tiles a[href="/album/"]').click();
    await p.waitForURL(url+'album/');
  }
});

test('月港防线：清场后立即退出、调整偏好和恢复旧局不会丢档或重复领奖',async t=>{
  const p=await open(t,{hasTouch:true,viewport:{width:360,height:640}});
  await p.goto(url+'articles/lunar-watch.html');
  await p.evaluate(()=>{profile.credits=90;save()});
  await p.tap('#shop');
  for(const i of [0,1,2])await p.tap('#buy'+i);
  await p.tap('#editPlan');
  await p.tap('#preferarc');await p.tap('#banbot');
  await p.tap('#ok');await p.tap('#ok');
  await p.tap('#go');
  await p.waitForFunction(()=>run.units.length>=7);
  const kills=await p.evaluate(()=>{
    run.charge=100;
    hud();
    document.querySelector('#tide').click();
    window.dispatchEvent(new Event('lunar:exit'));
    return run.kills;
  });
  assert.ok(kills>=7);
  await p.reload();
  await p.getByRole('button',{name:'继续守卫'}).waitFor();
  await p.tap('#shop');await p.tap('#editPlan');
  await p.tap('#preferice');await p.tap('#banarc');
  await p.tap('#ok');await p.tap('#ok');await p.tap('#go');
  await p.locator('#pick0').waitFor();
  assert.equal(await p.evaluate(()=>run.kills),kills);
  assert.deepEqual(await p.evaluate(()=>run.plan),{prefer:'arc',ban:'bot'});
  await p.tap('#pick0');
  const result=await p.evaluate(()=>{
    run.hp=run.max;run.kills=244;run.status='win';
    run.damage={core:15760,arc:16236,ice:4204,tide:12163,bot:0,bomb:0};
    settle();settle();
    return {credits:profile.credits,save:profile.save,
      share:[...document.querySelectorAll('.damage small')].reduce((a,b)=>a+parseInt(b.textContent),0)};
  });
  assert.deepEqual(result,{credits:103,save:null,share:100});
  await p.tap('#retry');
  assert.deepEqual(await p.evaluate(()=>run.plan),{prefer:'ice',ban:'arc'});
});

test('月港防线：双指同时瞄准和发射，松手恢复自动，暂停冻结弹匣与增援',async t=>{
  const p=await open(t,{hasTouch:true,viewport:{width:390,height:800}});
  await p.goto(url+'articles/lunar-watch.html');
  await p.tap('#go');
  await p.evaluate(()=>{run.level=12;run.charge=100});
  await p.waitForFunction(()=>run.units.length>=7&&!document.querySelector('#tide').disabled);
  const client=await p.context().newCDPSession(p);
  const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  const point={x:111,y:350,id:1};
  const box=await p.locator('#tide').boundingBox();
  const action={x:box.x+box.width/2,y:box.y+box.height/2,id:2};
  await touch('touchStart',point);
  await p.waitForFunction(()=>!!manual);
  point.x=170;
  await touch('touchMove',point);
  await p.waitForFunction(()=>manual?.x>155);
  await touch('touchStart',point,action);
  await touch('touchEnd',action);
  await p.waitForFunction(()=>run.charge<100&&manual?.x>155);
  await touch('touchEnd');
  await p.waitForFunction(()=>!manual&&!press);
  await p.tap('#pause');
  const state=()=>p.evaluate(()=>JSON.stringify(run));
  const before=await state();
  await p.setViewportSize({width:720,height:360});
  await p.locator('#resume').waitFor();
  assert.equal(await state(),before);
  await p.tap('#resume');
  await p.waitForFunction(time=>run.time>time,JSON.parse(before).time);
});

test('月港防线：手机从游乐场启动，选卡时退出可接着选，暂停后能返回港口',async t=>{
  const p=await open(t,{hasTouch:true,viewport:{width:375,height:760},reducedMotion:'reduce'});
  await p.goto(url+'games/');
  await p.tap('#arcade h3 a[href="/games/lunar-watch/?play"]');
  const game=p.frameLocator('#stage iframe');
  await game.getByRole('button',{name:'开始守卫'}).tap();
  await game.locator('#speed').tap();
  await game.locator('#pick0').waitFor();
  const initial=await game.locator('.option strong').allTextContents();
  assert.equal(new Set(initial).size,3);
  await game.locator('#redraw').tap();
  const choices=await game.locator('.option strong').allTextContents();
  assert.notDeepEqual(choices,initial);
  await p.tap('#quit');
  assert.equal(await p.getAttribute('.game-tools a[download]','download'),'月港防线.html');
  await p.tap('#play');
  // The iframe's static #go exists before the save has been read and the label populated.
  await game.getByRole('button',{name:'继续守卫'}).waitFor();
  assert.match(await game.locator('#go').innerText(),/继续守卫/);
  await game.locator('#go').tap();
  await game.locator('#pick0').waitFor();
  assert.deepEqual(await game.locator('.option strong').allTextContents(),choices);
  await game.locator('#pick0').tap();
  await game.locator('#pause').tap();
  await game.locator('#exit').tap();
  assert.match(await game.locator('#go').innerText(),/继续守卫/);
  await p.tap('#quit');
  await p.goto(url+'games/?recent');
  assert.deepEqual(await p.locator('#arcade .row:visible h3').allTextContents(),['月港防线']);
});

test('zero: rewind, ride inside a whale, come back and visit all eight ports',async t=>{
  const p=await open(t,{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url);
  await p.tap('#first-light');
  await p.waitForSelector('[data-ready=true]');
  await p.tap('#go');
  assert.equal(await p.getAttribute('#zero','data-time'),'0.55200');
  await p.tap('#board');
  await p.locator('#school nav button').last().tap();
  await p.waitForSelector('#cabin[open]');
  await p.locator('#orbit').press('End');
  assert.equal(await p.inputValue('#orbit'),'360');
  await p.tap('#ride');await p.waitForURL(url+'reef/#deep');await p.goBack();
  await p.waitForSelector('#cabin[open]');
  await p.tap('#disembark');
  await p.waitForFunction(()=>history.state.zeroTrip.branch===-1);
  assert.equal(await p.getAttribute('#zero','data-time'),'0.55200');
  await p.tap('#go');await p.tap('#brush');
  await p.waitForSelector('#ports:not([hidden])');
  const mark=await p.evaluate(()=>history.state.zeroTrip.mark);
  assert.equal(mark.length,49);
  const routes=['lake/','radio/','play/star-rail/','voyage/','games/neon-overpass/','map/#wheel','journal/'];
  for(const [i,path] of routes.entries()){
    if(i===3||i===6)await p.tap('#leg');
    await p.tap('[data-stop="'+i+'"]');
    await p.waitForURL(url+path);
    await p.goBack();
    await p.waitForSelector('[data-ready=true] #ports:not([hidden])');
    const trip=await p.evaluate(()=>history.state.zeroTrip);
    assert.deepEqual(trip.mark,mark);assert.equal(trip.marks,2**(i+1)-1);
    assert.equal(trip.group,Math.floor(i/3));
  }
  await p.tap('[data-stop="7"]');
  await p.waitForSelector('#terminal[open]');
  assert.equal(await p.evaluate(()=>history.state.zeroTrip.marks),255);
  await p.tap('#keep');await p.tap('#restart');await p.tap('#menu');await p.tap('#recall');
  assert.deepEqual(await p.evaluate(()=>history.state.zeroTrip.mark),mark);
  await p.tap('#again');await p.tap('#restore');await p.tap('#menu');await p.tap('#forget');
  assert.equal(await p.evaluate(()=>localStorage.getItem('bubu:zero:chart:1')),null);
});

test('zero: a friend gets only a chosen light and plain text, including without WebGL',async t=>{
  const p=await open(t,{reducedMotion:'reduce'});
  await p.goto(url+'zero/?tracking=omit#send');
  const line='想把银河送给你 <em>✨</em>';
  await p.fill('#line',line);await p.locator('#letter fieldset label').last().click();
  await p.click('#letter button');
  assert.equal(await p.locator('#words').textContent(),line);
  assert.equal(await p.inputValue('#url'),'');
  await p.click('#make');
  const link=await p.inputValue('#url');
  assert.ok(link.startsWith(url+'zero/#light=1.3.'));
  const q=await open(t,{viewport:{width:320,height:568},reducedMotion:'reduce'});
  await q.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...rest){
      return k==='webgl2'?null:get.call(this,k,...rest);
    };
  });
  await q.goto(link);
  await q.waitForSelector('#gifted:visible');
  assert.equal(await q.getAttribute('#zero','data-edition'),'ink');
  assert.equal(await q.locator('#gifted span').textContent(),line);
  assert.equal(await q.locator('#gifted em').count(),0);
  await q.keyboard.press('End');await q.keyboard.press('Enter');
  await q.waitForSelector('#ports:not([hidden])');
  await q.goto('about:blank');
  await q.goto(url+'zero/#light=bad');
  await q.waitForSelector('[data-ready=true]');
  assert.equal(await q.isVisible('#gifted'),false);
  await q.click('#skip');assert.equal(await q.locator('#ports a:visible').count(),3);
});
