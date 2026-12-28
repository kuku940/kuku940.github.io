// Gold fizz follows two joined Bézier curves. Measure both endpoints after the
// portrait / landscape composition is resolved, so the trail still meets the rails.
export function sunsetTrail(shop:HTMLElement,layer:HTMLElement,still:boolean,signal:AbortSignal){
  const can=shop.querySelector<HTMLElement>('.vm-leftover')!;
  const rails=shop.querySelector<HTMLElement>('.vm-railway')!;
  const canvas=document.createElement('canvas');
  layer.append(canvas);
  const g=canvas.getContext('2d')!;
  let frame=0,originX=0,originY=0,targetX=0,targetY=0,scale=1;
  const seed=performance.now();
  const lights=Array.from({length:95},()=>({offset:Math.random(),speed:.09+Math.random()*.22,spread:(Math.random()-.5)*2,size:.5+Math.random()*2}));
  const bez=(a:number,b:number,c:number,d:number,u:number)=>a*(1-u)**3+3*b*u*(1-u)**2+3*c*u*u*(1-u)+d*u**3;
  function sample(t:number){
    const phone=originX<innerWidth*.34;
    const dx=targetX-originX,dy=targetY-originY;
    const x=phone?bez(originX,originX-85*scale,0,targetX,t):bez(originX,originX-38*scale,targetX-140*scale,targetX,t);
    const y=phone?bez(originY,originY+14*scale,targetY+130*scale,targetY,t):bez(originY,originY+dy*.68,originY+dy*.29,targetY,t);
    return {x:x+dx*.035*Math.sin(t*6.283),y};
  }
  function glow(x:number,y:number,r:number,alpha:number){
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,'rgba(255,223,117,'+alpha+')');
    grad.addColorStop(.33,'rgba(255,146,37,'+alpha*.65+')');
    grad.addColorStop(1,'rgba(245,107,25,0)');
    g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function draw(now:number){
    const elapsed=still?5:(now-seed)/1000;
    const extent=Math.min(1,elapsed/.92);
    g.clearRect(0,0,innerWidth,innerHeight);
    g.globalCompositeOperation='lighter';
    const tip=sample(extent);
    glow(tip.x,tip.y,scale*(extent<1?32:73),.6);
    glow(originX,originY,scale*42,.8);
    const trail=new Path2D();
    for(let j=0;j<=70;j++){
      const t=extent*j/70;
      const {x,y}=sample(t);
      trail.lineTo(x+scale*4*Math.sin(11*t+elapsed*2)*Math.sin(t*Math.PI),y);
    }
    for(const [weight,alpha] of [[12,.06],[5,.13],[1.4,.74]]){
      g.strokeStyle='rgba(255,171,44,'+alpha+')';g.lineWidth=scale*weight;g.stroke(trail);
    }
    for (const light of lights){
      const t=(light.offset+elapsed*light.speed)%1;
      if(t>extent)continue;
      const point=sample(t);
      const spread=light.spread*scale*(3+t*22);
      const x=point.x+spread*Math.sin(16*t+light.offset*6.28);
      const y=point.y+spread*Math.cos(14*t+light.offset*6.28);
      const r=scale*light.size*(.8+.36*Math.sin(t*29));
      if(light.size>2.1)glow(x,y,r*4,.69);
      g.beginPath();g.arc(x,y,r,0,2*Math.PI);
      g.strokeStyle='#ffc661';g.lineWidth=.9;g.stroke();
      if(light.size<1.5){g.fillStyle='#ffe597';g.fill()}
    }
    if(!still)frame=requestAnimationFrame(draw);
  }
  function resize(){
    const ratio=Math.min(devicePixelRatio,1.5);
    canvas.width=innerWidth*ratio;canvas.height=innerHeight*ratio;
    g.setTransform(ratio,0,0,ratio,0,0);
    const c=can.getBoundingClientRect(),r=rails.getBoundingClientRect();
    originX=c.x+c.width*.48;originY=c.y+c.height*.11;
    targetX=r.x+r.width*.205;targetY=r.y+r.height*.551;
    scale=Math.min(1.5,Math.max(.62,c.width/100));
    if(still)draw(seed);
  }
  resize();
  if(!still)draw(seed);
  window.addEventListener('resize',resize,{signal});
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame),{once:true});
}
