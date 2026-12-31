import {at,glow,shape,spot,spark,stroke,wash,type Brush} from '../voyage/art';
import {jewel,shadow,ember,lemon,foil,sea,spun,ring,sweep} from './enamel';
import {bob} from './ringer.mjs';

const column='#294477';
const wall='M-205 171H205V1420H-205Z';

function pillar(c:Brush){
  shape(c,'M132 244H218V1420H132Z',
    sweep(c,205,[shadow,column,shadow,'#1f396a',shadow,'#305e89',shadow],0),shadow,6);
  at(c,174,0,1,0,()=>{
    shape(c,'M-31 309H31V1420H-31Z',sweep(c,31,[shadow,'#2d5680','#336b94',column,shadow],0),shadow,3);
    stroke(c,'M-34 309V1419M34 309V1419',foil,3.5);
    for(const y of [0,286,572,858]){
      at(c,0,y,1,0,()=>{
        shape(c,'M-48 281H49L26 321H-26Z',wash(c,281,322,[ember,foil,shadow,column]),shadow,5);
        shape(c,'M-56 271H56L48 291H-48Z',sweep(c,53,[ember,foil,lemon,foil,ember]),shadow,4.5);
        shape(c,'M-47 316H47L39 332H-39Z',sweep(c,44,[ember,foil,lemon,foil,ember]),shadow,4);
        jewel(c,0,295,16,false);
        shape(c,'M-19 520V395Q-19 366 0 359Q19 366 19 395V520Z',
          wash(c,359,520,['#ed6935','#ffe27c','#fff9b7','#ffa333','#e15a33']),shadow,6);
        stroke(c,'M0 366V520M-18 403H18M-18 446H18M-18 489H18',ember,4);
        glow(c,0,452,47,'#ffd86750',105);
        spark(c,0,542,10,lemon);
      });
    }
  });
}

export function base(c:Brush){
  c.save();c.lineJoin=c.lineCap='round';
  shape(c,wall,'#121534',shadow,8);
  shape(c,'M-146 530V378C-146 209 146 209 146 378V530Z',
    wash(c,280,540,['#060e23','#2e3973','#16396b','#091633']),foil,6);
  const arch='M-131 549V391C-131 226 131 226 131 391V549Z';
  stroke(c,arch,ember,12);stroke(c,arch,foil,6);
  for(const y of [620,906,1192]){
    at(c,0,y,1,0,()=>{
      shape(c,'M-103 183V86Q-100 29 0 5Q100 29 103 86V183Z',
        wash(c,5,183,['#ee793e','#ffde78','#fff2af','#ec8941']),column,13);
      stroke(c,'M0 7V184M-53 34V184M53 34V184M-103 88H103M-103 138H103',shadow,12);
      stroke(c,'M-118 204H118M-118 222H118',column,7);
      spot(c,0,88,35,shadow);spark(c,0,88,24,foil);spark(c,0,88,18,lemon);
      glow(c,0,118,151,'#ffcd622c');
    });
  }
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    for(let i=0;i<3;i++){
      at(c,38+i*36,356+(i-1)**2*7,.75+.15*i,0,()=>{
        spark(c,0,0,6,'#82aac6');spark(c,10,137,5,sea);
      });
    }
    pillar(c);c.restore();
  }
  shape(c,'M-245 524Q0 550 245 524L207 580Q0 618-207 580Z',
    wash(c,537,600,[shadow,column,'#102047']),shadow,6);
  stroke(c,'M-236 530Q0 559 236 530M-217 568Q0 607 217 568',foil,6);
  for(let i=-5;i<=5;i++)jewel(c,i*36,563-i*i*.58,7,true);
  c.restore();
}

export function pendulum(c:Brush,seconds:number){
  const {angle,x,y}=bob(seconds);
  at(c,0,150,1,angle,()=>{
    shape(c,'M-12 82H12L8 280H-8Z',sweep(c,12,[ember,foil,lemon,foil,ember],0),shadow,5);
  });
  at(c,x,y,1,0,()=>{
    glow(c,0,0,94,'#ffad3466');
    spot(c,0,3,46,shadow);spot(c,0,0,44,spun(c,angle));
    spot(c,0,0,36,ember);ring(c,34,lemon,3);
    spot(c,0,0,31,'#0d4d66');ring(c,28,sea,1.7);
    spark(c,0,0,21,foil);spark(c,0,0,17,lemon);
    spot(c,-18,0,3,lemon);spot(c,18,0,3,lemon);
  });
}
