import {type Brush,layer,paint,random,spot,tau,wash} from './art';
import {type Passage} from './sky';

const light=[
  ['#ffffda','#ffdcad','#f8a7b4','#bd81b0','#8563b1','#4d4697','#1a2861'],
  ['#fffcd1','#caefcb','#83dcce','#55b4bf','#407fac','#284c88','#112b64'],
  ['#fffbd6','#ffd9aa','#ffa595','#d16c9a','#985594','#614190','#2c245d']
];
type Rolls=0|1|2;
type Cloud={x:number,y:number,r:number,h:number};
type Dice=()=>number;
function puffs(rolls:Cloud[]){
  const path=new Path2D();
  for(const {x,y,r,h} of rolls){
    path.moveTo(x+r,y);path.ellipse(x,y,r,h,0,0,tau);
  }
  return path;
}
function billow(c:Brush,route:Passage,k:Rolls,size:number,rand:Dice){
  const [rim,honey,rose,mauve,blue,shadow,dark]=light[route];
  const palette=[[rim,honey,rose,mauve],[honey,rose,mauve,blue],[rose,blue,shadow,dark]][k];
  const rolls:Cloud[]=[];
  const ratio=.72+rand()*.29;
  const height=(x:number)=>Math.max(.18,1-x*x*.33)*ratio;
  for(let i=-5;i<=5;i++){
    const x=i*.35;
    const r=(.43+.34*rand())*height(x);
    rolls.push({x,y:-.42*height(x),r,h:r*(.68+rand()*.4)});
  }
  for(let i=0;i<17;i++){
    const x=(rand()-.5)*3.7;
    const r=.115+rand()*.26;
    rolls.push({x,y:-height(x)*rand()*.79,r,h:r*(.6+rand()*.36)});
  }
  rolls.push({x:0,y:.19,r:2,h:.47});
  const shape=puffs(rolls);
  c.save();c.scale(size,size);
  paint(c,shape,palette[0],'');
  c.save();c.clip(shape);
  c.translate(-.036,.051);
  paint(c,shape,wash(c,-.9,.48,palette),'');
  // Let a few of the sunlit upper edges show through the soft shaded side.
  for(const {x,y,r,h} of rolls){
    spot(c,x,y+.12,r,wash(c,y-h+.12,y+.19,[palette[0]+'79',palette[2]+'6c',palette[2]+'00']),h);
  }
  c.translate(.12,.38);
  paint(c,shape,wash(c,-1,.16,[palette[1]+'05',palette[2]+'62',palette[3]+'a8']),'');
  for(let i=0;i<13;i++){
    const r=.15+rand()*.63;
    spot(c,(rand()-.5)*3.6,-rand()*.53,r,palette[rand()<.4?1:3]+'3b',r*(.12+rand()*.66));
  }
  c.restore();
  c.restore();
}
function shoal(c:Brush,w:number,h:number,route:Passage,k:Rolls,seed:number){
  // Paint each bank on both sides of the wrap, in the same stacking order.
  const rand=random(seed);
  const size=h*[.056,.106,.151][k];
  const y=h*[.68,.8,.968][k];
  const n=Math.max(4,Math.ceil(w/(size*1.77)));
  for(let i=0;i<n;i++){
    const x=(i+rand()*.72)*w/n;
    const wave=Math.cos(x/w*tau)*.42+Math.cos(x/w*tau*3)*.16;
    const height=size*(.78+.59*rand()+wave*.39);
    const base=y+size*(rand()*.37-wave*.43);
    const dice=Math.floor(rand()*4294967295);
    const start=Math.ceil((-height*2.6-x)/w),end=Math.floor((w+height*2.6-x)/w);
    for(let j=start;j<=end;j++){
      const dx=x+w*j;
      c.save();c.translate(dx,base);billow(c,route,k,height,random(dice));c.restore();
    }
  }
}
export function horizon(c:Brush,route:Passage){
  const {width:w,height:h}=c.canvas;
  const rand=random(6813+route);
  const [rim,honey,rose,mauve,blue,shadow]=light[route];
  c.save();
  for(let i=0;i<73;i++){
    const x=rand()*w,y=(.495+rand()*.25)*h,r=(.01+rand()*.103)*h;
    c.globalAlpha=rand()*.34;
    spot(c,x,y,r,rand()<.5?rim:honey,r*rand()*.066);
  }
  c.globalAlpha=1;
  c.fillStyle=wash(c,h*.57,h,[honey+'00',honey,rose,mauve,blue,shadow]);
  c.fillRect(0,h*.57,w,h*.43);
  for(let i=0;i<4;i++){
    c.save();c.translate(0,-(.037-i*.032)*h);
    c.globalAlpha=.43+i*.18;
    shoal(c,w,h,route,0,455+i*238+route);
    c.restore();
  }
  // A band of luminous mist softens the distant ridge.
  c.fillStyle=wash(c,h*.55,h,[rim+'00',honey+'3b',rose+'a4',mauve+'c2',blue+'bd',blue+'dd',shadow]);
  c.fillRect(0,h*.55,w,h*.45);
  c.restore();
}
// Only keep the lower strip. The upper half of the image would be empty.
export function bank(w:number,h:number,route:Passage,k:1|2){
  const top=Math.floor(h*(k===1?.55:.63)),c=layer(w,h-top);
  c.translate(0,-top);
  shoal(c,w,h,route,k,7001+route*45+k);
  const from=h*(k===1?.797:.954);
  const tones=light[route];
  const shade=k===1?[tones[3]+'00',tones[3],tones[4]]:[tones[5]+'00',tones[6]];
  c.fillStyle=wash(c,from,h*(k===1?.942:1.061),shade);
  c.fillRect(0,from,w,h*.23);
  c.translate(0,h*.085);
  shoal(c,w,h,route,k,9412+route*24+k);
  return {image:c.canvas,top};
}
export function drift(c:Brush,strip:ReturnType<typeof bank>,left:number){
  const {image,top}=strip,w=image.width;
  const x=-Math.round((left%w+w)%w);
  c.drawImage(image,x,top);
  if(x<0)c.drawImage(image,x+w,top);
}
