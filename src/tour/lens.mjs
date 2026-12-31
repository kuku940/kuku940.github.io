import {stops} from './stops.mjs';

export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const diff=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-b[1]*a[2],a[2]*b[0]-b[2]*a[0],a[0]*b[1]-b[0]*a[1]];
export const unit=a=>scale(a,1/(Math.hypot(...a)||1));
export const mix=(x,y,t)=>x+t*(y-x);
export const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];

// At perspective = 0 the map is an orthographic miniature. The same
// projection supports a ride close to the rails without a camera cut.
export function lens(w,h,target,span,tilt,heading=0,perspective=0){
  const s=Math.sin(heading),c=Math.cos(heading),u=Math.sin(tilt),v=Math.cos(tilt);
  const right=[c,0,-s],up=[-s*u,v,-c*u],back=[s*v,u,c*v];
  const halfH=span/2,halfW=halfH*w/h;
  const inv=perspective/halfH;
  const near=inv>0?Math.min(.936/inv,64):64,far=-128;
  // Solve zclip=-wclip on the near plane and +wclip on the far plane.
  const gain=(2-(near+far)*inv)/(far-near),bias=1-far*(inv+gain);
  const matrix=new Float32Array(16);
  for(let i=0;i<4;i++){
    const pos=i===3?scale(target,-1):[+(i===0),+(i===1),+(i===2)];
    const z=dot(back,pos),k=i===3?1:0;
    matrix.set([dot(right,pos)/halfW,dot(up,pos)/halfH,z*gain+bias*k,k-inv*z],i*4);
  }
  return {w,h,matrix,target,right,up,back,halfH,halfW,inv,tilt,heading,perspective};
}

export function project(view,point){
  const p=diff(point,view.target),z=dot(p,view.back),q=1-z*view.inv;
  if(q<=0)return null;
  const scale=view.h/(2*view.halfH*q);
  return {x:view.w/2+dot(p,view.right)*scale,y:view.h/2-dot(p,view.up)*scale,z,scale};
}

export function islandMap(w,h){
  if(!(w>0&&h>0&&Number.isFinite(w)&&Number.isFinite(h)))return null;
  const ratio=Math.min(1,Math.max(0,(w/h-.56)/1.6));
  const tilt=mix(.652,.54,ratio);
  const ppm=Math.min(w/11.64,h/11.92);
  const span=h/ppm;
  const dx=.321*w/ppm,dz=.304*span/Math.sin(tilt);
  const sites=stops.map(({x,z})=>[x*dx,0,z*dz]);
  const view=lens(w,h,[0,.653,0],span,tilt);
  return {sites,dx,dz,view};
}

// Test a sphere against the four side planes, in view coordinates.
// The changing depth across its radius matters on the ride and in orbit.
export function visible(view,center,radius){
  const p=diff(center,view.target),w=1-dot(p,view.back)*view.inv;
  const fits=(axis,span)=>Math.abs(dot(p,axis))<=w*span+radius*Math.hypot(1,view.inv*span);
  return fits(view.right,view.halfW)&&fits(view.up,view.halfH);
}
