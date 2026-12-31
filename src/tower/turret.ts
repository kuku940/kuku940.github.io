import {at,glow,shape,spot,spark,stroke,wash,type Brush} from '../voyage/art';
import {jewel,shadow,ember,lemon,foil,sea,sweep} from './enamel';

const ice='#e3f6ff',ink='#162748',teal='#28657a';

function lantern(c:Brush){
  const light=wash(c,-50,54,['#fc7640','#ffe783','#ffef9c','#ff873b']);
  shape(c,'M-45 94V-62H45V94Z',sweep(c,44,[shadow,'#265486',teal,'#1e3862',shadow]),shadow,5);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,'M11 61V-9Q10-27 22-33Q34-27 33-9V61Z',light,shadow,5);
    stroke(c,'M11 11H33M11 40H33',ember,3);
    stroke(c,'M41-48V104M3-48V75',foil,3);
    glow(c,24,12,33,'#ffc94355',68);
    c.restore();
  }
  for(const y of [78,92]){
    at(c,0,y,1,0,()=>shape(c,'M-54-9H54L47 3H-47Z',sweep(c,52,[ember,foil,lemon,foil,'#bb6129']),shadow,3.5));
  }
  shape(c,'M-49 95H49L33 124Q15 148 0 210Q-13 152-33 124Z',
    sweep(c,45,['#1d315e','#2e8e9f','#133158',shadow]),shadow,4);
  stroke(c,'M0 98V205M-41 100Q0 154 41 100',foil,3.5);
  jewel(c,0,129,9,false);
  jewel(c,0,204,8,true);
}

function roof(c:Brush){
  const cone='M-69-61Q-23-88 0-212Q20-90 69-61L62-47H-62Z';
  shape(c,cone,sweep(c,58,['#183665','#265488','#31a2ac','#1e7189','#16386b','#172854'],.02),shadow,5);
  stroke(c,'M-40-89Q0-97 40-89M-29-112Q0-119 29-112M-18-137Q0-143 18-137',ink,3);
  stroke(c,'M-38-92Q0-99 38-92M-28-115Q0-121 28-115M-17-140Q0-145 17-140',sea,1.7);
  stroke(c,'M-27-60Q-9-93 0-183Q8-92 27-60',foil,3);
  shape(c,'M-69-60Q0-75 69-60L63-46Q0-55-63-46Z',sweep(c,60,[ember,foil,lemon,foil,ember],0),shadow,4);
  shape(c,'M-65-66Q-50-80-32-77Q-10-85 7-73Q38-80 56-69Q77-69 67-57Q39-53 34-59Q3-56-18-62Q-40-59-45-53Q-52-48-57-55Q-78-51-65-66Z',ice,ink,3);
  shape(c,'M-19-139Q-7-171 0-218Q9-171 20-139L10-144Q0-126-2-144Q-12-139-13-147Z',ice,ink,3);
  stroke(c,'M0-200V-239',shadow,8);
  stroke(c,'M0-200V-239',foil,3);
  shape(c,'M4-218C29-221 40-199 70-208L60-195L73-183C39-173 28-200 4-195Z',
    wash(c,-215,-184,['#ffa358','#f8523a','#9f203e']),shadow,3.6);
  stroke(c,'M7-212C27-214 39-191 60-200',lemon,2.6);
  jewel(c,0,-208,7,false);
  glow(c,0,-237,41,'#ffc837ab');
  spark(c,0,-237,18,foil);spark(c,0,-237,12,lemon);
}

// Paired copper turrets share the same lower gallery behind the dial.
export function turrets(c:Brush){
  c.save();c.lineCap=c.lineJoin='round';
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,'M148-148Q234-71 333-58L320 116Q294 190 172 314L115 275Z',wash(c,50,304,[teal,ink,shadow]),shadow,6);
    stroke(c,'M340 88Q298 216 156 298',shadow,26);
    stroke(c,'M340 88Q298 216 156 298',ember,17);
    stroke(c,'M340 88Q298 216 156 298',foil,9);
    stroke(c,'M333 92Q284 216 171 285',lemon,3);
    stroke(c,'M329 92Q270 212 163 266',teal,10);
    for(const [x,y] of [[296,183],[272,210],[247,238]])jewel(c,x,y,6,true);
    at(c,325,0,1,0,()=>{lantern(c);roof(c)});
    c.restore();
  }
  c.restore();
}
