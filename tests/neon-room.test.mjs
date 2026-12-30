import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'

test('霓虹超车的每日入口保留挑战标记，全屏尊重当前方向',async()=>{
  const source=readFileSync(new URL('../src/game-room.ts',import.meta.url),'utf8')
  let frame,locks=0,entered=false,focused
  const href='/articles/neon-overpass.html'
  const stage={
    querySelector:()=>frame,append:f=>{frame=f},classList:{add(){},remove(){}},
    async requestFullscreen(){entered=true}
  }
  const button=id=>({focus(){focused=id}})
  const nodes={stage,controls:{},daily:button('daily'),play:button('play'),full:{},quit:button('quit'),poster:{}}
  const document={
    getElementById:id=>nodes[id],fullscreenEnabled:true,
    querySelector:()=>({dataset:{game:href},textContent:'霓虹超车'}),
    createElement:()=>({focus(){},remove(){frame=null}}),
    querySelectorAll:()=>[],addEventListener(){}
  }
  runInNewContext(stripTypeScriptTypes(source),{
    document,addEventListener(){},location:{search:''},URLSearchParams,
    screen:{orientation:{async lock(){locks++}}}
  })
  const event={preventDefault(){}}
  nodes.daily.onclick(event)
  assert.equal(focused,'quit')
  assert.equal(frame.src,href+'#daily')
  await nodes.full.onclick()
  assert.ok(entered)
  assert.equal(locks,0)
  nodes.quit.onclick()
  assert.equal(focused,'daily')
  nodes.play.onclick(event)
  assert.equal(frame.src,href)
  nodes.quit.onclick()
  assert.equal(focused,'play')
})

const routes=JSON.parse(readFileSync(new URL('../src/assets/neon-stops.json',import.meta.url),'utf8'))
function routeRoom(records={}){
  const source=readFileSync(new URL('../src/game-room.ts',import.meta.url),'utf8')
  const node=dataset=>({dataset,style:{},setAttribute(k,v){this[k]=v}})
  const names=['stage','controls','play','quit','daily','full','poster','neon-card','neon-stamp','neon-count','neon-atlas','neon-action','neon-name','neon-trial','neon-status','neon-seal','neon-seals','neon-seal-count','neon-seal-tip','neon-star-goal','neon-star-total','neon-lap','neon-lap-score','neon-lap-split','neon-ticket-open','neon-tour']
  const nodes=Object.fromEntries(names.map(key=>[key,{...node({}),focus(){},classList:{add(){},remove(){}}}]))
  nodes['neon-card']=Object.assign(new EventTarget(),nodes['neon-card'])
  const stops=routes.map(({name,...data})=>{
    const label=node({})
    return {...node({stop:name,...data}),querySelector:()=>label}
  })
  const scores=['record','coins','bestCombo','runs','bosses'].map(score=>node({score}))
  const handlers={}
  let reads=0,frame
  nodes.stage.querySelector=()=>frame
  nodes.stage.append=f=>{frame=f}
  const href='/articles/neon-overpass.html'
  const document={
    getElementById:key=>nodes[key],
    querySelector:()=>node({game:href}),
    querySelectorAll:sel=>sel==='[data-score]'?scores:sel==='[data-stop]'?stops:[],
    createElement:()=>({remove(){frame=null}}),addEventListener(){}
  }
  runInNewContext(stripTypeScriptTypes(source),{
    document,Event,screen:{},location:{search:''},URLSearchParams,addEventListener:(k,h)=>handlers[k]=h,
    localStorage:{getItem(k){reads++;return records[k]??null}}
  })
  return {document,nodes,stops,scores,reads:()=>reads,url:()=>frame?.src,storage:handlers.storage,card:nodes['neon-card']}
}
test('旅行地图按最长单局解锁，每次刷新仅读主备档各一次',()=>{
  const key='neon-overpass-1'
  const records={
    [key]:JSON.stringify({bestTime:90,record:998,best_sweep:5}),
    [key+'-backup']:JSON.stringify({bestTime:180,record:274,best_break:4})
  }
  const {stops,card,nodes,reads,scores,url,storage}=routeRoom(records)
  assert.equal(reads(),2)
  assert.equal(scores[0].textContent,'998')
  assert.equal(nodes['neon-count'].textContent,'本机已收录 3 / 5')
  assert.equal(nodes['neon-name'].textContent,'赤砂废土')
  assert.ok(nodes['neon-trial'].textContent.includes('击破精英 4/7'))
  assert.equal(card.href,'/articles/neon-overpass.html#album-3')
  stops[1].onclick()
  assert.ok(nodes['neon-trial'].textContent.includes('已解锁涂装「潮汐青」'))
  storage({key:'neon-overpass-1-run'})
  assert.equal(reads(),2)
  card.onclick({preventDefault(){}})
  assert.equal(url(),'/articles/neon-overpass.html#album-2')
  nodes.quit.onclick()
  assert.equal(reads(),4)
  stops[4].onclick()
  assert.ok(nodes['neon-status'].textContent.includes('还差 180 秒'))
  assert.equal(card.href,'/articles/neon-overpass.html')
  assert.equal(stops[4].dataset.visited,'false')
  assert.equal(stops.filter(s=>s['aria-pressed']==='true').length,1)
  records[key]=JSON.stringify({bestTime:270})
  storage({key})
  assert.equal(stops[3].dataset.visited,'true')
  assert.equal(card.href,'/articles/neon-overpass.html#album-4')
  assert.equal(nodes['neon-atlas'].style.transform,'translate(-50%,-60%)')
  records[key]=JSON.stringify({bestTime:360})
  storage({key})
  assert.equal(card.href,'/articles/neon-overpass.html#album-5')
})
test('空档、损坏数据、未来存档和越界战绩均不假解锁',()=>{
  const slot='neon-overpass-1'
  for(const src of [undefined,'{','null','{"schema":5,"bestTime":300}','{"bestTime":1e13}','{"bestTime":"460"}']){
    const {stops,card}=routeRoom({[slot]:src})
    assert.equal(stops.filter(b=>b.dataset.visited==='true').length,1)
    assert.equal(card.href,'/articles/neon-overpass.html#album-1')
  }
})

test('五城金印逐站合并，保留切站焦点，只有集齐才显示黑金解锁',()=>{
  const key='neon-overpass-1'
  const records={
    [key]:JSON.stringify({bestTime:390,cleanStop0:1,cleanStop1:1,bestClean:6}),
    [key+'-backup']:JSON.stringify({cleanStop1:1,cleanStop3:1,bestClean:3})
  }
  const {stops,card,nodes,reads,storage}=routeRoom(records)
  const total=nodes['neon-seal-count'],tip=nodes['neon-seal-tip']
  assert.equal(total.textContent,'金印 3 / 5')
  assert.ok(tip.textContent.includes('下一枚在赤砂废土'))
  assert.equal(nodes['neon-seal'].hidden,true)
  assert.deepEqual(stops.map(b=>b.dataset.sealed),['true','true','false','true','false'])
  stops[3].onclick()
  assert.match(stops[3]['aria-label'],/无伤金印/)
  assert.match(nodes['neon-status'].textContent,/无伤金印/)
  assert.equal(nodes['neon-seal'].hidden,false)
  assert.equal(nodes['neon-seals'].style.transform,'translateX(-60%)')
  records[key+'-backup']=JSON.stringify({cleanStop2:1,cleanStop3:1,cleanStop4:1,bestClean:5})
  storage({key:key+'-backup'})
  assert.equal(reads(),4)
  assert.equal(card.href,'/articles/neon-overpass.html#album-4')
  assert.equal(total.textContent,'金印 5 / 5 · 已解锁')
  assert.match(tip.textContent,/车库选用黑金涂装。最长无伤连胜 6 段/)
  delete records[key]
  delete records[key+'-backup']
  storage({key:null})
  assert.equal(total.textContent,'金印 0 / 5')
  assert.ok(nodes['neon-seal'].hidden)
  assert.ok(stops.every(b=>b.dataset.sealed==='false'))
  assert.equal(reads(),6)
})
test('长里程、连胜与非法值均不代替金印',()=>{
  const key='neon-overpass-1'
  const records={bestTime:999,bestClean:5,cleanStop0:'1',cleanStop1:-1,cleanStop2:1e13,cleanStop3:.5,cleanStop4:true}
  const {nodes,stops}=routeRoom({[key]:JSON.stringify(records)})
  assert.equal(nodes['neon-seal-count'].textContent,'金印 0 / 5')
  assert.ok(stops.every(b=>b.dataset.visited==='true'&&b.dataset.sealed==='false'))
})

test('未来版本的主档不会借旧备份显示游戏中不可用的涂装',()=>{
  const key='neon-overpass-1'
  const {nodes}=routeRoom({[key]:'{"schema":2}',[key+'-backup']:'{"cleanStop2":1,"bestTime":180}'})
  assert.equal(nodes['neon-seal-count'].textContent,'金印 0 / 5')
  assert.equal(nodes['neon-count'].textContent,'本机已收录 1 / 5')
})
test('主备档所有 1024 种金印组合与五站显示一致',()=>{
  const key='neon-overpass-1',records={}
  const {stops,nodes,storage,reads}=routeRoom(records)
  const copy=bits=>JSON.stringify({bestTime:360,...Object.fromEntries(routes.map((r,i)=>['cleanStop'+i,(bits>>i)&1]))})
  for(let a=0;a<32;a++)for(let b=0;b<32;b++){
    records[key]=copy(a)
    records[key+'-backup']=copy(b)
    storage({key})
    const sum=(a|b).toString(2).replaceAll('0','').length
    assert.equal(nodes['neon-seal-count'].textContent,'金印 '+sum+' / 5'+(sum===5?' · 已解锁':''))
    stops.forEach((s,i)=>{
      const earned=Boolean((a|b)&(1<<i))
      assert.equal(s.dataset.sealed,String(earned))
      s.onclick()
      assert.equal(nodes['neon-seal'].hidden,!earned)
    })
  }
  assert.equal(reads(),2050)
})

import {chooseCar,installPrint} from '../src/neon-print-ui.js'
test('旅程海报只用并档后的真实成绩，预览站不标已抵达，装车不能越过解锁线',()=>{
  const key='neon-overpass-1'
  const records={
    [key]:JSON.stringify({record:106,bestTime:140,bestMeters:666,coins:181,bestBoxes:3,cleanStop0:1}),
    [key+'-backup']:JSON.stringify({record:91,bestMeters:710,bestCombo:159,best_sweep:5,cleanStop1:1})
  }
  const {stops,card,reads}=routeRoom(records)
  const current=()=>JSON.parse(card.dataset.trip)
  const first=current()
  assert.equal(first.index,1)
  assert.equal(first.score,106)
  assert.equal(first.meters,710)
  assert.equal(first.combo,159)
  assert.deepEqual(first.marks,[true,true,false,false,false])
  assert.equal(chooseCar(first,5).carY,0)
  assert.equal(chooseCar(first,6).carY,0)
  assert.deepEqual(chooseCar(first,1),{carX:704,carY:308})
  stops[4].onclick()
  assert.ok(!current().visited)
  assert.equal(current().index,4)
  assert.equal(reads(),2)
})

test('本机海报预览只响应主动操作，退出后丢弃迟到的图片并释放临时链接',async()=>{
  const {card}=routeRoom()
  let close,draws=0,imports=0
  const element=()=>({hidden:true,setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}})
  const nodes={poster:element(),'neon-card':card,'neon-ticket-open':element()}
  for(const name of ['dialog','canvas','close','open','save','share','note','title','art'])nodes['neon-print-'+name]=element()
  const preview=nodes['neon-print-canvas']
  const dialog=nodes['neon-print-dialog']
  const download=nodes['neon-print-save']
  dialog.showModal=()=>{dialog.open=true}
  dialog.close=()=>{dialog.open=false;close()}
  dialog.addEventListener=(event,fn)=>{if(event==='close')close=fn}
  const paint=()=>{}
  const ctx=new Proxy({createLinearGradient:()=>ctx,drawImage:()=>draws++},{get:(obj,k)=>obj[k]??paint})
  preview.getContext=()=>ctx
  preview.toBlob=cb=>cb(new Blob(['local']))
  const image={decode:async()=>{}}
  nodes['neon-atlas']=nodes['neon-seals']=image
  installPrint({getElementById:id=>nodes[id],importNode(){imports++;return {querySelector:()=>image}}})
  assert.equal(imports,0)
  const pending=nodes.poster.onclick()
  nodes['neon-print-close'].onclick()
  await pending
  assert.equal(draws,0)
  assert.ok(download.hidden)
  await nodes['neon-print-open'].onclick()
  assert.ok(draws>0)
  assert.deepEqual([preview.width,preview.height],[1080,1350])
  assert.match(download.download,/落日高架-旅程海报/)
  assert.ok(!download.hidden&&download.href.startsWith('blob:'))
  dialog.close()
  assert.ok(download.hidden&&preview.hidden&&!download.href)
  assert.deepEqual([preview.width,preview.height],[1,1])
  await nodes['neon-ticket-open'].onclick()
  assert.ok(!dialog.open)
  card.lapEntries=[firstLap]
  const ticket=nodes['neon-ticket-open'].onclick()
  card.lapEntries=[]
  await ticket
  assert.ok(!download.hidden)
  assert.equal(download.download,'霓虹超车-五城首圈-11-500000.png')
  assert.deepEqual([preview.width,preview.height],[1080,1440])
  assert.match(preview['aria-label'],/赤砂废土 120000 分/)
  dialog.close()
  assert.ok(download.hidden&&preview.hidden&&!download.href)
  image.decode=async()=>{throw Error('offline')}
  await nodes.poster.onclick()
  assert.ok(download.hidden)
  assert.match(nodes['neon-print-note'].textContent,/重试/)
})

import {personalStars,editionLabel} from '../src/assets/neon-print.js'
test('星环海报按游戏的主备档规则合并，非法高值不覆盖有效记录',()=>{
  const key='neon-overpass-1',records={}
  const {storage,card}=routeRoom(records)
  records[key]=JSON.stringify({bestTime:450,best_perfect:16,best_echo:6,best_break:16,best_sweep:16,best_weak:2,bestOrbitStars:78})
  for(const value of [undefined,-1,1,'3',2,3]){
    records[key+'-backup']=JSON.stringify({bestOrbitStars:value})
    storage({key})
    const {progress,index}=JSON.parse(card.dataset.trip)
    assert.equal(index,4)
    const stars=personalStars(progress)
    const n=value===2||value===3?value:1
    assert.deepEqual(stars,[3,3,3,3,n])
    assert.ok(editionLabel(stars,index).startsWith(['','赤铜版','流银版','满星典藏版'][n]))
  }
})

import {installChart} from '../src/neon-print-ui.js'
test('图集在存档之前或之后加载都显示星级，切站保留无伤印，更新不额外读档',()=>{
  for(const early of [true,false]){
    const slot='neon-overpass-1'
    const data={bestTime:359,cleanStop0:1,best_perfect:16,best_sweep:7,best_break:12}
    const records={[slot]:JSON.stringify(data)}
    const {stops,nodes,storage,document,card,reads}=routeRoom(records)
    const detail=nodes['neon-star-goal'],total=nodes['neon-star-total']
    if(early)delete card.dataset.trip
    installChart(document)
    if(early){assert.equal(total.textContent,undefined);stops[3].onclick()}
    assert.equal(total.textContent,'★ 6 / 15')
    assert.match(detail.textContent,/换列过门.*赤铜版/)
    assert.deepEqual(stops.map(b=>b.querySelector('span').dataset.stars),['★★★','★☆☆','★★☆','☆☆☆','☆☆☆'])
    assert.match(stops[0]['aria-label'],/无伤金印，3 星/)
    stops[1].onclick()
    assert.match(detail.textContent,/快速四杀 7\/12.*二星获流银版/)
    stops[2].onclick()
    assert.match(detail.textContent,/击破精英 12\/16.*三星获鎏金版/)
    stops[4].onclick()
    assert.ok(detail.hidden)
    assert.equal(reads(),2)
    records[slot+'-backup']=JSON.stringify({bestTime:450,best_sweep:16,best_break:16,best_echo:6,best_weak:2,bestOrbitStars:2})
    storage({key:slot+'-backup'})
    assert.ok(!detail.hidden)
    assert.match(detail.textContent,/速破星环主宰/)
    assert.equal(total.textContent,'★ 14 / 15')
    records[slot]=JSON.stringify({...data,best_weak:2,bestOrbitStars:3})
    storage({key:slot})
    assert.equal(total.textContent,'★ 15 / 15')
    assert.match(detail.textContent,/已解锁典藏版/)
    assert.equal(reads(),6)
  }
})

import {roomTour} from '../src/neon-print-ui.js'
const firstLap={seed:11,startCoins:0,kills:2011,guards:5,opening:'',splits:[20000,40000,80000,170000,290000,390000,500000]}
test('车票与游戏选同一趟，换站看单站得分，只点战报追分时加载游戏',()=>{
  const slot='neon-overpass-1'
  const better={...firstLap,startCoins:180,seed:77,splits:[0,0,60000,160000,270000,390000,510000]}
  for(const order of [false,true]){
    const entries=[{tour:firstLap,bestTime:452,coins:1000},{tour:better}]
    if(order)entries.reverse()
    const raw={[slot]:JSON.stringify(entries[0]),[slot+'-backup']:JSON.stringify(entries[1])}
    const {document,nodes,stops,reads,url,storage,card}=routeRoom(raw)
    installChart(document)
    assert.deepEqual(roomTour(card),better)
    assert.ok(!nodes['neon-lap'].hidden)
    assert.equal(nodes['neon-lap-score'].textContent,'510,000 分')
    assert.equal(nodes['neon-lap-split'].textContent,'星环轨道 120,000 分 · 起步 极光 · 地图 77')
    stops[0].onclick()
    assert.match(nodes['neon-lap-split'].textContent,/落日高架 60,000 分/)
    assert.equal(reads(),2)
    assert.equal(url(),undefined)
    nodes['neon-tour'].onclick({preventDefault(){}})
    assert.equal(url(),'/articles/neon-overpass.html#tour')
    nodes.quit.onclick()
    raw[slot]=JSON.stringify({schema:2})
    storage({key:slot})
    assert.ok(nodes['neon-lap'].hidden)
    assert.equal(nodes['neon-lap-score'].textContent,'')
    nodes['neon-tour'].onclick({preventDefault(){}})
    assert.equal(url(),undefined)
  }
})
test('旧档与坏数据无虚构车票，相同总分保持主档、不复制多余字段',()=>{
  const slot='neon-overpass-1'
  for(const patch of [{seed:-1},{guards:6},{opening:'rain'},{splits:[1,2,3]},{splits:[1,2,4,3,5,6,7]},{splits:[null,2,3,4,5,6,7]}]){
    const {document,nodes,card}=routeRoom({[slot]:JSON.stringify({bestTime:999,tour:{...firstLap,...patch}})})
    installChart(document)
    assert.equal(roomTour(card),undefined)
    assert.ok(nodes['neon-lap'].hidden)
  }
  assert.deepEqual(roomTour({lapEntries:[{...firstLap,extra:1},{...firstLap,seed:29}]}),firstLap)
})

test('无尽暂存只查询键，点击才进游戏；删除主副本后收起并把焦点交还主入口',()=>{
  const source=readFileSync(new URL('../src/game-room.ts',import.meta.url),'utf8')
  const href='/articles/neon-overpass.html',key='neon-overpass-1-run-017'
  let frame,focused,reads=0
  const localStorage={getItem(k){if(k.startsWith(key))reads++;return null}}
  const launch=id=>({focus(){focused=id}})
  const nodes={stage:{querySelector:()=>frame,append(f){frame=f},classList:{add(){},remove(){}}},
    'neon-return':{},'neon-resume':launch('resume'),'neon-exit':{},daily:launch('daily'),
    play:launch('play'),full:{},quit:launch('quit'),poster:{},controls:{}}
  const handlers={}
  const document={getElementById:id=>nodes[id],querySelector:()=>({dataset:{game:href}}),
    querySelectorAll:()=>[],addEventListener(){},createElement:()=>({remove(){frame=null}})}
  runInNewContext(stripTypeScriptTypes(source),{document,localStorage,location:{search:''},
    URLSearchParams,screen:{},addEventListener(k,f){handlers[k]=f}})
  assert.equal(nodes['neon-return'].hidden,true)
  localStorage[key]='candidate'
  handlers.storage({key,newValue:'candidate'})
  assert.equal(nodes['neon-return'].hidden,false)
  assert.equal(frame,undefined)
  nodes['neon-resume'].onclick({preventDefault(){}})
  assert.equal(frame.src,href+'#resume')
  delete localStorage[key]
  localStorage[key+'-previous']='backup'
  handlers.storage({key,newValue:null})
  assert.equal(nodes['neon-return'].hidden,false)
  delete localStorage[key+'-previous']
  nodes.quit.onclick()
  assert.equal(nodes['neon-return'].hidden,true)
  assert.equal(focused,'play')
  assert.equal(reads,0)
})
