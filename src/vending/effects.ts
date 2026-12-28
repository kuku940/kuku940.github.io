import {railway} from './railway';
import {sunsetTrail} from './light';
import type {Effect} from './products';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
export const lowMotion = () => reduce.matches || document.documentElement.dataset.motion === 'off';
type Point = {x:number, y:number, size:number};
const random = (min:number,max:number) => min+Math.random()*(max-min);

// Render the rain and the moon's trail in CSS pixels. Time is capped after a background tab wakes.
function weather(layer:HTMLElement, moon:boolean, still:boolean, signal:AbortSignal) {
  const canvas = document.createElement('canvas');
  layer.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const cursor = {x:innerWidth*.28,y:innerHeight*.35};
  const drops:Point[] = [];
  const tail:Point[] = [];
  let w=0, h=0, frame=0, last=performance.now();
  function resize(){
    w=innerWidth; h=innerHeight;
    const scale = Math.min(devicePixelRatio,1.5);
    canvas.width = Math.round(w*scale);
    canvas.height = Math.round(h*scale);
    ctx!.setTransform(scale,0,0,scale,0,0);
    drops.length = 0;
    if(!moon) for (let i=0;i<Math.min(w*.48,650);i++) drops.push({x:random(0,w+100),y:random(0,h),size:random(.3,1)});
  }
  function draw(time:number){
    const dt = Math.max(0,Math.min(.05,(time-last)*.001));
    last=time;
    const g=ctx!;
    g.clearRect(0,0,w,h);
    if (moon) {
      g.fillStyle='#ffe480';
      for (let i=tail.length-1;i>=0;i--) {
        const t=tail[i];
        t.size-=dt*4; t.y+=dt*18;
        if (t.size<=0) {tail.splice(i,1);continue}
        g.beginPath(); g.arc(t.x,t.y,t.size,0,Math.PI*2); g.fill();
      }
      const radius=Math.min(w,h)*.12;
      const halo=g.createRadialGradient(cursor.x,cursor.y,6,cursor.x,cursor.y,radius);
      halo.addColorStop(0,'#ffd15566');halo.addColorStop(1,'#ffc44e00');
      g.fillStyle=halo;g.fillRect(cursor.x-radius,cursor.y-radius,2*radius,2*radius);
      g.save();
      g.translate(cursor.x,cursor.y);
      g.shadowColor = '#ffc745'; g.shadowBlur=16;
      g.fillStyle = '#fff6ac';
      g.beginPath();
      g.arc(0,0,24,-Math.PI/2,0,true);
      g.bezierCurveTo(2,6,-8,-12,0,-24);
      g.fill();
      g.font = '16px serif';g.fillText('✦',3,-3);
      g.restore();
    } else {
      g.strokeStyle = '#c6eaff'; g.lineCap='round';
      for (const d of drops){
        const speed=d.size*920*dt;
        d.y+=speed; d.x-=speed*.18;
        if(d.y>h+24){d.x=random(0,w+100);d.y=-24}
        if(d.x<0)d.x=w+2;
        g.globalAlpha=.15+d.size*.42;
        g.lineWidth=d.size*1.55;
        g.beginPath();g.moveTo(d.x,d.y);g.lineTo(d.x+d.size*4,d.y-d.size*22);g.stroke();
      }
      g.globalAlpha=.4;
      for(let i=0;i<Math.min(drops.length,45);i++){
        const d=drops[i];
        const r=(time*.0012+d.size*12)%1;
        g.globalAlpha=.5*(1-r);
        g.beginPath();g.ellipse(d.x,h*(.83+.17*d.size),r*17,r*4,0,0,Math.PI*2);g.stroke();
      }
    }
    if (!still) frame = requestAnimationFrame(draw);
  }
  resize();draw(last);
  window.addEventListener('resize',()=>{resize();if(still)draw(last)},{signal});
  if (moon) {
    const move=(e:PointerEvent)=>{
      if (!still && tail.length<75) tail.push({x:cursor.x+random(-6,6),y:cursor.y+random(-6,6),size:random(.75,3.5)});
      cursor.x=e.clientX;cursor.y=e.clientY;
      layer.parentElement!.style.setProperty('--tide',((cursor.y/h-.5)*7)+'%');
      if (still) draw(last);
    };
    window.addEventListener('pointermove',move,{signal,passive:true});
    window.addEventListener('pointerdown',move,{signal,passive:true});
  }
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame),{once:true});
}

const anomalies = [
  ['coins','找零系统故障，正在退还整个银河的星币！'],
  ['clones','交班时间到了，每个货位都长出了猫。'],
  ['eclipse','站台广播：请那位躲在黑洞里的乘客出来。']
] as const;
let previous=-1;
export function reveal(shop:HTMLElement, layer:HTMLElement, id:Effect, message:HTMLElement, hit:(hz:number,duration?:number)=>void) {
  let effect:string=id;
  if(id==='odd'){
    previous=(previous+1+Math.floor(Math.random()*(previous<0?3:2)))%3;
    const [event,text]=anomalies[previous];
    effect=event;
    message.textContent=text;
  }
  shop.dataset.effect=effect;
  const clerk=shop.querySelector('.vm-clerk')!;
  clerk.setAttribute('aria-label',effect==='rain'?'摸摸撑伞的太空猫':'摸摸值班的太空猫');
  let controller:AbortController;
  function start(){
    controller?.abort();
    layer.replaceChildren();
    controller=new AbortController();
    const still=lowMotion();
    if(effect==='sunset'||effect==='cats'||effect==='crt') railway(shop.querySelector<HTMLElement>('.vm-track')!,effect==='cats',still,controller.signal,hit);
    if(effect==='sunset') sunsetTrail(shop,layer,still,controller.signal);
    if (effect==='rain'||effect==='moon') weather(layer,effect==='moon',still,controller.signal);
    if (effect==='cats'||effect==='coins'||effect==='float'||effect==='rain') {
      const count = {cats:10,coins:34,float:25,rain:21}[effect];
      for(let i=0;i<count;i++){
        const el=document.createElement('i');
        el.style.setProperty('--n', String(i));
        el.style.setProperty('--x', random(0,100)+'%');
        const y=random(0,100);
        el.style.setProperty('--y', y+'%');
        el.style.setProperty('--start', y+'vh');
        el.style.setProperty('--size', random(.45,1).toFixed(2));
        el.style.setProperty('--lag', random(0,1).toFixed(2));
        if(effect==='coins'){ el.className='vm-item'; el.dataset.art='7'; }
        if(effect==='cats') {
          el.style.setProperty('--y',(8+(i*23)%83)+'%');
          el.append(document.createElement('i'));
        }
        layer.append(el);
      }
    }
    if(effect==='cats'&&!still){
      const release=window.setTimeout(()=>{
        const door=shop.querySelector('.vm-car-door')!.getBoundingClientRect();
        layer.style.setProperty('--door-x',door.x+door.width/2+'px');
        layer.style.setProperty('--door-y',door.y+door.height*.63+'px');
        layer.classList.add('vm-arrivals');
      },4050);
      controller.signal.addEventListener('abort',()=>{
        clearTimeout(release);
        layer.classList.remove('vm-arrivals');
      },{once:true});
    }
  }
  start();
  const observer=new MutationObserver(start);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  reduce.addEventListener('change',start);
  return ()=>{
    observer.disconnect();
    reduce.removeEventListener('change',start);
    controller.abort();
    shop.style.removeProperty('--tide');
    clerk.setAttribute('aria-label','摸摸值班的太空猫');
  };
}
