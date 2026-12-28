// These are local calendar days, including on 23- and 25-hour days.
export const dayOf = (now = new Date()) =>
  Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;

export const skyIds = ['aurora','honey','halo','snow','comet','eclipse'];
export const skyNames = ['鲸尾极光','蜂蜜流星雨','薄荷星环','粉雪月升','蓝莓彗星','猫眼日环食'];
// The ring of fire is an occasional visitor outside the five-day rotation.
export const skyOf = day => ((day * 3) % 5 + 5) % 5;
export const key = 'bubu:haven:v1';
export const stops = [
  ['moon', '/play/moon/', '去钓月亮', '拍下你喜欢的光，去月海边钓月亮。', '月海边的那束光，还在等你。'],
  ['particles', '/play/particles/', '放场烟花', '湖边的烟花会在这里长成花。', '昨夜的烟花，在草地上开了第二次。'],
  ['radio', '/radio/', '去听电台', '转动电台旋钮，山顶就能收到信号。', '山顶的小电台亮了，今晚有人在听。'],
  ['galaxy', '/play/galaxy/', '发射行星', '发射一颗行星，带一颗小卫星回家。', '你的小卫星正绕着星球散步。'],
  ['binary', '/binary/', '双星寄信', '把信送过双星，山坡上就会有座邮局。', '双星邮局开张了，门口一直亮着灯。'],
  ['race', '/articles/neon-overpass.html', '开一圈夜车', '跑一圈夜路，把赛车带回自己的星球。', '那辆小红车从霓虹公路开回来了。'],
  ['whale','/play/whale/','坐小火车','捏一座山，坐进环星列车。','环星列车捎来了山谷的风。'],
  ['hole', '/play/black-hole/', '去追黑洞', '去黑洞里找找，听说那里藏着一只小鲸鱼。', '黑洞打了个嗝，吐出一只会飞的鲸鱼。'],
  ['star-rail', '/play/star-rail/', '坐星轨特快', '给太空猫画条铁轨，一起去宇宙尽头。', '星轨特快的汽笛声，飘到了营地。'],
];
export const gifts = {
  cloud: {label:'一小片云', sender:'棉花港的裁缝', keepsake:'云朵树', lines:[
    '你寄来的云太软了。我剪下一个角给小猫缝了枕头，剩下的种在你家门前。等它长高了，我们就能在树荫里睡午觉。',
    '我把云晾在绳子上，一夜过去，竟然长出了根。给你寄一棵小小的云朵树，记得用雾浇水。',
    '港口的船都想拿你的云做帆。我只借走一缕风，把会长出新云的那一朵送还给你。',
  ]},
  light: {label:'一束晚霞', sender:'日落岛的守灯人', keepsake:'落日灯', lines:[
    '今天雾很大，我把你的晚霞装进灯里。最后一艘小船也靠岸了。分你一盏，留给晚回家的小猫。',
    '我们这里一年才有一次黄昏。今晚大家为你的晚霞多坐了半小时。我留了一点橘色，做成一盏小灯。',
    '海面把你的晚霞照成了两份。我把水里的那份捞起来，挂在你家门口。你看，它还在晃。',
  ]},
  rain: {label:'一滴星雨', sender:'雨星的花匠', keepsake:'星雨菇', lines:[
    '那滴雨落进我的茶杯，杯底长出一小圈发光的蘑菇。挑了最亮的几朵给你，夜里走路就不会踩到蜗牛了。',
    '你寄来的雨滴里，居然住着一整场夏天。我给你寄几朵雨后的小蘑菇，靠近了还能听见蛙声。',
    '今天收伞的时候，我看见你的雨滴在伞尖跳舞。小蘑菇们学了一夜，非要去你家表演。',
  ]},
  plane: {label:'双星纸飞机', sender:'双星邮差 07 号', keepsake:'风向旗', lines:[
    '你的纸飞机绕着两颗太阳飞了一大圈，落在我的帽檐上。我把航线缝成一面小旗，风吹起来就指向你家。',
    '今天的双星都在打瞌睡，你的飞机从它们中间溜了过去。我把它路过的风也一起寄回来了。',
    '我照着你的折痕学了一下午，终于飞过了那条银河。下次看见橘色小旗，就知道我又来过了。',
  ]},
};
const valid = value => value && typeof value.kind==='string' && Object.hasOwn(gifts,value.kind)
   && Number.isSafeInteger(value.day) && value.day>=0 && value.day<1000000;
export function restore(raw,day=dayOf()){
  let data;
  try{data=JSON.parse(raw)}catch{}
  const seed=Number.isInteger(data?.seed)&&data.seed>=0&&data.seed<1e9 ? data.seed : Math.floor(Math.random()*1e9);
  const name=['桃汽','椰奶','橘子','薄荷','琥珀','小麦','云朵','青柠'][seed%8]+
    ['海','湾','岛','星','镇','屿','港','山谷'][Math.floor(seed/8)%8];
  return {
    seed, name:typeof data?.name==='string'&&data.name.trim()?Array.from(data.name.trim()).slice(0,10).join(''):name,
    born:Number.isInteger(data?.born)&&data.born>=0&&data.born<=day?data.born:day,
    pending:valid(data?.pending)?data.pending:null,
    album:Array.isArray(data?.album)?data.album.filter(valid).slice(0,12):[],
    plants:Array.isArray(data?.plants)?Object.keys(gifts).filter(k=>data.plants.includes(k)):[],
  };
}
export function post(world,kind,day=dayOf()){
  if(world.pending||!valid({kind,day})||world.album.some(item=>item.day>=day))return false;
  world.pending={kind,day};
  return true;
}
export function openLetter(world,day=dayOf()){
  const item=world.pending;
  if(!item||item.day>=day)return false;
  if(!world.plants.includes(item.kind))world.plants.push(item.kind);
  world.album=[item,...world.album].slice(0,12);
  world.pending=null;
  return true;
}
export function reply(world,item){
  const gift=gifts[item.kind];
  return {...gift,line:gift.lines[(item.day+world.seed)%gift.lines.length]};
}
export function recordTuning(){
  try{localStorage.setItem('bubu:recent:/radio/',String(Date.now()))}catch{}
}
export function recordDelivery(){
  try{
    localStorage.setItem('bubu:recent:/binary/',String(Date.now()));
    const world=restore(localStorage.getItem(key));
    if(post(world,'plane'))localStorage.setItem(key,JSON.stringify(world));
  }catch{}
}
