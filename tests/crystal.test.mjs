import test from 'node:test';
import assert from 'node:assert/strict';
import {snow} from '../src/crystal/snow.mjs';

test('snow stays inside the crystal after repeated shakes and eventually settles',()=>{
  for(const fps of [15,30,60]){
    const {advance,flakes,shake}=snow();
    const inside=f=>f.x**2+f.y**2+f.z**2<=281**2+1e-6&&f.y<=f.floor;
    for(let i=0;i<fps*24;i++){
      if(i<fps*2&&i%4===0)shake(Math.sin(i));
      advance(1/fps);
      if(i%4===0)assert.ok(flakes.every(inside));
    }
    assert.ok(flakes.every(f=>f.rest&&f.y===f.floor));
    shake(1);
    for(let i=0;i<fps;i++)advance(1/fps);
    assert.ok(flakes.filter(f=>f.y<0).length>flakes.length/2);
    assert.ok(flakes.some(f=>f.y>0));
  }
});

test('a fresh quiet scene can be printed again without advancing the snow',()=>{
  const a=snow(),b=snow();
  a.advance(0);
  assert.deepEqual(a.flakes,b.flakes);
  assert.notDeepEqual(snow(8).flakes,b.flakes);
});
