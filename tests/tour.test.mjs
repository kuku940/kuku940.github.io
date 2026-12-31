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
