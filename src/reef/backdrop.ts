import {at,glow,ink,layer,random,shape,spark,spot,stroke,tau,wash,type Brush} from '../voyage/art';
import {sheet} from './scales.mjs';
import {diver} from './stub';

function coral(c:Brush,x:number,y:number,angle:number,size:number,hue:string,tip:string){
  at(c,x,y,size,angle,()=>{
    const branch=(x:number,y:number,length:number,angle:number,r:number,n:number)=>{
      const u=x+length*Math.sin(angle),v=y-length*Math.cos(angle);
      c.strokeStyle=hue;c.lineWidth=r;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(u-x)*.196,y-length*.68,u,v);c.stroke();
      if(n){
        branch(u,v,length*.75,angle*.8+.53,r*.68,n-1);
        branch(u,v,length*.87,angle*.8-.51,r*.68,n-1);
      }else spot(c,u,v,r*.54,tip);
    };
    branch(0,0,53,-.15,22,3);
  });
}

function bubble(c:Brush,x:number,y:number,r:number){
  at(c,x,y,r,0,()=>{
    c.beginPath();c.arc(0,0,1,0,tau);
    c.fillStyle=wash(c,-1,1,['#ebffff4d','#e4ffff09','#6ff5fd40']);
    c.strokeStyle='#cbffff9e';c.lineWidth=.066;c.fill();c.stroke();
    stroke(c,'M-.73 -.19Q-.59 -.63 -.2 -.76','#edffffe0',.139);
    stroke(c,'M.66 .41Q.5 .61 .29 .69','#94fffda3',.082);
    spot(c,.05,-.8,.073,'#f0ffff');
  });
}

export function backdrop(){
  const {w,h}=sheet;
  const c=layer(w,h),rand=random(865);
  c.fillStyle=wash(c,0,h,['#69eee7','#178abb','#1261a6','#293382','#111f54']);
  c.fillRect(0,0,w,h);
  glow(c,337,-30,574,'#affffb8f');
  for(let i=0;i<18;i++){
    const x=rand()*1300-150;
    c.save();c.translate(x,-10);c.transform(1,0,(x-670)/950,1,0,0);
    c.fillStyle=wash(c,0,h,['#b2fffb4b','#a8fbff00']);
    c.fillRect(0,0,rand()*rand()*135+10,h);c.restore();
  }
  for(let i=0;i<28;i++){
    const x=rand()*940,y=rand()*47;
    spot(c,x,y,rand()*94+15,'#d7ffff57',1+rand()*4);
  }
  glow(c,484,303,424,'#56f4f682',211);
  for(let i=0;i<154;i++){
    spot(c,rand()*w,rand()*h,rand()*2.55+.6,'#eaffff8c');
  }
  for(const side of [-1,1]){
    c.save();c.translate(side===1?0:w,h);c.scale(side,1);
    ink(c,'M-20 0V-174Q67 -131 95 -68Q173 -104 279 -31T588 0Z','#172f76');
    for(let i=0;i<18;i++){
      const x=rand()*312;
      at(c,x,0,rand()*.65+.42,rand()-.44,()=>{
        shape(c,'M0 19Q-23 -10 -10 -42T-18 -109Q21 -84 14 -56T7 19Z',
          wash(c,-97,0,i%3?['#1586aa','#113277']:['#3dcbb5','#13628f']),'');
      });
    }
    c.restore();
  }
  coral(c,798,605,.14,.77,'#dc5a94','#ffb397');
  coral(c,921,577,.21,1.1,'#b25fbb','#ffb6e6');
  coral(c,204,604,-.32,.96,'#ff8182','#ffce8a');
  for(let i=0;i<41;i++){
    const x=i*25;
    spot(c,x,583-rand()*19,17+rand()*37,i%3?'#0d2861':'#144684',rand()*22+13);
  }
  for(const [x,y,r] of [[72,93,32],[133,52,12],[212,118,21],[168,167,8],[255,148,7],
      [889,70,14],[932,119,23],[809,47,7],[722,92,17],[856,409,19],[911,363,8],
      [177,398,12],[163,449,22],[70,437,7],[569,497,16],[608,458,6]]){
    bubble(c,x,y,r);
  }
  for(const [x,y,r] of [[145,108,12],[260,74,18],[68,302,8],[856,119,13],
      [660,479,13],[751,514,6],[268,447,11],[928,305,9]]){
    glow(c,x,y,3*r,'#fff18a70');spark(c,x,y,r);
  }
  at(c,90,541,.68,.269,()=>diver(c));
  return c.canvas;
}
