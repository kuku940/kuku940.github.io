import {at,layer,type Brush} from '../voyage/art';
import {base,pendulum} from './plinth';
import {keeper} from './keeper';
import {turrets} from './turret';
import {plate} from './face';
import {hands} from './hands';
import {light} from './weather.mjs';
import {sky} from './sky';
import {clouds} from './clouds';
import {mountains} from './ridge';
import {village} from './village';
import {bridge,train} from './express';
import {foreground} from './firs';
import {beat,show} from './chimes.mjs';
import {fireworks} from './fire';
import {marquee} from './marquee';
import type {clockwork} from './time.mjs';
import type {stage} from './stage.mjs';

type Stage=ReturnType<typeof stage>;
export type Moment={reading:ReturnType<ReturnType<typeof clockwork>['read']>,t:number,age:number,quiet?:boolean};

export function theatre(c:Brush,frame:Stage){
  const {width,height,diameter,pixelsX,pixelsY}=frame;
  const w=1000*width/height,s=1000*diameter/600/height;
  const dx=pixelsX/w,dy=pixelsY/1000;
  const landscape=layer(pixelsX,pixelsY);
  const snowTop=Math.floor(585*dy);
  const snow=layer(pixelsX,pixelsY-snowTop);
  const left=Math.max(0,Math.floor((w/2-415*s)*dx));
  const top=Math.max(0,Math.floor((500-311*s)*dy));
  const structure=layer(pixelsX-2*left,pixelsY-top);
  c.canvas.width=pixelsX;c.canvas.height=pixelsY;
  structure.setTransform(dx*s,0,0,dy*s,pixelsX/2-left,pixelsY/2-top);
  structure.fillStyle='#121534';structure.fillRect(-205,1350,410,500/s);
  base(structure);turrets(structure);plate(structure);
  let minute=-1,p=light(0);

  function backdrop(time:number){
    if(minute===time)return;
    minute=time;p=light(time);
    landscape.setTransform(dx,0,0,dy,0,0);
    sky(landscape,w,p);clouds(landscape,w,p);mountains(landscape,w,p);
    village(landscape,w,p);bridge(landscape,w,p);
    snow.setTransform(dx,0,0,dy,0,-snowTop);
    snow.clearRect(0,0,w,1000);
    foreground(snow,w,p);
  }

  function paint({reading,t,age,quiet=false}:Moment){
    const event=show(reading);
    if(age<0&&!quiet)age=beat(reading);
    backdrop(reading.hour*60+reading.minute);
    c.drawImage(landscape.canvas,0,0);
    c.save();c.scale(dx,dy);
    if(event)fireworks(c,w,event.seconds,reading.mode==='rehearsal',quiet);
    train(c,w,p,t);
    c.restore();
    c.drawImage(snow.canvas,0,snowTop);
    at(c,pixelsX/2,pixelsY/2,s*dy,0,()=>{
      c.scale(dx/dy,1);c.translate(0,-298);keeper(c,t,age);
    });
    c.drawImage(structure.canvas,left,top);
    c.save();
    c.setTransform(dx*s,0,0,dy*s,pixelsX/2,pixelsY/2);
    c.save();
    c.beginPath();c.rect(-400,-400,800,960);
    c.moveTo(304,9);c.arc(0,9,304,0,Math.PI*2);c.clip('evenodd');
    pendulum(c,t);c.restore();
    if(event)marquee(c,event,quiet);
    else hands(c,reading,age<0?0:Math.max(0,1-age));
    c.restore();
  }
  function dispose(){
    for(const ctx of [landscape,snow,structure])ctx.canvas.width=ctx.canvas.height=1;
  }
  return {paint,dispose};
}
