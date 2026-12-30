import {type Brush,at,spot,spark,wash,glow,edge,ivory,shape,paint} from './art';

const blue='#3b568e',cream='#fff5db';
function flukes(c:Brush){
  // The two lobes share the same pivot at the narrow end of the tail.
  const far=wash(c,-60,11,['#fff6cc','#9decff','#5984c5']);
  shape(c,'M6 4C-12-5-19-37-6-56Q-2-65 2-55Q9-36 18-30Q23-11 13 3Z',far,blue,2.3);
  shape(c,'M0-55Q6-43 15-33Q17-25 12-14Q13-31 0-55','#fff9d2','');
  const near=wash(c,-31,14,['#ffffdf','#c9edff','#92bff6','#7f7ebe']);
  shape(c,'M13 5C-18 10-36-19-66-23Q-79-24-67-30C-33-44-3-27 9-5Z',near,blue,2.2);
  shape(c,'M-69-27Q-35-37-14-22Q-35-44-67-29Z','#fff9cf','');
  shape(c,'M-48-22Q-28-16-19-6M-27-22Q-17-17-12-10','',cream,1.6);
  shape(c,'M-5-23Q-4-14 1-8','',cream,1.4);
}
function flipper(c:Brush,near:boolean){
  const color=near?wash(c,-6,78,['#d2ebfc','#a3c9f6','#7a99dd','#a8d8ed']):'#6583bc';
  shape(c,'M18 0C16 29-23 67-87 75Q-99 76-89 69C-55 46-42 4-10-8',color,blue,2.3);
  if(!near)return;
  shape(c,'M15 9Q0 54-87 72Q-29 43-8 39Q8 26 15 9','#617bc058','');
  shape(c,'M-81 67Q-59 46-47 28T-11-4Q-32 8-42 30Q-58 54-81 67','#fffbde','');
  for(const [x,y,r] of [[-36,38,3],[-47,45,1.6],[-40,49,1],[-19,23,2],[-29,28,1]])spot(c,x,y,r,'#fffbdd');
}
function skin(c:Brush,rootY:number,tailY:number){
  // Grooves on the throat fan toward the belly. The leading edge of the
  // lower jaw just breaks the smiling silhouette.
  const belly=new Path2D();
  belly.moveTo(192,-1);
  belly.bezierCurveTo(144,50,90,-4,19,23);
  belly.bezierCurveTo(-22,39,-65,43+rootY*.59,-143,tailY+13);
  belly.lineTo(-147,88);belly.lineTo(192,89);
  paint(c,belly,wash(c,2,76,['#fff1b8','#ffefcf','#ffcab7','#bfaad5']),'');
  shape(c,'M-26 39Q74 12 121 21Q149 26 181 10Q142 36 88 29Q34 24-26 39','#fff8df','');
  for(let i=0;i<9;i++){
    c.beginPath();
    c.moveTo(172-i*10,18+6*Math.sin(i*.49));
    c.quadraticCurveTo(161-i*13,42+i*1.7,135-i*19,66+15*Math.sin(i*.29));
    c.strokeStyle='#cc897d8c';c.lineWidth=1.4;c.stroke();
  }
  shape(c,'M-91 0Q-7-41 94-53Q27-42-12-16Q-41 6-91 0','#d9f7ff66','');
  const mantle=new Path2D();
  mantle.moveTo(-128,tailY-13);
  mantle.bezierCurveTo(-62,rootY-19,-36,-76,52,-78);
  mantle.quadraticCurveTo(130,-89,177,-47);
  mantle.bezierCurveTo(109,-76,63,-37,6,-43);
  mantle.bezierCurveTo(-42,-41,-84,rootY+4,-128,tailY-13);
  paint(c,mantle,cream,'');
  shape(c,'M3-44Q43-68 88-65Q41-59 25-43M111-71Q146-63 168-47Q148-53 121-52','#ffffffd9','');
  shape(c,'M-80 5Q-5-32 31-32M141-45Q159-39 164-35M172-31L176-28','',cream,2.5);
  for(const [x,y,r] of [[-102,4,2.8],[-91,13,1.5],[-77,-10,2],[-62,-11,3.2],[-55,3,1.6],
    [-38,-14,2.3],[-28,-24,1.8],[76,-37,4],[84,-31,2],[70,-20,2.5],[101,-42,1.7],[170,-20,2.5],[159,-28,1.3]]){
    spot(c,x,y,r,cream);
  }
  for(const [x,y,r] of [[-79,1,4],[-8,-22,4.5],[92,-31,4],[70,-11,3]])spark(c,x,y,r);
}
function face(c:Brush,call:number){
  glow(c,108,10,26,'#ff8198cb',15);
  for(const x of [99,106,113])shape(c,'M'+x+' 12l3-5','', '#d9798e',1.8);
  if(call>.25){
    spot(c,124,-5,6.5,edge,8);
    spot(c,126,-8,2.5,'#fffefa');
    spot(c,122,-1,1.4,'#85d8ff');
  }else{
    shape(c,'M107-10Q123 4 140-11Q124 12 107-10',edge,edge,1.6);
    shape(c,'M109-7Q105-8 104-11','',edge,2);
  }
  shape(c,'M141 14Q169 22 190-2M141 13Q141 16 139 18','',blue,2.5);
  shape(c,'M148 19Q167 24 177 14','',cream,2);
}
function canopy(c:Brush,t:number,rootY:number){
  // Small cumulus clouds grow along the animal's back.
  const drift=Math.cos(t*.32)*1.5;
  const clouds=[[-76,-19+rootY*.49,10],[-63,-25+rootY*.42,12],[-47,-36+rootY*.32,19],[-28,-50+rootY*.18,24],[0,-58,21],[28,-63,21],[53,-65,13],[74,-68,10],[87,-67,6]];
  for(const [x,y,r] of clouds)spot(c,x,y+drift,r,'#fff9da',r*.82);
  const soft=wash(c,-65,-28,['#e9f5ff','#adceff00']);
  for(const [x,y,r] of clouds)spot(c,x-1,y+5+drift,r,soft,r*.72);
}
export function swimmer(c:Brush,t:number,call=0){
  c.save();
  c.lineJoin=c.lineCap='round';
  const beat=t*1.8;
  const drive=Math.sin(beat);
  const tailY=-9+drive*31;
  const tailX=-153+5*drive*drive;
  const rootY=tailY*.72+10*Math.cos(beat);
  const body=new Path2D();
  body.moveTo(tailX+5,tailY-8);
  body.bezierCurveTo(-84,rootY+6,-27,-69,66,-71);
  body.bezierCurveTo(146,-76,195,-37,191,-3);
  body.bezierCurveTo(182,51,82,87,-5,60);
  body.bezierCurveTo(-78,45,-108,rootY+44,tailX,tailY+6);
  // Fill the open contour, leaving the joint with the flukes uninked.
  at(c,93,34,.77,-.26+.18*Math.cos(beat+.3),()=>flipper(c,false));
  at(c,tailX,tailY,1,-drive*.42+.36*Math.cos(beat),()=>flukes(c));
  const snow=wash(c,-72,58,['#ffefc9','#fff7dc','#d3effe','#bad9ff','#92bcf0','#91aae4']);
  paint(c,body,snow,blue,2.6);
  c.save();c.clip(body);
  skin(c,rootY,tailY);
  c.restore();
  canopy(c,t,rootY);
  shape(c,'M-39-35Q-32-39-23-40M85-70Q128-73 165-45','',ivory,3.4);
  at(c,34,13,1,.14+.29*Math.sin(beat-.7),()=>flipper(c,true));
  face(c,call);
  c.restore();
}
