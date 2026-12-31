import {clamp,mix,TAU} from './time.mjs';

const steps=48;
const quantize=x=>Math.round(x*4096)/4096||0;
const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b);

// Keep a bounded, evenly spaced representation, independent of the
// frequency of pointer events. Coordinates are relative to the seed.
export function sample(points){
  if(!Array.isArray(points)||points.length>4096)return null;
  const line=[],arcs=[];
  let length=0;
  for(const p of points){
    if(!Array.isArray(p)||p.length!==2||!p.every(x=>Number.isFinite(x)&&Math.abs(x)<=4))return null;
    const gap=line.length?distance(line.at(-1),p):0;
    if(line.length&&gap<.00001)continue;
    length+=gap;
    line.push(p);arcs.push(length);
  }
  if(length<.115)return null;
  const mark=[];
  for(let i=0,j=1;i<=steps;i++){
    const goal=length*i/steps;
    while(j<arcs.length-1&&arcs[j]<goal)j++;
    const k=clamp((goal-arcs[j-1])/(arcs[j]-arcs[j-1]));
    mark.push(line[j].map((v,c)=>quantize(mix(line[j-1][c],v,k))));
  }
  return mark;
}

export const isMark=points=>Array.isArray(points)&&points.length===steps+1&&
  points.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=4))&&
  points.some(p=>distance(p,points[0])>.031);

export function strokeAt(mark,u){
  const k=clamp(u)*steps;
  const i=Math.min(steps-1,Math.floor(k));
  return [0,1].map(j=>mix(mark[i][j],mark[i+1][j],k-i));
}

// Resolve the brush into a forward and a lateral component. Bending
// left or right gives the galaxy opposite handedness, and bends along
// the stroke survive as changes in pitch and thickness along each arm.
export function design(mark){
  if(!isMark(mark))throw Error('Missing starlight');
  const [x,y]=mark[0];
  let far=0,axis=0,curl=0,span=0;
  for(let i=1;i<=steps;i++){
    const [a,b]=mark[i],r=distance([a,b],[x,y]);
    if(r>far){far=r;axis=Math.atan2(b-y,a-x)}
    const [c,d]=mark[i-1];
    span+=distance(mark[i-1],mark[i]);
    curl+=(c-x)*(b-y)-(d-y)*(a-x);
  }
  const bend=Math.tanh(2.37*curl/(far*far));
  const turns=bend<-.012?-1:1;
  const angle=axis+turns*.956+bend*.176;
  const size=clamp(far*.626),s=Math.sin(axis),c=Math.cos(axis);
  const twist=turns*(.704+clamp(span/far-1)*.249)+.938*bend;
  function curve(u){
    const t=clamp(u);
    const [a,b]=strokeAt(mark,t),dx=(a-x)/far,dy=(b-y)/far;
    const side=dy*c-dx*s,along=dx*c+dy*s;
    return [angle-twist*t+.86*side+.407*turns*(along-t),
      (.073+.123*t)*(.77+.41*size+.528*Math.abs(along-t)+.273*turns*side)];
  }
  function arm(t,i=0){
    const [a,width]=curve(t);
    const phi=a+i*TAU/6+.157*Math.sin(7*t+i*.82)*Math.sin(i*1.21);
    return [Math.cos(phi)*t,Math.sin(phi)*t,width];
  }
  return {axis,bend,turns,span,size,angle,twist,curve,arm};
}

// Also a keyboard-accessible brush. No drawing is saved until chosen.
export function arc(angle,bend,length=1){
  return sample(Array.from({length:97},(_,i)=>{
    const t=i/96,a=angle+bend*(t-1);
    return [length*t*Math.cos(a),length*t*Math.sin(a)];
  }));
}
