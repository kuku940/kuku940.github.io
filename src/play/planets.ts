import {type Ink,arc,circle,glow,stamp,random,planet,sparkle,turn} from './paint';
import {type Orb} from './orbits';

function ocean(c:Ink){
  // Continents and feathered cloud bands on a lit hemisphere.
  const roll=random(2953);
  for(let i=0;i<400;i++){
    const x=roll()*2-1,y=roll()*2-1;
    const n=Math.cos(7*x+.6)*Math.sin(8*y+1.1)+Math.sin(5*x+7*y);
    if(n<.5)continue;
    circle(c,x*58,y*58,roll()*5+(n-.5)*4,i%3?'#59c6a7':'#d1e69a');
  }
  for(let i=0;i<130;i++){
    const y=roll()*118-59,x=roll()*110-55;
    c.strokeStyle='#eefbffa0';c.lineWidth=.38+roll()*2.1;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+16,y+5,x+roll()*44,y-2);c.stroke();
  }
}
function gas(c:Ink){
  const roll=random(230);
  for(let i=0;i<145;i++){
    const y=roll()*124-68;
    c.beginPath();c.moveTo(-65,y);c.bezierCurveTo(-20,y+13,27,y+10+roll()*3,65,y);
    c.lineWidth=.25+roll()**4*4;
    c.strokeStyle=['#ffd9926e','#713b6159','#fffbdf96','#e5846e73'][i%4];
    c.stroke();
  }
  c.fillStyle='#e3684a8c';c.beginPath();c.ellipse(9,17,12,5,0,0,turn);c.fill();
}
function ring(c:Ink,front:boolean){
  c.save();c.scale(1,.253);
  for(let i=0;i<34;i++){
    if(i===21||i===22)continue;
    arc(c,65+i,front?0:Math.PI,front?Math.PI:turn,i%4?'#ffbb72bc':'#fffbc1',.9);
  }
  arc(c,78,front?0:Math.PI,front?Math.PI:turn,'#fff4b9',2.7);
  c.restore();
}
export function celestial(c:Ink,b:Orb,x:number,y:number,r:number,time:number){
  const a=Math.atan2(y,x);
  c.save();c.translate(x,y);
  if(b.kind==='comet'){
    c.rotate(a);
    const g=c.createLinearGradient(0,0,137,0);
    g.addColorStop(0,'#eeffff');g.addColorStop(.16,'#58ffeab8');g.addColorStop(1,'#6690ff00');
    c.fillStyle=g;
    for(let k=0;k<4;k++){
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(57,-12,141,-30+k*16);
      c.quadraticCurveTo(44,7,0,5);c.fill();
    }
    glow(c,0,0,27,'#44fcff');circle(c,0,0,5,'#ffffff');
    sparkle(c,0,0,16,'#fcffff');c.restore();return;
  }
  const hasRing=b.kind==='rings';
  c.rotate(hasRing?-.34:.27);
  if(hasRing){c.save();c.scale(r/54,r/54);ring(c,false);c.restore()}
  glow(c,0,0,r*2.3,b.color+'88');
  c.save();c.scale(r/54,r/54);
  circle(c,0,0,54,b.color);c.clip();
  stamp(c,hasRing?'strata':'earth',300,100,hasRing?gas:ocean);
  c.rotate(a+(hasRing ? .34 : -.27));
  const shade=c.createRadialGradient(-52,1,8,-52,1,107);
  shade.addColorStop(0,'#fffed899');shade.addColorStop(.32,'#ffe8b42b');
  shade.addColorStop(.55,'#120f4226');shade.addColorStop(.75,'#0b0e3ccc');shade.addColorStop(1,'#030621f5');
  circle(c,0,0,55,shade);
  arc(c,54,0,turn,'#a5eaff80',4);arc(c,53,2,4.22,'#fffdd2',3);
  c.restore();
  if(hasRing){c.save();c.scale(r/54,r/54);ring(c,true);c.restore()}
  c.restore();
  if(b.r>=16){
    const theta=b.r+time*1.35;
    planet(c,x+r*2.13*Math.cos(theta),y+r*1.14*Math.sin(theta),r*.19,'#e5e5ff');
  }
}
