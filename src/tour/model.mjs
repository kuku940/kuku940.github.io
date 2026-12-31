import {add,cross,diff,scale,unit} from './lens.mjs';

export const turn=2*Math.PI;
export const light=rgb=>rgb+0x1000000;
export function rotation(yaw=0,pitch=0,roll=0){
  const x=Math.cos(yaw),y=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);
  const a=Math.cos(roll),b=Math.sin(roll);
  return [
    [a*x+b*v*y,b*u,-a*y+b*v*x],
    [-b*x+a*v*y,a*u,b*y+a*v*x],
    [u*y,-v,u*x]
  ];
}

const apply=([i,j,k],[x,y,z])=>[
  i[0]*x+j[0]*y+k[0]*z,i[1]*x+j[1]*y+k[1]*z,i[2]*x+j[2]*y+k[2]*z
];
const axes=rotation();
const tables=new Map();
function circle(n){
  if(!tables.has(n)){
    tables.set(n,Array.from({length:n},(_,i)=>[Math.cos(i*turn/n),Math.sin(i*turn/n)]));
  }
  return tables.get(n);
}

// Bake local transforms and colours into one indexed mesh per moving part.
// Coordinates are Y-up. The station entrances face the positive Z axis.
export function model(){
  const data=[],indices=[];
  let center=[0,0,0],basis=axes,zoom=1;
  function local(x,y,z,angles,fn,size=1){
    const p=center,m=basis,k=zoom;
    center=add(center,apply(basis,[x*zoom,y*zoom,z*zoom]));
    basis=rotation(...angles).map(a=>apply(m,a));zoom*=size;
    try{fn()}finally{center=p;basis=m;zoom=k}
  }
  function vertex(c,p,n){
    const [x,y,z]=apply(basis,p);
    const [a,b,d]=apply(basis,n);
    const i=data.length/10;
    data.push(center[0]+zoom*x,center[1]+zoom*y,center[2]+zoom*z,a,b,d,
      (c>>16&255)/255,(c>>8&255)/255,(c&255)/255,c>>>24);
    return i;
  }
  function facet(color,a,b,c){
    const n=unit(cross(diff(b,a),diff(c,a)));
    indices.push(vertex(color,a,n),vertex(color,b,n),vertex(color,c,n));
  }
  function quad(a,b,c,d){
    indices.push(a,b,c,a,c,d);
  }
  function box(color,x,y,z,w,h,d){
    const radii=[w*.5,h*.5,d*.5];
    for(let i=0;i<3;i++)for(const sign of [-1,1]){
      const f=axes[i],u=axes[(i+1)%3],v=axes[(i+2)%3];
      const n=scale(f,sign);
      const p=add([x,y,z],scale(n,radii[i]));
      const a=scale(u,radii[(i+1)%3]*sign),b=scale(v,radii[(i+2)%3]);
      const k=vertex(color,diff(diff(p,a),b),n);
      vertex(color,diff(add(p,a),b),n);vertex(color,add(add(p,a),b),n);vertex(color,add(diff(p,a),b),n);
      quad(k,k+1,k+2,k+3);
    }
  }
  // Offset a smaller box by a sphere. Each face owns half of its
  // four rounded edges, sharing positions and normals at the seams.
  function rounded(color,x,y,z,w,h,d,r,steps=2){
    r=Math.min(r,w/2,h/2,d/2);
    const core=[w/2-r,h/2-r,d/2-r],row=2*steps+2;
    const fraction=i=>i<=steps?i/steps-1:(i-steps-1)/steps;
    for(let i=0;i<3;i++)for(const sign of [-1,1]){
      const f=scale(axes[i],sign),u=(i+1)%3,v=(i+2)%3;
      const a=scale(axes[u],sign),b=axes[v],center=add([x,y,z],scale(f,core[i]));
      for(let j=0;j<row;j++)for(let k=0;k<row;k++){
        const n=unit(add(f,add(scale(a,fraction(k)),scale(b,fraction(j)))));
        const corner=add(center,add(scale(a,k<=steps?-core[u]:core[u]),scale(b,j<=steps?-core[v]:core[v])));
        const last=vertex(color,add(corner,scale(n,r)),n);
        if(j&&k)quad(last-row-1,last-row,last,last-1);
      }
    }
  }
  function strip(color,steps,n,point){
    for(let i=0;i<=steps;i++){
      const start=data.length/10;
      for(let j=0;j<n;j++){
        const [u,v]=circle(n)[j];
        const [p,normal,tint=color]=point(i/steps,u,v);
        const a=vertex(tint,p,normal),b=start+(j+1)%n;
        if(i)quad(a-n,a,b,b-n);
      }
    }
  }
  function ball(color,x,y,z,w,h=w,d=w,n=12){
    const bands=Math.max(4,Math.ceil(n*.625));
    strip(color,bands,n,(s,u,v)=>{
      const a=Math.PI*(s-.5),k=Math.cos(a),r=Math.sin(a);
      return [[x+w*k*u,y+h*r,z+d*k*v],unit([k*u/w,r/h,k*v/d])];
    });
  }
  function hoop(color,x,y,z,r,tube,n=32,m=7){
    strip(color,n,m,(s,u,v)=>{
      const a=Math.cos(s*turn),b=-Math.sin(s*turn);
      return [[x+(r+tube*u)*a,y+tube*v,z+(r+tube*u)*b],[a*u,v,b*u]];
    });
  }
  function rod(color,p,q,r,top=r,n=10,caps=true){
    const delta=diff(q,p);
    const length=Math.hypot(...delta);
    if(length<1e-6)return;
    const d=scale(delta,1/length);
    const a=unit(cross(d,Math.abs(d[2])>.86?axes[0]:axes[2]));
    const b=cross(a,d);
    const slope=scale(d,(r-top)/length);
    const first=data.length/10;
    for(const [u,v] of circle(n)){
      const t=add(scale(a,u),scale(b,v));
      const normal=r===top?t:unit(add(t,slope));
      const lower=add(p,scale(t,r)),upper=add(q,scale(t,top));
      vertex(color,lower,normal);vertex(color,upper,normal);
      if(caps){vertex(color,lower,scale(d,-1));vertex(color,upper,d)}
    }
    const step=caps?4:2;
    for(let j=0;j<n;j++){
      const i=first+j*step,k=first+(j+1)%n*step;
      quad(i,i+1,k+1,k);
      if(caps&&j>0&&j<n-1){
        if(r)indices.push(first+2,i+2,k+2);
        if(top)indices.push(first+3,k+3,i+3);
      }
    }
  }
  function drum(color,x,y,z,r,h,top=r,n=24){
    rod(color,[x,y-h*.5,z],[x,y+h*.5,z],r,top,n);
  }
  function finish(){
    const Format=data.length/10<=65536?Uint16Array:Uint32Array;
    return {vertices:new Float32Array(data),indices:new Format(indices)};
  }
  return {local,facet,rod,drum,ball,hoop,box,rounded,strip,finish};
}
