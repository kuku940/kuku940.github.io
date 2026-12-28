// Project successive gates onto the same curved flight path. Only draw during departure.
export function transit(parent:HTMLElement,stop:number){
  const canvas=document.createElement('canvas');
  const c=canvas.getContext('2d');
  if(!c)return ()=>{};
  canvas.style.cssText='width:100%;height:100%;display:block';
  parent.replaceChildren(canvas);
  const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;
  const unit=Math.max(w,h);
  const scale=Math.min(devicePixelRatio,1.5,1740/unit);
  canvas.width=w*scale;canvas.height=h*scale;
  const color=['#ff9054','#ffcfe5','#89ffe5','#ff9d5b','#65eaff','#fb93fa','#ffda82','#ffc277','#ffe69e'][stop];
  const start=performance.now(),bend=stop%2?1:-1;
  let handle=0;
  function draw(ctx:CanvasRenderingContext2D,now:number){
    const t=Math.min(1,(now-start)/720);
    const travel=t*t*18+3*t;
    ctx.setTransform(scale,0,0,scale,w*scale*.5,h*scale*.5);
    ctx.clearRect(-w*.5,-h*.5,w,h);
    ctx.globalCompositeOperation='lighter';
    ctx.rotate(bend*(.18+t*.48));
    for(let i=0;i<22;i++){
      const z=(22-i-travel%1)*.145+.034;
      const radius=unit*.17/z;
      const x=Math.sin(z*1.84+t*2.8)*w*.116*bend*(1-t);
      const y=Math.sin(z*2.4+t*4)*h*.17*(1-t);
      ctx.save();ctx.translate(x,y);
      ctx.rotate((i+Math.floor(travel))*.22+t);
      ctx.globalAlpha=Math.max(0,1-z/3.39);
      ctx.strokeStyle=i%2?color:'#7372fe';
      for(const [width,alpha] of [[.094,.048],[.028,.2],[.005,.84]]){
        ctx.lineWidth=Math.max(.6,radius*width);
        ctx.globalAlpha=(1-z/3.39)*alpha;
        ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
      }
      ctx.strokeStyle='#fdfff3';ctx.lineWidth=1.2;
      for(let k=0;k<5;k++){
        ctx.beginPath();ctx.arc(0,0,radius*.955,k*1.256,k*1.256+.21);ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha=1;
    for(let i=0;i<420;i++){
      const z=2.8-(i*.719+travel*.32)%2.8+.04;
      const a=i*2.4+t*.13;
      const depth=unit*.135/z;
      const x=Math.cos(a)*depth,y=Math.sin(a)*depth;
      const k=1+(.16+t*.46)/z;
      ctx.globalAlpha=Math.min(.98,.53/z);
      ctx.lineWidth=Math.min(3,.86/z);
      ctx.strokeStyle=i%4?color:'#fff8dd';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(k*x,k*y);ctx.stroke();
    }
    if(t<1)handle=requestAnimationFrame(next);
  }
  const next=(time:number)=>draw(c,time);
  handle=requestAnimationFrame(next);
  return ()=>{cancelAnimationFrame(handle);canvas.remove()};
}
