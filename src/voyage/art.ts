import {type Brush,type Pigment} from '../lake/brush';
export {at,glow,ink,layer,random,spark,spot,stroke,tau,wash,type Brush,type Pigment} from '../lake/brush';

export const edge='#172654',ivory='#fff6cf',gold='#ffcc57',amber='#ff8d42';
const shapes=new Map<string,Path2D>();
export function shape(c:Brush,d:string,fill:Pigment,outline:Pigment=edge,w=2){
  let path=shapes.get(d);
  if(!path){path=new Path2D(d);shapes.set(d,path)}
  paint(c,path,fill,outline,w);
}
export function paint(c:Brush,path:Path2D,fill:Pigment,outline:Pigment,w=2){
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(outline){c.strokeStyle=outline;c.lineWidth=w;c.stroke(path)}
}
