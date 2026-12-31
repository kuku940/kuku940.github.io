import {sculpture} from './mesh.mjs';

export function hull(t,u,v){
  const r=Math.sin(t*Math.PI)**.63;
  const weight=.48+.65*t;
  return [.155*u*r*weight,.296*v*r*weight,.60-1.15*(1-t)**1.28];
}

// Shared by every member of a school. Shape, palette, fin speed and
// shoaling direction are instanced rather than baked into the mesh.
export function minnow(){
  const {rings,oval,finish}=sculpture();
  rings(0,17,12,hull);
  // Sweep towards the trailing edge of a forked, ribbed caudal fin.
  rings(1,12,8,(t,u,v)=>{
    const tip=Math.sqrt(1-t**12);
    return [.041*u*(1-.73*t)*tip, (.044+.207*t)*v*tip,
      -.405-.23*t-.35*t*v*v*tip*tip];
  });
  for(const side of [-1,1]){
    rings(side===1?2:3,6,8,(t,u,v)=>{
      const r=(1-t)**.76;
      return [.043*u*r,side*(.095+t*.316),-.045-.286*t+.256*r*v];
    });
    rings(4,5,6,(t,u,v)=>{
      const r=Math.sqrt(1-t);
      return [side*(.11+.12*t+.018*r*u),-.016-.126*t+.072*r*v,.2-.313*t];
    });
    oval(5,side*.108,.045,.402,.056,.072,.069,5,8);
    oval(6,side*.129,.051,.412,.053,.055,.056,5,8);
    oval(7,side*.166,.073,.43,.015,.015,.015,4,6);
  }
  return finish();
}
