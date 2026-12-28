import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeHome,readHome,resumeMoon} from '../src/moon/state.mjs';

const home={moon:{x:1220,y:291,phase:0},light:1,caught:0,catchCount:1,items:[{x:933,y:512,type:'lantern'}]};

test('a new exposure preserves the color of the moon at home',()=>{
  assert.deepEqual(decodeHome(JSON.stringify(home)),home);
  assert.equal(readHome(),null);
  assert.equal(resumeMoon(),'/play/moon/');
});

test('a damaged moon or unknown bait falls back to a fresh planet',()=>{
  for(const raw of ['{','null','[]',JSON.stringify({...home,light:3}),
      JSON.stringify({...home,moon:{...home.moon,x:2000}}),
      JSON.stringify({...home,moon:{...home.moon,phase:1.5}})]){
    assert.equal(decodeHome(raw),null);
  }
});

test('only the last 24 usable decorations are restored',()=>{
  const items=Array.from({length:28},(_,x)=>({x,y:511,type:'bloom'}));
  const saved=decodeHome(JSON.stringify({...home,items:[...items,null,{x:2,y:-1,type:'print'},{x:20,y:30,type:'other'}],
    caught:'1',catchCount:-1}));
  assert.deepEqual(saved.items,items.slice(-24));
  assert.equal(saved.caught,null);
  assert.equal(saved.catchCount,0);
});
