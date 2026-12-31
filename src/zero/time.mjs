export const TAU=2*Math.PI;
export const clamp=t=>Math.min(1,Math.max(0,t));
export const mix=(a,b,t)=>a+(b-a)*t;
export const fade=(a,b,t)=>{
  const u=clamp((t-a)/(b-a));
  return u*u*(3-2*u);
};
export const sweep=TAU*.857;
export const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const migration=.552;
export const startAngle=2.641;
export const starAngle=u=>startAngle-u*sweep;
export const chapter=u=>u>=1?'seed':u<.332?'eclipse':'river';
const bounded=(x,max)=>Number.isFinite(x)&&x>=0&&x<=max?x:0;

// Progress goes from the dying universe (0) to its first instant (1).
// In screen coordinates a negative angular delta rewinds time.
export function transport(saved){
  let u=bounded(saved?.u,1),direction=0,grip=null,branch=-1;
  let goal=u;
  function freeze(){
    direction=0;goal=u;
  }
  function seek(x){
    if(!Number.isFinite(x)||branch!==-1)return;
    grip=null;u=clamp(x);freeze();
  }
  function travel(target){
    if(!Number.isFinite(target)||branch!==-1)return;
    grip=null;goal=clamp(target);
    direction=Math.sign(goal-u);
  }
  function step(dt){
    if(grip||branch!==-1||!direction||!(dt>0))return false;
    const next=u+direction*Math.min(dt,.092)/16;
    if(direction*(goal-next)>0)u=next;
    else{u=goal;freeze()}
    return true;
  }
  function take(id,angle){
    if(grip||branch!==-1||!Number.isFinite(angle))return false;
    grip={id,angle,dragged:false};
    return true;
  }
  function pull(id,angle){
    if(grip?.id!==id||!Number.isFinite(angle))return;
    const jump=delta(grip.angle,angle);
    if(!grip.dragged&&Math.abs(jump)<.009)return;
    grip.dragged=true;
    grip.angle=angle;
    u=clamp(u-jump/sweep);
    if(u<1e-7)u=0;
    if(u>1-1e-7)u=1;
    freeze();
  }
  function release(id){
    if(grip?.id!==id)return false;
    const active=grip.dragged;grip=null;
    return active;
  }
  function visit(id){
    if(!Number.isInteger(id)||id<0||id>=6||branch!==-1||chapter(u)!=='river')return false;
    grip=null;branch=id;freeze();return true;
  }
  function returnToRiver(){branch=-1}
  return {
    get u(){return u},get chapter(){return chapter(u)},get branch(){return branch},
    get direction(){return direction},get held(){return !!grip},get running(){return !grip&&!!direction},
    get dragged(){return !!grip?.dragged},get angle(){return starAngle(u)},
    seek,travel,freeze,step,take,pull,release,visit,returnToRiver,snapshot:()=>({u})
  };
}
