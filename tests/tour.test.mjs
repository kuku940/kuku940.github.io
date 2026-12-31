import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {stops,address,wrap,neighbor} from '../src/tour/stops.mjs';

test('sightseeing: all nine landmarks have distinct routes, map cells and local destinations',()=>{
  assert.equal(stops.length,9);
  assert.equal(new Set(stops.map(s=>s.path)).size,9);
  assert.equal(new Set(stops.map(s=>s.key)).size,9);
  assert.equal(new Set(stops.map(s=>s.x+'/'+s.z)).size,9);
  stops.forEach((s,i)=>{
    assert.equal(address('#'+s.key),i);
    assert.ok(existsSync('src/pages/'+s.path.split('/')[1]+'.astro'));
    assert.ok(s.hint.length<=25);
  });
  for(const hash of ['','#constructor','#__proto__','#clock/../','#%20'])assert.equal(address(hash),-1);
});

test('sightseeing: keyboard directions match the map across the edges',()=>{
  for(const i of stops.keys()){
    for(const key of ['ArrowUp','ArrowDown','ArrowRight','ArrowLeft']){
      let cursor=i;
      for(let n=0;n<3;n++)cursor=neighbor(cursor,key);
      assert.equal(cursor,i);
    }
    assert.equal(neighbor(i,'constructor'),i);
    assert.equal(wrap(i-45),i);
  }
  assert.equal(stops[neighbor(0,'ArrowUp')].key,'crystal');
  assert.equal(stops[neighbor(8,'ArrowUp')].key,'clock');
  assert.equal(stops[neighbor(2,'ArrowRight')].key,'reef');
});

import {islandMap,lens,project,add,dot,cross,scale} from '../src/tour/lens.mjs';
test('sightseeing: DOM targets and the GPU agree from the overhead map down to rail level',()=>{
  for(const tilt of [.06,.481,.74])for(const a of [-2.1,-1,0,1.65])for(const k of [0,.164,.45]){
    const v=lens(1366,768,[3,.6,1.2],7.5,tilt,a,k);
    assert.ok(dot(cross(v.right,v.up),v.back)>.999999);
    for(const x of [-2,1,3])for(const y of [-.5,1,2])for(const z of [-5,0,5]){
      const world=add(v.target,[x,y,z]);
      const p=project(v,world);
      const mul=i=>world[0]*v.matrix[i]+world[1]*v.matrix[i+4]+world[2]*v.matrix[i+8]+v.matrix[i+12];
      assert.ok(Math.abs(p.x-(1+mul(0)/mul(3))*v.w/2)<.002);
      assert.ok(Math.abs(p.y-(1-mul(1)/mul(3))*v.h/2)<.002);
      assert.ok(Math.abs(mul(2)/mul(3))<=1);
    }
    if(k)assert.equal(project(v,add(v.target,scale(v.back,2/v.inv))),null);
  }
});

test('sightseeing: all nine islands fit short, square and tall windows',()=>{
  assert.equal(islandMap(0,500),null);
  for(const w of [280,320,390,768,1366,1980])for(const h of [280,375,520,700,844,1280]){
    const {sites,view}=islandMap(w,h);
    for(const pos of sites){
      const {x,y,scale:s}=project(view,pos);
      assert.ok(x>1.51*s&&x<w-1.51*s);
      assert.ok(y>2.61*s&&y<h-1.42*s);
    }
  }
});

import {model,light,rotation} from '../src/tour/model.mjs';
import {diff} from '../src/tour/lens.mjs';
test('sightseeing: toy surfaces carry unit normals and outward triangles after nested rotations',()=>{
  const m=model();
  m.local(1,2,3,[1.6,-.123,.4],()=>{
    m.box(0xff821a,0,0,0,1,.8,.6);
    m.ball(0x9054cc,0,0,0,.32,.59,.78);
    m.rounded(0x841dbd,0,0,0,1.3,.8,.64,.17);
    m.local(-2,0,1,[.8,.6],()=>{
      m.hoop(light(0xffda71),0,0,0,1,.1);
      m.drum(0xff8751,0,1,-1,.5,.7,.3);
      m.rod(0x593281,[-1,2,.4],[3,.4,1],.3,.12);
    },.4);
  });
  const {vertices:v,indices:i}=m.finish();
  assert.equal(v.length%10,0);
  assert.equal(i.length%3,0);
  for(let j=0;j<v.length;j+=10)assert.ok(Math.abs(Math.hypot(...v.subarray(j+3,j+6))-1)<1e-6);
  const at=(id,offset=0)=>v.subarray(id*10+offset,id*10+offset+3);
  for(let j=0;j<i.length;j+=3){
    const a=at(i[j]),b=at(i[j+1]),c=at(i[j+2]);
    const area=cross(diff(b,a),diff(c,a));
    assert.ok(dot(area,at(i[j],3))>=-1e-7);
  }
  assert.ok(v.some((x,j)=>j%10===9&&x===1));
  const [x,y,z]=rotation(.82,-.91,.392);
  assert.ok(dot(z,cross(x,y))>.999999);
});

import {wheel} from '../src/tour/wheel.mjs';
test('sightseeing: each of the six cars hangs upright above the platform throughout the turn',()=>{
  const [rim,...cars]=wheel().pieces;
  assert.equal(cars.length,6);
  const center=rim.pose(0).pos;
  for(const car of cars){
    const bottom=Math.min(...car.mesh.vertices.filter((_,i)=>i%10===1));
    for(let n=0;n<=240;n++){
      const {pos,angles}=car.pose(n/10);
      assert.equal(angles,undefined);
      assert.ok(Math.abs(Math.hypot(...diff(pos,center))-.966)<1e-6);
      assert.ok(pos[1]+bottom>.08);
    }
    assert.ok(Math.hypot(...diff(car.pose(24).pos,car.pose(0).pos))<1e-6);
  }
});

test('sightseeing: all six faces of a rounded camera body join without holes',()=>{
  const m=model();
  m.rounded(0x5566aa,0,0,0,2,1.32,.92,.124,3);
  const {vertices,indices}=m.finish(),edges=new Map();
  const key=i=>vertices.slice(i*10,i*10+6).join(',');
  for(let i=0;i<indices.length;i++){
    const a=key(indices[i]),b=key(indices[i%3===2?i-2:i+1]);
    const edge=[a,b].sort().join('/');
    edges.set(edge,1+(edges.get(edge)||0));
  }
  assert.ok([...edges.values()].every(n=>n===2));
});

import {snow} from '../src/tour/globe.mjs';
test('sightseeing: no snow appears outside the glass or below the collar',()=>{
  for(const density of [36,120]){
    for(let t=0;t<=150;t++){
      let count=0;
      snow(t/5,(x,y,z,size,tint,opacity)=>{
        assert.ok(Math.hypot(x,y-1.212,z)+size*.5<1.033);
        assert.ok(y-size/2>.49);
        assert.ok(opacity>=0&&opacity<=1);
        count++;
      },density);
      assert.equal(count,density<74?42:148);
    }
  }
});

import {visible} from '../src/tour/lens.mjs';
test('sightseeing: conservative camera bounds never hide a station that enters the frame',()=>{
  const {sites}=islandMap(768,650);
  let omitted=0;
  for(const w of [360,768,1380])for(const a of [0,.5,1,1.5,2,2.5,3])for(const k of [0,.23,.46]){
    const view=lens(w,650,[0,.82,0],4.1,.3,a,k);
    for(const pos of sites){
      const center=add(pos,[0,.82,0]);
      if(visible(view,center,2.16))continue;
      omitted++;
      for(let j=0;j<128;j++){
        const y=(j-64)/64,d=Math.sqrt(1-y*y);
        const p=project(view,add(center,scale([d*Math.cos(j*2.4),y,d*Math.sin(j*2.4)],2.16)));
        assert.ok(!p||p.x<0||p.x>w||p.y<0||p.y>650);
      }
    }
  }
  assert.ok(omitted>100);
});

import {rail} from '../src/tour/rail.mjs';
test('sightseeing: all nine stops are in sequence on a tangent loop clear of the platforms',()=>{
  for(const [w,h] of [[320,760],[390,620],[720,720],[1366,710],[1980,320]]){
    const {dx,dz,sites}=islandMap(w,h);
    const {at,length,marks}=rail(dx,dz);
    assert.equal(marks.length,sites.length);
    function check(d){
      const {pos,yaw}=at(d);
      const delta=scale(diff(at(d+.0001).pos,at(d-.0001).pos),5000);
      assert.ok(Math.abs(dot(delta,[Math.sin(yaw),0,Math.cos(yaw)])-1)<1e-6);
      return Math.min(...sites.map(p=>Math.hypot(p[0]-pos[0],p[2]-pos[2])));
    }
    for(const [i,s] of marks.entries()){
      assert.ok(i===0||s>marks[i-1]);
      const p=at(s).pos;
      assert.ok(Math.abs(Math.hypot(p[0]-sites[i][0],p[2]-sites[i][2])-1.737)<1e-6);
      check(s);
    }
    for(let n=0;n<1000;n++)assert.ok(check(length*n/1000)>1.736);
  }
});

import {cars,train} from '../src/tour/locomotive.mjs';
test('sightseeing: carriages stay clear of the island bulbs even on the tightest bend',()=>{
  const width=.216,depth=.462;
  for(const {vertices:v} of train()){
    for(let i=0;i<v.length;i+=10){
      assert.ok(Math.abs(v[i])<=width&&Math.abs(v[i+2])<=depth);
    }
  }
  const outside=(d,r)=>Math.max(0,Math.abs(d)-r);
  for(const [w,h] of [[390,620],[1366,727],[1000,1000]]){
    const {sites,dx,dz}=islandMap(w,h),track=rail(dx,dz);
    for(let i=0;i<2400;i++){
      for(const {pos:[x,,z],angles:[a]} of cars(track,track.length*i/2400)){
        const c=Math.cos(a),s=Math.sin(a);
        for(const [X,,Z] of sites){
          const u=outside((X-x)*c-(Z-z)*s,width),v=outside((Z-z)*c+(X-x)*s,depth);
          assert.ok(Math.hypot(u,v)>1.46);
        }
      }
    }
  }
});

import {trainView,nearest,focus,between} from '../src/tour/ride.mjs';
test('sightseeing: ride keeps all three cars on screen and wraps continuously',()=>{
  for(const [w,h] of [[300,650],[768,768],[1536,722],[811,320]]){
    const map=islandMap(w,h),track=rail(map.dx,map.dz);
    for(const [i,d] of track.marks.entries()){
      assert.equal(nearest(track,d),i);
      const target=focus(map,i);
      const p=project(between(map.view,target,1),map.sites[i]);
      assert.ok(Math.abs(p.x-w/2)<1e-5);
    }
    for(let j=0;j<360;j++){
      const d=track.length*j/360;
      const view=trainView(map,track,d);
      for(const {pos} of cars(track,d)){
        const p=project(view,pos);
        assert.ok(p.x>w*.121&&p.x<w*.879&&p.y>h*.144&&p.y<h*.889);
      }
    }
    const a=trainView(map,track,0),b=trainView(map,track,track.length);
    assert.ok(a.matrix.every((n,i)=>Math.abs(n-b.matrix[i])<1e-5));
  }
});

import {journey} from '../src/tour/journey.mjs';
test('sightseeing: one lap survives a resize and pause, then restores the still map',()=>{
  const maps=[[320,680],[1376,700]].map(([w,h])=>{
    const m=islandMap(w,h);return {...m,track:rail(m.dx,m.dz)};
  });
  const j=journey(true);
  const start=j.snapshot();
  j.advance(1,maps[0]);assert.deepEqual(j.snapshot(),start);
  j.board(maps[0]);
  const seen=new Set();
  for(let n=0;n<5000&&j.mode==='ride';n++){
    seen.add(j.selected);
    if(n===16){
      j.pause(true);const snap=j.snapshot();
      j.advance(2,maps[0]);assert.deepEqual(snap,j.snapshot());
      j.pause(false);
    }
    j.advance(1/60,maps[+(n>=920)]);
  }
  assert.equal(j.mode,'map');assert.equal(j.paused,true);
  assert.equal(seen.size,9);
  assert.ok(Math.abs(j.position-start.position)<1e-8);
});

test('sightseeing: restoring a link preserves the angle only for that station',()=>{
  const j=journey(false,2);
  j.turn(2.91);const saved=j.snapshot();
  assert.equal(j.fragment,'#cinema');
  assert.deepEqual(journey(false,2,saved).snapshot(),saved);
  assert.notEqual(journey(true,1,saved).heading,2.91);
  j.step('ArrowUp');assert.equal(j.fragment,'#lights');
  j.step(-1);assert.equal(j.fragment,'#cinema');
  j.home();assert.equal(j.fragment,'');
  assert.equal(journey(false,-1,{selected:-1,time:Infinity,position:-1}).time,0);
});

test('sightseeing: fresh and restored views never snap the train to the wrong platform',()=>{
  for(const [w,h] of [[280,560],[390,706],[1366,618],[844,286]]){
    const {dx,dz}=islandMap(w,h),track=rail(dx,dz),j=journey(true);
    j.arrange(track);
    const xs=cars(track,j.position*track.length).map(c=>c.pos[0]);
    assert.ok(xs[0]<-.28*dx&&xs[2]>-.72*dx);
    const snap={...j.snapshot(),position:.179};
    const restored=journey(true,-1,snap);
    restored.arrange(track);
    assert.equal(restored.position,.179);
  }
});
