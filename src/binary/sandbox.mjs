import {advance,createWorld,explode,forecast,launch,step,limit,pad,testFlight} from './gravity.mjs';
import {renderField,initialTrails,dust} from './field.mjs';
import {publish} from '../radio/bulletin.mjs';

const $=s=>document.querySelector(s);
const dialog=$('#gravity'),canvas=$('#g-universe'),ctx=canvas.getContext('2d');
const hint=$('#g-hint'),news=$('#g-news'),pause=$('#g-paused');
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
try{reduced ||= localStorage.getItem('bubu-motion')==='off'}catch{}
dialog.classList.toggle('still',reduced);
const messages={
  nova:'一颗太阳提前下班了。银河快讯正在找你！',
  hole:'黑洞打了个饱嗝。引力又变强了。',
  merge:'星球合并成功，新邻居正在协商时区。',
  crash:'行星被烤糊了。下一颗试试擦着太阳飞？',
  mail:'信送达了！',
  escape:'它飞出星系了，暂时联系不上。'
};
const focus={x:pad[0],y:pad[1]};
const flight=$('#g-flight'),letter=$('#g-letter'),again=$('#g-again');
const query=new URLSearchParams(location.search);
let home=query.has('home')?(reduced?6.4:0):null,time=0;
let world=createWorld(),trails=initialTrails(world),view,aim,frame,previous,acc=0,rate=1,paused=reduced,kind,noticeTimer,bursts=[];
function notice(message){
  clearTimeout(noticeTimer);
  $('.g-notice').textContent=message;
  noticeTimer=setTimeout(()=>$('.g-notice').textContent='',3500);
}
function event(type,b,eaten){
  if(type==='escape'||eaten)trails.delete(eaten||b);
  if(type==='escape'&&(world.bodies.length>0||!letter.hidden))return;
  if(type!=='escape'){
    if(!reduced){
      bursts.push({type,x:b.x,y:b.y,color:b.color,age:0,size:type==='nova'?390:115});
      if(bursts.length>12)bursts.shift();
    }
    // Give players time to follow a delivery before incidental collisions take over.
    if((type==='crash'||type==='merge')&&news.search==='?news=mail')return;
    if(type==='mail'){
      letter.hidden=false;
      if(!reduced)letter.animate([{opacity:0,transform:'translateY(24px) rotate(6deg)'},{opacity:1,transform:'rotate(-2deg)'}],{duration:620,easing:'ease-out'});
    }else letter.hidden=true;
    publish(type,world.delivered,Math.floor(world.age*100));
    news.classList.add('fresh');
    news.href='/radio/?news='+type;
    $('#g-news span').textContent='银河快讯';
  }
  notice(type==='mail'?'':messages[type]);
}
function paint(){
  if(!view||!dialog.open)return;
  flight.hidden=world.launched||!!aim||kind!=='planet'||home!==null||world.bodies.length!==2||world.bodies.some(b=>b.kind!=='sun');
  again.hidden=home===null||home<6.4;
  view.time=reduced?0:time;
  view.home=home;
  renderField(ctx,view,world,trails,bursts,aim,canvas.matches(':focus-visible')?focus:null);
  const age=Math.floor(world.age*100)+' 年';
  if($('#g-age').textContent!==age)$('#g-age').textContent=age;
  if($('#g-mail').textContent!==String(world.delivered))$('#g-mail').textContent=world.delivered;
  $('#g-nova').disabled=!world.bodies.some(b=>b.kind==='sun');
}
function resize(){
  if(!dialog.open)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpi=Math.min(devicePixelRatio,2,Math.sqrt(2800000/(w*h)));
  canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);
  ctx.setTransform(dpi,0,0,dpi,0,0);
  if(typeof aim?.id==='number'&&(view.w!==w||view.h!==h))aim=null;
  view={w,h,scale:Math.min(w,h)/640,dust:dust(w,h)};
  const art=$('.g-paint'),box=canvas.getBoundingClientRect();
  const tall=art.offsetHeight>art.offsetWidth;
  // Keep the painted launch pad and mailbox inside the field, above the console.
  // Measure the untransformed height so repeated resizes never accumulate offsets.
  if(tall){
    const height=art.offsetHeight;
    const fit=Math.min(1,(h-76)/((.755-.236)*height));
    const center=dialog.getBoundingClientRect().top+dialog.clientHeight/2;
    const shift=Math.min(0,box.bottom-34-center-(.755-.5)*height*fit);
    art.style.transform='translateY('+shift+'px) scaleY('+fit+')';
  }else art.style.transform='';
  const scene=art.getBoundingClientRect();
  const map=(x,y)=>({x:scene.left+x*scene.width-box.left,y:scene.top+y*scene.height-box.top});
  const point=tall?map(.287,.755):map(.237,.575);
  view.origin=[(point.x-w/2)/view.scale,(point.y-h/2)/view.scale];
  flight.style.left=point.x+'px';
  flight.style.top=point.y+'px';
  view.tower=tall?map(.857,.236):map(.865,.397);
}
function update(){
  cancelAnimationFrame(frame);
  paint();
  if(!dialog.open||document.hidden||aim||(paused&&!bursts.length))return;
  previous=performance.now();
  frame=requestAnimationFrame(tick);
}
function simulate(){
  advance(world,event);
  if(Math.round(world.age/step)%5!==0)return;
  for(const b of world.bodies){
    if(!trails.has(b))trails.set(b,[]);
    const points=trails.get(b);
    points.push([b.x,b.y]);
    if(points.length>78)points.shift();
  }
}
function tick(now){
  const dt=Math.min(.06,(now-previous)/1000);
  previous=now;
  if(!paused){
    time+=dt;
    if(home!==null)home=Math.min(6.4,home+dt);
  }
  for(const burst of bursts)burst.age+=dt/(burst.type==='nova'?1.6:1);
  bursts=bursts.filter(b=>b.age<1);
  if(!paused){
    acc+=dt*rate;
    while(acc>=step){
      simulate();
      acc-=step;
    }
  }
  paint();
  if(!paused||bursts.length)frame=requestAnimationFrame(tick);
}
function tool(next){
  kind=next;
  $('#g-planet').setAttribute('aria-pressed',String(kind==='planet'));
  $('#g-hole').setAttribute('aria-pressed',String(kind==='hole'));
  hint.textContent=home!==null?'404 号，欢迎回家。':kind==='hole'?'轻点放下黑洞，或拖动甩出去。小心它把太阳也吃了。':'在夜空中拖动，航线变绿时松手寄信。';
  paint();
}
function playback(){
  const name=paused?'继续':'暂停';
  pause.replaceChildren($(paused?'#g-play-icon':'#g-pause-icon').content.cloneNode(true));
  pause.setAttribute('aria-label',name);
  pause.title=name;
  update();
}
function place(){
  if(!aim)return;
  const trial=aim.id==='trial';
  const body=launch(world,...aim.args);
  if(body&&!dialog.dataset.played){
    dialog.dataset.played='true';
    try{localStorage.setItem('bubu:recent:/binary/',String(Date.now()))}catch{}
  }
  if(body&&aim.delivered){body.courier=true;body.color='#ffdc6d'}
  if(trial&&body&&reduced){
    for(let i=0;i<360&&!body.stamped;i++)simulate();
  }
  aim=null;
  if(!body)notice('这里已经有 '+limit+' 个天体了。试试重置星系？');
  else if(body.stamped)notice('');
  else if(paused)notice('已放置，点继续就能看到它飞起来。');
  else if(kind==='planet'&&!body.inTransit)notice('离邮局太近啦！先飞远一点，再绕回来。');
  else if(kind==='hole')notice('黑洞已就位。附近的太阳开始紧张了。');
  update();
}
function move(x,y){
  const a=aim.args;
  a[2]=x-a[0];a[3]=y-a[1];
  Object.assign(aim,forecast(world,a));
  paint();
}
function point(e){
  const rect=canvas.getBoundingClientRect();
  return [(e.clientX-rect.left-view.w/2)/view.scale,(e.clientY-rect.top-view.h/2)/view.scale];
}
function leaveHome(){
  if(home===null)return;
  home=null;
  tool(kind);
}
function trialFlight(){
  const solution=testFlight(world,view.origin)??testFlight(world);
  if(!solution)return notice('此刻的引力太乱了，试着自己画一条航线吧。');
  const shot={...solution,id:'trial'};
  aim=shot;
  if(!reduced)paused=false;
  playback();
  if(reduced)place();
  else setTimeout(()=>{if(aim===shot)place()},560);
}
flight.onclick=trialFlight;
again.onclick=()=>{
  home=0;paused=false;playback();
};
canvas.onpointerdown=e=>{
  if(aim||e.button!==0)return;
  leaveHome();
  canvas.setPointerCapture(e.pointerId);
  aim={id:e.pointerId,args:[...point(e),0,0,kind],path:[]};
  cancelAnimationFrame(frame);
  move(...point(e));
};
canvas.onpointermove=e=>{if(e.pointerId===aim?.id)move(...point(e))};
canvas.onpointerup=e=>{
  if(e.pointerId!==aim?.id)return;
  move(...point(e));
  place();
};
function cancel(){aim=null;update()}
canvas.onlostpointercapture=e=>{if(e.pointerId===aim?.id)cancel()};
canvas.onblur=()=>{if(aim?.id==='keys')cancel();else paint()};
canvas.onfocus=paint;
canvas.onkeydown=e=>{
  if(aim&&aim.id!=='keys')return;
  const arrow={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if(!arrow&&e.code!=='Space'&&e.key!=='Enter')return;
  e.preventDefault();
  leaveHome();
  if(arrow){
    const bound=(v,size)=>Math.max(-size/2+14,Math.min(size/2-14,v*view.scale))/view.scale;
    focus.x=bound(focus.x+arrow[0]*12,view.w);
    focus.y=bound(focus.y+arrow[1]*12,view.h);
    if(aim)move(focus.x,focus.y);else paint();
  }else if(!aim&&!e.repeat){
    aim={id:'keys',args:[focus.x,focus.y,0,0,kind],path:[]};
    cancelAnimationFrame(frame);
    if(e.key==='Enter')place();else move(focus.x,focus.y);
  }
};
canvas.onkeyup=e=>{if(e.code==='Space'&&aim?.id==='keys')place()};

$('#g-planet').onclick=()=>{cancel();leaveHome();tool('planet')};
$('#g-hole').onclick=()=>{cancel();leaveHome();tool('hole')};
$('#g-nova').onclick=()=>{
  leaveHome();
  aim=null;
  const star=explode(world);
  if(!star)return;
  trails.delete(star);
  event('nova',star);
  update();
};
pause.onclick=()=>{paused=!paused;playback()};
$('#g-speed').onclick=()=>{
  rate=rate===16?1:rate*4;
  $('#g-speed').textContent=rate+'×';
};
$('#g-reset').onclick=()=>{
  world=createWorld();home=null;letter.hidden=true;
  [focus.x,focus.y]=pad;
  trails=initialTrails(world);bursts=[];acc=0;aim=null;rate=1;
  $('#g-speed').textContent='1×';
  news.classList.remove('fresh');
  news.href='/radio/';
  $('#g-news span').textContent='星际电台';
  tool('planet');paused=reduced;playback();
  notice('时间倒流，双星又见面了。');
};
function open(){
  dialog.showModal();
  resize();
  playback();
}
$('#open-gravity').onclick=open;
$('#leave-gravity').onclick=()=>dialog.close();
dialog.addEventListener('close',cancel);
document.addEventListener('visibilitychange',cancel);
new ResizeObserver(()=>{if(dialog.open){resize();update()}}).observe(canvas);
tool('planet');
if(query.has('play')&&!location.hash)open();
