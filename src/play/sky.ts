import {peaks,waterline} from "./lake";
import {circle,glow,random,sparkle,type Ink} from './paint';
import type {Toy} from './catalog';

function noiseField(seed:number){
  const roll=random(seed),field=Float32Array.from({length:65536},roll);
  const read=(x:number,y:number)=>field[(x&255)+((y&255)<<8)];
  return (x:number,y:number)=>{
    const l=Math.floor(x),t=Math.floor(y);
    let a=x-l,b=y-t;
    a*=a*(3-2*a);b*=b*(3-2*b);
    return (1-b)*((1-a)*read(l,t)+a*read(l+1,t))+b*((1-a)*read(l,t+1)+a*read(l+1,t+1));
  };
}
// Layer a turbulent nebula at low resolution once, then draw sharp stars on top.
function clouds(c:Ink,w:number,h:number,mode:Toy['id']){
  const field=noiseField(343),dust=mode==='particles',warm=mode==='black-hole';
  const layer=document.createElement('canvas');
  const width=layer.width=Math.ceil(w*1.12),height=layer.height=Math.ceil(h*1.12);
  const ctx=layer.getContext('2d')!;
  const pixels=ctx.createImageData(width,height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=x/width-.5,v=y/height-.5;
    const X=x/155,Y=y/155;
    const f=field(X,Y),q=field(X+7,Y+2);
    let n=0;
    for(let i=1;i<=64;i*=2)n+=(field((X+q)*i,(Y+f)*i)-.5)/i**.68;
    const d=v+u*(dust ? .52 : -.52)+(f-.5)*.38+n*.18;
    const band=Math.exp(-Math.abs(d)*7);
    const light=band*(.34+Math.abs(n+.08)*1.9)+.08*(q+f+n);
    const edge=dust?Math.pow(Math.max(0,v+.54),3):0;
    const split=(u+.5)*.59+q*.41;
    const j=(x+y*width)*4;
    pixels.data[j]=4+light*(warm?38+split*58:dust?61:17)+edge*218;
    pixels.data[j+1]=7+light*(warm?19:dust?28:29+split*50)+edge*77;
    pixels.data[j+2]=23+light*(warm?115-split*66:114)+edge*186;
    pixels.data[j+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  c.drawImage(layer,-w,-h,2*w,2*h);
}
function lake(c:Ink,w:number,h:number){
  const roll=random(120),base=waterline(h);
  glow(c,.35*w,base,Math.min(w,270),'#ff9b6999');
  const moonX=.74*w,moonY=-.62*h;
  glow(c,moonX,moonY,73,'#ffef8a5a');
  c.save();c.translate(moonX,moonY);c.rotate(.54);
  c.fillStyle='#fff8bd';c.beginPath();c.arc(0,0,16,-Math.PI/2,Math.PI/2,true);
  c.bezierCurveTo(-11,9,-11,-9,0,-16);
  c.fill();c.restore();
  for(let l=0;l<3;l++){
    if(l===1)peaks(c,w,h);
    const offset=roll()*14;
    let y=base;
    c.fillStyle=['#624392','#302664','#100f36'][l];
    c.beginPath();c.moveTo(-w,base);
    for(let x=-w;x<=w+2;x+=2){
      const edge=Math.abs(x/w);
      const slope=Math.cos(x/48+offset)*.28+Math.sin(x/23+offset)*.13;
      y=base-3-(.15+edge*edge*.97+slope)*([65,48,26][l])-4*roll();
      y=Math.min(y,base-1);
      c.lineTo(x,y);
    }
    c.lineTo(w,base);c.fill();
  }
  const water=c.createLinearGradient(0,base,0,h);
  water.addColorStop(0,'#a3589c');water.addColorStop(.23,'#48317b');water.addColorStop(1,'#0a1036');
  c.fillStyle=water;c.fillRect(-w,base,2*w,h-base);
  for(let i=0;i<w*3;i++){
    const f=roll(),x=2*w*roll()-w;
    c.fillStyle=i%3?'#0f1b523f':'#e8a1ff3f';
    c.fillRect(x,base+f*(h-base),1+roll()*26,.25+f);
  }
  for(let i=0;i<118;i++){
    const x=w*(roll()*2-1),y=base-roll()*4;
    glow(c,x,y,4,'#ff945cad');circle(c,x,y,.5+roll()*.75,'#ffeca6');
    c.fillStyle='#ffc77999';c.fillRect(x,base+roll()*6,roll()*3,.72);
  }
}
export function pines(c:Ink,w:number,h:number){
  const roll=random(33);
  c.fillStyle='#070b24';
  for(let side of [-1,1]){
    for(let i=0;i<85;i++){
      const f=roll(),x=side*(1-f*.4)*w,y=h-18+f*44;
      const height=(1-f)**2*roll()*88+18;
      c.fillRect(x-1,y-13,2,40);
      for(let k=1;k<6;k++){
        const half=height*(.035+k*.024);
        c.beginPath();c.moveTo(x,y-height*(1.15-k*.15));
        c.lineTo(x-half,y-height*(.87-k*.17));c.lineTo(x+half,y-height*(.87-k*.17));c.fill();
      }
    }
  }
}
export function sky(c:Ink,w:number,h:number,mode:Toy['id']){
  const roll=random(841);
  clouds(c,w,h,mode);
  for(let i=0;i<w*h/31;i++){
    const x=(roll()*2-1)*w,y=(roll()*2-1)*h;
    const r=.17+roll()**7*1.1;
    c.globalAlpha=.22+roll()*.78;
    if(i%127===0){
      glow(c,x,y,12,i%2?'#6cbdff92':'#ffcd6599');
      sparkle(c,x,y,2.6+roll()*5,i%2?'#ebfaff':'#fff3bb');
    }else circle(c,x,y,r,i%4?'#eaf6ff':'#8ed3ff');
  }
  c.globalAlpha=1;
  if(mode==='particles')lake(c,w,h);
}
