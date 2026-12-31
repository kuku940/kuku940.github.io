import {belfry} from './view';
import {at,glow,ink,random,shape,spark,spot,stroke,tau,wash,type Brush} from '../voyage/art';

const dark='#0c0b2a',wine='#432550',gold='#ffc257',light='#fff9c1',aqua='#76fdf6';
const bulbs=[light,gold,'#ff9656','#ff739d',aqua];
function lamp(c:Brush,x:number,y:number,r:number,col=gold){
  glow(c,x,y,r*6,col+'86');
  spot(c,x,y,r,col);spot(c,x,y,r*.55,light);
}
function line(c:Brush,ax:number,ay:number,bx:number,by:number,color:string,width=1){
  c.strokeStyle=color;c.lineWidth=width;
  c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();
}
function wheel(c:Brush){
  // Resting on the eastern pier. Draw its far trestles first.
  glow(c,0,0,177,'#fc58705c');
  for(const i of [-1,1]){
    line(c,i*76,140,0,0,dark,10);
    line(c,i*63,140,0,0,'#ff953b',3);
  }
  spot(c,0,0,102,'#240e3b52');
  for(let i=0;i<24;i++){
    at(c,0,0,1,i*tau/24,()=>{
      stroke(c,'M0 -98L-14 -65L0 -20L14 -65Z','#fca64399',1.65);
      line(c,0,0,0,-102,i%2?'#fb9b5590':'#f65977',2);
      if(i%2===0){
        shape(c,'M-10 -109Q0 -115 10 -109L7 -94Q0 -90 -7 -94Z',i%4?'#55224b':'#26668e',dark,1.5);
        line(c,-5,-104,5,-104,light,4);
      }
    });
  }
  for(const r of [17,77,93,112])stroke(c,'M0 -'+r+'a'+r+' '+r+' 0 1 1 -.1 0',r===77?'#ff7b95':'#ff9d41',2.7);
  for(let i=0;i<96;i++){
    const x=Math.cos(i*tau/96),y=Math.sin(i*tau/96);
    lamp(c,x*112,y*112,2.2,i%3?'#ffe579':'#fff499');
    if(i%2)lamp(c,x*78,y*78,2,'#ffaf61');
  }
  lamp(c,0,0,9);spark(c,0,0,16,light);
}
function spire(c:Brush){
  shape(c,'M-25 2V-130H25V2Z',wash(c,-122,-12,['#d27753','#482749',dark]),dark,3);
  ink(c,'M4 0V-130H24V0Z','#0e103b80');
  shape(c,'M-36 -126Q-19 -131 -3 -195H3Q18 -131 36 -126Z',wash(c,-194,-126,[dark,'#473069','#9d4265']),dark,3);
  stroke(c,'M0 -205V-189M-32 -127L-2 -188L31 -127M-36 -125H36M-25 -75H25',gold,2.6);
  shape(c,'M2 -203Q17 -209 41 -199L31 -195L38 -188Q17 -195 2 -187Z','#ff565c',wine,2);
  lamp(c,0,-205,4);spark(c,0,-205,10);
  spot(c,0,-belfry.dial,18,dark);spot(c,0,-belfry.dial,15,light);glow(c,0,-belfry.dial,39,'#ffe47b60');
  for(let i=0;i<12;i++)spot(c,Math.sin(tau*i/12)*12,-101+12*Math.cos(tau*i/12),1.1,dark);
  stroke(c,'M-8 -106L0 -101V-110',wine,3.2);
  for(const x of [-13,0,13])for(const y of [-60,-34]){
    glow(c,x,y,19,'#ff9327a0');
    line(c,x,y-7,x,y+7,light,4);
  }
}
function market(c:Brush,x:number,h:number,w:number,k:number){
  c.fillStyle=k%2?'#20103a':'#171032';c.fillRect(x-w/2,-h,w,h);
  ink(c,'M'+(x-w*.62)+' '+(-h)+'L'+x+' '+(-h-w*.48)+'L'+(x+w*.62)+' '+(-h)+'Z',k%3?'#52204e':'#294680');
  line(c,x-w*.57,-h,x,-h-w*.48,k%2?gold:'#fd6a8d',1.7);
  line(c,x,-h-w*.48,x+w*.57,-h,k%2?gold:'#fd6a8d',1.7);
  for(let i=-1;i<=1;i++)for(let j=0;j<h-9;j+=13){
    const y=-h+7+j;
    if((k+i+j)%5)lamp(c,x+w*.27*i,y,1.9,bulbs[(k+i+5)%5]);
  }
}
function crossing(c:Brush,length:number){
  const span=length/2;
  // Warm suspension cables and the three arches below the tram.
  c.fillStyle=dark;c.fillRect(-span,-25,length,11);
  line(c,-span,-24,span,-24,'#f97966',3);
  for(const side of [-1,1]){
    const x=side*span*.64;
    line(c,x,0,x,-77,dark,7);line(c,x+3,-28,x+3,-74,gold,2);
    lamp(c,x,-77,3);
  }
  const y=(x:number)=>-30-44*(x/(span*.64))**2;
  for(let j=-31;j<=31;j++){
    const x=span*.64*j/31;
    if(j%2===0)line(c,x,-25,x,y(x),'#271336',2);
    lamp(c,x,y(x),1.68,j%2?gold:light);
  }
  for(let j=-1;j<=1;j++){
    const center=j*length/3;
    const points=Array.from({length:31},(_,i)=>[center+(i/15-1)*length/6,-16*Math.sin(Math.PI*i/30)]);
    const d='M'+points.join(' L');
    stroke(c,d,dark,7);stroke(c,d,'#ff7651',1.7);
    for(const [x,y] of points)lamp(c,x,y,1.1);
  }
}

export function quay(c:Brush,w:number,h:number,unit:number){
  c.save();
  const rng=random(1308),width=w/unit;
  c.fillStyle=wash(c,0,h,['#060921','#090e2f','#101849','#172861','#38337c','#b55093','#ff9769']);
  c.fillRect(0,0,w,h);
  glow(c,.72*w,.75*h,h*.51,'#665ee058',h*.46);
  glow(c,.1*w,h,w*.35,'#ff568988',h*.46);
  glow(c,.54*w,h,w*.42,'#ffd07491',h*.18);
  for(let i=0;i<Math.min(1550,w*h/510);i++){
    const x=rng()*w,y=rng()*h*.88,r=(.41+rng()**6*1.5)*unit;
    c.globalAlpha=.18+rng()*.62;
    spot(c,x,y,Math.max(.43,r),i%2?light:'#a8c4ff');
    if(i%29===0){glow(c,x,y,9*r,'#7caaff9e');spark(c,x,y,2*r)}
  }
  c.globalAlpha=1;
  c.translate(0,h);c.scale(unit,unit);
  // Searchlights behind the festival, fading before the flight corridor.
  for(const side of [1,-1])for(let j=0;j<3;j++){
    const x=side===1?160:width-142,b=x+(110*j-90)*side;
    ink(c,'M'+x+' 0L'+(b-27)+' -370h54Z',wash(c,-369,0,['#fd85ff00','#f9daba15','#ffeeb963']));
  }
  for(let j=0;j<3;j++){
    let d='M0 0';
    for(let x=0;x<width+10;x+=7){
      const rim=Math.abs(2*x/width-1);
      const y=-(66-17*j+rim*rim*37+Math.sin(x*.019+j*2)*13+Math.cos(x*.038)*7+rng()*9);
      d+=' L'+x+' '+y;
    }
    ink(c,d+'V0Z',['#63336178','#5529669c','#241549'][j]);
  }
  for(let x=0;x<width;x+=7+rng()*9){
    const h=12+rng()*22;
    c.fillStyle='#42235d';c.fillRect(x,-h,15,h);
    for(let i=0;i<7;i++)spot(c,x+rng()*12,-rng()*h,1.05,rng()>.27?'#ff956b':'#ffdc86');
  }
  at(c,width-145,-124,.88,0,()=>wheel(c));
  for(const [x,z] of [[86,.65],[212,.56],[belfry.offset,belfry.scale],[52,.44],[245,.39]])at(c,x,0,z,0,()=>spire(c));
  const bridge=Math.min(612,width*.5);
  at(c,width/2,0,.86,0,()=>crossing(c,bridge));
  for(const side of [0,1]){
    for(let i=0;i*34<width/2-bridge*.43+26;i++){
      const x=34*i-19;
      market(c,side?width-x:x,17+rng()*36,26+rng()*20,i+side);
    }
  }
  c.fillStyle='#120b2f';c.fillRect(0,-5,width,6);
  for(let i=0;i<width;i+=6){
    if(Math.abs(i-width/2)>bridge*.43)lamp(c,i,-5,1.4,bulbs[Math.floor(rng()*5)]);
  }
  c.restore();
}
