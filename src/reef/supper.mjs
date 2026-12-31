import {friends} from './friends.mjs';
import {patrol} from './current.mjs';
import {atDepth} from './view.mjs';

const TAU=Math.PI*2;
const mix=(a,b,k)=>a+(b-a)*k;
const unit=x=>Math.max(0,Math.min(1,x));
const ease=x=>.5-.5*Math.cos(Math.PI*unit(x));
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const snackZ=2.96;
export const lastBite=2.72;
export const visitLength=5.68;

function crumb(view,u,v,age){
  const sink=.065*(1-Math.exp(-age*1.08));
  const settle=ease(age/.74);
  const padX=Math.min(.26,.41/view.hx),padY=.41/view.hy;
  const edge=(x,pad)=>mix(x,Math.max(pad,Math.min(1-pad,x)),settle);
  const x=mix(edge(u,padX),.5,sink)+.011*Math.sin(age*2.3);
  const y=mix(edge(v,padY),.79,sink*1.54);
  return atDepth(view,x*view.width,y*view.height,snackZ);
}

// Choose from the near shoals only. Use the permanent swim phase as
// identity, so changing the level of detail never picks a different fish.
export function drop(servings,view,x,y,time,light=false,local){
  if(![x,y,time].every(Number.isFinite))return false;
  const available=servings.filter(s=>time-s.start<visitLength);
  if(available.length>=3)return false;
  const used=new Set(available.flatMap(s=>s.guests.map(g=>g.id)));
  const u=unit(x/view.width),v=unit(y/view.height);
  const p=crumb(view,u,v,1.4);
  const candidates=patrol(view,time,light).slice(0,light?14:21)
    .filter(row=>!used.has(row[8])).map(row=>{
      const [a,b,c]=row;
      const distance=Math.hypot(a-p.x,b-p.y,(c-p.z)*.57);
      return {row,distance};
    }).sort((a,b)=>a.distance-b.distance);
  const guests=[];
  // Keep one side-on spot for a visitor's own fish. The other three
  // positions stay available to the ordinary school, even with six pets.
  const visitors=local?friends(view,time,local.count,local.wave)
    .filter(r=>!used.has(r[8]))
    .map(row=>({row,distance:Math.hypot(row[0]-p.x,row[1]-p.y,(row[2]-p.z)*.57)}))
    .sort((a,b)=>a.distance-b.distance):[];
  const guest=visitors.find(f=>f.row[10]===local.wave?.index+1)??visitors[0];
  const picks=guest?[guest,...candidates.slice(0,3)]:candidates.slice(0,4);
  // Assign each fish a side of the star in angular order.
  const phi=({row})=>Math.atan2(row[1]-p.y,row[0]-p.x);
  picks.sort((a,b)=>phi(a)-phi(b));
  const count=picks.length;
  const lead=guest?(guest.row[0]>p.x?0:Math.PI)-picks.indexOf(guest)*TAU/count:
    picks.reduce((s,f,i)=>s+phi(f)-i*TAU/count,0)/count;
  const ending=patrol(view,time+visitLength,light);
  if(guest)ending.push(...friends(view,time+visitLength,local.count,local.wave));
  const relative=r=>[r[0]/view.hx,r[1]/view.hy,r[2],r[4],r[5]];
  for(let i=0;i<count;i++){
    const {row,distance}=picks[i];
    const angle=lead+i*TAU/count;
    const end=ending.find(r=>r[8]===row[8]);
    const arrival=Math.min(1.86,.72+.202*distance+.058*i);
    const z=i%2===0?-.21:.23;
    const a=angle+.17;
    const nose=[Math.atan2(-Math.cos(a),-z),Math.atan2(-Math.sin(a),Math.hypot(Math.cos(a),z))];
    const aim=(x,y,z)=>[Math.atan2(x,z),Math.atan2(y,Math.hypot(x,z))];
    const toward=aim(p.x-row[0],p.y-row[1],p.z-row[2]);
    const leave=aim(end[0]-p.x,end[1]-p.y,end[2]-p.z);
    guests.push({id:row[8],kind:row[7],angle:a,arrival,z,
      from:relative(row),to:relative(end),toward,nose,leave});
  }
  if(!guests.length)return false;
  available.push({u,v,start:time,guests});
  servings.splice(0,servings.length,...available);
  return true;
}

function approach(row,p,g,age,index,view){
  const {from,to,toward,nose,leave}=g;
  const depart=lastBite+.053*index;
  const arrive=ease((age-.109)/(g.arrival-.109));
  const away=ease((age-depart-.14)/(visitLength-depart-.14));
  const interest=arrive*(1-away);
  const nibble=ease((age-g.arrival+.082)/.262)*(1-ease((age-g.arrival-.18)/.53));
  if(row[10])row[3]=mix(row[3],Math.min(.528,.214*view.hx),interest);
  const radius=(1.374-.644*nibble)*row[3];
  const alpha=g.angle+.06*Math.sin((age-g.arrival)*3.);
  const snout=[p.x+radius*Math.cos(alpha),p.y+radius*Math.sin(alpha),p.z+radius*g.z];

  // Fixed headings at the four bends keep a turn across ±π on the
  // same side, even when the unoccupied shoal is circling behind us.
  const a=ease(age/Math.min(.488,g.arrival*.53));
  const b=ease((age/g.arrival-.648)/.448);
  const c=ease((age-depart+.105)/.666);
  const d=ease((age-visitLength+.564)/.564);
  const yaw=from[3]+turn(from[3],toward[0])*a+turn(toward[0],nose[0])*b+
    turn(nose[0],leave[0])*c+turn(leave[0],to[3])*d;
  const pitch=mix(mix(mix(mix(from[4],toward[1],a),nose[1],b),leave[1],c),to[4],d);
  const active=ease(age/.19)*(1-ease((age-visitLength+.34)/.34));
  row[4]+=turn(row[4],yaw)*active;
  row[5]=mix(row[5],pitch,active);
  row[6]+=interest*.13*Math.sin(g.id+age*4.6);
  const scale=[view.hx,view.hy,1];
  for(let j=0;j<3;j++){
    const point=mix(mix(from[j]*scale[j],snout[j],arrive),to[j]*scale[j],away);
    row[j]=mix(row[j],point,active);
  }
  row[9]=.31*interest+.87*nibble;
}

// Positions are sampled by simulation time. A pause, a screenshot or a
// dropped frame therefore can't consume a second serving.
export function supper(servings,view,time,light=false,local){
  const fish=patrol(view,time,light);
  if(local)fish.push(...friends(view,time,local.count,local.wave));
  const treats=[];
  for(const s of servings){
    const age=time-s.start;
    if(age<0||age>=visitLength)continue;
    const p=crumb(view,s.u,s.v,age);
    if(age<lastBite+1.06)treats.push({...p,age});
    for(let i=0;i<s.guests.length;i++){
      const g=s.guests[i];
      const row=fish.find(r=>r[8]===g.id);
      if(row)approach(row,p,g,age,i,view);
    }
  }
  return {fish,treats};
}
