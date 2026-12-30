// Use the same sky, portrait and models as the home planet. Look at one instant
// of the orbit so even the hidden side of the railway can be photographed.
import {globe,landmarks,sky,type Scene} from './paint';

const longitude:Record<string,number>={...landmarks,binary:-.51};
const height:Record<string,number>={whale:17,particles:14,radio:28,binary:16,race:10,cloud:21,rain:10,light:19,plane:18};
// Centre and field width in the globe's drawing coordinates at t = 0.
const orbit:Record<string,number[]>={
  'star-rail':[28,34,180],moon:[99,-106,109],galaxy:[144,-16,106],hole:[-152,-21,135],
  'gift-whales':[152,-61,141],'gift-snow':[-93,99,93],'gift-ufo':[137,78,96],
  'gift-gravity':[-122,-100,92],'gift-blackout':[54,104,76]
};

export function lens(canvas:HTMLCanvasElement,current:()=>Scene){
  const ctx=canvas.getContext('2d')!;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let active='',frame=0,started=0,last=0;
  function render(now:number){
    frame=0;
    if(!active||!canvas.isConnected||document.hidden)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const scale=Math.min(2,devicePixelRatio);
    const pw=Math.round(w*scale),ph=Math.round(h*scale);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
    const moving=!reduced.matches&&document.documentElement.dataset.motion!=='off';
    const t=moving?Math.min(1,Math.max(0,(now-started)/760)):1;
    if(t<1)frame=requestAnimationFrame(render);
    if(t<1&&now-last<31)return;
    last=now;
    const scene=current();
    // Touching a surface exhibit turns its meridian to the top. Airborne
    // exhibits stay fixed against the planet's familiar upright silhouette.
    const pose=1-Math.pow(1-t,3);
    const angle=-(longitude[active]??0)*pose;
    const radius=scene.model?.naturalWidth?98:92;
    const [x,y,span]=orbit[active]??[active==='light'||active==='plane'?7:0,-radius-height[active],active==='radio'?125:active==='light'?79:100];
    const targetY=active==='hole'&&!scene.seen.has('star-rail')?1:y;
    const start=Math.min(w/405,h/355);
    const zoom=start+(Math.min(w,h*.96)/span-start)*pose;
    ctx.setTransform(pw/w,0,0,ph/h,0,0);
    ctx.lineJoin='round';ctx.lineCap='round';
    sky(ctx,w,h,scene,0,false);
    ctx.save();
    ctx.translate(w*.5,h*.46);
    ctx.scale(zoom,zoom);
    ctx.translate(-x*pose,-targetY*pose);
    globe(ctx,scene,0,angle);
    ctx.restore();
  }
  function refresh(){
    if(!active)return;
    cancelAnimationFrame(frame);
    last=-Infinity;
    frame=requestAnimationFrame(render);
  }
  const observer=new ResizeObserver(refresh);
  function close(){
    active='';
    observer.disconnect();
    cancelAnimationFrame(frame);
    canvas.width=canvas.height=1;
  }
  function show(id:string){
    if(!active)observer.observe(canvas);
    if(id!==active)started=performance.now();
    active=id;
    refresh();
  }
  document.addEventListener('visibilitychange',refresh);
  return {close,show,refresh};
}
