import {stage} from './stage.mjs';
import {studio} from './studio';
import {theatre,type Moment} from './theatre';
import {controller,stamp} from './control.mjs';
import {strike,silence} from './sound';
import {show} from './chimes.mjs';

const node=(id:string)=>document.getElementById(id)!;
const canvas=node('snow-town') as HTMLCanvasElement;
const root=node('tower'),face=node('clock-face'),pause=node('pause');
const camera=node('camera');
const chime=node('chime'),rehearse=node('rehearse'),now=node('now');
const labelText=node('label'),day=node('date'),digital=node('digital'),hint=node('hint'),status=node('status');
if(document.referrer){
  const from=new URL(document.referrer);
  if(from.origin===location.origin&&from.pathname==='/lights/'){
    const back=document.querySelector('header a')!;
    back.setAttribute('href','/lights/');
    back.setAttribute('aria-label','回到灯光秀');
    back.querySelector('span')!.textContent='灯光秀';
  }
}
const ctx=canvas.getContext('2d',{alpha:false});
const clock=controller();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function preference(){
  try{if(localStorage.getItem('bubu-motion')==='off')return true}catch{}
  return reduced.matches;
}
let quiet=preference(),failed=false;
let view:ReturnType<typeof theatre>|undefined,lastSize='';
let af=0,timer=0,last=0,seconds=0,lastBell=-Infinity;
let previous='',covered=false,frame:Moment|undefined;
function write(el:Element,value:string){
  if(el.textContent!==value)el.textContent=value;
}
function update(reading:ReturnType<typeof clock.read>){
  const s=stamp(reading);
  if(previous===s.time+reading.mode+s.day+reading.finished)return;
  previous=s.time+reading.mode+s.day+reading.finished;
  const live=reading.mode==='live',preview=reading.mode==='rehearsal';
  const event=show(reading);
  const label=live?'北京时间':preview?'跨年彩排':'拨针预览';
  const date=reading.month+' 月 '+reading.day+' 日';
  write(labelText,label);write(day,' · '+date);
  write(digital,s.time);
  digital.setAttribute('aria-label',label+' '+s.day+' '+s.time);
  face.setAttribute('aria-valuenow',String(s.minutes));
  face.setAttribute('aria-valuetext',label+' '+s.time.slice(0,5));
  face.toggleAttribute('data-locked',!!event);
  now.hidden=live;
  chime.hidden=!live;
  rehearse.hidden=live&&!!event;
  write(rehearse.querySelector('span')!,preview?'再来一次':'跨年彩排');
  write(hint,event?(event.digit?'和守钟猫一起，倒数 '+event.digit+' 秒':event.year+'，新年快乐！'):
    live?'拖动指针看晨昏，轻点钟心敲铃':'正在预览 · 转一圈走过十二小时');
}
function cancel(){
  if(af)cancelAnimationFrame(af);
  if(timer)clearTimeout(timer);
  af=timer=0;
}
function fallback(){
  failed=true;cancel();observer.disconnect();view?.dispose();view=undefined;
  for(const el of [canvas,face,camera,pause,node('readout'),node('actions')])el.hidden=true;
  root.setAttribute('data-rest','');
  node('rest').hidden=false;
}
function draw(tick:number){
  if(failed||covered||document.hidden||!view)return;
  const reading=clock.read(Date.now(),tick);
  if(!quiet&&last)seconds+=Math.max(0,Math.min(.1,(tick-last)*.001));
  last=tick;
  const since=(tick-lastBell)/1000;
  const age=quiet?(since<.72 ? .44 : -1):since<1.85?since:-1;
  try{
    frame={reading,t:quiet ? .42 : seconds,age,quiet};
    view.paint(frame);
    update(reading);
  }catch{fallback()}
}
function loop(tick:number){
  af=timer=0;
  if(failed||covered||document.hidden||!view)return;
  if(quiet||!last||tick-last>=32)draw(tick);
  schedule();
}
function schedule(){
  if(af||timer||failed||covered||document.hidden||!view)return;
  if(quiet){
    const wait=performance.now()-lastBell;
    const wall=Date.now(),tick=performance.now(),reading=clock.read(wall,tick);
    if(wait>=720&&(reading.finished||reading.mode==='tour'))return;
    timer=window.setTimeout(()=>loop(performance.now()),Math.max(12,Math.min(1002-reading.millis,wait<720?724-wait:1010)));
  }else af=requestAnimationFrame(loop);
}
function refresh(){
  cancel();draw(performance.now());schedule();
}
function motion(off:boolean){
  quiet=off;last=0;
  pause.toggleAttribute('data-off',quiet);
  const label=quiet?'开启动效':'暂停动效';
  pause.setAttribute('aria-label',label);pause.title=label;
  refresh();
}
function resize(){
  if(failed||covered||document.hidden)return;
  const width=root.clientWidth,height=root.clientHeight;
  const size=[width,height,devicePixelRatio].join('/');
  if(!width||!height||size===lastSize)return;
  if(!ctx){fallback();return}
  try{
    lastSize=size;clock.cancel();
    const frame=stage(width,height,devicePixelRatio);
    view?.dispose();
    view=theatre(ctx,frame);
    face.style.width=frame.diameter+'px';
    for(const el of [canvas,face,camera,pause,node('readout'),node('actions')])el.hidden=false;
    root.removeAttribute('data-rest');
    node('rest').hidden=true;
    motion(quiet);
  }catch{fallback()}
}
const observer=new ResizeObserver(resize);
observer.observe(root);
window.addEventListener('resize',resize);
reduced.addEventListener('change',()=>motion(preference()));
document.addEventListener('visibilitychange',()=>{
  clock.cancel();last=0;
  if(document.hidden){cancel();silence();lastBell=-Infinity;return}
  resize();refresh();
  if(deferredVisit)arrive();
});

function apply(action:string){
  if(action==='none')return;
  if(action==='ring'){
    const tick=performance.now();
    if(tick-lastBell<570)return;
    lastBell=tick;strike();write(status,'守钟猫敲响了两只铜铃');
  }
  if(action==='live'){
    clearVisit('#midnight');
    write(status,'回到现在');
  }
  if(action==='turn')write(status,'拨针预览');
  refresh();
}
function point(e:PointerEvent){
  const box=face.getBoundingClientRect();
  return {x:e.clientX-box.left-box.width/2,y:e.clientY-box.top-box.height/2,r:box.width/2};
}
face.addEventListener('pointerdown',e=>{
  const {x,y,r}=point(e);
  if(e.button!==0||!clock.down(e.pointerId,x,y,r,Date.now(),performance.now()))return;
  face.setPointerCapture(e.pointerId);
});
face.addEventListener('pointermove',e=>{
  const {x,y}=point(e);
  if(clock.move(e.pointerId,x,y)){
    if(quiet)refresh();
    else schedule();
  }
});
face.addEventListener('pointerup',e=>{
  const {x,y}=point(e);
  const action=clock.up(e.pointerId,x,y);
  if(action==='none')refresh();else apply(action);
});
function release(e:PointerEvent){
  if(clock.lost(e.pointerId))refresh();
}
face.addEventListener('lostpointercapture',release);
face.addEventListener('pointercancel',release);
face.addEventListener('keydown',e=>{
  const action=clock.key(e.key,Date.now(),performance.now());
  if(action!=='none'){e.preventDefault();apply(action)}
});
face.addEventListener('click',e=>{if(!e.detail)apply('ring')});
chime.addEventListener('click',()=>apply('ring'));
now.addEventListener('click',()=>{
  clock.live();apply('live');
  chime.focus({preventScroll:true});
});
function clearVisit(hash:string){
  if(location.hash===hash)try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
}
function play(){
  silence();clock.play(Date.now(),performance.now());lastBell=-Infinity;
  write(status,'彩排开始，十秒后迎接新年');refresh();
}
rehearse.addEventListener('click',play);
pause.addEventListener('click',()=>motion(!quiet));
function takePhoto(initial='now'){
  if(covered||failed||!frame)return;
  const shutter=performance.now();
  clock.cancel();cancel();silence();covered=true;
  const leave=()=>{
    clearVisit('#card');
    clock.hold(performance.now()-shutter);
    covered=false;last=0;lastBell=-Infinity;
    resize();refresh();camera.focus({preventScroll:true});
  };
  try{studio(canvas,frame,leave,initial)}
  catch{leave();write(status,'留影窗口未能打开，请截屏保存。')}
}
camera.addEventListener('click',()=>takePhoto());
document.addEventListener('keydown',e=>{
  if(covered)return;
  if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.repeat||failed)return;
  if(e.key==='Escape'&&!now.hidden){clock.live();apply('live');face.focus({preventScroll:true})}
  if(e.key.toLowerCase()==='s')takePhoto();
  if(e.key.toLowerCase()==='p')motion(!quiet);
});
resize();
let deferredVisit=false;
function arrive(){
  if(covered||failed)return;
  deferredVisit=document.hidden||!frame;
  if(deferredVisit)return;
  if(location.hash==='#midnight')play();
  if(location.hash==='#card')takePhoto('ginger');
}
window.addEventListener('hashchange',arrive);
arrive();
