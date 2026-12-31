import {at,ink,random,spot,stroke,tau,wash,type Brush,type Pigment} from '../lake/brush';
import {mosaic} from './mosaic.mjs';
import {places} from './manifest.mjs';
import type {Photo} from './shelf';

export const editions=[
  {name:'星夜蓝',sky:['#0c1533','#153062','#254c79','#162a55','#0b1536'],foil:'#ffda85',text:'#fff2c5',fine:'#8fdbe1',paper:'#0f2142',rim:'#e3a049'},
  {name:'杏仁奶',sky:['#ffe0a0','#fff6d3','#fff9e8','#fff2d3','#ffd799'],foil:'#974029',text:'#15234a',fine:'#046775',paper:'#fff9e9',rim:'#bf7139'},
  {name:'玫瑰紫',sky:['#270e37','#592659','#a55066','#73345a','#2c103b'],foil:'#ffc798',text:'#fff2d7',fine:'#ffb3da',paper:'#3c163f',rim:'#ee957a'}
];
type Palette=typeof editions[number];
export const motto='和你一起，收集星光';
function star(c:Brush,x:number,y:number,r:number,color:Pigment){
  at(c,x,y,r,0,()=>ink(c,'M0 -1.3Q.08 -.16 1 0Q.12 .12 0 1.3Q-.08 .16 -1 0Q-.12 -.12 0 -1.3Z',color));
}
function saturn(c:Brush,x:number,y:number,theme:Palette){
  at(c,x,y,1,-.36,()=>{
    const gold=theme.foil;
    const ring=(front:boolean)=>{
      c.beginPath();c.ellipse(0,0,102,20,0,front?0:Math.PI,front?Math.PI:tau);
      c.lineWidth=13;c.strokeStyle=theme.paper;c.stroke();
      c.lineWidth=7;c.strokeStyle=gold;c.stroke();
    };
    ring(false);
    c.save();
    spot(c,0,0,61,wash(c,-61,61,['#ffe895','#ffbc58','#d55342','#ff8c44']));
    c.lineWidth=5;c.strokeStyle=gold;c.stroke();c.clip();
    for(const [y,w,a] of [[-36,9,.56],[-20,3,.75],[-9,6,.18],[16,16,.3],[31,5,.4]]){
      c.globalAlpha=a;
      stroke(c,'M-74 '+y+'q74 27 148 0','#fff9d7',w);
    }
    c.restore();ring(true);
    star(c,-24,-32,11,'#fffbe1');
    spot(c,79,-36,8,theme.fine);star(c,-87,30,10,theme.text);
  });
}
function spine(c:Brush,w:number,h:number,p:Palette){
  c.fillStyle=wash(c,0,h,p.sky);c.fillRect(0,0,w,h);
  const rand=random(41);
  for(let i=0;i<Math.floor(w*h/3600);i++){
    const x=rand()*w,y=rand()*h;
    if(y<245||y>h-160)continue;
    c.globalAlpha=rand()*.62+.16;
    if(i%15===0)star(c,x,y,3+rand()*6,p.text);
    else spot(c,x,y,.7+rand()*1.7,p.text);
  }
  c.globalAlpha=1;
  for(const [d,weight] of [[26,5],[40,1.75]]){
    c.strokeStyle=p.foil;c.lineWidth=weight;
    c.beginPath();c.roundRect(d,d,w-2*d,h-2*d,37);c.stroke();
  }
  for(const [x,y,angle] of [[0,0,0],[w,0,Math.PI/2],[w,h,Math.PI],[0,h,-Math.PI/2]]){
    at(c,x,y,1,angle,()=>{
      ink(c,'M28 145V64Q28 28 64 28H145L102 42L62 62L42 102Z',p.paper);
      stroke(c,'M30 161Q32 92 80 80Q92 32 161 30M40 118V65Q40 40 65 40H118',p.foil,3);
      star(c,63,63,13,p.foil);
      spot(c,28,150,5,p.text);spot(c,150,28,5,p.text);
    });
  }
}
function heading(c:Brush,w:number,p:Palette,cat:CanvasImageSource|null){
  const mid=w/2;
  saturn(c,w-212,144,p);
  if(cat)at(c,210,143,.83,-.1,()=>c.drawImage(cat,-150,-117,300,234));
  else saturn(c,210,144,p);
  for(const direction of [-1,1]){
    c.save();c.translate(mid,141);c.scale(direction,1);
    const length=mid-336;
    star(c,248,0,16,p.foil);
    if(length>290){
      stroke(c,'M273 0H'+length,p.foil,3);
      stroke(c,'M285 -9H'+(length-18)+'M285 9H'+(length-18),p.rim,1.8);
      spot(c,length,0,4,p.foil);
    }
    star(c,mid-334,-48,8,p.fine);star(c,mid-333,55,5,p.text);
    c.restore();
  }
  c.textAlign='center';c.textBaseline='middle';
  c.font='900 94px system-ui,sans-serif';
  for(const [i,char] of [...'游园画报'].entries()){
    const x=mid+(i-1.5)*108;
    c.fillStyle=p.rim;c.fillText(char,x,146);
    c.fillStyle=p.text;c.fillText(char,x,141);
  }
  c.font='850 23px system-ui,sans-serif';c.fillStyle=p.foil;
  c.fillText('不  卜     ✦     宇  宙  游  乐  园',mid,72);
  c.font='bold 22px ui-monospace,monospace';
  c.fillStyle=p.fine;c.fillText('B U B U   /   S T A R   P A R K',mid,214);
}
function fit(c:Brush,text:string,max:number,size:number,y:number,color:string){
  const face=' system-ui,sans-serif';
  c.font='800 '+size+'px'+face;
  const width=c.measureText(text).width;
  if(width>max)c.font='800 '+(size*max/width)+'px'+face;
  c.fillStyle=color;c.fillText(text,0,y,max);
}
function imprint(c:Brush,w:number,h:number,p:Palette,rows:Photo[],caption:string){
  const stops=[...new Set(rows.map(row=>places[row.place].title))].join('   ✦   ');
  at(c,w/2,h-105,1,0,()=>{
    c.textAlign='center';c.textBaseline='middle';
    for(const dir of [1,-1]){
      c.save();c.scale(dir,1);
      const x=w/2-144;
      star(c,x,12,18,p.foil);
      star(c,x-27,0,7,p.fine);
      c.restore();
    }
    fit(c,caption.trim()||motto,w-402,52,-9,p.text);
    fit(c,stops,w-310,25,41,p.foil);
  });
}

export function preparePoster(sheet:HTMLCanvasElement,rows:Photo[],edition:number,caption:string,
  cat:CanvasImageSource|null,limit=Infinity){
  const layout=mosaic(rows);
  const c=sheet.getContext('2d',{alpha:false});
  if(!layout||!c)throw Error('Cannot arrange album');
  const {width,height,boxes}=layout;
  const scale=Math.min(1,limit/Math.max(width,height));
  sheet.width=Math.round(width*scale);sheet.height=Math.round(height*scale);
  c.scale(scale,scale);
  c.lineJoin='round';c.lineCap='round';c.imageSmoothingQuality='high';
  const p=editions[edition]??editions[0];
  spine(c,width,height,p);
  heading(c,width,p,cat);
  imprint(c,width,height,p,rows,caption);
  return (i:number,image:CanvasImageSource)=>{
    const {x,y,w,h}=boxes[i];
    c.strokeStyle=p.foil;c.lineWidth=3;c.strokeRect(x-9,y-9,w+18,h+18);
    c.strokeStyle=p.paper;c.lineWidth=6;c.strokeRect(x-4,y-4,w+8,h+8);
    c.drawImage(image,x,y,w,h);
  };
}
