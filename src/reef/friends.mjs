import {atDepth,onGlass} from './view.mjs';
import {glide} from './current.mjs';

export const capacity=6;
export const arrivalTime=6;
const first=1001;
const blend=(a,b,k)=>a+(b-a)*k;
const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)));
const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;

// Three offset circuits just behind the feeding area. Opposite members
// of a pair go round the back independently of the stock school.
function lane(view,time,index){
  const slot=index%3;
  const speed=[.407,-.339,.371][slot];
  const a=time*speed+[.39,-.58,1.07][slot]+(index>=3?Math.PI:0);
  const z=1.56+Math.min(.71,.244*view.hx)*Math.tanh(2.45*Math.cos(a));
  const side=.5+.333*Math.sin(a);
  const y=.5+[.173,-.18,-.023][slot]+.023*Math.sin(2*a+slot)+
    .014*Math.cos(time*1.16+index)+.031*Math.cos(a);
  return atDepth(view,view.width*side,view.height*y,z);
}

// Decide the framing from the same point in time throughout the close-up,
// so neither a moving ray nor a pan can suddenly switch the visitor's side.
function pose(view,start){
  const neutral={...view,px:0,py:0};
  const r=glide(neutral,start+.96);
  const span=.89*r.size;
  const head=onGlass(neutral,{
    x:r.x+span*Math.cos(r.pitch)*Math.sin(r.yaw),
    y:r.y+span*Math.sin(r.pitch),z:r.z+span*Math.cos(r.pitch)*Math.cos(r.yaw)
  });
  const size=Math.min(view.hx*.84,view.hy*.818,.657*Math.sqrt(view.hx*view.hy));
  const wide=Math.min(1,Math.max(0,view.width/view.height-.6));
  const shiftX=Math.min(.248,.458-.46*size/view.hx);
  const shiftY=Math.min(.218,.328-.205*size/view.hy);
  return {size,
    x:.5+(head.x<view.width*.5?1:-1)*shiftX*(.51+.49*wide),
    y:.464+(head.y<view.height*.48?1:-1)*shiftY*(1-.48*wide)};
}

function welcome(row,view,age,index,start){
  // Resolve the turn once against the middle of the return. Choosing the
  // shortest arc afresh each frame can flip a left-facing fish by 180°.
  const mid=start+(2.67+arrivalTime)/2;
  const a=lane(view,mid,index),b=lane(view,mid+.016,index);
  const heading=turn(1.52,Math.atan2(b.x-a.x,b.z-a.z),1);
  const destination=turn(heading,row[4],1);
  // A pause-friendly close-up before the newcomer rejoins its circuit.
  const fade=ease((age-2.67)/(arrivalTime-2.67));
  const z=3.52-.24*Math.cos(age*1.4);
  const frame=pose(view,start);
  const p=atDepth(view,view.width*(frame.x+.041+.032*Math.sin(age*.83-.7)),
    view.height*(frame.y+.012*Math.cos(age*1.54)),z);
  const size=frame.size*(1-z/view.d);
  const face=[p.x,p.y,z,size,1.52+.144*Math.sin(age*1.53),
    .024+.078*Math.sin(age*1.54),.03*Math.sin(age*3.31)];
  for(let i=0;i<face.length;i++){
    row[i]=blend(face[i],i===4?destination:row[i],fade);
  }
}

export function friends(view,time,count,wave){
  const list=[];
  for(let i=0;i<Math.min(count,capacity);i++){
    const p=lane(view,time,i),to=lane(view,time+.016,i);
    const dx=to.x-p.x,dy=to.y-p.y,dz=to.z-p.z;
    const yaw=Math.atan2(dx,dz);
    const pitch=Math.atan2(dy,Math.hypot(dx,dz));
    const size=Math.min(view.hx*.215,view.hy*.231,.674);
    const row=[p.x,p.y,p.z,size,yaw,pitch,.076*Math.sin(time*1.75+i),0,first+i,0,i+1,0];
    if(wave?.index===i&&time>=wave.start&&time-wave.start<arrivalTime){
      welcome(row,view,time-wave.start,i,wave.start);
    }
    list.push(row);
  }
  return list;
}
