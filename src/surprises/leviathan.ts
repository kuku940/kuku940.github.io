// Side view of a humpback. The stroke travels from the shoulders along the peduncle,
// then into the flukes. The nearer pectoral fin banks independently on the dive.
type Brush=CanvasRenderingContext2D;
const pi=Math.PI;
export function shine(c:Brush,x:number,y:number,r:number,color:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
export function glint(c:Brush,x:number,y:number,r:number,color:string){
  c.beginPath();c.moveTo(x,y-r*1.35);
  c.quadraticCurveTo(x+r*.08,y-r*.09,x+r,y);
  c.quadraticCurveTo(x+r*.08,y+r*.09,x,y+r*1.35);
  c.quadraticCurveTo(x-r*.08,y+r*.09,x-r,y);
  c.quadraticCurveTo(x-r*.08,y-r*.09,x,y-r*1.35);
  c.fillStyle=color;c.fill();
}
const stars=Array.from({length:380},(_,i)=>({
  x:(i*417.37)%530-264,y:Math.sin(i*29.9)*.57+Math.cos(i*12.43)*.39,
  phase:i*2.391,r: i%17===0?4.5: .5+i%5*.36
}));
export function leviathan(c:Brush,t:number,detail:boolean){
  const wave=t*2.55, bend=Math.sin(wave-.5)*34,tail=Math.sin(wave-1.55)*62-25;
  const teal='#80fcff',ice='#ecfffb',gold='#ffe498';
  function path(d:string,fill:string|CanvasGradient='',edge:string|CanvasGradient='',weight=2){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=weight;c.stroke(p)}
    return p;
  }
  function gradient(x:number,y:number,ex:number,ey:number,colors:string[]){
    const g=c.createLinearGradient(x,y,ex,ey);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  const scale=gradient(0,-119,5,103,['#a7fff7','#269ccd','#173e96','#281f74','#5662dc','#71fff8']);
  const fins=gradient(0,-44,0,96,['#78fbff','#2656af','#504dba','#a2fffb']);
  const edge=gradient(-240,-85,221,86,['#8788fa',teal,'#fcffdf','#ffc69d']);
  c.save();c.translate(-232,tail);c.rotate(Math.cos(wave-1.55)*-.42);
  path('M27 -6C-7 -6 -26 -71 -101 -63C-76 -42 -94 -21 -53 -5C-75 7 -82 38 -111 54Q-52 68 -11 23L25 8Z',fins,teal,3);
  path('M-97 -62Q-63 -49 -59 -30Q-35 -12 -20 -9M-101 52Q-66 46 -26 13','',ice,2);
  for(let i=0;i<5;i++)path('M-18 3Q-63 '+(21+i*6)+' -84 48','',i===2?gold:'#72d4fc6e',1.4);
  glint(c,-60,-37,4,gold);glint(c,-48,32,5,ice);
  c.restore();
  // Far fin, dorsal fin and flexible body.
  path('M102 36Q171 98 233 112Q218 70 169 30Z',fins,teal);
  path('M-125 '+(bend-12)+'Q-101 -42 -136 -59Q-80 -61 -43 -32Z',fins,teal);
  const body=path('M-235 '+(tail-10)+'C-126 '+(bend+18)+' -74 '+(bend-88)+' 63 -107C202 -138 316 -79 319 -13C321 41 255 80 148 90C18 103 -78 '+(bend+43)+' -139 '+(bend+28)+'Q-197 '+(bend+19)+' -235 '+(tail+10)+'Z',scale,edge,3.2);
  c.save();c.clip(body);
  shine(c,40,-62,164,'#75ffe668');shine(c,184,-99,116,'#8c8affb0');
  // Swirls in the skin drift at a different speed to the star field.
  for(let i=0;i<11;i++){
    const y=-24+Math.cos(t*1.35+i*.12)*22;
    path('M-218 '+(tail+7+i*2)+' C-82 '+(bend+78)+' 22 '+(y-80+i*4.1)+' 123 '+(y+i*2)+' S262 '+(-126+i*3)+' 341 -52','',i===2?'#c3ffee84':'#84f9ff26',i===2?2.5:4);
  }
  const amount=detail?stars.length:120;
  for(let i=0;i<amount;i++){
    const a=stars[i],x=(a.x+264+t*12)%530-244;
    const y= a.y*(18+76*(x+244)/530)+Math.sin(x*.015+t*.5)*20+(x<0?bend*(-x/210):-17);
    const r=a.r*(.7+.3*Math.sin(t*3+a.phase));
    const color=i%3===0?gold:i%3===1?ice:teal;
    if(i%17===0)glint(c,x,y,r,color);
    else {c.fillStyle=color;c.fillRect(x,y,r,r)}
  }
  const points=[[-105,bend-3],[-56,-17],[-12,1],[41,-39],[90,-25],[127,-70],[158,-41]];
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.strokeStyle='#fff5ba9c';c.lineWidth=1.4;c.stroke();
  for(const [x,y] of points){shine(c,x,y,14,'#ffdc6377');glint(c,x,y,5.6,gold)}
  path('M-180 21Q71 115 272 14L327 -5V125H-142Z',gradient(10,15,34,95,['#fff3d7','#ffdbac','#ffaf90','#9cc3fc']),ice,2.5);
  for(let i=0;i<12;i++)path('M'+(314-i*20)+' '+(3+i*6)+'q-45 58 -150 81','',i%2?'#c179858f':'#fffcedbd',2.2);
  path('M-125 -33Q-8 -121 110 -107Q218 -111 281 -66M-75 -21Q-30 -61 17 -72','',ice,3);
  path('M-72 -31Q102 -153 259 -76','',teal,7);
  path('M111 -94Q168 -106 215 -83M229 -79L241 -75','',ice,3.4);
  path('M244 7Q268 30 316 -8','', '#131c5a',4.6);
  path('M242 7Q266 28 311 -5','',gold,1.6);
  c.restore();
  // An eye and a tiny blush keep the same expression as the camp whale.
  c.save();c.translate(207,-9);c.scale(1,1-.86*Math.pow(Math.max(0,Math.cos(t*2-2.5)),130));
  c.beginPath();c.ellipse(0,0,10,13,.1,0,pi*2);c.fillStyle='#0c1942';c.fill();
  c.lineWidth=2;c.strokeStyle=teal;c.stroke();
  glint(c,2,-4,4.8,ice);glint(c,-4,5,2.2,gold);c.restore();
  path('M180 10l-4 6m12 -6l-4 6m12 -6l-4 6','', '#ffb4a0',3.3);
  c.save();c.translate(89,36);c.rotate(.27*Math.sin(wave+.65));
  path('M-17 0Q-59 10 -76 45Q-113 100 -178 118C-97 149 -6 92 34 12',fins,teal,3);
  path('M-151 120Q-66 112 1 35M-81 80L-51 54','',ice,2);
  for(let i=0;i<9;i++)glint(c,-13-i*13,44+10*i-2*Math.cos(i),i===4?5:2.5,i%3?teal:gold);
  c.restore();
}
