import {sculpture} from './mesh.mjs';

export function jellyfish(){
  const {rings,oval,finish}=sculpture();
  // Scalloped bell, curling lip and four petal-like oral arms.
  rings(0,19,72,(t,u,v)=>{
    const latitude=t*1.80;
    const wave=Math.cos(12*Math.atan2(v,u));
    const r=Math.sin(latitude)*(.81+.033*wave*t*t);
    return [u*r,.67*Math.cos(latitude)+.061*t**6*wave,v*r];
  });
  rings(1,4,72,(t,u,v)=>{
    const wave=Math.cos(12*Math.atan2(v,u));
    const r=.778+.033*wave-.061*t+.019*Math.sin(3.14*t);
    return [u*r,-.15+.061*wave-.096*t,v*r];
  });
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5;
    const x=Math.cos(a),z=Math.sin(a);
    rings(2,28,6,(t,u,v)=>{
      const len=1.36+i*.069;
      const spiral=7*t+i,rad=.07+.043*Math.sin(4.5*t);
      const d=.187+.092*Math.sin(8*t+i);
      const r=rad*(1-t**3)*(1+.27*Math.sin(t*24));
      return [x*d+u*r*Math.cos(spiral)+v*r*.31,.09-len*t,z*d+u*r*Math.sin(spiral)-v*r*.36];
    });
    oval(3,x*.18,.249,z*.18,.113,.094,.113,6,10);
  }
  // Stagger both length and curvature to avoid a rigid fringe.
  for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/6;
    const x=Math.cos(a),z=Math.sin(a),len=1.25+.98*(.5+.5*Math.cos(i*5.15));
    rings(4,24,5,(t,u,v)=>{
      const d=.68-.148*t+.072*Math.cos(9*t+i);
      const w=.024-.014*t;
      return [x*d+w*u,-.145-len*t,z*d+w*v];
    });
  }
  return finish();
}

// Relative position, height, depth, scale, phase and colour.
export const bloom=[
  [.41,.495,-1.21,.168,.56,0],
  [.731,.155,-3.44,.131,1.62,1],
  [.069,.395,-5.61,.082,1.08,2],
  [-.676,.048,-1.71,.146,3.,2],
  [-.36,-.39,-3.87,.125,1.2,1],
  [-.741,.466,-4.94,.087,2.87,0],
  [.068,-.124,-6.2,.081,4.17,2]
];
