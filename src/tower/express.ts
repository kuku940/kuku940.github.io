import {at,glow,shape,spot,spark,stroke,wash,type Brush} from '../voyage/art';
import {shadow,foil,lemon,ember,ring} from './enamel';
import {deck,viaduct,carriage,wheelRadius} from './rail.mjs';
import type {Light} from './sky';

function arch(c:Brush,p:Light){
  shape(c,'M-88 0H88V111H69C69 1-69 1-69 111H-88Z',p.fold,'');
  shape(c,'M-87 0H87V111H75C73-9-73-9-75 111H-87Z',p.pine,'');
  stroke(c,'M-79 86C-59-7 59-7 79 86',p.blue,5);
  shape(c,'M-100 82H-74L-61 400H-114Z',p.pine,'');
  stroke(c,'M-98 87H-76L-73 199',p.fold,6);
  stroke(c,'M-87 12V61',foil,3);
  spot(c,-87,55,7,foil);
  spot(c,-87,55,5,lemon);
  glow(c,-87,55,38,'#ffa64294');
}

export function bridge(c:Brush,w:number,p:Light){
  const {scale,span,arches}=viaduct(w);
  c.save();
  c.lineJoin='round';
  c.fillStyle=wash(c,deck,1000,[p.ridge,p.fold,p.pine]);c.fillRect(0,deck,w,170);
  for(let i=-arches;i<=arches;i++){
    at(c,w/2+i*span,deck,scale,0,()=>arch(c,p));
  }
  c.fillStyle=wash(c,deck,deck+22*scale,[p.ice,p.blue,p.pine,p.fold,p.pine]);c.fillRect(0,deck,w,22*scale);
  c.fillStyle=foil;c.fillRect(0,deck+16*scale,w,3*scale);
  c.fillStyle=lemon;
  for(let x=0;x<w;x+=11*scale)c.fillRect(x,deck+9*scale,2.6*scale,3*scale);
  c.restore();
}

function wheel(c:Brush,x:number,angle:number){
  at(c,x,-wheelRadius,1,angle,()=>{
    spot(c,0,0,13,shadow);ring(c,9,foil,2.5);
    stroke(c,'M0-9V9M-9 0H9',foil,2.2);
    spot(c,0,0,4,lemon);
  });
}

function coach(c:Brush,angle:number){
  shape(c,'M-50-67H50V-18H-50Z',wash(c,-63,-17,['#f9512f','#c72f35','#692436']),shadow,4);
  shape(c,'M-55-64Q-58-76-47-78H45Q58-77 55-64Z','#274261',shadow,4);
  stroke(c,'M-46-76H45',lemon,3);
  stroke(c,'M-48-34H48',foil,4);
  for(const x of [-33,-11,11,33])at(c,x,0,1,0,()=>{
    shape(c,'M-8-41V-51Q-7-63 5-58Q9-56 8-41Z',lemon,ember,2.5);
    glow(c,0,-50,21,'#ffb531b0');
  });
  wheel(c,-30,angle);wheel(c,30,angle);
}

function engine(c:Brush,angle:number){
  shape(c,'M-79-62H24V-28L45-10H-80Z','#ca2d37',shadow,4);
  shape(c,'M-84-23V-82H-33V-23Z','#f44c31',shadow,4);
  shape(c,'M-91-81V-88Q-88-96-32-92L-25-81Z','#253866',shadow,4);
  shape(c,'M-73-50V-64Q-61-81-46-65V-50Z',lemon,ember,4);
  glow(c,-58,-55,23,'#ffd664a8');
  shape(c,'M-32-60Q-28-78-17-59M-6-60L-9-87H17L12-60Z','#214567',shadow,4);
  stroke(c,'M-9-82H17M-80-32H30M13-52V-37M-24-53V-39',foil,5);
  spot(c,26,-46,11,shadow);spot(c,28,-46,8,lemon);
  glow(c,38,-46,56,'#ffea67db',29);
  spark(c,-4,-47,12,lemon);
  wheel(c,0,angle);wheel(c,-33,angle);wheel(c,-65,angle);
}

export function train(c:Brush,w:number,p:Light,t:number){
  const {x,scale,angle}=carriage(w,t);
  at(c,x,deck,scale,0,()=>{
    c.lineJoin=c.lineCap='round';
    stroke(c,'M-293-24H0',shadow,8);
    for(const d of [-262,-148])at(c,d,0,1,0,()=>coach(c,angle));
    engine(c,angle);
    for(let i=0;i<7;i++){
      const u=(i/7+t*.7)%1;
      c.globalAlpha=(1-u)*.82;
      spot(c,3-u*154,-95-u*63-6*Math.sin(14*u),7+u*16,p.ice);
    }
  });
}
