import {type Brush,at,glow,spot,tau,wash,shape,ivory,spark} from './art';
import {type Passage} from './sky';

function rings(c:Brush){
  glow(c,0,0,161,'#ffb08e6e');
  const band=(front:boolean,r:number,line:number,color:string)=>{
    c.beginPath();
    c.ellipse(0,0,r,.165*r,0,front?0:Math.PI,front?Math.PI:tau);
    c.strokeStyle=color;c.lineWidth=line;c.stroke();
  };
  const orbit=(front:boolean)=>{
    band(front,105,1.1,'#fffbe3ae');
    band(front,96,4.2,'#ffe898ca');
    band(front,90,5.5,'#ffffd8');
    band(front,81,1,'#fff6b7db');
  };
  orbit(false);
  spot(c,0,0,53,wash(c,-50,53,['#fff6b2','#ffaf70','#ed6792','#803f89']));
  c.save();c.clip();
  shape(c,'M-58-27Q5-17 58-29L56-23Q9-9-56-23M-58-15Q8-6 66-16L56-7Q-1 2-59-11M-56 3Q8 14 60 3L57 7Q-1 20-56 8','#fff7cd65','');
  shape(c,'M-54 21Q18 40 58 22L56 37Q-6 52-58 28Z','#7f3b8e54','');
  shape(c,'M-54-7Q-49-50-2-54C-26-8 9 32 55 9Q48 62-20 61Q-55 46-54-7','#4d359951','');
  shape(c,'M40-33Q53-18 50-4Q48-13 40-33M9-52Q25-51 32-41Z',ivory,'');
  band(true,72,8,'#772b7238');c.restore();
  orbit(true);
  spark(c,66,12,7);spark(c,-95,4,4);
  spot(c,92,-35,5,'#ffdb85');spot(c,-73,-58,3.4,'#fffaeb');
}
function ocean(c:Brush){
  glow(c,0,0,167,'#60ffda82');
  spot(c,0,0,56,wash(c,-53,56,['#9bf6f6','#309bcd','#0d5a91','#003356']));
  c.save();c.clip();
  shape(c,'M-49-31L-7-27L-18-14L-5-9L-13-5L-1 2L-19 13L-22 28L-38 36L-33 16L-47 5L-61 6ZM26-48L28-26L13-19L11-10L29-7L24 4L41 14L65-12L55-46ZM-14 46L23 33L33 48L2 61L-20 57Z','#69d6af','');
  shape(c,'M-50-16Q-19-26 11-15Q-16-20-50-16M-24-3Q0-7 43-1Q-7-3-24-3M-5 16Q20 14 61 21L30 21L26 24Q4 19-5 16M-59 7L-42 10L-28 8L-10 14L-64 14','#dbffffb0','');
  shape(c,'M-48-31C-26 38 16 44 57 1L47 60H-71Z','#16277261','');
  c.restore();
  shape(c,'M-38-39Q-11-62 21-47Q-8-59-38-39M49 0Q42 27 22 33Q40 25 49 0','#f8ffe8','');
  shape(c,'M-52-14A54 54 0 0 1 36-41','','#e4ffd1',3);
  c.beginPath();c.ellipse(0,0,111,65,-.5,0,tau);
  c.strokeStyle='#adfff889';c.lineWidth=1.3;c.stroke();
  for(const [x,y,r] of [[-95,55,11],[27,-78,7],[45,54,3]]){
    spot(c,x,y,r,wash(c,y-r,y+r,['#fff8ba','#ff9254','#7f6199']));
    spot(c,x-r*.32,y-r*.52,r*.24,ivory);
  }
}
function moon(c:Brush){
  glow(c,0,0,204,'#ffd67864');
  for(const r of [139,148,165]){
    c.beginPath();c.arc(0,0,r,0,tau);
    c.strokeStyle='#fff5bc45';c.lineWidth=1.1;c.stroke();
  }
  spot(c,0,0,92,'#5529726b');
  shape(c,'M50-77A92 92 0 1 0 90 19C32 71-58-24 50-77Z',wash(c,-82,92,['#fff6c0','#fffbe6','#ffe89a','#ffa57b']),'#fff7c9',2.6);
  for(const [x,y,r] of [[-70,-18,8],[-58,-31,3],[-44,55,13],[-24,66,5],[17,73,5],[-66,40,4]]){
    spot(c,x,y,r,'#e2807c42',r*.87);
  }
  spark(c,50,-19,12);spark(c,-71,-58,8);
  shape(c,'M-107 6Q-71 3-67 11L-21 15Q-65 21-136 15Q-132 9-107 6M15 53Q45 44 92 52L137 56Q99 63 8 58','#f7c5d370','');
}
export function planet(c:Brush,route:Passage){
  if(route===0)at(c,0,0,1,-.41,()=>rings(c));
  else if(route===1)ocean(c);
  else moon(c);
}
