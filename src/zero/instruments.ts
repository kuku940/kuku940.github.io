import {pod} from './frame.mjs';
import {pose} from './pose.mjs';
import type {Moment} from './field';
import type {Sky} from './steer';
import {TAU,mix,fade} from './time.mjs';

export type Brush=CanvasRenderingContext2D;
type Dye=CanvasGradient|string;
export function stops(g:CanvasGradient,pairs:[number,string][]){
  for(const [t,color] of pairs)g.addColorStop(t,color);
  return g;
}
export function mist(c:Brush,x:number,y:number,r:number,tint:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
export function spark(c:Brush,x:number,y:number,a:number,color:Dye='#ffd57a',stretch=1.16){
  c.save();c.translate(x,y);c.scale(a,a*stretch);
  c.fillStyle=color;c.beginPath();c.moveTo(0,-1);
  for(let j=0;j<4;j++){
    c.bezierCurveTo(.094,-.118,.122,-.079,1,0);
    c.rotate(TAU*.25);
  }
  c.fill();c.restore();
}

export function dial(c:Brush,box:Sky,f:Moment){
  const {unit,m}=box;
  const {ring,turn,u}=f;
  const rx=ring.width*mix(m(1.17,1.866),1.171,turn);
  const ry=ring.height*mix(m(1.32,1.296),1.645,turn);
  const gap=m(.21,.37);
  const shift=-gap+turn*.157-u*5.385;
  c.save();
  const actor=pose(box,f);
  const ox=ring.x-ring.width*m(0,.133)*(1-turn);
  const roll=mix(-.218,ring.roll,turn);
  const dx=actor.x-ox,dy=actor.y-ring.y+.086*f.scale;
  const edge=Math.atan2((dy*Math.cos(roll)-dx*Math.sin(roll))/ry,
    (dx*Math.cos(roll)+dy*Math.sin(roll))/rx);
  const reach=Math.hypot(rx*Math.sin(edge),ry*Math.cos(edge));
  const opening=.659*f.scale/reach*(1-turn);
  c.translate(ox,ring.y);
  c.rotate(roll);
  c.globalAlpha*=1-f.vanish;
  const weight=Math.min(1.34,Math.max(.76,unit/824));
  c.lineWidth=.74*weight;
  const gold=stops(c.createLinearGradient(-rx,0,rx,0),[
    [0,'#fcc574df'],[.21,'#a564217f'],[.517,'#ffd17fc6'],[.74,'#8f653c94'],[1,'#efbe7adc']
  ]);
  c.strokeStyle=gold;
  c.beginPath();
  c.ellipse(0,0,rx,ry,0,edge+opening,edge+TAU-opening);c.stroke();
  for(let i=0;i<24;i++){
    const t=shift+TAU*i/24;
    if(opening>0&&Math.cos(t-edge)>Math.cos(opening+.026))continue;
    if(i%3===0){
      const x=Math.cos(t)*rx,y=Math.sin(t)*ry;
      mist(c,x,y,weight*14,'#ef931a55');
      spark(c,x,y,weight*(i%6===0?9:6));
      continue;
    }
    const ticks=i%3===1?2:1;
    c.beginPath();
    for(let j=-ticks;j<=ticks;j++){
      const a=t+j*.0173;
      const x=Math.cos(a),y=Math.sin(a);
      const len=Math.hypot(x*ry,y*rx);
      const h=weight*(j===0?12:Math.abs(j)===1?7.1:4.03);
      const dx=h*x*ry/len,dy=h*y*rx/len;
      c.moveTo(x*rx-dx*.75,y*ry-dy*.75);c.lineTo(x*rx+dx,y*ry+dy);
    }
    c.stroke();
  }
  c.restore();
}

// The local coordinate system points towards the sun. Shallow, offset
// radial gradients make each moon a crescent at a different phase.
export function moon(c:Brush,x:number,y:number,r:number,angle:number,lit=.085,blue=false){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
  mist(c,.66,0,.672,'#e297543d');
  c.beginPath();c.arc(0,0,1,0,TAU);c.clip();
  const day=blue?'#48799d':'#966946',night=blue?'#06152d':'#05070d';
  const g=stops(c.createRadialGradient(-1.07,.17,.14,-.651,0,1.665),[
    [0,night],[.496,night],[.874-lit*.21,blue?'#0d223f':'#0d101a'],
    [.944-lit*.42,day],[.969-lit*.22,'#ffc786'],[1,'#ffffe7']
  ]);
  c.fillStyle=g;c.fillRect(-1,-1,2,2);
  const shade=stops(c.createRadialGradient(-lit,0,.01,0,0,1),[
    [0,'#02041100'],[.88,'#0609170a'],[.975,'#ffe4b50d'],[1,'#ffcf8a2d']
  ]);
  c.fillStyle=shade;c.fillRect(-1,-1,2,2);
  if(r>34){
    c.fillStyle='#efb56174';
    let seed=613;
    for(let i=0;i<190;i++){
      seed=(seed*16807)%2147483647;
      const q=seed/2147483647;
      const u=.481+.5*Math.sin(i*1.23+q);
      const v=1.812*q-.87;
      c.fillRect(u,v,.022,.011+.013* Math.sin(i*1.71));
    }
  }
  c.restore();
}

export function orrery(c:Brush,box:Sky,f:Moment){
  const {unit,m,w,h}=box;
  const {u,river}=f;
  const drift=fade(.083,.592,u);
  const moons=[
    [m(.153,.196),m(.133,.193),.034,.097,.374,.032],
    [m(.079,.282),m(.565,.446),.009,.164,.662,.011],
    [m(.905,.931),m(.628,.722),.021,.927,.599,.03],
    [m(.805,.841),m(.803,.87),.012,.821,.71,.013]
  ];
  c.save();c.globalAlpha*=1-f.vanish;
  const actor=pose(box,f);
  const opacity=c.globalAlpha;
  const shoal=river>0?pod(box,u):[];
  for(let i=0;i<moons.length;i++){
    const [x,y,r,a,b,s]=moons[i];
    const px=w*mix(x,a,drift)-(.189-u)*unit*r*.714;
    const py=h*mix(y,b,drift)+Math.sin(u*10+i)*unit*r*.42;
    c.globalAlpha=opacity*fade(.52,.71,Math.hypot(px-actor.x,py-actor.y-f.scale*.113)/f.scale);
    for(const whale of shoal){
      const a=Math.cos(whale.angle),b=Math.sin(whale.angle);
      const x=px-whale.x,y=py-whale.y;
      const dist=Math.hypot(x*a-y*b,1.91*(x*b+y*a));
      c.globalAlpha*=1-river*(1-fade(.61,.73,(dist-unit*Math.max(r,s))/whale.width));
    }
    moon(c,px,py,mix(r,s,drift)*unit,Math.atan2(f.ring.y-py,f.ring.x-px),.084+i*.023+.148*river,false);
  }
  c.restore();
}
