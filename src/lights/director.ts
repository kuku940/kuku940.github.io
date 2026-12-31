import {keeper} from '../album/keeper';
import {view,belfry} from './view';
import {lineup} from './lineup';
import {theatre} from './stage';
import {reel,acts,cycle} from './reel.mjs';
import {layer} from '../voyage/art';

const main=document.querySelector('main')!;
const stage=document.querySelector<HTMLCanvasElement>('#stage')!;
const door=document.querySelector<HTMLAnchorElement>('#bell-door')!;
const desk=document.getElementById('desk')!;
const message=document.getElementById('notice')!;
const fallback=document.getElementById('fallback')!;
const link=document.querySelector('header a')!;
const clock=document.querySelector('output')!;
const seek=document.querySelector('input')!;
const extras=document.querySelector<HTMLElement>('.extras')!;
const camera=document.querySelector<HTMLButtonElement>('#camera')!;
const print=document.getElementById('last-print')!;
const proof=print.querySelector('img')!;
const status=document.getElementById('print-status')!;
const keep=keeper('lights',print,status);
print.addEventListener('click',()=>delete status.dataset.initial);
function dismissPrint(){
  keep();
  print.hidden=true;
  if(proof.hasAttribute('src'))URL.revokeObjectURL(proof.src);
  proof.removeAttribute('src');
}
document.getElementById('put-away')!.onclick=()=>{
  dismissPrint();camera.focus();
};
const front=document.querySelector<HTMLButtonElement>('#front')!;
const toggle=document.querySelector<HTMLButtonElement>('#toggle')!;
const cues=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-cue]'));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function quiet(){
  try{return motion.matches||localStorage.getItem('bubu-motion')==='off'}catch{return motion.matches}
}
const film=reel(quiet());
const titles=acts.slice();
const {dialog:casting,arrive}=lineup(stop,run,(work,focus)=>{
  const title=work?'星座加演':acts[3];
  titles[3]=title;
  cues[3].setAttribute('aria-label',title);
  cues[3].title=title;
  cues[3].querySelector('span')!.textContent=work?'星座':'纸飞机';
  if(focus){
    film.front();film.select(3);
    if(quiet())pause(true);
  }
  make=theatre(work);width=0;
  resize();
  if(!focus)announce('星图已移除，恢复心形航线');
});
let make:ReturnType<typeof theatre>,paint:ReturnType<ReturnType<typeof theatre>>|undefined;
let width=0,height=0,ratio=0,request=0,failed=false,stamp=0;
let dragging:{id:number;x:number;y:number;moved:boolean}|undefined;

if(document.referrer){
  try{
    const source=new URL(document.referrer);
    if(source.origin===location.origin&&source.pathname==='/map/')link.setAttribute('href','/map/#wheel');
  }catch{}
}
function stop(){
  cancelAnimationFrame(request);request=0;
  film.reset();
}
function poster(){
  dismissPrint();
  stop();failed=true;paint=undefined;
  main.classList.remove('clean');
  document.body.classList.add('poster');
  fallback.hidden=false;
  door.hidden=stage.hidden=extras.hidden=desk.hidden=true;
}
const seconds=(value:number)=>'0:'+String(Math.floor(value)).padStart(2,'0');
function render(){
  if(!paint||document.hidden)return;
  const t=film.position;
  try{paint(t,film.angle)}catch{poster();return}
  if(main.classList.contains('clean'))return;
  const text=seconds(t);
  if(clock.textContent!==text)clock.textContent=text;
  if(Math.abs(seek.valueAsNumber-t)>=.05)seek.value=String(t);
  seek.style.setProperty('--head',(t/cycle*100).toFixed(2)+'%');
  const label=titles[film.index]+'，'+Math.floor(t)+' 秒';
  if(seek.getAttribute('aria-valuetext')!==label)seek.setAttribute('aria-valuetext',label);
  cues.forEach((cue,i)=>{
    const selected=String(i===film.index);
    if(cue.getAttribute('aria-pressed')!==selected)cue.setAttribute('aria-pressed',selected);
  });
}
function run(){
  if(!casting.open&&!request&&!film.paused&&!document.hidden&&paint)request=requestAnimationFrame(tick);
}
function tick(now:number){
  request=0;
  if(!document.hidden&&film.tick(now))render();
  run();
}
function pause(value:boolean){
  stop();
  film.pause(value);
  toggle.toggleAttribute('data-paused',value);
  toggle.setAttribute('aria-label',value?'播放灯光秀':'暂停灯光秀');
  run();
}
function release(){
  film.release();dragging=undefined;
}
function resize(){
  if(document.hidden||failed)return;
  const w=main.clientWidth,h=main.clientHeight;
  if(!(w&&h))return;
  const d=Math.min(2.5,devicePixelRatio,Math.sqrt(2390000/(w*h)),4096/Math.max(w,h));
  if(w===width&&h===height&&d===ratio)return;
  release();
  try{
    const c=stage.getContext('2d',{alpha:false});
    if(!c)throw Error('No canvas');
    width=w;height=h;ratio=d;
    stage.width=Math.round(w*d);stage.height=Math.round(h*d);
    make??=theatre();
    paint=make(c,w,h);
    const {city,bank}=view(w,h);
    const dial=belfry.dial*belfry.scale*city;
    // Scale with the old canvas until the newly sized skyline is painted.
    door.style.left='max(29px,'+100*city*belfry.offset/w+'%)';
    door.style.top=100*(bank-dial)/h+'%';
    door.style.setProperty('--dial',100*dial/h+'dvh');
    document.body.classList.remove('poster');
    fallback.hidden=true;
    door.hidden=stage.hidden=extras.hidden=desk.hidden=false;
    render();run();
  }catch{poster()}
}
function visibility(){
  stop();release();
  if(!document.hidden){
    if(quiet())pause(true);
    resize();run();
  }
}
function clean(hide:boolean){
  main.classList.toggle('clean',hide);
  if(!hide)render();
}
function select(index:number){
  film.select(index);
  render();
}
function announce(text:string){
  const version=++stamp;
  message.hidden=false;message.textContent=text;
  setTimeout(()=>{if(version===stamp)message.hidden=true},2600);
}
function picture(){
  if(!paint||camera.disabled)return;
  const factor=Math.min(1920/Math.max(width,height),Math.sqrt(2400000/(width*height)));
  const title=titles[film.index];
  camera.disabled=true;
  const fail=()=>{camera.disabled=false;announce('未能生成照片，请重试')};
  try{
    const photo=layer(Math.round(width*factor),Math.round(height*factor));
    make(photo,width,height,true)(film.position,film.angle);
    photo.canvas.toBlob(blob=>{
      if(!blob){fail();return}
      try{
        const url=URL.createObjectURL(blob);
        const save=document.createElement('a');
        save.href=url;save.download='云鲸灯光秀-'+title+'.png';save.click();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
        camera.disabled=false;
        dismissPrint();
        proof.src=URL.createObjectURL(blob);
        proof.alt=title;
        keep(blob);
        status.textContent='照片已生成';
        status.dataset.initial='';
        print.hidden=false;
      }catch{fail()}
    });
  }catch{fail()}
}
camera.onclick=picture;
toggle.onclick=()=>pause(!film.paused);
front.onclick=()=>{film.front();render()};
seek.oninput=()=>{
  pause(true);
  film.seek(seek.valueAsNumber);render();
};
cues.forEach((cue,i)=>cue.onclick=()=>select(i));
let turned=false;
door.onclick=e=>{if(turned&&e.detail)e.preventDefault()};
stage.onpointerdown=door.onpointerdown=e=>{
  if(dragging||e.button!==0||!e.isPrimary)return;
  turned=false;
  (e.currentTarget as Element).setPointerCapture(e.pointerId);
  dragging={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  film.hold(e.clientX,e.clientY);
};
stage.onpointermove=door.onpointermove=e=>{
  if(!dragging||dragging.id!==e.pointerId)return;
  if(!dragging.moved&&Math.hypot(e.clientX-dragging.x,e.clientY-dragging.y)<5)return;
  turned=dragging.moved=true;
  film.turn(e.clientX,e.clientY,Math.min(width,height));render();
};
stage.onpointerup=door.onpointerup=e=>{
  if(dragging?.id!==e.pointerId)return;
  if(!dragging.moved&&e.currentTarget===stage)clean(!main.classList.contains('clean'));
  release();
};
stage.onlostpointercapture=stage.onpointercancel=door.onlostpointercapture=door.onpointercancel=e=>{if(dragging?.id===e.pointerId)release()};
stage.addEventListener('contextlost',poster);
window.addEventListener('keydown',e=>{
  if(!paint||casting.open||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
  if(e.key==='Escape'){clean(false);return}
  if(e.target===seek&&e.key!==' ')return;
  if(e.key===' '||e.code==='KeyP'){
    if(e.key===' '&&(e.target as Element)?.closest('button,a'))return;
    if(!e.repeat)pause(!film.paused);
  }else if(e.code==='KeyS'){if(!e.repeat)picture()}
  else if(e.code==='KeyR'){film.front();render()}
  else if(e.code==='KeyH'){if(!e.repeat)clean(!main.classList.contains('clean'))}
  else if(/^[1-4]$/.test(e.key))select(Number(e.key)-1);
  else if(e.key.startsWith('Arrow')){
    film.hold(0,0);
    film.turn(e.key==='ArrowLeft'?-5:e.key==='ArrowRight'?5:0,e.key==='ArrowUp'?-4:e.key==='ArrowDown'?4:0,100);
    film.release();render();
  }else return;
  e.preventDefault();
});
document.addEventListener('visibilitychange',visibility);
window.addEventListener('pagehide',stop);
window.addEventListener('pageshow',e=>{if(e.persisted)visibility()});
window.addEventListener('resize',resize);
window.addEventListener('storage',e=>{if(e.key==='bubu-motion'&&quiet())pause(true)});
motion.addEventListener('change',()=>{if(quiet())pause(true)});
new ResizeObserver(resize).observe(main);
pause(film.paused);resize();
if(paint)arrive();
