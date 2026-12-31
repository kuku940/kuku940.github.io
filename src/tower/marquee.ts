import {at,glow,shape,spot,spark,stroke,tau,wash,type Brush} from '../voyage/art';
import {lemon,foil,shadow,ember,sea,ring} from './enamel';
import type {show} from './chimes.mjs';
type Cue=NonNullable<ReturnType<typeof show>>;

function lettering(c:Brush,word:string,y:number,size:number,limit:number){
  c.save();
  c.font='900 '+size+'px Georgia, "Songti SC", serif';
  c.textAlign='center';c.textBaseline='alphabetic';
  const data=c.measureText(word);
  const baseline=y+(data.actualBoundingBoxAscent-data.actualBoundingBoxDescent)/2;
  c.fillStyle=ember;c.fillText(word,0,baseline+4,limit);
  c.fillStyle=wash(c,y-size*.35,y+size*.42,['#ffffff','#fff5aa','#ffb640']);
  c.fillText(word,0,baseline,limit);
  c.restore();
}

function countdown(c:Brush,cue:Cue,quiet:boolean){
  const progress=cue.seconds+cue.digit;
  const radius=152,angle=-Math.PI/2;
  ring(c,radius,'#3c4261',5);
  c.beginPath();c.arc(0,0,radius,angle,angle+tau*(quiet?cue.digit/10:1-progress));
  c.strokeStyle=foil;c.lineWidth=5;c.stroke();
  const x=radius*Math.cos(angle-tau*progress),y=radius*Math.sin(angle-tau*progress);
  if(!quiet){glow(c,x,y,36,'#ffbe3bed');spark(c,x,y,12,lemon)}
  at(c,0,0,quiet?1:1+.09*Math.pow(1-progress,6),0,()=>{
    lettering(c,String(cue.digit),-4,213,218);
  });
  for(const side of [-1,1])spark(c,side*128,0,11,sea);
}

function greeting(c:Brush,cue:Cue,quiet:boolean){
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    stroke(c,'M22-104L77-87L102-96M23-92L62-78',foil,3.5);
    spark(c,80,-88,10,lemon);spark(c,58,-75,5,sea);
    c.restore();
  }
  glow(c,0,-101,51,'#ffcf5070');
  spark(c,0,-101,27,foil);spark(c,0,-101,18,lemon);
  const year=String(cue.year);
  for(let i=0;i<4;i++){
    const age=Math.max(0,Math.min(1,(cue.seconds-i*.055)*2.5));
    const scale=quiet?1:1+.13*Math.sin(age*Math.PI);
    at(c,(i-1.5)*74,-8,scale,0,()=>{
      shape(c,'M-27-49H27Q34-49 34-43V43Q34 49 27 49H-27Q-34 49-34 43V-43Q-34-49-27-49Z',
        wash(c,-49,49,['#316481','#153253',shadow,'#2b3d5d']),foil,2.6);
      lettering(c,year[i],-3,85,54);
      stroke(c,'M-34 2H34','#160e324a',3);
    });
  }
  lettering(c,'新年快乐',91,45,176);
  spot(c,-102,73,3,sea);spot(c,102,73,3,sea);
}

export function marquee(c:Brush,cue:Cue,quiet=false){
  c.save();c.lineCap=c.lineJoin='round';
  spot(c,0,0,167,'#0b193dd9');
  glow(c,0,0,160,'#46358a80');
  if(cue.digit)countdown(c,cue,quiet);
  else greeting(c,cue,quiet||cue.still);
  c.restore();
}
