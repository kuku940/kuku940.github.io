import {journey} from './journey.mjs';
import {scene,layout,type Layout} from './scene';
import {type View} from './display';
import {focus,trainView,between} from './ride.mjs';

export function buffer(w:number,h:number,ratio:number,light=false){
  const k=Math.min(ratio||1,light?1.15:2,Math.sqrt((light?9e5:22e5)/(w*h)),3840/Math.max(w,h));
  return {width:Math.max(1,Math.round(w*k)),height:Math.max(1,Math.round(h*k))};
}

export function viewport(canvas:HTMLCanvasElement,clock:ReturnType<typeof journey>,
    update:()=>void,place:(map:Layout)=>void,lose:()=>void){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});
  if(!gl)throw Error('No WebGL');
  const engine=scene(gl);
  const frame=canvas.parentElement!;
  let map:Layout,view:View,start:View|undefined;
  let af=0,last=0,elapsed=0,mode='',failed=false,covered=false;
  let light=false,slow=0,ratio=0;
  function size(){
    const b=buffer(map.view.w,map.view.h,ratio,light);
    if(canvas.width!==b.width)canvas.width=b.width;
    if(canvas.height!==b.height)canvas.height=b.height;
  }
  function draw(){
    const s=clock.position*map.track.length;
    const target=clock.mode==='stop'?focus(map,clock.selected,clock.heading)
      :clock.mode==='ride'?trainView(map,map.track,s):map.view;
    view=start?between(start,target,elapsed/.658):target;
    engine.paint(map,view,s,clock.time);
  }
  function cancel(){
    if(af)cancelAnimationFrame(af);
    af=0;last=0;
  }
  function unavailable(){
    if(failed)return;
    failed=true;cancel();
    observer.disconnect();
    try{engine.dispose()}catch{}
    lose();
  }
  function changed(animate:boolean){
    start=animate&&!clock.paused&&view?view:undefined;
    mode=clock.mode;elapsed=0;
  }
  function tick(now:number){
    af=0;
    if(failed||covered||document.hidden)return;
    const dt=now-last;
    if(!last||clock.paused||dt>=(light?32:15.6)){
      if(last&&!clock.paused){
        if(clock.advance(dt*.001,map)){
          if(mode!==clock.mode)changed(true);
          update();
        }
        if(!light){
          slow=dt>44?slow+1:Math.max(0,slow-1);
          if(slow>24){light=true;size()}
        }
        elapsed+=Math.min(dt*.001,.072);
        if(start&&elapsed>=.658)start=undefined;
      }
      last=now;
      try{draw()}catch{unavailable();return}
    }
    if(!clock.paused&&!af)af=requestAnimationFrame(tick);
  }
  function refresh(animate=false){
    cancel();changed(animate);tick(performance.now());
  }
  function resize(){
    if(failed)return;
    const w=frame.clientWidth,h=frame.clientHeight;
    if(!w||!h||map&&map.view.w===w&&map.view.h===h&&ratio===devicePixelRatio)return;
    const sizeOnly=map&&w===map.view.w&&Math.abs(h-map.view.h)<30;
    map=layout(w,h);ratio=devicePixelRatio||1;size();place(map);
    if(sizeOnly&&start){cancel();tick(performance.now())}
    else refresh();
  }
  const observer=new ResizeObserver(resize);
  canvas.addEventListener('webglcontextlost',unavailable,{once:true});
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>document.hidden?cancel():refresh());
  addEventListener('pagehide',cancel);
  addEventListener('pageshow',e=>{if(e.persisted)refresh()});
  observer.observe(frame);
  resize();
  return {get map(){return map},refresh,cover(value:boolean){
    covered=value;
    if(value)cancel();else refresh();
  }};
}
