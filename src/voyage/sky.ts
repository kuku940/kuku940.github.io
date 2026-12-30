import {type Brush,at,glow,random,spark,spot,wash,layer,tau} from './art';
import {planet} from './planets';

export type Passage=0|1|2;
const colors=[
  ['#070e34','#122664','#2e51a3','#8873c9','#ef96bb','#ffcc96','#ffebad','#fb9fa5'],
  ['#031734','#003763','#036780','#33949f','#66dfc4','#e2ffc2','#ffda9a','#ed9598'],
  ['#130c38','#281a60','#493780','#904f9a','#d478ad','#ffc8a4','#fff6b7','#ffd197'],
];
const gases=[
  [[41,93,133],[132,58,109],[110,119,146]],
  [[18,120,114],[35,72,145],[104,137,96]],
  [[63,77,146],[114,79,131],[154,103,90]],
];

function filament(route:Passage,x:number){
  return route===0?.5-.55*x+.055*Math.sin(x*6+1.6)
    :route===1?.26+.15*Math.sin(5.1*x+3.5):.02+.35*x+.05*Math.cos(7*x-1);
}
// Sample a small, tileable noise field at different scales to vary the
// density of stardust across the arc. It is only built on a change of sky.
function cloudNoise(seed:number){
  const rand=random(seed);
  const cells=Float32Array.from({length:4096},()=>rand());
  return (u:number,v:number)=>{
    let x=u|0,y=v|0;
    const a=(x&63),b=(x+1)&63,c=(y&63)*64,d=((y+1)&63)*64;
    const dx=u-x,dy=v-y;
    const f=dx*dx*(3-2*dx),g=dy*dy*(3-2*dy);
    return (cells[c+a]*(1-f)+cells[c+b]*f)*(1-g)+(cells[d+a]*(1-f)+cells[d+b]*f)*g;
  };
}
function haze(c:Brush,w:number,h:number,route:Passage){
  const cols=Math.min(372,Math.ceil(w*.45)),rows=Math.min(218,Math.ceil(h*.3));
  const haze=layer(cols,rows),field=haze.createImageData(cols,rows);
  const pixels=field.data, noise=cloudNoise(22526+route);
  const [a,b,d]=gases[route],aspect=Math.min(2.4,w/h);
  for(let i=0;i<cols;i++){
    const x=i/cols,arc=filament(route,x);
    const first=Math.max(0,Math.floor((arc-.36)*rows/.69));
    const last=Math.min(rows,Math.ceil((arc+.36)*rows/.69));
    for(let j=first;j<last;j++){
      const y=j/rows*.69,u=6+7*aspect*x,v=6+7*y;
      const p=noise(u,v),q=noise(u*2,v*2),r=noise(u*5,v*5);
      const depth=p*.46+q*.32+r*.14+.08*noise(u*12,v*12);
      const dy=(y-arc+(depth-.5)*.16)*8;
      const glow=Math.exp(-dy*dy)*depth;
      const ribbon=Math.exp(-dy*dy*16);
      const fog=Math.max(0,depth-.38);
      const brush=(j*cols+i)*4;
      for(let k=0;k<3;k++){
        pixels[brush+k]=(a[k]*p+b[k]*(1-p))*glow*(.5+1.7*fog)+d[k]*ribbon*fog*.84;
      }
      pixels[brush+3]=Math.min(1,(1-y/.69)*6)*255;
    }
  }
  haze.putImageData(field,0,0);
  c.save();c.globalCompositeOperation='screen';
  c.drawImage(haze.canvas,0,0,w,h*.69);
  c.restore();
}
const glints=['#fffef2','#9aceff','#fff7bc','#ffdfae','#c2faff'];
function curtain(c:Brush,w:number,h:number){
  // Translucent paths of light seen edge-on over the green passage.
  const rand=random(1480);
  c.save();c.globalCompositeOperation='screen';
  for(let band=0;band<2;band++){
    const hue=band?'#56ffcc':'#8c86ff';
    for(let i=0;i<350;i++){
      const x=i/349;
      const y=.307+.052*Math.sin(x*5-1.8)+.032*Math.cos(x*6.9)-.02*Math.sin(x*13+1.1*band)+band*.021;
      const len=(.08+.08*rand()+.12*(1-x))*h;
      const g=c.createLinearGradient(0,y*h,0,y*h-len);
      g.addColorStop(0,hue+'00');g.addColorStop(.037,hue+'a0');
      g.addColorStop(.52,hue+'22');g.addColorStop(1,hue+'00');
      c.fillStyle=g;
      c.globalAlpha=(.22+rand()*.41)*(1-x);
      c.beginPath();c.moveTo(x*w,y*h);c.lineTo((x+.004)*w,y*h);
      c.lineTo((x+.004)*w-len*.28,y*h-len);c.lineTo(x*w-len*.28,y*h-len);
      c.fill();
    }
  }
  c.restore();
}
function dust(c:Brush,w:number,h:number,route:Passage){
  const rand=random(4037+route),scale=Math.min(w/650,h/690);
  const count=Math.min(1500,Math.round(1250*w/h));
  for(let i=0;i<count*2;i++){
    const x=rand(),v=rand(),y=i<count?v*.66:filament(route,x)+(v+rand()+rand()-1.5)*.116;
    if(y<0||y>.61)continue;
    const r=Math.pow(rand(),6),point=glints[Math.floor(5*rand())];
    c.globalAlpha=(.19+rand()*.79)*Math.min(1,(.61-y)*8);
    const radius=Math.max(.42,scale*(.28+r*1.05));
    if(r>.95)glow(c,x*w,y*h,radius*5.4,point+'75');
    spot(c,x*w,y*h,radius,point);
  }
  c.globalAlpha=1;
  for(let i=0;i<29;i++){
    const x=rand()*w,y=(.04+rand()*.49)*h;
    const r=scale*(1.7+rand()*3.2);
    const color=glints[i%5];
    glow(c,x,y,r*3,color+'70');
    at(c,x,y,1,(rand()-.5)*.7,()=>spark(c,0,0,r,color));
  }
}
export function twinkle(c:Brush,t:number,w:number,h:number,route:Passage){
  const rand=random(34387+route);
  const size=Math.min(w/650,h/690);
  for(let i=0;i<15;i++){
    const x=rand()*w,y=rand()*.56*h,s=Math.sin(i*6.7+t*(1+rand()));
    const r=size*(4.2+2.7*s);
    const color=glints[i%5];
    c.globalAlpha=.68+.32*s;
    glow(c,x,y,3*r,color+'68');
    spark(c,x,y,r,color);
  }
  c.globalAlpha=1;
}
export function atmosphere(c:Brush,route:Passage){
  const {width:w,height:h}=c.canvas;
  c.save();
  c.fillStyle=wash(c,0,h,colors[route]);
  c.fillRect(0,0,w,h);
  glow(c,w*.26,h*.72,h*.58,['#ff97a9','#ffe88d','#fff89a'][route]+'af',h*.26);
  haze(c,w,h,route);
  if(route===1)curtain(c,w,h);
  dust(c,w,h,route);
  const slim=w/h<.91;
  const x=slim?.77:route===2?.492:.874;
  const y=slim?.185:route===2?.268:.213;
  at(c,w*x,h*y,Math.min(w/891,h/(slim?900:1020)),0,()=>planet(c,route));
  c.restore();
}
