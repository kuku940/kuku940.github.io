import {recordTuning} from '../haven/world.mjs';
import {postcard} from './postcard.mjs';
import {stations,presets,secret,slotFor,lockAt,frequencyAt} from './programs.mjs';
import {reports,latest,unread,markRead,takeLetter} from './bulletin.mjs';

const $=s=>document.querySelector(s);
const receiver=$('#receiver'),range=$('#fm-range'),knob=$('#fm-knob'),screen=$('.fm-screen');
const keys=[...receiver.querySelectorAll('[data-fm]')];
const options=$('#fm-options'),heading=$('#fm-heading'),copy=$('#fm-copy');
const next=$('#fm-next'),news=$('#fm-news');
const now=new Date(),slot=slotFor(now.getHours());
const timeLabel=['早间','午后','深夜'][slot];
const episodes=new Map(stations.map(s=>[s.fm,s.fm===secret?0:(now.getDate()+slot)%s.shows.length]));
const param=new URLSearchParams(location.search).get('news');
let channel,position,story,bulletin,drag;
let letter;
const save=$('#fm-save'),portrait=$('.fm-art');
const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches&&document.documentElement.dataset.motion!=='off';
let panel=0;
// Listening requires an interaction. Opening the default station alone doesn't count.
receiver.addEventListener('click',event=>{
  if(event.target.closest('[data-fm],#fm-prev,#fm-seek,#fm-next,#fm-knob,#fm-options button'))recordTuning();
});
range.addEventListener('input',recordTuning,{once:true});
knob.addEventListener('keydown',event=>{
  if(['Home','End','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))recordTuning();
});
function scene(index,signal=1){
  const changed=panel!==index;
  panel=index;
  portrait.style.setProperty('--px',index%3*50+'%');
  portrait.style.setProperty('--py',Math.floor(index/3)*100+'%');
  screen.style.setProperty('--signal',signal);
  if(motion&&changed)portrait.animate([{opacity:.2},{opacity:1}],{duration:320});
}
function keep(){
  save.hidden=false;
  $('#fm-save span').textContent='存明信片';
  const subject=heading.textContent.replace(' · 回音','');
  const station=bulletin?'银河快讯':'FM '+format(channel.fm)+' · '+channel.title;
  const image=panel,message=copy.textContent;
  save.onclick=async()=>{
    const task=save.onclick;
    try{
      await postcard(image,station,subject,message);
      if(task===save.onclick)$('#fm-save span').textContent='已生成';
    }catch{if(task===save.onclick)$('#fm-save span').textContent='重试下载'}
  };
}
const format=fm=>(fm/10).toFixed(1);
function action(label,callback){
  const button=document.createElement('button');
  button.textContent=label;
  button.onclick=()=>{
    const keyboard=button.matches(':focus-visible');
    callback();
    if(keyboard&&!button.isConnected)options.firstElementChild?.focus();
  };
  options.append(button);
}
function title(text,message){
  heading.textContent=text;
  copy.textContent=message;
  options.replaceChildren();
  save.hidden=true;
  if(motion)copy.animate([{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:220});
}
function listen(){
  const [subject,line,...choices]=story;
  title(subject,line);
  for(const [label,answer,route] of choices){
    action(label,()=>{
      title(subject+' · 回音',answer);
      keep();
      if(channel.fm===secret&&route===4040)action('接回 404 号',rescue);
      else if(route==='sky')action('去双星寄信',()=>location.assign('/binary/?play'));
      else if(route)action('调到 '+format(route),()=>select(route));
      action('换个回答',listen);
    });
  }
}
function rescue(){
  select(4040);
  title('404 号已归航','「收到，家就在前方。」那条橘色围巾还挂在天线上。飞船请求你亮起双星之间的归航灯。');
  action('为它点灯',()=>location.assign('/binary/?play&home'));
  action('留在电台',listen);
  keep();
}
function move(value){
  position=Math.max(0,Math.min(1000,Math.round(value)));
  const station=lockAt(position);
  const fm=station?.fm??frequencyAt(position);
  const label='FM '+format(fm)+' '+(station?.title??'搜台中');
  range.value=position;
  range.setAttribute('aria-valuetext',label);
  knob.setAttribute('aria-valuenow',fm/10);
  knob.setAttribute('aria-valuetext',label);
  knob.style.setProperty('--angle',position*.28-140+'deg');
  $('#fm-needle').style.left=position/10+'%';
  $('#fm-value').textContent=format(fm);
  const nearest=stations.reduce((best,s)=>Math.abs(s.mark-position)<Math.abs(best.mark-position)?s:best);
  const strength=Math.max(0,1-(Math.abs(nearest.mark-position)-21)/87);
  scene(nearest.fm===secret?4:presets.indexOf(nearest),station?1:strength*.72);
  if(channel===station&&!bulletin)return;
  bulletin=false;
  channel=station;
  screen.classList.toggle('searching',!channel);
  screen.style.setProperty('--phosphor',channel?.color??'#bfd0e5');
  $('#fm-station').textContent=channel?.title??'搜台中';
  $('#fm-slot').textContent=channel?.fm===secret?'隐藏频道':timeLabel+'档';
  for(const button of keys)button.setAttribute('aria-pressed',String(+button.dataset.fm===channel?.fm));
  next.hidden=!channel;
  if(!channel){
    title('沙沙……','有一段信号正在靠近。慢慢转到刻度上的数字，或者试试那个问号。');
    action('自动搜台',()=>seek(1));
    return;
  }
  if(fm===secret)$('#fm-unknown').textContent=format(fm);
  story=channel.shows[episodes.get(fm)];
  listen();
}
function select(fm){move(stations.find(s=>s.fm===fm).mark)}
function seek(direction){
  const list=direction>0?presets:[...presets].reverse();
  move((list.find(s=>(s.mark-position)*direction>21)??list[0]).mark);
}
function showReport(code){
  if(!Object.hasOwn(reports,code))return;
  bulletin=true;
  markRead(code);
  screen.classList.remove('searching');
  screen.style.setProperty('--phosphor','#ffdb78');
  $('#fm-station').textContent='银河快讯';
  $('#fm-slot').textContent='双星插播';
  next.hidden=true;
  scene(code==='mail'?3:5);
  if(code==='mail')letter??=takeLetter();
  if(code==='mail'&&letter)title(letter.title,letter.line);
  else title(...reports[code]);
  keep();
  if(code==='mail'){
    action('接通 233.3',()=>select(secret));
    if(letter)action('用烟花回信',()=>location.assign('/play/particles/#'+new URLSearchParams({wish:letter.wish})));
  }
  else action('回到双星',()=>location.assign('/binary/?play'));
  action('继续收听',()=>select(channel?.fm??888));
}
function newsButton(code){
  news.hidden=!code;
  if(code)news.onclick=()=>showReport(code);
}
next.onclick=()=>{
  const fm=channel.fm;
  episodes.set(fm,(episodes.get(fm)+1)%channel.shows.length);
  story=channel.shows[episodes.get(fm)];
  listen();
};
for(const button of keys)button.onclick=()=>select(+button.dataset.fm);
$('#fm-prev').onclick=()=>seek(-1);
$('#fm-seek').onclick=()=>seek(1);
range.oninput=()=>move(range.valueAsNumber);
range.onpointerup=()=>{if(channel)move(channel.mark)};
knob.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  knob.setPointerCapture(e.pointerId);
  const box=knob.getBoundingClientRect(),cx=box.x+box.width/2,cy=box.y+box.height/2;
  const dx=e.clientX-cx,dy=e.clientY-cy;
  // Turn the rim like a dial. A drag from the centre also works as a linear slider.
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:position,cx,cy,
    rim:Math.hypot(dx,dy)>box.width*.26,angle:Math.atan2(dy,dx)};
};
knob.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  if(!drag.rim)return move(drag.start+(e.clientX-drag.x+drag.y-e.clientY)*4);
  const angle=Math.atan2(e.clientY-drag.cy,e.clientX-drag.cx),delta=angle-drag.angle;
  move(position+Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI/.28);
  drag.angle=angle;
};
knob.onlostpointercapture=()=>{
  drag=null;
  if(channel)move(channel.mark);
};
knob.onkeydown=e=>{
  const delta={ArrowLeft:-10,ArrowDown:-10,ArrowRight:10,ArrowUp:10,Home:-1000,End:1000}[e.key];
  if(!delta)return;
  e.preventDefault();
  move(position+delta);
};
function studio(){
  $('#radio').focus({preventScroll:true});
  $('#radio').scrollIntoView({block:'start'});
}
$('#fm-studio').onclick=studio;
function shared(){if(location.hash.startsWith('#v1-'))studio()}
window.addEventListener('hashchange',shared);
window.addEventListener('storage',()=>newsButton(latest()));
window.addEventListener('pageshow',e=>{if(e.persisted)newsButton(latest())});
select(888);
const report=Object.hasOwn(reports,param)?param:latest();
newsButton(report);
if(report&&!location.hash&&(Object.hasOwn(reports,param)||unread())){
  showReport(report);
  if(param){
    const url=new URL(location.href);
    url.searchParams.delete('news');
    history.replaceState(history.state,'',url);
  }
}
shared();
