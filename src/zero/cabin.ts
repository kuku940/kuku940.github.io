import {mist,spark,stops} from './instruments';
import {stations} from './route.mjs';
import {TAU} from './time.mjs';
import {lights,beam} from './lumen';

export const companions=[
  ['望潮','潮汐刚刚学会往返。星湖把每次月升都收藏在水底。',0],
  ['信使','这头小鲸会把相隔千年的两颗星，调到同一个频率。',1],
  ['鸣笛','铁轨还没出现。第一声汽笛已经在它胸口绕了三圈。',2],
  ['眠云','睡着的云朵在这里靠岸。顺着鲸的呼吸，能找到灯塔。',3],
  ['摇篮','每绕过一圈，便有一朵星花慢慢醒来。',5],
  ['长明','它的心跳比一场冬天还慢。星海里，水母正循着这颗心跳发光。',-1]
] as const;
export function destination(id:number){
  const key:number=companions[id][2];
  return key<0?{name:'星海水族馆',path:'/reef/#deep'}:stations[key];
}
export function interior(canvas:HTMLCanvasElement,id:number,degrees:number){
  const c=canvas.getContext('2d')!;
  c.fillStyle='#030817';c.fillRect(0,0,960,460);
  c.save();c.translate(480,230);c.rotate(-.22);c.scale(1,.65);
  const angle=degrees/360*TAU;
  const {aura,core}=lights[id%4];
  mist(c,0,0,460,aura+'58');
  let seed=18+id*41;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  c.globalCompositeOperation='lighter';
  for(let j=0;j<3850;j++){
    const r=465*rnd()**.79;
    const a=angle+Math.log(.112+r*.008)*(2+.17*id)+TAU*(j%(2+id%3))/(2+id%3)+.51*(rnd()+rnd()-1);
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    c.fillStyle=j%3?core:aura;c.globalAlpha=rnd()*.623;
    const size=1+3.2*rnd();
    c.fillRect(x,y,size,size);
    if(j%11===0)mist(c,x,y,23,aura+'55');
  }
  c.globalAlpha=1;beam(c,0,0,44,id%4);
  for(let j=0;j<3;j++){
    c.beginPath();c.arc(0,0,149+j*83,0,TAU);c.lineWidth=1.81;c.strokeStyle='#ffde9772';c.stroke();
  }
  c.restore();
  for(let j=0;j<3;j++){
    const a=angle*(j+1)+id*.88+j*1.61;
    const r=149+j*83,x=Math.cos(a)*r,y=Math.sin(a)*r*.65;
    c.save();c.translate(480+x*.976+y*.218,230-x*.218+y*.976);
    const hue=lights[(j+id+1)%4];
    const size=j===2?32:20;
    const fill=stops(c.createRadialGradient(-size*.56,-size*.34,0,0,0,size),[[0,hue.core],[.29,hue.aura],[.935,'#080b24'],[1,'#ffe2b3']]);
    c.fillStyle=fill;c.beginPath();c.arc(0,0,size,0,TAU);c.fill();
    spark(c,-size*.78,-size*.57,9);c.restore();
  }
}
