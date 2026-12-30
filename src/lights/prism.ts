import {layer,spot,type Brush} from '../voyage/art';
import {colors,type Bulb} from './lanterns';

function atlas(){
  const c=layer(64*colors.length,64);
  colors.forEach((color,i)=>{
    const x=32+i*64;
    const g=c.createRadialGradient(x,32,0,x,32,32);
    for(const [d,a] of [[0,'ff'],[.1,'e8'],[.16,'75'],[.28,'3b'],[.54,'14'],[1,'00']] as const)g.addColorStop(d,color+a);
    c.fillStyle=g;c.fillRect(x-32,0,64,64);
    spot(c,x,32,5.1,color);
    spot(c,x,32,3.5,'#ffffff');
  });
  return c.canvas;
}

export function projector(){
  const lamp=atlas();
  return (c:Brush,lights:Bulb[],cx:number,cy:number,unit:number,t:number,yaw:number,pitch:number)=>{
    c.save();c.globalCompositeOperation='lighter';
    const co=Math.cos(yaw),si=Math.sin(yaw),ca=Math.cos(pitch),sa=Math.sin(pitch);
    for(let i=0;i<lights.length;i++){
      const l=lights[i],depth=co*l.z-si*l.x;
      const distance=ca*depth+sa*l.y;
      const k=unit*1060/(1060-distance);
      const x=cx+(co*l.x+si*l.z)*k;
      const y=cy+(ca*l.y-sa*depth)*k;
      const power=l.power*(.91+.09*Math.sin(l.x*.14+l.y*.07+l.z*.09+t*Math.PI*1.5));
      const r=Math.max(3.5,k*11)*(.5+.5*Math.min(1.2,power));
      c.globalAlpha=Math.min(1,power*(.94+distance*.0011));
      c.drawImage(lamp,64*l.tint,0,64,64,x-r,y-r,r*2,r*2);
    }
    c.restore();
  };
}
