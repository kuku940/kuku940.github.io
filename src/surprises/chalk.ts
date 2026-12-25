import {glint} from './leviathan';
export {glint};
const drawings=[
  'M-25 14Q-36 -6 -25 -26L-11 -15Q0 -20 12 -15L26 -28Q35 -4 25 14Q0 31 -25 14M-12 -4V1M12 -4V1M-6 7Q-1 13 0 7Q5 13 8 7M-20 3L-36 0M-20 8L-34 10M20 2L36 -1M20 8L34 10',
  'M-30 20L-2 7L20 20L34 -18Z M-30 20L34 -18L-2 7M-11 11L-4 23L1 10M-40 24L-52 32M-25 29L-32 34',
  'M-22 1A22 22 0 1 0 22 1A22 22 0 1 0 -22 1M-19 -10Q-59 -3 -22 8Q7 16 34 7Q48 2 22 -6M-9 -7V0M8 -7V0',
].map(d=>new Path2D(d));
export function tinyDoodles(c:CanvasRenderingContext2D,w:number,h:number,x:number,y:number,r:number){
  for(const [i,p] of drawings.entries()){
    const px=w*[.22,.46,.66][i],py=h*[.24,.64,.28][i];
    const light=Math.min(1,1.25-Math.hypot(x-px,y-py)/r);
    if(light<=0)continue;
    c.save();c.globalAlpha=light;c.translate(px,py);c.rotate(i*.25-.21);
    c.lineWidth=3;c.strokeStyle='#274272';c.stroke(p);
    c.lineWidth=2;c.strokeStyle='#fff4b0';c.stroke(p);
    glint(c,38,-24,7,'#fff399');glint(c,-40,-7,4,'#76fffe');c.restore();
  }
}
