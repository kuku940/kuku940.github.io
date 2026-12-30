import {dial} from './dial.mjs';
import {snow} from './snow.mjs';
import {studio} from './studio';
import {mount} from './mount';
import type {Moment} from './theatre';

const button=(id:string)=>document.getElementById(id) as HTMLButtonElement;
const canvas=document.querySelector<HTMLCanvasElement>('#bay')!;
const shelf=document.querySelector<HTMLElement>('.shelf')!;
const panel=document.getElementById('dial')!;
const glass=button('glass'),pause=button('pause');
const print=button('print');
const rest=document.getElementById('rest')!;
const status=document.getElementById('feedback')!;
const places=[...document.querySelectorAll<HTMLElement>('[data-scene]')];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function quiet(){
  try{if(localStorage.getItem('bubu-motion')==='off')return true}catch{}
  return motion.matches;
}
const fromURL=()=>Math.max(0,places.findIndex(el=>el.dataset.scene===location.hash.slice(1)));
const wheel=dial(fromURL());
let globe=snow(),shakes=0;
let paused=quiet(),covered=false,failed=false,hidden=document.hidden;
let time=1,toss=-1,request=0,last=0;
let held:number|null=null;
let stage:ReturnType<typeof mount>|undefined;
let previousBounds='';
const active=()=>!paused&&!covered&&!failed&&!hidden;
function moment():Moment{
  const lift=toss<0?0:Math.sin(toss*Math.PI)**2;
  return {time,turn:wheel.angle,lift,flakes:globe.flakes};
}
function cancel(){
  if(request)cancelAnimationFrame(request);
  request=last=0;
}
function fallback(){
  failed=true;
  cancel();
  observer.disconnect();
  stage=undefined;
  glass.hidden=pause.hidden=canvas.hidden=panel.hidden=true;
  rest.hidden=false;
}
function draw(){
  try{stage?.paint(moment())}catch{fallback()}
}
function tick(now:number){
  request=0;
  if(!active())return;
  if(!last||now-last>=1000/30-1.1){
    const delta=last?Math.min(.08,(now-last)*.001):0;
    if(delta){
      time+=delta;
      wheel.spring(delta);
      globe.advance(delta);
      if(toss>=0){toss+=delta/1.5;if(toss>=1)toss=-1}
      draw();
    }
    last=now;
  }
  schedule();
}
function schedule(){
  if(active()&&!request)request=requestAnimationFrame(tick);
}
function release(){
  held=null;
  wheel.cancel();
}
function reload(){
  if(failed||hidden)return;
  try{
    const rect=shelf.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const size=[canvas.clientWidth,canvas.clientHeight,rect.width,rect.height,rect.left,rect.top,devicePixelRatio].join('/');
    if(previousBounds===size)return;
    previousBounds=size;
    release();
    stage=mount(canvas,shelf);
    draw();
    schedule();
  }catch{fallback()}
}
function sync(){
  places.forEach((node,i)=>node.hidden=i!==wheel.stop);
  const next='#'+places[wheel.stop].dataset.scene;
  if(location.hash!==next){
    try{history.replaceState(history.state,'',next)}catch{}
  }
  if(paused){wheel.settle();draw()}
}
function move(stop:number){
  release();
  wheel.select(stop);
  sync();
}
function setMotion(off:boolean){
  release();
  paused=off;
  pause.toggleAttribute('data-off',paused);
  pause.title=(paused?'开启动效':'暂停动效')+' (P)';
  pause.setAttribute('aria-label',paused?'开启动效':'暂停动效');
  if(paused){
    cancel();
    wheel.settle();
    draw();
  }else schedule();
}
function shake(){
  shakes++;
  if(paused){
    // A new, still arrangement of flakes. No hidden playback in quiet mode.
    globe=snow(107+shakes*13);
    toss=shakes%2?.5:-1;
    draw();
  }else{
    globe.shake(Math.sin(shakes)*.48);
    toss=0;
  }
  status.textContent=paused?'雪景已换，第 '+shakes+' 次。':'雪花扬起来了，第 '+shakes+' 次。';
}
function visibility(){
  hidden=document.hidden;
  if(hidden){release();cancel()}
  else{reload();schedule()}
}
function picture(){
  if(covered||failed||!stage)return;
  release();
  wheel.settle();draw();
  if(failed)return;
  covered=true;cancel();
  const leave=()=>{
    covered=false;
    print.focus({preventScroll:true});
    schedule();
  };
  try{studio(moment(),canvas,places[wheel.stop].querySelector('strong')!.textContent!,leave)}
  catch{leave()}
}
function handleKey(e:KeyboardEvent){
  if(covered||failed||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
  const key=e.key.toLowerCase();
  if(key==='arrowleft'||key==='arrowright'){
    e.preventDefault();move(wheel.stop+(key==='arrowleft'?-1:1));
  }else if(key==='s'){
    e.preventDefault();if(!e.repeat)picture();
  }else if(key==='p'){
    e.preventDefault();if(!e.repeat)setMotion(!paused);
  }else if(e.code==='Space'&&(e.target===document.body||e.target===glass)){
    e.preventDefault();if(!e.repeat)shake();
  }
}
const observer=new ResizeObserver(reload);
function open(){
  canvas.hidden=pause.hidden=glass.hidden=panel.hidden=false;
  rest.hidden=true;
  print.hidden=false;print.onclick=picture;
  setMotion(paused);
  reload();
  if(failed)return;
  pause.onclick=()=>setMotion(!paused);
  button('next').onclick=()=>move(wheel.stop+1);
  button('previous').onclick=()=>move(wheel.stop-1);
  button('shake').onclick=shake;
  glass.addEventListener('pointerdown',e=>{
    if(held!==null||e.button!==0||!e.isPrimary||!stage)return;
    held=e.pointerId;
    glass.setPointerCapture(e.pointerId);
    wheel.begin(e.clientX,e.clientY,e.timeStamp,stage.span);
  });
  glass.addEventListener('pointermove',e=>{
    if(held===e.pointerId)wheel.track(e.clientX,e.clientY,e.timeStamp,paused);
  });
  glass.addEventListener('pointerup',e=>{
    if(held!==e.pointerId)return;
    held=null;
    const action=wheel.end(e.clientX,e.clientY,e.timeStamp,paused);
    if(action==='shake')shake();
    else sync();
  });
  for(const name of ['lostpointercapture','pointercancel']){
    glass.addEventListener(name,e=>{if(held===(e as PointerEvent).pointerId)release()});
  }
  glass.onclick=e=>{if(e.detail===0)shake()};
  document.addEventListener('keydown',handleKey);
  addEventListener('hashchange',()=>move(fromURL()));
  motion.addEventListener('change',()=>setMotion(quiet()));
  addEventListener('storage',e=>{if(e.key==='bubu-motion'||!e.key)setMotion(quiet())});
  document.addEventListener('visibilitychange',visibility);
  addEventListener('pagehide',()=>{hidden=true;release();cancel()});
  addEventListener('pageshow',visibility);
  addEventListener('resize',reload);
  observer.observe(shelf);
  observer.observe(canvas);
  places.forEach((node,i)=>node.hidden=i!==wheel.stop);
}
try{open()}catch{fallback()}
