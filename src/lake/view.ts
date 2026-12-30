import {type Brush,at,glow,height,ink,layer,origin,random,shore,span,spark,spot,stroke,width} from './brush';
import type {Magic} from './magic';
import {night} from './night';
import {bank,fire,light} from './bank';
import {rangeAndWater} from './range';

// View is expressed in lake coordinates. The shore is a separate, nearer
// plane. A small difference in travel gives trees parallax against the stars.
export function landscape(){
  const far=layer(width,height);
  night(far);
  rangeAndWater(far);
  const near=layer(width,height-360);
  bank(near);
  return {far:far.canvas,near:near.canvas};
}
export function camera(w:number,h:number,x:number){
  const scale=Math.max(w/3800,h/height);
  const reach=Math.min(span,(width-w/scale)/2);
  const shift=x*reach;
  return {scale,reach:reach*.9,x:origin+shift*.9,front:origin+shift,y:height*.5,w:w/scale,h:h/scale};
}

function campfire(c:Brush,t:number){
  at(c,fire.x,fire.y,1,0,()=>{
    glow(c,0,-27,121+Math.sin(t*4)*6,'#ff622780');
    glow(c,0,-22,58,'#ff9c25b3');
    stroke(c,'M-27 -8L17 4M25 -7L-21 5','#431f33',11);
    stroke(c,'M-27 -10L17 2M25 -9L-21 3','#d15b30',4);
    for(let i=0;i<3;i++){
      c.save();
      c.translate(0,-2);
      c.scale(1-i*.24,1-i*.23+Math.sin(t*8+i*4)*.11);
      c.rotate(Math.sin(t*4+i*1.5)*.075);
      ink(c,'M-19 -1Q-24 -14 -17 -24L-15 -17Q-5 -29 -12 -42Q0 -40 -1 -67Q12 -55 13 -25L18 -37Q28 -17 16 -1Z',['#ff642e','#ffbc25','#fff7ac'][i]);
      c.restore();
    }
    for(let i=0;i<16;i++){
      const u=(i*.419+t*(.4+i%4*.09))%1;
      c.globalAlpha=1-u;
      spot(c,Math.sin(4*i+u*6)*(12+u*12),-25-92*u,2.3-u,'#ffda64');
    }
  });
}

export function draw(c:Brush,layers:ReturnType<typeof landscape>,x:number,t:number,magic:Magic){
  const {width:w,height:h}=c.canvas;
  const view=camera(w,h,x);
  const left=view.x-view.w/2,top=view.y-view.h/2;
  c.save();
  c.scale(view.scale,view.scale);
  c.translate(-left,-top);
  c.drawImage(layers.far,0,0);
  const rand=random(702);
  for(let i=0;i<124;i++){
    const px=rand()*width,py=rand()*402+25;
    if(px<left-20||px>left+view.w+20)continue;
    const a=.5+.5*Math.sin(t*(1+i%4*.3)+i*2.78);
    c.globalAlpha=.12+.8*a;
    spark(c,px,py,3+4*a);
  }
  for(let i=0;i<170;i++){
    const px=rand()*width,py=shore+rand()*135;
    if(px<left-30||px>left+view.w)continue;
    const phase=t*.84+i;
    c.globalAlpha=.22+.18*Math.sin(phase*2);
    c.fillStyle=i%4?'#92edff':'#ffde9f';
    c.fillRect(px+9*Math.cos(phase),py,14+8*Math.cos(phase*.71),1.5);
  }
  c.globalAlpha=1;
  magic.paint(c,view.x,view.w,t,view.h,view.reach);
  c.translate(view.x-view.front,0);
  if(view.front+view.w/2>light.x-500){
    at(c,light.x,light.y,1,-.16+Math.sin(t*.5)*.19,()=>{
      const beam=c.createLinearGradient(0,0,540,0);
      beam.addColorStop(0,'#fff5b584');beam.addColorStop(1,'#ffe8bf00');
      ink(c,'M0 7L555 62V-78L0 -7Z',beam);
    });
  }
  c.drawImage(layers.near,0,360);
  if(Math.abs(view.front-fire.x)<view.w/2+120)campfire(c,t);
  for(let i=0;i<156;i++){
    const px=rand()*width+Math.cos(t*.78+i)*26,py=655+132*rand()+Math.sin(t*1.2+i)*17;
    if(Math.abs(px-view.front)>view.w/2+20)continue;
    c.globalAlpha=.52+.48*Math.sin(t*2+i*13);
    glow(c,px,py,10,'#ffe23599');spot(c,px,py,1.6,'#fffc9f');
  }
  c.restore();
}
