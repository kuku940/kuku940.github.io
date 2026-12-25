export const toys = [
  {id:'black-hole', name:'黑洞吞噬', label:'Black Hole', text:'吃掉最后一颗星，会发生什么？', hint:'拖动黑洞吞星，释放引力拉近远处的行星。', color:'#ff9769'},
  {id:'galaxy', name:'创造星系', label:'Galaxy Maker', text:'划出一条属于你的行星轨道。', hint:'轻点放入行星，拖动预览轨道，松手发射。', color:'#70e6ce'},
  {id:'particles', name:'粒子沙盒', label:'Stardust', text:'在星空下，放一场猫咪烟花。', hint:'轻点放烟花，拖动画光带，长按等光圈合拢。', color:'#e1abff'}
] as const;
export type Toy = typeof toys[number];
export const playUrl = (toy:Toy)=>'/play/'+toy.id+'/';
export const destinations=['/games/neon-overpass/?play','/binary/','/radio/', ...toys.map(playUrl)];
