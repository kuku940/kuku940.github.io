// Coordinates are local to the crown. Mirror the mechanism for the left bell.
export const contact=.18,delay=.26;
const ease=t=>t*t*(3-2*t);
const rest=-.84,impact=.14;
export function mechanism(age){
  const dt=age-contact;
  let angle=rest;
  if(age>=0&&dt<0)angle=rest+(impact-rest)*(age/contact)**2;
  if(dt>=0&&dt<.5)angle=impact+(rest-impact)*ease(Math.min(1,dt/.5));
  const t=Math.max(0,dt);
  const swing=-.32*Math.exp(-3.4*t)*Math.sin(17*t);
  const clapper=.36*Math.exp(-3.1*t)*Math.sin(24*t);
  return {angle,swing,clapper,pulse:dt<0?0:Math.exp(-6*t),
    x:45+64*Math.cos(angle),y:-35+64*Math.sin(angle)};
}

export function bob(seconds){
  const angle=.26*Math.cos(Math.PI*(seconds%2));
  return {angle,x:-294*Math.sin(angle),y:150+294*Math.cos(angle)};
}
