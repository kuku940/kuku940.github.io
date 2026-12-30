import {type Brush,at,glow,spark,edge,ivory,gold,shape,paint,spot,wash,tau} from './art';
import {swimmer} from './swimmer';

const ginger='#ff9948',suit='#fff3d4',stitch='#77433a',jade='#3dbed7';
function helmet(c:Brush,t:number,call:number){
  const dome=new Path2D();
  dome.arc(0,0,41,0,tau);
  paint(c,dome,wash(c,-41,41,['#80f1ffb0','#194982e5','#243971']),edge,2.8);
  paint(c,dome,'','#f0fcfa',1.9);
  // The face turns slightly toward the light.
  at(c,1+1.4*call,2,.95,-call*.08,()=>{
    shape(c,'M-28-1Q-33-12-29-27Q-27-34-21-29L-9-21Q3-24 12-21L23-28Q28-31 28-24L29-3C39 29-33 33-28-1Z',
      wash(c,-23,22,['#ffecbf','#fffdf0','#ffe1ba']),edge,2.6);
    shape(c,'M-28-22Q-27-31-23-27L-11-20Q-22-18-27-8M11-21L23-27Q28-28 27-19L27-8Q24-17 11-21',ginger,'');
    shape(c,'M-25-14L-25-24L-18-19M20-19L26-24L25-14','#e66459','');
    shape(c,'M-5-20L-4-14M3-20L4-12M11-19L10-16','',ginger,4);
    spot(c,-12,6,5.2,'#ffa58d',3.2);spot(c,23,5,4.5,'#ffa58d',3);
    for(const x of [-4,17]){
      if(call>.42||t%4.75>4.58){
        at(c,x,0,1,0,()=>shape(c,'M-4 0Q0-8 4 0','',edge,2.8));
      }else{
        spot(c,x,-1.4,3.4,edge,4.5);
        spot(c,x+1,-3.2,1.25,'white');
      }
    }
    if(call>.42)shape(c,'M2 6Q7 8 12 6Q8 20 2 6','#ff8778',edge,1.6);
    shape(c,'M5 3H9L7 5Z',stitch,stitch,1.2);
    shape(c,'M1 5Q2 9 7 5Q10 9 13 5M-20 2L-30 0M-20 6L-31 8M26 2L31 1M26 5L31 7','',edge,1.8);
  });
  shape(c,'M-36-7Q-35-32-7-37Q-32-27-29-3Q-32 2-36-7M16-33Q30-28 34-15Q26-26 16-24Z','#fcffffc7','');
  spot(c,-20,-22,2.3,'#ffffffdc');
  shape(c,'M-29 14Q-12 39 16 30Q-19 46-29 14','#7ae6ed96','');
  at(c,-35,4,1,-.24,()=>{
    shape(c,'M-5-12Q0-15 7-10L9 10Q0 17-7 10L-9-6Z','#6380af');
    shape(c,'M-8-10Q-4-13 1-10L3 10Q-4 13-8 8Z',gold);
    shape(c,'M-3-4L-2 4','',stitch,2);
  });
}
function ribbon(c:Brush,t:number){
  // Carry the crease out from the collar, with a longer trail at the free end.
  const y=(u:number)=>-33-15*u+u*(8*Math.sin(8.4*u-4.2*t)+6*Math.cos(5*u-t*2.2));
  const slash=new Path2D(),seam=new Path2D();
  for(let j=0;j<=44;j++){
    const u=j/44,x=-9-121*u;
    slash.lineTo(x,y(u)-7-1.5*u);
    if(j<=40)seam.lineTo(x,y(u)-3.5-u);
  }
  slash.lineTo(-119,y(.91));
  for(let j=44;j>=0;j--){
    const u=j/44;
    slash.lineTo(-9-121*u,y(u)+8);
  }
  slash.closePath();
  paint(c,slash,wash(c,-63,-25,['#ffb444','#fc6429','#de3344']),edge,2.4);
  paint(c,seam,'','#ffda78',2.3);
}
function blanket(c:Brush,t:number){
  shape(c,'M-46-4Q-5-15 43-6Q39 15 8 26L-2 32Q-35 21-46-4Z','#5866bb',edge,2.3);
  shape(c,'M-41 0Q-29 17-2 27Q31 12 37-3','',gold,3.2);
  shape(c,'M-34 4L-20 7L-17 14L-6 14L-2 21L5 13L12 13L16 7L30 3','',jade,2.2);
  at(c,-2,30,1,.29+.24*Math.cos(t*2),()=>{
    shape(c,'M-1 1Q-7 7-6 15L8 15Q4 2-1 1',ginger,stitch,1.5);
    spot(c,0,0,5,edge);spot(c,0,0,3.8,gold);
    shape(c,'M-1 8L-2 14M2 9L4 14','',ivory,1.5);
  });
}
function lantern(c:Brush,call:number){
  glow(c,0,0,39+call*34,'#ffb61ca8');
  shape(c,'M-6-10Q0-30 6-10','',edge,2);
  shape(c,'M-10-7L-7-13H7L10-8L9 9L5 13H-5L-9 9Z',gold,edge,2.5);
  shape(c,'M-7-8H7L6 7H-6Z','#fffada',stitch,1.6);
  shape(c,'M-4-3Q0-5 4-3L3 5H-3Z','#ffb319','');
  shape(c,'M-11-9H11M-10 9H10','',stitch,2.5);
  glow(c,0,0,15+call*14,'#ffe840cf');
  spark(c,0,0,6+call*6,'#fffdef');
}
export function lamp(t:number,call:number){
  return {x:100+Math.sin(2.6*t)*4,y:-93+3*Math.sin(t*1.8)-36*call};
}
export function crew(c:Brush,t:number,call=0){
  swimmer(c,t,call);
  c.save();
  c.lineJoin=c.lineCap='round';
  c.translate(20,-69);
  blanket(c,t);
  // Curled, striped tail and boots.
  at(c,-18,-8,1,.12*Math.sin(2*t),()=>{
    const curl='M6 3C-12 12-39 6-42-6Q-44-18-31-15';
    shape(c,curl,'',edge,15);shape(c,curl,'','#ffb158',10);
    shape(c,'M-12 2L-14 9M-25 1L-27 6M-39-7L-45-5','',stitch,3);
    spot(c,-32,-15,4.8,suit);
  });
  shape(c,'M-25-2Q-23-38-8-39L15-36Q20-30 20-3Q5 10-25-2Z',
    wash(c,-26,4,['#fbfcfd',suit,'#8db9d9']),edge,2.7);
  shape(c,'M0-19Q19-21 18-3Q19 7 10 6L-2 5',suit,edge,2.5);
  shape(c,'M-4 0Q2-9 7-5L15 5Q15 12 1 12Q-5 9-4 0Z',jade,edge,2.4);
  shape(c,'M-1 7Q5 10 13 6','',edge,2.5);
  ribbon(c,t);
  at(c,-1,-65+1.25*Math.sin(2.2*t),1,-.035-.14*call+.038*Math.sin(1.25*t),()=>helmet(c,t,call));
  shape(c,'M-25-36Q-5-27 22-37L22-26Q9-15-24-24Z','#ff6932',edge,2.5);
  shape(c,'M-20-32Q-1-25 18-32','',gold,2.2);
  const light=lamp(t,call);
  const x=light.x-20,y=light.y+69;
  const rod=new Path2D();
  rod.moveTo(5,-11);rod.quadraticCurveTo(53-12*call,y-27,x,y-19);
  paint(c,rod,'',edge,5.4);paint(c,rod,'','#de8d45',2);
  shape(c,'M-12-19Q-5-11 6-22L15-12Q-11 11-16-11','#c4dcf4',edge,2.5);
  shape(c,'M-1-16Q7-33 17-21Q21-12 8-8Z',suit,edge,2.4);
  shape(c,'M10-22L12-20M7-19L9-17','','#d79e72',1.4);
  shape(c,'M-4-14L4-5','',jade,4);
  at(c,x,y,1,0,()=>lantern(c,call));
  c.restore();
}
