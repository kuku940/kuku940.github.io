import test from 'node:test';
import assert from 'node:assert/strict';
import {places,valid,printName,choose,book,dated} from '../src/album/manifest.mjs';

const photo=(id,extra={})=>({id,added:1800000000000+id,place:'clock',size:1860010,width:1200,height:1600,star:false,...extra});

test('album: only known, self-contained metadata is usable for filenames and navigation',()=>{
  for(const place of Object.keys(places)){
    const row=photo(10,{place});
    assert.ok(valid(row));
    assert.match(places[place].href,/^\/[a-z][a-z0-9/-]*\/$/);
    assert.match(printName(row),/^[\p{Script=Han}0-9-]+\.png$/u);
    assert.ok(printName(row).includes(places[place].title));
    assert.notEqual(printName(row),printName(photo(11,{place})));
  }
  for(const bad of [null,undefined,[],false,'x',{},...[
    {place:'constructor'},{place:'__proto__'},{place:'https://example.com'},
    {id:0},{id:2.5},{added:NaN},{added:Infinity},{added:9e15},{star:'no'},
    {width:-1},{width:1e6},{height:1e9},{size:0}
  ].map(o=>photo(1,o))])assert.equal(valid(bad),false);
});

test('album: the date printed on the back is the local save date',()=>{
  const time=new Date(2026,11,31,23,59,59,999).getTime();
  assert.equal(dated(time),'2026-12-31');
  assert.equal(dated(time+1),'2027-01-01');
});

test('album: a stable spread survives ties, filtering, removal and zero results',()=>{
  const records=[photo(4,{star:true}),photo(6,{added:1800000000004,place:'lake'}),photo(3),photo(1),null];
  assert.deepEqual(choose(records).map(o=>o.id),[6,4,3,1]);
  assert.deepEqual(choose(records,'lake').map(o=>o.id),[6]);
  assert.deepEqual(choose(records,'star').map(o=>o.id),[4]);
  assert.equal(choose(records,'star',true)[0].id,4);
  assert.deepEqual(choose(records,'all',true).map(o=>o.id),[1,3,4,6]);
  const list=choose(records);
  const s=book(list,4,1,2);
  assert.equal(s.page,0);assert.equal(s.total,2);
  assert.equal(s.selected.id,4);
  assert.deepEqual(s.items.map(o=>o.id),[6,4]);
  const next=book(list.filter(o=>o.id!==4),4,s.index,2);
  assert.equal(next.selected.id,3);
  assert.equal(book([],1,4,3).selected,null);
  assert.equal(book(list,99,999,2).selected.id,1);
  assert.equal(book(list,99,-5,2).selected.id,6);
  assert.deepEqual(records.slice(0,4).map(o=>o.id),[4,6,3,1]);
});
