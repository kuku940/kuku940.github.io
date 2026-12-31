import {backdrop} from './backdrop';
import {trace} from './draft.mjs';
import {sheet} from './scales.mjs';
import {portrait,type Design,type Mark} from './paint';

type Options={
  brush:()=>{tool:number;ink:number;size:number};
  work:()=>Design;
  commit:(mark?:Mark)=>void;
};
export function easel(canvas:HTMLCanvasElement,{brush,work,commit}:Options){
  const c=canvas.getContext('2d',{alpha:false})!;
  const {w,h}=sheet;
  canvas.width=w;canvas.height=h;
  const sea=backdrop();
  let pen:ReturnType<typeof trace>|undefined;
  let pointer:number|undefined,keys=false,x=552,y=268,request=0;
  function paint(){
    if(request)cancelAnimationFrame(request);
    request=0;
    c.drawImage(sea,0,0);
    const design=work();
    portrait(c,pen?{...design,strokes:[...design.strokes,pen.mark]}:design);
    if(keys){
      c.beginPath();c.arc(x,y,18,0,2*Math.PI);
      c.moveTo(x-26,y);c.lineTo(x+26,y);
      c.moveTo(x,y-26);c.lineTo(x,y+26);
      c.strokeStyle='#11153e';c.lineWidth=8;c.stroke();
      c.strokeStyle='#fcffef';c.lineWidth=3;c.stroke();
    }
  }
  function schedule(){
    if(!request)request=requestAnimationFrame(paint);
  }
  function start(){
    const {tool,ink,size}=brush();
    pen=trace(tool,ink,size);return pen;
  }
  function end(apply:boolean){
    const line=pen;
    pen=pointer=undefined;
    if(line&&apply)commit(line.finish());
    paint();
  }
  function reset(){
    keys=false;end(false);
  }
  function sample(e:PointerEvent,final=false){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const add=(p:PointerEvent)=>pen?.add((p.clientX-rect.left)*w/rect.width,
      (p.clientY-rect.top)*h/rect.height,final);
    if(e.type==='pointermove')for(const p of e.getCoalescedEvents?.()??[])add(p);
    add(e);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||pointer!==undefined)return;
    canvas.setPointerCapture(e.pointerId);
    keys=false;pointer=e.pointerId;
    start();sample(e);schedule();
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer)return;
    if(!canvas.hasPointerCapture(e.pointerId)){end(false);return}
    sample(e);schedule();
  });
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId!==pointer)return;
    if(!canvas.hasPointerCapture(e.pointerId)){end(false);return}
    sample(e,true);end(true);
  });
  for(const name of ['pointercancel','lostpointercapture'] as const){
    canvas.addEventListener(name,e=>{if(e.pointerId===pointer)end(false)});
  }
  canvas.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||pointer!==undefined)return;
    const step=e.shiftKey?4:22;
    if(e.key.startsWith('Arrow')){
      x=Math.min(w,Math.max(0,x+step*(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))));
      y=Math.min(h,Math.max(0,y+step*(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))));
    }else if(e.key==='Home'){x=552;y=268}
    else if(e.key==='Enter'||e.key===' '){
      e.preventDefault();
      if(e.repeat)return;
      keys=true;
      if(pen){end(true);return}
      start().add(x,y);
      if(e.key===' '){end(true);return}
    }else if(e.key==='Escape'&&pen){
      e.preventDefault();end(false);return;
    }else return;
    e.preventDefault();
    keys=true;pen?.add(x,y);schedule();
  });
  canvas.addEventListener('focus',()=>{
    if(pointer===undefined&&canvas.matches(':focus-visible')){keys=true;paint()}
  });
  canvas.addEventListener('blur',()=>{
    if(keys){keys=false;end(true)}
  });
  return {reset,paint};
}
