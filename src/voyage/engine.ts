import {layer,type Brush} from './art';
import {type Passage} from './sky';
import {type Scene,landscape,scenery} from './scene';
import {duration,flight,signal} from './lights';
import {company,lead,shower} from './parade';

export type Logbook={
  route:Passage;
  lights:number;
  paused:boolean;
  sending:boolean;
  arrived:boolean;
};
export type Engine=ReturnType<typeof takeoff>;
const crossing=.95;
const step=1/30;
const clamp=(x:number)=>Math.max(-1,Math.min(1,x));
function backing(canvas:HTMLCanvasElement){
  const {width:w,height:h}=canvas.getBoundingClientRect();
  if(!w||!h)return null;
  const scale=Math.min(devicePixelRatio||1,2.25,2880/w,2560/h,Math.sqrt(2_090_000/(w*h)));
  return {width:Math.max(1,Math.round(w*scale)),height:Math.max(1,Math.round(h*scale))};
}

export function takeoff(canvas:HTMLCanvasElement,initial:Logbook,update:(s:Logbook)=>void,failure:()=>void){
  const context=canvas.getContext('2d',{alpha:false});
  if(!context)throw Error('no canvas');
  const c:Brush=context;
  const log={...initial};
  let scene:Scene|null=null,previous:HTMLCanvasElement|null=null;
  let frame=0,last=0,time=1.4,age=-1,transition=0,direction=1;
  let finale=initial.lights===7?8:-1;
  let altitude=0,goal=0,velocity=0;
  let hidden=document.hidden,covered=false,repeat=false,stopped=false;
  const active=()=>!log.paused&&!hidden&&!covered&&!stopped;
  const publish=()=>update({...log});
  const burning=()=>Boolean(log.lights&(1<<log.route));
  function cancel(){
    if(frame)cancelAnimationFrame(frame);
    frame=last=0;
  }
  function close(){
    stopped=true;
    cancel();scene=previous=null;
    observer.disconnect();
    removeEventListener('resize',resize);
    removeEventListener('pagehide',leave);
    removeEventListener('pageshow',visibility);
    document.removeEventListener('visibilitychange',visibility);
  }
  function schedule(){
    if(active()&&!frame)frame=requestAnimationFrame(tick);
  }
  function finish(){
    log.sending=false;
    if(age>=0)log.arrived=true;
    previous=null;age=-1;
    altitude=goal;velocity=0;
    if(log.lights===7)finale=8;
  }
  function advance(dt:number){
    time+=dt;
    // A critically damped approach. Closed-form integration also handles
    // input that reverses direction between frames.
    const delta=altitude-goal,rate=11,decay=Math.exp(-rate*dt);
    const slope=velocity+rate*delta;
    altitude=clamp(goal+(delta+slope*dt)*decay);
    velocity=(velocity-rate*slope*dt)*decay;
    if(previous&&(transition+=dt)>=crossing)previous=null;
    if(finale>=0)finale=Math.min(8,finale+dt);
    if(age<0)return;
    age+=dt;
    if(age>=1.58&&!log.arrived){
      log.arrived=true;
      if(log.lights===7)finale=0;
      publish();
    }
    if(age>=duration){age=-1;log.sending=false;publish()}
  }
  function draw(){
    if(!scene)return;
    const state=signal(age,burning(),repeat);
    const alpha=previous?1-transition/crossing:0;
    scenery(c,scene,time,state.bright,direction*.46*alpha**3);
    if(previous){
      c.save();
      c.globalAlpha=alpha*alpha*(3-2*alpha);
      c.drawImage(previous,0,0);
      c.restore();
    }
    if(finale>=0){
      shower(c,scene,finale);
      company(c,scene,time,finale,altitude);
    }
    flight(c,scene,time,lead(altitude,finale),clamp(velocity*.19)*.084,state);
  }
  function tick(stamp:number){
    frame=0;
    if(!active())return;
    const dt=last?(stamp-last)/1000:step;
    if(dt>=step-.001){
      last=stamp;
      try{advance(Math.min(dt,.1));draw()}
      catch{close();failure();return}
    }
    schedule();
  }
  function resize(){
    if(stopped||hidden)return;
    try{
      const dims=backing(canvas);
      if(!dims)return;
      const {width:w,height:h}=dims;
      if(scene?.w===w&&scene.h===h&&scene.route===log.route)return;
      if(canvas.width!==w)canvas.width=w;
      if(canvas.height!==h)canvas.height=h;
      c.lineJoin=c.lineCap='round';
      previous=null;scene=null;
      scene=landscape(w,h,log.route);
      draw();schedule();
    }catch{close();failure()}
  }
  function leave(){hidden=true;cancel()}
  function visibility(){
    hidden=document.hidden;
    if(hidden){cancel();return}
    if(!stopped){resize();schedule()}
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  addEventListener('resize',resize);
  addEventListener('pagehide',leave);
  addEventListener('pageshow',visibility);
  document.addEventListener('visibilitychange',visibility);
  resize();
  if(!stopped)publish();
  return {
    visit(route:Passage,dir=route>log.route?1:-1){
      if(stopped||route===log.route)return;
      try{
        previous=null;
        if(scene&&active()){
          const still=layer(scene.w,scene.h);
          scenery(still,scene,time,Number(burning()));
          previous=still.canvas;
        }
        direction=dir;transition=0;age=-1;
        if(log.lights===7)finale=8;
        log.route=route;log.arrived=burning();log.sending=false;
        goal=0;
        if(!active()){altitude=0;velocity=0}
        if(scene){
          const {w,h}=scene;
          scene=null;
          scene=landscape(w,h,route);
          draw();
        }else resize();
        publish();
      }catch{close();failure()}
    },
    steer(value:number){
      if(stopped)return;
      goal=clamp(value);
      if(log.paused){altitude=goal;draw()}
    },
    send(){
      if(stopped||log.sending)return;
      previous=null;
      repeat=burning();
      log.lights|=1<<log.route;
      log.sending=active();log.arrived=!log.sending;
      age=log.sending?0:-1;
      if(log.lights===7)finale=log.sending?-1:8;
      draw();publish();
    },
    pause(value:boolean){
      if(stopped||log.paused===value)return;
      log.paused=value;
      if(value){cancel();finish();draw()}
      else schedule();
      publish();
    },
    moment(){
      const lights=log.sending&&!log.arrived&&!repeat?log.lights&~(1<<log.route):log.lights;
      return {route:log.route,lights,time,height:altitude,pitch:clamp(velocity*.19)*.084,age,finale,repeat};
    },
    cover(value:boolean){
      covered=value;
      if(value)cancel();else schedule();
    },
    close
  };
}
