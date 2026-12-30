import {type Brush,at,glow,gold,ivory,paint,random,shape,spark,spot,wash} from './art';
import {type Scene} from './scene';

const tip=['#97fdff','#ffda8c','#ffb6cd'];
const flank=['#4791d3','#f36a52','#b668c8'];
const rim=['#214983','#9d474b','#794576'];
const progress=(x:number)=>Math.max(0,Math.min(1,x));
function calf(c:Brush,t:number,i:number){
  const light=tip[i],shade=flank[i],ink=rim[i];
  const up=Math.sin(3.5*t);
  const dy=up*11-4;
  at(c,-55,dy,1,-up*.4,()=>{
    shape(c,'M1 4Q-21 2-28-17Q-13-20-1-7Q-6-23 5-27Q16-10 4 4Z',
      wash(c,-22,4,[ivory,light,shade]),ink,2.4);
    shape(c,'M-25-16Q-10-15-5-6','',ivory,2.5);
  });
  const body=new Path2D();
  body.moveTo(-55,dy-4);
  body.bezierCurveTo(-25,dy+6,-25,-34,16,-36);
  body.bezierCurveTo(49,-39,76,-12,65,8);
  body.bezierCurveTo(53,38,-30,37,-55,dy+5);
  paint(c,body,wash(c,-36,22,['#fff5c6',light,shade]),ink,2.5);
  c.save();c.clip(body);
  shape(c,'M-35 16Q-5 19 10 10Q21 1 44 8Q55 12 66-1Q63 41-7 38Z',
    wash(c,5,32,[ivory,'#ffd4aa','#ee8e9c']),'');
  shape(c,'M-15-24Q8-40 36-30Q15-31-15-16Z',ivory,'');
  c.restore();
  at(c,-4,9,1,.18+.22*Math.cos(t*3.5),()=>{
    shape(c,'M-6-2L-28 24Q-4 23 8 3',wash(c,1,24,[light,shade]),ink,2.4);
    shape(c,'M-20 19L-8 4','',ivory,2);
  });
  if(Math.sin(t*2.5+i*3)<.35){
    shape(c,'M22-5Q29-16 36-6','', '#18264f',3.3);
  }else{
    spot(c,31,-6,4.5,'#18264f',5.5);spot(c,32,-8,1.9,'#fff');
  }
  spot(c,19,1,5.1,'#ff879a',2.8);
  shape(c,'M47 3Q57 10 66-2','',ink,2.4);
  spot(c,-19,-4,2.3,ivory);
  spark(c,-5,-12,6);
  spark(c,2,-21,2);
}
export function formation(s:Scene,t:number,age:number,height:number,i:number){
  const {w,h,tall,body}=s;
  const appear=progress((age-i*.55)/2.5);
  const lift=(1-appear)**3;
  const phase=t*1.9+i*2.56;
  const dx=tall?[.135,.21,.36][i]:[.115,.221,.387][i];
  const dy=tall?[.422,.474,.426][i]:[.619,.669,.626][i];
  const x=w*dx+body*(7*Math.sin(phase*.6)-130*lift);
  const y=h*dy+body*(9*Math.cos(phase)+148*lift)+Math.max(0,height)*s.reach*(tall?.19:.46);
  return {
    x,y,scale:body*[.72,.55,.62][i]*(1-lift*.43),
    tilt:-.16+.12*Math.sin(phase)-.49*lift,
    alpha:progress(appear*2.7)
  };
}
export function company(c:Brush,s:Scene,t:number,age:number,height:number){
  if(age<0)return;
  const dice=random(53);
  for(let i=0;i<3;i++){
    const {x,y,scale,tilt,alpha}=formation(s,t,age,height,i);
    c.save();c.globalAlpha*=alpha;
    at(c,x,y,scale,tilt,()=>{
      glow(c,0,0,119,tip[i]+'6a');
      for(let j=0;j<14;j++){
        const u=(dice()+t*.54)%1;
        spot(c,-44-u*66,Math.sin(t*3-i+5*u)*12+(dice()-.5)*68*u,1+dice()*3,j%3?ivory:tip[i]);
      }
      calf(c,t+i*1.12,i);
    });
    c.restore();
  }
}
// A brief shower is followed by a quiet flight in formation.
export function shower(c:Brush,s:Scene,age:number){
  if(age<0||age>7)return;
  const dice=random(966),{w,h}=s;
  for(let i=0;i<30;i++){
    const u=(age-dice()*5)/(1+dice()*.86);
    const x=(.14+dice()*1.19)*w-.54*h*u,y=h*(dice()*.31-.09+.39*u);
    const r=(.004+.005*dice())*h;
    if(u<=0||u>=1||x<0||x>w||y<0)continue;
    c.save();
    c.globalAlpha*=Math.sin(Math.PI*u)**2;
    at(c,x,y,r,.07,()=>{
      const g=c.createLinearGradient(0,0,25,-18);
      g.addColorStop(0,ivory);g.addColorStop(.3,tip[i%3]+'bd');g.addColorStop(1,tip[i%3]+'00');
      shape(c,'M0-.49L27-21L0 .54Z',g,'');
      glow(c,0,0,4.5,'#ffb434aa');
      spark(c,0,0,1.62,i%2?ivory:gold);
    });
    c.restore();
  }
}

// Let the pod catch up as their companion dives.
export function lead(height:number,age:number){
  const arrived=progress(age/1.65);
  return height-arrived*(.27+.35*Math.max(height,0)+.27*Math.min(height,0));
}
