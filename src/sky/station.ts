import {skyNames,skyIds} from '../haven/world.mjs';
import {encounters,forecast,previewTime} from './calendar.mjs';

const html=document.documentElement;
const badge=document.querySelector<HTMLElement>('.sky-badge b')!;
const banner=document.querySelector('.banner.home');
const weather=document.querySelector<HTMLButtonElement>('#weather');
const lens=document.querySelector<HTMLButtonElement>('#look-up');
const reset=document.querySelector<HTMLButtonElement>('#live-sky');
const previewKey='bubu:borrowed-sky',rainKey='bubu:shower';
const names:Record<string,string>={eclipse:'日环食',aurora:'极光',comet:'彗星',honey:'流星雨'};
let rain=false,timer=0;
let preview:{id:string,until:number}|null=null;

function update(){
  clearTimeout(timer);
  const now=new Date();
  const {light,routine,event,sky,holiday,temporary,next}=forecast(now,html.dataset.theme,preview,rain);
  if(!temporary&&preview){
    preview=null;
    try{sessionStorage.removeItem(previewKey)}catch{}
  }
  if(html.dataset.routine!==routine)html.dataset.routine=routine;
  if(html.dataset.daylight!==light)html.dataset.daylight=light;
  if(html.dataset.skyscape!==sky)html.dataset.skyscape=sky;
  if(html.dataset.phenomenon!==event)html.dataset.phenomenon=event;
  if(html.dataset.holiday!==holiday)html.dataset.holiday=holiday;
  html.toggleAttribute('data-preview',temporary);
  html.toggleAttribute('data-shower',rain);
  banner?.toggleAttribute('data-night',light==='night');
  banner?.toggleAttribute('data-rain',rain);
  badge.textContent=skyNames[skyIds.indexOf(sky)];
  if(weather&&lens&&reset){
    weather.setAttribute('aria-pressed',String(rain));
    const action=rain?'放晴':'下点雨';
    weather.querySelector('span')!.textContent=action;
    weather.setAttribute('aria-label',action);
    reset.hidden=!temporary;
    lens.querySelector('span')!.textContent=names[event]||'看天象';
    const label=event?'正在看'+badge.textContent+'，点一下换个天象':'看天象，点一下试试';
    lens.setAttribute('aria-label',label);
    lens.title=label;
  }
  if(!document.hidden)timer=window.setTimeout(update,Math.max(0,next-now.getTime())+40);
}
function change(id:string,raining=false){
  rain=raining;
  preview=id?{id,until:Date.now()+previewTime}:null;
  try{
    sessionStorage.setItem(rainKey,rain?'yes':'no');
    if(preview)sessionStorage.setItem(previewKey,JSON.stringify(preview));
    else sessionStorage.removeItem(previewKey);
  }catch{}
  update();
}
function restore(){
  try{
    rain=sessionStorage.getItem(rainKey)==='yes';
    preview=JSON.parse(sessionStorage.getItem(previewKey)||'null');
  }catch{}
  update();
}
weather?.addEventListener('click',()=>change('',!rain));
lens?.addEventListener('click',()=>{
  const current=encounters.indexOf(html.dataset.phenomenon||'');
  change(encounters[(current+1)%encounters.length]);
});
reset?.addEventListener('click',()=>{change('');lens?.focus({preventScroll:true})});
restore();
addEventListener('pageshow',e=>{if(e.persisted)restore()});
addEventListener('pagehide',()=>clearTimeout(timer));
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else restore()});
new MutationObserver(update).observe(html,{attributes:true,attributeFilter:['data-theme']});

// Leave distant illustrations still, including the campfire below long articles.
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.toggleAttribute('data-onscreen',entry.isIntersecting);
});
document.querySelectorAll('.shore,.banner.home,.margins').forEach(el=>observer.observe(el));
