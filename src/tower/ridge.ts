import {at,ink,random,stroke,wash,type Brush} from '../voyage/art';
import type {Light} from './sky';

function skyline(c:Brush,w:number,p:Light){
  const rng=random(313);
  const path=new Path2D();
  path.moveTo(-10,1020);
  for(let x=-10;x<=w+80;x+=13+rng()*57){
    path.lineTo(x,600+47*Math.sin(x/132)+61*(rng()-.5));
  }
  path.lineTo(w+100,1020);path.closePath();
  ink(c,path,wash(c,520,728,[p.ridge,p.horizon]));
}

function summit(c:Brush,p:Light){
  // Each massif has a snow line and a folded, cooler eastern slope.
  const face='M-880 900L-327 248L-285 206L-259 192L-207 136L-180 126L-148 84L-128 68L-95 92L-71 78L-40 32L-28 28L0 0L16 11L57 67L73 74L102 116L133 98L164 144L189 152L219 194L247 211L288 259L900 910V1350H-880Z';
  ink(c,face,wash(c,40,322,[p.ridge,p.fold,p.pine]));
  ink(c,'M0 0L16 11L57 67L73 74L102 116L124 134L131 153L200 234L125 184L107 184L30 110L19 96L19 127L13 143L-1 209L-14 102L4 63Z',p.fold);
  ink(c,'M-128 68L-95 92L-54 143L-36 205L-64 175L-70 191L-165 265L-138 166L-154 123L-127 100Z',p.fold);
  ink(c,'M-260 203L-148 84L-128 68L-95 92L-87 111L-106 100L-114 115L-123 89L-145 121L-151 109L-180 153L-185 141L-206 164L-201 148Z',p.blue);
  ink(c,'M-95 92L-71 78L-40 32L-28 28L0 0L16 11L57 67L73 74L102 116L133 98L161 142L158 150L132 131L126 140L117 125L115 146L82 108L77 114L52 92L55 109L35 77L19 81L2 59L-24 108L-20 85L-68 137L-53 91L-98 123L-85 107Z',p.blue);
  ink(c,'M-95 92L-71 78L-40 32L-28 28L0 0L8 14L3 45L-6 34L-29 80L-30 66L-56 99L-43 65L-74 94L-70 86L-107 105Z',p.snow);
  ink(c,'M-195 148L-148 84L-128 68L-138 98L-145 95L-179 133L-178 123Z',p.snow);
  ink(c,'M-28 96L-52 146L-63 146L-75 158L-54 122ZM-6 70L-20 147L-26 135ZM-111 127L-138 170L-137 155ZM19 23L43 69L27 54ZM101 116L133 98L122 116L119 109Z',p.snow+'a9');
  stroke(c,'M-70 78L-40 32L-28 28L0 0L16 11L31 32M-163 107L-148 84L-128 68L-110 81',p.ice,2);
}

export function mountains(c:Brush,w:number,p:Light){
  c.save();c.lineJoin=c.lineCap='round';
  skyline(c,w,p);
  const size=Math.min(1.21,Math.max(.51,w/1500));
  const line=[[.04,552,.84],[.28,539,.96],[.62,570,.9],[.97,574,.84],
    [.135,462,1.08],[.817,491,1.2],[.386,569,.9]];
  for(const [x,y,s] of line){
    at(c,x*w,y,s*size,0,()=>{
      if(x>.5)c.scale(-1,1);
      summit(c,p);
    });
  }
  c.fillStyle=wash(c,525,740,[p.horizon+'00',p.horizon+'3d',p.low+'9b']);c.fillRect(0,525,w,475);
  const rng=random(731);
  for(let j=0;j<3;j++){
    const ground=new Path2D();
    ground.moveTo(-10,1010);
    for(let x=-10;x<=w+25;x+=9){
      const wave=x/(w*.49)+j*1.2;
      const y=616+j*69+74*Math.sin(wave)+31*Math.cos(wave*7)+14*rng();
      ground.lineTo(x,y);
    }
    ground.lineTo(w+26,1010);ground.closePath();
    const tone=[p.ridge,p.fold,p.pine][j];
    ink(c,ground,wash(c,546+j*69,820+j*62,[tone+'eb',p.blue+'ed',p.pine]));
  }
  c.restore();
}
