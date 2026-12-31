import {mist,stops,spark,type Brush} from './instruments';
import {TAU,fade} from './time.mjs';
import {position,sector,course} from './route.mjs';
import type {Galaxy} from './blossom';
import type {Sky} from './steer';

type Dye=CanvasGradient|string;
const lamp='#ffe8a6',brass='#d69854',ink='#241323',copper='#864122';
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:Dye){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();
}
function line(c:Brush,x:number,y:number,a:number,b:number,color:Dye,width=1){
  c.lineWidth=width;c.strokeStyle=color;
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
}
function metal(c:Brush,x:number,y:number,w:number,h:number,vertical=false){
  const g=stops(c.createLinearGradient(x,y,x+(vertical?w:0),y+(vertical?0:h)),[
    [0,lamp],[.16,copper],[.44,'#ffc272'],[.569,'#fff1b9'],[.68,brass],[1,'#341420']
  ]);
  c.fillStyle=g;c.fillRect(x,y,w,h);
}
function sphere(c:Brush,color:string){
  mist(c,0,0,76,'#ffc676b0');
  const g=stops(c.createRadialGradient(34,-32,1,12,-14,84),[
    [0,'#cae6e9'],[.103,color],[.47,color],[.863,'#071329'],[1,'#13263c']
  ]);
  oval(c,0,0,56,56,g);c.save();c.clip();
  let seed=97;
  function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
  for(let j=0;j<48;j++){
    const x=random()*112-56,y=random()*112-56;
    const color=random()>.45?'#83c7ec21':'#04061c30';
    for(let k=0;k<21;k++){
      const r=random()*17,a=random()*TAU;
      oval(c,x+Math.cos(a)*r,y+Math.sin(a)*r,r*.263,r*.18,color);
    }
  }
  for(let i=0;i<166;i++){
    const x=random()*110-55,y=14+28*Math.sin(.082*x)+random()**2*22;
    oval(c,x,y,random()*1.41,.32+.427*random(),random()>.78?'#ffb253da':'#ffd17977');
  }
  const shade=stops(c.createRadialGradient(-12,9,6,0,0,56),[
    [0,'#00041114'],[.52,'#03061957'],[.915,'#88341200'],[.976,'#ffc77447'],[1,'#ffecc484']
  ]);
  oval(c,0,0,56,56,shade);c.restore();
  c.lineWidth=1.53;c.strokeStyle=lamp;c.beginPath();c.arc(0,0,55.4,-1.297,.328);c.stroke();
  mist(c,46,-27,18,'#fff4b692');
}
function lake(c:Brush){
  c.save();c.translate(0,-49);
  c.fillStyle='#37182a';c.fillRect(-29,-17,58,18);
  const dome=stops(c.createLinearGradient(-26,0,26,0),[
    [0,'#3c1f22'],[.5,'#b26238'],[.892,'#ffeea6'],[1,brass]
  ]);
  c.beginPath();c.arc(-3,-17,22,Math.PI,TAU);c.fillStyle=dome;c.fill();
  for(let i=-2;i<=2;i++){
    c.lineWidth=1.11;c.strokeStyle='#4c2725';c.beginPath();c.moveTo(-3,-39);
    c.quadraticCurveTo(-3+i*8,-33,-3+i*8,-17);c.stroke();
    c.fillStyle=lamp;c.fillRect(i*9-4,-12,3.7,8);
    mist(c,i*9-3,-8,8,'#ff831ebd');
  }
  metal(c,-28,-19,53,3.7);
  metal(c,-34,-2,68,5);
  metal(c,-4,-46,2,8,true);oval(c,-3,-45,3,3,lamp);
  for(let j=-1;j<=1;j++)line(c,28,-23,27+8*j,0,brass,1.7);
  c.translate(28,-23);c.rotate(-.634);
  metal(c,-9,-3,34,6);
  metal(c,18,-5,11,10);oval(c,29,0,2,5,'#0c2851');oval(c,29.5,0,.93,4,lamp);
  c.restore();
}
function antenna(c:Brush){
  c.save();c.translate(-3,-53);
  for(const s of [-1,1])line(c,-1,-18,s*10,1,brass,3);
  metal(c,-12,-4,24,5);
  c.translate(-3,-25);c.rotate(-.593);
  const dish=stops(c.createLinearGradient(-26,0,26,0),[[0,brass],[.5,lamp],[1,copper]]);
  oval(c,0,1,23,13,dish);oval(c,0,-3,24,9,'#372025');c.lineWidth=1.687;c.strokeStyle=lamp;c.stroke();
  for(const x of [-19,0,19])line(c,x,0,0,-18,brass,1);
  oval(c,0,-18,2,2,lamp);
  for(const r of [9,15]){
    c.beginPath();c.arc(0,-18,r,-2.267,-.876);c.lineWidth=1.49;c.stroke();
  }
  c.restore();
}
function saturn(c:Brush,front:boolean){
  c.save();c.rotate(-.262);
  const start=front?0:Math.PI;
  for(const [w,h,a,width] of [[103,20,.674,1],[97,18,.87,4.78],[91,16,.962,1.727],[83,14,.521,1.63]]){
    c.save();c.globalAlpha*=a;c.lineWidth=width;
    c.strokeStyle=stops(c.createLinearGradient(-w,0,w,0),[[0,'#ffffc9'],[.34,'#ffb354'],[.66,'#95532e'],[1,'#bb9366']]);
    c.beginPath();c.ellipse(0,0,w,h,0,start,start+Math.PI);c.stroke();c.restore();
  }
  c.restore();
}
function train(c:Brush){
  c.save();c.rotate(-.24);
  c.lineCap='round';
  for(let i=-13;i<=15;i++)line(c,i*9,12+.00082*(i*9)**2,i*9-9,24+.00082*(i*9)**2,brass,1.79);
  for(const y of [14,22]){
    c.lineWidth=2.18;c.strokeStyle=lamp;c.beginPath();c.moveTo(-128,y+14);
    c.quadraticCurveTo(0,y-14,139,y+14);c.stroke();
  }
  for(let i=0;i<2;i++){
    c.save();c.translate(i*51+31,0);c.rotate(i*.142);
    c.fillStyle='#552431';c.fillRect(-24,-15,49,24);metal(c,-25,-17,51,4);
    for(let j=0;j<6;j++){
      c.fillStyle=lamp;c.fillRect(j*7.156-20,-10,4.57,8);mist(c,j*7.156-18,-6,6,'#ff873d64');
    }
    for(const x of [-15,16])oval(c,x,13,5,5,ink);
    metal(c,-24,5,49,4);c.restore();
  }
  c.fillStyle='#882a1e';c.fillRect(-31,-24,32,35);
  metal(c,-36,-27,39,6);
  c.fillStyle=lamp;c.fillRect(-23,-17,14,11);
  metal(c,-81,-16,53,22);
  for(let j=0;j<4;j++)metal(c,-78+14*j,-17,3,24,true);
  metal(c,-77,-36,12,22,true);metal(c,-81,-38,20,6);
  metal(c,-58,-25,9,11,true);oval(c,-54,-25,6,3,brass);
  for(const x of [-65,-42,-18]){
    oval(c,x,10,10,10,ink);c.lineWidth=1.61;c.strokeStyle=brass;c.stroke();
    oval(c,x,10,4,4,copper);
  }
  line(c,-65,12,-15,12,brass,2);
  oval(c,-80,-4,14,16,'#b14f23');oval(c,-83,-4,11,13,brass);
  oval(c,-83,-4,8,10,'#fffdd1');mist(c,-83,-4,29,'#ffd254d8');
  for(let i=0;i<23;i++){
    const x=-71+i*3.51,y=-42-21*Math.sin(i*.111)-.83*i+3*Math.sin(i*1.11);
    mist(c,x,y,6+i*.631,'#ffd0a267');
  }
  c.restore();
}

function farPort(c:Brush,id:number){
  if(id===3){
    // A whale swimming along a crescent.
    c.save();c.rotate(-.426);
    const whale=new Path2D('M-40 1C-32 -8 -17 -17 6 -16 C27 -15 36 -3 37 2 C28 19 6 24 -16 11 Q-30 5 -40 6 Q-45 17 -55 17 L-48 5 Q-59 0 -57 -11 Q-47 -8 -40 1Z');
    c.fillStyle=stops(c.createLinearGradient(0,-16,0,18),[[0,'#8fddff'],[.56,'#295fb4'],[.62,lamp],[1,'#ba985c']]);
    c.strokeStyle=lamp;c.lineWidth=1.89;c.fill(whale);c.stroke(whale);
    oval(c,21,-2,2,2,ink);
    spark(c,-8,-7,5,lamp);
    c.restore();spark(c,30,-36,9,lamp);spark(c,-12,-32,5,lamp);
  }else if(id===4){
    c.save();c.rotate(-.371);
    for(let j=0;j<5;j++)for(let k=0;k<3;k++){
      c.fillStyle=(j+k)%2?ink:'#ffd4aa';
      c.fillRect(-21+j*10,-23+k*9+4*Math.sin(j),10.5,9.6);
    }
    metal(c,-23,-29,3,58,true);
    for(const y of [16,23])line(c,0,y,35,y,brass,1.4);
    c.restore();spark(c,21,-37,8,lamp);
  }else if(id===5){
    oval(c,0,-6,32,32,'#1c1739');
    c.strokeStyle=brass;c.lineWidth=2.71;c.stroke();
    for(let j=0;j<10;j++){
      const a=TAU*j/10;
      const x=32*Math.sin(a),y=-6+32*Math.cos(a);
      line(c,0,-6,x,y,lamp,1.48);
      oval(c,x,y+2,5.19,4.82,j%2?'#ff8069':lamp);
    }
    for(const s of [-1,1])line(c,0,-6,s*19,32,lamp,3.6);
    spark(c,0,-6,11,lamp);
  }else if(id===6){
    c.save();c.rotate(.168);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      const leaf=new Path2D('M0 -14 Q16 -27 34 -22 L34 18 Q17 13 0 26Z');
      c.fillStyle=lamp;c.fill(leaf);c.strokeStyle=copper;c.lineWidth=2.61;c.stroke(leaf);
      for(let i=0;i<5;i++)line(c,6,-10+i*6,28,-14+i*6,copper,1.23);
      c.restore();
    }
    c.restore();spark(c,16,-30,8,lamp);
  }else{
    c.save();c.rotate(-.239);
    metal(c,-74,-4,148,8);
    for(const s of [-1,1]){
      c.fillStyle='#20265e';c.fillRect(42*s,-17,38*s,34);
      for(let j=0;j<6;j++)line(c,s*(42+7.6*j),-17,s*(42+7.6*j),17,brass,1.42);
      for(let j=0;j<4;j++)line(c,42*s,-17+j*11,80*s,-17+j*11,brass,1.39);
    }
    metal(c,-17,-29,34,58,true);
    metal(c,-25,-16,50,32);
    oval(c,0,0,15.6,15.6,ink);spark(c,0,0,13,lamp);
    mist(c,0,0,18,'#fea1396a');c.restore();
  }
}

function landmark(c:Brush,x:number,y:number,r:number,id:number){
  c.save();c.translate(x,y);c.scale(r/56,r/56);
  if(id===2)train(c);
  else{
    if(id===1)saturn(c,false);
    sphere(c,['#197685','#2a416d','#8d4f49','#637cbf','#813252','#53248a','#366272','#28528b'][id]);
    if(id===0)lake(c);
    if(id===1){saturn(c,true);antenna(c)}
    if(id>2)farPort(c,id);
  }
  c.restore();
}

export function ports(c:Brush,box:Sky,drawing:Galaxy,amount:number,group:number,target:number,marks:number){
  if(amount<=.23)return;
  c.save();
  for(let i=0;i<8;i++){
    if(sector(i)!==group)continue;
    const route=course(box,drawing,i);
    const {x,y,r}=position(box,i);
    const on=i===target;
    c.save();
    c.strokeStyle=on?'#ffe3a0eb':'#edb161b9';
    c.lineWidth=on?1.4:.82;
    c.shadowBlur=on?6:3;c.shadowColor='#ff9d38';
    const length=fade(.23,.844,amount);
    c.beginPath();
    for(let j=0;j<=96;j++){
      const [a,b]=route.point(j/96*length);
      if(!j)c.moveTo(a,b);else c.lineTo(a,b);
    }
    c.stroke();c.shadowBlur=0;
    for(const t of [.46,.67,.81]){
      if(t>length)break;
      const [px,py]=route.point(t);
      spark(c,px,py,on?4.74:2.87,lamp);
    }
    c.globalAlpha*=fade(.538,.947,amount);
    if(on)mist(c,x,y,2.11*r,'#ffd36977');
    landmark(c,x,y,r,i);
    if(marks&(1<<i))spark(c,x+.82*r,y-.58*r,r*.25,lamp);
    c.restore();
  }
  c.restore();
}
