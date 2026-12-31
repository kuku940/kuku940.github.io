import {type Brush,at,glow,ink,layer,random,spot,spark,stroke,tau} from '../lake/brush';

const height=1040;
type Dice=()=>number;

function ridges(c:Brush,width:number,dice:Dice){
  for(let j=0;j<3;j++){
    const points=[];
    const base=height*(.892+j*.062);
    for(let x=-3;x<width+90;x+=17+51*dice()){
      const y=base+48*Math.sin(x*.012+j*.82)-dice()*67;
      points.push([x,y]);
    }
    c.fillStyle=['#94547b','#5a4384','#342763'][j];
    c.beginPath();c.moveTo(-10,height);
    for(const [x,y] of points)c.lineTo(x,y);
    c.lineTo(width+100,height);c.fill();
    for(let i=1;i<points.length-1;i++){
      const [x,y]=points[i];
      if(y<points[i-1][1]&&y<points[i+1][1]){
        const [x2,y2]=points[i-1];
        c.fillStyle='#ffb09237';c.beginPath();c.moveTo(x2,y2);c.lineTo(x,y);
        c.lineTo(x+8,y+26);c.lineTo(x-9,y+18);c.lineTo(x-17,y+39);c.fill();
      }
    }
  }
}

function sea(c:Brush,width:number,dice:Dice){
  for(let j=0;j<5;j++){
    const edge=['#ffdea5','#ffbdac','#f68c9b','#ab68a1','#544e96'][j];
    const low=['#da7896','#b45294','#624288','#362460','#1b2255'][j];
    const shape=new Path2D();
    for(let x=-15;x<width+108;){
      const r=14+36*dice()+j*7;
      const y=height*(.909+j*.039)+Math.sin(x*.009+j*.87)*22+
        (dice()-.5)*18-74*Math.pow(2*(x/width-.5),2);
      shape.moveTo(x+r,y);
      shape.ellipse(x,y,r,r*(.58+dice()*.39),0,0,tau);
      shape.rect(x-.78*r,y,r*1.56,height-y+128);
      x+=r*(.52+dice()*.38);
    }
    const top=height*(.818+j*.035);
    const dye=c.createLinearGradient(0,top,0,top+139);
    dye.addColorStop(0,edge);dye.addColorStop(.42,low);dye.addColorStop(1,'#201d58');
    ink(c,shape,edge);
    c.save();c.clip(shape);c.translate(-2,3);
    ink(c,shape,dye);
    for(let i=0;i<width*.14;i++)spot(c,width*dice(),top+137*dice(),
      7+27*dice(),edge+'28',2+5*dice());
    c.restore();
  }
}

export function horizon(ratio:number){
  const w=Math.max(552,Math.min(2460,Math.round(height*ratio)));
  const c=layer(w,height),dice=random(5101);
  const sky=c.createLinearGradient(0,0,0,height);
  for(const [k,tint] of [[0,'#070e37'],[.32,'#112763'],[.61,'#454796'],
    [.75,'#985995'],[.838,'#f69783'],[.9,'#ffd898'],[1,'#774078']] as const){
    sky.addColorStop(k,tint);
  }
  c.fillStyle=sky;c.fillRect(0,0,w,height);
  glow(c,w*.29,577,w*.77,'#009fb34b',626);
  // A thin diagonal trail of ice-dust and stars, above the distant peaks.
  c.save();c.globalCompositeOperation='screen';
  for(let j=0;j<52;j++){
    const x=dice()*w,y=602-x*419/w+83*Math.sin(x*.004)+dice()*120-64;
    glow(c,x,y,90+156*dice(),j%3?'#2ca4ff11':'#bd5be525',76+104*dice());
  }
  for(let i=0;i<w*3.2;i++){
    const x=w*dice();
    const y=602-x*419/w+83*Math.sin(x*.004)+(dice()+dice()+dice()-1.5)*109;
    spot(c,x,y,.17+.91*dice(),i%4?'#bbf3ff66':'#cefaff42');
  }
  c.restore();
  for(let i=0;i<w*.59;i++){
    const x=w*dice(),y=height*.764*dice(),z=dice();
    if(z>.91)glow(c,x,y,6+10*dice(),'#88efff72');
    spot(c,x,y,.32+z*z*1.43,z>.96?'#ffe996':'#d6fcffc0');
    if(i%19===0)spark(c,x,y,2+5*dice());
  }
  for(const k of [.208,.82,.733]){
    const x=k*w,y=height*dice()*.343;
    at(c,x,y,1,-.38,()=>{
      const tail=c.createLinearGradient(0,0,166,0);
      tail.addColorStop(0,'#d5fffbce');tail.addColorStop(1,'#abfffa00');
      stroke(c,'M0 0H166',tail,2.2);
      glow(c,3,0,17,'#92fdffcf');spot(c,1,0,2.6,'#cffaff');
    });
  }
  glow(c,w*.68,height*.847,w*.46,'#ffdc8a8a',128);
  ridges(c,w,dice);
  sea(c,w,dice);
  return c.canvas;
}
