import {sculpture} from './mesh.mjs';

// +Z points towards the mouth, +Y is dorsal. The paired fins and eyes
// attach to the same local frame as the leading edge of the wings.
export function manta(){
  const {rings,oval,finish}=sculpture();
  rings(0,80,44,(t,u,v)=>{
    const s=t*2-1,x=s*1.87,n=Math.abs(s);
    const tip=Math.sqrt(1-n**12);
    const front=-.21+(1.11*(1-n**1.27)+.012)*tip;
    const back=-.21-(.33*(1-n*n)+.35*Math.exp(-19*n*n)+.09*(1-n)**4)*tip;
    const height=(.036+.219*Math.exp(-17*n*n))*(1+.15*u)*tip;
    return [x,v*height+.026*(1-n*n)*u,(front+back+(front-back)*u)*.5];
  });
  // Tail, the little dorsal sail and the feeding lobes.
  rings(1,44,10,(t,u,v)=>{
    const r=(.022+.054*(1-t)**8)*(1-t**3);
    return [u*r,v*r-.04*t-.045,-.76-t*2.13];
  });
  rings(2,12,14,(t,u,v)=>{
    const r=Math.sqrt(1-t);
    return [u*.047*r,.035+.26*t,-.665-.24*t+v*.205*r];
  });
  for(const side of [-1,1]){
    rings(3,24,16,(t,u,v)=>{
      const r=Math.sqrt(1-t**6)*(.112-.057*t);
      return [side*(.251+.108*Math.sin(t*2.95)+u*r),
        .007+.113*t*t+.048*Math.sin(5.7*t)+v*r*.76,.676+.531*t];
    });
    const x=side*.348;
    oval(4,x,.066,.725,.122,.12,.122);
    oval(5,x+side*.027,.074,.751,.103,.106,.11);
    oval(6,x+side*.048,.088,.776,.083,.088,.096);
    oval(7,x+side*.05,.128,.857,.025,.024,.018,7,10);
    oval(7,x+side*.082,.072,.864,.01,.01,.01,6,8);
  }
  // Dark curved mouth with ends set into the surface of the snout.
  rings(8,26,10,(t,u,v)=>{
    const q=t*2-1,r=.013*Math.sqrt(1-q**12);
    return [.192*q,-.026+.061*q*q+r*v,.899-.051*q*q+r*u];
  });
  return finish();
}
