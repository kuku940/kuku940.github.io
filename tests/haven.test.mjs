import test from 'node:test';
import assert from 'node:assert/strict';
import {restore,dayOf,skyOf,reply,post,openLetter} from '../src/haven/world.mjs';

test('a letter waits until the next local day and survives missed days and reloads',()=>{
  const start=dayOf(new Date(2026,11,31,23,59,59));
  const next=dayOf(new Date(2027,0,1,0,0,0));
  assert.equal(next,start+1);
  const world=restore(null,start);
  assert.equal(post(world,'cloud',start),true);
  assert.equal(openLetter(world,start),false);
  assert.equal(post(world,'plane',next),false);
  const saved=restore(JSON.stringify(world),next+14);
  assert.equal(openLetter(saved,next+14),true);
  assert.equal(openLetter(saved,next+14),false);
  assert.equal(saved.album[0].kind,'cloud');
  assert.deepEqual(saved.plants,['cloud']);
  assert.deepEqual(reply(saved,saved.album[0]),reply(world,world.pending));
  assert.notEqual(skyOf(start),skyOf(next));
  assert.equal(new Set(Array.from({length:5},(_,i)=>skyOf(start+i))).size,5);
});
test('the same keepsake grows only once and the album keeps the last twelve letters',()=>{
  let world=restore(null,5000);
  for(let day=5000;day<5018;day++){
    assert.equal(post(world,day===5000?'plane':'light',day),true);
    assert.equal(openLetter(world,day+1),true);
    world=restore(JSON.stringify(world),day+1);
  }
  assert.deepEqual(world.plants.toSorted(),['light','plane']);
  assert.equal(world.album.length,12);
  assert.equal(world.album[0].day,5017);
  assert.equal(post(world,'cloud',5017),false);
});
test('invalid browser data does not create mail or render unrecognized souvenirs',()=>{
  for(const raw of ['{','null','{"name":{},"pending":{"day":8,"kind":"toString"}}',
    '{"pending":{"day":4,"kind":{"toString":null}},"album":[1,2],"plants":["invalid"]}']){
    const world=restore(raw);
    assert.equal(world.pending,null);
    assert.deepEqual(world.album,[]);
    assert.deepEqual(world.plants,[]);
    assert.ok(world.name);
  }
});
