// Coordinates below are CSS pixels. The orbital solver uses model units.
const tau=Math.PI*2;
function flare(c,x,y,r,color){
  c.fillStyle=color;
  c.beginPath();
  c.moveTo(x,y-r);
  c.quadraticCurveTo(x+r*.09,y-r*.08,x+.77*r,y);
  c.quadraticCurveTo(x+r*.09,y+r*.08,x,y+r);
  c.quadraticCurveTo(x-r*.09,y+r*.08,x-.77*r,y);
  c.quadraticCurveTo(x-r*.09,y-r*.08,x,y-r);c.fill();
}
function route(view,t){
  const {w,h,tower}=view;
  const u=1-t;
  // A cubic air corridor through the central port.
  return {x:-.05*w*u**3+3*t*u*u*w*.23+3*t*t*u*w*.60+t**3*tower.x,
    y:.38*h*u**3+3*t*u*u*h*.97+3*t*t*u*h*.034+t**3*tower.y};
}
function rocket(c,x,y,a){
  c.save();c.translate(x,y);c.rotate(a);
  c.fillStyle='#ff9b32';
  c.beginPath();c.moveTo(-14,-6);c.lineTo(-44,0);c.lineTo(-14,6);c.fill();
  c.fillStyle='#fb6644';
  c.beginPath();c.moveTo(-4,-4);c.lineTo(-18,-14);c.lineTo(-15,0);
  c.lineTo(-18,14);c.lineTo(-4,4);c.fill();
  c.fillStyle='#fff5ca';
  c.beginPath();c.moveTo(23,0);c.quadraticCurveTo(10,-14,-14,-7);
  c.lineTo(-14,7);c.quadraticCurveTo(10,14,23,0);c.fill();
  c.strokeStyle='#1a3754';c.lineWidth=2;c.fillStyle='#76eaff';
  c.beginPath();c.arc(3,0,4.7,0,tau);c.fill();c.stroke();
  c.restore();
}
export function homeLights(c,view,time){
  const t=Math.min(1,time/6.4);
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<=78;i++){
    const u=i/78,p=route(view,u);
    const lit=Math.max(0,1-Math.abs(t-u)*14);
    const wave=Math.sin(time*2+i*.28)*3+12;
    c.globalAlpha=.60+lit*.4;
    for(const side of [-1,1]){
      const tint=side===-1?'#69ecfc':'#ffd26b';
      c.shadowBlur=6+lit*7;c.shadowColor=tint;
      flare(c,p.x,p.y+wave*side,2.6+lit*5+(i%6===0?3:0),tint);
    }
  }
  c.restore();
  const p=route(view,t),q=route(view,t-.01);
  rocket(c,p.x,p.y,Math.atan2(p.y-q.y,p.x-q.x));
}
export function twinkle(c,{w,h},time){
  c.save();c.globalCompositeOperation='lighter';
  for(let i=1;i<70;i++){
    const x=i*697.226%w,y=i*i*389.17%h;
    c.globalAlpha=.32+.31*Math.sin(time*(.75+i%4*.19)+i);
    flare(c,x,y,i%3?3:5,i%2?'#ffdf85':'#dcfaff');
  }
  c.restore();
}
export function nova(c,x,y,age,size){
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
  const flash=(1-age)**2;
  c.globalAlpha=flash;
  for(let i=0;i<65;i++){
    const a=i*2.399,d=(.28+((i*41)%61)/76)*size;
    const dx=Math.cos(a)*d,dy=Math.sin(a)*d;
    c.strokeStyle=i%3?'#ffa05c':'#9edbff';
    c.lineWidth=i%3+1;
    c.beginPath();c.moveTo(age*age*dx,age*age*dy);
    c.lineTo(dx*age,dy*age);c.stroke();
    if(i%4===0)flare(c,dx*age,dy*age,9,'#fff9c5');
  }
  c.scale(2.2,.48);
  flare(c,0,0,220*flash,'#fff6bd');
  c.restore();
}
