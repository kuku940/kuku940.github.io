// Project the end faces and sides of coupled carriages separately. Coordinates are
// measured on the 1672 × 941 station plate. A positive distance is up the line.
type Edge = {x:number,y:number,height:number};
function verge(distance:number, side:number, width:number, height:number):Edge {
  const scale=1/(1+distance*1.24);
  const x=833-(670-side*99)*scale;
  const y=446+(109+side*6)*scale**1.08;
  return {x:x*width/1672,y:y*height/941,height:scale*Math.min(height*.325,width*.196)};
}

// Perspective divide carries the far end of each window towards the vanishing point.
function project(el:HTMLElement,a:Edge,b:Edge){
  const q=a.height/b.height;
  const dx=(b.x*q-a.x)/1000;
  const dy=(b.y*q-a.y)/1000;
  el.style.transform='matrix3d('+[
    dx,dy,0,(q-1)/1000, 0,a.height/500,0,0, 0,0,1,0, a.x,a.y-a.height,0,1
  ].join(',')+')';
}

export function railway(track:HTMLElement, cats:boolean, still:boolean, signal:AbortSignal, hit:(hz:number,duration?:number)=>void){
  const part=(parent:HTMLElement,cls:string)=>{
    const el=document.createElement('div'); el.className=cls;parent.append(el);return el;
  };
  const sides=[0,1,2].map(()=>{
    const side=part(track,'vm-side');
    if(cats){
      for(let i=0;i<8;i++) part(side,'vm-passenger').style.left=(13.5+i*9.5)+'%';
      part(side,'vm-car-door');
    }
    return side;
  });
  const front=part(track,'vm-front');
  const beam=part(front,'vm-beam');
  const start=performance.now();
  let w=track.clientWidth,h=track.clientHeight,frame=0,lastJoint=0;
  let arrived=false;
  function draw(now:number){
    const progress=still?1:Math.min(1,Math.max(0,(now-start-450)/3350));
    // Smooth braking at the platform. Preserve the lead car in the visible area on tablets.
    const offset=Math.max(0,-track.getBoundingClientRect().left/w);
    const lead=1/(1-Math.min(.5,offset*2.35)) - 1;
    const d=lead/1.24 + 8.8*(1-progress)**2.45;
    track.style.opacity=String(Math.min(1,progress*6));
    for(let i=2;i>=0;i--){
      const z=d+i*.83;
      project(sides[i],verge(z,1,w,h),verge(z+.84,1,w,h));
    }
    const a=verge(d,-1,w,h),b=verge(d,1,w,h);
    // Front overlaps the seam where the rounded nose meets the side panels.
    project(front,{...a,y:a.y+5*a.height/300},{...b,x:b.x+a.height*.115,y:b.y+a.height*.014});
    beam.style.opacity=String(.6+.4*Math.sin(progress*Math.PI));
    if(progress<1){
      const joint=Math.floor(progress*12);
      if(joint>lastJoint){hit(80+20*progress,.14);lastJoint=joint}
      frame=requestAnimationFrame(draw);
    }else if(!arrived){
      arrived=true;
      track.classList.add('vm-arrived');
      if(!still)hit(164,.2);
    }
  }
  // Keep the front car on top without per-frame sorting.
  for(const [i,side] of sides.entries())side.style.zIndex=String(3-i);
  front.style.zIndex='4';
  const resize=()=>{
    w=track.clientWidth;h=track.clientHeight;
    if(arrived)draw(performance.now());
  };
  window.addEventListener('resize',resize,{signal});
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame);
    track.replaceChildren();
    track.classList.remove('vm-arrived');
    track.style.removeProperty('opacity');
  },{once:true});
  draw(start);
}
