// All dimensions are in print units (2.5 pixels). No text, tracking pixels
// or remote artwork are needed to turn today's planet into a postcard.
import {draw,type Scene} from './paint';
import {skyNames} from './world.mjs';

type Pen=CanvasRenderingContext2D;
const ink='#18234c',paper='#fff6dc',wax='#b9462d';
const dyes=['#257e8c','#c15442','#157677','#b84870','#5c4b9e','#594294'];
function path(c:Pen,d:string,color:string,line=0){
  const p=new Path2D(d);
  if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke(p)}
  else{c.fillStyle=color;c.fill(p)}
}
function circle(c:Pen,x:number,y:number,r:number,fill:string){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function glint(c:Pen,x:number,y:number,r:number,color=paper){
  c.save();c.translate(x,y);c.scale(r,r);
  path(c,'M0 -1.3Q.1 -.1 1 0Q.1 .1 0 1.3Q-.1 .1 -1 0Q-.1 -.1 0 -1.3Z',color);
  c.restore();
}
function frame(c:Pen){
  c.fillStyle=paper;c.fillRect(0,0,640,448);
  for(let i=-12;i<23;i++){
    c.save();c.translate(i*34,0);
    path(c,'M0 0H12L340 448H328Z',i%2?'#e7614a':'#34638d');
    c.restore();
  }
  c.fillStyle=paper;c.fillRect(5,5,630,438);
}
function vignette(c:Pen,sky:number){
  const gold='#ffce50',sea='#63f0d3';
  if(sky===0){
    path(c,'M-22 3Q-13 -18 -6 -10T10 -16T22 -22L22 -9Q19 -12 12 -2T-7 2T-22 14Z','#53eeb3');
    path(c,'M-22 11Q-11 -8 0 2T22 -9',paper,1.4);
  }else if(sky===1||sky===4){
    const flight=sky===4;
    for(const [x,y,s] of (flight?[[-9,2,1]]:[[-13,-4,.56],[3,0,.55],[0,-15,.4]])){
      c.save();c.translate(x,y);c.scale(s,s);
      path(c,'M0 0L39 -33L29 -14Z',flight?'#6fd3fd':gold);
      path(c,'M0 0L33 -27L11 -5Z',paper);
      glint(c,0,0,8);if(flight)circle(c,0,0,3,paper);
      c.restore();
    }
  }else if(sky===2){
    c.save();c.translate(0,-6);c.rotate(-.37);
    circle(c,0,0,12,sea);
    path(c,'M-12 -1Q-37 6 -1 6Q38 6 12 -1',gold,2.3);
    path(c,'M-7 -6Q-5 -9 0 -9',paper,1.4);
    c.restore();
  }else if(sky===3){
    circle(c,0,-6,14,'#ffadbf');
    path(c,'M-10 -14Q-5 -20 3 -17',paper,1.4);
    for(let i=0;i<18;i++)circle(c,i*79%43-21,i*i*37%34-21,i%3?.75:1.3,paper);
  }else{
    circle(c,0,-6,14,'#ff7b28');circle(c,0,-6,13,'#ffeb8d');
    circle(c,0,-6,11,'#19133b');
    glint(c,8,3,6);
  }
}
function postage(c:Pen,sky:number){
  c.save();c.translate(579,375);c.rotate(.088);
  // Scalloped outer edge around the miniature night sky.
  c.shadowColor='#41231870';c.shadowBlur=10;c.shadowOffsetY=5;
  c.fillStyle='#fffdf0';c.fillRect(-35,-45,70,90);
  c.shadowColor='transparent';c.shadowBlur=c.shadowOffsetY=0;
  for(const side of [-1,1]){
    for(let i=0;i<9;i++)circle(c,side*35,i*10-40,3.6,'#fffdf0');
    for(let i=0;i<7;i++)circle(c,i*10-30,side*45,3.6,'#fffdf0');
  }
  c.beginPath();c.rect(-31,-41,62,82);c.strokeStyle=dyes[sky];c.lineWidth=1;c.stroke();
  c.translate(0,-7);
  c.save();c.beginPath();c.rect(-28,-31,56,62);c.clip();
  const gradient=c.createLinearGradient(0,-30,0,30);
  gradient.addColorStop(0,ink);gradient.addColorStop(1,dyes[sky]);c.fillStyle=gradient;c.fill();
  for(let i=0;i<40;i++)circle(c,(i*89)%59-28,(i*i*97)%43-31,.55,paper);
  vignette(c,sky);
  glint(c,17,-20,3);glint(c,-19,-23,2);
  path(c,'M-32 14L-12 10L11 20L29 7V40H-32Z',paper);
  path(c,'M-29 10L-16 16L-17 12L-14 13L-10 16L11 23L32 13V39H-32Z',ink);
  for(const [x,y,z] of [[-24,17,1],[-15,20,.74],[22,18,1.15],[16,18,.6]]){
    c.save();c.translate(x,y);c.scale(z,z);path(c,'M-6 0L-2 -10H-4L0 -19L4 -10H2L6 0Z',ink);c.restore();
  }
  path(c,'M-13 26L-2 9L13 25Z','#ffab40');
  path(c,'M-10 26L-2 11L1 26Z','#ffe58a');
  path(c,'M-8 26L-3 15L-1 26Z','#a03435');
  c.restore();
  c.fillStyle=dyes[sky];c.textAlign='center';c.font='900 9px system-ui';
  c.fillText('✦   '+String(sky+1).padStart(2,'0')+'   ✦',0,44);
  c.restore();
}
function seal(c:Pen){
  c.save();c.translate(517,393);c.rotate(-.21);c.globalAlpha=.88;c.strokeStyle=wax;
  for(const r of [34,30]){
    c.lineWidth=r===34?1.8:.85;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }
  for(let j=-1;j<=1;j++){
    c.save();c.translate(0,4+6*j);path(c,'M-32 0Q-45 -7 -60 0T-90 0T-119 0',wax,1.6);c.restore();
  }
  path(c,'M-13 -3L-12 -16L-6 -12Q0 -15 6 -12L12 -16L13 -3Q11 5 0 5Q-11 5 -13 -3Z',wax,1.8);
  path(c,'M-8 -5Q-6 -2 -4 -5M4 -5Q6 -2 8 -5M-2 0L0 1L2 0',wax,1.5);
  glint(c,20,-5,4,wax);glint(c,-20,-5,4,wax);
  c.fillStyle=wax;c.textAlign='center';c.font='850 9px system-ui';
  c.fillText('不 卜',0,-18);
  c.fillText('宇宙邮局',0,17);
  c.restore();
}
function flight(c:Pen){
  c.save();c.translate(438,380);c.rotate(-.12);
  c.setLineDash([3,4]);
  path(c,'M-115 1C-87 16 -69 13 -75 -2C-84 -16 -93 8 -61 6C-44 5 -33 -5 -17 2','#867562',1.4);
  c.setLineDash([]);
  path(c,'M-19 -6L22 -10L-3 13L-6 3Z',paper);
  path(c,'M-6 3L22 -10L-1 5L-3 13Z','#f9b452');
  path(c,'M-19 -6L22 -10L-3 13L-6 3ZM-6 3L22 -10',ink,1.75);
  glint(c,-27,-9,4,'#e58432');
  c.restore();
}
export function postcard(scene:Scene,time:number,angle:number,name:string,day:number){
  const canvas=document.createElement('canvas');
  canvas.width=1600;canvas.height=1120;
  const c=canvas.getContext('2d')!;
  c.scale(2.5,2.5);c.lineCap=c.lineJoin='round';
  frame(c);
  c.save();c.translate(15,15);
  c.beginPath();c.roundRect(0,0,610,335,6);c.clip();
  draw(c,610,335,scene,time,angle,true);c.restore();
  c.textAlign='left';c.fillStyle=ink;
  c.font='900 28px system-ui';
  const size=c.measureText(name).width;
  if(size>284)c.font='900 '+28*284/size+'px system-ui';
  c.fillText(name,27,391,284);
  c.font='650 14px system-ui';c.fillStyle='#524a50';
  const caption=skyNames[scene.sky];
  c.fillText(caption,28,419);
  const x=28+c.measureText(caption).width;
  glint(c,x+16,414,4.7,dyes[scene.sky]);
  const date=new Date(day*86400000).toISOString().slice(0,10).replaceAll('-','.');
  c.fillText(date,x+32,419);
  flight(c);postage(c,scene.sky);seal(c);
  return canvas;
}
