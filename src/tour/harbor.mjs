import {miniature,gold,brass,ivory,navy,bulb} from './isles.mjs';
import {star} from './props.mjs';
import {cloudwhale,flukes,rider} from './cloudwhale.mjs';
import {turn,light,rotation} from './model.mjs';
import {add,scale} from './lens.mjs';

function beacon(m){
  const {drum,hoop,box,ball}=m;
  const red=0xda3342;
  drum(navy,0,.059,0,.276,.117,.257,16);
  for(let j=0;j<4;j++)drum(j%2?ivory:red,0,.185+j*.168,0,.218-.017*j,.17,.201-.017*j,16);
  for(const y of [.197,.514])box(navy,0,y,.222-.107*y,.079,.143,.047);
  drum(navy,0,.776,0,.231,.084,.231,20);
  hoop(gold,0,.807,0,.23,.021);
  drum(bulb,0,.921,0,.129,.21,.129,16);
  for(let i=0;i<5;i++){
    const a=i*turn/5;
    drum(navy,.149*Math.cos(a),.92,.149*Math.sin(a),.016,.226,.016,6);
  }
  drum(red,0,1.122,0,.214,.202,.031,16);
  ball(gold,0,1.242,0,.061);
}

function flight(t){
  const yaw=-.34+.144*Math.sin(.77*t),roll=.078*Math.cos(1.66*t);
  return {angles:[yaw,0,roll],pos:[.053+.098*Math.sin(.91*t),1.181+.091*Math.sin(t*1.66),.227]};
}

export function harbor(){
  const {m,move,finish}=miniature(0x3279bd);
  const {rod,local,ball,drum}=m;
  local(-.819,0,-.611,[],()=>beacon(m));
  for(let i=0;i<7;i++){
    const x=-.405+i*.154;
    m.rounded(i%2?0xd87b35:0xffb960,x,.133,.789,.149,.074,.385,.023,1);
    if(i%3===0)for(const z of [.63,.947]){
      drum(brass,x,.13,z,.038,.26,.042,8);
      ball(bulb,x,.261,z,.042,.042,.042,8);
    }
  }
  for(let j=0;j<13;j++){
    const a=.546+j*2.433,r=.74+.281*Math.sin(j*33.13);
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(z>.46||x<-.58&&z<-.3)continue;
    for(let i=0;i<3;i++){
      const length=i===1?.226:.119;
      ball(j%3?0xd6faff:0x91dbff,x+.142*(i-1),.098,z,length,length*.733,length);
    }
  }
  for(let j=0;j<11;j++){
    const a=.75+j*.596;
    const x=Math.cos(a)*1.123,z=Math.sin(a)*1.123;
    rod(light(0x7deff6),[x-.123,.018,z],[x+.123,.018,z],.012,.012,6);
  }
  for(const [x,y,z] of [[.936,.916,-.614],[-1.066,1.825,-.101],[.856,1.999,.119]]){
    move(p=>star(p,0,0,0,.122,bulb),t=>({pos:[x,y+.121*Math.cos(t*1.8+x),z],angles:[0,0,t*.584+x]}));
  }
  move(p=>{
    cloudwhale(p);
    p.local(.134,.476,0,[.694],()=>rider(p));
  },flight);
  move(flukes,t=>{
    const {angles,pos}=flight(t);
    const [x,y]=rotation(...angles);
    return {pos:add(pos,add(scale(x,-.795),scale(y,.18))),angles:[angles[0],0,angles[2]+.43*Math.sin(1.66*t-.8)]};
  });
  return finish();
}
