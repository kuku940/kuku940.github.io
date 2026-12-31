import {lens,mix,lerp} from './lens.mjs';
import {turn} from './model.mjs';

export const wrapTurn=t=>t-Math.floor(t);
export function ease(t){
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}

export function focus(map,i,heading=.18){
  const {w,h}=map.view;
  const [x,,z]=map.sites[i];
  return lens(w,h,[x,.821,z],Math.max(4.152,3.76*h/w),.354,heading,Math.min(.31,.322*w/h));
}

export function trainView(map,track,distance){
  const {w,h}=map.view;
  const [x,,z]=track.at(distance-.648).pos;
  const angle=turn*distance/track.length;
  const heading=-.202+.121*Math.sin(angle*2);
  const s=Math.sin(heading),c=Math.cos(heading);
  // Rise gently over the train as it rounds the back of a tall toy.
  // The horizon stays level even at the central hairpin.
  let lift=0;
  for(let i=-3;i<=3;i++){
    const [px,,pz]=track.at(distance-.648+i*.811).pos;
    let level=0;
    for(const [a,,b] of map.sites){
      const front=(a-px)*s+(b-pz)*c;
      const side=(a-px)*c-(b-pz)*s;
      level=Math.max(level,ease((front+1.16)/2.41)*ease((5.16-front)/2.89)*ease((5.08-Math.abs(side))/3.11));
    }
    lift+=level*(4-Math.abs(i))/16;
  }
  const offset=mix(.855,-.814,lift);
  return lens(w,h,[x-s*offset,.633,z-c*offset],Math.max(5.746,4.825*h/w),
    mix(.431,1.187,lift),heading,Math.min(.338,.392*w/h));
}

export function between(a,b,u){
  const t=ease(u);
  const span=Math.exp(mix(Math.log(a.halfH),Math.log(b.halfH),t))*2;
  return lens(b.w,b.h,lerp(a.target,b.target,t),span,mix(a.tilt,b.tilt,t),
    mix(a.heading,b.heading,t),mix(a.perspective,b.perspective,t));
}

export function nearest(track,distance){
  const d=track.length*wrapTurn(distance/track.length);
  let best=Infinity,stop=0;
  for(const [i,mark] of track.marks.entries()){
    const gap=Math.abs(mark-d),delta=Math.min(gap,track.length-gap);
    if(delta<best){best=delta;stop=i}
  }
  return stop;
}
