import {randomFor,line} from './system.mjs';

const tau=Math.PI*2;
const sky=new Image(),texture=new Image();
export function background(){
  if(!sky.src)sky.src='/orbits/binary.webp';
  return sky.decode().catch(()=>{});
}
let atlas;
export async function loadStars(){
  texture.src='/orbits/plasma.webp';
  await texture.decode();
  let classic=matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2;
  try{ classic ||= localStorage.getItem('bubu-art')==='classic'; }catch{}
  if(!classic)atlas=(await import('./suns.mjs')).suns(texture);
}
export function dispose(){
  atlas?.dispose();
  atlas=null;
}
function flare(c,x,y,r){
  c.fillStyle='#fff7dd';
  c.beginPath();
  c.moveTo(x-r,y);
  c.quadraticCurveTo(x,y-1,x,y-r);
  c.quadraticCurveTo(x+1,y,x+r,y);
  c.quadraticCurveTo(x,y+1,x,y+r);
  c.quadraticCurveTo(x-1,y,x-r,y);
  c.fill();
}
function sun(c,sprite,{x,y,r},rgb,i,light,time){
  c.save();
  c.translate(x,y);
  c.scale(r,r);
  const tint='rgb('+rgb+')';
  const halo=c.createRadialGradient(0,0,.85,0,0,4+light);
  for(const [pos,alpha] of [[0,1],[.08,.62],[.24,.24],[.48,.08],[1,0]])halo.addColorStop(pos,'rgba('+rgb+','+alpha+')');
  c.fillStyle=halo;
  c.fillRect(-5,-5,10,10);
  c.strokeStyle=tint;
  c.lineWidth=.014;
  for(let k=0;k<380;k++){
    const a=k*2.4,d=1.04+Math.sin(k*7+time*2)**8*.24;
    c.globalAlpha=.18+.12*Math.cos(k+time);
    c.beginPath();
    c.moveTo(Math.cos(a),Math.sin(a));
    c.quadraticCurveTo(Math.cos(a+.04)*d,Math.sin(a+.04)*d,Math.cos(a+.08),Math.sin(a+.08));
    c.stroke();
  }
  c.globalAlpha=1;
  c.globalCompositeOperation='source-over';
  if(sprite)c.drawImage(sprite,i*256,0,256,256,-1,-1,2,2);
  else{
    c.save();
    c.beginPath();
    c.arc(0,0,1,0,tau);
    c.clip();
    c.fillStyle=tint;
    c.fill();
    if(texture.naturalWidth){
      c.rotate(time*(i?-1:1)*.13);
      c.globalCompositeOperation='screen';
      c.drawImage(texture,-1.5,-1.5,3,3);
    }
    c.restore();
  }
  c.strokeStyle='#fffdea';
  c.lineWidth=.035;
  c.beginPath();
  c.arc(0,0,1,0,tau);
  c.stroke();
  c.restore();
}
function heart(c,age,r,random){
  const t=Math.min(1,age/1.1),size=r*(1+.05*Math.sin(age*5));
  for(let k=0;k<460;k++){
    const a=tau*k/460;
    const scatter=(1-t)**2*r*4;
    const x=Math.sin(a)**3*size+(random()-.5)*(scatter+5);
    const y=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2)*size/16+(random()-.5)*(scatter+5);
    c.fillStyle=k%3?'#ff8ba5':'#ffe19a';
    c.globalAlpha=(.4+random()*.6)*Math.min(1,(6-age)/2);
    c.fillRect(x,y,1+random()*2,1.8);
  }
  c.globalAlpha=1;
}
export function draw(c,{w,h,center,room},spec,{phase,time,pulse=10,source=0,meteor=10,celebrate=10}){
  const random=randomFor(spec.seed);
  c.save();
  c.fillStyle='#040613';
  c.fillRect(0,0,w,h);
  if(sky.naturalWidth){
    const width=Math.max(w,h*1.53),height=width/1.53;
    c.drawImage(sky,(w-width)/2,(h-height)/2,width,height);
  }
  c.globalCompositeOperation='lighter';
  c.fillStyle='#dae9ff';
  for(let k=0;k<Math.min(1500,300+w*h/730);k++){
    const x=random()*w,y=random()*h,r=.5+1.4*random()**6;
    c.globalAlpha=.51+.4*Math.sin(random()*tau+time*.9);
    c.fillRect(x,y,r,r);
    if(k%62===0)flare(c,x,y,3+4*random());
  }
  c.globalAlpha=1;
  if(meteor<2){
    const x=w*(1.2-meteor*.8),y=h*(.13+meteor*.38);
    const streak=c.createLinearGradient(x,y,x+w*.22,y-h*.105);
    streak.addColorStop(0,'#fff2c7');
    streak.addColorStop(1,'#ffa87800');
    c.strokeStyle=streak;
    c.lineWidth=2;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+w*.22,y-h*.105);c.stroke();
    flare(c,x,y,11);
  }
  c.translate(w/2,center);
  const compact=room>w*.68;
  const tilt=spec.tilt-(compact ? .36 : 0),depth=spec.depth+(compact ? .18 : 0);
  const axis=Math.min(w*(compact ? .36 : .315),room/(compact?2.05:1.42),520);
  const cos=Math.cos(tilt),sin=Math.sin(tilt);
  const angle=tau*phase;
  const sprite=atlas?.render(spec.colors,time);
  const pair=[-spec.ratio,1].map((factor,i)=>{
    const a=axis*factor,b=a*depth;
    const rgb=spec.colors[i];
    c.save();
    c.rotate(tilt);
    c.lineWidth=1;
    c.strokeStyle='rgba('+rgb+',.48)';
    c.beginPath();
    c.ellipse(0,0,Math.abs(a),Math.abs(b),0,0,tau);
    c.stroke();
    c.fillStyle='rgb('+rgb+')';
    for(let k=0;k<1100;k++){
      const tail=random()**1.7;
      const t=angle-tail*4;
      const spread=axis*(.01+.12*tail);
      const x=Math.cos(t)*a+(random()-.5)*spread;
      const y=Math.sin(t)*b+(random()-.5)*spread;
      c.globalAlpha=(1-tail)*random();
      const d=random()*1.8+.6;
      c.fillRect(x,y,d,d);
    }
    c.restore();
    const u=a*Math.cos(angle),v=b*Math.sin(angle);
    const r=axis*(compact ? .191 : .153)*(i?spec.size:1)*(1+.12*Math.sin(angle)*factor);
    return {x:u*cos-v*sin,y:u*sin+v*cos,r};
  });
  const flash=Math.abs(Math.sin(angle))**22;
  flare(c,0,0,7+flash*11);
  if(pulse<1){
    const a=pair[source],b=pair[1-source];
    const x=a.x+(b.x-a.x)*pulse,y=a.y+(b.y-a.y)*pulse;
    c.strokeStyle='#ffdeacaa';
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(x,y);c.stroke();
    flare(c,x,y,12);
  }
  if(celebrate<6)heart(c,celebrate,axis*.34,random);
  pair.forEach((star,i)=>{
    const light=Math.max(0,1-2*Math.abs(pulse-(i===source?0:1)));
    sun(c,sprite,star,spec.colors[i],i,light,time);
    if(light>0){
      c.strokeStyle='rgba(255,244,201,'+light+')';
      c.beginPath();
      c.arc(star.x,star.y,star.r*(2.6-light),0,tau);
      c.stroke();
    }
  });
  c.restore();
  return pair;
}
export function card(system,spec){
  const canvas=document.createElement('canvas');
  canvas.width=1440;
  canvas.height=1920;
  const c=canvas.getContext('2d');
  const pair=draw(c,{w:1440,h:1920,center:930,room:1200},spec,{phase:0,time:0});
  c.fillStyle='#ffe1a3';
  c.textAlign='center';
  c.font='42px Georgia';
  c.fillText('B I N A R Y   S T A R S',720,250);
  c.fillStyle='white';
  c.font='86px "Songti SC",serif';
  c.fillText('引力之间',720,390);
  c.font='italic 60px Georgia,serif';
  pair.forEach(({x,y,r},i)=>c.fillText(i?system.b:system.a,720+x,930+y+r+98,500));
  c.font='42px "Songti SC",serif';
  const chars=Array.from(system.wish||line);
  const half=chars.length>24?Math.ceil(chars.length/2):chars.length;
  c.fillText(chars.slice(0,half).join(''),720,1470,1240);
  c.fillText(chars.slice(half).join(''),720,1540,1240);
  c.font='32px monospace';
  c.fillStyle='#ffe1a3';
  c.fillText(system.date+'    /    NO. '+spec.id,720,1720);
  return canvas;
}
