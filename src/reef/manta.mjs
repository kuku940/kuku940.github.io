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
      const r=Math.sqrt(1-t**6)*(.096-.047*t);
      return [side*(.246+.116*Math.sin(t*1.92)+u*r),
        -.080-.104*Math.sin(t*2.45)+v*r*.83,.626+.515*t];
    });
    const x=side*.373;
    oval(4,x,.087,.706,.116,.113,.122);
    oval(5,x+side*.02,.092,.727,.107,.104,.112);
    oval(6,x+side*.041,.099,.75,.089,.091,.103);
    oval(7,x+side*.052,.14,.844,.025,.024,.018,7,10);
    oval(7,x+side*.09,.075,.836,.01,.01,.01,6,8);
  }
  // Dark curved mouth with ends set into the surface of the snout.
  rings(8,26,10,(t,u,v)=>{
    const q=t*2-1,r=.013*Math.sqrt(1-q**12);
    return [.192*q,-.026+.061*q*q+r*v,.899-.051*q*q+r*u];
  });
  return finish();
}
