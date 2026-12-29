import {route as moonPath,resumeMoon} from '../moon/state.mjs';
export const moonTrip={id:'moon',mood:'story',name:'把月亮钓回家',href:moonPath,hint:'拍下云鲸、营火或晚霞，用星光钓一轮月亮，带回自己的小星球。'} as const;
export const toys = [
  {id:'black-hole',mood:'rush', name:'黑洞吞噬', label:'Black Hole', text:'倒转时间，再造一片不同的星系。', hint:'拖动黑洞吞星。换个顺序，看看会诞生怎样的星系。', color:'#ff9769'},
  {id:'galaxy',mood:'create', name:'创造星系', label:'Galaxy Maker', text:'发射一颗彗星，试试引力弹弓。', hint:'拖动预览轨道，松手发射。轻点一颗星，给它取个名字。', color:'#70e6ce'},
  {id:'particles',mood:'create', name:'粒子沙盒', label:'Stardust', text:'送给某个人，一场写着名字的烟花。', hint:'轻点放烟花，拖动画光带，长按后松手放猫咪烟花。', color:'#e1abff'}
] as const;
export type Toy = typeof toys[number];
export const playUrl = (toy:Toy)=>'/play/'+toy.id+'/';

// Keep storage keys independent of launch parameters and the racing game's wrapper.
export const stations=[
  {id:'binary',mood:'relax',name:'双星邮局',href:'/binary/',hint:'借双星的引力，寄出一架纸飞机。'},
  {id:'radio',mood:'relax',name:'星际电台',href:'/radio/',hint:'转动旋钮，听听谁在银河那头。'}
] as const;
export const whaleTrip={id:'whale',mood:'create',name:'捏一个星球',href:'/play/whale/',hint:'捏出山川和湖泊，再坐小猫的环星列车兜一圈。'} as const;
export const railTrip={id:'star-rail',mood:'relax',name:'星轨特快',href:'/play/star-rail/',hint:'画一条铁轨，和太空猫坐过六站，把最喜欢的风景印在车票上。'} as const;
export const vending={name:'星际自动贩卖机',story:'月背末班车',href:'/play/vending/'} as const;
export const activities=[...stations,...toys.map(toy=>({...toy,href:playUrl(toy)})),moonTrip,whaleTrip,railTrip];
export const race='/articles/neon-overpass.html';
export const destinations=[launchUrl(race),...activities.map(a=>launchUrl(a.href))];
export const galaxyKey='bubu:my-galaxy:v1';
export const railResumeKey='bubu:railway:resume:v1';
export function launchUrl(path:string,saved=false){
  if(path===race)return '/games/neon-overpass/?play';
  if(path==='/binary/')return '/binary/?play';
  if(path==='/play/galaxy/'&&saved)return path+'#saved';
  return path;
}

// Only "recent" and the home shortcut may resume. The main catalog always starts fresh.
export function recentUrl(path:string){
  if(path===moonPath)return resumeMoon();
  try{
    if(path==='/play/galaxy/')return launchUrl(path,!!localStorage.getItem(galaxyKey));
    if(path===railTrip.href){
      const stop=JSON.parse(localStorage.getItem(railResumeKey)??'null');
      if(Array.isArray(stop?.line)&&stop.line.length===193&&Number.isInteger(stop.chapter)
        &&stop.chapter>=0&&stop.chapter<6&&Number.isFinite(stop.rideTime)
        &&stop.at>0&&stop.at===Number(localStorage.getItem('bubu:recent:'+path)))return path+'#resume';
    }
  }catch{}
  return launchUrl(path);
}
