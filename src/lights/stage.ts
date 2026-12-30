import {layer,random,spot,glow,spark,wash,type Brush} from '../voyage/art';
import {projector} from './prism';
import {choreography} from './choreography';
import {quay} from './quay';
import {view} from './view';
import type {Artwork} from '../lake/pigments';

function water(w:number,h:number,bank:number,print:boolean){
  const depth=h-bank;
  const rows=Math.round(Math.min(depth,print?220:115));
  const reflection=layer(Math.min(1190,Math.ceil(w)),rows);
  const source=reflection.canvas;
  const rng=random(313);
  const ripples=Array.from({length:rows},(_,i)=>{
    const y=i/rows;
    return {y,p:rng()*6,k:1+rng()*.75,dy:rng()*.19};
  });
  const accents=Array.from({length:Math.round(w*.19)},()=>{
    const y=rng();
    return {x:rng()*w,y:bank+depth*y,w:.45+rng()*(3+y*9),a:rng()*6,color:rng()>.54?'#ffd37c':'#88eaff'};
  });
  return (c:Brush,t:number)=>{
    c.save();
    c.fillStyle='#312057';c.fillRect(0,bank,w,depth);
    reflection.drawImage(c.canvas,0,0,c.canvas.width,Math.round(c.canvas.height*bank/h),0,0,source.width,rows);
    // Read only the sky texture, never the previous frame's water.
    // Each successive row sees a slightly different strip of the show.
    const step=depth/rows,reach=Math.min(31,w*.023);
    c.globalAlpha=.78;
    for(let i=0;i<rows;i++){
      const {y,p,k,dy}=ripples[i];
      const v=Math.sin(2.6*t+p)*y+Math.sin(5*t+y*94)*.13;
      const u=Math.cos(t*1.7+y*49)*.38+Math.cos(t*1.6*k+p)*.65;
      const shift=u*reach*(.08+y);
      const src=Math.max(0,Math.min(rows-1,(1-y-.062*v-y*dy)*rows-1));
      c.drawImage(source,0,src,source.width,1.15,shift-reach,bank+i*step,w+reach*2,step+.56);
    }
    c.globalAlpha=1;
    c.fillStyle=wash(c,bank,h,['#0f0d300a','#18144355',print?'#0d11367c':'#050623dc']);
    c.fillRect(0,bank,w,depth);
    for(const a of accents){
      c.globalAlpha=.23+.21*Math.sin(a.a+t*2+a.x);
      spot(c,a.x+7*Math.cos(a.a+t),a.y,a.w,a.color,.34+.31*Math.sin(t*2+a.a));
    }
    c.restore();
  };
}

export type Angle={yaw:number;pitch:number};
export function theatre(work?:Artwork){
  const display=projector(),lights=choreography(work);
  return (c:Brush,w:number,h:number,print=false)=>{
    const {x,y,scale,bank:horizon,city}=view(w,h);
    const sx=c.canvas.width/w,sy=c.canvas.height/h;
    // A fractional device row would mix shoreline light from the last view.
    const bank=Math.round(sy*horizon)/sy;
    const sky=layer(c.canvas.width,Math.round(sy*bank));
    sky.scale(sx,sky.canvas.height/bank);
    quay(sky,w,bank,city);
    const reflect=water(w,h,bank,print);
    const rand=random(36964);
    const stars=Array.from({length:18},()=>({x:rand()*w,y:rand()*bank*.7,r:(.5+rand()*2.8)*Math.min(w/600,1.2)}));
    return (t:number,{yaw,pitch}:Angle)=>{
      c.save();c.setTransform(sx,0,0,sy,0,0);
      c.drawImage(sky.canvas,0,0,w,bank);
      const phase=t*Math.PI/20;
      for(const s of stars){
        const r=s.r*(1+.68*Math.sin(s.x+phase*12));
        glow(c,s.x,s.y,r*3.2,'#b6e3ff59');
        spark(c,s.x,s.y,r,'#cfecff');
      }
      display(c,lights(t),x,y,scale,t,yaw,pitch);
      reflect(c,t);
      c.restore();
    };
  };
}
