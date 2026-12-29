import {toys} from './catalog';
import {Universe,type Point} from './universe';
import {turn,circle} from './paint';
import {pines,sky} from './sky';
import {aurora,curtain,reflect} from './lake';
import {Skywriting,wishText} from './wish';
import type {Kind} from './orbits';
import {createLens} from './horizon';
import {registry,seedFrom} from './registry';
import {postcard} from './postcard';

export function mount(root:HTMLElement){
  const toy=toys.find(t=>t.id===root.dataset.toy)!;
  const world=new Universe(toy.id);
  if(toy.id==='galaxy')world.originSeed=seedFrom(location.hash);
  const canvas=root.querySelector('canvas')!;
  const backdrop=document.createElement('canvas');
  const c=canvas.getContext('2d',{alpha:false})!;
  const stars=backdrop.getContext('2d',{alpha:false})!;
  const button=(id:string)=>root.querySelector<HTMLButtonElement>('#'+id)!;
  const toggle=button('toggle'),again=button('again'),special=button('special');
  const follow=root.querySelector<HTMLAnchorElement>('#follow');
  const score=root.querySelector('#score')!;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const quiet=()=>reduced.matches||document.documentElement.dataset.motion==='off';
  let waiting=toy.id!=='galaxy'||quiet();
  let paused=waiting,raf=0,previous=0,scale=1,started=false;
  let pointer:number|null=null,start:Point|undefined,keyboard=false;
  let pressed=0,painting=false;
  let cursor={x:100,y:-60};
  const isHole=toy.id==='black-hole',isDust=toy.id==='particles';
  const veil=isDust?curtain():null;
  const mirror=isDust?document.createElement('canvas').getContext('2d')!:null;
  const trees=isDust?document.createElement('canvas').getContext('2d')!:null;
  if(mirror){mirror.canvas.width=640;mirror.canvas.height=340}
  let message:Skywriting|undefined;
  const seek=root.querySelector<HTMLInputElement>('#history');
  const stamp=root.querySelector<HTMLOutputElement>('#stamp');
  let seeking=false;
  if(isHole){
    if(!(navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData)world.lens=createLens();
    root.dataset.renderer=world.lens?'gpu':'canvas';
  }
  let reverse:{from:number,to:number,elapsed:number}|undefined;
  const rewind=button('rewind');
  if(isHole)rewind.onclick=()=>{
    if(reverse||!world.history.length)return;
    pause(true);
    const from=seeking?Number(seek!.value):world.history.length-1;
    seeking=false;
    reverse={from,to:Math.max(0,from-56),elapsed:0};
    root.dataset.rewinding='true';
    schedule();
  };
  function endReverse(){
    reverse=undefined;
    delete root.dataset.rewinding;
    if(isHole)rewind.disabled=world.history.length<2;
  }
  const player=root.querySelector<HTMLElement>('.player')!;
  const wide=button('wide');
  const status=root.querySelector<HTMLElement>('#capture')!;
  let hideStatus=0;
  function notice(text:string){
    status.textContent=text;
    status.hidden=false;
    clearTimeout(hideStatus);
    hideStatus=window.setTimeout(()=>status.hidden=true,1900);
  }
  if(seek){
    seek.oninput=()=>{
      pause(true);endReverse();seeking=true;
      world.restore(Number(seek.value));render();
    };
  }
  const choices=root.querySelectorAll<HTMLButtonElement>('[data-body]');
  choices.forEach(b=>b.onclick=()=>{
    world.kind=b.dataset.body as Kind;
    choices.forEach(other=>other.setAttribute('aria-pressed',String(other===b)));
  });
  const tilt=root.querySelector<HTMLInputElement>('#tilt');
  if(tilt)tilt.oninput=()=>{
    world.view=Number(tilt.value)/100;
    tilt.style.setProperty('--progress',tilt.value+'%');render();
  };
  const words=root.querySelector<HTMLInputElement>('#words');
  function showWish(text:string){
    world.dust.reset(world.w,world.h,false);
    message=new Skywriting(text);
    root.dataset.wish=text;
    if(quiet()){
      recordVisit();
      waiting=false;
      message.step(2.78,world.dust,world.w,world.h);
      world.dust.step(.72);
      pause(true);
    }else interact();
    render();
  }
  if(words){
    button('postcard').onclick=()=>{
      const text=wishText(words.value)||'今夜好梦';
      download(postcard(text,world.dust.palette),'湖畔来信','已生成烟花明信片');
    };
    words.form!.onsubmit=e=>{
      e.preventDefault();
      words.value=wishText(words.value)||'万事胜意';
      showWish(words.value);
      words.blur();
    };
    button('share').onclick=async()=>{
      words.value=wishText(words.value)||'万事胜意';
      const link=new URL(location.pathname,location.origin);
      link.hash=new URLSearchParams({wish:words.value}).toString();
      try{
        await navigator.clipboard.writeText(link.href);
        notice('已复制，打开链接就能看烟花');
      }catch{window.prompt('复制烟花链接',link.href)}
    };
  }
  function immersive(show:boolean){
    player.classList.toggle('expanded',show);
    wide.setAttribute('aria-pressed',String(show));
    wide.title=show?'退出沉浸模式':'沉浸模式';
    wide.setAttribute('aria-label',wide.title);
    for(const element of document.querySelectorAll<HTMLElement>('body > header,body > footer,.toy > :not(.player)')){
      element.inert=show;
    }
    resize();
    wide.focus({preventScroll:true});
  }
  wide.onclick=()=>immersive(!player.classList.contains('expanded'));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('dialog[open]')&&player.classList.contains('expanded'))immersive(false);
  });
  function download(source:HTMLCanvasElement,name:string,success:string){
    source.toBlob(blob=>{
      if(blob){
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);
        link.download=name+'-'+Date.now()+'.png';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      }
      notice(blob?success:'生成失败，请再试一次');
    });
  }
  button('photo').onclick=()=>{
    // toBlob takes a snapshot synchronously. Export at the original pixel ratio.
    const level=world.detail;
    try{
      if(level){world.detail=0;resize(true)}
      download(canvas,toy.name,'已生成星空照片');
    }finally{
      if(level){world.detail=level;resize(true)}
    }
  };
  let width=0,height=0;
  function resize(force=false){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min([2,1.25,.85][world.detail],devicePixelRatio,Math.sqrt([3200000,970000,390000][world.detail]/(w*h)));
    if(!force&&started&&width===w&&height===h&&canvas.width===Math.round(w*ratio)&&canvas.height===Math.round(h*ratio))return;
    backdrop.width=canvas.width=Math.round(w*ratio);
    backdrop.height=canvas.height=Math.round(h*ratio);
    scale=Math.min(canvas.width,canvas.height)/480;
    // Keep simulation coordinates stable when only raster resolution changes.
    if(width!==w||height!==h){
      width=w;height=h;
      const unit=Math.min(w,h)/480;
      world.resize(w/2/unit,h/2/unit);
    }
    cursor=world.limit(cursor);
    stars.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    sky(stars,world.w,world.h,toy.id);
    if(trees){
      trees.canvas.width=canvas.width;trees.canvas.height=Math.ceil(140*scale);
      trees.setTransform(scale,0,0,scale,canvas.width/2,trees.canvas.height-canvas.height/2);
      pines(trees,world.w,world.h);
    }
    world.lens?.upload(backdrop,world.w,world.h);
    if(!started){world.reset(true);started=true}
    render();
  }
  function guide(){
    if(keyboard){
      c.strokeStyle='#fff';c.lineWidth=1.6;
      c.beginPath();c.arc(cursor.x,cursor.y,14,0,turn);c.stroke();
      circle(c,cursor.x,cursor.y,2,'#ffffff');
    }
    if(!start||toy.id!=='galaxy')return;
    world.preview(c,start,cursor);
  }
  function render(){
    c.resetTransform();c.drawImage(backdrop,0,0);
    c.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    if(veil)aurora(c,world.w,world.h,world.time,veil);
    world.draw(c,isDust&&start&&!painting?cursor:undefined,Math.min(1,(world.time-pressed)/.55));
    if(mirror){
      message?.draw(c,world.w,world.h,world.detail);
      reflect(c,world.h,world.time,mirror,world.detail);
      c.save();c.resetTransform();c.drawImage(trees!.canvas,0,canvas.height-trees!.canvas.height);c.restore();
    }
    guide();
    if(score.textContent!==world.label)score.textContent=world.label;
    if(root.dataset.count!==String(world.count))root.dataset.count=String(world.count);
    const show=world.finished&&world.finale>1.18;
    if(again.hidden===show){
      again.hidden=!show;
      if(follow){
        follow.hidden=!show;
        follow.href='/play/galaxy/#seed='+world.seed;
      }
    }
    if(isHole){
      const max=String(world.history.length-1);
      const disabled=world.history.length<2||!!reverse;
      if(seek!.max!==max)seek!.max=max;
      if(seek!.disabled!==disabled)seek!.disabled=disabled;
      if(!seeking&&seek!.value!==max)seek!.value=max;
      const progress=(Number(seek!.value)/Math.max(1,Number(max))*100)+'%';
      if(seek!.style.getPropertyValue('--progress')!==progress)seek!.style.setProperty('--progress',progress);
      const time=(world.history.at(-1)?.time??0);
      const labelTime=(seeking||reverse?world.time:time).toFixed(1)+' s';
      if(stamp!.value!==labelTime)stamp!.value=labelTime;
      const locked=disabled||(seeking&&seek!.value==='0');
      if(rewind.disabled!==locked)rewind.disabled=locked;
      const label=special.querySelector('span')!;
      const text=show?'重放星爆':'引力爆发';
      if(label.textContent!==text)label.textContent=text;
    }
    schedule();
  }
  let visible=true;
  function blocked(){
    return !visible||document.hidden||document.documentElement.hasAttribute('data-modal');
  }
  function schedule(aimChanged=false){
    // Aiming freezes orbital time. Draw only the latest pointer position per frame.
    if(start&&toy.id==='galaxy'&&!aimChanged)return;
    const idle=isDust&&!world.dust.count&&!start&&!message;
    if(!raf&&(!paused||reverse)&&!idle&&!blocked())raf=requestAnimationFrame(frame);
    else if(idle)previous=0;
  }
  let carry=0,slow=0,fast=0;
  // Ignore isolated hitches. Step down quickly under sustained load and
  // require several seconds of headroom to raise resolution again.
  function adapt(gap:number){
    if(gap<=0||gap>500)return false;
    slow=gap>26?slow+(gap>60?2:1):Math.max(0,slow-1);
    fast=gap<20?fast+gap:0;
    const overloaded=isDust&&world.dust.blooms.length>=5&&slow>=4&&gap>60;
    const change=overloaded?2-world.detail:slow>=6&&world.detail<2?1:fast>4800&&world.detail>0?-1:0;
    if(!change)return false;
    world.detail+=change;slow=fast=0;world.aimKey='';
    previous=0;resize();schedule();
    return true;
  }
  function frame(now:number){
    raf=0;
    if(blocked())return;
    // Rewind uses the same visible time as forward play, including after a tab switch.
    if(reverse){
      if(previous)reverse.elapsed+=Math.max(0,now-previous);
      previous=now;
      const {from,to,elapsed}=reverse;
      const t=quiet()?1:Math.min(1,elapsed/720);
      world.restore(Math.round(from+(to-from)*t*(2-t)));
      if(t===1){world.history.length=to+1;endReverse()}
      render();
      return;
    }
    if(paused)return;
    if(start&&toy.id==='galaxy'){previous=0;render();return}
    if(previous&&adapt(now-previous))return;
    const dt=previous?Math.min(.05,(now-previous)/1000):1/60;
    previous=now;
    const before=world.mergers;
    carry+=dt;
    while(carry>=1/120){
      const step=1/120;world.step(step);carry-=step;
      message?.step(step,world.dust,world.w,world.h);
      if(message&&message.age>6.4)message=undefined;
    }
    if(world.mergers>before){
      root.dataset.mergers=String(world.mergers);notice('两颗星融合了');
    }
    render();
  }
  function pause(value:boolean){
    paused=value;
    carry=0;
    if(!value)waiting=false;
    previous=0;
    toggle.dataset.paused=String(paused);
    toggle.querySelector('span')!.textContent=waiting?'开始':paused?'继续':'暂停';
    if(paused&&!reverse){cancelAnimationFrame(raf);raf=0}
    else schedule();
  }
  function interact(){
    if(seek&&seeking){
      world.history.length=Number(seek.value)+1;
      seeking=false;
    }
    if(paused)pause(false);
    recordVisit();
  }
  function recordVisit(){
    if(root.dataset.played)return;
    root.dataset.played='true';
    try{localStorage.setItem('bubu:recent:'+location.pathname,String(Date.now()))}catch{}
  }
  function reset(){
    endReverse();seeking=false;
    message=undefined;delete root.dataset.wish;delete root.dataset.mergers;
    start=undefined;pointer=null;keyboard=false;
    if(isHole||isDust){waiting=true;pause(true)}
    world.reset();
    cursor=isHole?{x:0,y:0}:{x:100,y:-60};
    render();
  }
  function extra(){
    if(reverse)return;
    if(isHole){
      if(world.finished){
        if(!again.hidden)world.finale=0;
        interact();
      }else{
        interact();world.pulse=.68;
      }
    }else if(isDust){
      world.dust.palette=(world.dust.palette+1)%3;
      score.textContent=world.label;
      interact();world.dust.fire({x:0,y:0});
      schedule();return;
    }else{
      world.trails=!world.trails;
      special.querySelector('span')!.textContent=world.trails?'隐藏轨迹':'显示轨迹';
    }
    render();
  }
  function point(e:PointerEvent){
    const rect=canvas.getBoundingClientRect();
    return world.limit({x:(e.clientX-rect.left)/rect.width*world.w*2-world.w,y:(e.clientY-rect.top)/rect.height*world.h*2-world.h});
  }
  let wasPaused=false;
  const pick=toy.id==='galaxy'?registry(root,world,()=>{
    const resume=!(pointer===null?paused:wasPaused);
    pause(true);
    return ()=>{if(resume&&!quiet())pause(false)};
  },render,notice):undefined;
  canvas.onpointerdown=e=>{
    if(reverse||pointer!==null||e.button!==0||world.finished)return;
    pointer=e.pointerId;canvas.setPointerCapture(pointer);
    keyboard=false;
    if(waiting&&isDust)world.dust.reset(world.w,world.h,false);
    world.aimKey='';
    wasPaused=paused;
    interact();
    start=cursor=point(e);
    if(isHole)world.target=world.limit(cursor,22);
    if(isDust){pressed=world.time;painting=false;schedule();return}
    render();
  };
  canvas.onpointermove=e=>{
    if(pointer!==e.pointerId)return;
    cursor=point(e);
    if(isHole)world.target=world.limit(cursor,22);
    if(isDust){
      if(!painting&&start&&Math.hypot(cursor.x-start.x,cursor.y-start.y)>9){
        world.dust.stroke(start,true);painting=true;
      }
      if(painting)world.dust.stroke(cursor);
    }
    if(pick)schedule(true);
    else if(!raf)render();
  };
  canvas.onpointerup=e=>{
    if(pointer!==e.pointerId||!start)return;
    if(pick){
      const end=point(e);
      if(Math.hypot(start.x-end.x,start.y-end.y)>7||!pick(start))world.launch(start,end);
    }
    if(isDust){
      const cat=world.time-pressed>=.55;
      const center=cat&&!painting?world.limit(cursor,140):cursor;
      world.dust.fire(center,painting?55:105,cat&&!painting);
    }
    pointer=null;start=undefined;
    if(isDust&&!paused)schedule();else render();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(e.pointerId===pointer){start=undefined;pointer=null;render()}
  };
  canvas.onkeydown=e=>{
    if(reverse||e.altKey||e.metaKey||e.ctrlKey||pointer!==null)return;
    const moves:Record<string,number[]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if(e.key===' '){
      e.preventDefault();
      if(!e.repeat)toggle.click();
      return;
    }
    if(!moves[e.key]&&e.key!=='Enter')return;
    e.preventDefault();
    keyboard=!isHole;
    if(world.finished)reset();
    interact();
    if(e.key==='Enter'){
      if(isHole)extra();
      else if(isDust)world.dust.fire(cursor,100,e.shiftKey);
      else world.launch(cursor);
    }else{
      const [dx,dy]=moves[e.key],from=isHole?world.target:cursor;
      cursor=world.limit({x:from.x+dx*18,y:from.y+dy*18},18);
      if(isHole)world.target=cursor;
    }
    render();
  };
  canvas.onblur=()=>{keyboard=false;render()};
  special.onclick=extra;
  toggle.onclick=()=>{
    if(reverse)return;
    if(paused){
      interact();
      if(isDust&&!world.dust.count){world.dust.fire({x:0,y:0});render()}
    }else pause(true);
  };
  button('restart').onclick=reset;
  again.onclick=()=>{reset();canvas.focus({preventScroll:true})};
  function resume(){
    previous=slow=fast=0;
    if(blocked()){
      cancelAnimationFrame(raf);raf=0;
      if(pointer!==null){
        if(canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);
        start=undefined;pointer=null;
      }
    }
    else schedule();
  }
  document.addEventListener('visibilitychange',resume);
  new MutationObserver(resume).observe(document.documentElement,{attributes:true,attributeFilter:['data-modal']});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(canvas);
  const checkMotion=()=>{if(quiet())pause(true)};
  reduced.addEventListener('change',checkMotion);
  new MutationObserver(checkMotion).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  new ResizeObserver(()=>resize()).observe(canvas);
  pause(paused);
  resize();
  if(pick&&location.hash==='#saved'&&!button('my-stars').hidden)button('my-stars').click();
  if(words){
    const receive=()=>{
      const text=wishText(new URLSearchParams(location.hash.slice(1)).get('wish')||'');
      if(text){words.value=text;showWish(text)}
    };
    addEventListener('hashchange',receive);
    receive();
  }
}
