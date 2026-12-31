import {type Brush,spark,mist,stops} from './instruments';
import type {Moment} from './field';
import type {Sky} from './steer';
import {type Galaxy,projection} from './blossom';
import {pod} from './frame.mjs';
import {pose} from './pose.mjs';
import {TAU,fade} from './time.mjs';

// A separately drawn, fully scrubbable edition for missing or lost WebGL.
function traveller(c:Brush,box:Sky,f:Moment){
  const q=pose(box,f),flip=q.swap>.5?-1:1;
  c.save();c.translate(q.x,q.y);c.scale(q.size*flip,q.size);c.rotate(.246);
  const gold='#ffce81';
  c.lineJoin='round';c.lineCap='round';
  c.fillStyle=stops(c.createLinearGradient(-146,0,0,0),[[0,'#66122b'],[.5,'#f44221'],[1,'#8b1521']]);
  c.beginPath();
  for(const sign of [1,-1]){
    for(let j=0;j<=100;j++){
      const t=sign>0?j/100:1-j/100;
      const u=t*(flip>0?322:96);
      c.lineTo(-u,9*Math.sin(u*.074-f.u*21)*fade(0,.14,t)+(flip<0?u*1.27:0)+sign*(4+14*t));
    }
  }
  c.fill();
  function disc(x:number,y:number,r:number,color:string|CanvasGradient){
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
  }
  for(const s of [-1,1]){
    c.lineWidth=13;c.strokeStyle='#c29d76';c.beginPath();c.moveTo(s*7,21);
    c.lineTo(s*11,53+s*Math.sin(f.u*16)*4);c.stroke();
    disc(s*11,53+s*Math.sin(f.u*16)*4,6.61,'#63341f');
  }
  disc(0,14,18,'#f1c18d');
  c.strokeStyle='#f0c997';c.lineWidth=10;c.beginPath();c.moveTo(-19,21);c.lineTo(-10,6);c.lineTo(11,7);c.lineTo(42,-23);c.stroke();
  disc(0,-13,22,'#41578180');c.lineWidth=1.1;c.strokeStyle=gold;c.stroke();
  disc(0,-10,15,'#e39b57');
  c.fill(new Path2D('M-11 -13L-13 -28L-2 -21L8 -22L14 -29L12 -12Z'));
  disc(10,-27,2.8,'#fff2bd');
  c.fillStyle='#8f1a12';c.beginPath();c.roundRect(-17,-4,34,8,4);c.fill();
  c.fillStyle='#4d291f';c.beginPath();c.roundRect(-13,4,26,21,4);c.fill();c.stroke();
  spark(c,0,15,7,gold);
  c.restore();
}

function animal(c:Brush,p:ReturnType<typeof pod>[number]){
  c.save();c.translate(p.x,p.y);c.scale(p.width,p.width);c.rotate(-p.angle);
  c.lineWidth=.00323;c.strokeStyle='#ffe9c3';
  c.fillStyle=stops(c.createLinearGradient(0,-.116,0,.112),[
    [0,'#97ebff'],[.19,'#2564a6'],[.6,'#122856'],[.73,'#387eac'],[.751,'#fff4de'],[1,'#988da4']
  ]);
  const beat=.069*Math.sin(p.beat);
  const body=new Path2D('M-.36 0C-.17 -.014 -.16 -.15 .199 -.114Q.469 -.092 .486 0Q.406 .133 .121 .109C-.136 .102 -.21 .038 -.36 .023Z');
  c.fill(body);c.stroke(body);c.fillStyle='#23518e';
  const flipper=new Path2D('M.151 .013 Q.157 .096 -.178 .181 Q-.134 .109 .023 .04Z');
  c.fill(flipper);c.stroke(flipper);
  c.save();c.translate(-.336,.014);c.rotate(beat*6);
  const tail=new Path2D('M.02 0Q-.01 -.14 -.212 -.205 L-.074 0L-.206 .195Q-.037 .137 .02 0Z');
  c.fill(tail);c.stroke(tail);c.restore();
  mist(c,.051,-.036,.081,'#f4ac50da');
  spark(c,.051,-.036,.04);spark(c,-.143,-.021,.019);
  c.beginPath();c.arc(.312,-.012,.008,0,TAU);c.fillStyle='#ffd686';c.fill();c.restore();
}

export function relief(c:Brush,box:Sky,f:Moment,drawing?:Galaxy,amount=0){
  let seed=29;
  const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const {w,h,unit}=box;
  c.save();
  c.fillStyle='#050917';c.fillRect(0,0,w,h);
  mist(c,.5*w,.47*h,unit*.715,'#1b376197');
  c.fillStyle='#ffe5ad';
  for(let j=0;j<822;j++){
    const z=.29+rnd()**6*1.471;
    c.globalAlpha=rnd()*.77;c.fillRect((rnd()+f.u*.05)%1*w,(rnd()+f.u*.14)%1*h,z,z);
  }
  c.globalAlpha=1-f.vanish;
  const {ring:r}=f;
  if(f.u<1){
    c.save();c.translate(r.x,r.y);c.rotate(r.roll);c.scale(r.width,r.height);
    c.fillStyle='#010106';c.beginPath();c.arc(0,0,1,0,TAU);c.fill();
    c.globalCompositeOperation='lighter';
    for(let j=0;j<78;j++){
      const rad=1+rnd()**3*.254;
      c.lineWidth=(j%6 ? .003 : .027);
      c.strokeStyle=j%6?'#fcab5759':'#d064292b';
      const a=rnd()*TAU-f.u*8;c.beginPath();c.arc(0,0,rad,a,a+rnd()*5);c.stroke();
      if(f.turn<1){
        c.save();c.globalAlpha=1-f.turn;
        c.beginPath();const y=.118+(rnd()-.5)*.173;
        c.moveTo(-4,y);c.quadraticCurveTo(.04,.392+(rnd()-.5)*.128,4,y-.6);c.stroke();c.restore();
      }
    }
    c.restore();
  }
  if(f.river>0){
    c.globalAlpha=f.river;
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<123;i++){
      const dx=(rnd()+rnd()-1)*r.width;
      c.strokeStyle=i%13?'#3b82c813':'#f8c88444';c.lineWidth=i%6?1.1:14;
      c.beginPath();c.moveTo(r.x+dx,r.y);
      c.bezierCurveTo(r.x+dx,h*.44,w*.178+dx,h*.471,w*.307+dx,h*1.094);c.stroke();
      spark(c,r.x+dx-w*.17,((rnd()+f.u*1.27)%1)*.77*h+r.y,.42+rnd()**4*3.4);
    }
    c.restore();
    for(const whale of pod(box,f.u))animal(c,whale);
  }
  c.globalAlpha=1;
  if(drawing&&amount>0){
    c.save();c.globalCompositeOperation='lighter';
    const {x,y,rx,ry}=projection(box);
    for(let i=0;i<6;i++){
      for(let j=0;j<33;j++){
        const spread=(rnd()-.5)*.479;
        c.strokeStyle=['#fbb05e21','#dc573824','#b35fce24','#629cf32b','#0ccbd125','#5b7bef29'][i];
        c.lineWidth=j%8?1+rnd()*4:13;
        c.beginPath();
        for(let s=0;s<=60;s++){
          const t=s/60*amount;
          const [a,b]=drawing.arm(t,i);
          c.lineTo(x+rx*(a+b*spread),y+ry*(b-a*spread));
        }
        c.stroke();
      }
    }
    c.restore();
  }
  traveller(c,box,f);c.restore();
}
