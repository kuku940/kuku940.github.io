import {turn,colors,glow,circle,sparkle,planet,hole} from './paint';
import type {Toy} from './catalog';

export type Point={x:number,y:number};
type Particle=Point & {vx:number,vy:number,color:string,life:number,max:number};
type Body=Point & {vx:number,vy:number,r:number,color:string,trail:Point[]};
type Ink=CanvasRenderingContext2D;
const sunMass=910000;
const palettes=[colors,['#6aeaf6','#a4baff','#f5ffff'],['#ff696d','#ffda58','#ffbdfa']];
const pick=(list:string[])=>list[Math.floor(Math.random()*list.length)];
const clamp=(x:number,max:number)=>Math.max(-max,Math.min(x,max));

export class Universe{
  w=240;h=240;
  time=0;
  position={x:0,y:0};
  target={x:0,y:0};
  bodies:Body[]=[];
  sparks:Particle[]=[];
  trails=true;
  palette=0;
  pulse=0;
  total=48;
  constructor(public mode:Toy['id']){}
  get size(){return 26+Math.sqrt(this.total-this.bodies.length)*5}
  get finished(){return this.mode==='black-hole'&&!this.bodies.length}
  get count(){return this.mode==='particles'?this.sparks.length:this.mode==='galaxy'?this.bodies.length:this.total-this.bodies.length}
  get label(){
    if(this.mode==='black-hole')return this.finished?'吃饱啦':'吞噬 '+this.count+' / '+this.total;
    if(this.mode==='galaxy')return this.count+' 颗行星';
    return ['彩虹星尘','冰蓝星尘','晚霞星尘'][this.palette];
  }
  limit({x,y}:Point,pad=8){
    return {x:clamp(x,this.w-pad),y:clamp(y,this.h-pad)};
  }
  resize(width:number,height:number){
    this.w=width;this.h=height;
    this.position=this.limit(this.position,35);
    this.target=this.limit(this.target,35);
    if(this.mode==='black-hole'){
      for(const b of this.bodies)Object.assign(b,this.limit(b,b.r));
    }
  }
  reset(initial=false){
    this.time=this.pulse=0;
    this.position={x:0,y:0};
    this.target={x:0,y:0};
    this.bodies=[];this.sparks=[];
    if(this.mode==='black-hole'){
      for(let i=0;i<this.total;i++){
        const a=i*2.4,d=.35+.59*Math.sqrt(i/this.total);
        const x=Math.cos(a)*this.w*d,y=Math.sin(a)*this.h*d;
        this.bodies.push({x,y,vx:-Math.sin(a)*13,vy:Math.cos(a)*13,r:i%9===0?12:3+Math.random()*5,color:pick(colors),trail:[]});
      }
    }else if(this.mode==='galaxy'){
      for(const [i,r] of [78,136,201].entries()){
        const a=[1.04,3.39,5.9][i];
        this.launch({x:r*Math.cos(a),y:r*Math.sin(a)});
        const b=this.bodies[i];
        b.r=[9,14,17][i];
        // Give the opening frame a partial trail, even with motion disabled.
        for(let j=120;j>0;j--){
          const phase=a-j*.012*Math.sqrt(175/r);
          b.trail.push({x:r*Math.cos(phase),y:r*Math.sin(phase)});
        }
      }
    }else if(initial){
      this.burst({x:-this.w*.42,y:-this.h*.24},115,203);
      this.burst({x:this.w*.43,y:this.h*.15},98,166);
      this.burst({x:this.w*.04,y:-this.h*.48},62,125);
      for(let i=0;i<18;i++)this.moveDust(1/60);
      for(let i=0;i<=115;i++){
        const x=(i/115-.5)*this.w*1.65;
        this.burst({x,y:74-78*Math.sin(x/94)},3,20);
        this.moveDust(.0025);
      }
    }
  }
  burst(p:Point,n=85,speed=170,color?:string){
    for(let i=0;i<n;i++){
      const a=Math.random()*turn,v=(.17+Math.random()*.95)*speed;
      const life=(Math.random()*.86+.9)*(speed<30 ? .85 : 1.25);
      this.sparks.push({...p,vx:Math.cos(a)*v,vy:Math.sin(a)*v,color:color||pick(palettes[this.palette]),life,max:life});
    }
    if(this.sparks.length>1100)this.sparks.splice(0,this.sparks.length-1100);
  }
  moveDust(dt:number){
    this.sparks=this.sparks.filter(s=>{
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      s.vx*=1-.68*dt;s.vy+=(32-.68*s.vy)*dt;
      s.life-=dt;
      return s.life>0;
    });
  }
  velocity(p:Point,end:Point){
    const dx=end.x-p.x,dy=end.y-p.y,d=Math.hypot(dx,dy);
    if(d<6){
      const speed=Math.sqrt(sunMass/Math.max(36,Math.hypot(p.x,p.y))**3);
      return {vx:-p.y*speed,vy:p.x*speed};
    }
    const scale=Math.min(1.36,215/d);
    return {vx:dx*scale,vy:dy*scale};
  }
  launch(p:Point,end=p){
    if(Math.hypot(p.x,p.y)<37){this.burst(p,26,80,'#ffdf72');return}
    if(this.bodies.length>=36)this.bodies.shift();
    this.bodies.push({...p,...this.velocity(p,end),r:6+Math.random()*6,color:colors[(this.bodies.length+1)%colors.length],trail:[]});
  }
  gravity(dt:number){
    // Symplectic Euler, in small time steps. Circular launches use v = sqrt(GM/r).
    for(let i=this.bodies.length-1;i>=0;i--){
      const b=this.bodies[i],d=Math.hypot(b.x,b.y);
      if(d<24+b.r||d>Math.hypot(this.w,this.h)*1.25){
        this.bodies.splice(i,1);
        if(d<50)this.burst({x:b.x,y:b.y},26,87,b.color);
        continue;
      }
      const g=sunMass/d**3;
      b.vx-=g*b.x*dt;b.vy-=g*b.y*dt;
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      const prev=b.trail.at(-1);
      if(!prev||Math.hypot(prev.x-b.x,prev.y-b.y)>1.9){
        b.trail.push({x:b.x,y:b.y});
        if(b.trail.length>120)b.trail.shift();
      }
    }
  }
  feast(dt:number){
    const p=this.position;
    p.x+=(this.target.x-p.x)*dt*9;
    p.y+=(this.target.y-p.y)*dt*9;
    this.pulse=Math.max(0,this.pulse-dt);
    for(let i=this.bodies.length-1;i>=0;i--){
      const b=this.bodies[i];
      const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy);
      if(d<this.size+b.r*.65){
        this.bodies.splice(i,1);
        this.burst({x:b.x,y:b.y},12,66,b.color);
        continue;
      }
      // During a burst, damp sideways momentum so distant bodies spiral in.
      const pull=this.pulse?450:Math.min(240,3300*this.size/d**2);
      const spin=this.pulse ? .06 : .25,drag=this.pulse ? 1.45 : .65;
      b.vx+=dt*((dx-spin*dy)*pull/d-b.vx*drag);
      b.vy+=dt*((dy+spin*dx)*pull/d-b.vy*drag);
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(Math.abs(b.x)>this.w-b.r)b.vx*=-.75;
      if(Math.abs(b.y)>this.h-b.r)b.vy*=-.75;
      Object.assign(b,this.limit(b,b.r));
    }
  }
  step(dt:number){
    this.time+=dt;
    if(this.sparks.length)this.moveDust(dt);
    if(this.mode==='galaxy')this.gravity(dt);
    if(this.mode==='black-hole'&&!this.finished)this.feast(dt);
  }
  draw(c:Ink){
    if(this.mode==='galaxy'){
      if(this.trails){
        c.lineWidth=1;c.strokeStyle='#a9eafa32';c.setLineDash([3,6]);
        for(const r of [78,136,201]){c.beginPath();c.arc(0,0,r,0,turn);c.stroke()}
        c.setLineDash([]);
        for(const b of this.bodies){
          c.strokeStyle=b.color;
          for(let i=0;i<b.trail.length;i+=8){
            c.globalAlpha=.06+i/b.trail.length*.76;
            c.lineWidth=1+i/b.trail.length*1.7;
            c.beginPath();
            for(const p of b.trail.slice(i,i+9))c.lineTo(p.x,p.y);
            c.stroke();
          }
        }
        c.globalAlpha=1;
      }
      glow(c,0,0,112,'#ff7d28bd');
      for(let i=0;i<24;i++){
        const a=i*turn/24+this.time*.12;
        circle(c,Math.cos(a)*23,Math.sin(a)*23,4+2*Math.sin(a*8+this.time*2),'#ff9a43');
      }
      circle(c,0,0,24,'#ffce50');circle(c,-3,-3,20,'#ffed8f');
      sparkle(c,-9,-10,9,'#fffdf4');
    }
    for(const b of this.bodies)planet(c,b.x,b.y,b.r,b.color,b.r>=12);
    if(this.mode==='black-hole'){
      const {x,y}=this.position;
      if(this.pulse>0)glow(c,x,y,this.size*6,'#ffb45a96');
      hole(c,x,y,this.size,this.time);
    }
    c.globalCompositeOperation='lighter';
    for(const s of this.sparks){
      const f=s.life/s.max;
      c.globalAlpha=Math.min(1,f*2.1);
      c.strokeStyle=s.color;c.lineWidth=f*2.5;
      c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*.15,s.y-s.vy*.15);c.stroke();
      if(s.max>1.78)sparkle(c,s.x,s.y,1+f*6,s.color);
      else circle(c,s.x,s.y,1.65*f,s.color);
    }
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
  }
}
