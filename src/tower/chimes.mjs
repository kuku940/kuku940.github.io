import {lead,finale,clockwork} from './time.mjs';
import {contact} from './ringer.mjs';

export function show(reading){
  const {elapsed,target,finished}=reading;
  if(elapsed==null||elapsed<-lead||(!finished&&elapsed>=finale))return null;
  return {seconds:elapsed/1000,year:target,digit:Math.max(0,Math.ceil(-elapsed/1000)),still:!!finished};
}

// The first mallet reaches its bell on the beat. The automatic chimes
// are visual only, even if the visitor has previously rung the bells.
export function beat(reading){
  if(reading.mode==='tour')return -1;
  const cue=show(reading);
  if(cue){
    if(cue.still)return -1;
    const t=cue.seconds+contact;
    return t<0?((t+10)%1):t%2;
  }
  if(reading.mode!=='live')return -1;
  const second=reading.minute*60+reading.second+reading.millis/1000;
  const age=(second+contact)%3600;
  return age<2?age:-1;
}

// Capture an isolated frame. Picking a picture never seeks the live clock.
export function portrait(moment,preset){
  const tick=preset==='ginger'?16600:preset==='blue'?21000:preset==='bouquet'?26000:0;
  if(!tick)return moment;
  const film=clockwork();
  film.rehearse(moment.reading.time,0);
  return {reading:film.read(moment.reading.time,tick),t:.36,age:.44,quiet:false};
}
