export const acts=['云鲸喷水','环星之舞','太空猫招手','心形航线'];
export const duration=10,cycle=duration*acts.length;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
// Browsers can round a nominal 33.33 ms pair of frames to 33.3 ms.
// Borrow up to a quarter millisecond and keep the remainder on the next tick.
const frame=1000/30,tolerance=.25;

// Wall time drives the show. Skip late frames rather than slowing the
// choreography on a 90, 120 or 144 Hz screen. The UI controls visibility.
export function reel(quiet=false){
  let position=0,paused=quiet,last,carry=0;
  let yaw=0,pitch=0,anchor;
  function reset(){
    last=undefined;carry=0;
  }
  return {
    get position(){return position},
    get index(){return Math.floor(position/duration)%acts.length},
    get paused(){return paused},
    get angle(){return {yaw,pitch}},
    pause(next){paused=next;reset()},
    select(index){
      if(!Number.isInteger(index)||index<0||index>=acts.length)return;
      position=index*duration;
      reset();
    },
    seek(value){
      if(!Number.isFinite(value))return;
      position=clamp(value,0,cycle);
      reset();
    },
    tick(now){
      if(paused||!Number.isFinite(now))return false;
      if(last===undefined||now<last||now-last>250){last=now;carry=0;return false}
      const dt=now-last;
      last=now;carry+=dt;
      if(carry<frame-tolerance)return false;
      const advance=Math.floor((carry+tolerance)/frame)*frame;
      position=(position+advance*.001)%cycle;
      if(Math.abs(position-Math.round(position))<1e-8)position=Math.round(position)%cycle;
      carry-=advance;
      return true;
    },
    hold(x,y){anchor={x,y,yaw,pitch}},
    turn(x,y,size){
      if(!anchor||size<=0)return;
      yaw=clamp(anchor.yaw+(x-anchor.x)*1.2/size,-.46,.46);
      pitch=clamp(anchor.pitch+(anchor.y-y)*.38/size,-.09,.09);
    },
    release(){anchor=undefined},
    front(){anchor=undefined;yaw=pitch=0},
    reset
  };
}
