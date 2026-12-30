import {Formation,ice,mint,gold,orange,rose,lilac,white,loop,tau,type XYZ} from './lanterns';
import type {Artwork} from '../lake/pigments';

// Reserve the brightest lamps for the original knots. A tiny drawing still
// has the same number of performers: spare lamps fly the outer orbits.
export function encore(f:Formation,work:Artwork){
  const points=work.lines.flat();
  const center=(i:number)=>{
    const values=points.map(q=>q[i]);
    const low=Math.min(...values),high=Math.max(...values);
    return [(low+high)/2,Math.max(32,high-low)];
  };
  const [cx,w]=center(0),[cy,h]=center(1);
  const scale=Math.min(352/w,214/h);
  const [ink,accent]=[[gold,orange],[ice,mint],[rose,lilac]][work.ink];
  const paths=work.lines.map(line=>line.map(([x,y])=>[(x-cx)*scale-9,(y-cy)*scale-4] as const));
  const knots:XYZ[]=[];
  const taken=new Set<number>();
  function claim(x:number,y:number){
    const key=Math.round(x/4)+Math.round(y/4)*1000;
    if(taken.has(key))return false;
    taken.add(key);return true;
  }
  let length=0;
  for(const line of paths)line.forEach(([x,y],i)=>{
    if(claim(x,y))knots.push([x,y,18]);
    if(i)length+=Math.hypot(x-line[i-1][0],y-line[i-1][1]);
  });
  for(const q of knots){
    f.dot(q,white,1.37);
    if(knots.length<=6)f.star(q[0],q[1],14,knots.length===1?22:11,ink);
  }
  const remaining=665-f.lights.length;
  const stride=Math.max(5.1,length/remaining);
  // Carry the fractional distance over bends without bridging pen lifts.
  let gap=stride*.7;
  for(const line of paths)for(let j=1;j<line.length;j++){
    const [x,y]=line[j-1],dx=line[j][0]-x,dy=line[j][1]-y;
    const d=Math.hypot(dx,dy);
    for(;gap<d;gap+=stride){
      const X=x+dx*gap/d,Y=y+dy*gap/d;
      if(claim(X,Y))f.dot([X,Y,15],ink,1.08);
    }
    gap-=d;
  }
  const rest=665-f.lights.length;
  f.joint=-1;
  for(let i=0;i<rest;i++){
    const a=i*2.399963,spread=.88+.22*Math.sin(i*113);
    f.dot([Math.cos(a)*269*spread,Math.sin(a)*166*spread,Math.cos(a*3)*51-98],
      i%3?accent:ink,.41+.24*Math.cos(a*5));
  }
  f.joint=0;
  f.row(29,accent,loop(-199,105,0,14,11,7,-.7),.78);
  f.row(21,ink,u=>[Math.sin(u*tau)*24-199,Math.cos(u*tau)*4+105-Math.sin(u*tau)*8,Math.cos(u*tau)*14],.94);
}
