import {type Brush,at,layer} from './art';
import {crew,lamp} from './pilot';
import {type Passage,atmosphere,twinkle} from './sky';
import {bank,drift,horizon} from './clouds';
import {harbor,sails,axle} from './harbor';
import {grove,flies} from './grove';
import {beacon,beam,lens} from './beacon';

const scenes=[
  {build:harbor,move:sails,aim:axle},
  {build:grove,move:flies,aim:{x:12,y:-65}},
  {build:beacon,move:beam,aim:lens}
];

export function layout(w:number,h:number){
  const tall=w/h<.91;
  const body=tall?Math.min(w/680,h/1340):Math.min(w/1290,h/789);
  const scale=tall?Math.min(w/685,h/1190):Math.min(w/1330,h/795);
  const wX=tall?Math.max(w*.296,body*255):w*.258;
  const wY=h*(tall?.301:.473);
  const x=tall?Math.min(w-260*scale-w*.025,w*.672):w*.713;
  const y=h*(tall?.627:.509);
  const reach=tall?Math.min(.091*h,.141*h-124*body):h*.131;
  return {w,h,tall,body,scale,wX,wY,x,y,reach};
}
export function landscape(w:number,h:number,route:Passage){
  const view=layout(w,h);
  const {scale}=view;
  const sky=layer(w,h);
  atmosphere(sky,route);
  horizon(sky,route);
  // Draw the detailed, stationary parts once at the intended resolution.
  const l=Math.ceil(scale*298),top=Math.ceil(scale*286);
  const island=layer(2*l,top+Math.ceil(scale*230));
  const station=scenes[route];
  at(island,l,top,scale,0,()=>station.build(island));
  return {
    ...view,route,sky:sky.canvas,island:island.canvas,l,top,station,
    middle:bank(w,h,route,1),near:bank(w,h,route,2),
  };
}
export type Scene=ReturnType<typeof landscape>;
export function anchorage(s:Scene,t:number){
  const {x,y,scale,station:{aim}}=s;
  const bob=y+Math.cos(t*.85)*scale*6;
  return {x,y:bob,target:{x:x+scale*aim.x,y:bob+scale*aim.y}};
}
export function scenery(c:Brush,s:Scene,t:number,lit:number,travel=0){
  const {w,h,route,sky,scale,station,island,l,top}=s;
  c.drawImage(sky,0,0);
  twinkle(c,t,w,h,route);
  drift(c,s.middle,h*.006*t+travel*w*.41);
  const pin=anchorage(s,t);
  const x=pin.x+travel*w;
  c.drawImage(island,x-l,pin.y-top);
  at(c,x,pin.y,scale,0,()=>station.move(c,t,lit));
  drift(c,s.near,h*.018*t+travel*w*.69);
}
export function pilot(s:ReturnType<typeof layout>,t:number,height=0,pitch=0,call=0){
  const {body,wX,wY,reach}=s;
  const x=wX+5*body*Math.sin(t*.7);
  const y=wY+height*reach+11*body*Math.sin(t*1.05);
  const tilt=pitch-.044+.034*Math.cos(t*1.8-.6);
  const point=lamp(t,call);
  const light={
    x:x+body*(point.x*Math.cos(tilt)-point.y*Math.sin(tilt)),
    y:y+body*(point.y*Math.cos(tilt)+point.x*Math.sin(tilt))
  };
  return {x,y,tilt,light};
}
export function rider(c:Brush,s:Scene,t:number,height=0,pitch=0,call=0){
  const {x,y,tilt}=pilot(s,t,height,pitch,call);
  at(c,x,y,s.body,tilt,()=>crew(c,t,call));
}
