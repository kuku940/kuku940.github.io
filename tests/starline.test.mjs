import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sample,trace,field,limits,count,sketch} from '../src/lake/starline.mjs';

test('star lines keep sharp turns and close a loop without storing every touch event',()=>{
  const path=[];
  for(let i=0;i<=100;i++)sample(path,i,0);
  for(let i=100;i>=50;i--)sample(path,i,2*(100-i));
  for(let i=50;i>=4;i--)sample(path,i,2*i);
  const line=trace(path);
  assert.deepEqual(line.at(-1),line[0]);
  assert.ok(line.length<=9);
  assert.ok(line.some(([x,y])=>x===100&&y===0));
  assert.ok(line.some(([x,y])=>x===50&&y===100));
  assert.deepEqual(trace([[0,0],[48,0],[0,0]]),[[0,0],[48,0],[0,0]]);
});

test('star lines are independent of straight-line sampling rate, and snap to existing stars',()=>{
  const p=[[-152,0],[152,0]];
  assert.deepEqual(trace(p),trace(Array.from({length:305},(_,i)=>[i-152,0])));
  assert.deepEqual(trace([[6,-1],[59,3]],[[[0,0],[60,0]]]),[[0,0],[60,0]]);
  assert.deepEqual(trace([[3,4],[4,5],[5,4]]),[[3,4]]);
  assert.deepEqual(trace([[0,0],[5,0],[10,0]]),[[0,0],[10,0]]);
  assert.deepEqual(trace([[10,10],[60,90],[10,10]],[Array(70).fill([165,0])]),[]);
  assert.deepEqual(trace([]),[]);
});

test('a crowded sky and a very long stroke stay inside the drawing budget',()=>{
  const path=[];
  sample(path,NaN,8);sample(path,1,Infinity);
  assert.equal(path.length,0);
  for(let i=0;i<9000;i++)sample(path,300*Math.cos(i),230*Math.sin(i*.71));
  assert.ok(path.length<=limits.samples);
  assert.ok(path.every(([x,y])=>Math.abs(x)<=field.x&&Math.abs(y)<=field.y));
  const book=sketch();
  for(let n=0;n<25;n++)book.add(path);
  assert.ok(count(book.lines)<=limits.points);
  assert.equal(book.add(path),false);
  book.clear();
  for(let i=0;i<limits.lines;i++)assert.ok(book.add([[i*15-120,0]]));
  assert.equal(book.add([[122,0]]),false);
});

test('one stroke is one edit, clear can be undone, and a fresh branch drops redo',()=>{
  const s=sketch();
  s.add([[0,4],[18,0]]);
  s.add([[31,12]]);
  const full=s.lines;
  s.clear();assert.deepEqual(s.lines,[]);
  s.undo();assert.deepEqual(s.lines,full);
  s.undo();assert.equal(s.lines.length,1);
  s.redo();assert.deepEqual(s.lines,full);
  s.undo();s.add([[115,84]]);
  assert.equal(s.canRedo,false);
  s.redo();assert.deepEqual(s.lines.at(-1),[[115,84]]);
  s.undo();s.undo();s.undo();assert.equal(s.canUndo,false);
});

import {drawings,forget,keep,prefix,capacity,pinKey} from '../src/lake/folios.mjs';

function sampleStore(){
  const items=new Map();
  return {
    get length(){return items.size},
    setItem(k,v){items.set(k,v)},
    getItem(k){return items.get(k)??null},
    key(i){return [...items.keys()][i]},
    removeItem(k){items.delete(k)}
  };
}

test('personal sky collection: opt-in, deduplication, capacity and stale deletes',()=>{
  const store=sampleStore(),moon={name:'口袋',ink:1,lines:[[[-15,-12],[22,35]]]};
  store.setItem('outside','other');
  assert.equal(keep(store,moon),'saved');
  assert.equal(keep(store,moon),'duplicate');
  const first=drawings(store)[0];
  for(let i=1;i<capacity;i++)assert.equal(keep(store,{...moon,name:'月亮'+i}),'saved');
  assert.equal(keep(store,{...moon,ink:2}),'full');
  store.setItem(first.key,first.raw.replace('口袋','星星'));
  assert.equal(forget(store,first),false);
  assert.equal(drawings(store).length,capacity);
  assert.equal(forget(store,drawings(store).find(i=>i.key===first.key)),true);
  assert.equal(keep(store,{...moon,ink:2}),'saved');
  assert.equal(forget(store,{key:'outside',raw:'other'}),false);
  assert.equal(store.getItem('outside'),'other');
});

test('personal sky collection: corrupted browser data never reaches the painter',()=>{
  const store=sampleStore(),valid={at:15,name:'好',ink:0,lines:[[[3,4]]]};
  for(const [i,item] of [{ink:3},{ink:null},{name:0},{lines:[[]]},{lines:null},{at:-1},
    {lines:[[[1,117]]]},{lines:[[['3',4]]]},{lines:[[[4,0,0]]]},{lines:[Array(73).fill([4,4])]},
    {lines:Array(17).fill([[4,4]])},{name:'x'.repeat(13)}].entries()){
    store.setItem(prefix+i,JSON.stringify({...valid,...item}));
  }
  store.setItem(prefix+'damaged','{');
  store.setItem(prefix+'empty','null');
  store.setItem(prefix+'long',' '.repeat(4100)+JSON.stringify(valid));
  assert.deepEqual(drawings(store),[]);
  assert.equal(keep(store,valid),'saved');
  assert.equal(drawings(store).length,1);
});

test('a home constellation is opt-in and only references a saved drawing',()=>{
  const store=sampleStore();
  const work={name:'环',ink:2,lines:[[[16,23]]]};
  keep(store,work);
  keep(store,{...work,name:'一朵云'});
  const [first,second]=drawings(store);
  assert.equal(pinned(store),null);
  assert.ok(pin(store,first,null));
  assert.equal(store.getItem(pinKey),first.key);
  assert.deepEqual(pinned(store),first);
  assert.ok(pin(store,second,first));
  assert.ok(!pin(store,null,first),'a previous tab cannot remove a new choice');
  assert.ok(!pin(store,first,null),'another tab has already pinned a star');
  assert.deepEqual(pinned(store),second);
  assert.ok(forget(store,first));
  assert.deepEqual(pinned(store),second);
  assert.ok(!pin(store,first,second),'cannot pin a deleted image');
  assert.ok(pin(store,null,second));
  assert.equal(store.getItem(pinKey),null);
  assert.deepEqual(drawings(store),[second]);
  assert.ok(pin(store,second,null));
  assert.ok(forget(store,second));
  assert.equal(pinned(store),null);
  assert.equal(store.length,0);
});

test('unrelated, outdated and malformed home constellation references cannot be pinned',()=>{
  const store=sampleStore(),work={name:'猫猫',ink:1,lines:[[[16,23]]]};
  keep(store,work);
  const [entry]=drawings(store);
  store.setItem('outside',entry.raw);
  store.setItem(pinKey,'outside');
  assert.equal(pinned(store),null);
  assert.ok(!pin(store,{...entry,key:'outside'},null));
  assert.ok(pin(store,entry,null));
  store.setItem(entry.key,entry.raw.replace('猫猫','星星'));
  assert.ok(!pin(store,null,entry));
  assert.ok(pin(store,null,pinned(store)));
  assert.ok(!pin(store,entry,null));
  store.setItem(entry.key,'{');
  store.setItem(pinKey,entry.key);
  assert.equal(pinned(store),null);
  assert.ok(!pin(store,{...entry,raw:'{'},null));
  assert.equal(store.getItem('outside'),entry.raw);
});

import {loans,pinned,pin} from '../src/haven/constellations.mjs';

test('the three borrowed constellations work without making an album or trusting a matching storage key',()=>{
  const store=sampleStore();
  const keys=new Set();
  assert.equal(loans.length,3);
  for(const item of loans){
    assert.equal(keep(sampleStore(),item.work),'saved');
    assert.ok(pin(store,item,pinned(store)));
    keys.add(item.key);
    assert.deepEqual(pinned(store),item);
    assert.equal(store.length,1);
    assert.deepEqual(drawings(store),[]);
  }
  assert.equal(keys.size,3);
  const [whale]=loans;
  store.setItem(whale.key,JSON.stringify({at:1,name:'别的东西',ink:1,lines:[[[0,0]]]}));
  assert.ok(pin(store,whale,pinned(store)));
  assert.deepEqual(pinned(store).work,whale.work);
  assert.deepEqual(drawings(store),[]);
  assert.equal(forget(store,whale),false);
  assert.ok(pin(store,null,whale));
  store.setItem(pinKey,'bubu:borrow:v1:other');
  assert.equal(pinned(store),null);
});
