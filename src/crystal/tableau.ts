import {type Brush,at} from '../voyage/art';
import {harbor,sails} from '../voyage/harbor';
import {grove,flies} from '../voyage/grove';
import {beacon,beam} from '../voyage/beacon';
import {crew} from '../voyage/pilot';
import {type Passage} from '../voyage/sky';

const islands=[
  {x:31,y:131,s:.82,draw:harbor,light:sails},
  {x:24,y:139,s:.745,draw:grove,light:flies},
  {x:38,y:138,s:.82,draw:beacon,light:beam}
];
export function model(c:Brush,route:Passage){
  const {x,y,s,draw}=islands[route];
  at(c,x,y,s,0,()=>draw(c));
}
export function lights(c:Brush,route:Passage,t:number){
  const {x,y,s,light}=islands[route];
  at(c,x,y,s,0,()=>light(c,t,1));
}
export function swim(c:Brush,t:number,lift=0){
  const x=-64+10*Math.sin(t*.58);
  const y=-130+7*Math.sin(t*1.13)-lift*8;
  at(c,x,y,.64,-.081+.025*Math.sin(t*1.34),()=>crew(c,t,lift));
}
