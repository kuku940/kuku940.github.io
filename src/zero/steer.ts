import {transport} from './time.mjs';
import {sample,isMark} from './gesture.mjs';
import {format,pen,whaleAt} from './frame.mjs';

export type Sky=ReturnType<typeof format>;
export type Timeline=ReturnType<typeof transport>;
type Callbacks={
  sky:()=>Sky;
  clock:Timeline;
  update:()=>void;
  ink:(points:number[][])=>void;
  finish:(mark:number[][])=>void;
  small:()=>void;
  visit:(id:number)=>void;
  pick?:(box:Sky,u:number,x:number,y:number)=>number;
  enabled:()=>boolean;
};
interface Grip{
  id:number;
  start:number;
  sky:Sky;
  x:number;
  y:number;
  points?:number[][];
}

export function steer(surface:HTMLElement,events:Callbacks){
  const {clock}=events;
  let grip:Grip|undefined;
  function position(e:PointerEvent){
    const r=surface.getBoundingClientRect();
    return [e.clientX-r.left,e.clientY-r.top];
  }
  function cancel(){
    if(!grip)return;
    const id=grip.id;
    if(grip.points)events.ink([]);
    clock.release(id);
    grip=undefined;
    if(surface.hasPointerCapture(id))surface.releasePointerCapture(id);
    events.update();
  }
  function down(e:PointerEvent){
    if(grip||e.button!==0||!e.isPrimary||!events.enabled())return;
    const [x,y]=position(e),sky=events.sky();
    const near=Math.hypot(x-sky.seed[0],y-sky.seed[1])<Math.max(44,.147*sky.unit);
    const writing=clock.u===1&&near;
    if(!writing&&!clock.take(e.pointerId,Math.atan2(y-sky.y,x-sky.x)))return;
    grip={id:e.pointerId,sky,x,y,start:e.timeStamp};
    surface.setPointerCapture(e.pointerId);
    if(writing){grip.points=[[0,0]];events.ink(grip.points)}
    events.update();
  }
  function move(e:PointerEvent){
    if(grip?.id!==e.pointerId)return;
    if(!events.enabled())return cancel();
    const [x,y]=position(e),{sky,points}=grip;
    if(points){
      const samples=e.getCoalescedEvents?.()||[];
      for(const sample of samples.length?samples:[e]){
        const [x,y]=position(sample);
        const p=pen(sky,x,y),q=points[points.length-1];
        if(Math.hypot(p[0]-q[0],p[1]-q[1])<.006)continue;
        if(points.length===4096)points.splice(0,points.length,...points.filter((_,i)=>i%2===0));
        points.push(p);
      }
      events.ink(points);
    }else{
      if(!clock.dragged&&Math.hypot(x-grip.x,y-grip.y)<4)return;
      if(Math.hypot(x-sky.x,y-sky.y)<.067*sky.unit)return;
      clock.pull(e.pointerId,Math.atan2(y-sky.y,x-sky.x));
    }
    events.update();
  }
  function up(e:PointerEvent){
    if(grip?.id!==e.pointerId)return;
    move(e);
    if(!grip)return;
    const {id,sky,points,x,y,start}=grip;
    const [a,b]=position(e);
    grip=undefined;
    if(points){
      const mark=sample(points);events.ink([]);
      if(mark&&isMark(mark))events.finish(mark);
      else events.small();
    }else{
      const dragged=clock.release(id);
      if(!dragged&&clock.chapter==='river'&&e.timeStamp-start<600&&Math.hypot(x-a,y-b)<11){
        const whale=(events.pick||whaleAt)(sky,clock.u,x,y);
        if(whale>=0)events.visit(whale);
      }
    }
    events.update();
  }
  surface.addEventListener('pointerdown',down);
  surface.addEventListener('pointermove',move);
  surface.addEventListener('pointerup',up);
  surface.addEventListener('lostpointercapture',e=>{if(grip?.id===e.pointerId)cancel()});
  surface.addEventListener('pointercancel',e=>{if(grip?.id===e.pointerId)cancel()});
  addEventListener('blur',cancel);
  return {cancel,get active(){return !!grip}};
}
