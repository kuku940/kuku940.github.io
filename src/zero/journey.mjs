import {arc,design,isMark} from './gesture.mjs';
import {nextPort,sector,stations} from './route.mjs';
import {transport,migration} from './time.mjs';

export const storageKey='bubu:zero:chart:1';
export const voyageKey='zeroTrip';
const smallInt=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const valid=mark=>isMark(mark)?mark:null;
export function readBookmark(storage){
  try{
    const raw=storage.getItem(storageKey);
    if(!raw||raw.length>8192)return null;
    const copy=JSON.parse(raw);
    return valid(copy?.mark)?copy:null;
  }catch{return null}
}

export function journey(saved){
  const clock=transport(saved);
  let mark=valid(saved?.mark);
  let drawing=mark?design(mark):null;
  if(drawing)clock.seek(1);
  let marks=smallInt(saved?.marks,255)?saved.marks:0;
  let group=smallInt(saved?.group,2)?saved.group:0;
  let undo=valid(saved?.undo);
  let before=smallInt(saved?.before,255)?saved.before:0;
  let former=smallInt(saved?.former,2)?saved.former:0;
  if(!drawing&&smallInt(saved?.branch,5))clock.visit(saved.branch);

  function map(points,visited=0,index=0){
    if(!isMark(points))return false;
    clock.returnToRiver();clock.seek(1);
    mark=points;drawing=design(mark);
    marks=smallInt(visited,255)?visited:0;
    group=smallInt(index,2)?index:0;
    return true;
  }
  function skip(){
    return map(arc(-.407,1.149));
  }
  function start(t=0){
    clock.returnToRiver();
    if(mark){undo=mark;before=marks;former=group}
    clock.seek(t);mark=null;drawing=null;group=0;marks=0;
  }
  function restore(){
    if(!undo)return false;
    const old=undo,count=before,index=former;
    if(mark){undo=mark;before=marks;former=group}
    else undo=null;
    return map(old,count,index);
  }
  function jump(i){
    if(!drawing||!smallInt(i,stations.length-1))return;
    group=sector(i);marks|=1<<i;
  }
  function change(index){
    if(!drawing||!smallInt(index,2))return;
    group=index;
  }
  function aboard(i){
    if(!smallInt(i,5)||drawing)return false;
    if(clock.chapter!=="river")clock.seek(migration);
    return clock.visit(i);
  }
  function snapshot(){
    return {mark,marks,group,u:clock.u,branch:clock.branch,undo,before,former};
  }
  function bookmark(){
    return mark?{mark,marks,group}:null;
  }
  return {
    clock,get mark(){return mark},get drawing(){return drawing},get group(){return group},
    get marks(){return marks},get canRestore(){return !!undo},
    get target(){return drawing?nextPort(drawing,marks):-1},
    map,skip,start,restore,change,jump,aboard,snapshot,bookmark
  };
}
