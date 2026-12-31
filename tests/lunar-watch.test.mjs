import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {readHtmlPost} from '../src/html-posts.mjs';
import {destination} from '../src/kinds.mjs';

const file='public/articles/lunar-watch.html';
const html=readFileSync(file,'utf8');
const engine=html.match(/<script id="simulation">([\s\S]+?)<\/script>/)[1];
const {newRun,schedule,tick,offer,spawn,applyMod,hit,blast,need}=runInNewContext(
  engine+';({newRun,schedule,tick,offer,spawn,applyMod,hit,blast,need})'
);
const fresh=()=>newRun(0,[0,0,0],345);
const noop=()=>{};

test('月港防线直接用可下载的单文件发布，游戏室走独立地址',()=>{
  const game=readHtmlPost(file);
  assert.equal(game.kind,'game');
  assert.equal(destination(game),'/games/lunar-watch/');
  assert.ok(readFileSync('public'+game.cover).length>1000);
  assert.doesNotMatch(html,/<(?:img|script|audio)\s+[^>]*src=|\bfetch\s*\(/i);
});

test('集火有伤害加成，一只僵尸只结算一次；首领蓄力可打断',()=>{
  const s=fresh(),z=spawn(s,'walker',120);
  s.focus=z.id;
  hit(s,z,20,noop);
  assert.equal(z.hp,z.max-25);
  hit(s,z,100,noop);hit(s,z,100,noop);
  assert.equal(s.kills,1);assert.equal(s.focus,0);
  const boss=spawn(s,'boss',210);
  boss.rage=.01;s.charge=100;
  blast(s,noop);
  assert.equal(s.charge,0);
  assert.equal(boss.rage,5);
  const after=boss.hp;
  blast(s,noop);
  assert.equal(boss.hp,after);
  tick(s,1/60);
  assert.equal(s.hp,s.max);
  boss.stun=0;boss.rage=.01;
  tick(s,1/60);
  assert.equal(s.hp,s.max-12);
});

test('只有配对的强化可触发组合，选卡暂停世界，刷新消耗次数且不重复计级',()=>{
  const s=fresh();
  schedule(s);
  s.rank.arc=s.rank.ice=1;
  s.xp=need(s);tick(s,1/60);
  assert.equal(s.pick[0],'nova');
  assert.equal(s.pick.length,3);assert.equal(new Set(s.pick).size,3);
  const paused=JSON.stringify(s);
  tick(s,1/60);applyMod(s,'flare');
  assert.equal(JSON.stringify(s),paused);
  offer(s,true);
  assert.equal(s.reroll,1);assert.ok(s.pick.includes('nova'));
  applyMod(s,'nova');applyMod(s,'nova');
  assert.equal(s.rank.nova,1);
  offer(s);
  assert.ok(!s.pick.includes('nova'));
});

function play(s,upgrade=true,roundTrip=false){
  const seen=new Set();
  schedule(s);
  for(let frame=0;frame<18000&&s.status==='live';frame++){
    if(s.pick.length){
      if(roundTrip)s=JSON.parse(JSON.stringify(s));
      if(upgrade)applyMod(s,s.pick[0]);
      else s.pick=[];
    }
    if(upgrade&&s.charge===100&&s.units.length>6)blast(s,noop);
    tick(s,1/60);
    if(s.units.some(u=>u.kind==='boss'))seen.add('boss');
    seen.add(s.wave);
  }
  return {s,seen};
}
test('四处港区都能打完六波，经过存取档的战斗结果相同',()=>{
  for(let zone=0;zone<4;zone++){
    const create=()=>newRun(zone,[zone,zone,zone],77);
    const {s,seen}=play(create());
    assert.equal(s.status,'win',String(zone));
    assert.equal(seen.size,7);
    assert.equal(s.units.length,0);
    assert.equal(s.queue.length,0);
    assert.equal(JSON.stringify(play(create(),true,true).s),JSON.stringify(s));
    assert.equal(s.kills,s.id);
  }
});
test('失守后不再计时或开火',()=>{
  const {s}=play(fresh(),false);
  assert.equal(s.status,'loss');assert.equal(s.hp,0);
  const finished=JSON.stringify(s);
  tick(s,1/60);blast(s,noop);
  assert.equal(JSON.stringify(s),finished);
});

test('增援跟战斗时间走，出怪顺序与火力、抽卡次数独立',()=>{
  const start=power=>{
    const s=newRun(0,[power,0,0],20261231);
    schedule(s);
    return s;
  };
  const slow=start(0),fast=start(4);
  const spawns=[[],[]];
  for(let frame=1;frame<=60*35;frame++){
    for(const [i,s] of [slow,fast].entries()){
      if(s.pick.length)applyMod(s,s.pick[0]);
      // Capture the scheduled entry even if a shot kills it on its spawn frame.
      const before=s.id,arrival=s.queue[0];
      tick(s,1/60);
      if(s.id>before)spawns[i].push([frame,s.id,arrival.kind,arrival.x,arrival.pace]);
    }
    assert.equal(slow.wave,fast.wave,'wave on frame '+frame);
    assert.equal(slow.id,fast.id,'spawn count on frame '+frame);
    if(frame===600){
      assert.ok(slow.level<fast.level);
      assert.ok(slow.units.length>fast.units.length);
    }
  }
  assert.deepEqual(spawns[0],spawns[1]);
  assert.ok(slow.wave>=3);
});
test('残敌和精英跨波保留，满级后仍可失守，最后一波清场才获胜',()=>{
  const s=fresh();
  schedule(s);
  const tank=spawn(s,'tank',160);
  tank.hp=69;tank.chill=50;s.fire=100;
  s.level=12;s.xp=100;
  for(let i=0;i<60*15&&s.wave===1;i++)tick(s,1/60);
  assert.equal(s.wave,2);assert.equal(s.level,12);assert.equal(s.pick.length,0);
  assert.equal(tank.hp,69);assert.ok(s.units.includes(tank)&&tank.chill>0);
  assert.ok(s.units.some(u=>u.kind==='walker'));
  for(let i=0;i<60*25;i++)tick(s,1/60);
  assert.equal(s.status,'loss');
  const last=fresh();
  last.wave=6;last.level=12;last.time=95;
  last.queue=[{at:.04,kind:'boss',x:210}];
  tick(last,1/60);assert.equal(last.status,'live');
  tick(last,1/60);tick(last,1/60);
  assert.equal(last.units[0].kind,'boss');
  hit(last,last.units[0],1e6,noop);
  tick(last,1/60);
  assert.equal(last.status,'win');assert.equal(last.pick.length,0);
});

test('主弹实际飞行，空匣后停止主炮，冰电僚机继续工作，换弹状态能续玩',()=>{
  const s=fresh(),events=[],record=(k,...a)=>events.push([k,...a]);
  const boss=spawn(s,'boss',210);
  s.ammo=1;
  tick(s,1/60,record);
  assert.equal(boss.hp,boss.max);assert.equal(s.rounds.length,1);
  assert.equal(s.ammo,0);assert.ok(s.reload>0);
  s.rank.arc=s.rank.bot=s.rank.ice=1;
  const next=JSON.parse(JSON.stringify(s));
  for(let i=0;i<34;i++){tick(s,1/60,record);tick(next,1/60)}
  assert.equal(JSON.stringify(s),JSON.stringify(next));
  assert.equal(events.filter(e=>e[0]==='shot').length,1);
  for(const k of ['arc','laser','burst','hit'])assert.ok(events.some(e=>e[0]===k),k);
  assert.ok(boss.hp<boss.max);
  for(let i=0;i<50;i++)tick(s,1/60,record);
  assert.ok(s.ammo>0&&s.reload===0);
  assert.ok(events.filter(e=>e[0]==='shot').length>1);
});
test('并联横向齐射与连发的发射点和时刻不同，手动控枪松开后自动转向',()=>{
  const s=fresh(),shots=[],log=(k,x,y,tx,ty)=>{if(k==='shot')shots.push([s.time,x,y,tx,ty])};
  spawn(s,'boss',350);s.rank.split=2;s.rank.burst=1;
  tick(s,1/60,log,{x:70,y:230});
  assert.equal(shots.length,3);
  assert.equal(new Set(shots.map(e=>e[1])).size,3);
  assert.ok(s.rounds.every(r=>r.vx<0));
  for(let i=0;i<9;i++)tick(s,1/60,log);
  assert.equal(shots.length,6);assert.ok(shots[3][0]>shots[0][0]);
  assert.ok(s.rounds.some(r=>r.vx>0));
  assert.equal(s.ammo,11);
});
test('穿透、弹射和分裂只伤害合法目标，次级弹不会无限派生',()=>{
  for(const mode of ['through','bounce','shard']){
    const s=fresh();
    s.rank[mode]=1;
    const first=spawn(s,'tank',210);first.y=400;
    const other=spawn(s,'tank',mode==='through'?210:290);other.y=310;
    tick(s,1/60);s.fire=100;
    for(let i=0;i<42;i++)tick(s,1/60);
    assert.ok(first.hp<first.max&&other.hp<other.max,mode);
    assert.equal(s.rounds.length,0);
  }
});

test('强化池有前置、互斥和副技能槽限制，已装配的技能继续可升',()=>{
  const {allowed}=runInNewContext(engine+';({allowed})');
  const s=fresh(),p=s.rank;
  for(const k of ['shard','bounce','burst','nova','swarm','flare'])assert.equal(allowed(s,k),false,k);
  p.through=p.speed=p.split=1;
  for(const k of ['shard','bounce','burst'])assert.equal(allowed(s,k),true,k);
  p.bounce=1;
  assert.equal(allowed(s,'shard'),false);
  p.bounce=0;p.shard=1;
  assert.equal(allowed(s,'bounce'),false);
  p.bot=p.ice=1;
  assert.equal(allowed(s,'arc'),false);
  assert.equal(allowed(s,'ice'),true);assert.equal(allowed(s,'bot'),true);
  assert.ok(allowed(s,'swarm'));
  p.bot=3;
  assert.equal(allowed(s,'bot'),false);
  for(let i=0;i<80;i++){
    offer(s);
    assert.equal(s.pick.length,3);assert.equal(new Set(s.pick).size,3);
    assert.ok(s.pick.includes('swarm'));
    for(const k of ['nova','bot','bounce','arc','flare'])assert.ok(!s.pick.includes(k),k);
  }
});
test('新局持续十一轮可升级，选卡保存不重抽，重抽耗尽仍保持原顺序',()=>{
  for(let i=0;i<75;i++){
    const s=newRun(0,[0,0,0],779+i);
    for(let j=0;j<11;j++){
      offer(s);
      if(j<=1)offer(s,true);
      assert.equal(new Set(s.pick).size,3);
      const copy=JSON.parse(JSON.stringify(s));
      if(j>1){offer(s,true);assert.equal(JSON.stringify(s),JSON.stringify(copy))}
      const choice=s.pick[i%3];
      applyMod(s,choice);applyMod(copy,choice);
      assert.equal(JSON.stringify(s),JSON.stringify(copy));
      assert.ok(['arc','ice','bot'].filter(k=>s.rank[k]).length<=2);
    }
  }
});

test('重装减免普通子弹，穿甲可破防，飞行避开地爆但怕电，治疗者只救存活友军',()=>{
  const s=fresh();
  const tank=spawn(s,'tank',120),wing=spawn(s,'wing',245);
  hit(s,tank,20,noop);
  assert.equal(tank.max-tank.hp,13);
  s.rank.through=1;
  hit(s,tank,20,noop);
  assert.equal(tank.max-tank.hp,33);
  hit(s,wing,25,noop,'#fff','bomb');
  assert.equal(wing.hp,wing.max);
  hit(s,wing,20,noop,'#fff','arc');
  assert.equal(wing.max-wing.hp,30);
  const medic=spawn(s,'medic',170),fallen=spawn(s,'walker',175);
  fallen.hp=0;
  const hp=tank.hp;
  s.fire=20;medic.cure=.001;
  tick(s,1/60);
  assert.ok(tank.hp>hp&&tank.hp<=tank.max);
  assert.equal(fallen.hp,0);
});
test('精英试炼只发精英与首领，经验与潮汐充能足够支撑多次升级',()=>{
  const s=newRun(3,[3,3,3],17);
  for(let w=1;w<=6;w++){
    s.wave=w;s.queue=[];schedule(s);
    assert.ok(s.queue.every(e=>e.kind!=='walker'&&e.at<(w===6?18:14)));
    assert.equal(s.queue.filter(e=>e.kind==='boss').length,Number(w===6));
  }
  const u=spawn(s,'rush',210);
  assert.ok(u.elite);
  hit(s,u,1000,noop);
  assert.ok(s.xp>=3&&s.charge>=35);
});

test('累计研发开启偏好与禁用，旧局快照不变，禁用项和关联技能都不会抽到',()=>{
  const settings={prefer:'arc',ban:'bot'};
  const locked=newRun(0,[0,0,0],3,settings);
  const one=newRun(0,[0,1,0],3,settings);
  assert.equal(locked.plan.prefer,'');assert.equal(locked.plan.ban,'');
  assert.equal(one.plan.prefer,'arc');assert.equal(one.plan.ban,'');
  const ready=newRun(0,[1,1,1],5,settings);
  settings.prefer='ice';settings.ban='arc';
  assert.equal(ready.plan.prefer,'arc');assert.equal(ready.plan.ban,'bot');
  let normal=0,weighted=0;
  for(let i=0;i<300;i++){
    const seed=(i*7919)>>>0;
    const a=newRun(0,[1,1,1],seed),b=newRun(0,[1,1,1],seed,{prefer:'arc'});
    offer(a);offer(b);
    if(a.pick.includes('arc'))normal++;
    if(b.pick.includes('arc'))weighted++;
    const c=newRun(0,[1,1,1],seed,settings);
    for(let j=0;j<11;j++){
      offer(c);
      assert.equal(c.pick.length,3);
      assert.ok(!c.pick.includes('arc')&&!c.pick.includes('nova'));
      applyMod(c,c.pick[j%3]);
    }
  }
  assert.ok(weighted>normal*1.3);
});
test('结算只记有效伤害，通关、半血与满血按上限分档，失败不发通关奖励',()=>{
  const {payout}=runInNewContext(engine+';({payout})');
  const s=fresh(),z=spawn(s,'walker',120);
  hit(s,z,18,noop);hit(s,z,10000,noop,'#fff','bot');hit(s,z,50,noop);
  assert.equal(s.damage.core,18);assert.equal(s.damage.bot,z.max-18);
  assert.equal(Object.values(s.damage).reduce((a,b)=>a+b,0),z.max);
  s.kills=15;s.max=135;
  for(const [hp,stars,bonus] of [[0,0,0],[1,1,0],[67,1,0],[68,2,10],[134,2,10],[135,3,25]]){
    s.hp=hp;s.status=hp?'win':'loss';
    const prize=payout(s);
    assert.equal(prize.stars,stars);
    assert.equal(prize.bonus,bonus);
    assert.equal(prize.reward,3+(hp?30:0)+bonus);
  }
});

test('最后一发触发连发后敌人全部消失，空场照常换弹，不积攒追击弹',()=>{
  const s=fresh();
  s.ammo=1;s.rank.burst=2;
  spawn(s,'walker',200);
  tick(s,1/60);
  assert.equal(s.ammo,0);assert.equal(s.salvo,2);
  s.charge=100;blast(s,noop);
  assert.equal(s.units.length,0);
  tick(s,1/60);
  assert.equal(s.salvo,0);assert.ok(s.reload>0);
  for(let i=0;i<90;i++)tick(s,1/60);
  assert.equal(s.reload,0);assert.equal(s.ammo,12);
});
test('换弹时升级弹匣保留当前进度，完成后补足新弹量',()=>{
  const s=fresh();
  s.ammo=0;s.reload=.52;s.rank.core=1;s.pick=['mag'];
  applyMod(s,'mag');
  assert.ok(Math.abs(s.reload-.43)<1e-9);assert.equal(s.ammo,0);
  for(let i=0;i<27;i++)tick(s,1/60);
  assert.equal(s.ammo,16);
});

test('选卡提示遵守禁用、剩余副槽、互斥和最后一次升级限制',()=>{
  const {followUp}=runInNewContext(engine+';({followUp})');
  const s=newRun(0,[1,1,1],36);
  assert.match(followUp(s,'arc'),/冰彗星/);
  s.rank.bot=1;
  assert.equal(followUp(s,'arc'),'');
  s.rank.bot=0;s.rank.ice=1;
  assert.match(followUp(s,'arc'),/下次升级可选 · 超导风暴/);
  s.plan.ban='bot';
  assert.match(followUp(s,'split'),/星砂弹/);
  s.rank.through=s.rank.bounce=1;
  assert.doesNotMatch(followUp(s,'split'),/星砂弹|蜂鸟僚机/);
  s.level=12;assert.equal(followUp(s,'arc'),'');
});
test('精英和控制状态跨波保留，首领召唤不改下一波的预定出怪',()=>{
  const s=newRun(3,[0,0,0],321);
  s.clock=10.99;
  const elite=spawn(s,'tank',230);
  elite.stun=1;elite.chill=2;elite.hp=50;elite.y=199;
  tick(s,1/60);
  assert.equal(s.wave,2);
  assert.ok(elite.elite&&s.units.includes(elite));
  assert.equal(elite.hp,50);assert.equal(elite.y,199);
  assert.ok(elite.stun>.9&&elite.chill>1.9);
  const a=newRun(1,[1,1,1],11),b=newRun(1,[1,1,1],11);
  const boss=spawn(a,'boss',210);
  boss.rage=.01;
  tick(a,1/60);
  assert.equal(a.units.filter(x=>x.kind==='rush').length,2);
  schedule(a);schedule(b);
  assert.equal(JSON.stringify(a.queue),JSON.stringify(b.queue));
});
