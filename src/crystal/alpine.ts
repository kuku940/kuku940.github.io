import {type Brush,at,glow,ivory,random,shape,spark,spot,wash} from '../voyage/art';
import {type Passage} from '../voyage/sky';
import {planet} from '../voyage/planets';

const skies=[
  ['#111953','#2454a1','#6c97f2','#ffc9a8','#ffdf98'],
  ['#0c1245','#183079','#1a8fbd','#92f2ea','#ffdfac'],
  ['#211552','#453383','#ac66b7','#ffafa0','#ffdb95']
];
function peak(c:Brush,warm:boolean){
  shape(c,'M-155 125L-77 55L-52 48L-34 21L0-18L41 24L61 29L127 101L170 122V152H-155Z',
    wash(c,-6,128,[warm?'#804789':'#3261a6','#95acde']),'');
  shape(c,'M0-18L-11 23L-49 79L-59 67L-149 125L-77 55L-52 48L-34 21Z',
    wash(c,8,114,[warm?'#fab4bc':'#caeafe','#99b4f6']),'');
  shape(c,'M-74 54L0-18L41 24L61 29L91 63L48 36L34 44L14 17L26 47L-1 13L-38 56L-32 39L-53 58L-55 51Z',
    wash(c,-14,53,['#fffceb',warm?'#ffccaf':'#cddfff']),'');
  shape(c,'M-23 13L0-18L-9 6L-18 18L-13 6L-42 35ZM25 14L32 33L11 6Z',ivory,'');
}
function skyline(c:Brush,route:Passage){
  const seed=random(482+route);
  const color=['#474481','#1d5682','#573764'][route];
  for(let i=0;i<2;i++){
    c.save();
    if(i===0)c.globalAlpha=.55;
    for(let j=0;j<74;j++){
      const x=j*10-365;
      const y=118+i*23-25*Math.cos(.019*x+3+i)-.08*Math.abs(x);
      const h=6+seed()*22;
      c.fillStyle=color;c.fillRect(x-7,y+3,14,158);
      c.beginPath();
      c.moveTo(x,y-h);
      for(let n=1;n<=3;n++){
        const top=y-h+n*h*.36;
        c.lineTo(x+3*n,top);c.lineTo(x+1.5*n,top-.5);
      }
      c.lineTo(x+10,y+7);c.lineTo(x-10,y+7);
      for(let n=3;n>=1;n--){
        const top=y-h+n*h*.36;
        c.lineTo(x-1.5*n,top-.5);c.lineTo(x-3*n,top);
      }
      c.fill();
    }
    c.restore();
  }
  for(let i=0;i<68;i++){
    const x=(seed()-.5)*612,y=97+seed()*64;
    glow(c,x,y,6+seed()*11,'#ff9d499d');
    spot(c,x,y,.8+seed()*1.8,ivory,1.2);
  }
}
function aurora(c:Brush){
  const seed=random(562);
  for(let i=-320;i<320;i+=2){
    const y=-64+Math.sin(i*.017)*44+Math.cos(i*.034)*16;
    const g=wash(c,y-150-seed()*82,y,['#5ac2fb00','#6bfaf50d','#5bffec42','#54ffb49c','#65fff300']);
    c.save();c.translate(i,0);c.transform(1,0,-i*.001,1,0,0);c.fillStyle=g;
    c.fillRect(-1,y-243,2.5,245);c.restore();
  }
}
// Coordinates are globe-local. Draw a little past the edge for parallax.
export function alpine(c:Brush,route:Passage){
  const seed=random(674+route);
  c.fillStyle=wash(c,-288,130,skies[route]);
  c.fillRect(-360,-320,720,640);
  if(route===1)aurora(c);
  glow(c,-124,-169,170,'#113577a0');
  glow(c,172,-100,154,'#6e466372');
  for(let i=0;i<252;i++){
    const x=seed()*660-330,y=seed()*381-300,r=.52+seed()**4*1.8;
    if(r>1.4)glow(c,x,y,r*5,'#fff5cba2');
    if(i%19===0)spark(c,x,y,3+r);
    else spot(c,x,y,r,'#fffbe6ba');
  }
  for(const [x,y,s] of [[-131,44,.93],[121,41,.82],[268,-24,1.2],[-247,-24,1.15],[195,23,1]]){
    at(c,x,y,s,0,()=>peak(c,route===2));
  }
  glow(c,2,117,319,route===1?'#acfffdbd':'#ffd1c19f',102);
  skyline(c,route);
  c.fillStyle=wash(c,145,240,['#789fe5','#bde4ff','#655fa1']);c.fillRect(-350,145,700,175);
  for(let i=0;i<93;i++){
    const x=seed()*680-340,y=146+seed()*61;
    spot(c,x,y,1+seed()*24,seed()>.4?'#ffebc875':'#daffff6c',.4+seed());
  }
}

export function orbit(c:Brush,route:Passage,angle:number){
  const star=Math.sin(angle*Math.PI)**4;
  const r=[.65,.69,.54][route]*(1-star);
  const x=146-26*Math.sin(angle*Math.PI*2),y=-135-6*star;
  if(r>.002)at(c,x,y,r,-.08-angle,()=>planet(c,route));
  if(star>.01){
    glow(c,x,y,44*star,'#ffdfaca8');
    spark(c,x,y,23*star);
  }
}
