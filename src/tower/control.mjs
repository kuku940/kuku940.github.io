import {clockwork} from './time.mjs';
import {dial} from './dial.mjs';
import {show} from './chimes.mjs';

const pad=n=>String(n).padStart(2,'0');
const minute=r=>60*r.hour+r.minute;
const steps={ArrowLeft:-5,ArrowRight:5,ArrowUp:60,ArrowDown:-60,PageUp:180,PageDown:-180};

export function stamp(r){
  return {
    time:[r.hour,r.minute,r.second].map(pad).join(':'),
    day:r.year+' 年 '+r.month+' 月 '+r.day+' 日',
    minutes:minute(r)
  };
}

export function controller(){
  const watch=clockwork(),draft=clockwork(),wheel=dial();
  let pointer=null,source=0,start=0,locked=false;
  const changed=()=>wheel.moved&&!locked&&wheel.minutes!==start;
  function read(now,tick){
    if(wheel.active&&changed()){
      draft.visit(wheel.minutes,source);
      return draft.read(now,tick);
    }
    return watch.read(now,tick);
  }
  function cancel(){pointer=null;wheel.cancel()}
  function lost(id){
    if(id!==pointer)return false;
    cancel();return true;
  }
  function live(){cancel();watch.live()}
  function play(now,tick){cancel();watch.rehearse(now,tick)}
  function down(id,x,y,radius,now,tick){
    if(pointer!==null)return false;
    const r=read(now,tick);
    if(!wheel.grab(x,y,radius,minute(r)))return false;
    pointer=id;start=minute(r);source=now;locked=!!show(r);
    return true;
  }
  function move(id,x,y){
    if(id!==pointer)return false;
    wheel.drag(x,y);
    return wheel.moved&&!locked;
  }
  function up(id,x,y){
    if(id!==pointer)return 'none';
    pointer=null;
    const {action}=wheel.drop(x,y);
    if(action==='ring'||(locked&&action==='hour'))return 'ring';
    if(locked||(action==='turn'&&wheel.minutes===start))return 'none';
    if(action==='hour'||action==='turn')watch.visit(wheel.minutes,source);
    return action;
  }
  function key(name,now,tick){
    if(name==='Escape'){live();return 'live'}
    if(name==='Enter'||name===' ')return 'ring';
    const r=read(now,tick);
    if(show(r))return 'none';
    const to=name==='Home'?0:name==='End'?1439:minute(r)+steps[name];
    if(!Number.isFinite(to))return 'none';
    cancel();watch.visit(to,now);
    return 'turn';
  }
  return {read,cancel,lost,live,play,hold:watch.hold,down,move,up,key};
}
