import {turn,colors,glow,circle,sparkle,planet,hole,sun,arc,random,spiral,type Ink} from './paint';
import {Fireworks,names} from './fireworks';
import type {Toy} from './catalog';

export type Point={x:number,y:number};
type Moving=Point & {vx:number,vy:number};
type Particle=Moving & {color:string,life:number,max:number};
type Body=Moving & {r:number,color:string,trail:Point[],orbit?:number};
const sunMass=1270000;
const clamp=(x:number,max:number)=>Math.max(-max,Math.min(x,max));
const belt=random(9);
const rocks=Array.from({length:460},()=>({a:belt()*turn,d:158+belt()*21,r:belt()**3*1.42+.2}));
function advance(b:Moving,dt:number){
  const g=sunMass/Math.max(24,Math.hypot(b.x,b.y))**3;
  b.vx-=g*b.x*dt;b.vy-=g*b.y*dt;
  b.x+=b.vx*dt;b.y+=b.vy*dt;
}
function trace(b:Body,length:number){
  const prev=b.trail.at(-1);
  if(!prev||Math.hypot(prev.x-b.x,prev.y-b.y)>1.65){
    b.trail.push({x:b.x,y:b.y});
    if(b.trail.length>length)b.trail.shift();
  }
}

export class Universe{
  w=240;h=240;
  time=0;
  position={x:0,y:0};
  target={x:0,y:0};
  bodies:Body[]=[];
  sparks:Particle[]=[];
  dust=new Fireworks();
  trails=true;
  pulse=0;
  total=48;
  finale=0;
  constructor(public mode:Toy['id']){}
  get size(){return 49+Math.sqrt(this.total-this.bodies.length)*5.8}
  get finished(){return this.mode==='black-hole'&&!this.bodies.length}
  get count(){return this.mode==='particles'?this.dust.count:this.mode==='galaxy'?this.bodies.length:this.total-this.bodies.length}
  get label(){
    if(this.mode==='black-hole')return this.finished?'星系重生':'吞噬 '+this.count+' / '+this.total;
    if(this.mode==='galaxy')return this.count+' 颗行星';
    return names[this.dust.palette];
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
    this.time=this.pulse=this.finale=0;
    this.position={x:0,y:0};
    this.target={x:0,y:0};
    this.bodies=[];this.sparks=[];
    if(this.mode==='black-hole'){
      for(let i=0;i<this.total;i++){
        const a=i*2.4,d=.44+.49*Math.sqrt(i/this.total);
        const x=Math.cos(a)*this.w*d,y=Math.sin(a)*this.h*d;
        this.bodies.push({x,y,vx:-Math.sin(a)*13,vy:Math.cos(a)*13,r:i%11===4?15:3+Math.random()**2*7,color:colors[i%6],trail:[]});
      }
    }else if(this.mode==='galaxy'){
      for(const [i,r] of [80,133,202].entries()){
        const a=[1.14,3.48,6.08][i];
        this.orbit({x:r*Math.cos(a),y:r*Math.sin(a)});
        const b=this.bodies[i];b.r=[12,21,27][i];
        b.color=[colors[2],colors[1],colors[0]][i];
        for(let j=146;j>0;j--){
          const phase=a-j*.014*Math.sqrt(170/r);
          b.trail.push({x:r*Math.cos(phase),y:r*Math.sin(phase)});
        }
      }
    }else this.dust.reset(this.w,this.h,initial);
  }
  burst(p:Point,n:number,speed:number,color:string){
    for(let i=0;i<n;i++){
      const a=Math.random()*turn,v=(.17+Math.random()*.95)*speed;
      const life=.28+Math.random()*.58;
      this.sparks.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,color,life,max:life});
    }
    if(this.sparks.length>620)this.sparks.splice(0,this.sparks.length-620);
  }
  // The orbital plane is tilted on wide screens. Project both the launch vector
  // and the moving planets through the same transform so the preview matches.
  get aspect(){return Math.min(2.25,this.w/this.h)}
  get sx(){return Math.max(1,this.aspect)}
  get sy(){return Math.min(1.42,Math.max(.89,1/this.aspect))}
  get tilt(){return this.aspect>1.4?-.15:0}
  project({x,y}:Point){
    const a=this.tilt;
    return {x:x*this.sx*Math.cos(a)-y*this.sy*Math.sin(a),y:y*this.sy*Math.cos(a)+x*this.sx*Math.sin(a)};
  }
  plane({x,y}:Point){
    const a=this.tilt;
    return {x:(x*Math.cos(a)+y*Math.sin(a))/this.sx,y:(y*Math.cos(a)-x*Math.sin(a))/this.sy};
  }
  launchVector(p:Point,end:Point){
    const dx=end.x-p.x,dy=end.y-p.y,d=Math.hypot(dx,dy);
    if(d<6){
      const radius=Math.hypot(p.x,p.y);
      const speed=Math.sqrt(sunMass/Math.max(36,radius)**3);
      return {vx:-p.y*speed,vy:p.x*speed,orbit:radius};
    }
    const scale=Math.min(1.66,218/d);
    return {vx:dx*scale,vy:dy*scale,orbit:undefined};
  }
  preview(c:Ink,from:Point,to:Point){
    const p=this.plane(from);
    const b={...p,...this.launchVector(p,this.plane(to))};
    const {x,y}=this.project({x:b.vx*.58,y:b.vy*.58});
    const a=Math.atan2(y,x);
    c.save();c.translate(from.x,from.y);
    arc(c,15,0,turn,'#aef9ef',1.5);
    planet(c,0,0,10,colors[this.bodies.length%6]);
    c.beginPath();c.moveTo(0,0);c.lineTo(x,y);
    for(const angle of [a-.5,a+.5]){c.moveTo(x,y);c.lineTo(x-13*Math.cos(angle),y-13*Math.sin(angle))}
    c.lineWidth=2;c.strokeStyle='#c7fff4';c.stroke();c.restore();
    for(let i=1;i<=900;i++){
      advance(b,1/120);
      if(Math.hypot(b.x,b.y)<40)break;
      if(i%9===0){
        const pos=this.project(b);
        c.globalAlpha=1-i/970;
        circle(c,pos.x,pos.y,2,'#e7fff6');
      }
    }
    c.globalAlpha=1;
  }
  launch(p:Point,end=p){
    const start=this.plane(p);
    if(Math.hypot(start.x,start.y)<48){this.burst(p,54,107,'#ffdf72');return}
    this.burst(p,26,72,'#addfff');
    this.orbit(start,this.plane(end));
  }
  orbit(p:Point,end=p){
    if(this.bodies.length>=36)this.bodies.shift();
    this.bodies.push({...p,...this.launchVector(p,end),r:9+Math.random()*7,color:colors[this.bodies.length%6],trail:[]});
  }
  gravity(dt:number){
    for(let i=this.bodies.length-1;i>=0;i--){
      const b=this.bodies[i],d=Math.hypot(b.x,b.y);
      if(d<39||d>Math.hypot(this.w,this.h)*1.25){
        this.bodies.splice(i,1);
        if(d<50)this.burst(this.project(b),48,134,b.color);
        continue;
      }
      advance(b,dt);
      trace(b,146);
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
        this.burst(b,18,90,b.color);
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
      trace(b,27);
    }
  }
  step(dt:number){
    this.time+=dt;
    if(this.sparks.length)this.sparks=this.sparks.filter(s=>{
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      return (s.life-=dt)>0;
    });
    if(this.mode==='galaxy')this.gravity(dt);
    if(this.mode==='particles')this.dust.step(dt);
    if(this.mode==='black-hole'){
      if(this.finished)this.finale+=dt;
      else this.feast(dt);
    }
  }
  track(c:Ink,b:Body){
    const lane=b.trail;
    c.strokeStyle=b.color;
    for(let i=0;i<lane.length;i+=10){
      const f=(i+1)/lane.length;
      c.globalAlpha=.06+f*.78;c.lineWidth=1+f*2.2;
      c.beginPath();
      for(let k=i;k<Math.min(i+11,lane.length);k++)c.lineTo(lane[k].x,lane[k].y);
      c.stroke();
    }
    c.globalAlpha=1;
  }
  system(c:Ink){
    c.save();c.rotate(this.tilt);c.scale(this.sx,this.sy);
    for(const {a,d,r} of rocks){
      const angle=a+this.time*.39;
      circle(c,d*Math.cos(angle),d*Math.sin(angle),r,'#ffedcc80');
    }
    if(this.trails){
      for(const b of this.bodies){
        if(b.orbit)arc(c,b.orbit,0,turn,b.color+'67',.85);
        this.track(c,b);
      }
    }
    c.restore();
    const ordered=[...this.bodies].sort((a,b)=>a.y-b.y);
    let lit=false;
    for(const b of ordered){
      if(!lit&&b.y>=0){sun(c,this.time);lit=true}
      const {x,y}=this.project(b);
      const r=b.r*(1+.16*Math.sin(Math.atan2(b.y,b.x)));
      planet(c,x,y,r,b.color,b.r>22);
      if(b.r>17){
        const a=b.r+this.time*1.55;
        planet(c,x+r*2.05*Math.cos(a),y+r*.94*Math.sin(a),r*.23,'#d7dcf7');
      }
    }
    if(!lit)sun(c,this.time);
  }
  vortex(c:Ink){
    const {x,y}=this.position;
    if(this.finished){
      const t=this.finale;
      if(t<.32){hole(c,x,y,this.size*(1-t/.32),this.time);return}
      const u=t-.32;
      c.save();c.translate(x*Math.exp(-u*4),y*Math.exp(-u*4));
      if(u<1.45){
        c.globalAlpha=1-u/1.45;
        glow(c,0,0,224+u*150,'#ffce7a');
        arc(c,5+u*422,0,turn,'#ffe4a4',2);
        arc(c,5+u*457,0,turn,'#ff9575',1);
      }
      c.globalAlpha=1;
      const spread=1-Math.exp(-u*4.1);
      c.save();c.rotate(-.24);c.scale(1,Math.min(.9,this.h/this.w*1.2));
      spiral(c,spread*this.w,u);c.restore();sun(c,this.time);
      c.restore();return;
    }
    if(this.pulse>0){
      c.save();c.translate(x,y);
      glow(c,0,0,this.size*5,'#ff784778');
      for(let i=0;i<3;i++){
        const f=(this.pulse/.68+i*.33)%1;
        c.globalAlpha=1-f;
        arc(c,this.size+f*280,0,turn,'#ffaa68',1.45);
      }
      c.restore();
    }
    for(const b of this.bodies){
      this.track(c,b);
      planet(c,b.x,b.y,b.r,b.color,b.r>=12);
    }
    hole(c,x,y,this.size*(1+.1*Math.sin(this.pulse*4.6)),this.time);
  }
  draw(c:Ink,held?:Point,charge=0){
    if(this.mode==='galaxy')this.system(c);
    if(this.mode==='black-hole')this.vortex(c);
    if(this.mode==='particles')this.dust.draw(c,this.h,held,charge);
    c.globalCompositeOperation='lighter';
    for(const s of this.sparks){
      const f=s.life/s.max;
      c.globalAlpha=f;
      c.strokeStyle=s.color;c.lineWidth=f*2;
      c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*.07,s.y-s.vy*.07);c.stroke();
      sparkle(c,s.x,s.y,1+f*4,s.color);
    }
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
  }
}
