import {clamp,TAU,mix,delta} from './time.mjs';

export const stations=[
  {id:'lake',name:'星湖',path:'/lake/',hint:'去灯塔下看星星，拍一张湖面倒影。'},
  {id:'radio',name:'星际电台',path:'/radio/',hint:'转动旋钮，收听深空里的另一种声音。'},
  {id:'rail',name:'星轨特快',path:'/play/star-rail/',hint:'画一段新铁轨，接上太空猫的小火车。'},
  {id:'voyage',name:'云鲸夜航',path:'/voyage/',hint:'坐上云鲸，去点亮云上的三座小岛。'},
  {id:'race',name:'霓虹超车',path:'/games/neon-overpass/',hint:'开上霓虹高架，在车流间穿梭。'},
  {id:'wheel',name:'夜游摩天轮',path:'/map/#wheel',hint:'把下一站交给慢慢转来的座舱。'},
  {id:'journal',name:'随笔',path:'/journal/',hint:'在星光下坐一会儿，读一页小站手记。'},
  {id:'station',name:'不卜空间站',path:'/zero/#station',hint:'从空间站中转，去看钟楼、星海和更多星球。'}
];
const bearings=[-3.04,-.547,.931];
export function position(box,i){
  const {m,w,h,unit}=box;
  const slot=i%3;
  const r=Math.max(22,Math.min(unit*m(.086,.072),w*.093,h*.091));
  const x=[m(.19,.145),m(.794,.854),m(.723,.806)][slot]*w;
  const desired=[m(.298,.389),m(.226,.244),m(.689,.712)][slot]*h;
  const y=Math.min(h-82-r,Math.max((h<480?38:55)+r*2.07,desired));
  return {x,y,r};
}

// The first landmark is the one nearest the direction of the stroke.
// Its handedness chooses which way to travel around each set of stars.
export function itinerary(drawing){
  const angle=drawing.curve(.706)[0];
  const nearest=(size,phi)=>bearings.slice(0,size).reduce((best,value,i)=>
    Math.abs(delta(phi,value))<Math.abs(delta(phi,bearings[best]))?i:best,0);
  const list=[];
  for(const base of [0,3,6]){
    const count=Math.min(3,stations.length-base);
    const start=nearest(count,angle+base*.711*drawing.bend);
    for(let i=0;i<count;i++)list.push(base+(start+i*drawing.turns+count)%count);
  }
  return list;
}
export const sector=i=>Math.floor(i/3);
export function nextPort(drawing,marks){
  const list=itinerary(drawing);
  return list.find(i=>!(marks&(1<<i)))??list[0];
}

// Keep the first part on the exact arm and swing gently out of it
// towards the chosen port. No intermediate points leave the viewport.
export function course(box,drawing,index){
  const [cx,cy]=box.seed;
  const {x,y}=position(box,index);
  const {w,h,m}=box,rx=w*m(.475,.512),ry=h*m(.443,.441);
  const angle=Math.atan2((y-cy)/ry,(x-cx)/rx);
  let closest=Infinity,branch=0;
  for(let i=0;i<6;i++){
    const [x,y]=drawing.arm(.51,i);
    const gap=Math.abs(delta(angle,Math.atan2(y,x)));
    if(gap<closest){branch=i;closest=gap}
  }
  const hand=branch;
  function point(t){
    const k=clamp(t);
    const r=.629*k;
    const [a,b]=drawing.arm(r,hand);
    const u=clamp((k-.348)/.652),v=u*u*(3-2*u);
    const curl=.079*drawing.turns*Math.sin(u*Math.PI);
    return [mix(cx+rx*a,x,v)-curl*rx*Math.sin(angle),mix(cy+ry*b,y,v)+curl*ry*Math.cos(angle)];
  }
  return {point,branch:hand};
}

export function signature(drawing){
  const azimuth=((drawing.axis/TAU%1+1)*360)%360;
  const shade=['琉璃','初阳','青岚','月白','流火','霜蓝'][Math.floor(azimuth/60)%6];
  const wake=drawing.turns>0?'飞旋':'回澜';
  return {name:shade+wake,degrees:Math.round(azimuth)%360};
}
