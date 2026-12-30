// One illustration for both the responsive front page and the printed postcard.
import {express} from './express';
import {hang,type starlight} from './starlight';
type Brush=CanvasRenderingContext2D;
export type Scene={art?:ReturnType<typeof starlight>,model?:HTMLImageElement,moonColor?:string,sky:number,dawn?:number,seed:number,day:number,age:number,seen:Set<string>,plants:string[],mail:boolean};
const ink='#182353',ivory='#fff5cf',gold='#ffcf55',orange='#ff7045',pink='#ff9ba1',mint='#75f0cf';
const colors=[
  ['#0d1745','#15668a','#61d7bc','#ffe4ad'],
  ['#21164c','#614490','#f98a86','#ffda84'],
  ['#061b47','#1972a1','#99e6d7','#ffe5af'],
  ['#281b5b','#805aaf','#ffafbf','#ffe9ce'],
  ['#121543','#363a96','#9688e8','#ffcaa6'],
  ['#090b32','#4a275d','#ea8365','#ffce84']
];
const shapes=new Map<string,Path2D>();
function shape(c:Brush,d:string,fill:string,edge=ink,size=1.6){
  let p=shapes.get(d);
  if(!p){p=new Path2D(d);shapes.set(d,p)}
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(edge){c.strokeStyle=edge;c.lineWidth=size;c.stroke(p)}
}
function dot(c:Brush,x:number,y:number,r:number,paint:string,ry=r,edge=''){
  c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.fillStyle=paint;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=1.55;c.stroke()}
}
function at(c:Brush,x:number,y:number,size:number,angle:number,fn:()=>void){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);fn();c.restore();
}
function star(c:Brush,x:number,y:number,r:number,color=ivory){
  at(c,x,y,r,0,()=>shape(c,'M0 -1.3 Q.08 -.1 1 0 Q.08 .08 0 1.3 Q-.08 .08 -1 0 Q-.08 -.1 0 -1.3',color,''));
}
function haze(c:Brush,x:number,y:number,r:number,color:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function random(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
export function sky(c:Brush,w:number,h:number,s:Scene,t:number,print:boolean){
  const k=s.sky,palette=colors[k],rand=random(s.day*711);
  const g=c.createLinearGradient(0,0,0,h);
  palette.forEach((color,i)=>g.addColorStop([0,.47,.83,1][i],color));
  c.fillStyle=g;c.fillRect(0,0,w,h);
  if(k===0){
    for(let j=0;j<2;j++){
      const band=c.createLinearGradient(0,0,0,h*.62);
      band.addColorStop(0,'#5bfecf00');band.addColorStop(.56,j?'#aef3ff66':'#58ffd976');band.addColorStop(1,'#d7ffc900');
      c.fillStyle=band;c.beginPath();c.moveTo(0,0);
      for(let i=0;i<=90;i++){
        const x=i/90;
        c.lineTo(x*w,h*(.34+.16*Math.sin(10*x+t*.21+j)+.046*Math.cos(x*18+t*.18)+j*.12));
      }
      c.lineTo(w,0);c.fill();
    }
  }
  for(let i=0;i<120;i++){
    const x=rand()*w,y=rand()*h*.86,size=rand();
    c.globalAlpha=.66+.3*Math.sin(t*1.3+i);
    if(i%14===0)star(c,x,y,size*4+2,i%2?gold:ivory);
    else dot(c,x,y,size*1.2+.35,ivory);
  }
  c.globalAlpha=1;
  const moonX=w*(w>h*2?.91:.87),moonY=h*.22;
  if(k===5){
    const r=Math.min(30,w*.08);
    haze(c,moonX,moonY,r*2.4,'#ff9b30dd');
    dot(c,moonX,moonY,r+2,'#ffe481');
    dot(c,moonX,moonY,r,'#171137');
    star(c,moonX+r*.72,moonY-r*.72,8+1.2*Math.sin(t*2));
  }else{
    haze(c,moonX,moonY,62,'#ffdc9077');
    at(c,moonX,moonY,k===3?1.55:1,-.36,()=>{
      dot(c,0,0,16,k===3?'#ffe7e4':gold);
      shape(c,'M-16 1Q0 6 16 -4Q16 14 3 16Q-13 18 -16 1',k===3?'#ffadab':'#ff9251','');
      if(k!==3)shape(c,'M-15 -3C-70 7 65 8 15 -3','',ivory,2.8);
    });
  }
  if(k===1||k===4){
    for(let i=0;i<(k===1?6:1);i++){
      const phase=(i*.337+t*(k===1?.17:.036))%1;
      // Keep the single comet away from the trim and the planet in print.
      const fixed=print&&k===4;
      const x=fixed?w*.18:w*((k===1?.2+i*.16:.54)-phase*.24);
      const y=fixed?h*.29:h*(.04+phase*.58);
      const len=k===1?44:92,glow=k===1?gold:'#b0eaff';
      at(c,x,y,1,-.56,()=>{
        const tail=c.createLinearGradient(0,0,len,0);
        tail.addColorStop(0,glow);tail.addColorStop(1,glow+'00');
        c.fillStyle=tail;c.beginPath();c.moveTo(0,0);c.lineTo(len,-len*.12);c.lineTo(len,1);c.fill();
        haze(c,0,0,18,glow+'88');star(c,0,0,k===1?4:8);
      });
    }
  }else if(k===2){
    at(c,w*.57,h*.45,1,-.32,()=>{
      for(let i=0;i<5;i++){
        c.beginPath();c.ellipse(0,0,w*.8,h*(.22+.032*i),0,0,Math.PI*2);
        c.strokeStyle=['#ceffff55','#96ffcd99','#c2f9ff33','#cffaff55','#fffacc55'][i];c.lineWidth=i===1?5:1.4;c.stroke();
      }
    });
  }else if(k===3){
    for(let i=0;i<63;i++)dot(c,rand()*w+8*Math.sin(t+i),(rand()*h+t*(i%7+5))%h,rand()*1.7+.8,'#fff7e7aa');
  }
  // Three scalloped cloud banks at different distances.
  for(let j=0;j<3;j++){
    const fill=[ivory+'86',k===3?'#ffd2cd':'#abe4e2','#6264a4'][j];
    for(let x=-36;x<w+52;x+=25){
      const edge=Math.abs(x/w-.6);
      dot(c,x,h*(1+.07*j-.25*edge)+rand()*22,rand()*32+33,fill);
    }
  }
}
function tree(c:Brush,shade:string){
  shape(c,'M0 3V-22','',ink,3);
  shape(c,'M-10 -8L-6 -18L-8 -17L0 -36L8 -17L6 -18L11 -8Z',shade);
  shape(c,'M-5 -17L0 -31L-1 -16Z','#e3ffc8','');
}
function cat(c:Brush,t:number){
  // A cat in a pressure helmet, with its scarf blowing away from the visor.
  shape(c,'M7 0Q28 1 20 -11Q16 -15 18 -17Q22 -20 25 -12Q31 5 7 4Z',gold);
  dot(c,0,-7,10,ivory,13,ink);
  at(c,5,-14,1,.15*Math.sin(t*2),()=>shape(c,'M-5 1Q9 -9 19 -5Q29 0 36 -8Q32 6 20 3Q7 1 0 6Z',orange));
  dot(c,0,-28,21,'#4293be',21,ink);dot(c,0,-28,18.8,'#213e77',18.8,ivory);
  shape(c,'M-16 -26L-13 -43L-4 -37Q0 -39 6 -37L13 -43L16 -24C18 -8 -20 -8 -16 -26',ivory);
  shape(c,'M-12 -35L-12 -40L-7 -36M8 -36L12 -40L13 -34',pink,'');
  for(const x of [-6,6]){
    dot(c,x,-27,1.85,ink,(t%5>4.8?.55:2.8));dot(c,x*1.65,-23,2.6,pink,1.35);
    dot(c,x,1,4.4,ivory,3,ink);
  }
  shape(c,'M-3 -23Q-2 -20 0 -23Q2 -20 3 -23','',ink,1.2);
  shape(c,'M-11 -25L-17 -26M-11 -23L-17 -22M11 -25L17 -26M11 -23L17 -22','',ink,.75);
  shape(c,'M-15 -38Q-12 -44 -4 -45','',ivory,2.6);
  shape(c,'M-12 -16Q0 -10 12 -16L10 -10Q1 -6 -10 -10Z',orange);
}
function home(c:Brush,post:boolean){
  shape(c,'M-16 1V-18L0 -32L16 -18V1Z',ivory);
  shape(c,'M-21 -16L-1 -36L21 -16L17 -12L0 -26L-17 -12Z',post?orange:'#607caa');
  shape(c,'M-11 0V-13H-3V0',ink);
  dot(c,7,-9,5,gold,5,ink);
  if(post){
    shape(c,'M-8 -18V-27H8V-18ZM-8 -27L0 -21L8 -27','white',ink,1.25);
    shape(c,'M15 -23V-37H19V-20',orange);
  }
}
function extra(c:Brush,id:string,t:number){
  switch(id){
    case 'radio':
      shape(c,'M-12 0L0 -51L12 0L-8 -15H8ZM-4 -31H4','',ink,3.6);
      shape(c,'M-12 0L0 -51L12 0L-8 -15H8ZM-4 -31H4','',ivory,1.5);
      haze(c,0,-51,19,'#ffb350ab');dot(c,0,-51,4,orange,4,ink);
      for(const side of [-1,1]){c.save();c.scale(side,1);shape(c,'M8 -57Q14 -51 8 -45M13 -62Q23 -51 13 -40','',ivory,2);c.restore()}
      break;
    case 'particles':
      for(let i=-1;i<=1;i++){
        const x=i*10,y=-23+Math.abs(i)*8;
        at(c,0,0,1,i*.62,()=>shape(c,'M0 1Q-2 -15 0 -21','',ink,2));
        at(c,x,y,.93+Math.sin(i+t)*.07,i*.4,()=>{
          for(let j=0;j<5;j++)dot(c,Math.cos(j*1.257)*5,Math.sin(j*1.257)*5,3.6,[pink,gold,ivory][i+1],3.6,ink);
          dot(c,0,0,3,orange);
        });
      }break;
    case 'binary':home(c,true);break;
    case 'whale':
      shape(c,'M-24 1L-12 -25L-6 -19L3 -38Q6 -43 9 -36L25 1Z','#67c5bf');
      shape(c,'M-4 -23L4 -39Q6 -43 9 -36L15 -21L8 -25L4 -20L1 -25Z',ivory,ink,1.1);
      shape(c,'M-9 1V-5A9 9 0 0 1 9 -5V1Z',ink,ivory,2);
      shape(c,'M-5 0L-3 -6M5 0L3 -6','',gold,1.4);
      dot(c,0,-10,1.8,gold);
      break;
    case 'race':
      shape(c,'M-17 -4L-16 -12L-10 -13L-6 -21H6L12 -13L18 -10V-4Z',orange);
      shape(c,'M-7 -14L-4 -19H4L9 -14Z',mint);
      for(const x of [-10,10])dot(c,x,-4,4,ink);
      dot(c,14,-9,2,gold);
      break;
    case 'cloud':
      shape(c,'M0 0V-28','',ink,3);
      shape(c,'M-12 -16C-24 -16 -21 -31 -13 -31C-14 -45 9 -45 10 -33C22 -35 24 -18 14 -16Z',ivory);
      break;
    case 'rain':
      for(const x of [-6,6])at(c,x,0,x<0?1:.7,x*.03,()=>{
        shape(c,'M-3 1L-2 -12H2L3 1Z',ivory);
        shape(c,'M-10 -10C-10 -26 10 -26 10 -10Z','#acafff');dot(c,0,-16,2,ivory);
      });break;
    case 'light':
      shape(c,'M0 1V-28Q2 -39 10 -30','',ink,3);haze(c,10,-25,23,'#ffeba2bc');dot(c,10,-25,6,gold,7,ink);break;
    case 'plane':
      shape(c,'M0 3V-35','',ink,3);shape(c,'M0 -36L24 -30L0 -21Z',orange);break;
  }
}
function surface(c:Brush,s:Scene,angle:number){
  const rand=random(s.seed),base=['#34b6ca','#46bec4','#669ae2','#5ecfbb'][s.seed%4];
  for(const a of [-2.51,-2.33,-1.12,-.87,-.31,.28,1.23,2.16,2.32,2.98]){
    at(c,Math.sin(a)*90,-Math.cos(a)*90,.34+rand()*.39,a,()=>tree(c,a<0?'#60d4ac':'#a5e578'));
  }
  for(const a of [-1.94,-1.87,-1.53,.76,1.08,1.94,2.44,2.51,3.1,3.22]){
    at(c,Math.sin(a)*91,-Math.cos(a)*91,1,a,()=>dot(c,0,0,7+rand()*4,'#87d69d',6+rand()*7,ink));
  }
  dot(c,0,0,95,base,95,ink);
  c.save();c.clip();
  for(let i=0;i<29;i++){
    const x=rand()*186-93,y=rand()*176-88;
    dot(c,x,y,rand()*14+2,'#c8fffd88',1.4);
  }
  for(let i=0;i<8;i++){
    const a=i*.7854,dist=51+rand()*41;
    at(c,Math.sin(a)*dist,-Math.cos(a)*dist,.48+rand()*.67,a,()=>{
      const land='M-42 -15Q-43 -37 -5 -37Q12 -43 29 -27C49 -25 50 0 35 5C23 21 6 7 -2 25Q-26 44 -33 17Q-59 18 -42 -15';
      shape(c,land,'#81d381',ivory,5.5);
      shape(c,'M-29 -11Q-25 -26 -5 -22Q16 -30 24 -12Q7 -16 -3 5Q-22 13 -29 -11','#c1e77c','');
    });
  }
  // Small islands and surf break up the open sea.
  for(let i=0;i<7;i++){
    const x=(rand()-.5)*58,y=(rand()-.5)*53;
    dot(c,x,y,rand()*5+3,ivory,3.2);dot(c,x+.5,y-1,3.8,'#bce78b',2.4);
  }
  shape(c,'M-87 -37Q-42 -29 -17 -49Q21 -64 32 -44T92 -35L118 -109H-101Z','#99dd7e',ivory,4);
  for(let i=0;i<28;i++){
    const x=rand()*160-80,y=-Math.sqrt(8400-x*x)+rand()*18;
    dot(c,x,y,1.6,i%2?gold:ivory);
  }
  c.restore();
  const shade=c.createRadialGradient(-33,-38,35,-14,-18,122);
  shade.addColorStop(0,'#fff6ad17');shade.addColorStop(.54,'#24308502');shade.addColorStop(.85,'#24258255');shade.addColorStop(1,'#16235e88');
  c.rotate(-angle);dot(c,0,0,94,'#ffffff00',94,ink);c.fillStyle=shade;c.fill();c.rotate(angle);
}
export const landmarks={
  radio:-.98,particles:.92,race:1.42,light:-.74,rain:-1.36,cloud:-1.74,plane:2.08,whale:2.98
};
const locations=Object.entries(landmarks);
export function globe(c:Brush,s:Scene,t:number,angle:number,print=false){
  // A portrait replaces the terrain only. Gifts rotate with it, satellites keep their own orbits.
  const model=s.model?.naturalWidth?s.model:undefined;
  const radius=model?98:92;
  const place=(a:number,scale:number,paint:()=>void)=>at(c,Math.sin(a)*radius,-Math.cos(a)*radius,scale,a,paint);
  haze(c,0,0,147,'#fff8c7aa');
  const train=s.seen.has('star-rail');
  // Put the locomotive in front for the photograph, even when the shutter
  // catches the train travelling behind the planet.
  const ride=print?0:t;
  if(train)express(c,ride,false);
  c.save();c.rotate(angle);
  if(model)c.drawImage(model,-137,-137,274,274);
  else{
    surface(c,s,angle);
    place(-.04,1.05,()=>cat(c,t));
    place(.46,.89,()=>tree(c,'#44c997'));
    if(s.age>0)place(.66,.56,()=>tree(c,'#ffe48c'));
  }
  if(!model||s.seen.has('binary'))place(-.51,.85,()=>home(c,s.seen.has('binary')));
  for(const [id,a] of locations){
    if(s.seen.has(id)||s.plants.includes(id))place(a,.88,()=>extra(c,id,t));
  }
  if(s.mail)place(-.48,1,()=>at(c,0,-46+Math.sin(t*2)*3,1,.1,()=>{
    haze(c,0,0,24,'#ffec97ef');shape(c,'M-12 -7H12V8H-12ZM-12 -7L0 2L12 -7',ivory);dot(c,1,2,2.6,orange);
  }));
  c.restore();
  if(s.moonColor){
    const color=s.moonColor;
    at(c,99+4*Math.sin(t*.4),-111+5*Math.cos(t*.83),1,-.15,()=>{
      haze(c,0,0,34,color+'88');
      shape(c,'M-3 -15A16 16 0 1 0 15 5A14 14 0 0 1 -3 -15Z',color,ivory,1.35);
      star(c,8,-6,5,ivory);
    });
  }
  if(s.seen.has('galaxy')){
    at(c,0,0,1,-.27,()=>{
      c.setLineDash([2,5]);c.beginPath();c.ellipse(0,0,165,47,0,0,7);c.strokeStyle=ivory;c.lineWidth=1;c.stroke();c.setLineDash([]);
      const phase=t*.27+.53,x=Math.cos(phase)*165;
      if(Math.sin(phase)>0||Math.abs(x)>98)at(c,x,Math.sin(phase)*47,.87,phase,()=>{
        shape(c,'M-26 -7H26V7H-26Z','#5f76cb');shape(c,'M-8 -10H8V10H-8Z',gold);dot(c,0,0,4,ivory,4,ink);
      });
    });
  }
  if(train)express(c,ride,true);
  if(s.seen.has('hole'))at(c,-152+Math.sin(t*.4)*7,(train?-18:4)+Math.cos(t)*4,.85,-.17,()=>{
    shape(c,'M-29 1Q-27 -23 -4 -15Q8 -10 17 -2Q20 -13 33 -11Q33 -2 24 1Q35 3 34 11Q22 13 16 6Q-19 28 -29 1','#85d7ff');
    shape(c,'M-26 4Q-6 12 15 4Q-16 25 -26 4',ivory,'');dot(c,-16,-3,2,ink);
    shape(c,'M-8 -16Q-11 -27 -20 -23M-7 -17Q-8 -30 1 -33','',ivory,2);
  });
  // Keepsakes occupy a separate orbit; they never count as plays or replace the black-hole calf.
  if(s.seen.has('gift-whales'))at(c,142+Math.cos(t*.46)*7,-60+Math.sin(t*.82)*10,.91,.13*Math.sin(t),()=>{
    haze(c,0,0,52,'#56f8ff8c');
    shape(c,'M-35 -4C-30 -26 -1 -15 8 -6Q22 3 28 -5Q29 -14 42 -14Q40 -5 35 -2Q43 -3 46 6Q34 11 26 3C17 17 -37 25 -35 -4','#7583ed','#96fcff',1.6);
    shape(c,'M-34 -1Q-19 11 18 6Q-23 26 -34 -1',ivory,'');
    shape(c,'M-7 3Q4 22 17 16Q4 2 -2 0','#68dddd',ink,1);
    dot(c,-23,-4,2,ink);star(c,-9,-8,3);star(c,1,-3,2,gold);star(c,26,-20,3,mint);
  });
  if(s.seen.has('gift-snow'))at(c,-94,105,.82,.25,()=>{
    dot(c,0,0,13,ivory,13,ink);dot(c,0,-17,10,ivory,10,ink);
    dot(c,-3,-19,1.3,ink);dot(c,3,-19,1.3,ink);dot(c,0,-15,2,orange);
    shape(c,'M-11 -10H11L14 -6L12 4L7 4L6 -5H-11Z',orange);
  });
  if(s.seen.has('gift-gravity'))at(c,-122,-100+Math.sin(t)*3,1,-.3,()=>{
    haze(c,0,0,22,'#ffb1a9ca');dot(c,0,0,10,'#15103b',10,gold);
    shape(c,'M-19 -1Q-19 8 19 -1Q13 9 -19 2Z',orange,gold,1);
  });
  if(s.seen.has('gift-ufo'))at(c,137,77+Math.cos(t*1.3)*4,1,-.14,()=>{
    dot(c,0,-4,10,mint,9,ink);dot(c,0,0,18,orange,5,ink);
    for(const x of [-10,0,10])dot(c,x,0,2,ivory);
  });
  if(s.seen.has('gift-blackout'))at(c,54,107,1,0,()=>{
    haze(c,0,0,24,'#ffde63ee');
    shape(c,'M-6 -6Q-9 -17 0 -17Q9 -17 6 -6M-7 -6H7V8H-7Z',gold);
    star(c,0,1,5);dot(c,0,9,8,ink,2);
  });
}
export function draw(c:Brush,w:number,h:number,s:Scene,t:number,angle:number,print=false){
  c.lineJoin='round';c.lineCap='round';
  sky(c,w,h,s,t,print);
  const wide=w>h*2.05,framed=s.art&&!print&&!wide;
  const scale=Math.min(h/320,w/(wide?730:390))*(print?.85:framed?.92:1);
  const cx=w*(wide?.735:framed?.515:.5),cy=h*(print?.48:framed?.571:.53);
  if(s.dawn!==undefined){
    // Rise from behind the rim once, in visible animation time.
    const progress=print?1:1-Math.pow(1-Math.min(1,Math.max(0,t-s.dawn)/5),3);
    at(c,cx,cy,scale,0,()=>{
      const x=-86,y=-19-progress*67;
      haze(c,x,y,165,'#ff9163cf');
      haze(c,x,y,81,'#ffdc72f0');
      dot(c,x,y,33,'#fff6bd');
      dot(c,x-6,y-7,21,'#fffbe1');
      for(let i=0;i<9;i++){
        const a=i*.31+2.55;
        const r=i%2?58:76;
        c.beginPath();c.moveTo(x+Math.cos(a)*42,y+Math.sin(a)*42);
        c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);
        c.strokeStyle='#fff5bb';c.lineWidth=2;c.stroke();
      }
    });
  }
  if(s.art)hang(c,s.art,w,h,t,print);
  at(c,cx,cy,scale,0,()=>globe(c,s,t,angle,print));
}
