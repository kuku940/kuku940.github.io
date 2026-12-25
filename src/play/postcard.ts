import {Fireworks,names} from './fireworks';
import {sky,pines} from './sky';
import {aurora,curtain,reflect} from './lake';
import {Skywriting} from './wish';
import {sparkle,turn} from './paint';

function paper(width:number,height:number){
  const sheet=document.createElement('canvas');
  sheet.width=width;sheet.height=height;
  return sheet.getContext('2d',{alpha:false})!;
}

// Compose an independent long exposure, even if the last firework has faded.
export function postcard(text:string,palette:number){
  const c=paper(1800,1260),lake=paper(1710,960),w=427.5,h=240;
  lake.setTransform(2,0,0,2,855,480);
  sky(lake,w,h,'particles');
  aurora(lake,w,h,2,curtain());
  const message=new Skywriting(text),dust=new Fireworks();
  dust.palette=palette;
  message.age=2.95;
  dust.fire({x:-323,y:-127},84,false,.67);
  dust.fire({x:-170,y:-182},48,false,.35,'#ffd172');
  dust.fire({x:220,y:-140},66,true,1.2,'#cbacff');
  dust.fire({x:316,y:23},94,false,.72);
  dust.fire({x:-205,y:74},46,false,.46);
  dust.draw(lake,h);
  message.draw(lake,w*.79,h);
  reflect(lake,h,2,paper(1280,680));pines(lake,w,h);

  c.fillStyle='#fff8e7';c.fillRect(0,0,1800,1260);
  for(let i=0;i<55;i++){
    c.fillStyle=i%2?'#244d84':'#ed7450';
    c.beginPath();c.moveTo(i*34-18,0);c.lineTo(i*34,0);c.lineTo(i*34-10,12);c.lineTo(i*34-28,12);c.fill();
  }
  c.drawImage(lake.canvas,45,45);
  const now=new Date();
  const stamp=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('.');
  c.fillStyle='#101f45';c.font='900 60px system-ui,sans-serif';
  c.fillText('湖畔来信',62,1114);
  c.font='500 34px system-ui,sans-serif';c.fillText('今夜的天空，替我说了「'+text+'」',65,1190,988);
  c.fillStyle='#b74b2a';c.font='bold 28px monospace';c.fillText('ORBIT POST   /   '+stamp,353,1109);
  sparkle(c,329,1099,16,'#db6427');
  c.save();c.translate(1610,1103);c.rotate(.12);
  c.strokeStyle='#ce6246';c.lineWidth=12;c.setLineDash([12,6]);c.strokeRect(-99,-111,198,222);
  c.fillStyle='#f4ab55';c.fillRect(-94,-106,188,212);
  const cat=document.querySelector<HTMLImageElement>('.brand img');
  if(cat?.naturalWidth)c.drawImage(cat,-86,-98,172,172);
  else sparkle(c,0,-12,65,'#162f56');
  c.fillStyle='#152851';c.font='900 21px system-ui,sans-serif';c.fillText('不 卜   ★   9 4 0',-70,99);c.restore();
  c.translate(1375,1115);c.rotate(-.16);c.strokeStyle=c.fillStyle='#265576';c.lineWidth=3;
  for(const r of [95,86]){c.beginPath();c.arc(0,0,r,0,turn);c.stroke()}
  c.font='bold 24px system-ui,sans-serif';c.textAlign='center';c.fillText(names[palette],0,-22);
  c.font='bold 21px monospace';c.fillText(stamp,0,13);c.fillText('✦  ✦  ✦',0,51);
  for(let i=-1;i<=1;i++){
    const y=i*20;c.beginPath();c.moveTo(97,y);c.bezierCurveTo(154,y-22,175,y+22,228,y);c.stroke();
  }
  return c.canvas;
}
