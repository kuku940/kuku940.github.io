import {type Brush,at,edge,gold,glow,ivory,random,shape,spark,spot,wash} from '../voyage/art';

const ice='#4e71ae';
function fir(c:Brush,lit:boolean){
  spot(c,1,0,23,'#5a66af7f',5);
  shape(c,'M-5-23L-6 1L6 0L5-24Z','#864254',edge,2);
  for(let i=0;i<3;i++){
    at(c,0,-13-24*i,1-i*.16,0,()=>{
      shape(c,'M-33 1Q-7-26 0-68Q10-24 34 1Q7 16-33 1Z',
        wash(c,-46,5,['#34a39f','#246f85','#283766']),edge,1.9);
      shape(c,'M-30-5Q-13-27-3-66Q0-73 3-66Q11-29 31-5Q33 9 16-2Q6 13-5 1Q-15 9-21 0Q-37 3-30-5Z',
        wash(c,-57,3,['#eafcff','#aee6ff','#859ddd']),ice,1.8);
      shape(c,'M-30-5Q-13-27-3-66Q0-73 3-66Q3-42 12-19L3-23Q0-9-10-14L-20-7Z','#f5ffff','');
      if(lit){
        shape(c,'M-25 6Q-5 26 25 5','',edge,1);
        for(let j=-2;j<=2;j++){
          const x=j*11,y=15-x*x*.016;
          glow(c,x,y,12,'#ffb821bd');
          spot(c,x,y,2.4,j%2?'#ff997d':'#fff7a4');
        }
      }
    });
  }
  if(lit){glow(c,0,-110,27,'#ffcc3ec3');spark(c,0,-110,10,ivory)}
}
function snowcat(c:Brush){
  spot(c,0,0,34,'#5c5aa589',5);
  const cream=wash(c,-56,1,['#fff7d6','#f8ffff','#aec8ff']);
  shape(c,'M-19-3C-29-33 12-45 20-11Q23-2 14 0Q-4 4-19-3Z',cream,edge,2);
  shape(c,'M-18-24L-29-12H-21L-18-4L-6-20Z','#df4641',edge,2);
  shape(c,'M-16-29Q0-24 14-30L17-20Q5-15-18-20Z','#ff693e',edge,2);
  shape(c,'M-17-24Q1-19 15-24','',gold,2);
  shape(c,'M-17-34L-17-52Q-16-57-11-53L-5-48H7L14-54Q17-56 17-52L18-35C18-21-17-20-17-34Z',cream,edge,2);
  spot(c,-4,-36,1.9,edge,2.3);spot(c,9,-37,1.9,edge,2.3);
  spot(c,3,-33,1.8,'#f78e45');spot(c,-11,-33,3.6,'#ffac93',2.2);
  for(const y of [-6,-13])spot(c,3,y,2,edge);
  shape(c,'M-20-43L-21-56L-6-60L-1-47Z','#e9943a',edge,2);
  shape(c,'M-22-42L1-48','',edge,2.4);
  shape(c,'M-18-56L-16-48M-12-52L-10-50','',ivory,2.2);
}
export function drifts(c:Brush){
  const seed=random(725);
  for(const [x,y,s] of [[-254,162,1.22],[-206,167,.91],[-186,182,.76],[198,178,.82],[251,151,1.08]]){
    at(c,x,y,s,.0004*x,()=>fir(c,false));
  }
  shape(c,'M-331 117Q-248 145-203 150Q-125 157-97 185Q-64 184-19 211Q72 190 106 192Q184 149 238 155Q269 128 324 132V320H-331Z',
    wash(c,159,246,['#fffcdd','#bfdbfc','#8094e5']),ice,2.2);
  shape(c,'M-289 133Q-178 183-108 181Q-127 186-196 173Q-248 157-289 133ZM96 197Q173 148 232 157Q193 160 170 176Q145 189 96 197Z','#fffdf2','');
  at(c,-186,189,1.01,-.07,()=>fir(c,true));
  at(c,195,192,1.2,.065,()=>fir(c,true));
  at(c,149,194,.67,.07,()=>fir(c,false));
  shape(c,'M-280 204Q-245 159-175 184Q-65 236 30 198Q84 175 149 195Q182 168 250 189L256 290H-277Z',
    wash(c,193,260,['#ecfaff','#a7d5ff','#786cc9']),ice,2);
  shape(c,'M-226 218Q-191 175-134 190Q-80 193-36 223Q31 210 55 223Q102 212 123 219Q180 180 248 213V280H-242Z',
    wash(c,211,260,['#fffbe7','#c5d9fc','#91a8f4']),ice,2);
  at(c,-105,205,.92,-.045,()=>snowcat(c));
  for(let i=0;i<12;i++){
    const x=-66+9*i,y=209+i*1.9+Math.sin(i*.58)*4+(i%2?0:4);
    spot(c,x,y,3.1,'#818fd591',1.45);
  }
  for(let i=0;i<127;i++){
    const x=(seed()-.5)*410,y=209+seed()*49,r=seed()**3;
    spot(c,x,y,.8+r,'#ffffffac');
    if(r>.87)spark(c,x,y,5*r);
  }
}
