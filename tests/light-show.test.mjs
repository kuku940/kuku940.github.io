import test from 'node:test';
import assert from 'node:assert/strict';
import {reel,acts,cycle,duration} from '../src/lights/reel.mjs';

test('light show keeps time across display refresh rates without drawing more than 30 fps',()=>{
  for(const hz of [12,20,24,25,30,40,48,50,59.94,60,75,90,100,120,144,165,240]){
    const film=reel();
    let frames=0;
    for(let i=0;i<=hz*163;i++){
      const now=i*1000/hz;
      if(film.tick(now))frames++;
      if(now%10000===0)assert.equal(film.index,(now/10000)%acts.length);
      const gap=Math.abs(film.position-now/1000%cycle);
      assert.ok(Math.min(gap,cycle-gap)<.034,hz+' Hz at '+now);
    }
    assert.ok(frames<=30*163);
  }
});
test('a hidden interval, slow first frame or pointer drag does not advance a paused light show',()=>{
  const film=reel(true);
  film.select(2);
  for(let i=0;i<140;i++)assert.equal(film.tick(i*33),false);
  assert.equal(film.index,2);
  film.hold(0,0);
  film.turn(1900,900,390);
  assert.deepEqual(film.angle,{yaw:.46,pitch:-.09});
  film.release();
  film.turn(-900,-900,320);
  assert.deepEqual(film.angle,{yaw:.46,pitch:-.09});
  film.front();
  assert.deepEqual(film.angle,{yaw:0,pitch:0});
  film.pause(false);
  film.tick(51000);
  film.tick(51100);
  film.tick(55100);
  assert.ok(Math.abs(film.position-20.1)<1e-6);
  film.reset();
  film.tick(55222);
  assert.ok(Math.abs(film.position-20.1)<1e-6);
});
test('the scrubber stays inside the show and its two ends agree',()=>{
  const film=reel();
  for(const i of [2,0,1,3]){
    film.select(i);
    assert.equal(film.position,i*duration);
    assert.equal(film.index,i);
  }
  film.seek(-3);
  assert.equal(film.position,0);
  film.seek(cycle+10);
  assert.equal(film.position,cycle);
  assert.equal(film.index,0);
  film.seek(NaN);
  film.select(acts.length);
  assert.equal(film.index,0);
  film.tick(0);
  film.tick(60);
  assert.ok(film.position<.04);
});

test('rounded 60 Hz timestamps do not turn a two-frame gap into three',()=>{
  const film=reel();
  const draws=Array.from({length:121},(_,i)=>film.tick(Math.round(i*1000/6)/10));
  assert.ok(draws.every((active,i)=>active===(i>0&&i%2===0)));
});
