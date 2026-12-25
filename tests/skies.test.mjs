import {test} from 'node:test';
import assert from 'node:assert/strict';
import {holidayOn,passingSky,forecast,encounters,previewTime} from '../src/sky/calendar.mjs';

test('holiday scenes use the calendar of the visiting device',()=>{
  for(const [month,date,expected] of [[12,24,'winter'],[12,25,'winter'],[12,26,''],[12,31,'newyear'],[1,1,'newyear'],[1,2,''],[10,31,'pumpkin'],[11,1,'']]){
    assert.equal(holidayOn(new Date(2027,month-1,date,0,1)),expected);
  }
});

test('passing skies are repeatable, with rare daytime eclipses and occasional late auroras',()=>{
  const seen=new Set();
  let eclipses=0;
  for(let day=21000;day<21365;day++){
    for(let hour=0;hour<24;hour++){
      const sky=passingSky(day,hour);
      assert.equal(passingSky(day,hour),sky);
      if(!sky)continue;
      seen.add(sky);
      if(sky==='eclipse'){eclipses++;assert.ok(hour>=10&&hour<16)}
      if(sky==='aurora')assert.ok(hour>=22||hour<5);
    }
  }
  assert.deepEqual(seen,new Set(encounters));
  assert.ok(eclipses>0&&eclipses<180);
});

test('a borrowed sky survives the hour boundary, then expires without overriding daylight or rain',()=>{
  const now=new Date(2026,11,25,9,59,10);
  const hold={id:'aurora',until:+now+previewTime};
  const start=forecast(now,'day',hold,false);
  assert.equal(start.light,'sunrise');
  assert.equal(start.next,+new Date(2026,11,25,10));
  const after=forecast(new Date(start.next),'day',hold,false);
  assert.equal(after.light,'day');
  assert.equal(after.sky,'aurora');
  assert.equal(after.next,hold.until);
  assert.equal(forecast(new Date(hold.until),'day',hold,false).temporary,false);
  assert.equal(forecast(new Date(2026,11,25,16),'day',hold,true).light,'sunset');
  assert.equal(forecast(now,'day',hold,true).event,'');
  for(const bad of [{...hold,id:'not-a-sky'},{...hold,until:Infinity},true,'zzz']){
    assert.equal(forecast(now,'day',bad,false).temporary,false);
  }
});
