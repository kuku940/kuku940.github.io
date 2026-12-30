import {type Brush,at,edge,gold,ivory,paint,shape,spark,spot,tau,wash} from './art';
import {type Passage} from './sky';

const peach='#ff6948',lagoon='#53f1d4',ink='#142049';
function breeze(c:Brush){
  spot(c,24,-19,16,gold);
  shape(c,'M-53 23Q-26-6-1 18Q31-4 50 26V57H-48Z','#7ad5aa');
  shape(c,'M-25 31L-14-21H13L27 31Z',ivory,edge,3.4);
  shape(c,'M6-15L17-13L24 28H15Z','#f9ab60','');
  shape(c,'M-21-17L-5-36Q0-41 5-36L19-17Z',peach,edge,3.3);
  shape(c,'M-6 29V17Q0 8 7 17V30Z','#925777',edge,3);
  shape(c,'M-24 3Q0 8 23 4L21 9Q0 14-24 9Z',gold,edge,2.1);
  at(c,0,-15,1,.57,()=>{
    for(let i=0;i<4;i++){
      c.rotate(tau/4);
      shape(c,'M-1 0L-2-35L11-33L9-10L2-11L2 0Z','#ffb444',ink,2.8);
      shape(c,'M0-33L9-31V-25H0Z',ivory,'');
    }
    spot(c,0,0,8,ink);spot(c,0,0,5,peach);
  });
  shape(c,'M-51 34Q-22 22 0 29T48 28V58H-50Z','#65bb65',edge,2.7);
  shape(c,'M-41 33Q-24 27-10 31M8 37Q28 38 34 34','',ivory,2.2);
}
function canopy(c:Brush){
  shape(c,'M-46 30Q-8 10 43 26V54H-46Z','#43cfbe');
  shape(c,'M-22 26Q-6 10-21-13L0-8L14-14Q3 11 19 28L3 24L-6 30L-8 23Z','#bb6c58',edge,3.5);
  shape(c,'M-12 21Q-4 12-7-2M3-2Q1 7 6 16','',gold,2.4);
  shape(c,'M-26-20C-29-35-12-45-1-39Q16-45 20-29C37-33 46-12 34-4Q33 8 12 5Q-3 10-11-1Q-20 9-35 1Q-46-15-26-20Z',
    wash(c,-40,3,['#9cfbef','#11c69b','#166a93']),edge,3.4);
  shape(c,'M-26-19Q-22-38-4-35Q-14-33-19-20ZM-1-25Q0-38 13-30Q4-29-1-25','#fff9b6','');
  for(const [x,y] of [[23,17],[-29,12]]){
    at(c,x,y,1,0,()=>{
      shape(c,'M0-11V0','',ink,2.6);
      spot(c,0,0,7,ink);spot(c,0,0,4.5,gold);spot(c,-1,-1,2.4,ivory);
    });
  }
  spark(c,-12,-15,7);spark(c,2,-8,4);spark(c,20,-17,6,gold);
  shape(c,'M-36 37L-17 33M5 35L22 36','',ivory,2);
}
function guide(c:Brush){
  shape(c,'M-19 26L-9-19H10L20 26Z',ivory,edge,3.3);
  shape(c,'M-11-9L11-12L14 1L-14 5ZM-15 11L15 8L18 17L-17 21Z',peach,edge,2.1);
  shape(c,'M-10-17V-33H10V-17Z',gold,edge,3.3);
  shape(c,'M-16-32L0-44L16-32ZM-15-18H15V-14H-15Z',peach,edge,3.2);
  shape(c,'M-10-26L-45-32L-47-8ZM10-26L52-30L43-11Z',ivory,'');
  shape(c,'M-46 20Q-30 14-16 23T12 21Q28 14 44 21V56H-48Z','#378cd4',edge,3.4);
  shape(c,'M-39 29Q-27 22-13 30T14 29Q27 21 38 29','',lagoon,4.5);
  shape(c,'M-21 36Q-6 45 9 35','',ivory,2.7);
  spark(c,0,-25,7,'#fffef5');
}
export function seal(c:Brush,route:Passage,earned:boolean){
  // A dotted placeholder on the ticket becomes a full-color postage seal.
  c.save();
  const cut=new Path2D();
  for(let i=0;i<48;i++){
    const angle=i*tau/48,r=i%2?64:69;
    cut.lineTo(r*Math.cos(angle),r*Math.sin(angle));
  }
  cut.closePath();
  if(!earned){
    c.setLineDash([4.5,5.4]);
    spot(c,0,0,61,'#ebe1c9');c.strokeStyle='#b29f81';c.lineWidth=2;c.stroke();
    c.setLineDash([]);
    spot(c,0,0,49,'#fff5d4');
  }else{
    c.save();c.translate(1,3);paint(c,cut,'#2c26534a','');c.restore();
    paint(c,cut,ivory,edge,2.1);
    spot(c,0,0,61,edge);
    spot(c,0,0,55,[gold,lagoon,'#ffab8f'][route]);
    spot(c,0,0,51,ink);
  }
  c.save();
  c.beginPath();c.arc(0,0,48,0,tau);c.clip();
  if(earned)spot(c,0,0,48,wash(c,-47,39,[['#2745a5','#dc9dd9'],['#074787','#4dd4cd'],['#55369b','#f993ac']][route]));
  [breeze,canopy,guide][route](c);
  if(!earned)spot(c,0,0,49,"#eddfc4b8");
  if(earned){
    spark(c,-29,-27,5);spark(c,31,6,4.5,gold);spark(c,-37,-3,3.5);
    shape(c,'M-36-34Q-17-56 19-47Q-12-48-36-34','#fff6e59c','');
  }
  c.restore();
  if(earned){
    for(let i=0;i<32;i++){
      const a=i*tau/32;spot(c,58.4*Math.cos(a),58.4*Math.sin(a),1.28,ivory);
    }
    at(c,0,54,1,0,()=>shape(c,'M0-12L4-5L12-4L6 2L8 11L0 7L-8 11L-6 2L-12-4L-4-5Z',gold,edge,2.3));
  }
  c.restore();
}
