export type Brush=CanvasRenderingContext2D;
export type Pigment=string|CanvasGradient;
export const tau=2*Math.PI;
export const shore=552, height=900, width=4320, origin=width/2, span=1080;
export function random(seed:number){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
export function layer(w:number,h:number){
  const canvas=document.createElement('canvas');
  canvas.width=w;
  canvas.height=h;
  const c=canvas.getContext('2d');
  if(!c)throw Error('canvas unavailable');
  c.lineCap=c.lineJoin='round';
  return c;
}
export function at(c:Brush,x:number,y:number,scale:number,tilt:number,paint:()=>void){
  c.save();
  c.translate(x,y);c.scale(scale,scale);c.rotate(tilt);
  paint();
  c.restore();
}
export function stroke(c:Brush,path:string,color:Pigment,w=1){
  c.lineWidth=w;c.strokeStyle=color;
  c.stroke(new Path2D(path));
}
export function ink(c:Brush,path:string|Path2D,color:Pigment){
  c.fillStyle=color;
  c.fill(typeof path==='string'?new Path2D(path):path);
}
export function wash(c:Brush,from:number,to:number,stops:string[]){
  const g=c.createLinearGradient(0,from,0,to);
  stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
  return g;
}
export function spot(c:Brush,x:number,y:number,r:number,color:Pigment,ry=r){
  c.fillStyle=color;
  c.beginPath();c.ellipse(x,y,r,ry,0,0,tau);c.fill();
}
export function glow(c:Brush,x:number,y:number,r:number,color:string,ry=r){
  c.save();
  c.translate(x,y);c.scale(1,ry/r);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color);
  g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);
  c.restore();
}
const gleam=new Path2D('M0 -1.32Q.08 -.08 .94 0Q.08 .08 0 1.32Q-.09 .07 -.94 0Q-.09 -.08 0 -1.32');
export function spark(c:Brush,x:number,y:number,r:number,color='#fffbcc'){
  c.save();c.translate(x,y);c.scale(r,r);ink(c,gleam,color);c.restore();
}
