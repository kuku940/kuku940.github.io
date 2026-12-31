// Clockwise in the foreground, then back through the heart of the park.
// The route order is also the order of the stops in the static document.
export const stops=[
  {key:'reef',name:'星海水族馆',path:'/reef/',x:-1,z:1,tint:'#72eee8',
    hint:'在海底天文台，给你亲手画的小鱼喂一颗星。'},
  {key:'album',name:'游园相册',path:'/album/',x:0,z:1,tint:'#ffce71',
    hint:'翻看一路拍下的照片，选几张拼一幅画报。'},
  {key:'cinema',name:'奇遇放映室',path:'/map/#cinema',x:1,z:1,tint:'#ffa6ab',
    hint:'挑一格胶片，看看小猫在星空下遇见了谁。'},
  {key:'lights',name:'云鲸灯光秀',path:'/lights/',x:1,z:0,tint:'#cdadff',
    hint:'拉开夜幕，让九百六十盏灯把云鲸送上天。'},
  {key:'voyage',name:'云鲸夜航',path:'/voyage/',x:1,z:-1,tint:'#9ce8ff',
    hint:'搭上云鲸，给三座浮岛各送一颗星。'},
  {key:'clock',name:'星光钟楼',path:'/clock/',x:0,z:-1,tint:'#ffe292',
    hint:'拨动钟针等天黑，和守钟猫一起敲响铜铃。'},
  {key:'lake',name:'星湖观景台',path:'/lake/',x:-1,z:-1,tint:'#a9ceff',
    hint:'在湖面画一个星座，等它被倒影点亮。'},
  {key:'crystal',name:'云鲸水晶球',path:'/crystal/',x:-1,z:0,tint:'#b2f8fc',
    hint:'摇落一场雪，找找小猫藏在雪地里的脚印。'},
  {key:'wheel',name:'夜游摩天轮',path:'/map/#wheel',x:0,z:0,tint:'#ffc28a',
    hint:'转动摩天轮，让下一只座舱决定你去哪儿。'}
];
export const wrap=n=>(n%stops.length+stops.length)%stops.length;
export function address(fragment){
  return stops.findIndex(s=>fragment==='#'+s.key);
}
export function neighbor(index,key){
  const offsets={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(!Object.hasOwn(offsets,key)||!stops[index])return index;
  const [dx,dz]=offsets[key];
  const move=(n,d)=>(n+d+4)%3-1;
  const {x,z}=stops[index];
  return stops.findIndex(s=>s.x===move(x,dx)&&s.z===move(z,dz));
}
