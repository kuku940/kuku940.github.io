import {toys} from './catalog';
import {Universe,type Point} from './universe';
import {sky,turn,circle} from './paint';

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
  let cursor={x:100,y:-60};
  const isHole=toy.id==='black-hole',isDust=toy.id==='particles';
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(2,devicePixelRatio);
    backdrop.width=canvas.width=Math.round(w*ratio);
    backdrop.height=canvas.height=Math.round(h*ratio);
    scale=Math.min(canvas.width,canvas.height)/480;
    world.resize(canvas.width/2/scale,canvas.height/2/scale);
    stars.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    sky(stars,world.w,world.h,toy.color);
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
    const {vx,vy}=world.velocity(start,cursor);
    const x=start.x+vx*.75,y=start.y+vy*.75;
    const a=Math.atan2(vy,vx);
    circle(c,start.x,start.y,8,toy.color);
    c.strokeStyle=toy.color;c.lineWidth=2;c.setLineDash([5,5]);
    c.beginPath();c.moveTo(start.x,start.y);c.lineTo(x,y);c.stroke();c.setLineDash([]);
    for(const angle of [a-.5,a+.5]){
      c.beginPath();c.moveTo(x,y);c.lineTo(x-13*Math.cos(angle),y-13*Math.sin(angle));c.stroke();
    }
  }
  function render(){
    c.resetTransform();c.drawImage(backdrop,0,0);
    c.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    world.draw(c);guide();
    if(score.textContent!==world.label)score.textContent=world.label;
    if(root.dataset.count!==String(world.count))root.dataset.count=String(world.count);
    if(again.hidden===world.finished)again.hidden=!world.finished;
    schedule();
  }
  function schedule(){
    const idle=isDust?!world.sparks.length:world.finished&&!world.sparks.length;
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
    if(isHole){waiting=true;pause(true)}
    world.reset();
    cursor=isHole?{x:0,y:0}:{x:100,y:-60};
    render();
  }
  function extra(){
    if(isHole){
      if(world.finished)reset();
      interact();world.pulse=.68;
    }else if(isDust){
      world.palette=(world.palette+1)%3;
      interact();world.burst({x:0,y:0});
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
    interact();
    start=cursor=point(e);
    if(isHole)world.target=world.limit(cursor,22);
    if(isDust)world.burst(cursor);
    render();
  };
  canvas.onpointermove=e=>{
    if(pointer!==e.pointerId)return;
    const last=cursor;
    cursor=point(e);
    if(isHole)world.target=world.limit(cursor,22);
    if(isDust){
      const dx=cursor.x-last.x,dy=cursor.y-last.y;
      const n=Math.min(60,Math.ceil(Math.hypot(dx,dy)/3));
      for(let i=1;i<=n;i++)world.burst({x:last.x+dx*i/n,y:last.y+dy*i/n},4,23);
    }
    render();
  };
  canvas.onpointerup=e=>{
    if(pointer!==e.pointerId||!start)return;
    if(toy.id==='galaxy')world.launch(start,point(e));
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
      else if(isDust)world.burst(cursor);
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
      if(isDust&&!world.sparks.length){world.burst({x:0,y:0});render()}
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
