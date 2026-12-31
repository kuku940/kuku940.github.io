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
