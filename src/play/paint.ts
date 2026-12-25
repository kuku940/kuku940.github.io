// All three skies use the same coordinates. The shorter side spans 480 units.
type Ink=CanvasRenderingContext2D;
export const turn=Math.PI*2;
export const colors=['#ffcb58','#62e3d4','#ff8c60','#f499ca','#b1a1ff','#6ec3ff'];
export function circle(c:Ink,x:number,y:number,r:number,fill:string|CanvasGradient){
  c.fillStyle=fill;
  c.beginPath(); c.arc(x,y,r,0,turn); c.fill();
}
export function glow(c:Ink,x:number,y:number,r:number,color:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
  circle(c,x,y,r,g);
}
export function sparkle(c:Ink,x:number,y:number,r:number,color:string){
  c.fillStyle=color; c.beginPath();
  c.moveTo(x,y-r);
  for(let i=0;i<4;i++){
    const a=i*turn/4;
    c.quadraticCurveTo(x,y,x+r*Math.cos(a),y+r*Math.sin(a));
  }
  c.fill();
}
export function sky(c:Ink,w:number,h:number,tint:string){
  c.fillStyle='#091331';c.fillRect(-w,-h,w*2,h*2);
  glow(c,-w*.43,h*.47,w*.82+120,'#3d4fbb72');
  glow(c,w*.48,-h*.34,w*.69+140,tint+'4a');
  glow(c,0,0,325,tint+'34');
  for(let i=0;i<w*h/115;i++){
    const x=(Math.random()*2-1)*w,y=(Math.random()*2-1)*h;
    c.globalAlpha=.15+Math.random()*.75;
    if(i%59===0)sparkle(c,x,y,3+Math.random()*6,i%2?'#ffd95b':'#fffceb');
    else circle(c,x,y,.3+Math.random()**4*1.1,'#f8faff');
  }
  c.globalAlpha=1;
}
export function planet(c:Ink,x:number,y:number,r:number,color:string,ring=false){
  c.save(); c.translate(x,y); c.rotate(-.37);
  if(r>7)glow(c,0,0,2*r,color+'4f');
  circle(c,0,0,r,color);
  c.save(); c.clip();
  circle(c,r*.42,r*.61,r,'#25174447');
  circle(c,-r*.4,-r*.52,r*.19,'#ffffff80');
  if(r>10){
    c.fillStyle='#fff6d840';c.fillRect(-r,-r*.26,2*r,r*.18);
    c.fillRect(-r,r*.13,2*r,r*.09);
  }
  c.restore();
  if(ring){
    c.beginPath(); c.ellipse(0,0,1.73*r,.36*r,0,-.92,Math.PI+.92);
    c.lineWidth=Math.max(1.5,r*.17); c.strokeStyle='#ffe491'; c.stroke();
  }
  c.restore();
}
export function hole(c:Ink,x:number,y:number,r:number,time:number){
  c.save(); c.translate(x,y);c.rotate(-.32);
  glow(c,0,0,4*r,'#ff5e26cb');
  glow(c,0,0,1.9*r,'#ffe97c');
  // Split the disk at the event horizon so the near edge crosses the dark core.
  for(const front of [false,true]){
    if(front){
      circle(c,0,0,r+2,'#ffefb3');
      circle(c,0,0,r,'#09091c');
      circle(c,1,2,.85*r,'#020318');
    }
    for(let i=0;i<11;i++){
      const scale=1.45+i*.124;
      c.beginPath();
      c.ellipse(0,0,r*scale,r*scale*.17,0,front?0:Math.PI,front?Math.PI:turn);
      c.lineWidth=Math.max(1,r*(i<6 ? .061 : .027));
      c.strokeStyle=['#ff9818','#ffdf6b','#fff9d9','#ffae41','#ff5236','#fd7942','#ff9563','#ff5430aa','#ffc39577','#ff9e4377','#ffd16366'][i];
      c.stroke();
    }
    for(let i=0;i<75;i++){
      const theta=i*2.4+time*(.7+i%7*.19);
      if((Math.sin(theta)>0)!==front)continue;
      const d=r*(1.45+i%19*.09);
      circle(c,d*Math.cos(theta),d*.17*Math.sin(theta),i%6?.7:1.4,'#fff7ab');
    }
  }
  c.restore();
}
