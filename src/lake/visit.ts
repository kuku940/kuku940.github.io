import {camera,draw,landscape} from './view';
import {span} from './brush';
import {studio} from './studio';
import {Magic} from './magic';
import type {Artwork} from './pigments';

const canvas=document.querySelector<HTMLCanvasElement>('#lake')!;
const guide=document.querySelector<HTMLElement>('.guide')!;
const motion=document.querySelector<HTMLButtonElement>('#motion')!;
const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-view]'));
const action=document.querySelector<HTMLButtonElement>('#action')!;
const note=document.querySelector<HTMLElement>('#response')!;
const shutter=document.querySelector<HTMLButtonElement>('#shutter')!;
const warning=document.querySelector<HTMLElement>('#camera-warning')!;
const dialog=document.querySelector<HTMLDialogElement>('#studio')!;
const starmaker=document.querySelector<HTMLButtonElement>('#starmaker')!;
const observatory=document.querySelector<HTMLDialogElement>('#observatory')!;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function launch(c:CanvasRenderingContext2D){
  const layers=landscape(),magic=new Magic();
  const covered=()=>dialog.open||observatory.open;
  const parcel=document.querySelector<HTMLElement>('#parcel')!;
  let showDrawing:((work?:Artwork)=>void)|undefined;
  let delivery=0;
  let hung='';
  const showPhoto=studio(dialog,()=>{
    sync();
    shutter.focus({preventScroll:true});
  });
  let x=0,t=0,last=0,frame=0,paused=false,selected=-1;
  let ready=false,caption='';
  const label=action.querySelector('span')!;
  let travel:{from:number,to:number,start:number,ms:number}|null=null;
  let drag:{id:number,x:number,y:number,origin:number,moved:boolean}|null=null;
  const limit=(n:number)=>Math.max(-1,Math.min(1,n));
  function render(){
    draw(c,layers,x,t,magic);
    const next=Math.round((travel?.to??x)+1);
    const text=magic.label(next,t);
    if(caption!==text)label.textContent=caption=text;
    if(selected!==next){
      selected=next;
      note.textContent='';
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    }
  }
  function step(now:number){
    frame=0;
    if(covered()||document.hidden)return;
    const moving=!!travel;
    if(travel){
      const p=Math.min(1,Math.max(0,(now-travel.start)/travel.ms));
      x=travel.from+(travel.to-travel.from)*p*p*(3-2*p);
      if(p>=1)travel=null;
    }
    if(moving||paused||now-last>=1000/30-1){
      if(!paused)t+=Math.min(.08,(now-last)/1000);
      last=now;
      render();
    }
    if(!paused||travel)frame=requestAnimationFrame(step);
  }
  function sync(){
    cancelAnimationFrame(frame);
    frame=0;
    if(!ready||covered()||document.hidden)return;
    motion.toggleAttribute('data-still',paused);
    motion.setAttribute('aria-label',paused?'播放动效':'暂停动效');
    last=performance.now();
    render();
    if(!paused||travel)frame=requestAnimationFrame(step);
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const d=Math.min(devicePixelRatio,2,Math.sqrt(2300000/(w*h)));
    const nextW=Math.round(w*d),nextH=Math.round(h*d);
    if(ready&&nextW===canvas.width&&nextH===canvas.height)return;
    ready=true;
    canvas.width=nextW;canvas.height=nextH;
    sync();
  }
  function go(value:number){
    drag=null;
    const to=limit(value);
    if(paused||reduced.matches||Math.abs(to-x)<.001){
      x=to;travel=null;
    }else travel={from:x,to,start:performance.now(),ms:420+Math.abs(to-x)*450};
    sync();
  }
  function closeGift(){
    parcel.hidden=true;
    canvas.inert=false;
  }
  function leave(){
    delivery++;
    warning.hidden=true;
    closeGift();
    history.replaceState(history.state,'','#dome');
    action.focus({preventScroll:true});
    sync();
  }
  async function load(){
    const current=++delivery;
    closeGift();
    warning.hidden=true;
    if(location.hash==='#letter'||location.hash.startsWith('#sky=')){
      const hash=location.hash;
      try{
        const {deliver}=await import('./parcel');
        if(current!==delivery||location.hash!==hash||covered())return;
        if(deliver(parcel,hash,{
          hang(work){
            magic.hang(work,t,paused);
            parcel.setAttribute('aria-label','收到的星座，'+(work.name||'未命名星座'));
            sync();
          },
          leave,
          edit:work=>openDrawing(work)
        })){
          canvas.inert=true;
          drag=null;travel=null;x=-1;
          sync();
          return;
        }
      }catch{
        if(current!==delivery||location.hash!==hash)return;
        closeGift();
      }
      warning.textContent='这封星湖来信没能打开，试试完整的链接。';
      warning.hidden=false;
    }
    const id=location.hash.slice(1);
    const index=buttons.findIndex(b=>b.dataset.view===id);
    x=index<0?0:index-1;
    travel=null;sync();
    if(id==='draw')starmaker.click();
  }
  function preference(){
    paused=reduced.matches;
    try{paused=paused||localStorage.getItem('bubu-motion')==='off'}catch{}
    if(paused&&travel){x=travel.to;travel=null}
    sync();
  }
  function choose(index:number){
    history.replaceState(history.state,'','#'+buttons[index].dataset.view);
    go(index-1);
  }
  for(const [i,b] of buttons.entries())b.onclick=()=>choose(i);
  function activate(){
    if(travel){x=travel.to;travel=null;render()}
    const view=camera(canvas.width,canvas.height,x);
    note.textContent=magic.act(selected,view.x,view.w,t,paused,x);
    render();
  }
  action.onclick=activate;
  starmaker.onclick=()=>openDrawing();
  async function openDrawing(gift?:Artwork){
    if(covered()||document.querySelector('#take-gift[aria-busy],#starmaker[aria-busy]'))return;
    const request=delivery,hash=location.hash;
    const stale=()=>request!==delivery||hash!==location.hash||covered();
    const trigger=gift?parcel.querySelector<HTMLButtonElement>('#take-gift')!:starmaker;
    trigger.setAttribute('aria-busy','true');
    warning.hidden=true;
    try{
      if(!showDrawing){
        const {observatory:desk}=await import('./observatory');
        showDrawing=desk(observatory,work=>{
          travel=null;x=-1;hung=work.name?'「'+work.name+'」':'你的星座';
          magic.hang(work,t,paused);
          history.replaceState(history.state,'','#dome');
        });
      }
      // A gift remains open and shareable until the editor actually loads.
      if(stale())return;
      hung='';drag=null;note.textContent='';
      warning.hidden=true;
      showDrawing(gift);
      if(gift)leave();
      else sync();
    }catch{
      if(request!==delivery||hash!==location.hash)return;
      if(observatory.open)observatory.close();
      warning.textContent=gift?'画室暂时没打开。来信还在，联网后可刷新重试。':'画室没能打开，请稍后再试。';
      warning.hidden=false;
    }finally{
      trigger.removeAttribute('aria-busy');
    }
  };
  observatory.addEventListener('close',()=>{
    if(observatory.open)return;
    if(location.hash==='#draw')history.replaceState(history.state,'','#camp');
    sync();
    if(hung)note.textContent=hung+'挂上了夜空。可以拍照留念。';
    (hung?action:starmaker).focus({preventScroll:true});
  });
  shutter.onclick=()=>{
    if(covered())return;
    warning.hidden=true;
    drag=null;
    cancelAnimationFrame(frame);frame=0;
    const finish=travel?.to;
    travel=null;
    try{
      showPhoto({
        source:canvas,place:buttons[Math.round(x+1)].textContent!.trim(),
        paint:ctx=>draw(ctx,layers,x,t,magic)
      });
    }catch{
      if(dialog.open)dialog.close();
      warning.textContent='没能拍下这张照片，请稍后再试。';
      warning.hidden=false;
    }finally{
      if(finish!==undefined)x=finish;
      sync();
    }
  };
  motion.onclick=()=>{
    paused=!paused;
    if(paused&&travel){x=travel.to;travel=null}
    sync();
  };
  canvas.onpointerdown=e=>{
    warning.hidden=true;
    if(drag||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    travel=null;drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:x,moved:false};
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    drag.moved=true;
    const visible=camera(canvas.clientWidth,canvas.clientHeight,x);
    x=limit(drag.origin+(drag.x-e.clientX)/(span*visible.scale));
    if(!frame)frame=requestAnimationFrame(step);
  };
  canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId||drag.moved)return;
    const box=canvas.getBoundingClientRect();
    const view=camera(box.width,box.height,x);
    magic.touch(view.x+(e.clientX-box.x-box.width/2)/view.scale,view.y+(e.clientY-box.y-box.height/2)/view.scale,t,paused);
    render();
  };
  canvas.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    drag=null;
    history.replaceState(history.state,'','#'+buttons[Math.round(x+1)].dataset.view);
    render();
  };
  window.addEventListener('keydown',e=>{
    if(covered()||e.altKey||e.ctrlKey||e.metaKey)return;
    if(!parcel.hidden){
      if(e.key==='Escape'){e.preventDefault();leave()}
      if(e.key.toLowerCase()==='s'&&parcel.hasAttribute('data-open')&&!e.repeat)shutter.click();
      return;
    }
    if(e.key.toLowerCase()==='d'&&!e.repeat){
      e.preventDefault();starmaker.click();return;
    }
    if(e.key.toLowerCase()==='s'&&!e.repeat){
      e.preventDefault();shutter.click();return;
    }
    if(e.code==='Space'&&(e.target===canvas||e.target===document.body)){
      e.preventDefault();
      if(!e.repeat)activate();
      return;
    }
    const keys={ArrowLeft:Math.ceil(x+.999)-1,ArrowRight:Math.floor(x+1.001)+1,Home:0,End:2};
    if(!Object.hasOwn(keys,e.key))return;
    e.preventDefault();
    const index=Math.min(2,Math.max(0,keys[e.key as keyof typeof keys]));
    choose(index);
    if(buttons.includes(e.target as HTMLButtonElement))buttons[index].focus();
  });
  addEventListener('hashchange',load);
  addEventListener('pageshow',e=>{if(e.persisted)sync()});
  addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0});
  addEventListener('storage',e=>{if(e.key==='bubu-motion'||!e.key)preference()});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',preference);
  new ResizeObserver(resize).observe(canvas);
  guide.hidden=motion.hidden=shutter.hidden=starmaker.hidden=false;
  preference();load();resize();
}
const context=canvas.getContext('2d',{alpha:false});
try{
  if(!context)throw Error('canvas unavailable');
  launch(context);
}catch{
  document.querySelector<HTMLElement>('#lake-fallback')!.hidden=false;
  canvas.hidden=true;
}
