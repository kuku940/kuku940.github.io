import {type Brush,at,glow,shape,spot,spark} from '../voyage/art';
import type {snow} from './snow.mjs';

type Flakes=ReturnType<typeof snow>['flakes'];
function rosette(c:Brush){
  for(let i=0;i<3;i++){
    shape(c,'M0-1V1M-.28-.8L0-.54L.28-.8M-.28.8L0 .54L.28.8','','#f5ffff',.16);
    c.rotate(Math.PI/3);
  }
}
export function flurry(c:Brush,flakes:Flakes,front:boolean,t:number){
  c.save();
  for(const f of flakes){
    if((f.z>=0)!==front)continue;
    const r=f.r*(1+f.z*.00156);
    const pulse=Math.sin(t*2.6+f.phase);
    // Let the tiny face show through a passing flurry.
    const fade=front?Math.min(1,.11+((f.x+54)**2+(f.y+211)**2)/2900):.64;
    c.globalAlpha=(.7+pulse*.15)*fade;
    if(f.id%23===0){
      at(c,f.x,f.y,r*2.65,t*.35+f.phase,()=>rosette(c));
    }else if(f.id%9===0){
      spark(c,f.x,f.y,r*2.5,'#fff7c9');
      glow(c,f.x,f.y,r*5,'#ffe08a94');
    }else{
      if(r>3)glow(c,f.x,f.y,r*2.78,'#b0f8ffb5');
      spot(c,f.x,f.y,r,'#fbffff',r*(.76+.24*pulse));
    }
  }
  c.restore();
}
