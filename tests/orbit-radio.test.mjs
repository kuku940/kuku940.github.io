import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,explode,launch,forecast,limit,stops,testFlight} from '../src/binary/gravity.mjs';
import {stations,presets,lockAt,frequencyAt,secret,slotFor} from '../src/radio/programs.mjs';
import {reports} from '../src/radio/bulletin.mjs';

test('binary sandbox runs 10,000 simulated years without either sun drifting off',()=>{
  const world=createWorld();
  for(let i=0;i<9000;i++)advance(world);
  const [a,b]=world.bodies;
  assert.ok(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-190)<.01);
  assert.ok(Math.abs(a.x*a.m+b.x*b.m)<1e-6);
  assert.ok(Math.abs(a.y*a.m+b.y*b.m)<1e-6);
});
test('an aimed delivery follows the forecast, with no simulation side-effects or duplicate stamps',()=>{
  const world=createWorld(),before=structuredClone(world),args=[-190,143,96,-48];
  const result=forecast(world,args);
  assert.ok(result.delivered);
  assert.deepEqual(world,before);
  const probe=launch(world,...args),events=[];
  for(const [x,y] of result.path){
    assert.equal(probe.x,x);
    assert.equal(probe.y,y);
    for(let i=0;i<5;i++)advance(world,t=>events.push(t));
  }
  for(let i=0;i<900;i++)advance(world,t=>events.push(t));
  assert.equal(world.delivered,1);
  assert.equal(events.filter(t=>t==='mail').length,1);
  const shortcut=createWorld();
  launch(shortcut,...stops[0],0,0);
  advance(shortcut);
  assert.equal(shortcut.delivered,0);
});
test('collision events cover the two mergers, black hole and supernova',()=>{
  for(const type of ['hole','crash','merge']){
    const world=createWorld(),events=[];
    const x=type==='merge'?-235:world.bodies[0].x;
    if(type==='merge')launch(world,x,0,12,0);
    launch(world,x,0,-12,0,type==='hole'?'hole':'planet');
    const mass=()=>world.bodies.reduce((m,b)=>m+b.m,0);
    const total=mass();
    advance(world,t=>events.push(t));
    assert.deepEqual(events,[type]);
    assert.ok(Object.hasOwn(reports,type));
    assert.equal(mass(),total);
    if(type==='hole')assert.equal(world.bodies[0].kind,'hole');
  }
  const world=createWorld();
  assert.equal(explode(world).kind,'sun');
  assert.ok(world.bodies[0].vx>0);
  explode(world);
  assert.equal(explode(world),undefined);
  for(let i=0;i<limit+1;i++)launch(world,i,i,0,0);
  assert.equal(world.bodies.length,limit);
});
test('all five radio stations are reachable and every story route resolves',()=>{
  assert.equal(presets.length,4);
  assert.ok(!presets.some(s=>s.fm===secret));
  assert.equal(lockAt(500).fm,secret);
  assert.equal(lockAt(400),undefined);
  for(let i=0;i<1000;i++)assert.ok(frequencyAt(i)<=frequencyAt(i+1));
  assert.deepEqual([5,6,13,14,21,22].map(slotFor),[2,0,0,1,1,2]);
  for(const station of stations){
    assert.equal(frequencyAt(station.mark),station.fm);
    assert.equal(lockAt(station.mark),station);
    for(const [subject,line,...choices] of station.shows){
      assert.ok(subject&&line&&choices.length>1);
      for(const [label,answer,route] of choices){
        assert.ok(label&&answer);
        if(route&&route!=='sky')assert.ok(stations.some(s=>s.fm===route));
      }
    }
  }
});

test('the cat launches from either illustration and reaches the mailbox at different orbital phases',()=>{
  for(const origin of [[-370,94],[-134,425],[-230,200],[-520,100]]){
    const original=createWorld();
    for(let phase=0;phase<15;phase++){
      const world=structuredClone(original);
      const {args}=testFlight(world,origin);
      assert.deepEqual(args.slice(0,2),origin);
      const letter=launch(world,...args);
      for(let i=0;i<360&&!letter.stamped;i++)advance(world);
      assert.equal(world.delivered,1);
      for(let k=0;k<72;k++)advance(original);
    }
  }
});
