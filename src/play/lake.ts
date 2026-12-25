import {type Ink,random,glow} from './paint';
export const waterline=(h:number)=>h*.61;

// A moving curtain of green and violet rays, cached independently of the stars.
export function curtain(){
  const canvas=document.createElement('canvas');
  canvas.width=1280;canvas.height=350;
  const c=canvas.getContext('2d')!,roll=random(303);
  for(let x=0;x<canvas.width;x++){
    const f=x/1280;
    const wave=.52+.32*Math.sin(f*12+.8)+.11*Math.sin(f*23)+.044*Math.cos(f*49);
    const y=279-wave*135;
    const line=c.createLinearGradient(x,y-218,x,y+46);
    line.addColorStop(0,'#7338ff00');
    line.addColorStop(.32,'#9746ed44');line.addColorStop(.67,'#30f4e764');
    line.addColorStop(.816,'#29ffe6b9');line.addColorStop(.87,'#5afff5a1');
    line.addColorStop(1,'#00baab00');
    c.globalAlpha=(.56+.24*Math.cos(f*57)+.15*Math.cos(f*93)+roll()*.22)*(.23+.77*wave);
    c.fillStyle=line;c.fillRect(x,y-218,1,264);
  }
  return canvas;
}

export function aurora(c:Ink,w:number,h:number,time:number,veil:HTMLCanvasElement){
  c.save();c.globalCompositeOperation='screen';
  c.globalAlpha=.82;
  c.drawImage(veil,-w*1.2+Math.sin(time*.24)*.16*w,-h*1.08,w*2.42,h*1.47);
  c.globalAlpha=.33;
  c.scale(-1,1);
  c.drawImage(veil,-w*1.28+Math.sin(time*.35)*.23*w,-h,w*2.6,h*1.38);
  c.restore();
}

export function peaks(c:Ink,w:number,h:number){
  const rng=random(400);
  const base=waterline(h);
  for(let i=0;i<13;i++){
    const x=(i/6-1)*w+22*rng(),s=(.6+.65*rng())*Math.min(1,w/350);
    const y=base-(46+56*Math.pow(Math.abs(x/w),1.2)+rng()*34)*s;
    c.save();c.translate(x,y);c.scale(s,s);
    const color=c.createLinearGradient(0,0,0,118);
    color.addColorStop(0,'#b5a5ed');color.addColorStop(.34,'#534394');color.addColorStop(1,'#32285c');
    c.beginPath();c.moveTo(-160,160);
    for(let j=-13;j<=14;j++){
      const z=j*9;
      c.lineTo(z,Math.abs(z)*.98+rng()*11);
    }
    c.lineTo(146,202);c.closePath();c.fillStyle=color;c.fill();c.clip();
    c.fillStyle='#281e60a8';c.beginPath();c.moveTo(0,0);
    c.lineTo(46,92);c.lineTo(4,83);c.lineTo(79,148);c.lineTo(155,145);c.lineTo(80,15);c.fill();
    c.fillStyle='#efcaffab';c.beginPath();c.moveTo(-58,42);c.lineTo(-17,31);
    c.lineTo(-22,47);c.lineTo(-3,22);c.lineTo(12,31);c.lineTo(0,-4);c.fill();
    c.restore();
  }
  const x=-w*.55;
  c.save();c.translate(x,base-4);c.scale(.82,.82);
  c.fillStyle='#160e34';c.fillRect(-32,-20,61,25);
  c.fillRect(11,-34,6,18);
  c.beginPath();c.moveTo(-42,-16);c.lineTo(-19,-37);c.lineTo(15,-37);c.lineTo(38,-16);c.fill();
  for(let j=-22;j<28;j+=13){
    glow(c,j,-9,19,'#ffbc5f93');c.fillStyle='#ffd077';c.fillRect(j-4,-14,8,10);
    c.fillStyle='#773454';c.fillRect(j,-14,.8,10);
  }
  c.restore();
}

// Sample the same rendered sky, including the handwriting, in displaced scan lines.
export function reflect(c:Ink,h:number,time:number,source:Ink,detail=0){
  const canvas=c.canvas,base=waterline(h);
  const view=source.canvas;
  const line=Math.round(canvas.height*(.5+base/(2*h)));
  const depth=canvas.height-line;
  const step=Math.max(1,Math.round(depth/[75,46,32][detail]));
  source.drawImage(canvas,0,0,canvas.width,line,0,0,view.width,view.height);
  c.save();c.resetTransform();c.globalAlpha=.67;
  for(let i=0;i<depth;i+=step){
    const f=i/depth;
    const dx=canvas.width*(.002+.012*f)*(Math.sin(i*4.42+time*2.1)+.55*Math.cos(i*.23-time*2));
    const sy=(1-f*.92)*view.height;
    c.drawImage(view,0,Math.max(0,sy-4),view.width,4,dx-20,line+i,canvas.width+40,step);
  }
  c.restore();
}
