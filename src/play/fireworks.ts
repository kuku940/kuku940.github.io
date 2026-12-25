import {arc,circle,glow,sparkle,turn,type Ink} from './paint';
import {waterline} from './lake';
import type {Point} from './universe';

const palettes=[
  ['#ff6059','#ffce59','#5eefff','#fc5adb','#898aff'],
  ['#37a3ff','#a092ff','#3dffe6','#cafaff'],
  ['#ff347d','#ffc951','#ff8f47','#fc75ce']
];
export const names=['彩虹星尘','冰蓝星尘','晚霞星尘'];
type Ember=Point & {dx:number,dy:number,color:string,weight:number};
type Burst=Point & {age:number,bits:Ember[],color:string,shape:boolean};
type Knot=Point & {age:number,begin:boolean,color:string};
const lucky=(list:string[])=>list[Math.floor(Math.random()*list.length)];
const cat=[[-.92,-.22],[-.94,-.96],[-.45,-.64],[0,-.71],[.45,-.64],[.94,-.96],[.92,-.22],[1,.13],[.91,.45],[.68,.71],[.35,.82],[0,.86],[-.35,.82],[-.68,.71],[-.91,.45],[-1,.13]];
function shapePoint(i:number){
  if(i<160){
    const [x,y]=cat[Math.floor(i/10)],next=cat[(Math.floor(i/10)+1)%cat.length];
    return {x:x+(next[0]-x)*(i%10)/10,y:y+(next[1]-y)*(i%10)/10};
  }
  const a=(i%16)/16*turn;
  if(i<192)return {x:(i<176?-.41:.41)+Math.sin(a)*.049,y:.03+.107*Math.cos(a)};
  if(i<216){
    const t=i%12/12*Math.PI;
    return {x:(i<204?-.13:.13)+Math.cos(t)*.13,y:.22+.11*Math.sin(t)};
  }
  const j=i-216;
  return {x:(j<20?-1:1)*(.73+j%10*.059),y:.26+(Math.floor(j/10)%2?1:-1)*(.08+j%10*.016)};
}

export class Fireworks{
  palette=0;
  blooms:Burst[]=[];
  path:Knot[]=[];
  get count(){return this.path.length+this.blooms.reduce((n,b)=>n+b.bits.length,0)}
  reset(w:number,h:number,initial:boolean){
    this.blooms=[];this.path=[];
    if(!initial)return;
    this.fire({x:-w*.48,y:-h*.31},115,false,.55,'#ff6962');
    this.fire({x:w*.45,y:-h*.12},85,false,.8,'#47bcff');
    this.fire({x:w*.08,y:-h*.47},67,false,.39,'#ffce47');
    for(let i=0;i<=144;i++){
      const f=i/144;
      this.stroke({x:(f-.5)*1.81*w,y:h*(.21+.17*Math.sin(f*turn*1.35))},i===0);
      this.path.at(-1)!.age=(1-f)*.75;
    }
  }
  fire({x,y}:Point,size=108,shape=false,age=0,tint?:string){
    const list=palettes[this.palette],color=tint||lucky(list);
    const bits:Ember[]=[];
    for(let i=0;i<(shape?256:142);i++){
      const a=i*2.4,d=size*(.33+.8*Math.random()**.6);
      const v=shape?shapePoint(i):{x:Math.cos(a),y:Math.sin(a)};
      const r=shape?size:d;
      bits.push({x:Math.random()*2-1,y:Math.random()*2-1,dx:r*v.x,dy:r*v.y,
        color:shape?(i<160?color:'#ffde79'):i%3?color:lucky(list),weight:Math.random()});
    }
    this.blooms.push({x,y,color,age,bits,shape});
    if(this.blooms.length>7)this.blooms.shift();
  }
  stroke(p:Point,begin=false){
    const last=this.path.at(-1),n=begin||!last?1:Math.min(80,Math.ceil(Math.hypot(p.x-last.x,p.y-last.y)/5));
    const palette=palettes[this.palette];
    for(let i=1;i<=n;i++){
      const x=last?last.x+(p.x-last.x)*i/n:p.x,y=last?last.y+(p.y-last.y)*i/n:p.y;
      const color=palette[Math.floor(Math.abs(x+y)/52)%palette.length];
      this.path.push({x,y,begin:begin&&i===1,age:0,color});
    }
    if(this.path.length>440)this.path.splice(0,this.path.length-440);
  }
  step(dt:number){
    this.blooms=this.blooms.filter(b=>(b.age+=dt)<(b.shape?3.5:2.2));
    this.path=this.path.filter(p=>(p.age+=dt)<3.2);
  }
  draw(c:Ink,h:number,held?:Point,charge=0,detail=0){
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
    const base=waterline(h);
    for(const {x,y,age,bits,color,shape} of this.blooms){
      const t=shape?age*.62:age;
      const alpha=Math.min(1,Math.max(0,(2.18-t)*.85));
      const d=1-Math.exp(-3.45*t);
      c.globalAlpha=alpha;
      glow(c,x,y,135,color+'33');
      if(t<1&&!shape){
        glow(c,x,y,27,color+'96');sparkle(c,x,y,19*(1-t),'#fffddb');
      }
      // Streaks break up into twinkles as the sparks lose velocity.
      const stride=shape?1:[1,2,4][detail];
      for(let index=0;index<bits.length;index+=stride){
        const bit=bits[index];
        const f=shape ? .017:.13+bit.weight*.29;
        const a=x+bit.x+bit.dx*d,b=y+bit.y+bit.dy*d+t*t*(shape?5:34);
        const tail=f*(1-d+.12);
        c.globalAlpha=alpha*(.5+.48*Math.cos(bit.dx+t*7)**2);
        c.strokeStyle=bit.color;c.lineWidth=1.1+bit.weight*1.4;
        c.beginPath();c.moveTo(a,b);c.lineTo(a-bit.dx*tail,b-bit.dy*tail-t*t*2);c.stroke();
        if(!shape&&detail<2){
          c.lineWidth=.68;c.globalAlpha*=.58;
          c.beginPath();c.moveTo(a,b);c.lineTo(a-bit.dx*tail*3,b-bit.dy*tail*3-t*t*6);c.stroke();
        }
        if(bit.weight>.8)sparkle(c,a,b,shape?3.1:5,'#fff6c0');
        else circle(c,a,b,1.2+bit.weight,bit.color);
      }
      for(let i=0;i<60;i+=1+detail){
        const f=i/60;
        c.globalAlpha=(1-f)*alpha*.43;
        c.fillStyle=i%3?color:'#ffe2ba';
        c.fillRect(x+48*Math.cos(i*7+age*2)*f-8,base+f*(h-base),4+18*Math.sin(i*53)**2,1.5);
      }
    }
    // Batch neighbouring samples of each ribbon. Never bridge two strokes.
    const limit=[5,10,16][detail];
    const y=(k:Knot,s:number)=>k.y+s*(6+k.age*5)*Math.sin(.033*k.x+k.age*4)+k.age*k.age*4;
    c.lineJoin='round';
    for(let i=1;i<this.path.length;i++){
      const p=this.path[i];
      if(p.begin)continue;
      let end=i;
      while(end+1<this.path.length&&end-i<limit&&!this.path[end+1].begin&&this.path[end+1].color===p.color)end++;
      c.globalAlpha=Math.min(1,(3.2-p.age)*.54);
      for(let s=-1;s<=1;s++){
        const prev=this.path[i-1];
        c.beginPath();c.moveTo(prev.x,y(prev,s));
        for(let j=i;j<=end;j++){const k=this.path[j];c.lineTo(k.x,y(k,s))}
        if(!s||!detail){c.strokeStyle=p.color+'14';c.lineWidth=s?5:16;c.stroke()}
        c.strokeStyle=s?p.color:'#fffbdf';c.lineWidth=s?1.35:2;c.stroke();
      }
      i=end;
    }
    for(let i=1;i<this.path.length;i+=detail===2?2:1){
      const p=this.path[i];
      if(p.begin)continue;
      const a=p.age;
      c.globalAlpha=Math.min(1,(3.2-a)*.54);
      for(let j=1;j<=(detail?2:4);j++){
        const u=p.x+Math.sin(p.y+j)*13,v=p.y+Math.cos(p.x+j*12)*(11+a*19)+a*a*7;
        if(j===2&&i%3===0)sparkle(c,u,v,3.9,p.color);
        else circle(c,u,v,1.5,p.color);
      }
    }
    if(held){
      c.globalAlpha=1;c.translate(held.x,held.y);
      glow(c,0,0,30+charge*21,'#f790ffa4');
      arc(c,25,0,turn,'#ffffff6a',1);
      if(charge)arc(c,25,-turn/4,turn*(charge-.25),'#fff8cc',3);
      sparkle(c,0,0,11+5*charge,'#ffffff');
    }
    c.restore();
  }
}
