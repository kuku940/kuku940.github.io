import {type Brush,layer} from '../voyage/art';
import {type Passage} from '../voyage/sky';
import {alpine,orbit} from './alpine';
import {atStop} from './dial.mjs';
import {drifts} from './drifts';
import {inside,glass} from './glass';
import {room} from './room';
import {support,rim} from './metal';
import {model,lights,swim} from './tableau';
import {flurry} from './flurry';
import type {snow} from './snow.mjs';

export type Frame={x:number,y:number,s:number};
export type Moment={
  turn:number,time:number,lift:number,
  flakes:ReturnType<typeof snow>['flakes']
};
const stopAt=(n:number)=>atStop(n) as Passage;
export function centered(width:number,height:number):Frame{
  const s=Math.min(width/677,height/762);
  return {x:width/2,y:height/2-50*s,s};
}

// Each transparent sheet has a tight bounding box. Only landmarks on
// the visible arc of the turntable need to be built.
function sheet(s:number,x:number,y:number,w:number,h:number,draw:(c:Brush)=>void){
  const ink=layer(Math.ceil(w*s),Math.ceil(h*s));
  ink.scale(ink.canvas.width/w,ink.canvas.height/h);
  ink.translate(-x,-y);
  draw(ink);
  return (c:Brush,offset=0)=>c.drawImage(ink.canvas,x+offset,y,w,h);
}
export function theatre(c:Brush,{x,y,s}:Frame,decorate?:(context:Brush)=>void){
  const saved=new Map<Passage,ReturnType<typeof set>>();
  function set(index:Passage){
    return {
      sky:sheet(s,-350,-301,700,580,ink=>alpine(ink,index)),
      land:sheet(s,-204,-104,474,383,ink=>model(ink,index))
    };
  }
  function get(index:Passage){
    let scenery=saved.get(index);
    if(!scenery){scenery=set(index);saved.set(index,scenery)}
    return scenery;
  }
  const foreground=sheet(s,-312,-310,624,700,ink=>{
    ink.save();inside(ink);drifts(ink);ink.restore();
    glass(ink);rim(ink);
  });
  function align(){
    c.save();
    c.translate(x,y);c.scale(s,s);
    c.lineCap=c.lineJoin='round';
  }
  align();
  room(c,-x/s,-y/s,c.canvas.width/s,c.canvas.height/s);
  c.restore();
  decorate?.(c);
  align();support(c);c.restore();
  // Restore exactly the pixels we will paint. Re-clipping a translucent
  // rim over the previous frame accumulates a one-pixel halo over time.
  const leftEdge=Math.max(0,Math.floor(x-314*s)-1);
  const topEdge=Math.max(0,Math.floor(y-312*s)-1);
  const crop=layer(Math.ceil(x+314*s)-leftEdge+1,Math.ceil(y+392*s)-topEdge+1);
  crop.drawImage(c.canvas,-leftEdge,-topEdge);
  function island(index:Passage,delta:number,t:number){
    const distance=Math.abs(delta);
    if(distance>=.74)return;
    const angle=delta*Math.PI*2/3;
    const depth=1-Math.cos(angle);
    const size=1-.19*depth;
    c.save();
    c.globalAlpha=Math.min(1,(.74-distance)*5);
    c.translate(312*Math.sin(angle),42*depth);
    c.scale(size*(1-.26*depth),size);
    get(index).land(c);
    lights(c,index,t);
    c.restore();
  }
  return ({turn,time,lift,flakes}:Moment)=>{
    const low=Math.floor(turn),f=turn-low;
    const left=stopAt(low),right=stopAt(low+1);
    c.drawImage(crop.canvas,leftEdge,topEdge);
    align();c.save();
    inside(c);
    const offset=-12*Math.sin(f*Math.PI*2);
    get(left).sky(c,offset);
    if(f){
      c.globalAlpha=f*f*(3-2*f);get(right).sky(c,offset);
      c.globalAlpha=1;
    }
    orbit(c,f<.5?left:right,f<.5?f:f-1);
    flurry(c,flakes,false,time);
    if(f>.5)island(left,-f,time);
    if(f)island(right,1-f,time);
    if(f<=.5)island(left,-f,time);
    swim(c,time,lift);
    flurry(c,flakes,true,time);
    c.restore();
    foreground(c);
    c.restore();
  };
}
