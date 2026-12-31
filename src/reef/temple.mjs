import {sculpture} from './mesh.mjs';

// A sunken orrery. A colonnade wraps around the plinth. Profiles are
// figures of revolution, from the first submerged step to the cupolas.
export function orrery(){
  const {rings,oval,finish}=sculpture();
  function lathe(id,x,y,z,profile,sides=18){
    const count=profile.length-1;
    rings(id,count,sides,(t,u,v)=>{
      const [h,r]=profile[Math.round(t*count)];
      return [x+r*u,y+h,z+r*v];
    });
  }
  function rail(id,x,y,z,r,tube,tilt=0,slant=0,arc=Math.PI*2){
    rings(id,68,8,(t,u,v)=>{
      const a=t*arc,X=(r+tube*u)*Math.cos(a),Y=(r+tube*u)*Math.sin(a);
      const h=Y*Math.cos(tilt)-v*tube*Math.sin(tilt);
      return [x+X*Math.cos(slant)-h*Math.sin(slant),y+X*Math.sin(slant)+h*Math.cos(slant),
        z+Y*Math.sin(tilt)+v*tube*Math.cos(tilt)];
    });
  }
  function column(x,y,z,w,h){
    lathe(0,x,y,z,[[-1,w*1.25],[.04,w*1.34],[.08,w*1.36],[.16,w],
      [h-.2,w*.9],[h-.13,w*1.16],[h-.05,w*1.32],[h,w*1.32],[h,0]],12);
    for(const dy of [.12,h-.11]){
      lathe(1,x,y+dy,z,[[0,w*1.17],[.05,w*1.19]],12);
    }
  }
  lathe(0,0,-.65,0,[[-1,1.54],[.19,1.54],[.19,1.46],[.33,1.46],[.33,1.35],[.5,1.35],[.5,1.21],[.57,1.21],[.57,0]],48);
  lathe(1,0,-.65,0,[[.47,1.37],[.52,1.37]],48);
  for(const side of [-1,1]){
    column(side*.985,-.076,0,.165,1.41);
    for(let i=0;i<4;i++){
      const x=side*(1.64+i*.52),z=-.35-i*.34;
      const h=[1.28,1.87,1.14,1.48][i];
      column(x,-.46,z,.13,h);
      if(i!==2){
        lathe(2,x,h-.46,z,[[0,.189],[.16,.18],[.28,.12],[.35,.064],[.57,.005]],16);
        oval(3,x,h+.11,z,.051,.051,.051,5,8);
      }
    }
  }
  for(const angle of [.68,1.06,1.44,1.82,2.2,2.58]){
    column(1.125*Math.cos(angle),-.096,-1.125*Math.sin(angle),.078,.58);
  }
  // Vault and brass edge, with a dotted zodiac running along its rim.
  rail(0,0,1.33,0,.986,.173,0,0,Math.PI);
  for(const r of [.87,1.1])rail(1,0,1.33,.127,r,.031,0,0,Math.PI);
  for(let i=0;i<=20;i++){
    const a=i*Math.PI/20;
    const r=i%5===0?.08:.025;
    oval(3,.985*Math.cos(a),1.33+.985*Math.sin(a),.177,r,r,.043,5,8);
  }
  lathe(0,0,-.08,0,[[0,.74],[.11,.74],[.23,.68],[.25,.4],[.41,.36],[.54,.47],[.59,0]]);
  lathe(1,0,.42,0,[[.01,.455],[.073,.487]]);
  // A tilted planet, two crossing orbits and three wandering moons.
  oval(4,0,1.31,0,.38,.38,.38,24,36);
  rail(5,0,1.31,0,.638,.029,1.24,.365);
  rail(6,0,1.31,0,.735,.015,1.01,-.807);
  for(let i=0;i<3;i++){
    const r=[.091,.054,.035][i];
    oval(7+i,0,0,0,r,r,r,8,12);
  }
  return finish();
}
