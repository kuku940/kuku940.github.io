import {recordTuning} from '../haven/world.mjs';
import {PolySynth,Synth,Volume,start,getTransport,getDraw,Limiter} from 'tone';
import {songs,encode,decode,chord,variation} from './score.mjs';

const $=id=>document.getElementById(id);
const grid=$('sequence'),columns=Array.from(grid.querySelectorAll('.beat'));
const cells=columns.map(col=>Array.from(col.querySelectorAll('button')));
const presets=Array.from(document.querySelectorAll('[data-song]'));
const play=$('toggle-song'),tempo=$('tempo'),gain=$('gain'),mute=$('mute');
const message=$('score-state'),share=$('share-url');
const storage='xiaoyu:radio:v1';
const previous=[],next=[];
let score,shared,playing=false,engine,run=0,step=0;
function say(text){message.textContent=text}

function draw(){
  const canvas=grid.querySelector('canvas');
  const rect=grid.getBoundingClientRect();
  const scale=Math.min(devicePixelRatio,2);
  canvas.width=rect.width*scale;
  canvas.height=rect.height*scale;
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  ctx.strokeStyle='#b2eaff99';
  ctx.lineWidth=1.2;
  ctx.beginPath();
  const split=columns[0].offsetTop!==columns[8].offsetTop;
  let last;
  cells.forEach((col,i)=>{
    if(i===8&&split){
      if(last){ctx.moveTo(...last[0]);ctx.lineTo(...last.at(-1))}
      last=null;
    }
    const points=col.filter((_,j)=>score.steps[i]&(128>>j)).map(el=>{
      const box=el.getBoundingClientRect();
      return [box.left+box.width/2-rect.left,box.top+box.height/2-rect.top];
    });
    if(!points.length)return;
    if(last){
      ctx.moveTo(...last[0]);ctx.lineTo(...points[0]);
      ctx.moveTo(...last.at(-1));ctx.lineTo(...points.at(-1));
    }else{
      ctx.moveTo(...points[0]);ctx.lineTo(...points.at(-1));
    }
    last=points;
  });
  if(last){ctx.moveTo(...last[0]);ctx.lineTo(...last.at(-1))}
  ctx.stroke();
}
function render(save=true){
  const data=encode(score);
  if(save&&!shared){
    try{localStorage.setItem(storage,data);say('已保存到本机')}
    catch{say('无法保存到本机，请使用分享链接')}
  }else if(shared)say('分享副本');
  share.hidden=true;
  for(const [i,col] of cells.entries())col.forEach((button,j)=>{
    button.setAttribute('aria-pressed',String(!!(score.steps[i]&(128>>j))));
  });
  presets.forEach((b,i)=>b.setAttribute('aria-pressed',String(data===encode(songs[i]))));
  $('rewind').disabled=!previous.length;
  $('forward').disabled=!next.length;
  $('erase').disabled=!score.steps.some(Boolean);
  $('voice').value=score.voice;
  tempo.value=score.bpm;
  $('radio').querySelector('output').value=score.bpm;
  if(engine)engine.transport.bpm.value=score.bpm;
  draw();
}
function change(edit){
  const before=encode(score);
  edit();
  if(encode(score)===before)return;
  previous.push(before);
  if(previous.length>80)previous.shift();
  next.length=0;
  render();
}
function travel(from,to){
  if(!from.length)return;
  to.push(encode(score));
  score=decode(from.pop());
  render();
}
$('rewind').onclick=()=>travel(previous,next);
$('forward').onclick=()=>travel(next,previous);
$('erase').onclick=()=>change(()=>score.steps.fill(0));
$('vary').onclick=()=>change(()=>score.steps=variation());
$('voice').onchange=e=>change(()=>score.voice=Number(e.target.value));
tempo.oninput=()=>{
  $('radio').querySelector('output').value=tempo.value;
  if(engine)engine.transport.bpm.value=Number(tempo.value);
};
tempo.onchange=()=>change(()=>score.bpm=Number(tempo.value));
function mark(index){
  columns.forEach((col,i)=>col.classList.toggle('sounding',i===index));
}
function adjust(){
  const silent=Number(gain.value)===0;
  mute.title=mute.ariaLabel=silent?'取消静音':'静音';
  mute.setAttribute('aria-pressed',String(silent));
  if(engine)engine.master.volume.rampTo(silent?-100:20*Math.log10(Number(gain.value)/100),.03);
}
let lastGain=65;
gain.oninput=adjust;
mute.onclick=()=>{
  if(+gain.value){lastGain=gain.value;gain.value=0}
  else gain.value=lastGain;
  adjust();
};
function setup(){
  const master=new Volume(-100).connect(new Limiter(-2).toDestination());
  const voices=['sine','triangle','square'].map((type,i)=>new PolySynth(Synth,{
    oscillator:{type},volume:[-11,-13,-21][i],
    envelope:{attack:[.006,.095,.015][i],decay:.28,sustain:.18,release:[.8,1.1,.18][i]}
  }).connect(master));
  const transport=getTransport();
  transport.bpm.value=score.bpm;
  transport.scheduleRepeat(time=>{
    if(!playing)return;
    const current=step,token=run;
    const keys=chord(score.steps[step]);
    if(keys.length)voices[score.voice].triggerAttackRelease(keys,'8n',time,.72/Math.sqrt(keys.length));
    getDraw().schedule(()=>{if(playing&&run===token)mark(current)},time);
    step=(step+1)%16;
  },'8n');
  engine={transport,voices,master};
  adjust();
}
function stop(reset=false){
  run++;
  playing=false;
  if(engine){
    engine.transport.stop();
    engine.master.volume.rampTo(-100,.04);
    engine.voices.forEach(voice=>voice.releaseAll());
  }
  if(reset)step=0;
  mark(-1);
  play.setAttribute('aria-pressed','false');
  play.ariaLabel=play.title='播放';
}
async function begin(){
  const token=++run;
  try{
    await start();
    if(run!==token||document.hidden)return;
    if(!engine)setup();
    adjust();
    playing=true;
    engine.transport.start();
    recordTuning();
    play.setAttribute('aria-pressed','true');
    play.ariaLabel=play.title='暂停';
  }catch{stop();say('无法启动音频，请检查浏览器声音设置')}
}
play.onclick=()=>playing?stop():begin();
$('restart').onclick=()=>{step=0;mark(-1)};
presets.forEach((button,i)=>button.onclick=()=>{
  step=0;
  change(()=>score=decode(encode(songs[i])));
});
for(const [i,col] of cells.entries())col.forEach((button,j)=>{
  button.onclick=()=>change(()=>score.steps[i]^=128>>j);
  button.onfocus=()=>{
    grid.querySelector('button[tabindex="0"]').tabIndex=-1;
    button.tabIndex=0;
  };
  button.onkeydown=e=>{
    const delta={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!delta)return;
    e.preventDefault();
    cells[(i+delta[0]+16)%16][(j+delta[1]+8)%8].focus();
  };
});
$('broadcast').onclick=async()=>{
  const link=location.origin+location.pathname+'#'+encode(score);
  try{await navigator.clipboard.writeText(link);say('旋律链接已复制')}
  catch{share.value=link;share.hidden=false;share.select();say('请复制旋律链接')}
};
function load(){
  stop(true);
  let local;
  try{local=decode(localStorage.getItem(storage))}catch{}
  const incoming=decode(location.hash.slice(1));
  shared=!!incoming;
  $('own-score').hidden=!shared;
  score=incoming||local||decode(encode(songs[0]));
  previous.length=next.length=0;
  say(location.hash&&!incoming?'链接无效，已载入本机旋律':'');
  render(false);
}
window.addEventListener('hashchange',load);
window.addEventListener('pagehide',()=>stop());
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
load();
new ResizeObserver(draw).observe(grid);
