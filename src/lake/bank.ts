import {type Brush,at,glow,ink,random,spot,stroke,wash,width} from './brush';
import {pine} from './range';

const edge='#09122d';
function station(c:Brush){
  glow(c,0,0,187,'#ff963866');
  ink(c,'M-97 1V-74H89V0',wash(c,-81,-8,['#54749e','#1e305e']));
  ink(c,'M10 -72H88V4H22Z','#172451');
  ink(c,'M-105 -68Q-97 -169 -5 -175Q83 -184 96 -68Z',wash(c,-171,-65,['#f3e5c0','#83bbd6','#537cb2']));
  ink(c,'M-97 -100Q-60 -159 -16 -166Q-42 -121 -36 -73H-104ZM-4 -169Q54 -153 62 -71H48Q47 -143 -4 -169','#274b81');
  stroke(c,'M-92 -119Q-47 -183 13 -170M-99 -79H95','#fff0ac',4);
  ink(c,'M-114 -77H102V-61H-114Z','#1a2952');
  ink(c,'M-110 -76H97V-70H-110Z','#ed6a42');
  at(c,-11,-129,1,-.58,()=>{
    ink(c,'M-36 -18H146V16H-36Z',wash(c,-18,16,['#ffeccc','#6bd1de','#3066a9','#152755']));
    ink(c,'M23 -27H128V24H23Z',wash(c,-27,24,['#ffce63','#f99856','#ef593d','#812d5f']));
    stroke(c,'M29 -18H121','#ffeaa6',6);
    stroke(c,'M15 -23V19M52 -25V22M130 -30V27','#172249',10);
    spot(c,148,0,12,'#203258',26);spot(c,151,0,9,'#52e2e9',20);
    spot(c,154,-4,3,'#fffdbe',10);glow(c,155,0,39,'#84f5ff99');
  });
  for(let i=0;i<6;i++){
    const x=-80+i*27;
    c.fillStyle='#0a1734';c.fillRect(x-2,-47,18,35);
    c.fillStyle=i===4?'#5073a5':'#ffc065';c.fillRect(x,-44,14,29);
    stroke(c,`M${x+7} -44v29m-8 -14h15`,'#183059',2);
    if(i!==4)glow(c,x+7,-30,30,'#ffad4666');
  }
}

function beacon(c:Brush){
  ink(c,'M-48 0L-23 -205H23L48 1Z',wash(c,-201,0,['#ffecbd','#b3d1da','#4971ac']));
  ink(c,'M-35 -111L-28 -157L29 -142L35 -95ZM-45 -34L-39 -80L40 -57L45 -11ZM-21 -231Q-9 -267 1 -268Q16 -264 29 -231Z','#dc543d');
  ink(c,'M5 -203L17 0H51L22 -202Z','#30184269');
  ink(c,'M-37 -232H37V-193H-37Z','#081a41');
  ink(c,'M-18 -229H19V-203H-18Z','#ffefac');
  stroke(c,'M0 -268V-288M-44 -217V-192H44V-218M-44 -210H44','#11244a',4);
  stroke(c,'M-27 -230H24M-32 -190H32','#f89969',4);
  ink(c,'M-16 0V-23Q-3 -45 12 -24V1Z','#14214e');
  for(let i=0;i<3;i++){
    c.fillStyle='#102550';c.fillRect(-8,-174+i*51,14,21);
    c.fillStyle='#ffbd59';c.fillRect(-6,-172+i*51,9,17);
  }
  spot(c,0,-288,5,'#ff734a');
  glow(c,0,-215,81,'#ffbb4cbe');glow(c,0,-215,31,'#fffbb3');
}

function tent(c:Brush){
  glow(c,-25,-62,166,'#ffad3969');
  ink(c,'M-122 4L-53 -119L31 -125L126 0Z','#082043');
  ink(c,'M-43 -122L40 -129L122 -7L35 5Z',wash(c,-119,2,['#fff091','#ffb239','#ea5c2c','#9b3152']));
  ink(c,'M-117 5L-43 -123L41 3Z',wash(c,-128,1,['#ffbd42','#f57d23','#ab3741']));
  ink(c,'M-98 4L-42 -106L14 3Z',wash(c,-100,0,['#ffd062','#fff5b7','#ff9c29']));
  ink(c,'M-94 5L-42 -105Q-47 -50 -83 -18L-63 2ZM-42 -104Q-8 -70 -9 -40L11 2H-27L-20 -37Z','#e65026');
  ink(c,'M-55 2L-44 -62L-35 2Z','#a64132');
  ink(c,'M-12 -94L38 -100L61 -65L13 -60Z','#6d3551');
  ink(c,'M-4 -90L36 -96L53 -69L14 -65Z','#582447');
  stroke(c,'M-1 -89L33 -93L53 -70M-6 -119L71 0M40 -125L121 -7','#ffc24d',2);
  stroke(c,'M-54 -138L38 4M-35 -138L-116 7','#182046',5);
  stroke(c,'M-110 4L-47 -120L37 -126M-43 -120L33 -1','#fff379',3);
  stroke(c,'M42 -125L157 6M-44 -119L-162 5','#d1ac8f',1);
  for(const x of [-162,157])stroke(c,'M'+x+' -1v10',edge,6);
  glow(c,-42,-34,88,'#ff9e3688');
  stroke(c,'M-126 -71V1M-126 -70Q-108 -93 -102 -67','#142344',4);
  ink(c,'M-114 -64H-95V-41H-114Z','#ffc450');
  stroke(c,'M-115 -66H-94M-115 -42H-94','#302849',5);
  glow(c,-105,-51,46,'#ff9626b7');spot(c,-105,-51,6,'#ffffc1',10);
}

function cat(c:Brush){
  ink(c,'M-46 0Q-69 -25 -39 -30Q39 -33 52 -28Q72 -10 53 4Z','#532e3d');
  spot(c,50,-13,13,'#bb6240',17);spot(c,51,-12,9,'#703948',13);
  stroke(c,'M12 -31C50 -41 27 9 3 -4Q-5 -10 -16 -2',edge,16);
  stroke(c,'M12 -31C50 -41 27 9 3 -4Q-5 -10 -16 -2','#ffbb72',11);
  stroke(c,'M26 -28L33 -31M26 -9L31 -6M12 -8L10 0','#df6737',5);
  ink(c,'M-26 -28Q-19 -64 -12 -66L16 -64Q24 -47 23 -30Q7 -16 -26 -28Z','#ffedce');
  ink(c,'M-26 -28Q-19 -64 -12 -66L4 -63Q-11 -48 0 -23Z','#7296b9');
  stroke(c,'M-24 -61Q2 -49 22 -63L26 -55Q-5 -43 -24 -53Z','#f5682b',7);
  ink(c,'M17 -58Q38 -79 57 -70L77 -76L67 -67L79 -60Q53 -68 26 -51Z','#ff9143');
  ink(c,'M-29 -77L-27 -103L-11 -91Q-2 -93 11 -91L26 -102L29 -78Q32 -55 0 -57Q-27 -55 -29 -77Z',edge);
  ink(c,'M-26 -76L-24 -98L-11 -87Q-1 -91 11 -88L24 -98L26 -76Q26 -60 1 -60Q-24 -59 -26 -76Z',wash(c,-90,-60,['#fffbd9','#ffd9aa','#dd8171']));
  stroke(c,'M-10 -87L-7 -78M0 -87V-75M9 -86L7 -80','#df8744',5);
  stroke(c,'M-22 -72L-36 -75M-21 -68H-35M23 -70L34 -73M25 -66H34',edge,1.7);
  stroke(c,'M-20 -49L-26 -30','#97c0d8',6);
}

export const fire={x:2282,y:750};
export const light={x:3176,y:493};
export function bank(c:Brush){
  const rand=random(78902);
  const rim=(x:number)=>717+16*Math.cos(x*.013)+14*Math.sin(x*.037);
  c.save();
  c.translate(0,-360);
  for(const x of [211,530,763,1438,1575,1833,2446,2613,2935,3522,3704,3975]){
    for(let i=0;i<11;i++){
      const p=x+(rand()-.5)*180;
      pine(c,p,rim(p)+16,.38+rand()*1.25,'#10204a');
    }
  }
  c.beginPath();c.moveTo(0,900);
  for(let x=0;x<=width;x+=3)c.lineTo(x,rim(x)-rand()*5);
  c.lineTo(width,900);c.fillStyle=wash(c,690,900,['#102653','#0f1a3d','#060c26']);c.fill();
  for(const x of [593,1247,1581,1813,2540,2773,3664,3950]){
    pine(c,x,rim(x)+43,2.35+rand()*.56,'#091733');
    pine(c,x+75,rim(x)+65,1.7,'#0a1939');
  }
  glow(c,2098,762,334,'#cd532653',103);
  glow(c,2180,751,191,'#ff913743',58);
  at(c,996,723,1,0,()=>station(c));
  at(c,light.x,light.y+215,1,0,()=>beacon(c));
  at(c,2022,730,1,0,()=>tent(c));
  at(c,2174,752,1,0,()=>cat(c));
  glow(c,fire.x,fire.y,94,'#ffab4666',31);
  for(let i=0;i<10;i++){
    const a=i*.628;
    spot(c,fire.x+Math.cos(a)*36,fire.y+Math.sin(a)*9,7+rand()*4,'#6e4955',4+rand()*4);
  }
  for(let i=0;i<3400;i++){
    const x=rand()*width,y=rim(x)+rand()*178;
    const h=y>805?rand()*27:rand()*9;
    const tilt=rand()*13-6;
    c.strokeStyle=y>815?'#060f28':i%4?'#1d326079':'#090e26a0';
    c.lineWidth=y>815?3:1.5;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+tilt,y-h);c.stroke();
    if(i%9===0)spot(c,x+tilt,y-h,1.2+rand()*1.45,i%2?'#ffbc66':'#ad8de3');
  }
  c.restore();
}
