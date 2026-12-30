import {type Brush,at,glow,shape,spot,spark,tau,wash} from '../voyage/art';
import {starlight} from '../haven/starlight';
import type {Artwork} from '../lake/pigments';
import {type Moment,theatre} from './theatre';

export const formats=[
  {name:'手机',w:1170,h:2532,cx:.5,cy:.596,r:.192,ax:.5,ay:.323,size:.17},
  {name:'电脑',w:2560,h:1440,cx:.614,cy:.45,r:.339,ax:.284,ay:.315,size:.247},
  {name:'方形',w:1600,h:1600,cx:.5,cy:.538,r:.288,ax:.5,ay:.126,size:.228},
];
function star(c:Brush){
  const ring=new Path2D();
  ring.ellipse(0,-24,4,6,0,0,tau);
  c.strokeStyle='#e39f58';c.lineWidth=2;c.stroke(ring);
  shape(c,'M0-22L6-7L23-6L10 5L13 20L0 12L-13 20L-10 5L-23-6L-6-7Z',
    wash(c,-15,16,['#fff7b9','#ffd34b','#ec7e3c']),'#ffebb0',1.8);
  shape(c,'M0 0L0-20L-5-5ZM0 0L-20-5L-10 4ZM0 0L-11 18L0 11ZM0 0L12 18L9 5ZM0 0L20-5L5-5Z','#c660354d','');
  spark(c,-6,-3,5.2);
}
// One strand of a brass mobile. Only the two edges enter the clock area.
function pendant(c:Brush,x:number,y:number,size:number,moon:boolean){
  c.save();
  c.lineJoin=c.lineCap='round';
  const w=size/(moon?32:23);
  c.beginPath();c.moveTo(x,0);c.lineTo(x,y-size*.85);
  c.lineWidth=w*1.5;c.strokeStyle='#fbd588ab';c.stroke();
  for(let i=0;i<3;i++){
    const cy=y-size*(1.84+i*.63);
    spot(c,x,cy,(i===1?4.8:2.7)*w,'#ffe38c');
    spot(c,x-w,cy-w,1.7*w,'#fffcea');
  }
  glow(c,x,y,size*3.9,'#ff95307d');
  at(c,x,y,w,0,()=>{
    if(moon){
      shape(c,'M2-33A33 33 0 1 0 32 11Q-15 11 2-33Z',
        wash(c,-33,36,['#fffdc1','#ffc34f','#f28542']),'#fff1af',2);
      spark(c,13,-6,9);spark(c,26,-17,5);
    }else star(c);
  });
  c.restore();
}
type Format=typeof formats[number];
function ornaments(c:Brush,f:Format,art:Artwork){
  const {w,h,ax,ay,size}=f;
  const sky=starlight(art);
  if(w>h){
    pendant(c,w*.164,h*.43,h*.023,true);
    pendant(c,w*.39,h*.184,h*.016,false);
    pendant(c,w*.849,h*.284,h*.022,false);
  }else{
    const tall=h>w;
    pendant(c,w*.109,h*(tall?.359:.243),w*.032,true);
    pendant(c,w*.894,h*(tall?.393:.282),w*.022,false);
    pendant(c,w*.817,h*(tall?.271:.174),w*.014,false);
  }
  sky(c,w*ax,h*ay,h*size,h*size*.57,1.2);
}
export function wall(target:HTMLCanvasElement,moment:Moment,format:Format,art?:Artwork){
  const {w,h,cx,cy,r}=format;
  target.width=w;target.height=h;
  const c=target.getContext('2d',{alpha:false});
  if(!c)throw Error('no canvas');
  const draw=theatre(c,{x:w*cx,y:h*cy,s:r*h/300},art?c=>ornaments(c,format,art):undefined);
  draw(moment);
}
