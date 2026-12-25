import {dayOf,skyOf,skyIds} from '../haven/world.mjs';

export const encounters=['eclipse','comet','honey','aurora'];
export const previewTime=120000;
export function holidayOn(now){
  const date=(now.getMonth()+1)*100+now.getDate();
  if(date===1224||date===1225)return 'winter';
  if(date===1231||date===101)return 'newyear';
  if(date===1031)return 'pumpkin';
  return '';
}

// Fictional one-hour windows, shared across tabs and reloads in the same local time zone.
export function passingSky(day,hour){
  function draw(salt){
    let x=Math.imul(day+salt,0x45d9f3b);
    x=Math.imul(x^(x>>>16),0x45d9f3b);
    return (x^(x>>>16))>>>0;
  }
  if(draw(5)%4===0&&hour===10+draw(17)%6)return 'eclipse';
  if(hour===7+draw(43)%3||hour===16+draw(53)%3)return 'comet';
  if(hour===19+draw(67)%3)return 'honey';
  if(hour===(22+draw(91)%7)%24)return draw(107)%3?'aurora':'honey';
  return '';
}

export function daylight(now,theme){
  const hour=now.getHours();
  if(theme==='night')return 'night';
  if(theme==='mars')return 'sunset';
  return hour<10?'sunrise':hour>=16?'sunset':'day';
}

export function forecast(now,theme,preview,rain){
  const day=dayOf(now),hour=now.getHours();
  const holiday=holidayOn(now);
  const natural=passingSky(day,hour);
  const temporary=!!preview&&encounters.includes(preview.id)&&preview.until>now.getTime()&&preview.until<=now.getTime()+previewTime;
  const event=rain?'':temporary?preview.id:natural;
  const sky=event||natural||skyIds[skyOf(day)];
  const nextHour=new Date(now);
  nextHour.setHours(hour+1,0,0,0);
  return {
    light:daylight(now,theme),holiday,event,sky,
    temporary:temporary&&!rain,
    next:temporary&&!rain?Math.min(preview.until,+nextHour):+nextHour
  };
}
