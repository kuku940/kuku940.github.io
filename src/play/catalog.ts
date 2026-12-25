export const toys = [
  {id:'black-hole', name:'黑洞吞噬', label:'Black Hole', text:'倒转时间，再造一片不同的星系。', hint:'拖动黑洞吞星。换个顺序，看看会诞生怎样的星系。', color:'#ff9769'},
  {id:'galaxy', name:'创造星系', label:'Galaxy Maker', text:'发射一颗彗星，试试引力弹弓。', hint:'拖动预览轨道，松手发射。轻点一颗星，给它取个名字。', color:'#70e6ce'},
  {id:'particles', name:'粒子沙盒', label:'Stardust', text:'送给某个人，一场写着名字的烟花。', hint:'轻点放烟花，拖动画光带，长按后松手放猫咪烟花。', color:'#e1abff'}
] as const;
export type Toy = typeof toys[number];
export const playUrl = (toy:Toy)=>'/play/'+toy.id+'/';
export const destinations=['/games/neon-overpass/?play','/binary/','/radio/', ...toys.map(playUrl)];
