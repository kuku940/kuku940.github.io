import {atDepth,windowAt} from './view.mjs';
import {capacity} from './friends.mjs';

// Leave the ordinary simulation intact. A class photo gets its own
// camera, a fixed moment of the wing beat and space for every painted fish.
export function group(scene){
  const n=Math.min(scene.skins?.length??0,capacity);
  if(!n)return scene;
  const {width,height}=scene.view;
  const view=windowAt(width,height);
  const wide=width/height>1.26;
  const lanes=wide?[[1],[2],[3],[2,2],[2,3],[3,3]]:
    [[1],[1,1],[1,2],[2,2],[1,2,2],[2,2,2]];
  const rows=lanes[n-1];
  const portrait=Math.min(1,Math.max(0,(1-width/height)*2));
  const span=wide?.635:.602;
  const top=.601-span/2-(n===1?.104*portrait:rows.length===2?.029*portrait:0);
  const dy=span/rows.length;
  const fish=[];
  for(const [j,count] of rows.entries()){
    const dx=.922/count;
    const size=Math.min(view.hx*dx*1.143,view.hy*dy*1.86,view.hy*.862);
    for(let column=0;column<count;column++){
      const idx=fish.length;
      const point=(column+.5)*dx+.039;
      const dir=point<.499?1:point>.501?-1:j%2?-1:1;
      const z=1.88+.101*Math.cos(idx*2);
      const x=point+dir*.064*size/view.hx;
      const y=top+dy*(j+.5)+dy*.067*Math.cos(j*1.56+column*3.05);
      const p=atDepth(view,width*x,height*y,z);
      const yaw=dir*1.47;
      const pitch=.086*Math.cos(2.08*idx+1.48);
      fish.push([p.x,p.y,p.z,size*(1-z/view.d),yaw,pitch,0,0,1001+idx,0,idx+1,0]);
    }
  }
  const p=atDepth(view,width*.5,height*(.188+(n===1?.091:.043)*portrait),.13);
  const ray={...p,yaw:0,pitch:-.226,roll:0,size:Math.min(view.hx*.42,view.hy*.398)};
  return {...scene,view,time:1.32,fish,ray,treats:[]};
}
