import {at,ink,layer,shape,spark,spot,stroke,tau,wash,type Brush,type Pigment} from '../voyage/art';
import {coats,outline,paints,sheet} from './scales.mjs';

export type Mark={ink:number;tool:number;size:number;points:number[]};
export type Design={coat:number;name:string;strokes:Mark[]};
const {w,h}=sheet;
const flank=new Path2D();
for(const [x,y] of outline)flank.lineTo(x,y);
for(const [x,y] of [...outline].reverse())flank.lineTo(x,h-y);
flank.closePath();
const indigo='#162554',white='#ffffef';
const heart='M0 43 C-84 -9 -32 -67 0 -31 C32 -67 84 -9 0 43Z';
const star='M-7 -43Q0 -55 7 -43L18 -20L43 -16Q56 -14 46 -4L28 14L33 38Q35 51 23 45L0 33L-23 45Q-35 51 -33 38L-28 14L-46 -4Q-56 -14 -43 -16L-18 -20Z';
const widths=[10,24,48];
const stamps=[.46,.82,1.24];
export function pattern(c:Brush,m:Mark,base:Pigment){
  const {tool,size,points:p}=m;
  const color=paints[m.ink];
  if(tool===0||tool===4){
    const width=widths[size]*(tool===4?1.65:1);
    const pigment=tool===4?base:color;
    if(p.length===2){spot(c,p[0],p[1],width*.5,pigment);return}
    c.strokeStyle=pigment;c.lineWidth=width;
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length-2;i+=2){
      c.quadraticCurveTo(p[i],p[i+1],(p[i]+p[i+2])*.5,(p[i+1]+p[i+3])*.5);
    }
    c.lineTo(p[p.length-2],p[p.length-1]);c.stroke();
  }else at(c,p[0],p[1],stamps[size],0,()=>{
    if(tool===3){
      spot(c,0,0,45,color+'63');
      c.beginPath();c.arc(0,0,44,0,tau);c.lineWidth=8;c.strokeStyle=color;c.stroke();
      stroke(c,'M-30 -12Q-25 -26 -12 -29',white,7);
      spot(c,21,23,5,white);
    }else{
      shape(c,tool===1?star:heart,color,'#47165b33',3);
      stroke(c,tool===1?'M-6 -26L-1 -36':'M-31 -13Q-30 -25 -18 -27',white+'bf',6);
    }
  });
}

// The unclipped plate extends under the mesh edges to keep distant mip levels opaque.
export function plate(c:Brush,work:Design){
  const [,dark,light]=coats[work.coat];
  const base=wash(c,116,458,[light,dark,dark,light,white]);
  c.fillStyle=base;c.fillRect(0,0,w,h);
  for(const mark of work.strokes)pattern(c,mark,base);
  c.fillStyle=wash(c,134,439,['#fffbd14a','#fff8de04','#1505470d','#ffe5c432']);
  c.fillRect(0,0,w,h);
  // Scalloped, almost transparent iridescence.
  c.strokeStyle='#fffdd71f';c.lineWidth=3;
  c.beginPath();
  for(let j=0;j<6;j++)for(let i=0;i<8;i++){
    const x=345+i*49+j%2*24,y=188+j*38;
    c.moveTo(x,y-14);c.quadraticCurveTo(x-24,y,x,y+14);
  }
  c.stroke();
  stroke(c,'M572 183 Q649 149 728 158 M751 160 L772 163',white+'8c',10);
  spot(c,801,312,29,'#ff6977be',13);
  spot(c,790,308,9,'#fffbd693',4);
}

function face(c:Brush){
  spot(c,793,261,43,indigo,46);
  spot(c,793,261,37,white,40);
  spot(c,799,257,32,indigo,34);
  spot(c,811,245,10,white);
  spot(c,786,269,6,'#90eaff');
  stroke(c,'M856 295 Q879 331 909 296',indigo,8);
  spark(c,737,201,13,white);
}

function fins(c:Brush,dark:string,light:string){
  const tail=wash(c,162,407,[white,light,dark,light,white]);
  shape(c,'M301 269C206 253 143 160 43 155Q130 291 43 421C135 414 215 323 301 307Z',tail,indigo,8);
  for(const side of [1,-1]){
    c.save();c.translate(0,h/2);c.scale(1,side);
    shape(c,'M601 85Q479 219 350 246Q380 146 334 27Q514 42 601 85Z',
      wash(c,35,213,[dark,light,dark]),indigo,8);
    stroke(c,'M365 55 Q415 77 445 108 M399 57 Q456 76 489 110 M435 62 L511 95',white+'96',7);
    stroke(c,'M87 104Q145 67 220 39 M105 65Q146 39 217 22 M121 27 L179 14',white+'85',7);
    c.restore();
  }
}
export function portrait(c:Brush,work:Design){
  const [,dark,light]=coats[work.coat];
  c.save();c.lineCap=c.lineJoin='round';
  fins(c,dark,light);
  c.save();c.clip(flank);plate(c,work);c.restore();
  c.lineWidth=8;c.strokeStyle=indigo;c.stroke(flank);
  shape(c,'M671 304Q598 286 487 377Q615 394 687 337',
    wash(c,303,379,[dark+'91',light+'f1']),indigo+'bd',5);
  stroke(c,'M541 365L625 338 M540 350L609 329',white+'bd',6);
  face(c);
  c.restore();
}
export function miniature(work:Design,width=320){
  const c=layer(width,Math.round(width*h/w));c.scale(width/w,width/w);
  portrait(c,work);return c.canvas;
}

export function costume(work:Design){
  const c=layer(480,288);
  c.scale(c.canvas.width/w,c.canvas.height/h);
  plate(c,work);face(c);
  return {body:c.canvas,side:miniature(work,c.canvas.width)};
}
