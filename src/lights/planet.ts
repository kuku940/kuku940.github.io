import {Formation,blue,ice,white,gold,rose,lilac,indigo,mint,loop,tau,type XYZ} from './lanterns';

export function planet(){
  const f=new Formation();
  // Concentric bands following a tilted globe, with two independently
  // orbiting moons. The rear part of the ring passes behind the planet.
  const tilt=-.27,c=Math.cos(tilt),s=Math.sin(tilt);
  const pole=(x:number,y:number,z:number):XYZ=>[x*c-y*s,x*s+y*c,z];
  f.row(113,lilac,loop(0,0,0,122));
  const bands=[indigo,ice,blue,indigo,lilac,rose,ice,blue,indigo];
  bands.forEach((color,i)=>{
    const y=117*Math.sin((i-4)*.312),r=Math.sqrt(122**2-y*y);
    f.row(Math.round(11+r*.27),color,t=>{
      const a=t*Math.PI;
      return pole(r*Math.cos(a),y+Math.sin(a)*13,r*Math.sin(a));
    },.96);
  });
  f.joint=1;
  for(const [r,n,color] of [[228,146,gold],[252,144,rose],[269,88,lilac]]){
    const start=.080;
    f.row(n,color,t=>{
      const a=(start+t*.84)*tau-Math.PI/2;
      return pole(r*Math.cos(a),r*.234*Math.sin(a),r*.78*Math.sin(a));
    },color===gold?1.12:.94);
  }
  for(const [side,x,y,r] of [[2,187,74,23],[3,-186,-79,15]]){
    f.joint=side;
    f.row(17,side===2?ice:gold,loop(x,y,60,r));
    f.row(9,white,loop(x,y,61,r,r*.35,r*.85,tilt));
  }
  f.joint=0;
  f.star(133,-123,50,18,gold);f.star(-86,-142,-20,12,mint);
  f.star(-250,-40,40,13,white);f.star(-127,137,30,18,rose);f.star(254,21,29,14,ice);
  return f.surround();
}
