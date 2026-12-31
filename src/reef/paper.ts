import {onGlass} from './view.mjs';
import {patrol,glide} from './current.mjs';
import {bloom} from './medusa.mjs';
import {lastBite} from './supper.mjs';
import {paperRay} from './raster';
import type {Scene,Treat,Layer} from './gl';

type Pen=CanvasRenderingContext2D;
const tau=Math.PI*2;
function dot(c:Pen,x:number,y:number,r:number,color:string){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
function haze(c:Pen,x:number,y:number,r:number,color:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
const colors=[
  ['#ff692a','#ffdc37','#fffad0'],
  ['#153cc1','#40edff','#202364'],
  ['#af2c93','#ff7eae','#fff3bc']
];
function swimmer(c:Pen,s:Scene,r:number[]){
  const [x,y,z,size,yaw,pitch,roll,kind,phase,glow]=r;
  const p=onGlass(s.view,{x,y,z});
  if(!p)return;
  const len=p.scale*size;
  const side=Math.sin(yaw)*Math.cos(pitch),rise=Math.sin(pitch);
  const straight=Math.hypot(side,rise);
  const angle=Math.atan2(-rise,side);
  const wave=Math.sin(s.time*6.7+phase);
  const [a,b,stripe]=colors[kind];
  c.save();
  c.translate(p.x,p.y);
  c.globalAlpha=Math.min(1,Math.max(.22,1+.096*(z+1)));
  if(glow>.01)haze(c,0,0,len*.87,'rgba(255,206,75,'+Math.min(.85,.62*glow)+')');
  const sideView=r[10]&&s.skins?.[r[10]-1]?.side;
  if(sideView){
    // Face the direction of travel while keeping the dorsal fin up.
    // Use the cached painted profile when there is no GPU.
    const dir=side<0?-1:1;
    c.scale(dir,1);
    c.rotate(Math.atan2(-rise,Math.max(.12,Math.abs(side)))+roll*.15);
    c.scale(len*(.31+.69*straight),len);
    c.drawImage(sideView,-.92,-.48,1.6,.96);
    c.restore();
    return;
  }
  c.rotate(angle+.1*roll);
  c.scale(len*(.32+.68*straight),len*(kind===1?1.31:1));
  c.fillStyle=b;
  c.beginPath();
  c.moveTo(-.25,0);c.lineTo(-.852+.079*wave,-.287);
  c.lineTo(-.623+.04*wave,.035);c.lineTo(-.835+.05*wave,.291);
  c.closePath();c.fill();
  if(kind===1){
    c.beginPath();c.moveTo(.184,0);c.lineTo(-.35,-.54);c.lineTo(-.22,.01);c.lineTo(-.35,.53);
    c.closePath();c.fill();
  }
  const dye=c.createLinearGradient(-.36,.23,.09,-.19);
  dye.addColorStop(0,a);dye.addColorStop(.85,b);dye.addColorStop(1,'#fff3ca');
  c.beginPath();c.ellipse(.047,0,.53,.286,0,0,tau);c.fillStyle=dye;c.fill();c.clip();
  c.strokeStyle=stripe;c.lineWidth=.078;
  c.beginPath();
  if(kind===2){
    c.moveTo(-.54,-.061);c.bezierCurveTo(.14,.19,.23,-.251,.7,0);
  }else{
    for(const i of [-.235,.008,.19]){
      c.moveTo(i,-.33);c.quadraticCurveTo(i-.131,-.07,i,.29);
    }
  }
  c.stroke();
  dot(c,.351,-.049,.089,'#ffefce');dot(c,.363,-.06,.073,'#111033');dot(c,.375,-.091,.022,'#fff');
  c.restore();
}

function bells(c:Pen,s:Scene){
  if(s.deep<.001)return;
  const {view,time:t,deep}=s;
  for(const [x,y,z,r,o,kind] of bloom){
    const beat=t*(1.73+.12*o)+o,drift=t*.234+o;
    const k=1-z/view.d;
    const pt=onGlass(view,{x:(x+.096*Math.cos(drift))*view.hx*k,
      y:(y+.143*Math.sin(drift)+.039*Math.sin(beat-1.4)-.36*(1-deep))*view.hy*k,z});
    if(!pt)continue;
    const size=r*Math.min(view.hy,view.hx*1.43)*k*pt.scale;
    const color=['#5bffff','#ff82b8','#bf97ff'][kind];
    const pulse=.83-.133*Math.sin(beat);
    c.save();
    c.globalAlpha=deep*.81;
    c.translate(pt.x,pt.y);c.scale(size,size);
    c.rotate(.156*Math.sin(t*.73+o));
    c.strokeStyle=color;c.lineWidth=.021;
    for(let j=-4;j<5;j++){
      const w=j*.139,h=1.84+.498*Math.cos(3.35*j);
      c.beginPath();c.moveTo(w*pulse,0);
      c.bezierCurveTo(w+.17*Math.sin(beat),h*.41,w-.281*Math.cos(beat*.5),h*.74,
        w+.27*Math.sin(j+beat*.5),h);c.stroke();
    }
    c.scale(pulse,1);
    const g=c.createLinearGradient(0,-.68,0,.26);
    g.addColorStop(0,color);g.addColorStop(.74,'#6931c272');g.addColorStop(1,color);
    c.beginPath();c.ellipse(0,.15,.81,.81,0,Math.PI,tau);
    for(let j=4;j>-4;j--)c.quadraticCurveTo(j*.203-.095,.36,(j-1)*.203,.15);
    c.closePath();c.fillStyle=g;c.fill();c.stroke();
    dot(c,-.313,-.353,.083,'#fff');
    c.restore();
  }
}

function star(c:Pen,s:Scene,p:Treat){
  const pt=onGlass(s.view,p);
  if(!pt)return;
  c.save();
  c.translate(pt.x,pt.y);
  const r=pt.scale*.148;
  const age=p.age;
  const pop=Math.max(0,age-lastBite+.136);
  c.globalAlpha=Math.min(1,Math.max(0,(1.16-pop)*2));
  if(age<.76){
    c.beginPath();c.arc(0,0,4.3*r*(1-Math.exp(-age*3.5)),0,tau);
    c.strokeStyle='rgba(193,255,255,'+(.76-age)+')';c.lineWidth=2;c.stroke();
  }
  c.scale(r,r);
  for(let j=0;j<9;j++){
    const a=j*2.4+age,k=1.43+.4*Math.cos(3*j)+pop*3;
    dot(c,Math.cos(a)*k,Math.sin(a)*k,.068,'#fff6b0');
  }
  c.translate(0,-3.6*pop);
  c.rotate(.277*Math.sin(4*age));
  const tint=pop>0?'#ff5987':'#ffda36';
  haze(c,0,0,2,tint);
  c.beginPath();
  if(pop>0){
    c.moveTo(0,.87);c.bezierCurveTo(-1.85,-.54,-.445,-1.,0,-.55);
    c.bezierCurveTo(.445,-1.,1.85,-.54,0,.87);
  }else{
    for(let i=0;i<10;i++){
      const n=i%2?.54:1,a=i*Math.PI*.2;
      c.lineTo(n*Math.sin(a),-n*Math.cos(a));
    }
  }
  c.closePath();c.fillStyle=tint;c.fill();c.lineWidth=.081;c.strokeStyle='#fff4c1';c.stroke();
  c.restore();
}

// Preserve play, camera and keyboard controls if WebGL is lost. Load
// the appropriate still plate only when this path is actually used.
export function paper(canvas:HTMLCanvasElement,invalidate:()=>void):Layer{
  const c=canvas.getContext('2d',{alpha:false});
  if(!c)throw Error('No Canvas2D');
  const plates=new Map<string,HTMLImageElement>();
  const ray=paperRay();
  return {
    draw(s){
      const {view:v,deep,time}=s;
      const w=v.width,h=v.height;
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      const src='/orbits/reef-shelf'+(w<h?'-tall':'')+'.webp';
      let plate=plates.get(src);
      if(!plate){
        plate=new Image();plate.onload=invalidate;
        plate.src=src;plates.set(src,plate);
      }
      const sea=c.createLinearGradient(0,0,0,h);
      sea.addColorStop(0,'#17adc7');sea.addColorStop(.44,'#094675');sea.addColorStop(1,'#110836');
      c.fillStyle=sea;c.fillRect(0,0,w,h);
      if(plate.naturalWidth){
        const scale=Math.max(w/plate.naturalWidth,h/plate.naturalHeight)*1.067;
        const dw=plate.naturalWidth*scale,dh=plate.naturalHeight*scale;
        c.drawImage(plate,(w-dw)*.5+w*v.px*.018,(h-dh)*.5-h*v.py*.03,dw,dh);
      }
      c.fillStyle='rgba(10,0,54,'+deep*.627+')';c.fillRect(0,0,w,h);
      for(let i=0;i<105;i++){
        const a=(i*.7341+.5)%1,b=1-(i*.1496+time*(.018+.005*Math.cos(i)))%1;
        const x=w*a+8*Math.sin(time*.43+i),y=h*b;
        if(i%6===0){
          c.beginPath();c.arc(x,y,2+i%5,0,tau);c.lineWidth=1;c.strokeStyle='#b4f1ff67';c.stroke();
        }else dot(c,x,y,.53+Math.sin(i)*.45+deep*.5,'#c6f7fc95');
      }
      bells(c,s);
      const fish=(s.fish??patrol(v,time,true)).slice().sort((a,b)=>a[2]-b[2]);
      const depth=(s.ray??glide(v,time)).z;
      for(const row of fish)if(row[2]<=depth)swimmer(c,s,row);
      ray(c,s);
      for(const row of fish)if(row[2]>depth)swimmer(c,s,row);
      for(const t of s.treats??[])star(c,s,t);
    },
    dispose(){
      for(const plate of plates.values())plate.onload=null;
      plates.clear();
    }
  };
}
