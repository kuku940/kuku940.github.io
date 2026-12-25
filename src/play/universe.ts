import {celestial} from './planets';
import {evolve,previewPath,sunMass,type Orb as Body,type Kind} from './orbits';
import {turn,colors,glow,circle,sparkle,planet,hole,sun,arc,random,spiral,type Ink} from './paint';
import {Fireworks,names} from './fireworks';
import type {Toy} from './catalog';
import type {createLens} from './horizon';

export type Point={x:number,y:number};
type Moving=Point & {vx:number,vy:number};
type Particle=Moving & {color:string,life:number,max:number};
type Moment={bodies:Body[],position:Point,target:Point,time:number,pulse:number,seed:number};
const clamp=(x:number,max:number)=>Math.max(-max,Math.min(x,max));
const belt=random(9);
const rocks=Array.from({length:460},()=>({a:belt()*turn,d:158+belt()*21,r:belt()**3*1.42+.2}));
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
  kind:Kind='ocean';
  view=0;
  detail=0;
  mergers=0;
  impacts:(Point & {age:number,color:string})[]=[];
  predicted:Point[]=[];
  aimKey='';
  pulse=0;
  total=48;
  finale=0;
  seed=0;
  originSeed?:number;
  history:Moment[]=[];
  lens?:ReturnType<typeof createLens>;
  remember(){
    if(this.history.length>=180)this.history.shift();
    this.history.push({
      time:this.time,pulse:this.pulse,seed:this.seed,
      position:{...this.position},target:{...this.target},
      bodies:this.bodies.map(b=>({...b,trail:b.trail.slice()}))
    });
  }
  restore(index:number){
    const frame=this.history[index];
    this.time=frame.time;this.pulse=frame.pulse;this.seed=frame.seed;
    this.position=this.limit(frame.position,22);
    this.target=this.limit(frame.target,22);
    this.bodies=frame.bodies.map(b=>({...b,...this.limit(b,b.r),trail:b.trail.slice()}));
    this.finale=0;this.sparks=[];
  }
  constructor(public mode:Toy['id']){}
  get size(){return 49+Math.sqrt(this.total-this.bodies.length)*5.8}
  get finished(){return this.mode==='black-hole'&&!this.bodies.length}
  get count(){return this.mode==='particles'?this.dust.count:this.mode==='galaxy'?this.bodies.length:this.total-this.bodies.length}
  get label(){
    if(this.mode==='black-hole')return this.finished?'星系重生':'吞噬 '+this.count+' / '+this.total;
    if(this.mode==='galaxy')return (this.originSeed===undefined?'':'星系 '+this.originSeed+' · ')+this.count+' 颗天体';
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
    this.time=this.pulse=this.finale=this.seed=0;
    this.history=[];this.impacts=[];this.mergers=0;this.aimKey='';
    this.position={x:0,y:0};
    this.target={x:0,y:0};
    this.bodies=[];this.sparks=[];
    if(this.mode==='black-hole'){
      for(let i=0;i<this.total;i++){
        const a=i*2.4,d=.44+.49*Math.sqrt(i/this.total);
        const x=Math.cos(a)*this.w*d,y=Math.sin(a)*this.h*d;
        this.bodies.push({x,y,vx:-Math.sin(a)*13,vy:Math.cos(a)*13,r:i%11===4?15:3+Math.random()**2*7,color:colors[i%6],trail:[]});
      }
      this.remember();
    }else if(this.mode==='galaxy'){
      for(const [i,r] of [80,133,190].entries()){
        const a=[1.14,3.48,6.08][i]+(this.originSeed??0);
        this.orbit({x:r*Math.cos(a),y:r*Math.sin(a)});
        const b=this.bodies[i];b.r=[12,21,27][i];
        b.kind=i===2?'rings':'ocean';b.mass=[20,84,143][i];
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
  get sx(){return Math.max(1,this.aspect)*(1-this.view)+this.view}
  get sy(){return Math.min(1.42,Math.max(.89,1/this.aspect))*(1-this.view)+this.view}
  get tilt(){return (this.aspect>1.4?-.15:0)*(1-this.view)}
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
    const b=this.makeBody(p,this.plane(to));
    const key=[from.x,from.y,to.x,to.y,this.kind,this.view,this.w,this.h].join(',');
    if(this.aimKey!==key){
      this.aimKey=key;this.predicted=previewPath(this.bodies,{...b},this.edge,this.detail>0||this.bodies.length>=10);
    }
    const {x,y}=this.project({x:b.vx*.58,y:b.vy*.58});
    const a=Math.atan2(y,x);
    c.save();c.translate(from.x,from.y);
    arc(c,15,0,turn,'#aef9ef',1.5);
    celestial(c,b,0,0,b.r*.73,this.time);
    c.beginPath();c.moveTo(0,0);c.lineTo(x,y);
    for(const angle of [a-.5,a+.5]){c.moveTo(x,y);c.lineTo(x-13*Math.cos(angle),y-13*Math.sin(angle))}
    c.lineWidth=2;c.strokeStyle='#c7fff4';c.stroke();c.restore();
    this.predicted.forEach((point,i)=>{
      const pos=this.project(point);
      c.globalAlpha=1-i/100;
      circle(c,pos.x,pos.y,2.15,'#e7fff6');
    });
    c.globalAlpha=1;
  }
  get edge(){return Math.hypot(this.w,this.h)*1.25}
  makeBody(p:Point,end:Point):Body{
    const spec={
      ocean:{color:'#168dee',mass:31,r:14},
      rings:{color:'#ffba5a',mass:147,r:24},
      comet:{color:'#89fdff',mass:.7,r:5}
    }[this.kind];
    return {...p,...this.launchVector(p,end),...spec,kind:this.kind,trail:[]};
  }
  launch(p:Point,end=p){
    const start=this.plane(p);
    if(Math.hypot(start.x,start.y)<48){this.burst(p,54,107,'#ffdf72');return}
    this.burst(p,26,72,'#addfff');
    this.orbit(start,this.plane(end));
  }
  orbit(p:Point,end=p){
    if(this.bodies.length>=36)this.bodies.shift();
    this.bodies.push(this.makeBody(p,end));
  }
  gravity(dt:number){
    this.impacts=this.impacts.filter(i=>(i.age+=dt)<.86);
    evolve(this.bodies,dt,this.edge,(at,color,merged)=>{
      if(merged)this.mergers++;
      this.impacts.push({x:at.x,y:at.y,color,age:0});
      this.burst(this.project(at),merged?74:48,135,color);
    });
    for(const b of this.bodies)trace(b,146);
  }
  feast(dt:number){
    if(this.time-this.history.at(-1)!.time>=.05)this.remember();
    const p=this.position;
    p.x+=(this.target.x-p.x)*dt*9;
    p.y+=(this.target.y-p.y)*dt*9;
    this.pulse=Math.max(0,this.pulse-dt);
    for(let i=this.bodies.length-1;i>=0;i--){
      const b=this.bodies[i];
      const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy);
      if(d<this.size+b.r*.65){
        this.seed=(this.seed*31+colors.indexOf(b.color)*17+i+1)%65521;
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
    if(this.originSeed!==undefined){
      c.save();
      c.globalAlpha=.42;
      c.rotate(-.24);c.scale(1,Math.min(.9,this.h/this.w*1.2));
      spiral(c,this.w,1+this.time*.14,this.originSeed);
      c.restore();
    }
    c.save();c.rotate(this.tilt);c.scale(this.sx,this.sy);
    for(const {a,d,r} of rocks){
      const angle=a+this.time*.39;
      circle(c,d*Math.cos(angle),d*Math.sin(angle),r,'#ffedcc80');
    }
    if(this.trails){
      for(const b of this.bodies){
        if(b.orbit)arc(c,b.orbit,0,turn,b.color+'45',.85);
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
      celestial(c,b,x,y,r,this.time);
    }
    for(const shock of this.impacts){
      const {x,y}=this.project(shock);
      c.save();c.translate(x,y);c.globalAlpha=1-shock.age/.86;
      glow(c,0,0,72,shock.color);arc(c,shock.age*86,0,turn,'#fff2ca',1.3);
      c.restore();
    }
    if(!lit)sun(c,this.time);
    const labels:{x:number,y:number,w:number}[]=[];
    for(const b of ordered){
      if(!b.name)continue;
      const pos=this.project(b);
      if(Math.abs(pos.x)>this.w||Math.abs(pos.y)>this.h)continue;
      c.save();c.font='bold 16px system-ui,sans-serif';c.textAlign='center';
      const w=Math.min(c.measureText(b.name).width,144)/2+11;
      const x=clamp(pos.x,this.w-w-6);
      let y=pos.y-b.r-20;
      if(y<-this.h+20)y=pos.y+b.r+20;
      while(labels.some(l=>Math.abs(l.x-x)<l.w+w&&Math.abs(l.y-y)<28))y+=29;
      if(y<this.h-14){
        labels.push({x,y,w});
        c.fillStyle='#071536df';c.beginPath();c.roundRect(x-w,y-13,w*2,26,13);c.fill();
        c.strokeStyle='#90eee099';c.lineWidth=1;c.stroke();
        c.fillStyle='#faffee';c.fillText(b.name,x,y+5,144);
      }
      c.restore();
    }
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
      spiral(c,spread*this.w,u,this.seed);c.restore();sun(c,this.time);
      c.restore();return;
    }
    const strength=Math.sin(this.pulse*4.6);
    const r=this.size*(1+.1*strength);
    const angle=.27+.08*Math.sin(this.time*.52)+.09*(this.target.y-y)/this.h;
    if(!this.lens?.draw(c,x,y,r,this.time,strength,angle,this.detail))hole(c,x,y,r,this.time);
    if(this.pulse>0){
      c.save();c.translate(x,y);
      glow(c,0,0,this.size*5,'#ff78471c');
      for(let i=0;i<3;i++){
        const f=(this.pulse/.68+i*.33)%1;
        c.globalAlpha=1-f;
        arc(c,this.size+f*280,0,turn,'#ffaa68',1.45);
      }
      c.restore();
    }
    for(const b of this.bodies){
      this.track(c,b);
      const dx=b.x-x,dy=b.y-y;
      const stretch=Math.max(0,1.9-Math.hypot(dx,dy)/r);
      if(stretch>0){
        c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(dy,dx));
        c.scale(1+stretch*1.8,1-stretch*.73);
        planet(c,0,0,b.r,b.color,b.r>=12);c.restore();
      }else planet(c,b.x,b.y,b.r,b.color,b.r>=12);
    }
  }
  draw(c:Ink,held?:Point,charge=0){
    if(this.mode==='galaxy')this.system(c);
    if(this.mode==='black-hole')this.vortex(c);
    if(this.mode==='particles')this.dust.draw(c,this.h,held,charge,this.detail);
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
