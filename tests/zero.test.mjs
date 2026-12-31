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

import {format,frame,pod,whaleAt,pen} from '../src/zero/frame.mjs';
test('zero: a single grain of light connects the three acts on phones and desktop',()=>{
  for(const [w,h] of [[280,560],[390,844],[820,1180],[768,768],[1440,800],[844,360]]){
    const box=format(w,h);
    assert.deepEqual(pen(box,...box.seed),[0,0]);
    assert.deepEqual(frame(box,1).star,box.seed);
    for(let j=0;j<=200;j++){
      const u=j/200;
      const {star,hand}=frame(box,u);
      for(const [x,y] of [star,hand])assert.ok(x>0&&x<w&&y>0&&y<h);
    }
    const herd=pod(box,migration);
    assert.equal(herd.length,6);
    for(const {x,y} of herd)assert.ok(whaleAt(box,migration,x,y)>=0);
    assert.equal(whaleAt(box,0,box.x,box.y),-1);
    for(let i=0;i<31;i++){
      const u=.42+i*.01,original=pod(box,u);
      for(const {id,x,y} of original)assert.equal(whaleAt(box,u,x,y),id);
      pod(box,u+.12);
      assert.deepEqual(pod(box,u),original);
    }
  }
});

import {pose,place} from '../src/zero/pose.mjs';
test('zero: paws, helmet and boots stay in view when the astronaut changes hands',()=>{
  for(const [w,h] of [[280,560],[390,844],[820,1180],[768,768],[980,720],[1440,800],[844,360]]){
    const box=format(w,h);
    for(let j=0;j<=200;j++){
      const f=frame(box,j/200);
      const q=pose(box,f);
      const points=[...q.paws,q.knot,
        ...q.legs.map(leg=>q.project(place(leg,[0,-36,0]))),
        ...[[-21.4,0,0],[21.4,0,0],[0,21.4,0]].map(p=>q.project(place(q.head,p)))];
      for(const [x,y] of points){
        assert.ok(x>0&&x<w&&y>0&&y<h,[w,h,j,x,y].join(','));
      }
      for(const part of [q.torso,q.head,q.right,q.left,...q.legs]){
        for(const v of part.axes)approx(Math.hypot(...v),1);
      }
      if(q.swap===0||q.swap===1){
        for(let i=0;i<2;i++)approx(q.paws[q.swap][i],f.hand[i]);
      }
    }
  }
});

import {suit} from '../src/zero/suit.mjs';
test('zero: articulated suit meshes are finite and indexable on small mobile buffers',()=>{
  const parts=suit();
  for(const [id,{vertices,indices}] of Object.entries(parts)){
    assert.equal(vertices.length%10,0,id);
    assert.equal(indices.length%3,0,id);
    assert.ok(indices.length&&vertices.every(Number.isFinite),id);
    assert.ok(indices.every(i=>i<vertices.length/10),id);
    assert.ok(indices instanceof Uint16Array,id);
  }
});

import {leviathan,spine} from '../src/zero/leviathan.mjs';
test('zero: whale flukes lead a travelling wave while the eyes stay steady',()=>{
  for(const detail of [true,false]){
    const {vertices,indices}=leviathan(detail);
    assert.ok(vertices.every(Number.isFinite));
    assert.ok(indices.every(i=>i<vertices.length/7));
    assert.deepEqual(new Set(Array.from(vertices).filter((_,i)=>i%7===3)),new Set([0,1,2,3,4,5]));
    for(let i=0;i<vertices.length;i+=7){
      approx(Math.hypot(...vertices.slice(i+4,i+7)),1);
    }
  }
  for(let i=0;i<64;i++){
    const t=i*TAU/64;
    approx(spine(.29,t)[0],0);
    assert.ok(Math.abs(spine(-.391,t)[0])<=.086);
  }
});

test('zero: the smallest escort keeps to the open side of the lead whale at the stop',()=>{
  for(let w=148;w<=960;w+=8){
    const box=format(w,432);
    for(const u of [.484,.512,migration,.592,.62]){
      const school=pod(box,u),lead=school[5],q=school[1];
      const lateral=(q.x-lead.x)*Math.sin(lead.angle)+(q.y-lead.y)*Math.cos(lead.angle);
      assert.ok(lateral>.047*lead.width);
      for(const {x,y} of school)assert.ok(x>0&&y>0&&x<w&&y<432);
    }
  }
});

import {stations,course,itinerary,nextPort,position} from '../src/zero/route.mjs';
test('zero: every handwritten trip visits all eight ports and starts on its own arm',()=>{
  const orders=new Set(),first=new Set();
  for(let j=0;j<54;j++){
    const d=design(arc(j*TAU/54,j%2?1.1:-1.22));
    const order=itinerary(d);
    orders.add(order.join(''));first.add(order[0]);
    assert.deepEqual([...order].sort(),stations.map((_,i)=>i));
    let marks=0;
    for(const index of order){
      assert.equal(nextPort(d,marks),index);
      marks|=1<<index;
      for(const [w,h] of [[360,780],[768,768],[1440,810]]){
        const box=format(w,h),{point,branch}=course(box,d,index);
        const [a,b]=d.arm(.629*.21,branch);
        approx(point(.21)[0],box.seed[0]+a*w*box.m(.475,.512));
        approx(point(.21)[1],box.seed[1]+b*h*box.m(.443,.441));
        assert.deepEqual(point(0),box.seed);
        const {x,y}=position(box,index);approx(point(1)[0],x);approx(point(1)[1],y);
        for(let k=0;k<=25;k++){
          const [x,y]=point(k/25);assert.ok(x>0&&x<w&&y>0&&y<h);
        }
      }
    }
  }
  assert.equal(first.size,3);assert.ok(orders.size>=6);
});

test('zero: dome, antenna, train and labels leave room for the exit and bottom controls',()=>{
  for(let w=280;w<=1920;w+=20)for(let h=300;h<=1100;h+=20){
    const box=format(w,h);
    const points=[0,1,2].map(i=>position(box,i));
    for(const [i,{x,y,r}] of points.entries()){
      assert.ok(x>=50&&w-x>=50);
      assert.ok(y>=r*1.93+36);
      assert.ok(y+r+23<=h-58);
      for(const other of points.slice(i+1)){
        assert.ok(Math.abs(x-other.x)>=100||Math.abs(y-other.y)>=70);
      }
    }
  }
});

import {sentence,token,letter,link} from '../src/zero/light-link.mjs';
test('zero: light links only carry an explicit colour and line in a fragment',()=>{
  const base='https://example.test/zero/';
  const source=base+'?utm=ignored&private=omit#station';
  for(let tint=0;tint<4;tint++)for(const raw of [
    '星光照到你的窗前了 🌌','  写一颗星\n 落在半山  ','🌟'.repeat(60),
    '🛰️ / + = ? & 🐈','黎明前，<b>先伸个懒腰</b>','صديقي مرحبًا','e\u0301'
  ]){
    const url=link(source,tint,raw);
    const target=new URL(url);
    assert.equal(target.origin+target.pathname+target.search,base);
    assert.deepEqual(letter(target.hash),{tint,text:sentence(raw)});
    assert.equal(token(tint,raw),target.hash);
    assert.ok(!url.includes('ignored')&&!url.includes('private'));
  }
});
test('zero: malformed invites fail closed and can open the normal entrance',()=>{
  for(const invalid of ['','#light=1.0.AA','#light=1.2._w','#light=1.1.a','#light=1.4.5L2g','#light=2.0.5L2g',
    '#light=1.0.5L2g&extra','#light=1.0.5L2g\n','#light=1.2.'+'c'.repeat(1000),null,{}]){
    assert.equal(letter(invalid),null);
  }
  for(const value of ['','    ','\u200d','\u202ehello','a'.repeat(61),'\udfff',{},null])assert.equal(token(2,value),null);
  for(const tint of [-1,4,'1',1.1,Infinity,NaN])assert.equal(token(tint,'星星'),null);
});

import {journey,readBookmark} from '../src/zero/journey.mjs';
test('zero: station returns preserve route and segment, redraw can bring the original back',()=>{
  const j=journey();
  assert.equal(j.bookmark(),null);
  j.clock.seek(.374);j.aboard(4);
  const k=journey(j.snapshot());assert.equal(k.clock.branch,4);
  k.clock.returnToRiver();assert.equal(k.clock.u,.374);
  j.map(arc(-1,1));const m=j.mark;
  for(let i=0;i<8;i++){
    const port=j.target;
    j.jump(port);
    const saved=journey(JSON.parse(JSON.stringify(j.snapshot())));
    assert.equal(saved.group,Math.floor(port/3));assert.equal(saved.marks,j.marks);
    assert.deepEqual(saved.drawing.arm(.5),j.drawing.arm(.5));
  }
  const original=j.bookmark();
  j.start(1);assert.ok(!j.drawing&&j.canRestore);
  j.map(arc(.57,-1.48));
  assert.notDeepEqual(j.mark,m);
  j.restore();assert.deepEqual(j.bookmark(),original);
  assert.equal(j.marks,255);assert.ok(j.drawing);
  j.restore();assert.notDeepEqual(j.mark,m);
});
test('zero: resume strips unknown content and degraded storage is optional',()=>{
  for(const raw of ['','{}','null','bad','a'.repeat(10000),'{"mark":"wrong"}']){
    assert.equal(readBookmark({getItem(){return raw}}),null);
  }
  assert.equal(readBookmark({getItem(){throw Error()}}),null);
  const j=journey({mark:{},u:-1,branch:97,group:7,marks:Infinity});
  assert.equal(j.group,0);assert.equal(j.clock.u,0);assert.equal(j.marks,0);
  j.skip();j.jump(6);
  const bookmark=j.bookmark();
  const p=journey({...bookmark,tint:3,text:'secret'});
  assert.deepEqual(p.bookmark(),bookmark);
  assert.ok(!JSON.stringify(p.snapshot()).includes('secret'));
});
