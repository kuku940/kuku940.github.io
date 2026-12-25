export type Cleanup = () => void;
export type Stage = ReturnType<typeof stage>;
export const tau = Math.PI * 2;
export const clamp = (n:number,min=0,max=1) => Math.max(min, Math.min(max,n));
export const rand = (min:number,max:number) => min+Math.random()*(max-min);
export function ease(t:number,a:number,b:number){
  const u=clamp((t-a)/(b-a));
  return u*u*(3-2*u);
}
export function visible(query:string){
  return [...document.querySelectorAll<HTMLElement | SVGElement>(query)].map(element => ({
    element, box:element.getBoundingClientRect()
  })).filter(({box})=>box.width && box.height && box.right>0 && box.x<innerWidth && box.bottom>0 && box.y<innerHeight);
}

// A single owner for every timer, drawing, temporary control and animation on live page elements.
export function stage(name:string,css:string,finish:Cleanup){
  const layer=document.createElement('div');
  layer.id='flyby';
  layer.dataset.event=name;
  layer.setAttribute('aria-hidden','true');
  layer.inert=true;
  const style=document.createElement('style');
  style.textContent=css;
  layer.append(style);
  const root=document.documentElement;
  const clean:Cleanup[]=[];
  const events=new AbortController();
  const {signal}=events;
  const started=performance.now();
  const time=()=>(performance.now()-started)/1000;
  const width=innerWidth,height=innerHeight;
  const frameBox=visible('.cat-frame')[0]?.box;
  const hero=visible('.banner.home')[0]?.box;
  const reducedPower=navigator.hardwareConcurrency<=4;
  function add(className:string,art='',x=0,y=0,size=0){
    const piece=document.createElement('div');
    piece.className=className;
    piece.innerHTML=art; // Only bundled illustrations, never page data.
    Object.assign(piece.style,{left:x+'px',top:y+'px',width:size?size+'px':''});
    layer.append(piece);
    return piece;
  }
  function animate(el:Element,frames:Keyframe[],opts:KeyframeAnimationOptions|number){
    const animation=el.animate(frames,opts);
    clean.push(()=>animation.cancel());
    return animation;
  }
  function wait(ms:number,fn:Cleanup){
    const timer=window.setTimeout(fn,ms);
    clean.push(()=>clearTimeout(timer));
  }
  function loop(paint:(t:number)=>void){
    let frame=0,last=-1;
    function tick(now:number){
      if(signal.aborted)return;
      frame=requestAnimationFrame(tick);
      if(now-last<(reducedPower?32:15))return;
      last=now;
      paint(Math.max(0,(now-started)/1000));
    }
    frame=requestAnimationFrame(tick);
    clean.push(()=>cancelAnimationFrame(frame));
  }
  function surface(draw:(c:CanvasRenderingContext2D,t:number)=>void){
    const canvas=document.createElement('canvas');
    const scale=Math.min(devicePixelRatio,reducedPower?1:2,Math.sqrt(2200000/(width*height)));
    canvas.width=Math.ceil(width*scale);
    canvas.height=Math.ceil(height*scale);
    const c=canvas.getContext('2d')!;
    c.scale(scale,scale);
    c.lineJoin='round';c.lineCap='round';
    layer.append(canvas);
    loop(t=>{
      c.clearRect(0,0,width,height);
      c.save();draw(c,t);c.restore();
    });
  }
  function remove(){
    events.abort();
    clean.forEach(fn=>fn());
    layer.remove();
    delete root.dataset.encounter;
  }
  document.body.append(layer);
  root.dataset.encounter=name;
  return {width,height,hero,frameBox,layer,add,animate,wait,loop,surface,time,finish,signal,clean,remove,reducedPower,
    tap:undefined as ((x:number,y:number)=>boolean)|undefined};
}
