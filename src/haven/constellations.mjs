import {pinKey,entry} from '../lake/folios.mjs';
import {whale} from '../lake/whale.mjs';

const cat={name:'眯眼猫座',ink:2,lines:[
  [[-104,-23],[-93,-89],[-83,-108],[-44,-72],[-24,-76],[12,-76],[40,-71],[85,-108],[98,-71],[103,-26],
    [119,2],[121,30],[109,61],[86,82],[49,96],[0,100],[-54,94],[-91,79],[-112,60],[-123,28],[-120,2],[-104,-23]],
  [[-76,17],[-57,4],[-37,17]],[[33,17],[54,4],[73,17]],
  [[-31,42],[-21,53],[-9,50],[0,35],[10,49],[24,53],[33,42]],
  [[-8,29],[8,29],[0,35],[-8,29]],
  [[-159,12],[-99,26]],[[-151,64],[-98,47]],[[97,27],[159,14]],[[99,48],[152,62]]
]};
const boat={name:'晚风帆船座',ink:0,lines:[
  [[-148,34],[4,34],[145,34],[95,82],[-97,82],[-148,34]],
  [[2,34],[2,-110],[-53,-57],[-96,12],[2,12]],
  [[24,-83],[110,14],[24,14],[24,-83]],
  [[2,-110],[65,-100],[2,-78]],
  [[-157,98],[-112,98]],[[-71,104],[-15,104]],[[45,100],[116,100]],
  [[-156,-62],[-138,-73],[-122,-58],[-105,-70],[-86,-63]]
]};

// Built-ins have stable ids and don't occupy one of the six personal slots.
export const loans=Object.entries({whale,cat,boat}).map(([id,work])=>{
  const key='bubu:borrow:v1:'+id;
  return {key,work,raw:key,at:0};
});
function find(store,key){
  return loans.find(item=>item.key===key)??entry(store,key);
}
// Keep only a reference, so deleting a drawing removes it from the sky too.
export function pinned(store){
  return find(store,store.getItem(pinKey));
}
export function pin(store,next,previous){
  const current=pinned(store);
  if(current?.key!==previous?.key||current?.raw!==previous?.raw)return false;
  if(next){
    const saved=find(store,next.key);
    if(!saved||saved.raw!==next.raw)return false;
    store.setItem(pinKey,next.key);
  }else store.removeItem(pinKey);
  return true;
}
