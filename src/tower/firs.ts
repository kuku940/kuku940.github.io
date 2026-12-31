import {at,glow,ink,random,shape,spot,spark,stroke,wash,type Brush} from '../voyage/art';
import type {Light} from './sky';
import {lemon,foil} from './enamel';

function bough(c:Brush,p:Light){
  shape(c,'M-63 8Q-25-25 0-82Q21-30 63 8L43 4L51 13L14 7L22 16L-15 9L-31 19L-32 11Z',
    wash(c,-40,15,[p.ridge,p.pine]),p.pine,3);
  ink(c,'M-69 7Q-33-17-5-81Q0-89 6-75Q32-22 66 6Q56 14 38 0Q21 4 19-7Q8-1 0-11Q-24-4-26-2Q-37 10-44 2Q-57 14-69 7',
    wash(c,-36,9,[p.snow,p.blue]));
  stroke(c,'M-62 4Q-26-24-5-77Q0-89 5-74',p.ice,4);
}

function fir(c:Brush,p:Light,lit:boolean){
  c.lineCap=c.lineJoin='round';
  stroke(c,'M0-129V12',p.pine,16);
  at(c,0,-35,1,0,()=>bough(c,p));
  at(c,-4,-76,.82,0,()=>bough(c,p));
  at(c,0,-109,.62,0,()=>bough(c,p));
  at(c,0,-134,.46,0,()=>bough(c,p));
  if(!lit)return;
  stroke(c,'M-25-124Q-5-101 33-104M-43-84Q-5-65 45-70M-54-56Q-14-29 55-42',foil,2.4);
  for(const [x,y,tone] of [[-19,-119,1],[4,-106,0],[24,-105,2],[-31,-79,0],[-8,-72,2],[27,-70,1],[-45,-51,2],[-19,-41,1],[13,-38,0],[41,-41,1]]){
    const color=['#89fff9','#ffe560','#ff846a'][tone];
    glow(c,x,y,23,color+'bb');spot(c,x,y,5,color);spot(c,x-1,y-1,2.5,lemon);
  }
  glow(c,0,-176,50,'#ffcb51b8');
  spark(c,0,-176,23,foil);spark(c,0,-176,18,lemon);
}

export function foreground(c:Brush,w:number,p:Light){
  const rng=random(2027);
  const scale=Math.min(1.16,Math.max(.53,w/1400));
  const ground=(x:number)=>946-36*Math.cos(6.28*x/w)+18*Math.sin(x/88);
  c.save();
  for(let x=-38;x<w+80;x+=scale*(28+rng()*71)){
    const s=scale*(.3+rng()*.45);
    at(c,x,ground(x)+26,s,0,()=>fir(c,p,false));
  }
  const ridge=new Path2D();
  ridge.moveTo(-10,1010);
  for(let x=-10;x<=w+14;x+=8)ridge.lineTo(x,ground(x));
  ridge.lineTo(w+15,1010);ridge.closePath();
  ink(c,ridge,wash(c,890,1040,[p.ice,p.blue,p.fold]));
  for(const [x,s,lit] of [[.03,1.24,1],[.106,.78,0],[.884,.71,0],[.987,1.39,1]]){
    const y=ground(x*w)+66;
    spot(c,x*w,y-5,54*s*scale,p.pine+'66',10);
    at(c,x*w,y-8,scale*s,0,()=>fir(c,p,!!lit));
  }
  for(let i=0;i<w/15;i++){
    const x=w*rng();
    spark(c,x,ground(x)+rng()*71,1+rng()*5,p.ice);
  }
  c.restore();
}
