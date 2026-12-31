import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TAU,sweep,transport,migration} from '../src/zero/time.mjs';

const approx=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

test('zero: rewinding and replay cross both seams without a jump or drift',()=>{
  for(let offset=-12;offset<=12;offset++){
    const s=transport(),start=offset*TAU/12;
    assert.equal(s.take(42,wrap(start)),true);
    assert.equal(s.take(7,0),false);
    for(const direction of [1,-1]){
      for(let i=0;i<=113;i++){
        const u=(direction===1?i:113-i)/113;
        s.pull(42,wrap(start-u*sweep));
        s.pull(7,0);
        approx(s.u,u);
      }
      assert.equal(s.chapter,direction===1?'seed':'eclipse');
    }
    assert.equal(s.release(42),true);
    assert.equal(s.held,false);
  }
});

test('zero: hold pauses automatic movement, a drag parks it, and a branch keeps the exact frame',()=>{
  const s=transport();
  s.travel(1);
  for(let i=0;i<300;i++)s.step(1/60);
  const t=s.u;
  s.take(1,.01);s.step(.1);assert.equal(s.u,t);
  assert.equal(s.release(1),false);
  s.step(1/60);assert.ok(s.u>t);
  s.take(2,.097);s.pull(2,-.553);s.release(2);
  const park=s.u;assert.equal(s.direction,0);
  assert.equal(s.chapter,'river');
  assert.ok(s.visit(3));s.travel(0);s.seek(.02);
  for(let i=0;i<90;i++)s.step(1/60);
  s.returnToRiver();assert.equal(s.u,park);
  assert.equal(transport(s.snapshot()).u,park);
  s.travel(0);for(let i=0;i<490;i++)s.step(.04);
  assert.equal(s.u,0);assert.equal(s.direction,0);
});

test('zero: dragging into an end stop immediately permits motion in reverse',()=>{
  const s=transport({u:Infinity});assert.equal(s.u,0);
  s.seek(.98);s.take(1,-.9);s.pull(1,-1.44);assert.equal(s.u,1);
  s.pull(1,-1.27);assert.ok(s.u<1);
  s.release(1);s.travel(migration);
  for(let j=0;j<240;j++)s.step(.05);
  assert.equal(s.u,migration);assert.equal(s.running,false);
});

import {sample,isMark,design,arc,strokeAt} from '../src/zero/gesture.mjs';
test('zero: a stroke redraws exactly and changes its arms and route when mirrored',()=>{
  const mark=arc(-.3,1.14),copy=JSON.parse(JSON.stringify(mark));
  const a=design(mark),b=design(copy),c=design(arc(.3,-1.14));
  assert.ok(isMark(mark));
  assert.equal(a.turns,-c.turns);
  for(let i=0;i<=72;i++){
    const t=i/72;
    assert.deepEqual(a.arm(t),b.arm(t));
    const p=a.arm(t),q=c.arm(t);
    approx(p[0],q[0]);approx(p[1],-q[1]);approx(p[2],q[2]);
    assert.ok(p[2]>0);
  }
  assert.notDeepEqual(a.arm(.47),design(arc(-.3,-.57)).arm(.47));
  assert.deepEqual(strokeAt(mark,1),mark.at(-1));
});

test('zero: sparse, repeated and dense straight segments give one mark',()=>{
  const raw=[[0,0],[.5,.25],[.5,.25],[.8,-.25]];
  const dense=raw.slice(1).flatMap(([x,y],i)=>Array.from({length:41},(_,j)=>
    [raw[i][0]+(x-raw[i][0])*j/40,raw[i][1]+(y-raw[i][1])*j/40]));
  assert.deepEqual(sample(raw),sample(dense));
  for(const p of [null,[],[[0,0]],[[0,0],[.06,0]],[[0,0],[Infinity,0]],[[0,0],[9,-1]]]){
    assert.equal(sample(p),null);
  }
  assert.equal(isMark(Array(49).fill([0,0])),false);
});
