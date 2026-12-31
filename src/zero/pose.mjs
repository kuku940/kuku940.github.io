import {add,scale,lerp} from '../tour/lens.mjs';
import {rotation} from '../tour/model.mjs';
import {fade,mix} from './time.mjs';

function apply(axes,p){
  return add(add(scale(axes[0],p[0]),scale(axes[1],p[1])),scale(axes[2],p[2]));
}
const part=(axes,pivot=[0,0,0])=>({axes,pivot});
function joint(base,offset,yaw,pitch,roll){
  const axes=rotation(yaw,pitch,roll).map(axis=>apply(base.axes,axis));
  return part(axes,place(base,offset));
}
export function place({pivot,axes},p){return add(pivot,apply(axes,p))}
export const fingertip=[38.2,0,0];
export function pose(box,f){
  const {u}=f;
  const rise=fade(.213,.461,u),fall=fade(.682,.926,u);
  const swap=rise*(1-fall)*(1-box.blend);
  const lean=1-2*swap;
  const spin=1.53*u+Math.sin(u*9);
  const torso=part(rotation(-.221*lean+.128*Math.sin(u*13),-.278+.14*Math.sin(u*9),
    -.247*lean+.087*Math.sin(u*19)));
  const head=joint(torso,[0,13.3,-1.61],-.219*lean+.16*Math.sin(spin),-.128,.219*lean);
  function arm(sign,extension){
    const lift=mix(-1.128,.745,extension)+.084*Math.sin(17*u+sign);
    return joint(torso,[sign*11.42,-6.35,0],sign*(.23+.21*(1-extension)),0,
      sign>0?lift:Math.PI-lift);
  }
  const right=arm(1,1-swap),left=arm(-1,swap);
  const legs=[-1,1].map(sign=>joint(torso,[sign*7.13,-25,.18],
    sign*.09,-.356+sign*.219*Math.sin(20*u+.97),.121*sign));
  const a=place(right,fingertip),b=place(left,fingertip);
  const hand=lerp(a,b,swap);
  const size=f.scale/100;
  const x=f.hand[0]-size*hand[0],y=f.hand[1]+size*hand[1];
  const project=p=>[x+size*p[0],y-size*p[1]];
  return {x,y,size,torso,head,right,left,legs,project,swap,lean,
    paws:[project(a),project(b)],knot:project(place(torso,[-8,-1,9.2]))};
}
