import {type Brush,at,edge,glow,gold,ivory,paint,random,shape,spark,spot,tau,wash} from './art';
import {bush,crystal,garden,stone} from './island';
import {lantern,panes} from './pier';

function spray(c:Brush,seed:number){
  const rand=random(seed);
  const cap=new Path2D();
  cap.ellipse(0,-2,46,24,0,0,tau);
  for(let i=0;i<20;i++){
    const a=i/20*tau,r=6+rand()*12,x=43*Math.cos(a),y=20*Math.sin(a);
    cap.moveTo(x+r,y);cap.ellipse(x,y,r,r*(.6+rand()*.46),0,0,tau);
  }
  c.save();
  c.save();c.scale(1.05,1.084);paint(c,cap,'#11355e','');c.restore();
  paint(c,cap,wash(c,-33,31,['#9bf5d6','#16beaa','#09588b','#253761']),'');
  c.clip(cap);
  c.translate(-2,4);paint(c,cap,wash(c,-35,22,['#36cfa3','#118c90','#173d76','#291c62']),'');
  for(let i=0;i<20;i++){
    const x=(rand()-.5)*107,y=rand()*34-30;
    spot(c,x,y,6+rand()*14,wash(c,y-14,y+12,['#53e9c48c','#155ba090','#162f672a']),8+rand()*9);
  }
  for(let i=0;i<42;i++){
    at(c,rand()*112-56,rand()*44-29,.45+.86*rand(),rand()*2-1,()=>{
      const color=['#10c3a6','#4adbc0','#58cce9','#65eec5','#14abca','#2d71b3'][i%6];
      shape(c,'M-5-4Q1-5 5 4Q-4 5-5-4Z',color,'');
    });
  }
  c.restore();
}
function canopy(c:Brush,top:boolean){
  const tufts=top?
    [[-123,-143,.74],[-94,-168,.82],[102,-161,1],[139,-133,.63],
     [-44,-197,.84],[40,-206,1.07],[79,-186,.73],[6,-215,.91],[-39,-174,.86],[34,-150,.74]]:
    [[-91,-109,.92],[-49,-143,1.27],[0,-180,1.34],[66,-130,1.23],[118,-101,.84],[-7,-93,.85]];
  for(const [x,y,s] of tufts)at(c,x,y,s,.002*x,()=>spray(c,x+y));
}
function trunk(c:Brush){
  spot(c,7,3,83,'#11335b7d',14);
  const wood=wash(c,-145,20,['#282052','#642d62','#a35d61','#4b2c57']);
  shape(c,'M-68 12C-38-11-19-38-42-73C-56-93-89-72-117-117Q-84-92-73-100L-85-140L-53-96L-28-88L-44-142L-10-100L4-178L20-115L71-167L45-107L123-126L96-102Q67-102 47-78C20-46 38-3 87 6Q67 18 34 6Q28 13 39 19L-5 10L-44 19L-33 6Z',wood,edge,3.2);
  shape(c,'M-60 10Q-18-25-37-70L-56-90Q-20-84-13-54Q-12-87 0-110C-10-56 22-49-16-7L-35 2Q-25-10-22-25L-35-5Z','#cf7260','');
  shape(c,'M-70-92L-104-108M-31-81Q-4-64-18-29Q-19-8-48 4M26-109Q50-149 65-150M40-83L67-97M37-25Q49-2 74 4','', '#fbaf74',2.6);
  shape(c,'M8-96Q18-73 28-74L27-54Q11-29 28 1L7-4L-19 8Q24-30 8-96M37-56Q37-20 74 8Q18-12 37-56','#492647','');
  shape(c,'M22-93Q19-80 29-78M-8-74Q5-54-12-29M30-18L43-1M11-29Q18-21 10-16','',edge,2);
  shape(c,'M-23-49C-70-38-65-20-12-18C43-16 43-6 38 4','',edge,8);
  shape(c,'M-23-49C-70-38-65-20-12-18C43-16 43-6 38 4','', '#c26952',4);
  for(let i=0;i<14;i++){
    const x=-48+6.4*i,y=-30+14*(1-Math.exp(-.48*i))+18*Math.pow(i/14,4);
    at(c,x,y,.87,-.14+.31*Math.cos(i*.52),()=>shape(c,'M-5-2L9-5L10 0L-5 3Z','#ffbd67',edge,1.5));
  }
}
function cabin(c:Brush){
  shape(c,'M-33-12V-43L26-50L31-3L19 4L-13 2Z',
    wash(c,-44,-3,['#a24c53','#ffb456','#ffd682']),edge,2.6);
  shape(c,'M-29-38V-6M-14-38V0M14-38V0M29-38V-6','', '#823c4b',2.6);
  shape(c,'M-44-36Q-29-63-7-58Q10-75 34-55Q48-45 42-34L3-37Z',
    wash(c,-68,-32,['#ffdb7e','#fe6246','#c5316e']),edge,3);
  shape(c,'M-40-42Q-1-47 42-39L41-34L0-36L-43-36Z',ivory,edge,1.8);
  shape(c,'M-36-44Q-25-58-12-55Q-27-50-36-44M-6-56Q7-68 18-60Q2-62-6-56','#ffffb8','');
  for(const [x,y,r] of [[-19,-48,3],[0,-51,5],[14,-55,2],[22,-47,4],[31,-50,1.7]])spot(c,x,y,r,ivory,r*.68);
  for(const x of [-22,22]){
    spot(c,x,-22,6,edge);spot(c,x,-22,4,'#65caba');
    spot(c,x-1,-23,2,'#ecffe3');
  }
  shape(c,'M-37-5Q0 3 39-6L33 5Q-4 13-33 4Z','#95554e',edge,2.8);
  shape(c,'M-35-3Q-4 5 36-4','',gold,2);
}
function shroom(c:Brush,x:number,y:number,s:number){
  at(c,x,y,s,0,()=>{
    shape(c,'M-7-1L-2-20H5L8 0Z',ivory,edge,2.3);
    shape(c,'M-16-15Q-9-37 6-33Q18-28 18-16Q0-11-16-15Z','#ff657a',edge,2.6);
    for(const [x,y,r] of [[-7,-20,2],[2,-27,4],[10,-21,2.6]])spot(c,x,y,r,ivory);
  });
}
function ladder(c:Brush){
  shape(c,'M-117-4L-103-9L-64-6L-59 4L-64 12L-108 10Z','#955152',edge,2);
  shape(c,'M-110-2L-96-5L-73-4L-62 4L-69 6L-105 4Z','#ffd774','');
  shape(c,'M-96-3L-92 5M-80-4L-75 6','',edge,1.6);
  const cord='M-98-4L-70-72M-71-1L-49-70';
  shape(c,cord,'',edge,5);shape(c,cord,'','#cc855d',2);
  for(let i=0;i<8;i++){
    at(c,-87+i*3.36,-7-i*8,1,.05,()=>{
      shape(c,'M-14-3H15L13 2H-14Z','#ffc36a',edge,1.6);
    });
  }
}
function stream(c:Brush){
  shape(c,'M-137 7Q-130-5-98-6Q-57-4-33 14Q-11 25-15 43L-73 43Q-93 23-117 25Q-148 20-137 7Z','#e8fffe',edge,1.5);
  shape(c,'M-135 6Q-116-6-80 3Q-38 10-20 42L-68 42Q-66 31-117 20Q-141 17-135 6Z','#0f7fbd','');
  shape(c,'M-133 10Q-75-10-26 40L-63 34Q-49 27-121 17ZM-126 15Q-84 14-67 30L-95 19Z','#46defd','');
  shape(c,'M-83 18L-59 20M-129 8L-112 6M-61 15L-50 19M-120 16H-107','',ivory,1.9);
}
export function grove(c:Brush){
  garden(c,1);
  at(c,-227,25,.74,-.03,()=>stone(c,1));
  at(c,219,-51,.63,.1,()=>stone(c,1));
  at(c,218,-60,.8,.1,()=>crystal(c));
  at(c,193,98,.4,-.2,()=>stone(c,1));
  shroom(c,-233,18,1.12);shroom(c,-218,21,.65);
  stream(c);
  canopy(c,false);
  trunk(c);
  ladder(c);
  at(c,-56,-76,.95,0,()=>cabin(c));
  at(c,69,-95,.68,.01,()=>cabin(c));
  canopy(c,true);
  for(const [x,y,s] of [[-156,5,.89],[-138,-4,.53],[39,18,.51],[58,11,.81],[140,5,.99]]){
    bush(c,x,y,s,1);
  }
  shroom(c,84,14,1.2);shroom(c,104,11,.75);shroom(c,147,-3,.8);
  at(c,-152,-11,.84,-.27,()=>crystal(c));
}
function waterfall(c:Brush,t:number,lit:number){
  glow(c,-48,71,61,lit>.25?'#40efef89':'#72d5ff54',131);
  shape(c,'M-76 36Q-65 32-54 32Q-35 30-16 37Q-4 52-19 126L-4 191L-84 207Q-59 95-76 36',
    wash(c,32,202,['#c0ffff','#6dedff','#389add','#4ba9f69b','#aff6ff00']),'');
  shape(c,'M-71 36Q-52 24-35 32Q-14 31-13 50Q-25 38-28 51Q-33 29-50 43Q-53 37-72 41','#deffff','');
  shape(c,'M-64 38L-64 115L-80 195L-69 105L-70 41M-26 46L-25 119L-41 180L-36 101L-38 39',
    wash(c,35,180,['#256fce9c','#137ad1ce','#5ee8fc00']),'');
  const rand=random(7531);
  for(let i=0;i<45;i++){
    const travel=(rand()+t*(.64+rand()*.53))%1;
    const x=-73+rand()*57+Math.sin(i)*travel**2*11;
    const y=38+travel**1.8*153;
    c.save();
    c.globalAlpha*=(1-travel)*(.34+.6*rand());
    spot(c,x,y,.65+rand()*1.5,ivory,travel*19+3);
    c.restore();
  }
  for(let i=0;i<13;i++){
    const u=(i/13+t*.4)%1;
    glow(c,-49+Math.cos(16*i)*43,168-32*u+Math.sin(i)*15,14+23*u,'#acffff37');
  }
}
function string(c:Brush,x:number,y:number,h:number,t:number,lit:number){
  const phi=Math.sin(t*1.54+x)*.14+.065;
  at(c,x,y,1,phi,()=>{
    shape(c,'M0 0V'+h,'',edge,2.8);
    shape(c,'M0 0V'+h,'','#facd74',1.1);
    spot(c,0,-1,4,edge);spot(c,0,-1,2.4,gold);
    at(c,0,h+8,.68,-phi/2,()=>lantern(c,lit));
  });
}
export function flies(c:Brush,t:number,lit:number){
  waterfall(c,t,lit);
  panes(c,-55,-95,20,24,lit);panes(c,69,-108,14,17,lit);
  string(c,-147,-135,58,t,lit);
  string(c,-111,-102,41,t,lit);
  string(c,12,-141,68,t,lit);
  string(c,108,-103,57,t,lit);
  string(c,150,-132,70,t,lit);
  const rand=random(10217);
  // Each group starts in the crown. Lit branches loosen into a spiral of lights.
  for(let i=0;i<66;i++){
    const a=i*2.4+t*(.28+.14*rand());
    const x=(rand()-.5)*252,y=-196+rand()*65+Math.abs(x)*.24;
    const spread=i%2===0?lit:0;
    const u=x+(Math.cos(a)*(152+rand()*59)-x)*spread+Math.cos(a*5)*6;
    const v=y+Math.sin(t*1.7+i)*5+spread*(54+Math.sin(a)*(66+rand()*41));
    const glowSize=(.7+.3*Math.sin(t*2.6+3*i));
    const r=glowSize*(.9+lit*(2+rand()));
    c.save();c.globalAlpha*=.42+.58*lit;
    glow(c,u,v,5.1*r,i%5?'#ffeb309c':'#59ffddd1');
    if(i%4===0)spark(c,u,v,r*1.9,ivory);
    else spot(c,u,v,r,i%5?'#fffd8a':'#b4fff4');
    c.restore();
  }
}
