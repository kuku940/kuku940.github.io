import {lagoon} from './lagoon.mjs';
import {surface,exposure} from './view.mjs';
import {tank} from './tank';
import {paper} from './paper';
import type {Layer,Scene,View} from './gl';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function preference(){
  try{if(localStorage.getItem('bubu-motion')==='off')return true}catch{}
  return reduced.matches;
}

export function stage(root:HTMLElement,holder:HTMLElement,notify:()=>void){
  const clock=lagoon(preference(),location.hash==='#deep');
  let canvas=document.createElement('canvas'),renderer:Layer|undefined;
  let flat=false,failed=false,covered=false,af=0,last=0,slow=0;
  let width=0,height=0,ratio=1,clearHint=Infinity;
  function frame():Scene{
    const scene=clock.frame();
    return {...scene,view:scene.view as View};
  }
  function cancel(){
    if(af)cancelAnimationFrame(af);
    af=last=0;
  }
  function allocate(){
    const buf=surface(width,height,ratio,clock.light);
    if(canvas.width!==buf.width)canvas.width=buf.width;
    if(canvas.height!==buf.height)canvas.height=buf.height;
  }
  function unavailable(){
    cancel();failed=true;
    root.dataset.mode='still';
    holder.replaceChildren();
    notify();
  }
  function fallback(){
    if(failed)return;
    if(flat){unavailable();return}
    flat=true;
    cancel();
    renderer?.dispose();
    canvas=document.createElement('canvas');
    try{
      renderer=paper(canvas,refresh);
      root.dataset.mode='paper';
      clock.simplify();
      allocate();
      holder.replaceChildren(canvas);
      notify();
      refresh();
    }catch{unavailable()}
  }
  function mount(){
    try{
      renderer=tank(canvas,ratio<1.6&&!clock.light);
      canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault();
        fallback();
      },{once:true});
      root.dataset.mode='tank';
      holder.replaceChildren(canvas);
      notify();
    }catch{fallback()}
  }
  function draw(){
    const scene=frame();
    if(scene.time>=clearHint){
      clearHint=Infinity;
      notify();
    }
    try{renderer!.draw(scene)}catch{fallback()}
  }
  function loop(now:number){
    af=0;
    if(failed||covered||document.hidden||!renderer)return;
    const dt=last?now-last:0;
    if(!last||clock.quiet||dt>=(flat||clock.light?32:15.8)){
      if(last&&!clock.quiet){
        clock.advance(dt);
        if(!clock.light){
          slow=dt>45?slow+1:Math.max(0,slow-2);
          if(slow>=26){
            clock.simplify();
            if(clock.light)allocate();
          }
        }
      }
      last=now;
      draw();
    }
    if(!clock.quiet&&!af&&!failed)af=requestAnimationFrame(loop);
  }
  function refresh(){
    cancel();
    loop(performance.now());
  }
  function action(){
    if(failed||covered||document.hidden||!renderer)return;
    draw();
  }
  function resize(){
    if(failed||covered||document.hidden)return;
    const w=root.clientWidth,h=root.clientHeight;
    if(!w||!h||last&&w===width&&h===height&&ratio===(devicePixelRatio||1))return;
    width=w;height=h;ratio=devicePixelRatio||1;
    clock.size(w,h);
    if(!renderer){
      if((navigator.hardwareConcurrency||8)<4)clock.simplify();
      mount();
    }
    if(failed)return;
    allocate();refresh();
  }
  function pause(value:boolean){
    clock.motion(value);
    notify();refresh();
  }
  function cover(value:boolean){
    if(value)resize();
    covered=value;
    if(value)cancel();
    else resize();
  }
  // drawImage must run in the same task as the WebGL draw. Never rely
  // on the default framebuffer surviving a pause or a native dialog.
  function capture(scene=frame()){
    if(!renderer||failed)throw Error('No aquarium');
    const target=exposure(scene.view);
    const photo=document.createElement('canvas');
    const c=photo.getContext('2d',{alpha:false});
    if(!c)throw Error('No camera');
    try{
      canvas.width=photo.width=target.width;
      canvas.height=photo.height=target.height;
      renderer.draw(scene);
      c.drawImage(canvas,0,0);
      if(!flat&&canvas.getContext('webgl2')!.isContextLost())throw Error('Lost aquarium');
      return {photo,deep:scene.deep>=.5,scene};
    }finally{
      allocate();
      draw();
    }
  }
  const observer=new ResizeObserver(resize);
  reduced.addEventListener('change',()=>pause(preference()));
  addEventListener('storage',e=>{if(e.key==='bubu-motion'||e.key===null)pause(preference())});
  document.addEventListener('visibilitychange',()=>document.hidden?cancel():resize());
  addEventListener('pagehide',cancel);
  addEventListener('pageshow',resize);
  addEventListener('resize',resize);
  function start(){
    observer.observe(root);resize();
  }
  return {clock,start,action,cover,pause,capture,
    expire(){clearHint=clock.quiet?Infinity:frame().time+3.7},
    get failed(){return failed},get covered(){return covered}};
}
