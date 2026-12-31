import {at,glow,ink,random,shape,spot,spark,wash,type Brush} from '../voyage/art';
import type {Light} from './sky';

function house(c:Brush,p:Light,rng:()=>number){
  const high=rng()<.4;
  const tower=high&&rng()>.74;
  const floor=high?-15:0;
  const body=rng()>.34?p.fold:p.ridge;
  c.fillStyle=p.pine;c.fillRect(-16,-28+floor,34,31-floor);
  c.fillStyle=body;c.fillRect(-15,-26+floor,20,29-floor);
  at(c,0,floor,1,0,()=>{
    if(tower){
      shape(c,'M-20-26L-5-67L21-26Z',p.pine,'');
      shape(c,'M-20-26L-5-67L-2-48L-6-49L-9-41L-10-44Z',p.snow,'');
      spot(c,-5,-68,2,'#ffdd79');
      spark(c,-5,-69,6,'#ffe7a2');
    }else{
      shape(c,'M-20-26L-5-41H11L20-26Z',p.pine,'');
      shape(c,'M-21-26L-5-43L11-42L22-26L-1-28L-6-36Z',p.snow,'');
      shape(c,'M-6-35L-2-28L-18-26Z',body,'');
    }
  });
  const window=()=>rng()<.17+.7*p.night?'#ffe499':p.blue;
  for(let x=-11;x<16;x+=7)for(let y=-11;y>=floor-22;y-=10){
    c.fillStyle=window();c.fillRect(x,y,3.4,5.6);
  }
}

function glen(c:Brush,w:number,p:Light,rng:()=>number,j:number){
  const unit=Math.min(1.05,Math.max(.46,w/1430));
  const elevation=(x:number)=>648+j*104+29*Math.sin(x/137+j)+15*Math.sin(x/64+3*j);
  const forest=new Path2D();
  forest.moveTo(-20,1010);
  for(let x=-20;x<w+25;x+=unit*(5+6*rng())){
    const y=elevation(x),h=(11+rng()**2*37)*unit;
    forest.lineTo(x-6*unit,y);forest.lineTo(x,y-h);forest.lineTo(x+7*unit,y);
  }
  forest.lineTo(w+25,1010);forest.closePath();
  ink(c,forest,wash(c,631+j*103,895+j*104,[p.pine,p.fold,p.ridge]));
  const slope=new Path2D();
  slope.moveTo(-10,1010);
  for(let x=-10;x<w+17;x+=12)slope.lineTo(x,elevation(x)+10);
  slope.lineTo(w+27,1010);slope.closePath();
  ink(c,slope,wash(c,618+j*92,751+j*107,[p.snow,p.blue,p.ridge]));
  for(let x=-8;x<w+29;){
    const s=unit*(.45+rng()*.69+.1*j);
    const y=elevation(x)+rng()*23;
    spot(c,x+5*s,y+3*s,25*s,p.pine+'62',4*s);
    at(c,x,y,s,0,()=>house(c,p,rng));
    if(rng()>.4){
      c.save();c.globalAlpha=.25+.75*p.night;
      glow(c,x,y-s*11,s*45,'#ff9437a6',s*31);
      c.restore();
    }
    x+=(30+119*rng()**6)*s;
  }
  const lamps=new Path2D();
  for(let x=0;x<w;x+=4+rng()*7){
    const y=41+elevation(x-19)+3*rng();
    lamps.rect(x,y,1+unit*2,1+unit*2);
  }
  ink(c,lamps,'#ffdb7c');
}

export function village(c:Brush,w:number,p:Light){
  c.save();
  const rng=random(55479);
  glen(c,w,p,rng,0);
  c.fillStyle=wash(c,572,727,[p.ridge+'00',p.blue+'b3']);c.fillRect(0,572,w,428);
  glen(c,w,p,rng,1);
  c.restore();
}
