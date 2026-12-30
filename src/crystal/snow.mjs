// The globe is 600 units across. Keep the centres one lens thickness away
// from the glass. The back and front boughs can then occlude different flakes.
const wall=281;
export function snow(seed=107,count=260){
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const flakes=Array.from({length:count},(_,id)=>{
    let x,y,z;
    do{
      x=(random()-.5)*560;y=random()*482-275;z=(random()-.5)*560;
    }while(x*x+y*y+z*z>wall*wall);
    const floor=200+random()*22;
    return {x,y:Math.min(y,floor),z,dx:0,dy:0,dz:0,floor,
      mass:.6+random()*.87,r:.88+random()**2*2.6,phase:random()*6.28,id,rest:false};
  });
  function shake(force=0){
    // An impulse up from the base and a brief angular current. Bounded
    // velocities also cover a rapid succession of taps on a touch screen.
    for(const f of flakes){
      const swirl=random()*1.8+.28;
      f.dx=(random()-.5)*382-f.z*swirl+force*163;
      f.dy=-(105+random()*748+f.y*.68);
      f.dz=(random()-.5)*392+f.x*swirl;
      f.rest=false;
    }
  }
  let elapsed=0;
  function step(dt){
    elapsed+=dt;
    const drag=Math.exp(-1.6*dt);
    for(const f of flakes){
      if(f.rest)continue;
      const a=f.phase+elapsed*(.85+f.mass);
      f.dx=(f.dx+Math.sin(a*1.1)*44*dt)*drag;
      f.dz=(f.dz+Math.cos(a*.69)*30*dt)*drag;
      f.dy=(f.dy+dt*98*f.mass)*drag;
      f.x+=f.dx*dt;f.y+=f.dy*dt;f.z+=f.dz*dt;
      const d2=f.x*f.x+f.y*f.y+f.z*f.z;
      if(d2>wall*wall){
        const d=Math.sqrt(d2),x=f.x/d,y=f.y/d,z=f.z/d;
        f.x=x*wall;f.y=y*wall;f.z=z*wall;
        const kick=1.38*Math.max(0,f.dx*x+f.dy*y+f.dz*z);
        f.dx-=kick*x;f.dy-=kick*y;f.dz-=kick*z;
      }
      if(f.y>=f.floor){
        f.y=f.floor;
        f.rest=true;
        f.dx=f.dy=f.dz=0;
      }
    }
  }
  function advance(delta){
    // Bounded substeps keep collisions stable across 24/30/60 Hz.
    const n=Math.ceil(Math.min(.1,delta)*90);
    for(let i=0;i<n;i++)step(Math.min(.1,delta)/n);
  }
  return {flakes,shake,advance};
}
