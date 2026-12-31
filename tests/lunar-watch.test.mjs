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
test('三处港区都能打完六波，经过存取档的战斗结果相同',()=>{
  for(let zone=0;zone<3;zone++){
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
