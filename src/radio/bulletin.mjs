// The postmark travels once in this tab. Names and wishes stay private.
import {recordDelivery} from '../haven/world.mjs';
const key='bubu:orbit-news:v1';
export const reports={
  nova:['一颗太阳提前下班','附近居民连夜撤离。天文台在现场捡到半根橘色猫毛，嫌疑人坚称自己只碰了一下那个红按钮。'],
  hole:['黑洞吃掉了罚单','太空交警刚开出一张违停罚单，连同开罚单的那条街，一起消失在事件视界里。'],
  merge:['两颗星球合并了','两个文明开了四百年的会，终于通过第一项决议。火锅可以有两个锅底。'],
  crash:['行星一头扎进太阳','这颗星球刚刚发明 Wi-Fi。最后一条发出的消息是「怎么突然只有一格信号了」。'],
  mail:['一封绕过双星的信','邮戳还烫着呢。信封里只有一小截橘围巾，和一张纸条。「调到 233.3，我有句话想当面说。」'],
};
const letters=[
  ['橘围巾湾','码头那只白猫把围巾拆短了一截，塞进信封。「调到 233.3，另一头还在我这儿。」','等你回家'],
  ['背光面','这里一年只天亮两次。今天多了一次，因为你寄来的星星刚好从窗前经过。','天亮了'],
  ['流星中转站','那颗星说它想歇一会儿。我给它铺好床，口袋里掉出来好多还没来得及实现的愿望。','好梦成真'],
  ['潮汐码头','今天的潮水送来一封有点湿的信。我把它夹在两颗太阳之间晾干了，闻起来像晒过的被子。','晚安呀'],
];
export function postmark(number,year){
  if(!Number.isSafeInteger(number)||number<1||!Number.isSafeInteger(year)||year<0)return;
  const [port,line,wish]=letters[(number-1)%letters.length];
  return {title:port+'的回信',line:'双星历第 '+year+' 年，第 '+number+' 封信送达。'+line,wish};
}
export function takeLetter(){
  try{
    const stamp=sessionStorage.getItem(key+':postmark');
    sessionStorage.removeItem(key+':postmark');
    if(stamp){
      const {number,year}=JSON.parse(stamp);
      return postmark(number,year);
    }
  }catch{}
}
export function publish(event,number,year){
  if(event==='mail')recordDelivery();
  try{
    if(event==='mail')sessionStorage.setItem(key+':postmark',JSON.stringify({number,year}));
    else sessionStorage.removeItem(key+':postmark');
  }catch{}
  try{localStorage.setItem(key,event);localStorage.removeItem(key+':read')}catch{}
}
export function latest(){
  try{
    const event=localStorage.getItem(key);
    if(Object.hasOwn(reports,event))return event;
  }catch{}
}

export function unread(){
  try{return !localStorage.getItem(key+':read')}catch{return false}
}
export function markRead(event){
  try{if(event===latest())localStorage.setItem(key+':read','1')}catch{}
}
