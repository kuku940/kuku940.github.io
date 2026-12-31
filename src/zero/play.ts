import {stage} from './stage';
import {steer} from './steer';
import {arc} from './gesture.mjs';
import {journey,readBookmark,storageKey,voyageKey} from './journey.mjs';
import {position,sector,stations,signature} from './route.mjs';
import {migration,clamp} from './time.mjs';
import {companions,destination,interior} from './cabin';
import {letter,link,sentence} from './light-link.mjs';

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const dialog=(id:string)=>el<HTMLDialogElement>(id);
const show=(id:string,on:boolean)=>{el(id).hidden=!on};
const text=(id:string,s:string)=>{el(id).textContent=s};
const root=el('zero'),surface=el('dial'),menu=dialog('terminal'),cabin=dialog('cabin'),school=dialog('school'),post=dialog('post');
const media=matchMedia('(prefers-reduced-motion: reduce)');
const gift=letter(location.hash);
const restored=history.state?.[voyageKey];
const trip=journey(restored);
const {clock}=trip;
const go=el('go'),prompt=el('prompt'),back=el('back');
const ports=Array.from(document.querySelectorAll<HTMLAnchorElement>('#ports a'));
let ink:number[][]=[],amount=trip.drawing?1:0,raf=0,prior=0,slow=0,brush=0;
let ready=false,previous='',saved='';
const scene=stage(root,el('cosmos'),el('ink'),()=>{if(ready)update()});
const caption=(id:string,s:string)=>{el(id).querySelector('span')!.textContent=s};
const reduced=()=>media.matches;
const modal=()=>!!document.querySelector('dialog[open]');
const stored=()=>{try{return readBookmark(localStorage)}catch{return null}};
function remember(){
  const data=trip.snapshot(),stamp=JSON.stringify(data);
  if(saved===stamp)return;
  try{history.replaceState({...history.state,[voyageKey]:data},'');saved=stamp}catch{}
}
function note(s=''){text('notice',s)}
function draw(){
  scene.draw({u:clock.u,drawing:trip.drawing,amount,group:trip.group,target:trip.target,
    marks:trip.marks,held:clock.held,tint:gift?.tint??0,ink});
}
function label(){
  const {u,chapter,running}=clock,chart=trip.drawing,arrived=!!chart&&amount===1;
  const view=chart?'map':chapter;
  root.dataset.view=view;root.dataset.time=u.toFixed(5);
  surface.setAttribute('aria-valuenow',String(Math.round(u*100)));
  surface.setAttribute('aria-valuetext',view==='eclipse'?'宇宙熄灭':view==='river'?'银河倒流':view==='seed'?'第零秒':'手绘星图');
  surface.tabIndex=chart?-1:0;
  show('gifted',!!gift&&u<.124&&!chart);
  const key=[view,running,clock.direction,u>0,trip.group,trip.marks,arrived,ink.length>0,trip.canRestore].join('/');
  if(key===previous)return;
  previous=key;
  show('skip',!chart);show('ports',arrived);show('go',!chart&&chapter!=='seed');
  show('back',u>0&&!chart);show('board',chapter==='river'&&!chart);
  show('brush',chapter==='seed'&&!chart);
  show('restore',trip.canRestore&&(!chart&&chapter==='seed'));
  show('leg',arrived);show('again',arrived);show('send',arrived);
  go.classList.toggle('running',running);
  caption('go',running?'暂停':u===0?'自动倒流':u<migration-.0001?'继续倒流':'抵达第零秒');
  caption('back',u===1?'返回鲸群':'回看');
  if(chart){
    const {name}=signature(chart);
    prompt.textContent=arrived?name+' · 第 '+(trip.group+1)+' 段 / 3':'你的宇宙正在绽放';
    caption('leg',trip.group===2?'第一段':'下一段');
    ports.forEach((a,i)=>{
      a.hidden=sector(i)!==trip.group;
      a.classList.toggle('visited',!!(trip.marks&(1<<i)));
      a.classList.toggle('chosen',i===trip.target);
      const {x,y,r}=position(scene.box,i);
      a.style.left=x+'px';a.style.top=y+'px';a.style.setProperty('--r',r+'px');
    });
  }else if(chapter==='seed')prompt.textContent=ink.length?'松手，让宇宙绽放':'从光点出发，画一道弧';
  else if(chapter==='river')prompt.textContent='点鲸看星系，逆拨继续';
  else prompt.textContent=u?'松手停驻，顺拨回看':'逆时针拨动星环';
}
function request(){
  if(!raf&&!document.hidden&&!modal())raf=requestAnimationFrame(tick);
}
function update(){
  label();draw();
  if(clock.running||(trip.drawing&&amount<1))request();
  else{prior=0;if(!clock.held)remember()}
}
function tick(now:number){
  raf=0;if(document.hidden||modal())return;
  const dt=prior?Math.max(0,(now-prior)/1000):.016;prior=now;
  if(dt>.037&&dt<.15){if(++slow>=7){scene.economize();slow=0}}
  else slow=Math.max(0,slow-1);
  if(trip.drawing)amount=reduced()?1:clamp(amount+Math.min(dt,.075)/2.12);
  else clock.step(dt);
  update();
}
function setTime(u:number){
  note();clock.seek(u);update();
}
function travel(u:number){
  note();
  if(reduced())setTime(u);
  else{clock.travel(u);update()}
}
function next(){
  if(clock.running){clock.freeze();update();return}
  travel(clock.u<migration-.0001?migration:1);
}
function fresh(u=0){
  trip.start(u);ink=[];amount=0;previous='';note();update();
}
function mapped(animate=true){
  amount=animate&&!reduced()?0:1;ink=[];previous='';note();update();
}
function skip(){
  if(trip.drawing){amount=1;update();return}
  trip.skip();mapped(false);
}
function sampleBrush(){
  brush++;
  trip.map(arc(-.407+(brush-1)*1.367,brush%2?1.149:-1.362));
  mapped();
}
function resized(){scene.fit();previous='';update()}
function openDialog(d:HTMLDialogElement){
  clock.freeze();if(trip.drawing)amount=1;
  note();update();
  if(!d.open)d.showModal();
  d.scrollTop=0;
}
function station(){
  const bookmark=stored();
  show('recall',!!bookmark);show('forget',!!bookmark);show('keep',!!trip.drawing);
  openDialog(menu);
}
function route(i:number){
  if(i===7){
    trip.jump(i);station();return;
  }
  trip.jump(i);remember();
}
for(const a of document.querySelectorAll<HTMLAnchorElement>('[data-stop],[data-index]')){
  a.addEventListener('click',e=>{
    if(e.button||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
    const i=Number(a.dataset.stop??a.dataset.index);
    if(i===7)e.preventDefault();
    route(i);
  });
}
for(const d of document.querySelectorAll('dialog')){
  let pressed=false;
  d.addEventListener('pointerdown',()=>{pressed=true},true);
  d.addEventListener('close',()=>{pressed=false});
  d.addEventListener('click',e=>{
    if(!pressed&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
    pressed=false;
  },true);
  d.querySelector('.close')!.addEventListener('click',()=>d.close());
  d.addEventListener('click',e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  });
}
el('menu').onclick=station;
el('restart').onclick=()=>{menu.close();fresh()};
el('river').onclick=()=>{menu.close();fresh(migration)};
el('origin').onclick=()=>{menu.close();fresh(1)};
el('to-chart').onclick=()=>{menu.close();skip()};
el('skip').onclick=skip;
go.onclick=next;
back.onclick=()=>{if(clock.u===1)setTime(migration);else travel(0)};
el('brush').onclick=sampleBrush;
el('leg').onclick=()=>{trip.change((trip.group+1)%3);update()};
el('again').onclick=()=>fresh(1);
el('restore').onclick=()=>{if(trip.restore())mapped(false)};
el('recall').onclick=()=>{
  const copy=stored();
  if(copy&&trip.map(copy.mark,copy.marks,copy.group)){menu.close();mapped(false)}
};
el('keep').onclick=()=>{
  try{
    localStorage.setItem(storageKey,JSON.stringify(trip.bookmark()));
    text('storage-note','已将当前星图保存在此浏览器。下次从「上次的星图」回来。');
    show('recall',true);show('forget',true);
  }catch{text('storage-note','无法保存至本机，本次航线仍可游览。')}
};
el('forget').onclick=()=>{
  try{
    localStorage.removeItem(storageKey);show('recall',false);show('forget',false);
    text('storage-note','已清除本机保存的星图，当前画面仍可使用。');
  }catch{text('storage-note','浏览器不允许改动本机存图。')}
};
const range=el<HTMLInputElement>('orbit'),heart=el<HTMLCanvasElement>('heart');
function enter(id:number){
  if(!trip.aboard(id))return;
  school.close();
  const [name,hint]=companions[id],port=destination(id);
  text('signal','深空旅伴　/　0'+(id+1));text('whale-name',name+'的星系');text('whisper',hint);
  const a=el<HTMLAnchorElement>('ride');a.href=port.path;a.textContent='搭乘去'+port.name;
  range.value='0';interior(heart,id,0);
  openDialog(cabin);
}
range.oninput=()=>interior(heart,clock.branch,Number(range.value));
el('disembark').onclick=()=>{clock.returnToRiver();cabin.close();update()};
cabin.addEventListener('close',()=>{if(!cabin.open){clock.returnToRiver();update()}});
companions.forEach(([name],i)=>{
  const b=document.createElement('button'),title=document.createElement('b'),hint=document.createElement('span');
  title.textContent=name;hint.textContent='去'+destination(i).name;b.append(title,hint);
  b.onclick=()=>enter(i);school.querySelector('nav')!.append(b);
});
el('board').onclick=()=>openDialog(school);

const touch=steer(surface,{
  clock,sky:()=>scene.box,enabled:()=>!modal()&&!trip.drawing&&clock.branch<0,
  update(){note();label();request();if(!clock.held&&!clock.running)remember()},
  ink(points){ink=points},finish(mark){trip.map(mark);mapped()},
  small(){prompt.textContent='再画长一点，尽情伸展'},
  visit:enter,pick:scene.pick
});
document.addEventListener('keydown',e=>{
  if(modal()||touch.active||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Escape'){station();return}
  if(trip.drawing){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();trip.change((trip.group+(e.key==='ArrowRight'?1:2))%3);update();
    }
    return;
  }
  const k=e.key;
  if(k==='ArrowLeft'||k==='ArrowRight'||k==='ArrowUp'||k==='ArrowDown'){
    e.preventDefault();setTime(clock.u+(['ArrowRight','ArrowUp'].includes(k)?1:-1)*(e.shiftKey ? .12 : .032));
  }else if(k==='Home'||k==='End'){
    e.preventDefault();setTime(k==='Home'?0:1);
  }else if((k===' '||k==='Enter')&&(e.target===surface||e.target===document.body)){
    e.preventDefault();if(clock.u===1)sampleBrush();else next();
  }
});
function resize(){
  touch.cancel();resized();
}
window.addEventListener('resize',resize);
window.addEventListener('pagehide',()=>{clock.freeze();remember()});
window.addEventListener('pageshow',e=>{if(e.persisted)resized()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clock.freeze();prior=0;remember()}
  else update();
});
media.addEventListener('change',()=>{if(reduced()){clock.freeze();amount=1;update()}});
if(gift)el('gifted').querySelector('span')!.textContent=gift.text;
const line=el<HTMLTextAreaElement>('line'),form=el<HTMLFormElement>('letter'),url=el<HTMLInputElement>('url');
let sentencePreview='',tint=0;
function compose(){
  menu.close();openDialog(post);
}
el('send').onclick=el('to-post').onclick=compose;
form.onsubmit=e=>{
  e.preventDefault();
  const value=sentence(line.value);
  if(!value){text('limit','请写下 1 到 60 个可见字符。');line.focus();return}
  sentencePreview=value;tint=Number(new FormData(form).get('tint'));
  text('words',value);text('delivery','');url.value='';
  show('letter',false);show('preview',true);show('share',false);show('make',true);
  const c=el<HTMLCanvasElement>('stamp').getContext('2d')!;
  // Composite the actual entrance before the browser presents this frame.
  // Repaint the parked scene immediately, without moving the timeline.
  const {w,h}=scene.box;
  c.canvas.width=Math.round(960*Math.min(1,w/h));
  c.canvas.height=Math.round(960*Math.min(1,h/w));
  try{
    scene.draw({u:0,drawing:null,amount:0,group:0,target:-1,marks:0,held:false,tint,ink:[]});
    const space=el<HTMLCanvasElement>('cosmos');
    if(!space.hidden)c.drawImage(space,0,0,c.canvas.width,c.canvas.height);
    c.drawImage(el<HTMLCanvasElement>('ink'),0,0,c.canvas.width,c.canvas.height);
  }finally{draw()}
  el('make').focus();
};
el('edit').onclick=()=>{show('preview',false);show('letter',true);line.focus()};
el('make').onclick=()=>{
  const copy=link(location.href,tint,sentencePreview);if(!copy)return;
  url.value=copy;show('make',false);show('share',true);
  text('delivery','链接已生成，复制后发给朋友。');url.focus();url.select();
};
el('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(url.value);text('delivery','已复制，等你亲手交给朋友。')}
  catch{url.focus();url.select();text('delivery','已选中链接，请长按或用键盘复制。')}
};
el('loading').hidden=true;el('menu').hidden=false;
document.querySelector('footer')!.hidden=false;
ready=true;
update();
if(clock.branch>=0){const id=clock.branch;clock.returnToRiver();enter(id)}
else if(!restored&&location.hash==='#station')station();
else if(!restored&&location.hash==='#river')fresh(migration);
else if(!restored&&location.hash==='#seed')fresh(1);
else if(!restored&&location.hash==='#map')skip();
else if(!restored&&location.hash==='#send')compose();
root.dataset.ready='true';
