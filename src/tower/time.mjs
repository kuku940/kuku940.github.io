// The park keeps one clock in UTC+8, even when a visitor travels.
const offset=8*3600000;
const day=86400000;
export const lead=10000,finale=16000;
export const midnight=year=>Date.UTC(year,0,1)-offset;
export function beijing(time){
  const d=new Date(time+offset);
  return {
    year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),
    hour:d.getUTCHours(),minute:d.getUTCMinutes(),second:d.getUTCSeconds(),millis:d.getUTCMilliseconds()
  };
}

function occasion({year,month,day}){
  // Keep the celebration available throughout New Year's Day.
  return month===1&&day===1?year:year+1;
}

export function clockwork(){
  let mode='live',instant=0,started=0,target=0;
  function read(now,tick){
    const progress=Math.max(0,tick-started);
    const time=mode==='live'?now:mode==='tour'?instant:instant+Math.min(lead+finale,progress);
    const local=beijing(time);
    const year=mode==='live'?occasion(local):target;
    const elapsed=mode==='tour'?null:time-midnight(year);
    return {...local,mode,time,target:year,elapsed,
      until:elapsed===null?null:Math.max(0,Math.ceil(-elapsed/1000)),
      finished:mode==='rehearsal'&&progress>=lead+finale
    };
  }
  return {
    read,
    live(){mode='live'},
    hold(duration){
      if(mode==='rehearsal'&&Number.isFinite(duration))started+=Math.max(0,duration);
    },
    rehearse(now,tick){
      mode='rehearsal';
      target=occasion(beijing(now));
      instant=midnight(target)-lead;
      started=tick;
    },
    visit(minutes,now){
      if(!Number.isFinite(minutes))return;
      mode='tour';
      const start=Math.floor((now+offset)/day)*day-offset;
      instant=start+((Math.round(minutes)%1440+1440)%1440)*60000;
      target=occasion(beijing(now));
    }
  };
}
