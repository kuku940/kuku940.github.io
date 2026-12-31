import {at,glow,spark,spot,wash,type Brush} from '../voyage/art';
import {salute,skyTime,sparkAt} from './salute.mjs';

const hues=[
  ['#ffaf36','#ffea73','#fffde7'],
  ['#11d8de','#5cffc7','#fff7bb'],
  ['#ff3760','#ff98bc','#fff8dd'],
  ['#8f74ff','#92bcff','#ffffff']
];
type Shell=typeof salute[number];

function ascent(c:Brush,progress:number,tone:string){
  const pos=(u:number)=>({x:62*(1-u),y:364*(1-u)**1.33});
  for(let i=0;i<18;i++){
    const t=progress-.014*i;
    if(t<=0)break;
    const {x,y}=pos(t);
    c.globalAlpha=(1-i/18)*Math.min(1,progress*5);
    spot(c,x,y,3,tone);
    if(!i){
      glow(c,x,y,32,tone+'b8');spark(c,x,y,10);
    }
  }
}

function burst(c:Brush,shell:Shell,u:number,r:number){
  const [red,gold,white]=hues[shell.tone];
  const fade=Math.min(1,(1-u)*3.1);
  const body=Math.min(1,u*4);
  c.globalAlpha=fade;
  glow(c,0,0,r*(.38+body*1.4),red+'77');
  if(u<.18){
    c.globalAlpha=(1-u/.18)*.9;
    glow(c,0,0,r*.63,white+'b4');spark(c,0,0,r*.18,white);
  }
  if(shell.shape){
    const count=shell.shape==='cat'?66:96;
    c.globalAlpha=fade*body;
    c.lineWidth=2;
    c.strokeStyle=gold+'aa';
    c.beginPath();
    for(let i=0;i<count;i++){
      const p=sparkAt(shell.points[i],u);
      c.lineTo(p.x*r,p.y*r);
    }
    c.closePath();c.stroke();
    c.strokeStyle=red+'53';c.lineWidth=11;c.stroke();
  }
  c.lineCap='round';
  for(let i=0;i<shell.points.length;i++){
    const point=shell.points[i];
    const front=sparkAt(point,u);
    const x=front.x*r,y=front.y*r;
    const shiny=i%7===0;
    const size=(shell.shape?3.1:1.8)+((i*73)%12)/8;
    const twinkle=.77+.23*Math.cos(i*21+u*19);
    c.globalAlpha=fade*twinkle;
    const back=sparkAt(point,Math.max(0,u-(shell.shape ? .023 : .136)));
    if(!shell.shape||u<.19){
      c.strokeStyle=(i%3?red:gold)+'d6';
      c.lineWidth=size*.9;
      c.beginPath();c.moveTo(x,y);c.lineTo(back.x*r,back.y*r);c.stroke();
      const tail=sparkAt(point,Math.max(0,u-.25));
      c.strokeStyle=red+'6e';c.lineWidth=1.4;
      c.beginPath();c.moveTo(tail.x*r,tail.y*r);c.lineTo(back.x*r,back.y*r);c.stroke();
    }
    spot(c,x,y,size*2.4,red+'8d');
    spot(c,x,y,size*1.62,gold+'5b');
    spot(c,x,y,size,i%3?white:gold);
    if(shiny&&u>.09)spark(c,x,y,size*3.4,white);
  }
}

export function fireworks(c:Brush,w:number,t:number,preview:boolean,quiet:boolean){
  const seconds=skyTime(t,preview,quiet);
  const narrow=Math.min(1,Math.max(0,(1100-w)/660));
  // Near-square prints have less open sky beside the two bells.
  const square=Math.max(0,1-Math.abs(w-944)/390);
  const silk=Math.min(1.1,w/1100);
  if(seconds<-1.48)return;
  const dim=Math.min(1,seconds+1.48,16-seconds);
  c.save();c.globalAlpha=dim;
  c.fillStyle=wash(c,0,544,['#060b2b77','#060b2bdc','#0b1541a8','#0d114000']);
  c.fillRect(0,0,w,544);
  c.globalAlpha=1;c.globalCompositeOperation='screen';
  for(const shell of salute){
    const age=seconds-shell.time;
    if(age<-.8||age>=shell.life)continue;
    const size=Math.max(.64,silk);
    const lift=shell.shape?square:0;
    const side=shell.x>.5?1:-1;
    const x=Math.max(82*size,Math.min(w-82*size,w*(shell.x+side*.069*lift)));
    const y=shell.y*(1-.29*narrow)-(shell.shape?54*narrow:0)-53*lift;
    at(c,x,y,size,0,()=>{
      if(age<0)ascent(c,1+age/.8,hues[shell.tone][1]);
      else burst(c,shell,age/shell.life,shell.size*silk/size*(1-.18*lift));
    });
  }
  c.restore();
}
