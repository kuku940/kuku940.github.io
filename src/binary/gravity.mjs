// Model coordinates keep the same scale when the phone rotates.
const G=10400,softening=64;
export const step=1/90,limit=24;
export const stops=[[187,-143],[-213,80],[56,240],[-123,-220]];
export function createWorld(){
  const a=110,b=90,d=190;
  const speed=Math.sqrt(G*(a+b)/d)*(1+softening/d**2)**(-.75);
  return {age:0,delivered:0,launched:false,bodies:[
    {kind:'sun',m:a,r:30,x:-d*b/(a+b),y:0,vx:0,vy:-speed*b/(a+b),color:'#6edfff'},
    {kind:'sun',m:b,r:26,x:d*a/(a+b),y:0,vx:0,vy:speed*a/(a+b),color:'#ff984c'},
  ]};
}
const colors=['#85f2bc','#ffa9c5','#b2a0ff','#ffce62','#7badff'];
export function launch(world,x,y,dx,dy,kind='planet'){
  if(world.bodies.length>=limit)return;
  const body={x,y,vx:0,vy:0,kind,m:2,r:10,color:colors[world.bodies.length%colors.length]};
  if(kind==='hole')Object.assign(body,{m:520,r:24,color:'#ff845e'});
  const length=Math.hypot(dx,dy);
  if(length>6){
    const gain=Math.min(1.55,310/length);
    body.vx=dx*gain;
    body.vy=dy*gain;
  }else if(kind==='planet'){
    const mass=world.bodies.reduce((sum,b)=>sum+b.m,0);
    const d=Math.max(Math.hypot(x,y),45);
    const omega=Math.sqrt(G*mass/d**3);
    body.vx=-y*omega;
    body.vy=x*omega;
  }
  if(kind==='planet'){
    world.launched=true;
    const [tx,ty]=stops[world.delivered%stops.length];
    body.inTransit=Math.hypot(tx-x,ty-y)>135;
  }
  world.bodies.push(body);
  return body;
}

function accelerate(bodies,dt){
  for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
    const a=bodies[i],b=bodies[j],dx=b.x-a.x,dy=b.y-a.y;
    const d2=dx*dx+dy*dy+softening;
    const k=G*dt/(d2*Math.sqrt(d2));
    a.vx+=dx*k*b.m; a.vy+=dy*k*b.m;
    b.vx-=dx*k*a.m; b.vy-=dy*k*a.m;
  }
}

export function advance(world,signal){
  const {bodies}=world;
  world.age+=step;
  accelerate(bodies,step/2);
  for(const b of bodies){
    b.x+=b.vx*step;
    b.y+=b.vy*step;
  }
  for(let i=bodies.length-1;i>=0;i--){
    const b=bodies[i];
    if(b.x*b.x+b.y*b.y>1500**2){
      bodies.splice(i,1);
      signal?.('escape',b);
      continue;
    }
    for(let j=0;j<i;j++){
      const a=bodies[j];
      if((a.x-b.x)**2+(a.y-b.y)**2>(a.r+b.r)**2)continue;
      // Keep the larger body, or the black hole, and conserve linear momentum.
      const keep=b.kind==='hole'||(a.kind!=='hole'&&b.m>a.m)?b:a;
      const eaten=keep===a?b:a;
      const type=keep.kind==='hole'?'hole':keep.kind==='sun'&&eaten.kind==='planet'?'crash':'merge';
      for(const key of ['vx','vy','x','y'])keep[key]=(a[key]*a.m+b[key]*b.m)/(a.m+b.m);
      keep.m+=eaten.m;
      keep.r=Math.min(54,Math.cbrt(a.r**3+b.r**3));
      bodies[j]=keep;
      bodies.splice(i,1);
      signal?.(type,keep,eaten);
      break;
    }
  }
  accelerate(bodies,step/2);
  const [x,y]=stops[world.delivered%stops.length];
  for(const b of bodies){
    if(b.kind!=='planet'||b.stamped)continue;
    const distance=Math.hypot(x-b.x,y-b.y);
    if(distance>135)b.inTransit=true;
    if(b.inTransit&&distance<=b.r+23){
      b.stamped=true;
      world.delivered++;
      signal?.('mail',b);
      break;
    }
  }
}
export function explode(world){
  const index=world.bodies.findIndex(b=>b.kind==='sun');
  if(index===-1)return;
  const [sun]=world.bodies.splice(index,1);
  for(const b of world.bodies){
    const dx=b.x-sun.x,dy=b.y-sun.y;
    const kick=26000/(dx*dx+dy*dy+900);
    b.vx+=dx*kick;
    b.vy+=dy*kick;
  }
  return sun;
}

// Forecast with an isolated copy and the same integrator as the live scene.
export function forecast(world,args){
  const shadow={...world,bodies:world.bodies.map(b=>({...b}))};
  const probe=launch(shadow,...args);
  if(!probe)return {path:[],delivered:false};
  const path=[];
  for(let n=0;n<360;n++){
    if(n%5===0)path.push([probe.x,probe.y]);
    advance(shadow);
    if(!shadow.bodies.includes(probe)||probe.stamped)break;
  }
  return {path,delivered:!!probe.stamped};
}

// Find a real launch vector for the paper plane. Hand-aimed flights never use this.
export const pad=[-190,143];
export function testFlight(world,origin=pad){
  if(world.bodies.length>5)return null;
  const [tx,ty]=stops[world.delivered%stops.length];
  const angle=Math.atan2(ty-origin[1],tx-origin[0]);
  for(const speed of [127,176,94,198]){
    for(let i=0;i<=48;i++){
      const a=angle+Math.ceil(i/2)*(i%2?1:-1)*.04;
      const args=[...origin,speed*Math.cos(a),speed*Math.sin(a),'planet'];
      const prediction=forecast(world,args);
      if(prediction.delivered)return {args,...prediction};
    }
  }
  return null;
}
