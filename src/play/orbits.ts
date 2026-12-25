import type {Point} from './universe';

export type Kind='ocean'|'rings'|'comet';
export type Orb=Point & {vx:number,vy:number,r:number,color:string,trail:Point[],orbit?:number,kind?:Kind,mass?:number,name?:string};
type Impact=(at:Point,color:string,merged:boolean)=>void;
export const sunMass=1270000;

// Scaled units, with a fixed central star and a softened potential between neighbours.
function kick(objects:Orb[],dt:number){
  for(let i=0;i<objects.length;i++){
    const a=objects[i];
    const g=sunMass*dt/Math.max(22,Math.hypot(a.x,a.y))**3;
    a.vx-=a.x*g;a.vy-=a.y*g;
    for(let j=0;j<i;j++){
      const b=objects[j],dx=b.x-a.x,dy=b.y-a.y;
      const r2=dx*dx+dy*dy+81;
      const f=dt*47/(r2*Math.sqrt(r2));
      const ka=f*b.mass!,kb=f*a.mass!;
      a.vx+=dx*ka;a.vy+=dy*ka;
      b.vx-=dx*kb;b.vy-=dy*kb;
    }
  }
}

// Kick-drift-kick keeps long-running orbits stable. A merger conserves mass
// and linear momentum. The flash shows where kinetic energy was dissipated.
export function evolve(objects:Orb[],dt:number,edge:number,impact?:Impact){
  kick(objects,dt*.5);
  for(const b of objects){b.x+=b.vx*dt;b.y+=b.vy*dt}
  for(let i=objects.length-1;i>=0;i--){
    const a=objects[i],d=Math.hypot(a.x,a.y);
    if(d<38||d>edge){
      if(d<38)impact?.(a,a.color,false);
      objects.splice(i,1);
      continue;
    }
    for(let j=0;j<i;j++){
      const b=objects[j];
      if(Math.hypot(b.x-a.x,b.y-a.y)>.78*(a.r+b.r))continue;
      const m=a.mass!+b.mass!,ratio=a.mass!/m;
      for(const k of ['x','y','vx','vy'] as const)b[k]+=(a[k]-b[k])*ratio;
      b.mass=m;b.r=Math.min(35,Math.cbrt(b.r**3+a.r**3));
      if(ratio>.5)b.color=a.color;
      if(a.name&&(!b.name||ratio>.5))b.name=a.name;
      b.kind=b.r>=18?'rings':'ocean';
      b.trail=[];b.orbit=undefined;
      objects.splice(i,1);
      impact?.(b,b.color,true);
      break;
    }
  }
  kick(objects,dt*.5);
}
export function previewPath(scene:Orb[],probe:Orb,edge:number,short=false){
  const group=scene.map(b=>({...b}));
  group.push(probe);
  const path:Point[]=[];
  const steps=short?300:900;
  for(let i=1;i<=steps;i++){
    evolve(group,1/120,edge);
    if(group.at(-1)!==probe)break;
    if(i%10===0)path.push({x:probe.x,y:probe.y});
  }
  return path;
}
