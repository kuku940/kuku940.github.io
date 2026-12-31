import {painting} from './paint-fish';
import {stage} from './stage';
const el=(id:string)=>document.getElementById(id)!;
const glass=el('glass'),hint=el('hint'),pause=el('pause'),reef=el('reef');
const shoal=el('shoal'),deep=el('deep'),status=el('status');
const aquarium=stage(reef,el('water'),update),clock=aquarium.clock;
const prompt='轻点水面喂鱼 · 拖动换视角';
function say(text:string){
  status.textContent=text;
}
function update(){
  const open=!aquarium.failed;
  for(const node of [glass,pause,el('brush'),el('camera'),el('controls')])node.hidden=!open;
  el('rest').hidden=open;
  pause.toggleAttribute('data-off',clock.quiet);
  pause.title=clock.quiet?'开启动效':'暂停动效';
  pause.setAttribute('aria-label',pause.title);
  deep.setAttribute('aria-pressed',String(clock.deep));
  shoal.setAttribute('aria-pressed',String(!clock.deep));
  hint.textContent=prompt;
}
function zone(value:boolean){
  clock.zone(value);
  update();
  say(value?'潜入水母深海':'回到珊瑚浅滩');
  aquarium.action();
}
function feed(x?:number,y?:number){
  const ok=clock.feed(x,y);
  if(ok){
    hint.textContent=clock.quiet?'小鱼来啦 · 点右上角播放':'星星落水了 · 看看谁游过来';
    say('投下一颗星，四条小鱼来分享。');
  }else{
    hint.textContent='小鱼吃得正欢，稍后再喂';
    say(hint.textContent);
  }
  aquarium.expire();aquarium.action();
}
async function shoot(together=false){
  if(aquarium.covered||aquarium.failed)return;
  const when=new Date();
  aquarium.cover(true);
  try{
    const shot=aquarium.capture();
    const {review}=await import('./camera');
    review(shot,when,()=>aquarium.cover(false),s=>aquarium.capture(s).photo,together);
  }catch{
    aquarium.cover(false);
    hint.textContent='相机暂时不可用，可以截屏留念';
    say(hint.textContent);
  }
}
el('camera').addEventListener('click',()=>void shoot());
pause.addEventListener('click',()=>aquarium.pause(!clock.quiet));
deep.addEventListener('click',()=>zone(true));
shoal.addEventListener('click',()=>zone(false));
el('feed').addEventListener('click',()=>feed());
interface Grip {id:number;x:number;y:number;pan:number;lift:number;moved:boolean}
let grip:Grip|undefined;
glass.addEventListener('pointerdown',e=>{
  if(grip||e.button!==0||!e.isPrimary)return;
  grip={id:e.pointerId,x:e.clientX,y:e.clientY,pan:clock.pan,lift:clock.lift,moved:false};
  glass.setPointerCapture(e.pointerId);
});
glass.addEventListener('pointermove',e=>{
  if(grip?.id!==e.pointerId)return;
  const dx=e.clientX-grip.x,dy=e.clientY-grip.y;
  if(!grip.moved&&Math.hypot(dx,dy)<7)return;
  grip.moved=true;
  clock.look(grip.pan+3.3*dx/glass.clientWidth,grip.lift-3.3*dy/glass.clientHeight);
  if(clock.quiet)aquarium.action();
});
glass.addEventListener('pointerup',e=>{
  if(grip?.id!==e.pointerId)return;
  const tap=!grip.moved&&Math.hypot(e.clientX-grip.x,e.clientY-grip.y)<7;
  grip=undefined;
  if(!tap)return;
  const rect=glass.getBoundingClientRect();
  feed(e.clientX-rect.left,e.clientY-rect.top);
});
for(const name of ['pointercancel','lostpointercapture'] as const){
  glass.addEventListener(name,e=>{if(grip?.id===e.pointerId)grip=undefined});
}
glass.addEventListener('click',e=>{if(e.detail===0)feed()});
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||aquarium.failed||aquarium.covered||e.isComposing)return;
  const key=e.key.toLowerCase();
  if(key.startsWith('arrow')||key==='home'){
    const dx=Number(key==='arrowright')-Number(key==='arrowleft');
    const dy=Number(key==='arrowup')-Number(key==='arrowdown');
    if(key==='home')clock.look(0,0);
    else clock.look(clock.pan+.23*dx,clock.lift+.23*dy);
    if(clock.quiet)aquarium.action();
  }else if(!e.repeat&&key==='p')aquarium.pause(!clock.quiet);
  else if(!e.repeat&&key==='b')void drawFish();
  else if(!e.repeat&&key==='s')void shoot();
  else if(!e.repeat&&key==='d')zone(!clock.deep);
  else if(!e.repeat&&(key==='f'||e.target===glass&&(key==='enter'||key===' ')))feed();
  else return;
  e.preventDefault();
});
aquarium.start();
const drawFish=painting(aquarium,text=>{
  hint.textContent=text;
  say(text);
},()=>void shoot(true));
