export const toys = [
  {id:'black-hole', name:'黑洞吞噬', label:'Black Hole', text:'拖着黑洞，吃掉整片星空。', hint:'拖动黑洞靠近小行星，吃得越多，引力越强。', color:'#ff9769'},
  {id:'galaxy', name:'创造星系', label:'Galaxy Maker', text:'送一颗行星去绕太阳。', hint:'轻点放入轨道，或拖出箭头再松手。拖得越远，飞得越快。', color:'#70e6ce'},
  {id:'particles', name:'粒子沙盒', label:'Stardust', text:'把夜空当画布，撒一把星尘。', hint:'按住拖动可以画出光带，轻点夜空绽放烟花。', color:'#e1abff'}
] as const;
export type Toy = typeof toys[number];
export const playUrl = (toy:Toy)=>'/play/'+toy.id+'/';
export const destinations=['/games/neon-overpass/?play','/binary/','/radio/', ...toys.map(playUrl)];
