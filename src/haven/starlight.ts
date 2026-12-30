import {pigments,type Artwork} from '../lake/pigments';

type Brush=CanvasRenderingContext2D;

// Centre even a drawing made in one corner of the lake's wide sketchbook.
// Never stretch the figure, or inflate two points a hair apart into a long line.
export function starlight(work:Artwork){
  const all=work.lines.flat();
  const bounds=(i:number)=>{
    const values=all.map(p=>p[i]);
    const low=Math.min(...values),high=Math.max(...values);
    return {span:Math.max(32,high-low),mid:(low+high)/2};
  };
  const xs=bounds(0),ys=bounds(1);
  const {light,thread}=pigments[work.ink];
  const trail=new Path2D();
  const points:{x:number,y:number,bright:boolean}[]=[];
  for(const line of work.lines){
    line.forEach(([px,py],i)=>{
      const x=px-xs.mid,y=py-ys.mid;
      if(i)trail.lineTo(x,y);
      else trail.moveTo(x,y);
      points.push({x,y,bright:!i||i===line.length-1||i%6===0});
    });
  }
  return (c:Brush,cx:number,cy:number,w:number,h:number,t=0)=>{
    const scale=Math.min(w/xs.span,h/ys.span);
    const r=Math.min(w,h*1.5)*Math.min(.026,.105/Math.sqrt(points.length));
    c.save();
    c.translate(cx,cy);
    c.lineJoin=c.lineCap='round';
    const radius=Math.max(w,h)*.76;
    const shade=c.createRadialGradient(0,0,0,0,0,radius);
    shade.addColorStop(0,'#111341e0');
    shade.addColorStop(.56,'#10144194');
    shade.addColorStop(1,'#12174900');
    c.fillStyle=shade;
    c.fillRect(-radius,-radius,radius*2,radius*2);
    c.save();
    c.scale(scale,scale);
    c.lineWidth=r*2.2/scale;
    c.strokeStyle=light+'55';
    c.stroke(trail);
    c.lineWidth=Math.max(.8,r*.56)/scale;
    c.strokeStyle=thread;
    c.stroke(trail);
    c.restore();
    const glow=c.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,thread);
    glow.addColorStop(.24,light+'75');
    glow.addColorStop(1,light+'00');
    points.forEach(({x,y,bright},i)=>{
      const s=r*(bright?1.08+.22*Math.cos(t*2.3+i):.77);
      c.save();
      c.translate(x*scale,y*scale);
      c.scale(s,s);
      c.save();
      c.scale(4.4,4.4);
      c.fillStyle=glow;c.fillRect(-1,-1,2,2);
      c.restore();
      c.fillStyle='#fffce1';c.beginPath();
      if(bright){
        c.moveTo(0,-2.2);c.quadraticCurveTo(.3,-.4,1.65,0);c.quadraticCurveTo(.3,.4,0,2.2);
        c.quadraticCurveTo(-.3,.4,-1.65,0);c.quadraticCurveTo(-.3,-.4,0,-2.2);
      }else c.arc(0,0,1,0,Math.PI*2);
      c.fill();c.restore();
    });
    c.restore();
  };
}

export function hang(c:Brush,art:ReturnType<typeof starlight>,w:number,h:number,t:number,print:boolean){
  if(print){
    art(c,w*.143,h*.25,w*.218,h*.32,t);
  }else if(w<=h*2.05){
    art(c,w*.149,h*.14,w*.217,h*.18,t);
  }else{
    // On small tablets the date line reaches further into the sky.
    const room=Math.max(0,Math.min(1,(w-753)/254));
    art(c,w*.48,h*(.112+.195*room),w*(.125+.033*room),h*(.158+.168*room),t);
  }
}
