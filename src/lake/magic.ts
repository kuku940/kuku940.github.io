import {at,glow,ink,origin,random,shore,spark,spot,stroke,tau,wash,type Brush} from './brush';
import {pigments,type Artwork} from './pigments';
import {leviathan} from '../surprises/leviathan';

type Pattern={name:string;lines:number[][][];work?:Artwork};
const constellations:Pattern[]=[
  {name:'猫咪座',lines:[
    [[-131,-28],[-125,-117],[-75,-78],[6,-90],[70,-76],[132,-116],[126,-26],[156,29],[103,92],[14,119],[-84,104],[-157,36],[-131,-28]],
    [[-78,1],[-52,14],[-37,1]],[[36,1],[53,14],[80,0]],[[-14,42],[0,50],[14,42]]
  ]},
  {name:'纸飞机座',lines:[
    [[-175,-38],[-64,-56],[63,-73],[164,-91],[124,17],[85,119],[21,69],[-37,23],[-86,88],[-91,-6],[-175,-38]],
    [[-91,-6],[9,-35],[164,-91],[-37,23]]
  ]},
  {name:'帆船座',lines:[
    [[-144,64],[-38,57],[80,53],[144,40],[82,116],[-76,118],[-144,64]],
    [[-22,60],[-32,-20],[-42,-120],[47,-44],[102,26],[4,36],[-42,-120]],
    [[-51,-72],[-124,36],[-45,36],[-51,-72]]
  ]}
];
type Moment={x:number;start:number};
type StarMap={position:number;start:number;pattern:number};
type Lamp=Moment&{y:number;phase:number;size:number;speed:number};
type Touch=Moment&{y:number};
const clamp=(n:number)=>Math.max(0,Math.min(1,n));

function chart(c:Brush,m:StarMap,center:number,w:number,h:number,t:number,item:typeof constellations[number]){
  const elapsed=t-m.start;
  const points=item.lines.reduce((sum,l)=>sum+l.length,0);
  let advance=clamp(elapsed/2.2)*points;
  // Keep the uppermost star clear of the toolbar on wide, short screens.
  const own=item.work;
  const thread=own?pigments[own.ink].thread:'#fff8bd';
  const light=own?pigments[own.ink].light:'#77f7ff';
  const compact=w>h*1.25;
  const y=compact?450-h*.19:231;
  const size=Math.min(1,w/435,compact?h/965:1);
  const brightness=own?Math.min(1,Math.sqrt(22/points)):1;
  at(c,center,y,size,own?0:-.09,()=>{
    glow(c,0,0,304,'#05133edf');
    glow(c,0,0,222,'#16194de0');
    for(const line of item.lines){
      if(advance<=0)break;
      const progress=advance;
      advance-=line.length;
      // Never move to a future segment. Even a zero-length interpolation
      // would connect the pen to the start of that future segment.
      if(progress>1&&line.length>1){
        c.lineJoin='round';
        c.beginPath();
        c.moveTo(line[0][0],line[0][1]);
        let tipX=0,tipY=0;
        for(let i=1;i<line.length&&i<progress;i++){
          const [x,y]=line[i],[a,b]=line[i-1],r=clamp(progress-i);
          tipX=a+(x-a)*r;tipY=b+(y-b)*r;
          c.lineTo(tipX,tipY);
        }
        c.lineWidth=6;c.strokeStyle=own?light+'35':'#4dcdff35';c.stroke();
        c.lineWidth=1.8;c.strokeStyle=thread;c.stroke();
        if(progress<line.length){
          glow(c,tipX,tipY,32,light+'cc');
          spark(c,tipX,tipY,9);
          spot(c,tipX,tipY,3,'#fff');
        }
      }
      for(let i=0;i<line.length&&i<progress;i++){
        const r=i?clamp((progress-i-.65)/.35):clamp(progress);
        if(!r)break;
        const [x,y]=line[i];
        glow(c,x,y,27*brightness,light+'aa');
        spark(c,x,y,(9+1.7*Math.sin(t*3+x))*r*brightness);
        spot(c,x,y,3*r,'#fffad6');
      }
    }
    if(own?.name&&elapsed>1.8){
      c.globalAlpha=clamp((elapsed-1.8)*2);
      c.font='700 18px system-ui';c.textAlign='center';c.textBaseline='middle';
      const w=Math.min(236,c.measureText(own.name).width)+60;
      c.beginPath();c.roundRect(-w/2,135,w,33,17);c.fillStyle='#0d153fcc';c.fill();
      c.strokeStyle=thread+'bb';c.lineWidth=1;c.stroke();
      c.fillStyle='#fffbdb';c.fillText(own.name,0,151,236);
      for(const side of [-1,1])spark(c,side*(w/2-15),151,5,thread);
    }
  });
}

function lamp(c:Brush,l:Lamp,t:number){
  const age=t-l.start;
  const float=Math.max(0,age-.15);
  const drift=Math.sin(float*.85+l.phase);
  const x=l.x+float*6+drift*(12+float*1.3);
  const y=l.y-l.speed*float*(1-.48*Math.exp(-float))+Math.cos(float*1.65+l.phase)*5;
  if(y< -75)return;
  const size=l.size*(.56+.44*Math.exp(-age*.11))*clamp(age*2+.1);
  // Only the glow reaches the water at an oblique angle.
  if(y<shore&&y>shore-243){
    const depth=(shore-y)*.5;
    glow(c,x,shore+depth*1.12,33*size,'#ff9e3c88',26+depth*.52);
    for(let i=0;i<14;i++){
      const a=i*9.2-t*2.15;
      c.fillStyle=i%4?'#ffcc635c':'#ffdb87a8';
      c.fillRect(x+Math.sin(a)*6,shore+depth+(i-7)*3,13*size+4*Math.cos(a),1.8);
    }
  }
  at(c,x,y,size,.065*drift,()=>{
    glow(c,0,0,74+Math.sin(t*4)*5,'#ff882985');
    ink(c,'M-14 22Q-24 1 -19 -19Q-15 -27 0 -26Q16 -27 20 -18Q24 -2 13 22Z',wash(c,-26,22,['#ff6553','#ffac3d','#ffcc53','#fff3ad']));
    ink(c,'M-12 20Q-21 -14 -11 -24Q-2 -27 2 -24Q-6 -2 -3 21Z','#ffeca159');
    stroke(c,'M-18 -18Q-2 -23 19 -17M-13 20Q0 24 12 20','#ffa432',2);
    spot(c,0,22,12,'#ff9741',3);
    spot(c,0,19,4,'#ffffcd',7);
    glow(c,0,13,18,'#ffffa7c4');
    spark(c,2,-6,7,'#fff5c5');
    stroke(c,'M0 25Q-3 33 2 36','#fa8a47',1.7);
    spot(c,1,37,2.7,'#ffd768');
  });
}

function whale(c:Brush,m:Moment,w:number,t:number){
  const age=t-m.start;
  const p=clamp(age/16),rise=Math.sin(p*Math.PI);
  const size=Math.min(1.08,w/816);
  const x=m.x+(p-.5)*Math.min(w*1.03,1080);
  const y=448-246*rise+Math.sin(age*.87)*14;
  const angle=(p-.5)*1.24;
  c.save();
  c.globalAlpha=clamp(6*p)*clamp(5*(1-p));
  // Hang in the high sky between the ascent and the dive.
  const scale=size*(.37+.63*rise);
  at(c,x,y,scale,angle,()=>{
    glow(c,0,0,466,'#097af6b6',219);
    for(let i=0;i<38;i++){
      const x=-244-i*10;
      spark(c,x,Math.sin(i*.51+t)*58+i*1.7,2+i%6,i%3?'#93f7ff':'#fff5d2');
    }
    leviathan(c,age,w>700);
  });
  if(age<3||age>13){
    const u=age<3?age:16-age;
    glow(c,x,shore+23,157,'#7ffaff77',35);
    for(let i=0;i<3;i++){
      c.beginPath();c.ellipse(x,shore+23,(u+1)*29+26*i,7+4*i,0,0,tau);c.strokeStyle='#ffefe3a3';c.lineWidth=1.6;c.stroke();
    }
  }
  c.restore();
}

export class Magic {
  private map?:StarMap;
  private charts=constellations.slice();
  hang(work:Artwork,t:number,paused:boolean){
    this.charts[constellations.length]={name:work.name||'我的星座',lines:work.lines,work};
    this.map={position:-1,start:t-(paused?3:0),pattern:constellations.length};
  }
  private lamps:Lamp[]=[];
  private visitor?:Moment;
  private touches:Touch[]=[];
  private batch=0;

  label(index:number,t:number){
    if(index===0)return !this.map?'点亮星座':this.map.pattern===this.charts.length-1?'收起星图':'换个星座';
    if(index===1)return '放飞星灯';
    return this.visitor&&t-this.visitor.start<16?'告别星鲸':'唤来星鲸';
  }

  act(index:number,x:number,w:number,t:number,paused:boolean,position=-1){
    if(index===0){
      const pattern=(this.map?.pattern??-1)+1;
      if(pattern===this.charts.length){
        this.map=undefined;
        return '已收起星图';
      }
      this.map={position,start:t-(paused?3:0),pattern};
      return '点亮了'+this.charts[pattern].name;
    }
    if(index===1){
      const rand=random(++this.batch*81);
      if(paused)this.lamps=[];
      for(let i=0;i<14;i++){
        const size=i===0?1.18:.23+.57*rand();
        const age=paused?2+rand()*8:rand()*.7;
        const speed=29+rand()*16;
        this.lamps.push({
          x:x+(rand()-.5)*Math.min(w*.8,940)-(paused?age*6:0),
          y:597-76*rand(),phase:rand()*tau,start:t-age,size,speed
        });
      }
      this.lamps=this.lamps.slice(-42);
      return '一群星灯从湖边升起来了';
    }
    if(this.visitor&&t-this.visitor.start<16){
      this.visitor=undefined;
      return '星鲸游远了';
    }
    this.visitor={x,start:t-(paused?8:0)};
    return '灯塔唤来了一头星鲸';
  }

  touch(x:number,y:number,t:number,paused:boolean){
    this.touches.push({x,y,start:t-(paused?.7:0)});
    this.touches=this.touches.slice(-8);
  }

  paint(c:Brush,x:number,w:number,t:number,h:number,reach:number){
    if(this.map){
      // Anchor a hand-drawn pattern to the lookout after the device rotates.
      const center=origin+this.map.position*reach;
      if(Math.abs(center-x)<w/2+280)chart(c,this.map,center,w,h,t,this.charts[this.map.pattern]);
    }
    if(this.visitor&&t-this.visitor.start<16&&Math.abs(this.visitor.x-x)<w/2+600)whale(c,this.visitor,w,t);
    for(const l of this.lamps){
      if(t-l.start<24&&Math.abs(l.x-x)<w/2+240)lamp(c,l,t);
    }
    for(const tap of this.touches){
      const age=t-tap.start;
      if(age>2.3)continue;
      c.save();c.globalAlpha=clamp(1-age/2.3);
      if(tap.y>shore){
        for(let i=0;i<3;i++){
          const r=age*54+2-i*15;
          if(r<1)continue;
          c.beginPath();c.ellipse(tap.x,tap.y,r,r*.29,0,0,tau);c.strokeStyle='#cafaff';c.lineWidth=2;c.stroke();
        }
      }else{
        for(let i=0;i<11;i++){
          const a=i*2.4,d=Math.sqrt(age)*10*(i%5+2);
          spark(c,tap.x+Math.cos(a)*d,tap.y+Math.sin(a)*d,6-age*2,i%3?'#fff4a6':'#a1ffff');
        }
      }
      c.restore();
    }
  }
}
