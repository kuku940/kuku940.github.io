import {at,glow,ink,random,shape,spot,spark,stroke,tau,wash,type Brush} from '../voyage/art';
import {ring,spun,shadow,ember,foil,lemon,sea,jewel,strokeLine} from './enamel';

// All distances on the clock are expressed in engraving units, 300 to the rim.
function heavens(c:Brush){
  c.save();
  c.beginPath();c.arc(0,0,173,0,tau);c.clip();
  const sky=c.createRadialGradient(18,68,0,10,0,206);
  ['#754977','#253467','#122452','#0b183e'].forEach((col,i)=>sky.addColorStop(i/3,col));
  c.fillStyle=sky;c.fillRect(-180,-180,360,360);
  const rng=random(129);
  for(let i=0;i<230;i++){
    const x=rng()*346-173,y=rng()*346-173,r=rng();
    spot(c,x,y,.55+r*.95,r>.79?'#fff0b1aa':'#a7eff77d');
  }
  for(let i=0;i<3;i++){
    at(c,0,10,1,-.28+i*.64,()=>{
      c.beginPath();c.ellipse(0,0,205,95,0,0,tau);
      c.strokeStyle='#a7faf142';c.lineWidth=1.45;c.stroke();
    });
  }
  for(const chain of [
    [[-150,-20],[-127,-45],[-134,-67],[-101,-72],[-83,-55],[-127,-45]],
    [[54,-72],[88,-95],[91,-62],[130,-55],[144,-30]],
    [[-142,30],[-113,45],[-94,31],[-72,60]],
    [[101,33],[131,8],[117,42],[85,67]]
  ]){
    stroke(c,'M'+chain.join('L'),'#6cadd0',1.7);
    for(const [x,y] of chain)spot(c,x,y,2.7,lemon);
  }
  for(const [x,y,r] of [[-83,-55,7],[88,-95,8],[117,42,5],[-113,45,6],[61,-125,6],[-75,-112,4]]){
    glow(c,x,y,r*3.5,'#9ae6ff77');spark(c,x,y,r,'#fffdd8');
  }
  const hills=[
    ['M-180 95L-134 44L-86 106L-59 84L-27 122L16 78L48 97L112 35L180 73V180H-180Z','#396496'],
    ['M-180 130L-126 76L-91 115L-62 102L-13 148L62 99L89 117L120 80L185 120V181H-180Z','#223769']
  ];
  for(const [path,color] of hills)ink(c,path,color);
  ink(c,'M-167 79L-134 44L-100 87L-136 61L-140 69L-144 65Z M68 76L112 35L151 65L111 48L105 60L97 57Z','#9bc2d6');
  ink(c,'M-182 98Q-99 73 -57 122T180 88V183H-180Z','#111d44');
  for(let i=0;i<76;i++){
    const x=rng()*260-130;
    const y=135-Math.abs(x)*.24+rng()*28;
    const w=5+rng()*7,h=7+rng()*14;
    c.fillStyle='#13214e';c.fillRect(x,y-h,w,h+16);
    c.fillStyle=i%3?'#ffc768':'#92f9ed';c.fillRect(x+1,y-h+2,2,3);
    if(i%8===0)glow(c,x,y-h,8,'#ffb23a66');
  }
  c.restore();
}

function sunMoon(c:Brush){
  // The crescent is a cut-out, so the sky and its stars show through.
  at(c,0,-99,1,0,()=>{
    for(let i=0;i<28;i++){
      at(c,0,0,1,tau*i/28,()=>strokeLine(c,0,-32,0,i%2?-38:-44,i%2?'#82cdda':'#ffd884',2.2));
    }
    ring(c,50,'#57b8bd94',1.4);
    glow(c,0,0,52,'#dba35a77');
    shape(c,'M2-28C-17-7-2 17 24 10C16 34-19 37-28 9Q-36-17 2-28Z',
      wash(c,-28,28,['#fffcd4','#ffcf55','#ff874a']),ember,1.7);
    stroke(c,'M-21 7Q-28-9-10-20',lemon,2.7);
    spark(c,12,-10,10,lemon);
  });
}

function boundary(c:Brush){
  const metal=spun(c),opposite=spun(c,Math.PI*.59);
  spot(c,0,9,304,'#100e24');
  spot(c,0,1,301,ember);
  spot(c,0,0,298,metal);
  ring(c,296,lemon,1.8);ring(c,290,ember,2.5);
  ring(c,285,opposite,6);ring(c,281,shadow,3.4);
  ring(c,269,'#0a384b',22);ring(c,275,'#33767a',3);
  ring(c,264,'#081b38',3);
  ring(c,260,opposite,6);ring(c,256,ember,2);
  for(let i=0;i<72;i++){
    at(c,0,0,1,tau*i/72,()=>{
      if(i%6===0){
        shape(c,'M0-287L20-270L0-252L-20-270Z',metal,ember,2);
        jewel(c,0,-270,9,i%18===0);
      }else{
        const large=i%6===3;
        const r=large?4.3:2.6;
        spot(c,0,-269,r+1,'#091932');
        spot(c,0,-270,r,large?lemon:foil);
        spot(c,-.9,-271,r*.52,'#ffffce');
      }
    });
  }
}

function hours(c:Brush){
  c.save();
  c.textAlign='center';c.textBaseline='middle';
  c.lineWidth=4;c.strokeStyle=shadow;
  for(let i=1;i<=12;i++){
    const angle=i*tau/12;
    const label=String(i);
    c.font=i>9?'bold 46px "Times New Roman", serif':'bold 53px "Times New Roman", serif';
    const box=c.measureText(label);
    const x=Math.sin(angle)*211+(box.actualBoundingBoxLeft-box.actualBoundingBoxRight)/2;
    const y=-Math.cos(angle)*211+(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)/2-1;
    c.strokeText(label,x,y);
    c.fillStyle='#8c421e';
    c.fillText(label,x,y+2);
    c.fillStyle=wash(c,y-17,y+17,['#fffbc2','#ffe18a','#f5a643']);
    c.fillText(label,x,y);
  }
  c.restore();
  for(let i=0;i<60;i++){
    at(c,0,0,1,tau*i/60,()=>{
      if(i%5)strokeLine(c,0,-248,0,-241,'#f7cd85',2.6);
      else{
        shape(c,'M0-256L6-247L0-239L-6-247Z',lemon,ember,1.7);
        spark(c,0,-247,4,'#ffffe6');
      }
    });
    if(i%5===0){
      at(c,0,0,1,tau*(i+2.5)/60,()=>{
        stroke(c,'M-4-229L0-237L4-229M0-202V-186','#427a8a',1.65);
        spark(c,0,-215,6,sea);
      });
    }
  }
}

export function plate(c:Brush){
  c.save();
  c.lineCap=c.lineJoin='round';
  boundary(c);
  spot(c,0,0,255,wash(c,-255,255,['#0a1a38','#153b57','#101d43']));
  ring(c,251,'#d7954f',2);
  ring(c,179,spun(c),5);ring(c,174,'#2d8989',2);
  heavens(c);sunMoon(c);hours(c);
  c.restore();
}
