import {type Brush,at,glow,height,ink,random,shore,spot,stroke,wash,width} from './brush';

// Midpoint displacement gives the skyline sharp glacial edges at several
// scales. Keep the three lookout directions low enough to see the sky.
function ridge(seed:number,peaks:number[]){
  const rand=random(seed);
  const points:number[]=[];
  function broken(a:number,b:number,d:number,steps:number){
    if(!steps){points.push(a);return}
    const mid=(a+b)/2+(rand()-.5)*d;
    broken(a,mid,d*.58,steps-1);broken(mid,b,d*.58,steps-1);
  }
  for(let i=1;i<peaks.length;i++)broken(peaks[i-1],peaks[i],55,6);
  points.push(peaks.at(-1)!);
  return points;
}
function range(c:Brush,peaks:number[],tint:string,depth:string,snow:boolean){
  const rand=random(peaks[0]);
  const heights=ridge(peaks[1],peaks);
  const dx=width/(heights.length-1);
  c.save();
  c.beginPath();c.moveTo(0,shore);
  for(let i=0;i<heights.length;i++)c.lineTo(i*dx,heights[i]);
  c.lineTo(width,shore);c.closePath();
  c.fillStyle=wash(c,300,shore,[tint,depth]);c.fill();c.clip();
  // Slant the shadow facets away from the high ridgeline.
  for(let i=0;i<heights.length-1;i++){
    const x=dx*i,y=heights[i],d=heights[i+1]-y;
    const len=6+rand()*72;
    const slant=Math.sin(x*.023)*.36-.38+rand()*.17;
    c.fillStyle=d>0?'#36135518':'#ffc1c21c';
    c.beginPath();c.moveTo(x,y-1);c.lineTo(x+dx+1,y+d-1);
    c.lineTo(x+len*slant,y+len);c.fill();
    if(snow&&y<417&&d<5){
      const h=Math.max(2,(420-y)*(.1+rand()*.45));
      c.fillStyle=d<0?'#fff0d8bb':'#ffbfcd68';
      c.beginPath();c.moveTo(x,y-2);c.lineTo(x+dx+1,y+d-2);
      c.lineTo(x-h*.37,y+h);c.lineTo(x-h*.21,y+h*.36);c.lineTo(x-h*.65,y+h*.69);c.fill();
    }
  }
  c.restore();
}

const fir=new Path2D('M0 -121L-11 -98L-6 -100L-19 -78L-9 -82L-28 -55L-14 -62L-33 -31L-18 -36L-40 -8L-4 -17V0H4V-18L37 -8L16 -38L32 -31L14 -60L25 -54L10 -82L17 -80L6 -100L12 -97Z');
export function pine(c:Brush,x:number,y:number,size:number,color:string){
  c.save();c.translate(x,y);c.scale(size*.72,size);ink(c,fir,color);c.restore();
}

function village(c:Brush,x:number,count:number,seed:number){
  const rand=random(seed);
  for(let j=0;j<count;j++){
    const left=x+rand()*310,base=shore-9-rand()*6;
    const h=4+rand()*16,w=7+rand()*11;
    const roof=base-h;
    c.fillStyle=j%2?'#302755':'#59335d';
    c.fillRect(left,roof,w,h);
    c.beginPath();c.moveTo(left-3,roof);c.lineTo(left+w*.39,roof-h*.54);c.lineTo(left+w+3,roof);c.fill();
    glow(c,left+w*.55,roof+h*.45,17,'#ff943577');
    for(let k=0;k<3;k++){
      if(rand()<.35)continue;
      c.fillStyle=k===0?'#ffa04e':'#ffec8a';
      c.fillRect(left+2+k*w*.29,roof+1,2,h*.48);
    }
  }
}

function hills(c:Brush){
  const rand=random(842);
  range(c,[407,390,328,408,342,410,453,407,300,399,341,438,401,363,305,414,472,439,352,326,417,376,311,445,360],'#4a61a5','#ec99a0',true);
  range(c,[446,350,421,325,389,454,392,435,402,374,441,425,461,402,435,462,340,384,501,433,385,423,404,456,461],'#2a498c','#7e68a3',true);
  // Wisps in the folds of the mountains.
  for(let i=0;i<156;i++){
    const x=rand()*width,y=rand()*98+397;
    glow(c,x,y,65+rand()*245,'#ffe3b321',1+rand()*9);
  }
  const h=(x:number)=>503+21*Math.sin(x*.012)+17*Math.cos(x*.008);
  c.fillStyle=wash(c,443,shore,['#3d5287','#233566']);
  c.beginPath();c.moveTo(0,shore);
  for(let i=0;i<=width;i+=3)c.lineTo(i,h(i));
  c.lineTo(width,shore);c.fill();
  for(let i=0;i<2050;i++){
    const x=rand()*width;
    pine(c,x,h(x)+9,.06+rand()*.21,'#3b5081');
  }
  c.fillStyle='#162b58';
  c.beginPath();c.moveTo(0,shore);
  for(let i=0;i<=width;i+=4)c.lineTo(i,536+9*Math.cos(.02*i)+8*Math.cos(.013*i));
  c.lineTo(width,shore);c.fill();
  for(const [x,n] of [[580,18],[1150,10],[1670,21],[2130,13],[2990,45],[3400,27],[3960,8]]){
    village(c,x,n,x);
  }
  c.fillStyle='#11254e';c.fillRect(0,shore-8,width,8);
  for(let i=0;i<415;i++){
    const x=rand()*width;
    const y=shore-rand()*7;
    if(i%2===0)glow(c,x,y,12,'#ff993399');
    spot(c,x,y,.7+rand()*1.2,i%3?'#ffbe5d':'#ffe49b');
  }
}

function water(c:Brush){
  const rand=random(7724);
  // Mirror the actual hills and the points of light, not an unrelated gradient.
  c.save();
  c.translate(0,2*shore);
  c.scale(1,-1);
  c.drawImage(c.canvas,0,2*shore-height,width,height-shore,0,2*shore-height,width,height-shore);
  c.restore();
  c.fillStyle=wash(c,shore,900,['#16477966','#193c73b8','#102754ba','#091742ec']);
  c.fillRect(0,shore,width,height-shore);
  c.fillStyle='#24436b';
  c.fillRect(0,shore,width,1);
  for(let i=0;i<12600;i++){
    const x=rand()*width,y=rand()**1.7*344;
    c.fillStyle=['#a1eaff1a','#00254c36','#ffafbd30','#072f6852','#befdff30'][i%5];
    c.fillRect(x,y+shore,(4+rand()*41)*(.3+y*.005),.5+rand()*1.25);
  }
  for(let i=0;i<111;i++){
    const x=rand()*width,depth=rand()*41+18;
    for(let j=0;j<11;j++){
      const v=rand(),y=shore+v*depth;
      const len=1+rand()*v*19;
      c.fillStyle=j%4?'#ffbb6359':'#ffd98e66';
      c.fillRect(x-len/2,y,len,rand()*1.8);
    }
  }
  for(const x of [1180,2230,3395]){
    const color=x<1200?'#ff9560':'#ffdc92';
    glow(c,x,shore+62,104,color+'77',213);
    for(let j=0;j<250;j++){
      const y=rand()*210,v=y/210;
      const len=rand()*v*52+2;
      c.globalAlpha=(1-v)*(.2+rand()*.65);
      c.fillStyle=j%5?color:'#fff4cf';
      c.fillRect(x-len/2+(rand()+rand()-1)*(12+y*.47),shore+y,len,.5+rand()*1.8);
    }
    c.globalAlpha=1;
  }
}

function headland(c:Brush,x:number,flip:number){
  at(c,x,shore+53,1,0,()=>{
    const rand=random(x);
    c.scale(flip,1);
    glow(c,40,-8,325,'#12163766',38);
    ink(c,'M-284 0Q-212 -33 -172 -69Q-115 -122 -34 -66Q140 -13 298 -7L348 1L291 8L-30 9Z',wash(c,-121,20,['#172759','#091836']));
    for(let i=0;i<150;i++){
      const x=rand()*485-221;
      const density=Math.max(.07,x< -98?(x+234)/136:(289-x)/390);
      const y=-73*density;
      pine(c,x,y+11,density*(.22+rand()*.81),i%3?'#112650':'#1b3061');
    }
    stroke(c,'M-73 11Q98 5 354 2M-116 17H105M18 23H215','#4879a2',2);
  });
}

export function rangeAndWater(c:Brush){
  hills(c);
  water(c);
  for(const x of [380,1590,2750,3870])headland(c,x,x===2750||x===3870?-1:1);
}
