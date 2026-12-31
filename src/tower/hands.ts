import {at,glow,shape,spot,spark,stroke,tau,wash,type Brush} from '../voyage/art';
import {foil,lemon,ring,sea,shadow,spun,strokeLine,sweep} from './enamel';
import {handAngles} from './dial.mjs';
import type {beijing} from './time.mjs';

export type Reading=ReturnType<typeof beijing>;

const hourBlade='M0-132L-18-96L-11-77L-6-29L-10 19L0 38L10 19L6-29L11-77L18-96Z';
const minuteBlade='M0-172L-10-140L-6-117L-4-20L-7 29L0 46L7 29L4-20L6-117L10-140Z';

function hours(c:Brush){
  const gold=sweep(c,17,['#c05b25','#ffcb55','#fff9bf','#ffc647','#e88026'],.01);
  shape(c,hourBlade,gold,shadow,4);
  shape(c,'M0-118L-10-95L0-73L10-95Z','#8e482c','#fff2bc',1.4);
  shape(c,'M0-110L-6-96L0-83L6-96Z','#ba431e','#ff9153',2);
  spot(c,-1.8,-99,2.4,'#fffcb9');
  stroke(c,'M0-64V-27','#ba672b',3.1);
}

function minutes(c:Brush){
  const enamel=sweep(c,9,['#23acac','#94f6ec','#ffffe9','#d0f9ff','#57d8dc'],.008);
  shape(c,minuteBlade,enamel,shadow,3.2);
  shape(c,'M0-158L-4-140L0-121L4-140Z','#138291','#95e4df',1);
  strokeLine(c,0,-107,0,-31,'#1494a1',2.2);
}

function comet(c:Brush){
  // Put the second marker outside the numerals. Even at noon all three
  // tips and the twelve remain visible.
  for(let i=1;i<=16;i++){
    const d=i*.019;
    const x=-Math.sin(d)*269,y=-Math.cos(d)*269;
    const r=(1-i/17);
    spot(c,x,y,r*5.6,i<6?'#ff9b53':'#ff6258');
  }
  glow(c,0,-269,30,'#ff3b3bb5');
  shape(c,'M0-289L6-274L20-269L6-263L0-244L-6-263L-20-269L-6-274Z','#ff6240','#6b2532',2);
  spark(c,0,-269,13,'#ffffc5');
}

function pivot(c:Brush,energy:number){
  spot(c,0,3,25,shadow);spot(c,0,0,23,spun(c));
  ring(c,17,shadow,2.5);spot(c,0,0,15,'#0e5968');spot(c,0,2,12,'#15acac');
  glow(c,0,0,18+energy*42,'#70ffff88');
  spark(c,0,0,10+energy*3,lemon);spot(c,-7,-7,2.7,'#fbfffc');
  if(energy>0){
    c.save();c.globalAlpha=energy*.8;
    ring(c,24+38*(1-energy),sea,2);
    ring(c,24+21*(1-energy),foil,1.5);
    c.restore();
  }
}

export function hands(c:Brush,reading:Reading,energy=0){
  const angle=handAngles(reading);
  c.save();
  c.lineJoin=c.lineCap='round';
  at(c,2,5,1,angle.hour,()=>shape(c,hourBlade,'#040b2a90','',0));
  at(c,2,5,1,angle.minute,()=>shape(c,minuteBlade,'#040b2a90','',0));
  at(c,0,0,1,angle.hour,()=>hours(c));
  at(c,0,0,1,angle.minute,()=>minutes(c));
  at(c,0,0,1,angle.second%tau,()=>comet(c));
  pivot(c,energy);
  c.restore();
}
