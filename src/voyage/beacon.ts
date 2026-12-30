import {type Brush,at,edge,glow,gold,ivory,random,shape,spark,spot,wash} from './art';
import {bush,crystal,garden,stone,tree} from './island';
import {post} from './pier';

const coral='#f75643',railing='#24315d';
function balcony(c:Brush){
  shape(c,'M-49-14Q-4-24 49-14L50-10Q4-19-49-10Z',gold,edge,2.2);
  shape(c,'M-31 15Q-45 9-53-1L-49-6Q-1 2 49-6L53-1L34 14Z',
    wash(c,3,16,['#57648c','#202951']),edge,3);
  for(let i=-4;i<=4;i++){
    const x=i*11.9,y=-11-x*x*.002;
    shape(c,'M'+x+' '+y+'v13','',edge,3.5);
  }
  shape(c,'M-49-15Q-1-3 49-15M-51 1Q-5 14 51 1','',edge,6);
  shape(c,'M-49-16Q-1-4 49-16M-51 0Q-5 13 51 0','',gold,2.8);
  shape(c,'M-35 6L-33 15M-21 9L-19 16M-1 10L0 18M19 9L21 16M35 6L33 15','',edge,3.3);
}
function starhouse(c:Brush){
  spot(c,5,3,77,'#4f275c6e',14);
  shape(c,'M-28-153L-53-1Q-2 18 56 1L29-153Z',wash(c,-149,7,['#c095a7','#fdf5d2','#fffdea','#ffdc94']),edge,3.2);
  shape(c,'M-32-126Q-2-113 33-126L38-95Q-3-81-38-96ZM-42-64Q-6-49 44-63L49-33Q-2-17-47-33Z',coral,edge,2.3);
  shape(c,'M8-149L28-144L53-3Q38 4 21 4Z','#64417c69','');
  shape(c,'M-29-138L-11-136L-27 3L-47-1Z','#fff5af69','');
  shape(c,'M-56-10Q0 5 58-11L61 1Q5 18-61 1Z','#586296',edge,3);
  shape(c,'M-52-7Q5 7 55-8','',ivory,2.4);
  shape(c,'M-13 4V-21C-13-42 15-42 15-21V5Z','#244074',edge,3);
  shape(c,'M-8 3V-19Q-2-31 10-22V4Z','#3f548e','');
  spot(c,7,-8,2.6,gold);
  shape(c,'M-23 7L22 6L28 12L-25 13Z','#ffc772',edge,2.4);
  shape(c,'M-27 13L25 12L31 20H-33Z',ivory,edge,2.5);
  shape(c,'M-26-147V-198H26V-147Z',
    wash(c,-195,-150,['#62498d','#91cff4','#6287ce']),edge,3.4);
  shape(c,'M-24-190L-14-192L-23-164ZM-8-192L-3-192L-19-155L-24-154Z','#fff6d26e','');
  shape(c,'M-29-152V-194M29-152V-194M-18-155V-192M18-155V-192','',railing,3.8);
  shape(c,'M-40-193L-12-213L0-222L14-213L40-193Z',
    wash(c,-219,-191,['#ffdf79','#ff6a35','#c62d56']),edge,3);
  shape(c,'M-22-197L0-217L-5-198ZM6-211L18-198H12Z',gold,'');
  shape(c,'M-41-192H41L37-186H-37Z','#ffbe4c',edge,3);
  shape(c,'M0-216V-236','',edge,4);
  shape(c,'M-2-249Q-7-235 13-237A14 14 0 1 1-2-249Z',gold,edge,2.5);
  at(c,0,-145,1,0,()=>balcony(c));
}
function pine(c:Brush){
  shape(c,'M-5 0L-3-27L5-23L6 0Z','#963d56');
  shape(c,'M0-91L-19-48L-12-50L-26-27L-16-29L-32-8Q-4 2 32-8L14-29L24-25L11-49L17-45Z',wash(c,-93,-4,['#ef7da3','#763c84','#272d67']),edge,3);
  shape(c,'M0-89L-16-51L-5-59L-21-30L-9-38L-25-11L-3-27Z','#ffa381','');
}
function walls(c:Brush){
  shape(c,'M-143 7L-103-31L-55-33L-38-3L-65 26L-128 22Z','#7b4481',edge,3);
  shape(c,'M-137 6Q-123-35-100-39L-91-18Q-77-22-52-13L-36-3L-75 22Q-95 15-137 6',
    wash(c,-30,19,['#7651a0','#432c6c']),edge,2.8);
  shape(c,'M-131 4L-102-27L-111-6L-72 20ZM-92-15L-54-11L-74 8L-89-8Z','#c586b7','');
}
function stream(c:Brush){
  shape(c,'M-141 17Q-172 3-131-4L-9 10L109-1Q119 37 9 39Q-93 41-141 17Z',
    wash(c,-3,42,['#80cfde','#416bb1','#9da4e2','#ffc3b5']),edge,2.5);
  shape(c,'M-104 23Q-21 40 65 30M94 11Q103 16 83 21M-99 8L-75 10M-62 20H-33M-19 26H11M62 23H78','',ivory,2.3);
  shape(c,'M-8 18L10 17L19 23L-13 22L-23 19M20 28H50L62 25L36 23L10 29M10 32H50L43 35H19Z','#fff5ca99','');
}
export function beacon(c:Brush){
  garden(c,2);
  at(c,223,47,.6,.05,()=>stone(c,2));
  at(c,227,40,.69,-.2,()=>crystal(c));
  at(c,207,116,.33,.09,()=>stone(c,2));
  at(c,-190,84,.61,-.08,()=>stone(c,2));
  at(c,-183,77,.5,.12,()=>pine(c));
  at(c,134,-4,1.13,.036,()=>pine(c));
  at(c,98,-1,.74,.024,()=>tree(c,2));
  at(c,159,-5,.63,.067,()=>pine(c));
  at(c,-84,-14,.92,-.16,()=>pine(c));
  at(c,-125,-11,.65,.02,()=>pine(c));
  stream(c);
  walls(c);
  at(c,21,2,1,0,()=>starhouse(c));
  bush(c,95,13,.9,2);bush(c,121,7,.93,2);
  bush(c,-139,6,.7,2);bush(c,-62,9,.65,2);
}
function porthole(c:Brush,x:number,y:number,lit:number){
  spot(c,x,y,11,edge);spot(c,x,y,8.6,gold);
  spot(c,x,y,6.2,lit>.12?ivory:'#344175');
  at(c,x,y,1,0,()=>shape(c,'M-8 0H8M0-8V8','',edge,1.7));
  if(lit>0){
    c.save();c.globalAlpha*=lit;glow(c,x,y,31,'#ffce4fdf');c.restore();
  }
}
function ship(c:Brush,lit:number){
  shape(c,'M-64-3Q-8 9 62-4Q51 26 9 28Q-47 25-64-3Z',
    wash(c,0,27,['#c46548','#894247','#482654']),edge,3);
  shape(c,'M-60 1Q8 14 57 1M-47 13Q1 28 48 12','',gold,3.6);
  for(const x of [-32,-14,4,22,40]){
    spot(c,x,12-x*x*.002,3.8,edge);
    spot(c,x,12-x*x*.002,2.6,lit>.3?ivory:'#8f97dd');
  }
  shape(c,'M7 0L5-112M-57-7L5-90L54-7','',edge,4.3);
  shape(c,'M5-94Q-66-79-49-13Q-22-8 4-15Z',
    wash(c,-85,-12,['#ffeaae','#fffbd7','#ff8c78']),edge,3.1);
  shape(c,'M-32-72L-6-82Q-25-47-8-16L-32-14Q-53-36-32-72','#ff7662','');
  shape(c,'M11-73Q50-40 56-8L11-15Z',ivory,edge,2.7);
  shape(c,'M18-58L30-41L33-18L19-20Z','#ffc856','');
  shape(c,'M4-109L-29-100L-6-97L5-92Z',coral,edge,2.6);
  shape(c,'M-60-3L-59-23M56-3L58-23','',edge,3);
  shape(c,'M-49 7Q-36 20-16 22L-29 22Q-44 17-49 7','#ffe899','');
  shape(c,'M-53-9L-75-1L-64 16L-47 8Z','#cf5a59',edge,2);
  shape(c,'M-70 0L-59 3L-58-4Z',ivory,'');
  shape(c,'M-82 10L-106 15M-82 2L-96 3M-40 26L-79 30','',ivory,2.4);
  spot(c,-60,4,4.5,edge);spot(c,-60,4,3,gold);
  spark(c,-19,-43,10);
}
export const lens={x:21,y:-169};
export function beam(c:Brush,t:number,lit:number){
  post(c,136,7,.75,lit);
  post(c,-104,9,.76,lit);
  porthole(c,21,-101,lit);
  porthole(c,19,-59,lit);
  at(c,-188+5*Math.cos(t*.7),-64+9*Math.sin(t),.82,.061*Math.sin(t*1.1),()=>ship(c,lit));
  for(let i=0;i<8;i++){
    const a=t*2+i*3.73;
    spot(c,-18+Math.cos(i*17)*54,26+Math.sin(i*2.4)*5,3+2.5*Math.cos(a),'#bbefff',.85);
    if(lit>.2)spark(c,-7+i*4,26+6*Math.sin(a),1.9+Math.cos(a));
  }
  const {x,y}=lens;
  glow(c,x,y,33,'#fff5ad7c');
  spot(c,x,y,8,lit?'#fff6d0':'#ffe092');
  if(!lit)return;
  c.save();c.globalAlpha*=lit;
  glow(c,x,y,119,'#ff974abe');
  glow(c,x,y,57,'#ffeb4ade');
  at(c,x,y,1,Math.sin(t*.94)*.28,()=>{
    for(const dir of [-1,1]){
      const g=c.createLinearGradient(0,0,245,0);
      g.addColorStop(0,'#fff8bdaf');g.addColorStop(.84,'#ffeaa809');g.addColorStop(1,'#fff9d800');
      c.save();c.scale(dir,1);
      shape(c,'M0-4L244-58V58L0 4Z',g,'');
      shape(c,'M0 0L224-21L224 18Z',g,'');
      c.restore();
    }
  });
  const rand=random(4133);
  for(let i=0;i<34;i++){
    const a=rand()*6.28+t*.6,r=rand()*61+32;
    spark(c,x+r*Math.cos(a),y+r*Math.sin(a)*.62,rand()*4);
  }
  spark(c,x,y,18+4*Math.cos(t*2),ivory);
  c.restore();
}
