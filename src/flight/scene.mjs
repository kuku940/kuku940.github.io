import * as T from 'three';
import { spacecraft, saturn, routes, illuminate } from './fleet.mjs';

// A single line buffer for foreground dust, stretched into trails during boost.
function meteorField(){
  const geometry=new T.BufferGeometry();
  const positions=new T.BufferAttribute(new Float32Array(160*6),3);
  geometry.setAttribute('position',positions);
  const material=new T.LineBasicMaterial({color:0xd5faff,transparent:true,opacity:.5});
  const streaks=new T.LineSegments(geometry,material);
  streaks.frustumCulled=false;
  function update(w,h,density,t,boost){
    let count=0;
    for(let i=0;i<density;i++){
      const x=((i*.613+t*.02)%1-.5)*w;
      const y=((i*.347+t*.014)%1-.5)*h;
      if(x<-.06*w&&y>-.29*h)continue;
      const length=1+((i*73)%19)**2*(.022+.29*boost);
      positions.setXYZ(count++,x,y,-500);
      positions.setXYZ(count++,x+length,y+length*.55,-500);
    }
    geometry.setDrawRange(0,count);
    positions.needsUpdate=true;
  }
  return {streaks,update};
}

export function mount(canvas,signal,fallback){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  let cleanup;
  signal.addEventListener('abort',()=>{
    try{cleanup?.()}
    finally{
      renderer.dispose();
      if(!renderer.getContext().isContextLost())renderer.forceContextLoss();
    }
  },{once:true});
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,4000);
  camera.position.z=2000;
  const ship=spacecraft(),planet=saturn(),dust=meteorField();
  scene.add(dust.streaks);
  illuminate(scene);
  scene.add(ship.rocket,planet.group);
  const stars=new T.Group();
  scene.add(stars);
  const links=new T.BufferGeometry();
  const points=new T.BufferAttribute(new Float32Array(24*6),3);
  links.setAttribute('position',points);
  const constellation=new T.LineSegments(links,new T.LineBasicMaterial({color:0xffffff,opacity:.55,transparent:true}));
  constellation.frustumCulled=false;
  scene.add(constellation);
  const sparkle=new T.Shape();
  sparkle.moveTo(0,1.3);
  for(let i=0;i<4;i++){
    const a=-i*Math.PI/2;
    const x=Math.cos(a),y=Math.sin(a);
    sparkle.quadraticCurveTo(.16*(x-y),.16*(x+y),x,y);
  }
  const geometry=new T.ShapeGeometry(sparkle);
  const glitter=[0xffffff,0xffdf2c,0xffffff].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  for(let i=0;i<24;i++){
    const star=new T.Mesh(geometry,glitter[i%3]);
    stars.add(star);
  }
  const root=document.documentElement;
  const host=canvas.parentElement;
  const trigger=host.querySelector('.launch');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let w,h,unit,shipX,shipY,px,py,compact,route,density;
  let inView=true,frame=0,prev=0,t=0,fly=-10,x=0,y=0,targetX=0,targetY=0,pointing=false;
  let changed=true,slowFrames=0;
  const visible=()=>!signal.aborted&&inView&&!document.hidden&&root.dataset.art!=='classic'&&!renderer.getContext().isContextLost();
  function configure(){
    changed=true;
    if(!visible())return;
    changed=false;
    w=host.clientWidth;
    h=host.clientHeight;
    compact=w<=620;
    const wide=host.classList.contains('immersive');
    unit=compact?Math.min(w/525,h/766):Math.min(h/495,w/1230);
    const palette=routes[root.dataset.theme]||routes.sky;
    fly=-10;
    route=Object.values(routes).indexOf(palette);
    density=Math.min(160,Math.max(0,Number(root.dataset.density??85)));
    const ratio=Math.min(devicePixelRatio,compact?1.6:1.5,Math.sqrt(1800000/(w*h)));
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
      renderer.setDrawingBufferSize(w,h,ratio);
    }
    Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
    camera.updateProjectionMatrix();
    ship.paint(palette);
    planet.paint(palette);
    if(wide)unit=Math.min(w/650,h/570);
    shipX=wide?0:compact?-w*.015:Math.min(w*.105,175);
    shipY=wide?0:compact?-h*.135:h<320?h*.07:-h*.017;
    px=compact?w*.265:Math.min(w*.36,shipX+341*unit);
    py=compact?h*.195:h*.22;
    if(wide){px=w*.305;py=h*.29}
    planet.group.scale.setScalar(unit*(wide?58:compact?54:73));
    planet.group.rotation.z=[.32,-.38,.55][route];
    ship.rocket.scale.setScalar(unit*(compact?.91:1.14));
    trigger.style.cssText='left:'+(w/2+shipX)+'px;top:'+(h/2-shipY)+'px;width:'+unit*178+'px;height:'+unit*286+'px';
    stars.children.forEach((star,i)=>{
      let horizontal=((i*17+3)%29)/29,vertical=((i*29+1)%37)/37;
      if(i<5)[horizontal,vertical]=[[.47,.25],[.536,.49],[.89,.6],[.69,.78],[.605,.12]][i];
      star.visible=density>0&&i<density/5+3&&(!compact||i<9)&&
        !(horizontal<.43&&vertical>.19&&vertical<.74);
      star.position.set((horizontal-.5)*w,(.5-vertical)*h,-650);
    });
    draw();
    schedule();
  }
  const active=()=>visible()&&root.dataset.motion!=='off'&&!reduce.matches;
  function draw(){
    const wave=Math.sin(t*1.45);
    const turn=t-fly;
    const pass=turn<.68?turn*turn*4:turn<1.65?-1.6*((1.65-turn)/.97)**2:0;
    ship.rocket.position.set(shipX+unit*(x*16+wave*4)+pass*w,shipY+unit*(y*13+wave*7)+pass*w*.56,510);
    ship.rocket.rotation.set(-.25+y*.12,-.63+x*.22+wave*.08,-[1.08,1.19,1.03][route]+wave*.025,'ZXY');
    ship.jet.scale.y=1+.018*Math.sin(t*17);
    dust.update(w,h,density,t,Math.min(1,Math.abs(pass)*2));
    planet.group.position.set(px-unit*12*x,py-unit*(y*10+wave*3),-150);
    planet.world.rotation.y=t*.075;
    stars.position.set(-x*18,-y*18,0);
    let count=0;
    const cx=targetX*w/2,cy=targetY*h/2;
    stars.children.forEach((star,i)=>{
      const sx=star.position.x+stars.position.x,sy=star.position.y+stars.position.y;
      const near=star.visible&&pointing&&Math.hypot(sx-cx,sy-cy)<Math.min(205,w*.3);
      if(near){
        points.setXYZ(count++,cx,cy,-720);
        points.setXYZ(count++,sx,sy,-720);
      }
      star.scale.setScalar((i<5?10:3.5)*unit*(.9+.34*Math.sin(t*2+i*4))*(near?1.4:1));
      star.rotation.z=.15*Math.sin(t+i);
    });
    links.setDrawRange(0,count);
    points.needsUpdate=true;
    renderer.render(scene,camera);
  }
  function schedule(){
    if(!frame&&active())frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!active()){prev=slowFrames=0;return}
    if(now-prev>=(compact?32:22)){
      // Ignore isolated stalls and always respect an explicit 3D preference.
      slowFrames=prev&&now-prev>100?slowFrames+1:0;
      if(slowFrames>=24&&!root.dataset.art){fallback();return}
      t+=Math.min(.08,(now-prev)/1000);
      prev=now;
      x+=(targetX-x)*.11;y+=(targetY-y)*.11;
      draw();
    }
    schedule();
  }
  host.addEventListener('pointermove',e=>{
    if(!active())return;
    if(e.target.closest('.cockpit')){pointing=false;return}
    pointing=true;
    const bounds=host.getBoundingClientRect();
    targetX=(e.clientX-bounds.left)/w*2-1;
    targetY=1-(e.clientY-bounds.top)/h*2;
  },{signal});
  host.addEventListener('pointerleave',()=>{pointing=false;targetX=targetY=0},{signal});
  const boost=()=>{if(active()&&t-fly>1.65)fly=t};
  trigger.addEventListener('click',boost,{signal});
  host.querySelector('#boost').addEventListener('click',boost,{signal});
  const capture=host.querySelector('#capture');
  capture.disabled=false;
  capture.addEventListener('click',async()=>{
    const theme=Object.keys(routes)[route];
    const background=new Image();
    capture.disabled=true;
    try{
      background.src='/orbits/'+theme+'.webp';
      await background.decode();
      if(!visible()||root.dataset.theme!==theme||!host.classList.contains('immersive'))return;
      const still=document.createElement('canvas');
      still.width=canvas.width;
      still.height=canvas.height;
      const ctx=still.getContext('2d');
      const extra=compact?still.width*.75:0;
      ctx.drawImage(background,-extra*.43,0,still.width+extra,still.height);
      // Copy the live frame in the same task, without preserving every WebGL frame.
      constellation.visible=false;
      renderer.render(scene,camera);
      constellation.visible=true;
      ctx.drawImage(canvas,0,0);
      const blob=await new Promise(resolve=>still.toBlob(resolve));
      if(!blob)throw new Error('PNG');
      if(signal.aborted)return;
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download='xiaoyu-'+theme+'.png';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch{
      if(!signal.aborted)window.alert('未能保存壁纸，请稍后重试。');
    }finally{
      if(!signal.aborted)capture.disabled=false;
    }
  },{signal});
  function resume(){
    if(!visible())return;
    if(changed)configure();
    else schedule();
  }
  const resize=new ResizeObserver(()=>{
    if(host.clientWidth!==w||host.clientHeight!==h)configure();
  });
  const visibility=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;resume()});
  const prefs=new MutationObserver(configure);
  resize.observe(host);
  visibility.observe(host);
  prefs.observe(root,{attributes:true,attributeFilter:['data-theme','data-motion','data-density']});
  document.addEventListener('visibilitychange',resume,{signal});
  reduce.addEventListener('change',configure,{signal});
  cleanup=()=>{
    cancelAnimationFrame(frame);
    resize.disconnect();
    visibility.disconnect();
    prefs.disconnect();
    planet.dispose();
    const resources=new Set();
    scene.traverse(object=>{
      if(!object.isMesh&&!object.isLine)return;
      resources.add(object.geometry);
      resources.add(object.material);
      if(object.material.map)resources.add(object.material.map);
    });
    resources.forEach(resource=>resource.dispose());
    scene.clear();
  };
  configure();
  host.classList.add('live');
}
