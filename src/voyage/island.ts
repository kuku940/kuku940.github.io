import {type Brush,at,edge,glow,gold,random,shape,spark,spot,tau,wash} from './art';
import {type Passage} from './sky';

const terrain=[
  ['#fff483','#bad54a','#5d9c56','#255d55','#91d8ff','#5e5d99','#282956'],
  ['#fffcb9','#56fbc8','#16aa9f','#095567','#9bffff','#446199','#172750'],
  ['#fff0aa','#ffad7c','#de697c','#814d7b','#ffcbfc','#705289','#31244e']
];
export function crystal(c:Brush){
  glow(c,0,-15,28,'#74fdff8e');
  shape(c,'M-9-22L1-39L10-22L6-2H-5Z',wash(c,-38,1,['#fff8cd','#75f7fa','#397ab5']),edge,1.8);
  shape(c,'M-8-22L0-36L-3-20L0-5Z','#efffff','');
  shape(c,'M1-35L9-21L4-6L6-21L-2-20Z','#7894ef','');
  shape(c,'M-7-21L-2-19L6-21M-2-19L1-6','','#b2ffff',1.7);
  spark(c,-6,-26,4);
}
function vine(c:Brush,route:Passage,seed:number){
  const [,bud,leaf,deep]=terrain[route];
  const rand=random(seed);
  const trail='M0-4C5 12-4 20 0 29S6 41 0 54L-2 68';
  shape(c,trail,'',edge,4);shape(c,trail,'',leaf,1.9);
  for(let i=0;i<10;i++){
    const side=i%2?1:-1;
    const x=i<2?1:i<5?-1:i<8?2:0;
    const y=i*6;
    at(c,x,y,1-i*.043,side*.75,()=>{
      shape(c,'M0 0Q10 8 0 15Q-7 9 0 0Z',rand()<.42?leaf:deep,edge,1.4);
      shape(c,'M0 2Q5 7 0 13Q1 9 0 2',bud,'');
    });
  }
  spot(c,-2,68,3.5,bud);
}
export function stone(c:Brush,route:Passage){
  const [,bud,leaf,deep,rim,shade,base]=terrain[route];
  shape(c,'M-41-1L-21-13L18-11L36 0L28 23L9 32L2 47L-11 41L-31 26Z',base);
  shape(c,'M-38 2L-18 10L-10 38L-31 24Z',shade,'');
  shape(c,'M27 10L12 12L8 29L29 22Z','#9787bd77','');
  shape(c,'M-36 1L-27 21L-17 30L-28 6Z',rim,'');
  shape(c,'M-40-6Q-28-18-19-14Q-5-22 25-14Q41-12 38 1Q34 16 9 9Q-6 21-22 9Q-47 10-40-6Z',deep);
  shape(c,'M-40-5Q-25-21 12-15Q34-13 38-2Q25 8-1 6Q-31 9-40-5',leaf,'');
  shape(c,'M-36-6Q-24-17 17-13Q-19-13-10-3Q-27 2-36-6',bud,'');
}
function cliffs(c:Brush,route:Passage){
  const [,,,deep,rim,shade,base]=terrain[route];
  shape(c,'M-173 6Q-141-12-60-6L165 2L157 46L135 50L110 77L96 77L72 108L44 111L23 132L15 164L-11 155L-29 126L-72 115L-96 82L-120 77L-132 56L-153 49Z',
    wash(c,3,151,[shade,base,'#191d42',shade]),edge,3);
  // Angled facets catch the last light just below the moss.
  shape(c,'M-169 11L-105 26L-120 53L-112 76L-131 55L-152 47Z',shade,'');
  shape(c,'M-170 10L-145 27L-132 53L-151 45ZM-117 47L-94 58L-83 91L-101 74Z',rim,'');
  shape(c,'M-100 26L-51 30L-52 60L-37 92L-71 113L-93 81L-86 56Z',shade,'');
  shape(c,'M-91 40L-70 54L-79 75L-64 107L-84 87L-89 62ZM-31 94L-13 112L-2 151L-23 123Z','#e197b89d','');
  shape(c,'M-55 72L-32 93L-65 104ZM-34 36L5 31L-2 69L-21 91L-16 57ZM82 41L130 29L105 67L80 85Z','#151938bc','');
  shape(c,'M18 42L33 70L19 106L22 133L45 108L63 50Z',shade,'');
  shape(c,'M15 46L9 71L20 99L25 74ZM138 47L113 70L119 52L154 30Z','#9f8bce75','');
  shape(c,'M-9 121L3 132L14 160L-10 149L-19 127ZM50 100L80 67L68 99Z',base,'');
  shape(c,'M-159 18L-138 42L-116 55M-98 73L-85 91M-47 84L-32 91M120 55L112 65M-14 120L1 149','',rim,1.9);
  shape(c,'M-119 27L-124 42M-89 69L-76 100L-42 91L-20 105M-2 52L-9 69M48 84L43 103M111 66L115 51','',base,3.4);
  shape(c,'M-152 22Q-149 43-118 36Q-103 57-83 49Q-56 64-48 55C-30 62-26 75-12 68Q11 55 21 66Q34 51 70 47Q90 57 111 35Q135 50 146 24Z',deep,'');
  for(const [x,y,s,tilt] of [[-125,25,.69,.25],[-57,43,.97,.36],[-28,41,.74,-.1],[76,35,1.04,-.24],[105,28,.65,.2]]){
    at(c,x,y,s,tilt,()=>vine(c,route,45+x));
  }
  for(const [x,y,s,tilt] of [[-79,65,.42,2.9],[59,88,.64,3.35],[2,101,.71,3.23],[15,107,.43,2.79]]){
    at(c,x,y,s,tilt,()=>crystal(c));
  }
}
export function bush(c:Brush,x:number,y:number,s:number,route:Passage){
  const [lemon,bud,leaf,deep]=terrain[route];
  at(c,x,y,s,0,()=>{
    shape(c,'M-20 4Q-23-8-14-9Q-13-18-1-16Q9-22 12-9Q22-7 19 3Q7 8-20 4Z',deep,edge,2.2);
    shape(c,'M-19-2Q-20-9-12-8Q-11-17-1-15Q8-19 11-9Q6-10 2-4Q-7-9-8-3Z',leaf,'');
    shape(c,'M-18-4Q-16-9-11-7Q-10-16-1-14Q-8-12-8-7Q-13-8-18-4Z',bud,'');
    spot(c,2,-12,2,lemon);spot(c,8,-11,1.4,bud);
  });
}
export function garden(c:Brush,route:Passage){
  const [lemon,bud,leaf,deep]=terrain[route];
  const rand=random(8291+route);
  cliffs(c,route);
  shape(c,'M-181 0Q-171-29-11-33Q149-35 176-2Q182 31 86 36Q48 52 11 44Q-53 56-92 38Q-183 34-181 0Z',
    wash(c,-12,49,[leaf,deep,'#0c3344']),edge,3.2);
  // Grass runs down the nearer side in uneven, rounded clumps.
  for(let i=0;i<25;i++){
    const x=-165+i*13.7;
    const y=28+16*Math.sqrt(1-(x/175)**2)-.0008*x*x;
    const r=8+rand()*10;
    spot(c,x,y,r,deep,r*.69);
    spot(c,x-3,y-6,r*.82,leaf,r*.65);
    spot(c,x-4,y-9,r*.75,bud,r*.51);
    if(rand()>.5)spot(c,x-5,y-10,3,lemon,1.6);
  }
  spot(c,-3,-2,176,wash(c,-20,36,[bud,lemon,bud,leaf]),40);
  spot(c,0,-3,164,wash(c,-33,36,[leaf,bud,leaf]),35);
  for(let i=0;i<142;i++){
    const a=rand()*tau,d=Math.sqrt(rand());
    const x=161*Math.cos(a)*d,y=33*Math.sin(a)*d;
    spot(c,x,y,rand()*6+1,rand()<.5?lemon+'86':deep+'4d',rand()*1.7+.35);
  }
  for(const x of [-154,-126,-101,81,107,136,158]){
    const y=-26*Math.sqrt(1-(x/174)**2);
    spot(c,x+3,y+3,18,deep+'69',5);
    bush(c,x,y,rand()*.54+.73,route);
  }
  for(const x of [-147,-111,-73,-55,65,71,116,143]){
    const y=33*Math.sqrt(1-(x/170)**2);
    at(c,x,y,.6+rand()*.42,0,()=>{
      shape(c,'M-5 0L-14-8L-4-4L-7-16L1-5L9-13L5-4L14-7L7 1Z',deep,'');
      shape(c,'M-4-1L-5-10L1-1L7-8L4 1Z',bud,'');
      if(rand()<.58){
        spot(c,-4,-8,3.4,'#fff3c0');
        spot(c,4,-6,2.7,route===0?'#ff8167':gold);
        spot(c,-4,-8,1.3,'#ff805f');
      }
    });
  }
}
export function tree(c:Brush,route:Passage){
  const [lemon,bud,leaf,deep]=terrain[route];
  spot(c,5,0,25,'#211d4866',5);
  shape(c,'M-7 0Q-1-17-9-43L-2-49L4-27L15-46L18-38Q5-22 6 1Z','#954c54',edge,2.5);
  shape(c,'M-4-3L-4-28Q2-16-4-3','#ffd37c','');
  shape(c,'M-13-34C-43-35-33-73-18-74Q-13-98 6-91Q24-96 28-69Q45-48 20-36Z',deep,edge,2.6);
  spot(c,-11,-65,20,leaf,23);spot(c,8,-69,19,leaf,22);spot(c,7,-55,24,leaf,14);
  spot(c,-9,-70,19,bud,17);spot(c,5,-78,14,bud,12);
  shape(c,'M-24-72Q-24-82-17-80Q-12-94 5-88Q-7-90-8-79Q-21-79-24-72',lemon,'');
  for(const [x,y,r] of [[-14,-63,3],[-20,-68,2],[10,-71,2.4],[14,-56,1.5],[-6,-80,3]])spot(c,x,y,r,gold);
}
