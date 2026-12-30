// Project the train and each coach separately onto the same oval. The
// planet is painted between the far half and the near half of this track.
type Pen=CanvasRenderingContext2D;
const iron='#22254f',glass='#ffec98',scarlet='#eb5331',cream='#fff2ce';
const rx=169,ry=49,slant=.105;
const cached=new Map<string,Path2D>();
function part(c:Pen,d:string,fill:string,edge=iron,line=1.5){
  let p=cached.get(d);
  if(!p){p=new Path2D(d);cached.set(d,p)}
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(edge){c.strokeStyle=edge;c.lineWidth=line;c.stroke(p)}
}
function circle(c:Pen,x:number,y:number,r:number,color:string){
  c.fillStyle=color;
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function wheels(c:Pen,t:number){
  // Wheel pins share a phase. Their connecting rod follows the crank.
  const dx=1.6*Math.cos(t*14),dy=1.6*Math.sin(t*14);
  for(const x of [-10,0,10]){
    circle(c,x,-4.7,4.4,iron);
    circle(c,x,-4.7,2.8,'#6576a9');
    circle(c,x+dx,dy-4.7,1.4,cream);
  }
  c.translate(dx,dy);
  part(c,'M-10 -5H10','',glass,1.35);
}
function cab(c:Pen){
  part(c,'M-18 -7V-25H-3V-19H13Q17 -19 17 -15V-7Z',scarlet);
  part(c,'M-15 -22H-7V-15H-15Z',glass,iron,1.3);
  part(c,'M-20 -25Q-20 -30 -14 -30H-6Q0 -30 0 -25Z','#324275');
  part(c,'M7 -19L6 -25H12L11 -19ZM4 -26L3 -29H15L14 -26Z','#344571');
  part(c,'M-1 -27L3 -27V-19H-1Z','#ffb329');
  part(c,'M-2 -18V-9M12 -18V-9','',glass,2.1);
  part(c,'M-18 -9H18L21 -4H15L11 -7H-18Z','#f59c33',iron,1.2);
  circle(c,17,-14,4.2,iron);circle(c,17,-14,2.7,glass);
  part(c,'M20 -15L44 -22V-7L20 -13Z','#ffe78165','');
}
function coach(c:Pen){
  part(c,'M-16 -7V-22H16V-7Z',scarlet);
  part(c,'M-16 -10H16','',glass,2);
  part(c,'M-18 -22Q-18 -26 -12 -26H12Q18 -26 18 -22Z','#344970');
  for(const x of [-10,0,10]){
    c.fillStyle=iron;c.fillRect(x-4,-20,8,7);
    c.fillStyle=glass;c.fillRect(x-3,-19,6,5);
  }
}
function car(c:Pen,theta:number,i:number,t:number){
  const s=Math.sin(theta),z=Math.cos(theta),depth=.9+.1*z;
  const x=rx*s,y=ry*z;
  if(!i){
    for(let j=0;j<4;j++){
      const age=(j*.25+t*.9)%1;
      const from=theta-.155*age;
      c.globalAlpha=.82*(1-age);
      circle(c,rx*Math.sin(from)+8*z,ry*Math.cos(from)-depth*(33+23*age),depth*(2.8+5*age),cream);
    }
    c.globalAlpha=1;
  }
  c.save();c.translate(x,y);c.scale(depth,depth);
  // The end wall comes into view as the side foreshortens.
  const end=s>0?-16:16;
  c.save();
  c.translate(end*z,-end*s*ry/rx);
  c.transform(s,z*ry/rx,0,1,0,0);
  part(c,'M-6 -4V-22Q0 -26 6 -22V-4Z',i?'#b54840':scarlet);
  part(c,'M-5 -6H5','',glass,2);
  circle(c,0,-14,3,iron);circle(c,0,-14,2,glass);
  c.restore();
  c.transform(z,-s*ry/rx,0,1,z>=0?6*s:-6*s,1.7*Math.abs(z));
  if(i)coach(c);else cab(c);
  wheels(c,t);
  c.restore();
}

export function express(c:Pen,t:number,front:boolean){
  c.save();c.rotate(slant);
  const begin=front?0:Math.PI;
  c.beginPath();c.ellipse(0,0,rx,ry,0,begin,begin+Math.PI);
  c.strokeStyle=front?'#333165':'#272951b0';c.lineWidth=4.6;c.stroke();
  c.strokeStyle=front?'#ffca69':'#ffe7a5cc';c.lineWidth=2.7;c.stroke();
  c.strokeStyle='#602e46';c.lineWidth=2.7;c.lineCap='butt';c.setLineDash([1.8,6.1]);c.stroke();
  c.setLineDash([]);c.lineCap='round';
  c.lineWidth=.9;c.strokeStyle=cream;c.stroke();
  const theta=.405+t*.36;
  // Depth order reverses on the bend.
  const order=Math.sin(theta-.215)>0?[0,1,2]:[2,1,0];
  for(const i of order){
    const a=theta-i*.212;
    if((Math.cos(a)>=0)===front)car(c,a,i,t);
  }
  c.restore();
}
