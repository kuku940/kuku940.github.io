import {stops,address,neighbor} from './stops.mjs';
import {journey} from './journey.mjs';
import {project} from './lens.mjs';
import {viewport} from './window';
import type {Layout} from './scene';

const el=(id:string)=>document.getElementById(id)!;
const root=el('tour'),canvas=el('night') as HTMLCanvasElement;
const directory=el('directory') as HTMLDialogElement;
const home=el('home'),back=el('back'),orbit=el('orbit'),pause=el('pause');
const footer=root.querySelector('footer')!,world=el('world');
const islands=el('islands'),links=Array.from(islands.querySelectorAll('a'));
const enter=el('enter') as HTMLAnchorElement;
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
function preference(){
  try{if(localStorage.getItem('bubu-motion')==='off')return true}catch{}
  return quiet.matches;
}
const clock=journey(preference(),address(location.hash),history.state?.stargazer);
let alive=true,stage:ReturnType<typeof viewport>;
function remember(){
  if(!alive)return;
  try{
    const url=location.pathname+location.search+clock.fragment;
    history.replaceState({...history.state,stargazer:clock.snapshot()},'',url);
  }catch{}
}
function angle(){
  const degrees=Math.round(clock.heading*180/Math.PI);
  orbit.setAttribute('aria-valuenow',String(degrees));
  orbit.setAttribute('aria-valuetext',degrees+' 度');
}
function update(){
  const map=clock.mode==='map',ride=clock.mode==='ride',i=clock.selected;
  root.dataset.screen=clock.mode;
  islands.hidden=!map;
  orbit.hidden=clock.mode!=='stop';
  back.hidden=map;home.hidden=!map;
  el('start').hidden=!map;el('ticket').hidden=map;
  pause.toggleAttribute('data-off',clock.paused);
  pause.title=clock.paused?'开启动效':'暂停动效';
  pause.setAttribute('aria-label',pause.title);
  el('board').title=clock.paused?'开启动效，乘完一圈后恢复静止':'坐上小猫列车';
  if(!map){
    const s=stops[i];
    el('sequence').textContent=(ride?'途经 ':'')+String(i+1).padStart(2,'0');
    el('title').textContent=s.name;
    el('tip').textContent=s.hint;
    enter.href=s.path;
    enter.querySelector('span')!.textContent=ride?'下车':'去玩';
    enter.setAttribute('aria-label',ride?'在'+s.name+'下车':'前往'+s.name);
    angle();
  }
  remember();
}
function set(animate=true){
  update();stage.refresh(animate);
}
function choose(i:number){
  clock.choose(i);set();orbit.focus({preventScroll:true});
  el('note').textContent=stops[i].name+'。'+stops[i].hint;
}
function overview(){
  const i=clock.selected;
  clock.home();set();links[Math.max(0,i)].focus({preventScroll:true});
}
function step(n:number){
  clock.step(n);set();
  el('note').textContent=stops[clock.selected].name;
}
function toggle(){
  clock.pause(!clock.paused);set(false);
}
function position(map:Layout){
  const {view,sites}=map;
  clock.arrange(map.track);
  const short=matchMedia('(max-height:540px) and (orientation:landscape)').matches;
  for(const [i,a] of links.entries()){
    const p=project(view,sites[i])!;
    a.style.left=p.x+'px';
    const tall=view.h*.304>3.98*p.scale+26;
    const margin=i<3||tall?1.356*p.scale+(short?9:14):.857*p.scale;
    const y=Math.min(view.h-(short?14:20),p.y+margin);
    a.style.top=y+'px';
    a.style.width=Math.min(view.w*.308,Math.max(87,p.scale*2.98))+'px';
    a.style.height=Math.max(44,Math.min(.294*view.h,2.056*p.scale+y-p.y+12))+'px';
  }
}
function fallback(){
  alive=false;
  delete root.dataset.screen;
  footer.hidden=world.hidden=el('tools').hidden=el('close').hidden=back.hidden=true;
  home.hidden=false;
  if(directory.open)directory.close();
  directory.setAttribute('open','');
  document.documentElement.classList.remove('starting');
}
function mount(){
  directory.removeAttribute('open');
  footer.hidden=world.hidden=el('tools').hidden=el('close').hidden=false;
  update();
  stage=viewport(canvas,clock,update,position,fallback);
  document.documentElement.classList.remove('starting');
  if(!alive)return;
  links.forEach((a,i)=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.button!==0)return;
    e.preventDefault();choose(i);
  }));
  back.onclick=overview;
  el('board').onclick=()=>{
    clock.board(stage.map);set();
    back.focus({preventScroll:true});
  };
  el('prev').onclick=()=>step(-1);
  el('next').onclick=()=>step(1);
  enter.addEventListener('click',e=>{
    if(clock.mode==='ride'&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
      e.preventDefault();choose(clock.selected);
    }else remember();
  });
  pause.onclick=toggle;
  el('index').onclick=()=>{directory.showModal();stage.cover(true)};
  el('close').onclick=()=>directory.close();
  directory.addEventListener('close',()=>{if(alive)stage.cover(false)});
  orbit.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();e.stopPropagation();
      root.setAttribute('data-turned','');
      clock.turn(clock.heading+(e.key==='ArrowRight'?.21:-.21));angle();stage.refresh();
    }
  });
  document.addEventListener('keydown',e=>{
    if(!alive||e.metaKey||e.altKey||e.ctrlKey||directory.open||e.defaultPrevented)return;
    if(e.key.toLowerCase()==='p'){e.preventDefault();toggle();return}
    if(e.key==='Escape'&&clock.mode!=='map'){overview();return}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    if(clock.mode==='map'){
      const i=links.findIndex(a=>a===document.activeElement);
      const target=i<0?8:neighbor(i,e.key);
      links[target].focus({preventScroll:true});
    }else step(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1);
  });
  let grip:{id:number;x:number;angle:number}|undefined;
  orbit.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||grip)return;
    grip={id:e.pointerId,x:e.clientX,angle:clock.heading};orbit.setPointerCapture(e.pointerId);
  };
  orbit.onpointermove=e=>{
    if(grip?.id!==e.pointerId)return;
    if(Math.abs(e.clientX-grip.x)>5)root.setAttribute('data-turned','');
    clock.turn(grip.angle-(e.clientX-grip.x)*5/Math.min(860,orbit.clientWidth));
    angle();stage.refresh();
  };
  orbit.onlostpointercapture=()=>{grip=undefined;remember()};
  addEventListener('pagehide',remember);
  addEventListener('hashchange',()=>{
    if(!alive)return;
    const i=address(location.hash);
    if(i>=0)choose(i);else overview();
  });
  quiet.addEventListener('change',()=>{
    if(alive&&quiet.matches){clock.pause(true);set(false)}
  });
}
try{mount()}catch{fallback()}
