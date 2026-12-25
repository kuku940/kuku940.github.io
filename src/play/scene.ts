import {toys} from './catalog';
import {Universe,type Point} from './universe';
import {turn,circle} from './paint';
import {sky} from './sky';

export function mount(root:HTMLElement){
  const toy=toys.find(t=>t.id===root.dataset.toy)!;
  const world=new Universe(toy.id);
  const canvas=root.querySelector('canvas')!;
  const backdrop=document.createElement('canvas');
  const c=canvas.getContext('2d',{alpha:false})!;
  const stars=backdrop.getContext('2d',{alpha:false})!;
  const button=(id:string)=>root.querySelector<HTMLButtonElement>('#'+id)!;
  const toggle=button('toggle'),again=button('again'),special=button('special');
  const score=root.querySelector('#score')!;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const quiet=()=>reduced.matches||document.documentElement.dataset.motion==='off';
  let waiting=toy.id!=='galaxy'||quiet();
  let paused=waiting,raf=0,previous=0,scale=1,started=false;
  let pointer:number|null=null,start:Point|undefined,keyboard=false;
  let pressed=0,painting=false;
  let cursor={x:100,y:-60};
  const isHole=toy.id==='black-hole',isDust=toy.id==='particles';
  const player=root.querySelector<HTMLElement>('.player')!;
  const wide=button('wide');
  const status=root.querySelector<HTMLElement>('#capture')!;
  let hideStatus=0;
  function immersive(show:boolean){
    player.classList.toggle('expanded',show);
    wide.setAttribute('aria-pressed',String(show));
    wide.title=show?'退出沉浸模式':'沉浸模式';
    for(const element of document.querySelectorAll<HTMLElement>('body > header,body > footer,.toy > :not(.player)')){
      element.inert=show;
    }
    resize();
    wide.focus({preventScroll:true});
  }
  wide.onclick=()=>immersive(!player.classList.contains('expanded'));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&player.classList.contains('expanded'))immersive(false);
  });
  button('photo').onclick=()=>{
    canvas.toBlob(blob=>{
      if(blob){
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);
        link.download=toy.name+'-'+Date.now()+'.png';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      }
      status.textContent=blob?'已生成星空照片':'生成失败，请再试一次';
      status.hidden=false;
      clearTimeout(hideStatus);
      hideStatus=window.setTimeout(()=>status.hidden=true,1700);
    });
  };
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(2,devicePixelRatio,Math.sqrt(3200000/(w*h)));
    if(started&&canvas.width===Math.round(w*ratio)&&canvas.height===Math.round(h*ratio))return;
    backdrop.width=canvas.width=Math.round(w*ratio);
    backdrop.height=canvas.height=Math.round(h*ratio);
    scale=Math.min(canvas.width,canvas.height)/480;
    world.resize(canvas.width/2/scale,canvas.height/2/scale);
    cursor=world.limit(cursor);
    stars.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    sky(stars,world.w,world.h,toy.id);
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
    world.draw(c,isDust&&start&&!painting?cursor:undefined,Math.min(1,(world.time-pressed)/.55));guide();
    if(score.textContent!==world.label)score.textContent=world.label;
    if(root.dataset.count!==String(world.count))root.dataset.count=String(world.count);
    const show=world.finished&&world.finale>1.18;
    if(again.hidden===show)again.hidden=!show;
    if(isHole){
      const label=special.querySelector('span')!;
      const text=show?'重放星爆':'引力爆发';
      if(label.textContent!==text)label.textContent=text;
    }
    schedule();
  }
  function schedule(){
    const idle=isDust&&!world.dust.count&&!start;
    if(!raf&&!paused&&!document.hidden&&!idle)raf=requestAnimationFrame(frame);
    else if(idle)previous=0;
  }
  function frame(now:number){
    raf=0;
    if(paused||document.hidden)return;
    let dt=previous?Math.min(.05,(now-previous)/1000):1/60;
    previous=now;
    while(dt>0){
      const step=Math.min(dt,1/120);world.step(step);dt-=step;
    }
    render();
  }
  function pause(value:boolean){
    paused=value;
    if(!value)waiting=false;
    previous=0;
    toggle.dataset.paused=String(paused);
    toggle.querySelector('span')!.textContent=waiting?'开始':paused?'继续':'暂停';
    if(paused){cancelAnimationFrame(raf);raf=0}
    else schedule();
  }
  function interact(){
    if(paused)pause(false);
    if(root.dataset.played)return;
    root.dataset.played='true';
    try{localStorage.setItem('bubu:recent:'+location.pathname,String(Date.now()))}catch{}
  }
  function reset(){
    start=undefined;pointer=null;keyboard=false;
    if(isHole||isDust){waiting=true;pause(true)}
    world.reset();
    cursor=isHole?{x:0,y:0}:{x:100,y:-60};
    render();
  }
  function extra(){
    if(isHole){
      if(world.finished){
        if(!again.hidden)world.finale=0;
        interact();
      }else{
        interact();world.pulse=.68;
      }
    }else if(isDust){
      world.dust.palette=(world.dust.palette+1)%3;
      interact();world.dust.fire({x:0,y:0});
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
  canvas.onpointerdown=e=>{
    if(pointer!==null||e.button!==0||world.finished)return;
    pointer=e.pointerId;canvas.setPointerCapture(pointer);
    keyboard=false;
    if(waiting&&isDust)world.dust.reset(world.w,world.h,false);
    interact();
    start=cursor=point(e);
    if(isHole)world.target=world.limit(cursor,22);
    if(isDust){pressed=world.time;painting=false}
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
    if(!raf)render();
  };
  canvas.onpointerup=e=>{
    if(pointer!==e.pointerId||!start)return;
    if(toy.id==='galaxy')world.launch(start,point(e));
    if(isDust){
      const cat=world.time-pressed>=.55;
      const center=cat&&!painting?world.limit(cursor,140):cursor;
      world.dust.fire(center,painting?55:105,cat&&!painting);
    }
    pointer=null;start=undefined;render();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(e.pointerId===pointer){start=undefined;pointer=null;render()}
  };
  canvas.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||pointer!==null)return;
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
    if(paused){
      interact();
      if(isDust&&!world.dust.count){world.dust.fire({x:0,y:0});render()}
    }else pause(true);
  };
  button('restart').onclick=reset;
  again.onclick=()=>{reset();canvas.focus({preventScroll:true})};
  document.addEventListener('visibilitychange',()=>{previous=0;schedule()});
  const checkMotion=()=>{if(quiet())pause(true)};
  reduced.addEventListener('change',checkMotion);
  new MutationObserver(checkMotion).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  new ResizeObserver(resize).observe(canvas);
  pause(paused);
  resize();
}
