import {arrivalTime,capacity} from './friends.mjs';
import {windowAt} from './view.mjs';
import {drop,supper,visitLength} from './supper.mjs';

// One simulation clock for the entire tank. Still mode honours an
// explicit action by jumping to its composed frame, without a RAF loop.
export function lagoon(paused=false,deep=false){
  let time=0,level=deep?1:0,dive=deep;
  const portions=[];
  let pan=0,lift=0,targetX=0,targetY=0,width=1,height=1;
  let light=false,skins,local;
  function stock(fish,index=-1){
    // A new order invalidates the visitor IDs assigned for existing treats.
    portions.length=0;
    skins=fish?.length?fish.slice(0,capacity):undefined;
    local=skins?{count:skins.length,wave:index>=0&&index<skins.length?{index,start:time}:undefined}:undefined;
  }
  const bounded=x=>Math.max(-1,Math.min(1,x));
  const eye=()=>windowAt(width,height,pan,lift);
  function size(w,h){
    if(!(w>0&&h>0))return;
    width=w;height=h;
  }
  function look(x,y){
    targetX=bounded(x);targetY=bounded(y);
    if(paused){pan=targetX;lift=targetY}
  }
  function zone(value){
    dive=value;
    if(paused)level=dive?1:0;
  }
  function motion(hold){
    paused=hold;
    if(hold){
      targetX=pan;targetY=lift;
    }
  }
  function advance(ms){
    if(paused||!Number.isFinite(ms)||ms<=0)return;
    const dt=Math.min(100,ms)/1000;
    time+=dt;
    if(local?.wave&&time-local.wave.start>=arrivalTime)local.wave=undefined;
    const k=1-Math.exp(-dt*9);
    pan+=(targetX-pan)*k;lift+=(targetY-lift)*k;
    level=Math.max(0,Math.min(1,level+(dive?1:-1)*dt/1.49));
    while(portions.length&&time-portions[0].start>=visitLength)portions.shift();
  }
  function feed(x=width*.5,y=height*.45){
    if(paused)portions.length=0;
    return drop(portions,eye(),x,y,time-(paused?2.06:0),light,local);
  }
  function frame(){
    const view=eye();
    return {view,time,deep:level*level*(3-2*level),light,skins,...supper(portions,view,time,light,local)};
  }
  function simplify(){
    if(portions.length===0)light=true;
  }
  return {advance,stock,feed,size,frame,look,zone,motion,simplify,
    get quiet(){return paused},get deep(){return dive},get light(){return light},
    get pan(){return targetX},get lift(){return targetY}};
}
