export const wheelRadius=13;
export const deck=830;

export function viaduct(width){
  const scale=Math.max(.43,Math.min(1,width/1200));
  const span=174*scale;
  return {scale,span,arches:Math.ceil(width/span/2)+1};
}

// Anchor the front wheel to the rail. The train runs on its own time,
// including when the visitor turns the clock backwards.
export function carriage(width,t){
  const {scale}=viaduct(width);
  const length=width+550*scale;
  const duration=Math.max(12,Math.min(24,length/(141*scale)));
  const travelled=(t/duration+1/6)%1*length;
  const x=travelled-100*scale;
  return {x,scale,speed:length/duration,period:duration,angle:travelled/(wheelRadius*scale)};
}
