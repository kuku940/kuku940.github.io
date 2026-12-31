import {at,glow,ink,random,spot,spark,stroke,tau,wash,type Brush} from '../voyage/art';
import {ring} from './enamel';
import type {light} from './weather.mjs';

export type Light=ReturnType<typeof light>;

// The landscape is a thousand units tall. Geometry is stable while the
// visitor spins the clock through a whole day.
function milkyWay(c:Brush,w:number){
  const rand=random(4432);
  const axis=(x:number)=>45+345*(1-x/w)+49*Math.sin(6*x/w);
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<w/13;i++){
    const x=rand()*w,r=46+rand()*132;
    glow(c,x,axis(x)+68*(rand()-.5),r,i%2?'#4ad6e60f':'#b98ee815',r*.64);
  }
  for(let i=0;i<w*1.2;i++){
    const x=rand()*w;
    const y=axis(x)+155*(rand()+rand()+rand()-1.5);
    spot(c,x,y,.3+rand()*1.2,i%2?'#b1bfff65':'#ffe0be60');
  }
  for(let i=0;i<w*.47;i++){
    const x=w*rand(),y=rand()*630,r=rand()**4;
    spot(c,x,y,.52+1.7*r,i%2?'#fdfbe7ad':'#99d8ffdf');
    if(r<.79)continue;
    glow(c,x,y,16,'#ffd8a655');
    spark(c,x,y,3+5*rand(),'#fffce1');
  }
  c.restore();
}

function moon(c:Brush){
  glow(c,0,0,186,'#fcffbb60');
  glow(c,0,0,96,'#ffbe627d');
  ring(c,71,'#fdf39668',1.3);ring(c,75,'#fefaa221',1.5);
  spot(c,0,0,52,'#2745787a');
  const path='M25-45C-23-75-80-5-35 38C-4 67 43 49 51 14C29 31-4 26-11 0Q-17-30 25-45Z';
  ink(c,path,wash(c,-50,48,['#fffceb','#fff5bd','#ffd372']));
  stroke(c,'M-20-45Q-48-32-47-5M-41 20Q-28 44-7 45','#fffde4',3);
  spark(c,27,-9,15,'#fff9ce');spark(c,49,-33,5,'#fff3a0');
  glow(c,27,-9,34,'#ffdd7888');
  spark(c,-50,30,10,'#fffce0');
}

function sun(c:Brush){
  glow(c,0,0,327,'#ffdc6f9f');
  glow(c,0,0,136,'#fff3adcf');
  for(let i=0;i<24;i++){
    c.rotate(tau/24);
    ink(c,i%2?'M0-96L3-68H-3Z':'M0-83L2-68H-2Z','#ffce65e6');
  }
  ring(c,63,'#ffdc71c9',2.8);
  spot(c,0,0,54,wash(c,-54,54,['#ffffff','#fff8cc','#ffb54f']));
}

export function projection(w:number,body:Light['sun']){
  const s=Math.min(1,w/750);
  const x=Math.max(70*s,Math.min(w-70*s,w*body.x));
  const narrow=Math.max(0,1-w/990);
  const y=body.y*1000-narrow*Math.max(0,body.y-.22)*1190;
  return {x,y,s};
}

export function sky(c:Brush,w:number,p:Light){
  c.save();c.lineCap=c.lineJoin='round';
  c.fillStyle=wash(c,0,670,[p.zenith,p.high,p.low,p.horizon]);c.fillRect(0,0,w,1000);
  if(p.night>.01){
    c.save();c.globalAlpha=p.night;milkyWay(c,w);c.restore();
  }
  for(const body of [p.moon,p.sun]){
    if(!body.alpha)continue;
    const isMoon=body===p.moon;
    c.save();c.globalAlpha=body.alpha;
    const {x,y,s}=projection(w,body);
    if(!isMoon)glow(c,x,y,Math.min(1100,w),'#ffe1a85c',360);
    at(c,x,y,s,0,()=>isMoon?moon(c):sun(c));
    c.restore();
  }
  c.restore();
}
