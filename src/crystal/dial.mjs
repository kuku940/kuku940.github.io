// One full turn of the plinth is three detents. Keep the angle continuous
// at the seam, but collapse extra whole rotations from fast key repeat.
export const atStop=n=>((n%3)+3)%3;
export function dial(initial=0){
  let target=initial,angle=initial,speed=0,hand=null;
  function settle(){
    hand=null;
    angle=target=atStop(target);
    speed=0;
  }
  function spring(dt){
    if(hand||angle===target)return;
    const rate=12,delta=angle-target,decay=Math.exp(-rate*dt);
    const slope=speed+rate*delta;
    angle=target+(delta+slope*dt)*decay;
    speed=(speed-rate*slope*dt)*decay;
    if(Math.abs(angle-target)<.0007&&Math.abs(speed)<.01)settle();
  }
  function select(stop,velocity=0){
    hand=null;
    // Take the shortest path from the current render, not the last tap.
    target=stop+3*Math.round((angle-stop)/3);
    const distance=target-angle;
    const parallel=Math.sign(distance)*velocity;
    speed=Math.sign(distance)*Math.min(Math.abs(distance)*10,Math.max(0,parallel));
    if(Math.abs(distance)<.001)settle();
  }
  function begin(x,y,time,span){
    hand={x,y,last:x,time,span,origin:angle,stop:target,v:0,moved:false};
    speed=0;
  }
  function track(x,y,time,quiet=false){
    if(!hand)return;
    const total=hand.x-x;
    hand.moved ||= Math.hypot(total,y-hand.y)>7;
    if(!hand.moved)return;
    const dt=time-hand.time;
    if(dt>0&&x!==hand.last){
      const v=1000*(hand.last-x)/hand.span/Math.max(dt,10);
      hand.v=dt>100?v:v*.7+hand.v*.3;
      hand.last=x;hand.time=time;
    }
    if(quiet)return;
    const shift=Math.max(-1.15,Math.min(1.15,total/hand.span));
    angle=hand.origin+shift;
  }
  function end(x,y,time,quiet=false){
    if(!hand)return;
    track(x,y,time,quiet);
    const {moved,v,span,origin,stop,y:startY}=hand;
    const delta=(hand.x-x)/span;
    const velocity=time-hand.time<85?v:0;
    const vertical=Math.abs(y-startY)>Math.abs(hand.x-x)*1.2;
    const flick=Math.abs(hand.x-x)>Math.max(17,span*.09)&&Math.abs(velocity)>.85;
    const deliberate=!vertical&&(Math.abs(delta)>.24||flick);
    let goal=stop;
    if(moved&&deliberate){
      // A quick change of mind should snap back, not skip to the far side.
      const dir=Math.sign(delta);
      goal=Math.round(origin)+(flick&&velocity*dir<0?0:dir);
    }
    select(goal,velocity);
    if(quiet)settle();
    return !moved||(!deliberate&&Math.abs(y-startY)>span*.19)?'shake':'turn';
  }
  function cancel(){
    if(hand)select(hand.stop);
  }
  return {begin,track,end,cancel,settle,spring,select,
    get angle(){return angle},
    get stop(){return atStop(target)},
    get moving(){return !hand&&angle!==target},
    get held(){return hand!==null}
  };
}
