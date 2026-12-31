import {stops} from './stops.mjs';
import {base} from './isles.mjs';
import {type display,type Mesh,type Transform} from './display';
import {type Dust,type Emit} from './sparks';
import {add} from './lens.mjs';
import {tower} from './clock.mjs';
import {aquarium} from './aquarium.mjs';
import {camera} from './camera.mjs';
import {theatre} from './theatre.mjs';
import {showcase} from './showcase';
import {harbor} from './harbor.mjs';
import {observatory} from './observatory.mjs';
import {globe} from './globe.mjs';
import {wheel} from './wheel.mjs';

type Toy={
  ground:number;
  body:Mesh;
  pieces:{mesh:Mesh;pose:(t:number)=>Transform&{pos:number[]};glass:boolean}[];
  dust?:Dust;
};
const recipes:Record<string,()=>Toy>={
  reef:aquarium,album:camera,cinema:theatre,lights:showcase,
  voyage:harbor,clock:tower,lake:observatory,crystal:globe,wheel
};

export function pavilions(show:ReturnType<typeof display>){
  const items=stops.map(({key,tint})=>{
    const {body,pieces,ground,dust}=recipes[key]();
    const floor=show.upload(base(Number.parseInt(tint.slice(1),16),ground));
    const house=show.upload(body);
    const motion=pieces.map(p=>({...show.upload(p.mesh),pose:p.pose,glass:p.glass}));
    function paint(pos:number[]){
      floor.paint({pos});house.paint({pos});
    }
    function dispose(){
      floor.dispose();house.dispose();
      for(const part of motion)part.dispose();
    }
    return {motion,paint,dust,dispose};
  });
  show.shadows(items.map(item=>()=>item.paint([0,0,0])));
  function draw(i:number,pos:number[],time:number,emit:Emit,density:number){
    const item=items[i];
    show.island(i,pos);item.paint(pos);
    for(const part of item.motion){
      const local=part.pose(time);
      const place={...local,pos:add(pos,local.pos)};
      if(part.glass)show.glass(()=>part.paint(place));
      else part.paint(place);
    }
    item.dust?.(time,emit,density);
  }
  return {draw,dispose(){for(const item of items)item.dispose()}};
}
