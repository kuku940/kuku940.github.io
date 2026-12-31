import {at,glow,shape,spot,spark,stroke,ink,wash,type Brush} from '../voyage/art';
import {lemon,shadow,foil,ember,sea,jewel,sweep} from './enamel';
import {mechanism,delay} from './ringer.mjs';

const coat='#1d426a',cream='#fff2ce',ginger='#f79642';

function rails(c:Brush){
  const d='M185 88Q250 45 248-43Q241-119 188-116Q168-115 176-101';
  stroke(c,d,shadow,19);stroke(c,d,'#84403b',13);stroke(c,d,foil,8);
  stroke(c,'M247-42Q244-111 190-115',lemon,3);
  shape(c,'M212 43Q233 17 205 9C184 3 186 35 209 26Q204 18 202 24','',shadow,12);
  stroke(c,'M212 43Q233 17 205 9C184 3 186 35 209 26','#dc8b42',6);
  shape(c,'M148-101H201L189-94Q185-84 176-85L159-90Z',foil,shadow,4);
  jewel(c,176,-101,9,false);
}

function bell(c:Brush,s:ReturnType<typeof mechanism>){
  at(c,176,-101,1,s.swing,()=>{
    const brass=sweep(c,54,['#823637','#cf6731','#ffa931','#ffde6f','#fffbcb','#ffcb42','#df892c','#ad4922','#f29437','#fff396'],0);
    const wire='M-13 15Q-23-6-1-10Q20-6 12 15';
    stroke(c,wire,shadow,10);stroke(c,wire,foil,4);
    shape(c,'M-54 76Q-43 66-39 42C-36 0 34-4 39 42Q42 62 54 76Z',brass,shadow,4);
    shape(c,'M-27 51Q-26 22-6 21Q-18 26-20 47Z','#ffffd6','');
    stroke(c,'M-41 59Q0 50 41 59','#a6452f',4.5);
    stroke(c,'M-41 56Q0 47 41 56','#fff097',2.5);
    shape(c,'M-53 70Q0 60 53 70Q62 77 53 83H-53Q-62 77-53 70Z',brass,shadow,3.8);
    spot(c,0,82,53,'#ed8d2d',7);spot(c,0,82,49,ember,5.5);
    at(c,0,44,1,s.clapper,()=>{
      stroke(c,'M0 38V46',shadow,8);
      jewel(c,0,47,11,true);
    });
    spark(c,5,35,10,ember);spark(c,5,35,7,lemon);
  });
  if(s.pulse>.001){
    c.save();c.globalAlpha=s.pulse;
    glow(c,126,-29,84,'#ffce6399');
    spark(c,121,-28,20,lemon);
    spark(c,103,-57,9,cream);
    spark(c,141,-4,10,cream);
    c.restore();
  }
}

function striker(c:Brush,s:ReturnType<typeof mechanism>){
  at(c,45,-35,1,s.angle,()=>{
    shape(c,'M-19-13Q3-16 24-11L25 12Q5 16-17 16Z',coat,shadow,4);
    shape(c,'M16-14L26-14L26 14H16Z',foil,shadow,3);
    stroke(c,'M19-8L62 0',shadow,11);stroke(c,'M19-8L62 0',foil,5);
    spot(c,64,0,14,shadow);spot(c,64,0,10.5,'#f25a41');
    spot(c,61,-3,4.3,lemon);
    shape(c,'M22-11Q37-25 45-10Q53 6 36 12L23 10Z',cream,shadow,3.4);
    stroke(c,'M38 0L43 4M30 3L33 9','#db8250',2.5);
  });
}

function cap(c:Brush){
  at(c,0,-45,1,-.09,()=>{
    shape(c,'M-36 4Q-56-6-43-15Q0-41 42-16Q58-8 36 5L33 19H-35Z',wash(c,-24,16,['#4476a0','#224871','#11193e']),shadow,4);
    stroke(c,'M-38-12Q-6-28 22-20','#96cfc9',2.5);
    stroke(c,'M-37 2Q0-2 37 2',foil,4);
    shape(c,'M-38 11Q-2 3 38 10Q58 29-6 24Q-52 21-38 11Z','#071936',shadow,3);
    stroke(c,'M-34 14Q2 26 36 16',foil,2.8);
    spot(c,0,-3,13,shadow);spot(c,0,-3,11,foil);spot(c,0,-3,8,'#127278');
    spark(c,0,-3,7,lemon);
  });
}

function face(c:Brush,t:number,happy:boolean){
  shape(c,'M-52-6Q-57-24-55-49Q-54-58-45-54L-19-38Q-2-42 18-38L44-54Q53-59 55-49Q58-27 52-6C79 56-75 57-52-6Z',
    wash(c,-38,38,['#ffcc88','#fff1c1','#fff9df','#f4b876']),shadow,4);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    ink(c,'M22-37L45-52Q53-55 53-45L52-8Q41-30 22-37',ginger);
    ink(c,'M35-36L47-46L48-23Q43-31 35-36','#ea6858');
    spot(c,36,12,10,'#fa9378',6);
    stroke(c,'M42 7L61 3M42 14L60 18',shadow,2.5);
    if(happy||t%4.16>4.02)stroke(c,'M11 2Q19-14 27 2',shadow,5);
    else{
      const look=2.2*Math.sin(t*1.14);
      spot(c,19+look*sign,-1,6.5,shadow,9);
      spot(c,17+look*sign,-5,2.5,'#fff');
    }
    c.restore();
  }
  stroke(c,'M-10-31L-8-22M1-31L1-19M11-31L10-23',ginger,5);
  if(happy)shape(c,'M-9 14Q-2 41 9 14Z','#f3757b',shadow,2.6);
  shape(c,'M-5 6Q0 3 5 6L0 10Z','#b95646',shadow,2.5);
  stroke(c,'M-12 10Q-10 18 0 11Q10 18 12 10',shadow,3);
  cap(c);
}

function scarf(c:Brush,t:number){
  const y=7*Math.sin(t*2.7);
  const end=new Path2D();
  end.moveTo(23,-56);end.bezierCurveTo(47,-77,73,-48,99,-77+y);
  end.lineTo(92,-61+y);end.lineTo(105,-54+y);
  end.bezierCurveTo(86,-36,57,-62,27,-38);end.closePath();
  c.fillStyle='#f35a36';c.fill(end);c.strokeStyle=shadow;c.lineWidth=3.4;c.stroke(end);
  shape(c,'M-42-65Q0-52 42-65Q56-59 39-43Q7-34-39-42Q-56-58-42-65Z',
    wash(c,-67,-40,['#ffbb42','#ff752d','#cc3236']),shadow,3.6);
  stroke(c,'M-30-52Q0-40 34-53',lemon,3);
}

export function keeper(c:Brush,t:number,age=-1){
  const lift=age<0?0:Math.sin(Math.min(1,age/.79)*Math.PI);
  const left=mechanism(age),right=mechanism(age-delay);
  c.save();c.lineCap=c.lineJoin='round';
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);rails(c);bell(c,sign===1?right:left);c.restore();
  }
  shape(c,'M-48 12Q-60-67-26-75H25Q59-65 49 9Z',wash(c,-55,16,['#3a87a2',coat,shadow]),shadow,4);
  stroke(c,'M0-43V4M-34-29L-4-11L34-29',foil,3);
  jewel(c,0,-20,7,true);
  scarf(c,t);
  const tilt=.043*Math.sin(t*1.15)+.11*(left.pulse-right.pulse);
  at(c,0,-91-7*lift+1.9*Math.cos(t*1.75),1,tilt,()=>face(c,t,lift>.22));
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);striker(c,sign===1?right:left);c.restore();
  }
  c.restore();
}
