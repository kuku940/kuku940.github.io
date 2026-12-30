import {count,lerp,tau,type Bulb} from './lanterns';
import {whale} from './whale';
import {planet} from './planet';
import {pilot} from './pilot';
import {letter} from './letter';

export const acts=['云鲸喷水','环星之舞','太空猫招手','心形航线'];
export const duration=10,cycle=duration*acts.length;
const still=6.8;
const smooth=(p:number)=>p<=0?0:p>=1?1:p*p*(3-2*p);
const cast=[whale,planet,pilot,letter];

// Split both casts at the same median, alternating the axis with the
// largest remaining extent. Nearby lanterns take off in related groups.
export function arrange(from:Bulb[],to:Bulb[]){
  const map=new Uint16Array(from.length);
  const indices=from.map((_,i)=>i);
  const axes=['x','y','z'] as const;
  function divide(a:number[],b:number[]){
    if(a.length===1){map[a[0]]=b[0];return}
    let axis:typeof axes[number]='x',longest=0;
    for(const dimension of axes){
      let lo=Infinity,hi=-Infinity;
      for(const i of a){const x=from[i][dimension];lo=Math.min(lo,x);hi=Math.max(hi,x)}
      for(const i of b){const x=to[i][dimension];lo=Math.min(lo,x);hi=Math.max(hi,x)}
      const range=(hi-lo)*(dimension==='z'?.65:1);
      if(range>longest){axis=dimension;longest=range}
    }
    a.sort((i,j)=>from[i][axis]-from[j][axis]);
    b.sort((i,j)=>to[i][axis]-to[j][axis]);
    const mid=a.length>>1;
    divide(a.slice(0,mid),b.slice(0,mid));
    divide(a.slice(mid),b.slice(mid));
  }
  divide(indices,indices.slice());
  return map;
}

function pose(n:number,src:Bulb[],out:Bulb[],time:number){
  const t=time*tau/cycle;
  const wave=Math.sin(12*t),nod=Math.sin(8*t),flutter=Math.sin(20*t);
  const pulse=Math.max(0,Math.sin(24*t))**3;
  const plane=Math.sin(t*8);
  for(let i=0;i<count;i++){
    const p=src[i],l=out[i];
    let {x,y,z,power}=p;
    if(p.joint<0){
      x+=8*Math.cos(4*t+i);y+=7*Math.sin(4*t+i);
    }else if(n===0){
      const taper=Math.min(1,Math.max(0,(20-x)/231));
      const undulation=12*t+(x+165)*.009;
      y+=8*nod+Math.sin(undulation)*(3+30*taper*taper);
      z+=Math.cos(undulation)*19*taper;
      if(p.joint===1){
        const a=wave*.38,d=x+194;
        x=-194+d*Math.cos(a)-z*Math.sin(a);
        z=d*Math.sin(a)+z*Math.cos(a);
      }else if(p.joint===2){
        const d=Math.max(0,z-75);
        y+=d*.39*wave;z-=d*.2*wave*wave;
      }else if(p.joint===3){
        y+=(y+105)*.13*flutter;
        x+=(x-62)*.12*wave;
      }
    }else if(n===1){
      if(p.joint===2||p.joint===3){
        const a=(p.joint===2?1.02:-2.44)+t*(p.joint===2?4:-4);
        const u=Math.cos(a),v=Math.sin(a);
        x+=216*u-(p.joint===2?187:-186);
        y+=95*v-54*u-(p.joint===2?74:-79);
        z+=187*v-60;
        if(v<0)power*=.85;
      }else if(p.joint===1){
        y+=.088*nod*z;
        power*=.92+.14*Math.sin(x*.023+z*.02-20*t);
      }
    }else if(n===2){
      if(p.joint===1){
        const a=.28*flutter;
        const u=x-209,v=y-116;
        x=209+u*Math.cos(a)-v*Math.sin(a);
        y=116+u*Math.sin(a)+v*Math.cos(a)-8*nod;
        z+=wave*23;
      }else{
        const a=.063*nod;
        x=p.x*Math.cos(a)-p.y*Math.sin(a);
        y=p.x*Math.sin(a)+p.y*Math.cos(a)+6*wave;
      }
    }else if(n===3){
      if(p.joint===1){
        const s=.983+.061*pulse;
        x*=s;y*=s;z*=s;power*=1+.13*pulse;
      }else if(p.joint===2){
        const weight=smooth((p.x+160)/265);
        x+=16*plane*weight;
        y+=weight*(16*Math.sin(8*t+1.1)-8*wave);
        z+=weight*28*nod;
      }
    }
    l.x=x;l.y=y;l.z=z;l.power=power;l.tint=p.tint;
  }
}

const blank=()=>Array.from({length:count},()=>({x:0,y:0,z:0,power:0,tint:0,joint:0}));
export function choreography(){
  const shapes=cast.map(make=>make());
  const a=blank(),b=blank();
  const paths=shapes.map((shape,i)=>{
    const next=(i+1)%shapes.length;
    pose(i,shape,a,i*duration+still);
    pose(next,shapes[next],b,(i+1)*duration);
    return arrange(a,b);
  });
  return (seconds:number)=>{
    const t=(seconds%cycle+cycle)%cycle;
    const n=Math.floor(t/duration),next=(n+1)%shapes.length;
    pose(n,shapes[n],a,t);
    const change=(t-n*duration-still)/(duration-still);
    if(change<=0)return a;
    pose(next,shapes[next],b,t);
    const path=paths[n];
    for(let i=0;i<count;i++){
      const l=a[i],target=b[path[i]];
      const phase=.5+shapes[n][i].x/680;
      const u=smooth((change-phase*.24)/.76);
      const wind=u*(1-u)*4;
      const twist=(n%2?1:-1)*wind;
      const x=lerp(l.x,target.x,u),y=lerp(l.y,target.y,u);
      l.x=x+twist*(y*.24+18*Math.sin(phase*8));
      l.y=y-twist*x*.17-wind*(13+13*Math.cos(phase*tau));
      l.z=lerp(l.z,target.z,u)+wind*42*Math.sin(i*79);
      l.power=lerp(l.power,target.power,u)*(.86+.14*Math.cos(tau*u));
      if(u>.5)l.tint=target.tint;
    }
    return a;
  };
}
