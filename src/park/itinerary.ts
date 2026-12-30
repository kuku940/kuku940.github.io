import {activities,race,launchUrl} from '../play/catalog';
const destinations=[...activities,{id:'race',name:'霓虹超车',href:race,hint:'选一辆车，沿着霓虹高架桥追一场日落。'}];
const path=[
  ['moon',13,19,17,16,'#ffcb53'],
  ['star-rail',42,14,50,12,'#ff9247'],
  ['whale',74,19,83,18,'#6ef9b3'],
  ['binary',88,48,83,49,'#ff9eaa'],
  ['galaxy',54,47,50,44,'#ffb543'],
  ['black-hole',25,51,17,48,'#ff75a9'],
  ['race',12,79,17,79,'#ff7988'],
  ['radio',43,77,50,75,'#69dcff'],
  ['particles',75,79,83,78,'#fbc1fb'],
] as const;
export const stations=path.map(([id,x,y,mx,my,tint])=>{
  const item=destinations.find(entry=>entry.id===id)!;
  return {...item,id,x,y,mx,my,tint,link:launchUrl(item.href)};
});
export function route(mobile:boolean){
  const turns=['Q25 3','Q58 8','C93 10 102 40','C76 60 66 33','Q39 37','C4 53 2 72','Q27 70','Q60 69'];
  const compact=['Q33 6','Q70 7','C99 20 99 44','Q67 38','Q33 37','C1 52 1 78','Q34 69','Q70 68'];
  return stations.map((s,i)=>
    (i?(mobile?compact:turns)[i-1]+' ':'M')+(mobile?s.mx+' '+s.my:s.x+' '+s.y)
  ).join(' ');
}
