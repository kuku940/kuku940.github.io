const stage=document.getElementById('stage')!;
const href=document.querySelector<HTMLElement>('[data-game]')!.dataset.game!;
const controls=document.getElementById('controls')!;
const play=document.getElementById('play')!;
const daily=document.getElementById('daily');
const full=document.getElementById('full')!;
const quit=document.getElementById('quit')!;
const orientation=screen.orientation as ScreenOrientation & {lock?:(mode:string)=>Promise<void>};

function records(){
  if(!daily)return;
  const scores:Record<string,number>={};
  for(const item of document.querySelectorAll<HTMLElement>('[data-score]')){
    const key=item.dataset.score!;
    let best=0;
    for(const slot of ['neon-overpass-1','neon-overpass-1-backup']){
      try {
        const data=JSON.parse(localStorage.getItem(slot)||'{}');
        if(data.schema!==undefined&&(data.schema!==1||data.format!=='neon-overpass'))continue;
        if(Number.isSafeInteger(data[key])&&data[key]<=1e12)best=Math.max(best,data[key]);
      }catch{}
    }
    scores[key]=best;
    item.textContent=best.toLocaleString();
  }
  for(const badge of document.querySelectorAll<HTMLElement>('[data-badge]')){
    const value=scores[badge.dataset.badge!],target=Number(badge.dataset.target);
    badge.classList.toggle('earned',value>=target);
    badge.querySelector('small')!.textContent=value>=target?'已解锁':value+'/'+target;
  }
}
let launcher=play;
const background=new Set<HTMLElement>();
function start(challenge=false){
  if(stage.querySelector('iframe'))return;
  launcher=challenge&&daily?daily:play;
  for(const el of document.querySelectorAll<HTMLElement>('body > header,body > footer,[data-game] > :not(#stage)')){
    if(!el.inert){el.inert=true;background.add(el)}
  }
  const frame=document.createElement('iframe');
  frame.src=href+(challenge?'#daily':'');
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
if(daily)daily.onclick=e=>{e.preventDefault();start(true)};
full.hidden=!document.fullscreenEnabled;
full.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else {
      await stage.requestFullscreen();
      if(!daily)await orientation?.lock?.('landscape').catch(()=>{});
    }
  }catch{full.hidden=true}
  stage.querySelector('iframe')?.focus();
};
document.addEventListener('fullscreenchange',()=>{
  if(!daily&&!document.fullscreenElement)orientation?.unlock?.();
});
quit.onclick=()=>{
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  stage.querySelector('iframe')?.remove();
  stage.classList.remove('running');
  controls.hidden=true;
  for(const el of background)el.inert=false;
  background.clear();
  launcher.focus();
  records();
};
addEventListener('storage',records);
addEventListener('pageshow',records);
records();
if(new URLSearchParams(location.search).has('play')){
  history.replaceState(null,'',location.pathname);
  start();
}

document.getElementById('poster')!.onclick=async()=>{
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
