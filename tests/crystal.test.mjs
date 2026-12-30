import test from 'node:test';
import assert from 'node:assert/strict';
import {dial} from '../src/crystal/dial.mjs';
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

test('a quick swipe turns one stop, a tap tosses snow and a shaky thumb stays put',()=>{
  for(const quiet of [true,false]){
    const d=dial(2);
    d.begin(130,280,0,180);
    assert.equal(d.end(133,279,72,quiet),'shake');
    assert.equal(d.stop,2);
    d.begin(130,280,100,180);
    d.end(116,285,149,quiet);
    assert.equal(d.stop,2);
    d.begin(130,280,200,180);
    d.track(110,278,237,quiet);
    d.end(91,278,264,quiet);
    assert.equal(d.stop,0);
    if(quiet)assert.equal(d.angle,0);
    for(let i=0;i<30;i++)d.spring(1/30);
    assert.equal(d.angle,0);
    assert.equal(d.moving,false);
    d.begin(130,200,400,180);
    assert.equal(d.end(76,324,610,quiet),'shake');
    assert.equal(d.stop,0);
  }
});

test('changing direction, losing capture and rapid repeat all settle at a real stop',()=>{
  const d=dial(0);
  d.begin(200,100,0,190);
  d.track(20,103,100);
  d.track(82,104,133);
  d.end(145,103,170);
  assert.equal(d.stop,0);
  d.begin(160,100,172,190);
  d.track(34,100,207);
  d.cancel();
  assert.equal(d.held,false);
  assert.equal(d.stop,0);
  for(let i=0;i<121;i++){
    d.select(d.stop-1);d.spring(.03);
    assert.ok(Math.abs(d.angle)<6);
  }
  for(let i=0;i<60;i++)d.spring(.02);
  assert.equal(d.angle,2);
});
