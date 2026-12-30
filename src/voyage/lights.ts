import {type Brush,at,glow,gold,ivory,paint,random,spark,spot,tau} from './art';
import {type Scene,anchorage,pilot,rider} from './scene';

type Point={x:number,y:number};
export const duration=2.85;
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const soften=(x:number)=>clamp(x)**2*(3-2*clamp(x));
export function signal(age:number,lit:boolean,repeat=false){
  if(age<0||age>=duration)return {call:0,bright:Number(lit),u:0,pulse:0,tail:0};
  const call=soften(age/.38)*soften((duration-age)/.66);
  const u=soften((age-.24)/1.34);
  const pulse=clamp((age-1.45)/1.4);
  return {
    call,u,pulse,tail:soften((age-1.06)/1.09),
    bright:repeat?1:soften((age-1.31)/.54)
  };
}
function arc(s:Scene,from:Point,to:Point){
  const span=to.x-from.x;
  const h=s.h*(s.tall?.054:.095);
  const a=s.tall?{x:from.x+s.body*88,y:from.y-h}:{x:from.x+span*.32,y:from.y-h};
  const b=s.tall?{x:Math.min(.956*s.w,to.x+.35*s.w),y:to.y-h*2}:{x:from.x+span*.76,y:to.y-h*1.5};
  return (u:number)=>{
    const f=1-u;
    return {
      x:f*f*f*from.x+3*f*f*u*a.x+3*f*u*u*b.x+u*u*u*to.x,
      y:f*f*f*from.y+3*f*f*u*a.y+3*f*u*u*b.y+u*u*u*to.y
    };
  };
}
function relay(c:Brush,s:Scene,t:number,start:Point,end:Point,u:number,tail:number){
  if(u<=0||tail>=1)return;
  const path=arc(s,start,end);
  const head=path(u),back=path(tail);
  const streak=new Path2D();
  streak.moveTo(back.x,back.y);
  for(let j=1;j<=45;j++){
    const p=path(tail+(u-tail)*j/45);
    streak.lineTo(p.x,p.y);
  }
  const scale=s.body;
  const g=c.createLinearGradient(back.x,back.y,head.x,head.y);
  g.addColorStop(0,'#fffaf200');g.addColorStop(.58,'#ffe59e');g.addColorStop(1,'#fffceb');
  c.save();c.globalAlpha*=Math.sin(Math.PI*clamp((u-tail)*.45));
  paint(c,streak,'','#ff96474c',scale*10);
  paint(c,streak,'',g,scale*3);
  const rand=random(19833);
  for(let i=0;i<64;i++){
    const pos=rand();
    const p=path(tail+(u-tail)*pos);
    const amp=scale*(1-pos)*44;
    const x=p.x+Math.sin(2.1*t+i*34)*amp*rand();
    const y=p.y+Math.sin(3.8*t+i)*amp*rand();
    const r=scale*(1.6+rand()*4);
    if(i%6===1)spark(c,x,y,r*1.61,ivory);
    else spot(c,x,y,r*.76,i%3?gold:'#fffdf1');
  }
  c.restore();
  c.save();c.globalAlpha*=soften((1-tail)*3);
  glow(c,head.x,head.y,scale*53,'#ffac1fe6');
  spot(c,head.x,head.y,scale*9,gold);
  spark(c,head.x,head.y,scale*(17+3*Math.cos(t*8)),'#ffffdf');
  c.restore();
}
function answer(c:Brush,s:Scene,point:Point,f:number){
  if(f<=0||f>=1)return;
  c.save();
  c.translate(point.x,point.y);c.scale(s.scale,s.scale);
  c.globalAlpha*=Math.min(1,6*f)*Math.sqrt(1-f);
  const rad=112*(1-(1-f)**3);
  glow(c,0,0,144*(1-f)+28,'#ffcc46a4');
  for(const k of [1,.79]){
    c.beginPath();c.arc(0,0,rad*k,0,tau);c.lineWidth=2*(1-f)+.75;
    c.strokeStyle='#fff2ae96';c.stroke();
  }
  const rand=random(23737);
  for(let i=0;i<38;i++){
    const theta=i*2.4;
    const r=rad*(.63+rand()*.86);
    const x=Math.cos(theta)*r,y=Math.sin(theta)*r+f*f*54;
    const s=rand()*7+2;
    if(i%3===1){
      spot(c,x,y,s*.55,gold);
    }else{
      glow(c,x,y,s*2.8,'#ffb825b0');
      spark(c,x,y,s,ivory);
    }
  }
  c.restore();
}
function wake(c:Brush,t:number){
  const rand=random(3744);
  for(let i=0;i<40;i++){
    const age=(i/40+t*(.29+.13*rand()))%1;
    const x=-116-337*age,y=26*Math.sin(1.8*t-age*6.3)-9+age*(rand()-.54)*118;
    const r=rand()*5.8+2;
    c.save();c.globalAlpha*=Math.sin(Math.PI*age)**.67;
    if(i%5===0){
      glow(c,x,y,r*3,'#ffcf6388');
      spark(c,x,y,r);
    }else if(i%3===1){
      c.strokeStyle='#e2fdffac';c.lineWidth=1.55;
      c.beginPath();c.arc(x,y,r*.73,0,tau);c.stroke();
      spot(c,x+r*.22,y-r*.37,r*.16,ivory);
    }else spot(c,x,y,r*.4,i%2?'#cfeeff':ivory);
    c.restore();
  }
}
export function flight(c:Brush,s:Scene,t:number,height:number,pitch:number,animation:ReturnType<typeof signal>){
  const {call,u,pulse,tail}=animation;
  const {x,y,tilt,light}=pilot(s,t,height,pitch,call);
  const {target}=anchorage(s,t);
  at(c,x,y,s.body,tilt,()=>wake(c,t));
  rider(c,s,t,height,pitch,call);
  relay(c,s,t,light,target,u,tail);
  answer(c,s,target,pulse);
}
