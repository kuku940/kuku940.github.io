import {pilot} from '../lights/pilot';
import {whale} from '../lights/whale';
import {colors} from '../lights/lanterns';
import {miniature,gold,navy} from './isles.mjs';
import {light,turn} from './model.mjs';
import type {Dust} from './sparks';

const palette=colors.map(t=>Number.parseInt(t.slice(1),16));
const cyan=light(0x62fbff),rose=light(0xff638e);

function formation():Dust{
  const start=whale(),end=pilot();
  return (t,emit,density)=>{
    const phase=t%18;
    const u=Math.max(0,Math.min(1,(Math.min(phase,18-phase)-3.5)*.72));
    const q=u*u*(3-2*u);
    const size=.00412,glow=density<76?.132:.089;
    const heading=.184*Math.sin(t*.68);
    const c=Math.cos(heading),s=Math.sin(heading);
    for(let i=0;i<start.length;i++){
      const a=start[i],b=end[i];
      let y=-a.y;
      if(a.joint===1)y+=(-a.x-192)*.418*Math.sin(t*2.62);
      if(a.joint===2)y+=a.z*.122*Math.cos(t*2.62);
      const x=(a.x+(b.x-a.x)*q+12*(1-q))*size;
      y=(y*(1-q)-b.y*q)*size;
      const z=(a.z+(b.z-a.z)*q)*size;
      const power=(a.power*(1-q)+b.power*q)*(.83+.131*Math.sin(2.84*t+i*.051));
      const opacity=1-q*(1-q)*2.27;
      emit(x*c+z*s,1.507+y*.934+z*.355,-.042+z*c-x*s-y*.355,glow*power,
        palette[q>.5?b.tint:a.tint],Math.min(1,power*opacity));
    }
  };
}

export function showcase(){
  const {m,finish}=miniature(0x343077);
  const {drum,hoop,local,ball}=m;
  drum(navy,0,.114,0,1.071,.212,1.144,48);
  drum(0x392365,0,.212,0,1.126,.047,1.132,48);
  for(const r of [.224,.462,.74,1.089])hoop(r<.5?rose:cyan,0,.244,0,r,.014,40,6);
  hoop(gold,0,.158,0,1.111,.023,40,6);
  for(let i=0;i<7;i++)local(0,0,0,[i*turn/7],()=>{
    drum(navy,0,.271,.958,.105,.146,.093,12);
    local(0,.341,.961,[-.372,0,.108],()=>{
      drum(0x915cc9,0,.056,0,.091,.155,.137,14);
      drum(gold,0,.146,0,.146,.067,.147,14);
      ball(i%2?cyan:rose,0,.172,0,.135,.056,.134);
    });
  });
  return finish(formation());
}
