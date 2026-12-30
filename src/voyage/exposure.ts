import {type Brush} from './art';
import {type Passage} from './sky';
import {landscape,scenery} from './scene';
import {flight,signal} from './lights';
import {company,lead,shower} from './parade';

export type Moment={
  route:Passage,lights:number,time:number,height:number,pitch:number,
  age:number,finale:number,repeat:boolean
};
export function expose(c:Brush,m:Moment){
  const {width,height}=c.canvas;
  const s=landscape(width,height,m.route);
  const {time,age,finale,repeat}=m;
  const state=signal(age,Boolean(m.lights&(1<<m.route)),repeat);
  c.save();
  c.lineJoin=c.lineCap='round';
  scenery(c,s,time,state.bright);
  if(finale>=0){
    shower(c,s,finale);
    company(c,s,time,finale,m.height);
  }
  flight(c,s,time,lead(m.height,finale),m.pitch,state);
  c.restore();
}
