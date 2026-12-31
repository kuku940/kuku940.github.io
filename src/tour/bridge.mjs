import {model,light} from './model.mjs';
import {navy,gold,bulb} from './isles.mjs';

export function bridge(track){
  const {at,length}=track;
  const m=model();
  const count=track.knots.length-1;
  const frames=track.knots.map(distance=>{
    const {pos,yaw}=at(distance);
    return {pos,c:Math.cos(yaw),s:Math.sin(yaw)};
  });
  function tube(color,side,h,width,r,n){
    m.strip(color,count,n,(t,u,v)=>{
      const {pos:[x,y,z],c,s}=frames[Math.round(t*count)];
      const offset=side+u*width;
      const k=Math.hypot(u*r,v*width);
      return [[x+c*offset,y+h-r*v,z-s*offset],[c*u*r/k,-v*width/k,-s*u*r/k]];
    });
  }
  tube(navy,0,-.091,.135,.068,8);
  tube(light(0xff9562),0,-.155,.039,.026,6);
  for(const k of [-1,1])tube(gold,k*.098,0,.029,.035,7);
  const n=Math.round(length/.284);
  for(let i=0;i<n;i++){
    const {pos:[x,y,z],yaw}=at(length*i/n);
    m.local(x,y,z,[yaw],()=>{
      m.box(0xa04341,0,-.041,0,.299,.039,.067);
      if(i%3===0)for(const sign of [-1,1]){
        m.ball(bulb,sign*.146,-.049,0,.034,.034,.034,6);
      }
    });
  }
  return m.finish();
}
