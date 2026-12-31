import type {Moment} from './field';
import type {Sky} from './steer';
import {type Brush,mist,spark,stops} from './instruments';
import {pose} from './pose.mjs';
import {TAU,mix,fade,starAngle} from './time.mjs';

export const lights=[
  {name:'琥珀',core:'#fff1ad',aura:'#ff952f'},
  {name:'冰川',core:'#b7faff',aura:'#3fceff'},
  {name:'桃花',core:'#ffc1ca',aura:'#ff568b'},
  {name:'紫藤',core:'#e5caff',aura:'#9f79ff'}
];

export function beam(c:Brush,x:number,y:number,r:number,tint=0){
  const {core,aura}=lights[tint]||lights[0];
  c.save();c.translate(x,y);c.scale(r,r);
  mist(c,0,0,3.45,aura+'30');
  mist(c,0,0,1.696,aura+'94');
  c.globalCompositeOperation='lighter';
  mist(c,0,0,.812,aura+'d0');
  mist(c,0,0,.473,core+'d4');
  spark(c,0,0,1.31,core,1.22);
  spark(c,0,0,.967,'#ffffff',1.31);
  c.scale(1,.052);mist(c,0,0,2.31,aura+'6d');
  c.restore();
}

function direction(c:Brush,box:Sky,u:number){
  const a=starAngle(u)-box.m(.268,0);
  const r=box.radius*1.035;
  c.save();
  c.globalAlpha*=1-fade(.014,.105,u);
  c.translate(box.x,box.y);c.rotate(a);
  const tip=box.m(.356,.274);
  const weight=Math.min(1.45,Math.max(.86,box.unit/746));
  c.lineWidth=1.22*weight;c.lineCap='round';c.lineJoin='round';
  c.strokeStyle=stops(c.createLinearGradient(0,-r*tip,0,0),[[0,'#ffdb82'],[1,'#ffdc7d00']]);
  c.beginPath();c.arc(0,0,r,-tip,-.066);c.stroke();
  c.rotate(-tip);
  c.translate(r,0);
  c.scale(weight,weight);
  c.shadowColor='#140900';c.shadowBlur=4;c.shadowOffsetY=1;
  c.strokeStyle='#ffe08a';c.lineWidth=1.42;
  for(let i=0;i<2;i++){
    c.beginPath();c.moveTo(-5.8,3-i*8);c.lineTo(0,-4.8-i*8);c.lineTo(5.8,3-i*8);c.stroke();
  }
  c.restore();
}

export function stringOfLight(c:Brush,box:Sky,f:Moment,tint=0,held=false,pulse=0){
  const {u,star:[x,y]}=f;
  const {core,aura}=lights[tint]||lights[0];
  const r=Math.min(26,Math.max(13.2,.0213*box.unit))*(1+.06*pulse+(held ? .159 : 0));
  const q=pose(box,f);
  const transfer=fade(.24,.76,q.swap);
  const reach=fade(.197,.463,u)*(1-fade(.749,.976,u));
  const lead=(1-reach)*.416*(1-f.vanish);
  for(let i=0;i<2;i++){
    const share=i===0?1-transfer:transfer;
    if(!(share*(reach+lead)>0))continue;
    const [a,b]=q.paws[i];
    c.save();
    c.globalAlpha*=share*(reach+lead);
    const path=new Path2D();
    path.moveTo(a,b);
    path.bezierCurveTo(mix(a,x,.17),b+(y-b)*.741,mix(a,x,.894),b+(y-b)*.347,x,y);
    c.strokeStyle=aura+'32';
    c.lineWidth=r*.321;c.stroke(path);
    c.strokeStyle=core;c.lineWidth=Math.max(.87,.081*r);
    c.shadowBlur=r*.73;c.shadowColor=aura;
    c.stroke(path);
    beam(c,a,b,r*.294,tint);
    c.restore();
  }
  if(u<.105&&!held)direction(c,box,u);
  beam(c,x,y,r,tint);
  if(f.vanish>0){
    c.save();c.translate(x,y);
    c.globalAlpha*=f.vanish;
    c.strokeStyle=core+'a1';c.lineWidth=.87;
    c.setLineDash([2,5]);
    c.beginPath();c.arc(0,0,r*2.17+pulse*1.7,0,TAU);c.stroke();
    c.restore();
  }
}
