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

import {dial,handAngles} from '../src/tower/dial.mjs';

test('clock: one rotation advances twelve hours, including both seams',()=>{
  for(const start of [0,1,719,720,1145,1439]){
    for(const dir of [-1,1]){
      const d=dial();
      for(let i=0;i<=240;i++){
        const a=i*dir*Math.PI/120;
        const x=120*Math.sin(a),y=-120*Math.cos(a);
        if(i===0)d.grab(x,y,120,start);
        else d.drag(x,y);
        if(i>3)assert.equal(d.minutes,(start+i*dir*3+1440)%1440);
      }
      assert.equal(d.drop(0,-120).action,'turn');
      assert.equal(d.minutes,(start+720)%1440);
      assert.equal(d.active,false);
    }
  }
});

test('clock: a tap on a number picks the same half-day, the hub rings and a missed dial stays put',()=>{
  const d=dial();
  for(let j=0;j<24;j++){
    const a=j*Math.PI/6,x=95*Math.sin(a),y=-95*Math.cos(a);
    assert.ok(d.grab(x,y,120,j<12?523:983));
    const result=d.drop(x+.15,y-.11);
    assert.equal(result.action,'hour');
    assert.equal(d.minutes,j*60);
  }
  assert.equal(d.grab(122,0,120,15),false);
  assert.equal(d.active,false);
  assert.ok(d.grab(2,1,120,400));
  assert.equal(d.drop(3,1).action,'ring');
  assert.equal(d.minutes,400);
  assert.equal(d.grab(0,0,0,400),false);
});

test('clock: crossing the spindle does not teleport six hours and a cancelled drag is discarded',()=>{
  const d=dial();
  d.grab(120,0,120,250);
  d.drag(0,0);
  d.drag(-120,0);
  assert.equal(d.minutes,250);
  d.drag(0,-120);
  assert.equal(d.minutes,430);
  d.cancel();
  assert.equal(d.minutes,250);
  assert.equal(d.active,false);
  assert.equal(d.drop(10,0).action,'none');
  d.grab(-120,0,120,250);
  d.drag(120,0);
  assert.equal(d.minutes,250);
});

test('clock: all three hands keep correct ratios between ticks',()=>{
  const p=handAngles(beijing(Date.parse('2026-12-30T19:30:15.500Z')));
  const degrees=x=>Math.round(x*180/Math.PI*1e6)/1e6;
  assert.deepEqual([degrees(p.hour),degrees(p.minute),degrees(p.second)],[105.129167,181.55,93]);
});

import {contact,mechanism} from '../src/tower/ringer.mjs';

test('clock: the mallet hits the lip of the bell before it swings, then both settle',()=>{
  const s=mechanism(contact);
  assert.ok(Math.abs(s.x+14-(176-54))<1);
  assert.ok(Math.abs(s.y-(-101+75))<1);
  for(let ms=-50;ms<contact*1000;ms++){
    const r=mechanism(ms/1000);
    assert.equal(Math.abs(r.swing),0);
    assert.equal(r.pulse,0);
    assert.ok(r.x+14<=123);
  }
  assert.ok(mechanism(contact+.05).swing<-.1);
  assert.ok(mechanism(contact+.05).clapper>.1);
  const settled=mechanism(3);
  assert.ok(Math.abs(settled.swing)+Math.abs(settled.clapper)<.0001);
  assert.equal(settled.angle,mechanism(-1).angle);
});

import {bob} from '../src/tower/ringer.mjs';

test('clock: the seconds pendulum clears its arch for the whole arc',()=>{
  for(let ms=0;ms<2000;ms++){
    const t=ms/1000;
    const {x,y}=bob(t);
    assert.ok(Math.abs(Math.hypot(x,y-150)-294)<1e-6);
    assert.ok(Math.abs(x)+46<132&&y+46<500);
    assert.ok(Math.abs(x+bob(t+1).x)<1e-6);
    assert.ok(Math.abs(x-bob(t+2).x)<1e-6);
  }
  assert.ok(Math.abs(bob(0).x)>70&&Math.abs(bob(.5).x)<1e-6);
});

import {light} from '../src/tower/weather.mjs';

test('clock: sky and snowy ridges blend across every minute, including midnight',()=>{
  assert.deepEqual(light(0),light(1440));
  assert.deepEqual(light(-1),light(1439));
  assert.equal(light(720).night,0);
  assert.equal(light(0).night,1);
  const channels=p=>Object.values(p).filter(v=>typeof v==='string').flatMap(s=>{
    assert.match(s,/^#[0-9a-f]{6}$/);
    return s.slice(1).match(/../g).map(n=>Number.parseInt(n,16));
  });
  for(let minute=0;minute<1440;minute++){
    const a=light(minute),b=light(minute+1);
    assert.ok(a.night>=0&&a.night<=1&&Math.abs(a.night-b.night)<.02);
    const now=channels(a),next=channels(b);
    assert.ok(now.every((v,i)=>Math.abs(v-next[i])<=5),minute+' min');
    for(const body of ['sun','moon']){
      const p=a[body],q=b[body];
      assert.ok(p.x>=0&&p.x<=1&&p.y>0&&p.y<=1);
      if(p.alpha>0&&q.alpha>0)assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<.01);
    }
  }
});

import {viaduct,carriage,wheelRadius} from '../src/tower/rail.mjs';

test('clock: wheels roll without slipping and the viaduct spans the viewport',()=>{
  for(const width of [280,320,390,768,1366,1920,3440,5000]){
    const {scale,span,arches}=viaduct(width);
    assert.ok(arches*span>width/2);
    const {period}=carriage(width,0);
    let loops=0;
    for(let i=0;i<1080;i++){
      const a=carriage(width,i*period/1080),b=carriage(width,(i+1)*period/1080);
      if(a.x>b.x){
        assert.ok(a.x>width+368*scale&&b.x<-80*scale);
        loops++;
      }else{
        const slip=(b.angle-a.angle)*wheelRadius*scale-(b.x-a.x);
        assert.ok(Math.abs(slip)<1e-8);
      }
    }
    assert.equal(loops,1);
  }
});

import {stage} from '../src/tower/stage.mjs';

test('clock: crown, flags and swinging star fit the canvas budget at every size',()=>{
  for(const w of [280,320,360,390,430,568,768,1024,1366,1920,5120]){
    for(const h of [260,344,480,550,570,640,720,844,1024,1440,2160]){
      for(const dpr of [1,1.5,2,3]){
        const s=stage(w,h,dpr),scale=s.diameter/600;
        assert.ok(s.cx-410*scale>0&&s.cy-482*scale>0);
        assert.ok(s.cy+496*scale<h);
        assert.ok(s.pixelsX*s.pixelsY<=2600000);
        assert.ok(Math.max(s.pixelsX,s.pixelsY)<=4096);
        assert.ok(s.diameter>106);
      }
    }
  }
});

import {show,beat} from '../src/tower/chimes.mjs';

test('clock: the ten numbers and the greeting are shared by the live and rehearsal dials',()=>{
  const a=clockwork(),b=clockwork();
  b.rehearse(newYear-86400000,0);
  assert.equal(show(a.read(newYear-10001,0)),null);
  assert.equal(show(a.read(newYear+16000,0)),null);
  for(let tick=0;tick<26000;tick+=23){
    const live=a.read(newYear-10000+tick,0),replay=b.read(newYear+tick,tick);
    assert.deepEqual(show(live),show(replay));
    const cue=show(live);
    assert.equal(cue.digit,tick<10000?10-Math.floor(tick/1000):0);
    assert.equal(cue.year,2027);
  }
  assert.ok(show(b.read(newYear,72000)).still);
  a.visit(0,newYear);
  assert.equal(show(a.read(newYear,0)),null);
  assert.equal(beat(a.read(newYear,0)),-1);
  a.live();
  assert.ok(Math.abs(beat(a.read(newYear,0))-.18)<1e-6);
  assert.equal(beat(a.read(newYear+58000,0)),-1);
});

import {salute,sparkAt,skyTime} from '../src/tower/salute.mjs';

test('clock: fireworks arrive before midnight, burn out before live mode and keep a still souvenir',()=>{
  const keys=new Set();
  let peak=0;
  for(let i=-100;i<1600;i++){
    const t=i/100,active=salute.filter(s=>t>=s.time-.8&&t<s.time+s.life);
    peak=Math.max(peak,active.length);
    if(t>=0&&t<=14.6)assert.ok(active.length);
    for(const s of active)keys.add(s);
    if(t>=0)assert.equal(skyTime(t,false,false),t);
    if(t>0)assert.ok(skyTime(t,true,false)>=skyTime(t-.01,true,false));
  }
  assert.ok(peak<=8);
  assert.equal(keys.size,salute.length);
  assert.ok(salute.every(s=>s.time+s.life<=16));
  assert.equal(skyTime(16,true,false),14);
  assert.equal(skyTime(11,true,true),14);
  for(const s of salute)for(const point of s.points){
    const start=sparkAt(point,0),mid=sparkAt(point,.5),end=sparkAt(point,1);
    assert.ok(Math.hypot(start.x,start.y)<1e-8);
    assert.ok(Number.isFinite(mid.x+mid.y+end.x+end.y));
    const opposite=sparkAt({x:-point.x,y:-point.y},1);
    assert.ok(Math.abs(end.x+opposite.x)<1e-9);
    assert.ok(Math.abs((end.y+opposite.y)/2-.52)<1e-9);
    assert.ok(Math.abs(end.x-mid.x)<=Math.abs(mid.x));
  }
});

import {controller,stamp} from '../src/tower/control.mjs';

test('clock: a gesture is a draft until release, Escape returns to the actual time',()=>{
  const clock=controller(),t=newYear-3600000;
  assert.ok(clock.down(4,0,-94,100,t,0));
  assert.equal(clock.down(5,75,0,100,t,1),false);
  assert.equal(clock.move(5,95,0),false);
  assert.equal(clock.read(t,2).mode,'live');
  clock.move(4,94,0);
  assert.equal(stamp(clock.read(t,5)).time,'02:00:00');
  assert.equal(clock.up(5,94,0),'none');
  clock.cancel();
  assert.equal(stamp(clock.read(t+9000,9000)).time,'23:00:09');
  clock.down(8,0,-94,100,t,0);
  assert.equal(clock.up(8,94,0),'turn');
  assert.equal(stamp(clock.read(t,6)).time,'02:00:00');
  assert.equal(clock.key('ArrowLeft',t,100),'turn');
  assert.equal(stamp(clock.read(t,101)).time,'01:55:00');
  assert.equal(clock.key('Escape',t,102),'live');
  assert.equal(stamp(clock.read(t+41000,41000)).time,'23:00:41');
});

test('clock: cancelled drags preserve the tour and the rehearsal cannot be scrubbed accidentally',()=>{
  const clock=controller(),t=newYear-3600000;
  clock.key('End',t,0);
  clock.down(2,80,0,100,t,0);clock.move(2,0,80);clock.cancel();
  assert.equal(stamp(clock.read(t,355)).time,'23:59:00');
  clock.key('ArrowUp',t,364);
  assert.equal(stamp(clock.read(t,365)).time,'00:59:00');
  clock.play(t,1000);
  clock.down(8,0,80,100,t,7672);
  assert.equal(clock.up(8,80,0),'none');
  assert.equal(clock.read(t,7673).until,4);
  assert.equal(clock.key('Home',t,7674),'none');
  assert.ok(clock.down(2,0,0,100,t,16000));
  assert.equal(clock.up(2,1,0),'ring');
  assert.equal(clock.read(t,17172).mode,'rehearsal');
  clock.play(t,23000);
  assert.equal(clock.read(t,23001).until,10);
  clock.live();
  assert.equal(clock.read(t,23002).mode,'live');
  assert.equal(clock.key('Tab',t,23003),'none');
});

import {bellSample} from '../src/tower/brass.mjs';

test('clock: a short synthesized chime has two contacts, headroom and a quiet release',()=>{
  for(const rate of [22050,44100,48000,96000]){
    const data=bellSample(rate);
    const peak=(a,b)=>data.subarray(Math.floor(a*rate),Math.floor(b*rate)).reduce((v,n)=>Math.max(v,Math.abs(n)),0);
    assert.equal(peak(0,.17),0);
    assert.ok(peak(.18,.22)>.08&&peak(.44,.48)>.08);
    assert.ok(peak(0,2)<.23);
    assert.ok(peak(1.38,1.5)<.003);
  }
});

import {portrait} from '../src/tower/chimes.mjs';

test('clock: still fireworks show both cats without changing the clock or running the rehearsal',()=>{
  const watch=clockwork();
  for(const now of [newYear-100000,newYear+20,newYear+86400000,newYear+31*86400000]){
    const r=watch.read(now,0);
    const m={reading:r,quiet:true,age:-1,t:3};
    assert.equal(portrait(m,'now'),m);
    assert.equal(portrait(m,'unknown'),m);
    for(const preset of ['ginger','blue','bouquet']){
      const frozen=portrait(m,preset);
      assert.equal(frozen.reading.year,r.target);
      assert.equal(frozen.quiet,false);
      assert.equal(frozen.reading.mode,'rehearsal');
      const scene=show(frozen.reading);
      assert.equal(scene.digit,0);
      const t=skyTime(scene.seconds,true,false);
      const active=salute.filter(s=>t>s.time&&t<s.time+s.life);
      if(preset==='bouquet')assert.equal(active.length,6);
      else assert.ok(active.some(s=>s.shape==='cat'));
    }
    assert.deepEqual(watch.read(now,0),r);
  }
});
