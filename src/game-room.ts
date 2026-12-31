const stage=document.getElementById('stage')!;
const href=document.querySelector<HTMLElement>('[data-game]')!.dataset.game!;
const lunar=href==='/articles/lunar-watch.html';
const controls=document.getElementById('controls')!;
const play=document.getElementById('play')!;
const daily=document.getElementById('daily');
const full=document.getElementById('full')!;
const quit=document.getElementById('quit')!;
const exitNote=document.getElementById('neon-exit');
const resumePanel=document.getElementById('neon-return');
const resumeLink=document.getElementById('neon-resume');
const runSlot='neon-overpass-1-run-017';
// Check only for a candidate. The game, on explicit request, validates the
// complete snapshot and tries its previous copy. Never parse the world here.
function refreshReturn(){
  if(!resumePanel||!resumeLink)return;
  try{resumePanel.hidden=!(runSlot in localStorage||runSlot+'-previous' in localStorage)}
  catch{resumePanel.hidden=true}
  if(resumePanel.hidden&&exitNote)exitNote.hidden=true;
}
const orientation=screen.orientation as ScreenOrientation & {lock?:(mode:string)=>Promise<void>};

const card=document.getElementById('neon-card') as (HTMLAnchorElement & {lapEntries?:unknown[]})|null;
const tour=document.getElementById('neon-tour') as HTMLAnchorElement|null;
const stops=card?Array.from(document.querySelectorAll<HTMLElement>('[data-stop]')):[];
let selected=-1;
let reached=-1;
let scores:Record<string,number>={};

function hasSeal(item:HTMLElement){
  return scores[item.dataset.seal!]>0;
}
function showStop(index:number){
  const item=stops[index];
  if(!item||!card)return;
  selected=index;
  const stop=item.dataset;
  const visited=index<=reached;
  const seconds=Number(stop.arrival);
  const hits=scores[stop.record!]||0;
  const goal=Number(stop.goal);
  const stamp=document.getElementById('neon-stamp')!;
  document.getElementById('neon-atlas')!.style.transform='translate(-50%,-'+(index*100/stops.length)+'%)';
  stamp.textContent=String(index+1).padStart(2,'0')+' / '+String(stops.length).padStart(2,'0');
  stamp.style.color=stop.ink!;
  document.getElementById('neon-name')!.textContent=stop.stop!;
  document.getElementById('neon-seal')!.hidden=!hasSeal(item);
  document.getElementById('neon-seals')!.style.transform='translateX(-'+(index*100/stops.length)+'%)';
  document.getElementById('neon-status')!.textContent=visited?
    (index===0?'起点':'已抵达')+' · 已收录纪念卡'+(hasSeal(item)?' · 无伤金印':''):
    '预览 · 单局达到 '+seconds+' 秒，还差 '+(seconds-scores.bestTime)+' 秒';
  document.getElementById('neon-trial')!.textContent='守卫「'+stop.guardian+'」 · '+
    (hits>=goal?'已解锁涂装「'+stop.paint+'」':stop.trial+' '+hits+'/'+goal+'，解锁「'+stop.paint+'」');
  card.href=visited?href+'#album-'+(index+1):href;
  // Capture the same validated records as the visible gallery. The print
  // is a snapshot of this stop, even if another tab advances while drawing.
  card.dataset.trip=JSON.stringify({index,visited,names:stops.map(s=>s.dataset.stop),
    marks:stops.map(hasSeal),score:scores.record,meters:scores.bestMeters,
    combo:scores.bestCombo,coins:scores.coins,progress:scores});
  document.getElementById('neon-action')!.textContent=visited?'查看纪念卡':'从起点出发';
  stops.forEach((el,i)=>{
    el.setAttribute('aria-pressed',String(i===index));
    el.dataset.visited=String(i<=reached);
    el.dataset.sealed=String(hasSeal(el));
    el.setAttribute('aria-label',el.dataset.stop+'，'+(i<=reached?'已收录':'未抵达')+(hasSeal(el)?'，已获无伤金印':''));
  });
  card.dispatchEvent(new Event('neon:trip'));
}
stops.forEach((el,i)=>el.onclick=()=>showStop(i));
function records(){
  if(!daily)return;
  refreshReturn();
  // Read each copy once, then apply the same per-field maximum as the game.
  const copies:Record<string,number>[]=[];
  const entries:unknown[]=[];
  for(const slot of ['neon-overpass-1','neon-overpass-1-backup']){
    try{
      const data=JSON.parse(localStorage.getItem(slot)||'{}');
      if(!data||typeof data!=='object'||Array.isArray(data))continue;
      // The game stops merging at a future schema, including when its
      // backup would otherwise contain a valid record.
      if(data.schema!==undefined&&(data.schema!==1||data.format!=='neon-overpass'))break;
      copies.push(data);
      entries.push(data.tour);
    }catch{}
  }
  // Never combine the best individual sectors into a fictional lap.
  // The optional gallery uses the game's validator on these two candidates.
  if(card)card.lapEntries=entries;
  function best(key:string){
    let value=0;
    for(const data of copies){
      if(key==='bestOrbitStars'&&![0,2,3].includes(data[key]))continue;
      if(Number.isSafeInteger(data[key])&&data[key]<=1e12)value=Math.max(value,data[key]);
    }
    return value;
  }
  scores={bestOrbitStars:best('bestOrbitStars'),bestTime:best('bestTime'),bestMeters:best('bestMeters'),bestBoxes:best('bestBoxes')};
  for(const item of document.querySelectorAll<HTMLElement>('[data-score]')){
    const key=item.dataset.score!;
    scores[key]=best(key);
    item.textContent=scores[key].toLocaleString('zh-CN');
  }
  if(stops.length){
    let furthest=0;
    stops.forEach((item,i)=>{
      const key=item.dataset.record!;
      scores[key]=best(key);
      scores[item.dataset.seal!]=best(item.dataset.seal!);
      if(scores.bestTime>=Number(item.dataset.arrival))furthest=i;
    });
    const total=stops.filter(hasSeal).length,streak=best('bestClean');
    const done=total===stops.length;
    document.getElementById('neon-seal-count')!.textContent='金印 '+total+' / '+stops.length+(done?' · 已解锁':'');
    const next=stops.find(el=>!hasSeal(el))?.dataset.stop;
    document.getElementById('neon-seal-tip')!.textContent=done?
      '五站金印齐全，可在车库选用黑金涂装。'+(streak?'最长无伤连胜 '+streak+' 段。':''):
      (total?'下一枚在'+next+'。':'')+'从进站到击破守卫不扣血，集齐五站金印解锁涂装。';
    const changed=furthest!==reached;
    reached=furthest;
    document.getElementById('neon-count')!.textContent='本机已收录 '+(reached+1)+' / '+stops.length;
    showStop(changed?reached:selected);
  }
  for(const badge of document.querySelectorAll<HTMLElement>('[data-badge]')){
    const value=scores[badge.dataset.badge!],target=Number(badge.dataset.target);
    badge.classList.toggle('earned',value>=target);
    badge.querySelector('small')!.textContent=value>=target?'已解锁':value+'/'+target;
  }
}
let launcher=play;
const background=new Set<HTMLElement>();
function start(trigger=play){
  if(stage.querySelector('iframe'))return;
  launcher=trigger;
  if(exitNote)exitNote.hidden=true;
  for(const el of document.querySelectorAll<HTMLElement>('body > header,body > footer,[data-game] > :not(#stage)')){
    if(!el.inert){el.inert=true;background.add(el)}
  }
  const frame=document.createElement('iframe');
  frame.src=trigger===daily?href+'#daily':trigger===resumeLink?href+'#resume':trigger===card?card.href:trigger===tour?href+'#tour':href;
  frame.title=document.querySelector('h1')!.textContent!;
  frame.allowFullscreen=true;
  frame.onload=()=>{
    if(!frame.isConnected)return;
    try{localStorage.setItem('bubu:recent:'+href,String(Date.now()))}catch{}
    frame.focus();
  };
  stage.classList.add('running');
  controls.hidden=false;
  stage.append(frame);
  quit.focus({preventScroll:true});
}
play.onclick=e=>{e.preventDefault();start()};
if(resumeLink)resumeLink.onclick=e=>{e.preventDefault();refreshReturn();if(resumePanel&&!resumePanel.hidden)start(resumeLink);else play.focus()};
if(daily)daily.onclick=e=>{e.preventDefault();start(daily)};
if(tour)tour.onclick=e=>{e.preventDefault();if(!tour.hidden)start(tour)};
if(card)card.onclick=e=>{e.preventDefault();start(card)};
full.hidden=!document.fullscreenEnabled;
full.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else {
      await stage.requestFullscreen();
      if(!daily&&!lunar)await orientation?.lock?.('landscape').catch(()=>{});
    }
  }catch{full.hidden=true}
  stage.querySelector('iframe')?.focus();
};
document.addEventListener('fullscreenchange',()=>{
  if(!daily&&!lunar&&!document.fullscreenElement)orientation?.unlock?.();
});
function canClose(frame:HTMLIFrameElement){
  if(!daily||!frame.contentWindow)return true;
  const reply={status:''};
  try{
    frame.contentWindow.dispatchEvent(new CustomEvent('neon:before-exit',{detail:reply}));
  }catch{reply.status='failed'}
  const warning=reply.status==='daily'?'退出后本次每日挑战无法续玩。':
    reply.status==='conflict'?'其他窗口已更新进度，本局未覆盖该存档。':
    reply.status==='failed'?'暂存失败，退出会丢失未保存的进度。':'';
  if(warning&&!confirm(warning+'确定退出游戏吗？')){
    frame.focus();
    return false;
  }
  if(exitNote)exitNote.hidden=reply.status!=='saved';
  return true;
}
quit.onclick=()=>{
  const frame=stage.querySelector('iframe');
  if(frame&&!canClose(frame))return;
  if(lunar)frame?.contentWindow?.dispatchEvent(new Event('lunar:exit'));
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  frame?.remove();
  stage.classList.remove('running');
  controls.hidden=true;
  for(const el of background)el.inert=false;
  background.clear();
  records();
  if(launcher===resumeLink&&resumePanel?.hidden)play.focus();
  else launcher.focus();
};
addEventListener('storage',e=>{
  if(exitNote&&(e.key===null||(e.key===runSlot&&!e.newValue)))exitNote.hidden=true;
  if(e.key===runSlot||e.key===runSlot+'-previous')refreshReturn();
  if(e.key===null||e.key==='neon-overpass-1'||e.key==='neon-overpass-1-backup')records();
});
addEventListener('pageshow',records);
records();
if(new URLSearchParams(location.search).has('play')){
  history.replaceState(null,'',location.pathname);
  start();
}

if(!card)document.getElementById('poster')!.onclick=async()=>{
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=900;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#100c24';
  ctx.fillRect(0,0,1080,900);
  const cover=stage.querySelector('img')!;
  if(new URL(cover.src).origin===location.origin){
    try{await cover.decode();ctx.drawImage(cover,0,0,1080,608)}catch{}
  }
  const title=document.querySelector('h1')!.textContent!;
  const score=document.querySelector('[data-score="record"]')?.textContent;
  ctx.fillStyle='#ffdc36';ctx.font='bold 54px sans-serif';
  ctx.fillText(title,48,696,984);
  ctx.fillStyle='white';ctx.font='bold 36px sans-serif';
  ctx.fillText('不卜 · 游乐场'+(score?'   /   最高分 '+score:''),48,773,984);
  ctx.font='28px monospace';
  ctx.fillText('kuku940.github.io'+decodeURI(location.pathname),48,845,984);
  canvas.toBlob(async blob=>{
    if(!blob)return;
    const file=new File([blob],title+'.png',{type:'image/png'});
    if(navigator.canShare?.({files:[file]})){
      try{await navigator.share({files:[file],title});return}
      catch(error){if((error as Error).name==='AbortError')return}
    }
    const a=document.createElement('a');
    a.href=URL.createObjectURL(file);
    a.download=file.name;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
};
