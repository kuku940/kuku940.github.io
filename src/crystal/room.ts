import {type Brush,at,glow,random,spot,spark,tau,wash} from '../voyage/art';

function blur(c:Brush,x:number,y:number,r:number,color:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+'40');
  g.addColorStop(.73,color+'29');
  g.addColorStop(.86,color+'41');
  g.addColorStop(.91,color+'28');
  g.addColorStop(1,color+'00');
  spot(c,x,y,r,g);
}
function garland(c:Brush,x:number,y:number,s:number){
  at(c,x,y,s,0,()=>{
    glow(c,0,0,105,'#fe871c88');
    glow(c,0,0,62,'#ffb3408c');
    blur(c,0,0,35,'#ffc35d');
    glow(c,0,0,36,'#ffffb4a3');
    blur(c,0,0,22,'#fffaad');
  });
}
// Out-of-focus harbour lights and a lacquered table, anchored to the glass.
export function room(c:Brush,x:number,y:number,w:number,h:number){
  const seed=random(173),wide=Math.max(-x,x+w),floor=282;
  c.fillStyle=wash(c,-480,floor,['#060921','#141337','#191848','#4c3472','#9c5368']);
  c.fillRect(x,y,w,h);
  glow(c,-340,-172,360,'#2266b680');
  glow(c,0,-90,534,'#1551b3');
  glow(c,230,58,452,'#7c48bb');
  glow(c,-378,271,329,'#ec80587d');
  glow(c,393,255,350,'#f18e4c77');
  for(let i=0;i<520;i++){
    const dx=(seed()-.5)*2600,dy=seed()*1380-1100;
    const r=seed()**3;
    if(Math.abs(dx)>wide+66||dy<y-50)continue;
    glow(c,dx,dy,4+14*r,'#8cc4ff61');
    spot(c,dx,dy,1.1+r*2,seed()>.5?'#fff5db9f':'#b9ebffa3');
    if(r>.79)spark(c,dx,dy,r*6.6);
  }
  // A string of bulbs receding along the window from both sides.
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    const lift=s>0?0:107;
    for(let i=0;i<15;i++){
      const x=235+i*99,y=-177-((x-192)%780-400)**2*.00144-lift;
      if(x<wide+100)garland(c,x,y,.42+seed()*.57);
    }
    for(let i=0;i<87;i++){
      const x=125+seed()*945,dy=seed()**2*293;
      if(x>wide+95)continue;
      const hue=seed()<.7?'#ffb358':'#f06b95';
      const r=9+seed()*39;
      glow(c,x,floor-dy,r*1.4,hue+'45');
      blur(c,x,floor-dy,r,hue);
    }
    c.restore();
  }
  c.fillStyle=wash(c,floor,520,['#422248','#28183e','#18102e','#0f0c24']);
  c.fillRect(x,floor,w,Math.max(0,y+h-floor));
  glow(c,0,337,636,'#b45747ac',116);
  glow(c,-281,366,168,'#df3e6c78',38);
  glow(c,217,365,298,'#ff9d4d87',41);
  for(let j=0;j<420;j++){
    const dx=(seed()-.5)*2150,dy=285+seed()**2*376;
    spot(c,dx,dy,1+seed()**2*112,seed()>.65?'#06092824':'#f4b79510',.25+seed()*.71);
  }
  for(const s of [-1,1]){
    for(let i=0;i<58;i++){
      const a=tau*seed(),k=.37+seed()*.74,dist=276+k*145;
      const x=s*(dist+Math.cos(a)*58),y=379+Math.sin(a)*k*91;
      glow(c,x,y,16*k,'#fc984b7f',8*k);
      spot(c,x,y,k*2.7,'#ffe49cb2',1.4*k);
      if(i%13===0)spark(c,x,y,k*6);
    }
  }
  const shade=c.createRadialGradient(0,0,362,0,0,970);
  shade.addColorStop(0,'#0a092200');shade.addColorStop(1,'#04061dc9');
  c.fillStyle=shade;c.fillRect(x,y,w,h);
}
