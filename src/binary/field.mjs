import {homeLights,nova,twinkle} from './lanterns.mjs';
import {stops} from './gravity.mjs';

const tau=2*Math.PI;
const plasma=new Image();
plasma.src='/orbits/plasma.webp';

// Reconstruct the pair's circular approach, including the paused opening frame.
export function initialTrails({bodies}){
  return new Map(bodies.map(b=>[b,Array.from({length:78},(_,i)=>{
    const angle=(i-77)*b.vy/b.x/18;
    return [b.x*Math.cos(angle),b.x*Math.sin(angle)];
  })]));
}
export function dust(w,h){
  const sky=document.createElement('canvas');
  sky.width=w;sky.height=h;
  const c=sky.getContext('2d');
  for(let i=1;i<w*h/1650;i++){
    const x=i*673.224%w,y=i*i*591.341%h;
    c.globalAlpha=.3+.7*(i%11)/11;
    const r=i%5===0?1.7:1;
    c.fillStyle=i%3?'#e6f5ff':'#ffdd97';
    c.fillRect(x,y,r,r);
    if(i%123===0){
      c.fillRect(x-4,y,9,1);c.fillRect(x,y-5,1,11);
      glow(c,x,y,8,'#fbd686ba');
    }
  }
  return sky;
}
function disk(c,x,y,r,fill){
  c.beginPath();
  c.arc(x,y,r,0,tau);
  c.fillStyle=fill;
  c.fill();
}
function glow(c,x,y,r,color){
  const grad=c.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color);
  grad.addColorStop(1,color.slice(0,7)+'00');
  disk(c,x,y,r,grad);
}
function globe(c,b,time){
  const {x,y,r,color,kind}=b;
  c.save();
  c.translate(x,y);
  if(b.courier&&!b.stamped){
    glow(c,0,0,38,'#ffcf6388');
    c.rotate(Math.atan2(b.vy,b.vx));
    c.fillStyle='#fff7cc';
    c.beginPath();c.moveTo(17,0);c.lineTo(-12,-10);c.lineTo(-7,0);c.lineTo(-12,10);c.fill();
    c.fillStyle='#ff9951';c.beginPath();c.moveTo(17,0);c.lineTo(-7,0);c.lineTo(-12,10);c.fill();
  }else if(kind==='hole'){
    c.rotate(-.32);
    glow(c,0,0,r*3,'#ff6c35cf');
    disk(c,0,0,r+3,'#ffcf87');
    disk(c,0,0,r,'#040618');
    for(let i=1;i<6;i++){
      c.beginPath();
      c.ellipse(0,0,r*(1.5+.17*i),r*(.18+.05*i),0,-.4,Math.PI+.4);
      c.lineWidth=2;
      c.strokeStyle=i%2?'#ff853d':'#fff0a1';
      c.stroke();
    }
  }else{
    const star=kind==='sun';
    glow(c,0,0,r*(star?4:2),color+(star?'cc':'66'));
    if(star){
      for(let i=0;i<32;i++){
        c.rotate(tau/32);
        disk(c,r*.96,0,r*(.09+.06*Math.sin(i*13+time*3)),color);
      }
    }
    disk(c,0,0,r+1.5,star?'#fffbdc':'#0f1435');
    const light=c.createRadialGradient(-r*.3,-r*.36,0,0,0,r);
    light.addColorStop(0,'#fffdea');
    light.addColorStop(.74,color);
    light.addColorStop(1,star?'#fff8d2':'#6182be');
    disk(c,0,0,r,light);
    if(star&&plasma.naturalWidth){
      c.save();
      c.beginPath();c.arc(0,0,r-1,0,tau);c.clip();
      c.rotate(time*(color==='#6edfff' ? .28 : -.28));
      c.globalCompositeOperation='overlay';
      c.drawImage(plasma,-1.3*r,-1.3*r,2.6*r,2.6*r);
      c.restore();
    }
    c.strokeStyle='#fff9de';
    c.lineWidth=star?3:1.6;
    c.beginPath();
    if(star)c.arc(0,0,r*.73,3.5,4.34);
    else c.ellipse(0,0,r*1.65,r*.34,-.42,-.6,Math.PI+.6);
    c.stroke();
    if(b.stamped)disk(c,0,0,3,'#ff583e');
  }
  c.restore();
}
function mailbox(c,x,y,scale,age){
  c.save();
  c.translate(x,y);
  glow(c,0,0,50,'#ffbb3670');
  c.strokeStyle='#ffdd73';
  c.lineWidth=2;
  c.beginPath();
  c.setLineDash([5,4]);
  c.lineDashOffset=-age*7;
  c.arc(0,0,23,0,tau);
  c.stroke();
  c.setLineDash([]);
  c.scale(scale,scale);
  c.font='bold 13px system-ui';
  c.textAlign='center';
  c.fillStyle='#fff2ae';
  c.shadowBlur=4;
  c.shadowColor='#000820';
  c.fillText('投递口',0,-Math.max(23,33/scale));
  c.rotate(-.15);
  c.fillStyle='#fff5ce';
  c.beginPath();c.roundRect(-15,-10,30,20,3);c.fill();
  c.strokeStyle='#c45031';
  c.beginPath(); c.moveTo(-13,-8); c.lineTo(0,2); c.lineTo(13,-8); c.stroke();
  disk(c,0,2,4,'#fc643a');
  c.restore();
}
export function renderField(ctx,view,world,trails,bursts,aim,focus){
  const {w,h,scale}=view;
  ctx.clearRect(0,0,w,h);
  ctx.drawImage(view.dust,0,0);
  twinkle(ctx,view,view.time);
  ctx.save();
  ctx.translate(w/2,h/2);
  ctx.scale(scale,scale);
  ctx.lineCap='round';
  for(const b of world.bodies){
    const line=trails.get(b);
    if(!line)continue;
    ctx.strokeStyle=b.color;
    ctx.lineWidth=(b.kind==='sun'||b.courier?3:1.8)/scale;
    for(let i=1;i<line.length;i++){
      ctx.globalAlpha=i/line.length*.66;
      ctx.beginPath();
      ctx.moveTo(...line[i-1]);ctx.lineTo(...line[i]);ctx.stroke();
      if(b.kind==='sun'||b.courier){
        const [x,y]=line[i];
        disk(ctx,x+Math.sin(i*31)*6,y+Math.sin(i*17)*6,1.3/scale,b.color);
        disk(ctx,x+Math.cos(i*13)*10,y+Math.cos(i*37)*10,.9/scale,'#fffbdd');
      }
    }
  }
  ctx.globalAlpha=1;
  for(const b of world.bodies)globe(ctx,b,world.age);
  for(const {x,y,age,size,color,type} of bursts){
    ctx.globalAlpha=(1-age)**2;
    glow(ctx,x,y,size*age+25,color);
    if(type==='nova')nova(ctx,x,y,age,size);
    if(type==='mail'){
      ctx.save();
      ctx.fillStyle='#fff3a7';
      ctx.globalAlpha=1-age;
      for(let i=0;i<14;i++){
        ctx.save();ctx.translate(x,y);ctx.rotate(i*tau/14);ctx.translate(0,age*size);
        ctx.rotate(.45+i*.54+age*tau);ctx.fillRect(-5,-3,10,6);ctx.restore();
      }
      ctx.restore();
    }
    ctx.strokeStyle='#ffda8c';
    ctx.beginPath();ctx.arc(x,y,age*size,0,tau);ctx.stroke();
    for(let n=0;n<50;n++){
      const rad=age*size*(.45+(n*19%43)/70);
      disk(ctx,x+Math.cos(n*2.4)*rad,y+Math.sin(n*2.4)*rad,n%3+1,n%2?color:'#fffbe0');
    }
  }
  ctx.globalAlpha=1;
  if(view.home===null||aim)mailbox(ctx,...stops[world.delivered%stops.length],Math.max(.84,1/scale),world.age);
  if(aim){
    const [x,y,dx,dy]=aim.args;
    const color=aim.delivered?'#70ffbb':'#ffedaf';
    for(const [u,v] of aim.path)disk(ctx,u,v,1.55/scale,color);
    if(aim.delivered){
      const [tx,ty]=stops[world.delivered%stops.length];
      glow(ctx,tx,ty,60,'#7affbc99');
      ctx.strokeStyle=color;ctx.lineWidth=2/scale;
      ctx.beginPath();ctx.arc(tx,ty,33,0,tau);ctx.stroke();
    }
    ctx.strokeStyle='#ffde61';ctx.lineWidth=2/scale;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();
    disk(ctx,x,y,9,'#fff7dd');
    disk(ctx,x+dx,y+dy,4/scale,'#ffde61');
  }else if(focus){
    ctx.beginPath();ctx.arc(focus.x,focus.y,11/scale,0,tau);
    ctx.strokeStyle='#fff';ctx.lineWidth=2/scale;ctx.stroke();
  }
  ctx.restore();
  if(view.home!==null)homeLights(ctx,view,view.home);
}
