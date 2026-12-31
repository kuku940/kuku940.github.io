import {type Brush,type Pigment,tau,spot,glow} from '../voyage/art';

export const shadow='#160f2f',ember='#743638',lemon='#fff4a9',foil='#f5af4e',sea='#7ff3e0';

export function sweep(c:Brush,r:number,colors:string[],tilt=.2){
  const g=c.createLinearGradient(-r,-r*tilt,r,r*tilt);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
export function spun(c:Brush,turn=0){
  const colors=['#ffda74','#bf5b2c','#ffc558','#fff3a2','#f8b143','#9e422a','#e89942','#fee787',
    '#fff8cb','#f8c95c','#ad492c','#f9a540','#fff594','#d57532','#b54a24','#ffda74'];
  if(!c.createConicGradient)return sweep(c,290,colors);
  const g=c.createConicGradient(turn,0,0);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
export function ring(c:Brush,r:number,color:Pigment,width=1){
  c.strokeStyle=color;c.lineWidth=width;
  c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
}
export function strokeLine(c:Brush,x:number,y:number,x1:number,y1:number,color:Pigment,width=1){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();
}
export function jewel(c:Brush,x:number,y:number,r:number,lit:boolean){
  spot(c,x,y+1.4,r+2,shadow);
  spot(c,x,y,r+1,foil);
  spot(c,x,y,r,lit?'#c03a2e':'#154172');
  spot(c,x,y+.12*r,.84*r,lit?'#fc7851':'#258da2');
  spot(c,x,y,.64*r,lit?'#ffd060':'#46dac5');
  spot(c,x-.2*r,y-.23*r,.36*r,'#fffbc8');
  if(lit)glow(c,x,y,r*3,'#ffa53c8a');
}
