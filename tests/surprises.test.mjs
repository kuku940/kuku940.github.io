import {test} from 'node:test';
import assert from 'node:assert/strict';
import {choose, cooldown, scenes} from '../src/surprises/chance.mjs';

test('exactly one eighth of uniform draws qualify and all five events are reachable',()=>{
  const draws=Array.from({length:800},(_,i)=>choose(null,500,()=>i/800));
  assert.equal(draws.filter(Boolean).length,100);
  assert.equal(scenes.length,5);
  for (const id of scenes){
    const rolls=[.01,(scenes.indexOf(id)+.5)/scenes.length];
    assert.equal(choose(null,500,()=>rolls.shift()),id);
  }
});

test('surprises share a thirty-minute cooldown and never repeat the previous scene',()=>{
  assert.equal(cooldown,1800000);
  for(const name of scenes){
    const last={name,at:12345};
    assert.equal(choose(last,last.at+cooldown-1,()=>0),undefined);
    for(const sample of [0,.29,.55,.99]){
      const rolls=[.05,sample];
      const result=choose(last,last.at+cooldown,()=>rolls.shift());
      assert.ok(scenes.includes(result)&&result!==name);
    }
  }
});
