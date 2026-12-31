import {sculpture} from './mesh.mjs';
export function dice(seed){
  let state=seed;
  return ()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state/4294967296;
  };
}
export function sand(x,z){
  return -1.55+.14*Math.sin(x*4+z*.88)+.067*Math.cos(z+x*2.7)+
    .023*Math.sin(x*14+z*3)+.019*Math.cos(z*5+x*27);
}
export function seafloor(){
  const {rings,sheet,finish}=sculpture();
  const roll=dice(178);
  // X and Y in window units, Z in world units, with a channel of sand
  // left open between the observatory and the windward reef.
  sheet(0,52,100,(t,u)=>{
    const z=-28+27*t;
    const x=(2*u-1)*(1.57-z/5);
    return [x,sand(x,z),z];
  });
  function basalt(id,x,y,z,w,h,r,lean){
    const seed=roll()*6.28;
    rings(id,8,10,(t,u,v)=>{
      const cover=Math.pow(Math.max(0,Math.sin(t*Math.PI)),.29);
      const crumple=.82+.11*Math.cos(u*3.87+seed+t*6.24)+.15*roll();
      const k=cover*crumple;
      return [x+u*w*k+lean*h*t,y+(t-.51)*h,z+v*r*k];
    });
  }
  for(let i=0;i<74;i++){
    const z=-26+roll()*10;
    const x=(roll()*2-1)*5.8;
    const height=1.03+.44*Math.cos(x*2.92)+.84*roll()+(Math.abs(x)>.3?1:.15);
    basalt(1,x,-2.2,z,.43+roll()*.56,height,1+roll(),.031);
  }
  for(const side of [-1,1]){
    for(let i=0;i<44;i++){
      const z=-15+12*roll();
      const d=(1-z/7.5);
      const edge=.68+.64*roll();
      const h=.45+roll()*.81;
      const y=-d*(.76-.19*(edge-1)+.09*Math.sin(z*.84)+roll()*.26);
      basalt(2,edge*d*side,y,z,(.15+roll()*.15)*d,h*d,1.27,.062*side);
    }
  }
  for(let i=0;i<105;i++){
    const z=-12+9.5*roll(),x=(roll()*2-1)*(1-z/7.5);
    const w=.039+roll()**2*.24;
    basalt(3,x,sand(x,z)-.024,z,w,w*(1+roll()),w*4,.08);
  }
  return finish();
}
