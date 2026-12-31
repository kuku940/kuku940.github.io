import {at,ink,random,spot,stroke,wash,type Brush} from '../voyage/art';
import type {Light} from './sky';

const edge='M-260 12Q-239 1-191 0Q-181-28-143-22Q-145-44-117-55Q-102-76-76-75C-50-137 48-117 57-57Q105-82 131-32Q162-26 158-7Q210-8 262 10';
const bottom='Q209 29 100 29Q50 50-11 33Q-85 44-122 28Q-220 26-260 12Z';

function cumulus(c:Brush,p:Light){
  const glow=p.ice;
  ink(c,edge+bottom,wash(c,-113,42,[glow,p.blue,p.low,p.high]));
  ink(c,'M-204 12Q-178-10-116-4Q-101-41-53-30Q-18-65 24-48Q-4-79 27-86Q61-40 29-18Q56-57 91-46Q130-44 120-11Q147-17 152 8Q80 4 24 26Q-21 8-68 18Q-101 4-204 12',p.high+'54');
  ink(c,'M-155-19Q-124-52-83-46Q-79-14-51-26Q-41-39-14-35Q-61-25-82-3Q-109-18-155-19',glow+'70');
  stroke(c,edge,glow,4.2);
  stroke(c,'M-140-37Q-122-53-101-47M-87-61Q-70-84-38-79M5-102Q33-91 35-70M45-25Q64-55 98-45',glow,3.5);
  spot(c,-122,20,82,glow+'59',3);
  spot(c,193,8,97,glow+'91',4);
  spot(c,128,34,66,glow+'66',3);
}

function cirrus(c:Brush,color:string){
  ink(c,'M-247 0Q-113-8-68-26Q-52-33 6-32L-39-25Q130-48 217-24Q128-32 73-16Q71-13 156-14Q47-8-34-4Q-118 2-247 0Z',color);
  spot(c,-91,8,88,color,2);
  spot(c,179,-10,56,color,3);
}

export function clouds(c:Brush,w:number,p:Light){
  c.save();
  const scale=Math.min(1.25,w/1180);
  const rng=random(41);
  c.lineJoin=c.lineCap='round';
  const sides=[[-.008,323,1.25],[.954,384,1.32],[.33,487,.96],[.733,515,1.29],[.97,205,.46]];
  c.globalAlpha=.81-.44*p.night;
  for(const [x,y,s] of sides){
    at(c,x*w,y,s*scale,0,()=>{
      if(x>.5)c.scale(-1,1);
      cumulus(c,p);
    });
  }
  c.globalAlpha=.55-.41*p.night;
  for(let i=0;i<Math.ceil(w/232);i++){
    const x=w*rng(),y=160+310*rng();
    at(c,x,y,(.29+rng()*.88)*scale,-.06+rng()*.08,()=>cirrus(c,p.ice));
  }
  c.restore();
}
