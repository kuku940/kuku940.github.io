// Only the last event code leaves the sandbox. Star names and wishes stay private.
import {recordDelivery} from '../haven/world.mjs';
const key='bubu:orbit-news:v1';
export const reports={
  nova:['一颗太阳提前下班','附近居民连夜撤离。天文台在现场捡到半根橘色猫毛，嫌疑人坚称自己只碰了一下那个红按钮。'],
  hole:['黑洞吃掉了罚单','太空交警刚开出一张违停罚单，连同开罚单的那条街，一起消失在事件视界里。'],
  merge:['两颗星球合并了','两个文明开了四百年的会，终于通过第一项决议。火锅可以有两个锅底。'],
  crash:['行星一头扎进太阳','这颗星球刚刚发明 Wi-Fi。最后一条发出的消息是「怎么突然只有一格信号了」。'],
  mail:['一封绕过双星的信','邮戳还烫着呢。信封里只有一小截橘围巾，和一张纸条。「调到 233.3，我有句话想当面说。」'],
};
export function publish(event){
  if(event==='mail')recordDelivery();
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
