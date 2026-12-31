import {field} from './field';
import {format,frame,whaleAt} from './frame.mjs';
import {relief} from './relief';
import {dial,orrery,spark} from './instruments';
import {ports} from './landmarks';
import {stringOfLight,beam} from './lumen';
import type {Galaxy} from './blossom';
import type {Sky} from './steer';

export interface Exposure {
  u:number;
  drawing:Galaxy|null;
  amount:number;
  group:number;
  target:number;
  marks:number;
  held:boolean;
  tint:number;
  ink:number[][];
}
function resolution(box:Sky,max:number){
  const dpr=Math.min(devicePixelRatio||1,2.25,Math.sqrt(max/(box.w*box.h)));
  return [Math.max(1,Math.round(box.w*dpr)),Math.max(1,Math.round(box.h*dpr))];
}

function resize(canvas:HTMLCanvasElement,box:Sky,max:number){
  const [w,h]=resolution(box,max);
  if(w!==canvas.width||h!==canvas.height){
    canvas.width=w;canvas.height=h;
  }
}

export function stage(surface:HTMLElement,cosmos:HTMLCanvasElement,ink:HTMLCanvasElement,invalidate:()=>void){
  const c=ink.getContext('2d')!;
  let box=format(1,1);
  let gpu:ReturnType<typeof field>|undefined;
  let limit=2_311_000;
  function edition(){
    cosmos.hidden=!gpu;
    surface.dataset.edition=gpu?'depth':'ink';
  }
  function prepare(){
    try{
      const gl=cosmos.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'low-power'});
      if(gl&&!gl.isContextLost())gpu=field(gl);
    }catch{gpu=undefined}
    edition();
  }
  function fit(){
    const {width,height}=surface.getBoundingClientRect();
    box=format(Math.max(1,width),Math.max(1,height));
    resize(ink,box,gpu?2_725_000:1_140_000);
    if(gpu)resize(cosmos,box,limit);
  }
  cosmos.addEventListener('webglcontextlost',event=>{
    event.preventDefault();gpu=undefined;edition();fit();invalidate();
  });
  cosmos.addEventListener('webglcontextrestored',()=>{prepare();fit();invalidate()});
  prepare();fit();
  function pick(box:Sky,u:number,x:number,y:number){
    if(gpu){
      try{return gpu.pick(box,frame(box,u),x,y)}catch{/* use larger bounds */}
    }
    return whaleAt(box,u,x,y);
  }
  function draw(e:Exposure){
    const f=frame(box,e.u),drawing=e.drawing??undefined;
    const {w,h}=box;
    c.setTransform(ink.width/w,0,0,ink.height/h,0,0);
    c.clearRect(0,0,w,h);
    if(gpu){
      try{gpu.paint(box,f,drawing,e.amount)}
      catch{gpu=undefined;edition()}
    }
    if(!gpu)relief(c,box,f,drawing,e.amount);
    if(f.vanish<1){orrery(c,box,f);dial(c,box,f)}
    if(drawing)ports(c,box,drawing,e.amount,e.group,e.target,e.marks);
    if(!drawing)stringOfLight(c,box,f,e.tint,e.held);
    else beam(c,box.seed[0],box.seed[1],Math.max(13,box.unit*.028),e.tint);
    if(e.ink.length){
      c.save();c.translate(box.seed[0],box.seed[1]);
      const r=.424*box.unit;
      c.lineJoin='round';c.lineCap='round';
      c.beginPath();c.moveTo(0,0);
      for(const [x,y] of e.ink)c.lineTo(r*x,r*y);
      c.lineWidth=8;c.strokeStyle='#ff862649';c.stroke();
      c.lineWidth=2.37;c.strokeStyle='#fff3ba';c.stroke();
      for(let i=3;i<e.ink.length;i+=5){
        const [x,y]=e.ink[i];spark(c,r*x,r*y,3);
      }
      const [x,y]=e.ink[e.ink.length-1];
      beam(c,r*x,r*y,9,e.tint);c.restore();
    }
  }
  function economize(){
    if(gpu&&limit>844000&&cosmos.width*cosmos.height>863000){
      limit=Math.max(830000,Math.round(cosmos.width*cosmos.height*.676));
      resize(cosmos,box,limit);
    }
  }
  return {get box(){return box},fit,draw,pick,economize};
}
