import {model,turn,light} from './model.mjs';

export const gold=0xffb32f,brass=0xd26024,ivory=0xfff2c9,navy=0x17244f;
export const bulb=light(0xffeb8e);
export function base(tint,ground){
  const {drum,ball,hoop,finish}=model();
  drum(navy,0,-.51,0,.56,.4,1.12,32);
  drum(brass,0,-.668,0,.55,.09,.63,32);
  hoop(gold,0,-.68,0,.624,.041);
  ball(light(tint),0,-.719,0,.327,.128,.327,16);
  drum(0x294268,0,-.281,0,1.13,.34,1.39,40);
  hoop(light(tint),0,-.377,0,1.086,.03,40);
  drum(navy,0,-.128,0,1.38,.18,1.38,40);
  hoop(gold,0,-.207,0,1.349,.064,40);
  hoop(gold,0,-.043,0,1.373,.042,40);
  drum(ground,0,-.019,0,1.361,.042,1.361,40);
  for(let i=0;i<28;i++){
    const a=i*turn/28;
    ball(i%2?bulb:light(tint),1.392*Math.cos(a),-.122,1.392*Math.sin(a),.047,.047,.047,6);
  }
  return finish();
}

// Static pieces share one mesh and shadow. Each moving piece has a pivot
// in island space, so its placement is independent of the camera and map.
export function miniature(ground){
  const m=model(),pieces=[];
  function move(build,pose,glass=false){
    const part=model();
    build(part);
    pieces.push({mesh:part.finish(),pose,glass});
  }
  /** @param {import('./sparks').Dust} [dust] */
  function finish(dust){return {ground,body:m.finish(),pieces,dust}}
  return {m,move,finish};
}
