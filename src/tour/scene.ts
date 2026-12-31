import {display,type GL,type View} from './display';
import {sky} from './sky';
import {sparks,type Emit} from './sparks';
import {pavilions} from './pavilions';
import {islandMap,visible} from './lens.mjs';
import {rail} from './rail.mjs';
import {bridge} from './bridge.mjs';
import {train,cars} from './locomotive.mjs';

export function layout(w:number,h:number){
  const map=islandMap(w,h)!;
  return {...map,track:rail(map.dx,map.dz)};
}
export type Layout=ReturnType<typeof layout>;

function exhaust(track:Layout['track'],s:number,t:number,emit:Emit){
  for(let i=0;i<19;i++){
    const u=(i/19+t*.739)%1;
    const [x,,z]=track.at(s+.16-u*1.069).pos;
    emit(x+.078*Math.sin(u*9),.546+.679*u,z+.053*Math.cos(t*2+i),.103+.31*u,
      i%4?0xffecc9:0x83e6ff,.69*(1-u));
  }
}

export function scene(gl:GL){
  const show=display(gl),air=sky(gl),dust=sparks(gl);
  const islands=pavilions(show);
  const vehicles=train().map(m=>show.upload(m));
  const emit=dust.emitAt([0,0,0]);
  let previous:Layout|undefined,rails:ReturnType<typeof show.upload>;
  function paint(map:Layout,pose:View,distance:number,time:number){
    const {sites,track}=map;
    if(!previous||previous.dx!==map.dx||previous.dz!==map.dz){
      rails?.dispose();rails=show.upload(bridge(track));
      previous=map;
    }
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
    air.paint(pose,time);show.begin(pose);
    for(const [i,pos] of sites.entries()){
      if(!visible(pose,[pos[0],.83,pos[2]],2.16))continue;
      islands.draw(i,pos,time,dust.emitAt(pos),pose.h/(pose.halfH*2));
    }
    show.island();rails.paint();
    const route=cars(track,distance);
    vehicles.forEach((car,i)=>car.paint(route[i]));
    exhaust(track,distance,time,emit);
    dust.paint(pose);
  }
  function dispose(){
    for(const item of vehicles)item.dispose();
    rails?.dispose();dust.dispose();air.dispose();islands.dispose();show.dispose();
  }
  return {paint,dispose};
}
