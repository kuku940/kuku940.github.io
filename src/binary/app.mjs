import {demo,design,parseSystem,serialize,line} from './system.mjs';
import {draw,loadStars,dispose,card,background} from './sky.mjs';
import {compose,heartbeat,music} from './music.mjs';

const $=q=>document.querySelector(q);
const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false}),sky=$('#sky');
const buttons=[...document.querySelectorAll('.star')];
const dialog=$('dialog'),form=$('form'),phase=$('#phase'),sound=$('#sound');
const sandbox=$('#gravity');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let playing=!reduced;
try{playing &&= localStorage.getItem('bubu-motion')!=='off';}catch{}
let system,spec,viewport,frame,last=0,turn=1,rate=1,dragging=false,timer;
const state={phase:0,time:0,meteor:10,pulse:10,celebrate:10,source:0};

function notify(message){
  clearTimeout(timer);
  $('#status').textContent=message;
  timer=setTimeout(()=>$('#status').textContent='',2500);
}
function toggle(button,on,label){
  button.setAttribute('aria-pressed',String(on));
  button.title=label;
  button.setAttribute('aria-label',label);
}
function resize(){
  if(sandbox.open)return;
  const w=canvas.clientWidth,h=canvas.clientHeight,room=sky.clientHeight;
  const center=sky.offsetTop+room/2-8;
  const ratio=Math.min(devicePixelRatio,2,Math.sqrt(2600000/(w*h)));
  if(viewport?.w===w&&viewport.h===h&&viewport.center===center&&viewport.room===room&&viewport.ratio===ratio)return;
  canvas.width=Math.round(w*ratio);
  canvas.height=Math.round(h*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  viewport={w,h,room,center,ratio};
  paint();
}
function paint(){
  if(!viewport||sandbox.open)return;
  const pair=draw(ctx,viewport,spec,state);
  pair.forEach(({x,y,r},i)=>{
    const button=buttons[i],d=Math.max(42,r*2);
    const px=viewport.w/2+x,py=viewport.room/2-8+y;
    Object.assign(button.style,{left:px+'px',top:py+'px',width:d+'px',height:d+'px'});
    const max=viewport.w/2-Math.min(.16*viewport.w,134)-4;
    const label=button.firstElementChild;
    label.style.transform='translate('+ (Math.min(max,Math.max(-max,x))-x)+'px,'+
      ((py+r+40>viewport.room||y<-r&&Math.abs(x)<r*2)?-1:1)*(r+20)+'px)';
  });
  if(!dragging)phase.value=Math.round(state.phase*1000);
  const clock=Math.floor(state.phase*spec.period)+'/'+spec.period+'s';
  if($('#clock').value!==clock)$('#clock').value=clock;
  if($('#turn').value!==String(turn))$('#turn').value=turn;
}
function orbit(){
  turn++;
  state.phase=0;
  state.celebrate=reduced?1.2:0;
  $('#verse').textContent=line;
  heartbeat();
  paint();
  start();
}
function start(){
  if(!frame&&!document.hidden&&!dialog.open&&!sandbox.open){
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
}
function tick(now){
  frame=0;
  if(document.hidden||dialog.open||sandbox.open)return;
  const dt=Math.min(.25,(now-last)/1000);
  if(dt>=.032){
    last=now;
    if(playing&&!dragging){
      state.time+=dt;
      state.phase+=dt*rate/spec.period;
      if(state.phase>=1)orbit();
    }
    state.meteor+=dt;
    state.pulse+=dt;
    state.celebrate+=dt;
    if(state.celebrate>=6&&$('#verse').textContent!==(system.wish||line))$('#verse').textContent=system.wish||line;
    paint();
  }
  if(!frame&&(playing||state.meteor<2||state.pulse<1.6||state.celebrate<6))frame=requestAnimationFrame(tick);
}
function show(value){
  system=value;
  spec=design(value);
  compose(spec.seed);
  turn=1;
  Object.assign(state,{phase:0,time:0,pulse:10,celebrate:10,meteor:value.wish&&!reduced?0:10});
  $('time').textContent=value.date;
  $('#number').value=spec.id;
  $('#verse').textContent=value.wish||line;
  buttons.forEach((button,i)=>{
    const name=i?value.b:value.a;
    button.firstElementChild.textContent=name;
    button.title=name+' · 发送星光';
    button.setAttribute('aria-label',button.title);
    button.onclick=()=>{
      state.source=i;
      state.pulse=reduced?1:0;
      start();
    };
  });
  paint();
  start();
}
function fromURL(){
  const shared=parseSystem(location.hash);
  if(!shared&&location.hash)notify('链接无效，已展示示例双星');
  show(shared||demo);
}
function playback(){
  toggle($('#play'),playing,playing?'暂停':'播放');
  if(playing)start();
}
$('#play').onclick=()=>{playing=!playing;playback()};
$('#rate').onclick=()=>{
  rate=rate===8?1:rate*2;
  $('#rate').textContent=rate+'×';
};
$('#skip').onclick=orbit;
phase.onpointerdown=()=>dragging=true;
phase.oninput=()=>{state.phase=phase.valueAsNumber/1000;paint()};
phase.onchange=()=>{if(state.phase===1)orbit()};
window.addEventListener('pointerup',()=>dragging=false);
window.addEventListener('pointercancel',()=>dragging=false);
sound.onclick=async()=>{
  const enabled=sound.getAttribute('aria-pressed')!=='true';
  sound.disabled=true;
  try{
    await music(enabled);
    toggle(sound,enabled,enabled?'关闭音乐':'开启音乐');
  }catch{notify('当前浏览器无法播放音乐')}
  finally{sound.disabled=false}
};

function editor(mode,title,submit){
  form.dataset.mode=mode;
  $('h2').textContent=title;
  $('#pair').hidden=mode!=='pair';
  $('#message').hidden=mode!=='wish';
  $('#link').hidden=mode!=='share';
  for(const [key,val] of Object.entries(system)){
    const field=form.elements.namedItem(key);
    field.value=val;
    field.setCustomValidity('');
    field.oninput=()=>field.setCustomValidity('');
  }
  $('#link input').value=mode==='share'?location.origin+location.pathname+serialize(system):'';
  $('form .primary').textContent=submit;
  dialog.showModal();
}
$('#create').onclick=()=>editor('pair','定制双星','生成我们的宇宙');
$('#wish').onclick=()=>editor('wish','许个愿','发送星愿');
$('#share').onclick=()=>editor('share','分享双星','复制链接');
$('#close').onclick=()=>dialog.close();
dialog.onclose=start;
sandbox.addEventListener('close',()=>{resize();start()});
form.onsubmit=async event=>{
  event.preventDefault();
  if(form.dataset.mode==='share'){
    const field=$('#link input');
    try{
      await navigator.clipboard.writeText(field.value);
      dialog.close();
      notify('双星链接已复制');
    }catch{field.select();$('form .primary').textContent='链接已选中，请手动复制'}
    return;
  }
  for(const key of ['a','b']){
    const field=form.elements.namedItem(key);
    if(!field.value.trim()){
      field.setCustomValidity('请输入星名');
      field.reportValidity();
      return;
    }
  }
  const data=parseSystem(serialize(Object.fromEntries(new FormData(form))));
  if(!data)return;
  if(location.hash)history.replaceState(null,'',location.pathname);
  if(form.dataset.mode==='pair')show(data);
  else{
    system=data;
    state.meteor=reduced?10:0;
    state.celebrate=10;
    $('#verse').textContent=data.wish||line;
  }
  dialog.close();
};
$('#save').onclick=async()=>{
  await background();
  const a=document.createElement('a');
  a.download='binary-'+spec.id+'.png';
  card(system,spec).toBlob(blob=>{
    if(!blob)return notify('生成失败，请重试');
    a.href=URL.createObjectURL(blob);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  });
};
window.addEventListener('hashchange',()=>{dialog.close();fromURL()});
window.addEventListener('pagehide',event=>{
  if(!event.persisted)dispose();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&sound.getAttribute('aria-pressed')==='true')sound.click();
  if(!document.hidden)start();
});
fromURL();
playback();
function initCard(){
  resize();
  new ResizeObserver(resize).observe(sky);
  background().then(paint);
  loadStars().then(paint).catch(()=>paint());
}
if(sandbox.open)sandbox.addEventListener('close',initCard,{once:true});
else initCard();
