import {type Brush,at,edge,glow,gold,ivory,random,shape,spark,spot,wash} from './art';
import {bush,garden,stone,tree} from './island';
import {fence,panes,post,walk} from './pier';

const brick='#a85549';
function cottage(c:Brush){
  spot(c,4,2,54,'#19315077',9);
  shape(c,'M-41-46H35V-2L25 2H-40Z',wash(c,-46,0,['#db7851','#fff3ba','#ffa357']),edge,3);
  shape(c,'M15-42H39V-2L15 1Z',brick);
  shape(c,'M22-43H32V-3H22Z','#86394e','');
  shape(c,'M-43-23H13V-19H-43ZM-39-12H13V-9H-39Z','#d768434d','');
  shape(c,'M-9-48V-76H1V-48Z','#bc5b4e',edge,3);
  shape(c,'M-12-73V-79H4V-73Z','#fff1a4',edge,2);
  shape(c,'M-51-31L-22-64L17-70L50-35L12-31L-19-57Z',wash(c,-67,-32,['#ffbf58','#ff6b30','#bd3342']),edge,3);
  shape(c,'M-49-30L-20-62L11-31Z','#ffe6a7',edge,2.5);
  shape(c,'M-50-30L-20-65L13-30','',edge,7.6);
  shape(c,'M-50-31L-20-66L13-31','',gold,4);
  shape(c,'M-12-62L13-65L40-37M2-43L31-47M-6-54L24-57','',brick,2.5);
  shape(c,'M-14-63L10-66M17-67L46-36','',ivory,2.9);
  shape(c,'M-42-32V0M12-30V0M39-32V-2M-44-30H12M-20-56V-32','',edge,3);
  shape(c,'M-27-1V-15C-27-29-9-27-9-15V0Z','#bb5b43',edge,2.6);
  spot(c,-13,-10,2.1,gold);
  spot(c,-20,-42,5,edge);spot(c,-20,-42,2.6,gold);
  shape(c,'M-44 0H13L5 4H-40Z',brick);
}
function mill(c:Brush){
  spot(c,11,1,79,'#25375b74',14);
  shape(c,'M-29-135L-49-17L-48-5Q4 14 52-8L31-135Z',
    wash(c,-128,0,['#b98676','#ffe8ba','#fff1bb','#ebb687']),edge,3.3);
  shape(c,'M14-125Q51-111 47-7Q31 1 14 1Q23-31 14-125Z','#ad52716e','');
  shape(c,'M-42-60Q-24-47 42-58L46-46Q-9-33-42-52Z','#ca765d','');
  shape(c,'M-48-14Q-8 0 50-16L51-7Q7 11-48-5Z','#a95348',edge);
  shape(c,'M-44-15Q-1 0 47-16','',gold,3);
  shape(c,'M-45-64Q-12-54 46-66L44-58Q-4-44-46-56Z','#ce7551',edge,3);
  for(let i=-4;i<=4;i++){
    const x=i*10.2,y=-59-x*x*.003;
    shape(c,'M'+x+' '+y+'v-13','',edge,2.6);
  }
  shape(c,'M-43-77Q0-65 43-79','',edge,3.5);
  shape(c,'M-43-78Q0-66 43-80','',gold,1.6);
  shape(c,'M-29-123Q-28-170 0-176Q32-164 32-127Z','#bc3945',edge,3);
  shape(c,'M-42-127Q-21-153 0-184Q11-155 43-127Q25-114-42-127Z',wash(c,-179,-122,['#ffde6e','#f97633','#cb3547']),edge,3);
  shape(c,'M-26-133Q-3-156-2-174Q-10-143-9-129ZM-4-143L-1-161L4-147Z','#ffe87d','');
  shape(c,'M-37-128Q1-120 38-129','',gold,2.8);
  shape(c,'M-22-1V-24C-22-47 9-44 9-23V4Z','#82424a',edge,2.9);
  shape(c,'M-16-2V-29M-7-2V-33M2-2V-28','',brick,3);
  spot(c,2,-13,2.9,gold);
  shape(c,'M-28 1L16 3L19 8L-31 6Z','#d87b51');
  shape(c,'M-32 6H18L24 13L-38 12Z','#ffeaac');
  const rand=random(637);
  for(let i=0;i<24;i++){
    const x=rand()*62-31,y=-117+rand()*96;
    if(x>-25&&x<17&&y>-39||y>-70&&y<-52)continue;
    spot(c,x,y,rand()*4.2+1,brick+'59',1.7);
  }
}
function wheel(c:Brush,t:number,lit:number){
  c.rotate(t*.28+.16);
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2);
    shape(c,'M-3 2V-101L3-107L5 3Z','#d77230',edge,3);
    shape(c,'M2-37L4-103L31-99L23-34Z',wash(c,-102,-34,['#ffcc61','#fff8dd','#ffe2a5']),edge,3);
    shape(c,'M4-102L31-99L29-88L4-91ZM3-50L25-46L23-36L3-40Z','#eb6939',edge,1.8);
    shape(c,'M2-90L29-87M1-63L26-59M14-101L9-40M21-98L16-39','',brick,1.5);
    shape(c,'M1-106L-1-10','',gold,1.8);
    if(lit>0){
      c.save();c.globalAlpha*=lit;
      shape(c,'M2-105L31-100L24-34','',ivory,3.5);
      glow(c,30,-100,27,'#ffcf3099');
      spark(c,30,-100,6,'#fffddd');
      c.restore();
    }
  }
  spot(c,0,0,17,edge);spot(c,0,0,14,gold);spot(c,0,0,10,brick);
  spark(c,0,0,8,ivory);
}
function smoke(c:Brush,t:number){
  c.save();
  for(let i=0;i<5;i++){
    const age=(i/5+t*.31)%1;
    const x=-92-age*32+Math.sin(age*9)*6,y=-65-age*78;
    c.globalAlpha=(1-age)*.77;
    glow(c,x,y,7+age*31,'#fff2d7');
    spot(c,x-3,y,3+age*11,'#fffbe080');
  }
  c.restore();
}
export function harbor(c:Brush){
  garden(c,0);
  at(c,127,3,.95,.025,()=>tree(c,0));
  at(c,95,-11,.71,-.1,()=>tree(c,0));
  at(c,-141,-6,.79,-.12,()=>tree(c,0));
  at(c,-225,44,.88,0,()=>stone(c,0));
  at(c,217,74,.69,0,()=>stone(c,0));
  at(c,212,66,.42,-.08,()=>tree(c,0));
  at(c,82,5,.57,-.022,()=>fence(c));
  walk(c);
  shape(c,'M142-31Q176 64 211 52','',edge,1.8);
  for(const [x,y,r] of [[-96,16,9],[-74,21,12],[-49,24,10],[-28,29,13],[0,26,14],[24,20,11]]){
    spot(c,x,y,r,'#905446',r*.48);spot(c,x,y-1,r,'#fff2b0',r*.36);
  }
  at(c,33,0,1,0,()=>mill(c));
  at(c,-85,10,.96,0,()=>cottage(c));
  for(const [x,y,s] of [[-133,7,.72],[-45,11,.67],[-29,17,.55],[88,10,1],[108,10,.73],[153,-4,.84]]){
    bush(c,x,y,s,0);
  }
}
export const axle={x:33,y:-111};
export function sails(c:Brush,t:number,lit:number){
  smoke(c,t);
  post(c,-226,38,.98,lit);
  post(c,-148,7,.67,lit);
  post(c,142,2,.82,lit);
  for(let j=1;j<7;j++){
    const u=j/7;
    const x=142+68*u+u*u,y=-31+190*u-107*u*u;
    const r=lit*(.85+.15*Math.sin(2.8*t-j));
    if(r>0){
      c.save();c.globalAlpha*=r;
      glow(c,x,y,17,'#ffac1fed');c.restore();
    }
    spot(c,x,y+1,3.5,edge);spot(c,x,y+1,2.6,r>.5?ivory:gold);
  }
  panes(c,-58,-7,12,16,lit);
  panes(c,62,-30,14,21,lit);
  panes(c,31,-90,15,23,lit);
  at(c,axle.x,axle.y,1,0,()=>wheel(c,t,lit));
  if(lit){
    c.save();c.globalAlpha*=lit;
    glow(c,33,-111,62,'#ffb615b0');
    spark(c,33,-111,12+2*Math.sin(2*t));
    c.restore();
  }
}
