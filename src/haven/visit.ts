import {portrait,key as whaleKey} from '../whale/world.mjs';
import {dayOf,skyNames,skyOf,skyIds,stops,restore,key,reply,post,openLetter,gifts} from './world.mjs';
import {activities,launchUrl,recentUrl,race,galaxyKey,railResumeKey} from '../play/catalog';
import {colors as moonColors,readHome,homeKey,roomKey} from '../moon/state.mjs';
import {scenes,keepsakeKey} from '../surprises/chance.mjs';
import {draw,globe,landmarks,type Scene} from './paint';
import {starlight} from './starlight';
import {pinned} from './constellations.mjs';
import {pinKey,prefix as skyPrefix} from '../lake/folios.mjs';

const root=document.querySelector<HTMLElement>('#haven')!;
const get=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
const canvas=get<HTMLCanvasElement>('#globe'),ctx=canvas.getContext('2d')!;
const spin=get('#spin'),mailbox=get('#mailbox'),greeting=get('#greeting'),voyage=get<HTMLAnchorElement>('#voyage');
const dialog=get<HTMLDialogElement>('dialog'),heading=get('#letter-heading'),historyButton=get('#history');
const input=get<HTMLInputElement>('#naming input'),album=get('#album');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const shortcut=document.getElementById('post-alert')!;
const guideButton=get<HTMLButtonElement>('#open-guidebook');
const guide=get<HTMLDialogElement>('#guidebook');
const picker=get<HTMLButtonElement>('#pick-star'),room=get<HTMLDialogElement>('#star-room');
let gallery:ReturnType<typeof import('./gallery').gallery>|undefined;
const size=stops.length+scenes.length+Object.keys(gifts).length;
let book:ReturnType<typeof import('./handbook').handbook>|undefined;
let world=restore(null),day=dayOf(),scene:Scene,persistent=true;
let width=0,height=0,angle=0,time=0,visible=false,near=false,last=0,frame=0,timer=0,dirty=true;
let detail=2,slow=0,dragFrame=0;
let page='',picked=-1;
let model:HTMLImageElement|undefined;
function loadModel(){
  let url;
  try{url=localStorage.getItem(portrait)}catch{}
  if(!url || url.length>600000 || !/^data:image\/(webp|png);base64,/.test(url)){model=undefined;return}
  if(model?.src===url)return;
  const image=new Image();
  image.onload=()=>{if(scene&&model===image){scene.model=image;book?.refresh();paint()}};
  image.src=url;model=image;
}
function read(){
  if(!persistent)return;
  try{
    const raw=localStorage.getItem(key);
    world=restore(raw);
    if(!raw)save();
  }catch{persistent=false}
}
function save(){
  if(persistent)try{localStorage.setItem(key,JSON.stringify(world))}catch{persistent=false}
}
function recent(path:string){
  try{
    const at=Number(localStorage.getItem('bubu:recent:'+path));
    return Number.isSafeInteger(at)&&at>0?at:0;
  }catch{return 0}
}
function inventory(){
  const set=new Set(scene.seen);
  // Visiting the moon lake does not mean the player has landed a catch.
  if(scene.moonColor)set.add('moon');else set.delete('moon');
  for(const id of scene.plants)set.add(id);
  const count=set.size+' / '+size;
  get('#open-guidebook b').textContent=count;
  guideButton.setAttribute('aria-label','星球图鉴，已收集 '+count);
  get('#guidebook header b').textContent=count;
  if(guide.open)book?.update(set,persistent);
  return set;
}
guideButton.onclick=async()=>{
  if(guide.open)return;
  guide.showModal();
  guide.scrollTop=0;
  if(!book){
    try{
      const {handbook}=await import('./handbook');
      book??=handbook(get('#sheets'),()=>{
        guide.close();
        mailbox.click();
      },()=>scene);
    }catch{
      get('#sheets').textContent='图鉴暂时没能打开，请刷新页面后再试。';
      return;
    }
  }
  inventory();
};
guide.querySelector('button')!.onclick=()=>guide.close();
guide.onclick=e=>{if(e.target===guide)guide.close()};
guide.onclose=()=>{
  book?.close();
  if(location.hash==='#guidebook')history.replaceState(history.state,'','#haven');
  if(!document.querySelector('dialog[open]'))guideButton.focus({preventScroll:true});
};
picker.onclick=async()=>{
  if(room.open)return;
  room.showModal();
  room.scrollTop=0;
  if(!gallery){
    try{
      const {gallery:create}=await import('./gallery');
      gallery??=create(get('#exhibit'),()=>({scene,time,angle}),()=>{
        update();
        room.close();
      });
    }catch{
      get('#exhibit').textContent='星座馆暂时没能打开，请稍后再试。';
      return;
    }
  }
  if(room.open)gallery.open();
};
room.querySelector('button')!.onclick=()=>room.close();
room.onclick=e=>{if(e.target===room)room.close()};
room.onclose=()=>{
  if(location.hash==='#star-room')history.replaceState(history.state,'','#haven');
  if(!document.querySelector('dialog[open]'))picker.focus({preventScroll:true});
};
function showGallery(){
  if(room.open&&location.hash!=='#star-room')room.close();
  if(guide.open&&location.hash!=='#guidebook')guide.close();
  if(location.hash==='#star-room'){
    root.scrollIntoView({block:'center',behavior:'instant'});
    picker.click();
  }
  if(location.hash==='#guidebook'){
    root.scrollIntoView({block:'center',behavior:'instant'});
    guideButton.click();
  }
}
function canPaint(){
  return (visible||near)&&!document.hidden&&!document.documentElement.hasAttribute('data-modal');
}
function paint(){
  dirty=true;
  if(canPaint()&&!frame)frame=requestAnimationFrame(animate);
}
function animate(now:number){
  frame=0;
  if(!canPaint())return;
  const moving=visible&&!reduced.matches&&document.documentElement.dataset.motion!=='off';
  if(dirty&&drag){
    const gap=now-dragFrame;
    if(dragFrame&&gap>30&&gap<180)slow++;else slow=Math.max(0,slow-1);
    if(slow>=4&&detail>1){detail=1;resize()}
    dragFrame=now;
  }
  if(dirty||moving&&now-last>48){
    if(moving)time+=Math.max(0,Math.min(.1,(now-last)/1000));
    last=now;dirty=false;
    if(width&&height)draw(ctx,width,height,scene,time,angle);
  }
  if(moving)frame=requestAnimationFrame(animate);
}
function schedule(){
  cancelAnimationFrame(frame);frame=0;last=performance.now();
  if(visible||near){resize();paint()}
}
function resize(){
  if(!visible&&!near)return;
  width=canvas.clientWidth;height=canvas.clientHeight;
  const scale=Math.min(devicePixelRatio,detail);
  if(canvas.width===Math.round(width*scale)&&canvas.height===Math.round(height*scale))return;
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  ctx.setTransform(scale,0,0,scale,0,0);
  paint();
}
function currentSky(){
  const index=skyIds.indexOf(document.documentElement.dataset.skyscape||'');
  return index<0?skyOf(day):index;
}
function morning(){
  const {routine,preview,shower}=document.documentElement.dataset;
  if(routine!=='dawn'||preview!==undefined||shower!==undefined)return undefined;
  if(reduced.matches||document.documentElement.dataset.motion==='off')return time-5;
  return scene?.dawn??time;
}
function update(){
  const now=new Date();
  day=dayOf(now);
  const visits=stops.map(stop=>({stop,at:recent(stop[1])})).sort((a,b)=>b.at-a.at);
  const visited=visits.filter(v=>v.at>0);
  const seen=new Set(visited.map(v=>v.stop[0]));
  try{
    for(const id of scenes)if(localStorage.getItem(keepsakeKey+id)==='1')seen.add('gift-'+id);
  }catch{}
  const targets=stops.filter(stop=>!seen.has(stop[0]));
  const trip=targets.length?targets[(day+world.seed)%targets.length]:stops[day%stops.length];
  const ready=!!world.pending&&world.pending.day<day;
  const caught=readHome()?.caught;
  const moonColor=caught==null?undefined:moonColors[caught];
  let art,starName='';
  try{
    const record=pinned(localStorage);
    if(record){
      art=starlight(record.work);
      starName=record.work.name||'未命名星座';
    }
  }catch{}
  scene={art,model,moonColor,sky:currentSky(),dawn:morning(),seed:world.seed,age:day-world.born,day,seen,plants:world.plants,mail:ready};
  root.toggleAttribute('data-starred',!!art);
  get('#pick-star span').textContent=art?'换星座':'挂星座';
  picker.setAttribute('aria-label',art?'换星座，当前是'+starName:'挂星座，打开星座馆');
  inventory();
  get('time').textContent=(now.getMonth()+1)+' 月 '+now.getDate()+' 日';
  get('.skyline span').textContent=skyNames[scene.sky];
  get('#rename b').textContent=world.name;
  get('#rename').style.setProperty('--letters',String(Math.max(1,Array.from(world.name).length)*1.04));
  get('#rename').setAttribute('aria-label',world.name+'，给星球改名');
  get('#mailbox span').textContent=ready?'拆开回信':world.pending?'查看信箱':'寄张明信片';
  mailbox.toggleAttribute('data-ready',ready);
  mailbox.hidden=!persistent;
  shortcut.hidden=!ready;
  voyage.href=launchUrl(trip[1]);
  get('#voyage span').textContent=trip[2];
  voyage.title=trip[3];
  const latest=visited[0];
  const tripBar=document.getElementById('return-trip')!;
  tripBar.hidden=!latest;
  if(latest){
    const path=latest.stop[1];
    const resume=document.querySelector<HTMLAnchorElement>('#continue-play')!;
    const target=recentUrl(path);
    resume.href=target;
    let canResume=target!==launchUrl(path);
    if(latest.stop[0]==='whale')try{canResume=!!localStorage.getItem(whaleKey)}catch{}
    resume.querySelector('span')!.textContent=canResume?'继续上次':'再玩一次';
    resume.querySelector('b')!.textContent=path===race?'霓虹超车':activities.find(a=>a.href===path)?.name??latest.stop[2];
  }
  const text=ready?'一封远方的回信，刚刚落在屋顶上。':
    world.pending?'明信片已经出发，明天记得来收信。':
    latest&&dayOf(new Date(latest.at))===day?
      latest.stop[0]==='moon'&&moonColor?'你钓回来的月亮，今晚就住在这里。':latest.stop[4]:
    !targets.length?'小猫把望远镜擦亮了。今天想去哪里？':trip[3];
  greeting.textContent=persistent?text:'浏览器未开启本地存储，暂时无法保存小星球和回信。';
  get('#souvenir').title='保存「'+world.name+'」今天的风景';
  clearTimeout(timer);
  timer=window.setTimeout(refresh,new Date(now.getFullYear(),now.getMonth(),now.getDate()+1).getTime()-now.getTime()+100);
  paint();
}
function refresh(){
  loadModel();read();update();
  if(dialog.open&&page!=='naming'&&page!=='letter')inbox();
}
function show(next:string,title:string){
  page=next;
  for(const id of ['naming','writing','letter','in-transit','album'])get('#'+id).hidden=id!==page;
  heading.textContent=title;
  historyButton.hidden=next==='naming'||(!world.album.length&&next!=='album');
  get('#history span').textContent=next==='album'?'返回信箱':'过去的信 · '+world.album.length;
  if(!dialog.open)dialog.showModal();
  schedule();
  if(next==='naming')input.select();else heading.focus({preventScroll:true});
  dialog.scrollTop=0;
}
function letter(index:number){
  const item=world.album[index],message=reply(world,item);
  picked=index;
  get('.to').textContent='致「'+world.name+'」的你';
  get('.story').textContent=message.line;
  get('.from').textContent='—— '+message.sender;
  get('#take').textContent='去看看'+message.keepsake;
  show('letter','来自'+message.sender+'的信');
}
function inbox(){
  if(!persistent){dialog.close();update();return}
  if(openLetter(world,day)){
    save();update();
    if(!persistent){dialog.close();return}
    letter(0);
  }else if(world.pending){
    get('#in-transit p').textContent='你寄出的「'+gifts[world.pending.kind as keyof typeof gifts].label+'」正在穿越银河。';
    show('in-transit','信在路上了');
  }else show('writing','今天想寄走什么？');
}
get('#rename').onclick=()=>{
  read();input.value=world.name;show('naming','给这颗星球取个名字');
};
get('#naming').onsubmit=e=>{
  e.preventDefault();
  const value=input.value.trim();
  if(!value){input.focus();return}
  read();world.name=value;save();update();dialog.close();
};
mailbox.onclick=()=>{read();update();inbox()};
get('#fold').onclick=()=>dialog.close();
dialog.onclose=()=>{page=''};
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
for(const button of root.querySelectorAll<HTMLButtonElement>('[data-send]')){
  button.onclick=()=>{
    read();
    if(post(world,button.dataset.send,dayOf()))save();
    update();inbox();
  };
}
historyButton.onclick=()=>{
  if(page==='album'){inbox();return}
  album.replaceChildren();
  world.album.forEach((item:{day:number,kind:string},index:number)=>{
    const button=document.createElement('button');
    const date=new Date((item.day+1)*86400000);
    button.textContent=(date.getUTCMonth()+1)+' 月 '+date.getUTCDate()+' 日　'+reply(world,item).sender;
    button.onclick=()=>letter(index);
    album.append(button);
  });
  show('album','最近收到的信');
};
get('#take').onclick=()=>{
  const kind=world.album[picked]?.kind;
  if(kind){
    angle=-landmarks[kind as keyof typeof gifts];
    greeting.textContent='收到了'+gifts[kind as keyof typeof gifts].keepsake+'，已经放在星球上了。';
  }
  dialog.close();paint();spin.focus({preventScroll:true});
};
let drag:{id:number,x:number,start:number}|undefined;
let moved=false;
spin.onpointerdown=e=>{
  if(e.button!==0||drag)return;
  spin.setPointerCapture(e.pointerId);
  slow=dragFrame=0;
  moved=false;drag={id:e.pointerId,x:e.clientX,start:angle};
};
spin.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  if(Math.abs(e.clientX-drag.x)>4)moved=true;
  angle=drag.start+(e.clientX-drag.x)*Math.PI/Math.max(130,spin.offsetWidth*.6);paint();
};
spin.onlostpointercapture=()=>{
  drag=undefined;
  if(detail!==2){detail=2;resize()}
};
spin.onclick=e=>{
  if(e.detail===0||!moved)get<HTMLAnchorElement>('#sculpt').click();
};
spin.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
  e.preventDefault();
  angle=e.key==='Home'?0:angle+(e.key==='ArrowLeft'?-1:1)*Math.PI/8;
  if(width&&height)draw(ctx,width,height,scene,time,angle);
};
const print=get<HTMLButtonElement>('#souvenir');
const printError='明信片没能印出来，请稍后再试。';
let beforeError:string|null=null;
print.onclick=async()=>{
  if(print.getAttribute('aria-busy')==='true')return;
  if(greeting.textContent===printError)greeting.textContent=beforeError;
  const snapshot={scene:{...scene},time,angle,name:world.name,day};
  print.setAttribute('aria-busy','true');
  try{
    const module=await import('./postcard').catch(()=>null);
    let card;
    if(module){
      card=module.postcard(snapshot.scene,snapshot.time,snapshot.angle,snapshot.name,snapshot.day);
    }else{
      // Offline after loading the planet: still offer a borderless picture.
      card=document.createElement('canvas');
      card.width=1600;card.height=1120;
      draw(card.getContext('2d')!,card.width,card.height,snapshot.scene,snapshot.time,snapshot.angle,true);
      greeting.textContent='邮票暂时没寄到，先给你一张无边框的星球照片。';
    }
    const blob=await new Promise<Blob|null>(done=>card.toBlob(done,'image/png'));
    if(!blob)throw Error('print unavailable');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download=snapshot.name+(module?'-星球明信片.png':'-星球照片.png');
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),15000);
  }catch{
    beforeError=greeting.textContent;
    greeting.textContent=printError;
  }finally{
    print.removeAttribute('aria-busy');
  }
};

root.hidden=false;
refresh();
showGallery();
addEventListener('hashchange',showGallery);
if(location.hash==='#haven')root.scrollIntoView();
new ResizeObserver(resize).observe(canvas);
// Prime one still on approach. Only the exact viewport starts the clock.
new IntersectionObserver(([entry])=>{
  near=entry.isIntersecting;
  if(near&&!visible)schedule();
},{rootMargin:'360px 0px'}).observe(canvas);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(canvas);
new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion','data-modal']});
new MutationObserver(()=>{
  const sky=currentSky(),dawn=morning();
  if(sky===scene.sky&&dawn===scene.dawn)return;
  scene.dawn=dawn;
  scene.sky=sky;
  book?.refresh();
  get('.skyline span').textContent=skyNames[sky];
  paint();
}).observe(document.documentElement,{attributes:true,attributeFilter:['data-skyscape','data-routine','data-shower','data-preview','data-motion']});
reduced.addEventListener('change',()=>{scene.dawn=morning();schedule()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();schedule()});
addEventListener('pageshow',()=>{refresh();schedule()});
addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;clearTimeout(timer)});
document.addEventListener('bubu:planet',event=>{
  const brush=(event as CustomEvent<CanvasRenderingContext2D>).detail;
  brush.lineJoin='round';brush.lineCap='round';
  globe(brush,scene,time,angle);
});
document.addEventListener('bubu:keepsake',event=>{
  const id=(event as CustomEvent).detail;
  if(!scenes.includes(id))return;
  scene.seen.add('gift-'+id);
  inventory();
  paint();
});
addEventListener('storage',event=>{
  if(!event.key||[portrait,key,homeKey,roomKey,whaleKey,galaxyKey,railResumeKey,pinKey].includes(event.key)
    ||event.key.startsWith(skyPrefix)||event.key.startsWith(keepsakeKey)||event.key.startsWith('bubu:recent:'))refresh();
});
