import test from 'node:test';
import assert from 'node:assert/strict';
import {beijing,clockwork,midnight} from '../src/tower/time.mjs';

const newYear=Date.parse('2026-12-31T16:00:00Z');
const pad=n=>String(n).padStart(2,'0');
const time=d=>[d.hour,d.minute,d.second].map(pad).join(':');

test('clock: Beijing year rolls once, including the last fraction of a second',()=>{
  assert.equal(midnight(2027),newYear);
  const old=beijing(newYear-1);
  assert.deepEqual([old.year,old.month,old.day,time(old),old.millis],[2026,12,31,'23:59:59',999]);
  const next=beijing(newYear);
  assert.deepEqual([next.year,next.month,next.day,time(next),next.millis],[2027,1,1,'00:00:00',0]);
  assert.equal(beijing(Date.parse('2028-02-29T15:50Z')).day,29);
  assert.equal(beijing(Date.parse('2028-02-29T16:00Z')).month,3);
});

test('clock: live seconds follow wall time and catch up when the tab wakes up',()=>{
  const watch=clockwork();
  for(const offset of [-43200000,-10001,-10000,-9999,-1099,-1000,-1,0,100,14000,800000]){
    const s=watch.read(newYear+offset,9);
    assert.equal(s.mode,'live');
    assert.equal(s.time,newYear+offset);
    assert.equal(s.until,Math.max(0,Math.ceil(-offset/1000)));
    assert.equal(s.target,2027);
  }
  assert.equal(watch.read(newYear+86400000,10).target,2028);
});

test('clock: the ten-second rehearsal is independent of wall clock changes and can be replayed',()=>{
  const watch=clockwork();
  const start=Date.parse('2026-12-31T01:23:45Z');
  watch.rehearse(start,2000);
  assert.equal(time(watch.read(start,2000)),'23:59:50');
  assert.equal(watch.read(start-3600000,11111).until,1);
  const s=watch.read(start+30000,12000);
  assert.equal(s.mode,'rehearsal');
  assert.equal(s.year,2027);
  assert.equal(s.until,0);
  assert.equal(s.time,newYear);
  assert.ok(watch.read(start+60000,72000).finished);
  watch.rehearse(start,73000);
  assert.equal(watch.read(start,73000).until,10);
  watch.live();
  assert.equal(watch.read(start,74000).time,start);
  watch.rehearse(newYear+3600000,75000);
  assert.equal(watch.read(newYear+3600000,75000).target,2027);
});

test('clock: touring a day never changes the real date, rings in a fake New Year or drifts in the background',()=>{
  const watch=clockwork();
  watch.visit(-1,newYear-100000);
  const late=watch.read(newYear+3600000,10000);
  assert.equal(time(late),'23:59:00');
  assert.equal(late.mode,'tour');
  assert.equal(late.year,2026);
  assert.equal(late.until,null);
  for(const minutes of [0,15,1441,-720,7200,1440*99-1]){
    watch.visit(minutes,newYear);
    const s=watch.read(newYear+100000,20000);
    assert.equal(s.hour*60+s.minute,((minutes%1440)+1440)%1440);
    assert.equal(s.year,2027);
    assert.equal(s.elapsed,null);
  }
  watch.live();
  assert.equal(time(watch.read(newYear,90000)),'00:00:00');
});
