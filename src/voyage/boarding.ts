import {screenshot} from './download';
import {type Engine,type Logbook,takeoff} from './engine';
import {type Passage} from './sky';

const canvas=document.querySelector<HTMLCanvasElement>('#flight')!;
const helm=document.querySelector<HTMLElement>('#helm')!;
const still=document.querySelector<HTMLElement>('#still')!;
const shutter=document.querySelector<HTMLButtonElement>('#shutter')!;
const dialog=document.querySelector<HTMLDialogElement>('#darkroom')!;
const motion=document.querySelector<HTMLButtonElement>('#motion')!;
const send=document.querySelector<HTMLButtonElement>('#send')!;
const ports=[...document.querySelectorAll<HTMLButtonElement>('[data-port]')];
const gift=document.querySelector<HTMLAnchorElement>('#crystal-gift')!;
const story=document.querySelector<HTMLElement>('#story')!;
const preference=matchMedia('(prefers-reduced-motion: reduce)');
function quiet(){
  try{if(localStorage.getItem('bubu-motion')==='off')return true}catch{}
  return preference.matches;
}
function portFromURL(){
  const i=ports.findIndex(el=>el.dataset.port===location.hash.slice(1));
  return Math.max(0,i) as Passage;
}
const greetings=[
  '风车港在等第一缕晚风。',
  '嘘，枝叶间藏着一群萤火虫。',
  '船帆在远处，灯塔还没醒。'
];
const replies=[
  '风车转起来了，小屋也亮了灯。',
  '萤火虫飞出来，替我们照亮小路。',
  '月光找到了一艘回家的船。'
];
// Keep the reunion on browser Back from the gift, only on this history entry.
const reunion=history.state?.whales===true;
let current:Logbook={route:portFromURL(),lights:reunion?7:0,sending:false,arrived:reunion,paused:quiet()};
let engine:Engine;
function next(s:Logbook){
  for(let n=1;n<=2;n++){
    const i=(s.route+n)%3;
    if(!(s.lights&(1<<i)))return i as Passage;
  }
}
function describe(s:Logbook){
  current=s;
  const {route,lights,arrived,sending,paused}=s;
  motion.toggleAttribute('data-paused',paused);
  motion.title=(paused?'开启动效':'暂停动效')+' (P)';
  motion.setAttribute('aria-label',paused?'开启动效':'暂停动效');
  ports.forEach((btn,i)=>{
    const on=Boolean(lights&(1<<i))&&(route!==i||arrived);
    btn.toggleAttribute('data-lit',on);
    btn.setAttribute('aria-pressed',String(i===route));
    btn.setAttribute('aria-label',btn.textContent!.trim()+(on?'，已点亮':'，未点亮'));
  });
  const complete=lights===7&&arrived;
  if(complete){
    gift.toggleAttribute('data-still',paused);
    gift.hidden=false;
  }
  gift.href='/crystal/#'+ports[route].dataset.port;
  const note=complete?'三座岛都亮了，小鲸们来接你啦！':
    arrived?replies[route]:sending?'星光正飞过云海…':greetings[route];
  if(story.textContent!==note)story.textContent=note;
  send.toggleAttribute('data-next',!sending&&arrived&&!complete);
  send.setAttribute('aria-disabled',String(sending));
  send.querySelector('span')!.textContent=sending?'点灯中…':!arrived?'送出星光':complete?'再送一颗':'飞往下一站';
}
function fallback(){
  gift.hidden=shutter.hidden=motion.hidden=helm.hidden=canvas.hidden=true;
  still.hidden=false;
}
function move(route:Passage,dir=route>current.route?1:-1){
  if(route===current.route)return;
  engine.visit(route,dir);
  try{history.replaceState(history.state,'','#'+ports[route].dataset.port)}catch{}
}
let session=0,release:(()=>void)|undefined;
async function photo(){
  if(dialog.open||canvas.hidden)return;
  release?.();release=undefined;
  const turn=++session;
  const moment=engine.moment();
  const aspect=canvas.width/canvas.height;
  const now=new Date();
  const day=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('.');
  engine.cover(true);
  dialog.classList.add('loading');
  dialog.showModal();dialog.scrollTop=0;
  try{
    const {develop}=await import('./camera');
    if(turn!==session||!dialog.open)return;
    release=develop(moment,day,aspect);
    dialog.classList.remove('loading');
  }catch{
    if(turn===session&&dialog.open)release=screenshot(canvas,day);
  }
}
function bind(){
  gift.onclick=()=>{
    try{history.replaceState({...history.state,whales:true},'')}catch{}
  };
  shutter.onclick=photo;
  dialog.querySelector<HTMLButtonElement>('#leave')!.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  dialog.onclose=()=>{
    if(dialog.open)return;
    session++;
    release?.();release=undefined;
    engine.cover(false);
    shutter.focus({preventScroll:true});
  };
  ports.forEach((btn,i)=>btn.addEventListener('click',()=>move(i as Passage)));
  motion.addEventListener('click',()=>engine.pause(!current.paused));
  send.addEventListener('click',()=>{
    if(current.sending)return;
    const route=next(current);
    if(current.arrived&&route!==undefined)move(route,1);
    else engine.send();
  });
  addEventListener('hashchange',()=>engine.visit(portFromURL()));
  preference.addEventListener('change',()=>engine.pause(quiet()));
  addEventListener('storage',event=>{
    if(event.key==='bubu-motion'||event.key===null)engine.pause(quiet());
  });
  let held:{id:number,x:number,y:number,drag:boolean}|null=null;
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||held)return;
    canvas.setPointerCapture(e.pointerId);
    held={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if(held?.id!==e.pointerId)return;
    if(Math.hypot(e.clientY-held.y,e.clientX-held.x)>7)held.drag=true;
    if(held.drag)engine.steer((e.clientY-held.y)/Math.max(46,canvas.clientHeight*.18));
  });
  canvas.addEventListener('pointerup',e=>{
    if(held?.id!==e.pointerId)return;
    if(!held.drag&&Math.hypot(e.clientX-held.x,e.clientY-held.y)<=7)engine.send();
    held=null;
  });
  canvas.addEventListener('lostpointercapture',()=>{held=null});
  canvas.addEventListener('click',e=>{if(e.detail===0)engine.send()});
  addEventListener('keydown',e=>{
    if(dialog.open||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.isComposing||e.defaultPrevented)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      if(e.repeat)return;
      const dir=e.key==='ArrowRight'?1:-1;
      move(((current.route+3+dir)%3) as Passage,dir);
      if(ports.includes(document.activeElement as HTMLButtonElement))ports[current.route].focus();
    }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault();engine.steer(e.key==='ArrowUp'?-1:1);
    }else if(e.key==='s'||e.key==='S'){
      if(!e.repeat)photo();
    }else if(e.key==='p'||e.key==='P'){
      if(!e.repeat)engine.pause(!current.paused);
    }else if(e.key===' '||e.key==='Enter'){
      if(e.target instanceof Element&&e.target.closest('a,button'))return;
      e.preventDefault();if(!e.repeat)engine.send();
    }
  });
  addEventListener('keyup',e=>{
    if(!dialog.open&&(e.key==='ArrowUp'||e.key==='ArrowDown'))engine.steer(0);
  });
}
try{
  shutter.hidden=motion.hidden=helm.hidden=canvas.hidden=false;
  engine=takeoff(canvas,current,describe,fallback);
  if(still.hidden)bind();
}catch{fallback()}
