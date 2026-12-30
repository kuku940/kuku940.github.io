import {type Brush,type Pigment,at,glow,shape,spot,spark,tau,wash} from '../voyage/art';

// The front lip cuts into the glass, so the plinth has two drawing passes.
const umber='#392139';
function brass(c:Brush,r=268){
  const g=c.createLinearGradient(-r,0,r,0);
  for(const [x,col] of [
    [0,'#663040'],[.035,'#eb9c58'],[.081,'#fff2a8'],[.116,'#ffc266'],
    [.19,'#a34131'],[.33,'#ef9650'],[.44,'#ffc86b'],[.55,'#ffe596'],
    [.72,'#db7a38'],[.83,'#903636'],[.92,'#de7942'],[.97,'#ffd497'],[1,'#6b3740']
  ] as const)g.addColorStop(x,col);
  return g;
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:Pigment,line:Pigment,w:number){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
  if(color){c.fillStyle=color;c.fill()}
  if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke()}
}
export function support(c:Brush){
  glow(c,0,376,394,'#0d041bb8',74);
  for(const sign of [-1,1]){
    at(c,sign*165,369,1,-sign*.06,()=>{
      shape(c,'M-22-15L-17 9Q-14 26 0 27Q17 27 21 9L26-16Z',brass(c,27),umber,3);
      shape(c,'M-18 7Q0 19 20 9','',umber,2.2);
    });
  }
  const gold=brass(c);
  shape(c,'M-270 319L-270 346C-260 426 260 426 270 346V319Z',gold,umber,4);
  oval(c,0,321,270,60,gold,umber,3);
  shape(c,'M-264 336C-224 405 228 405 264 336','',umber,2.8);
  shape(c,'M-265 343C-223 410 224 410 265 343','',gold,3.5);
  shape(c,'M-255 344C-217 401 201 402 254 344','',umber,2.1);
  shape(c,'M-251 353Q-220 375-152 383M148 384Q212 377 240 364','', '#ffe3a3',2.3);
  const wood=wash(c,244,376,['#161129','#483966','#28294f','#1e1e40','#100e25']);
  shape(c,'M-237 225H237L249 318C227 389-225 389-249 318Z',wood,umber,3);
  shape(c,'M-245 318C-222 385 221 386 245 318','',gold,5);
  shape(c,'M-236 311C-191 370 192 370 236 311','', '#ed994c',1.8);
  shape(c,'M-226 251L-231 307Q-216 321-181 331L-171 272Z','#70c6ff32','');
  shape(c,'M226 248L232 305Q221 321 213 318L206 259Z','#e288764f','');
  oval(c,0,220,254,55,brass(c,254),umber,3);
  oval(c,0,218,241,47,umber,'#fff1a9',3);
  oval(c,0,221,231,41,'#396581','#ba6036',3);
}
function badge(c:Brush){
  spot(c,0,5,46,'#0a092979');
  oval(c,0,0,45,45,wash(c,-46,46,['#ffcc72','#fff0a7','#ffc05d','#9b3a33','#f89c42']),umber,2.5);
  oval(c,0,0,37.5,37.5,wash(c,-40,40,['#271741','#193362','#26668e','#5fc2ce']),'#81372f',3);
  oval(c,0,0,34.5,34.5,'','#ffce7d',1.3);
  const face='M-21 0L-20-17Q-20-22-16-20L-7-13Q0-15 7-13L16-20Q20-22 20-17L21 0C24 27-24 27-21 0Z';
  shape(c,face,wash(c,-14,18,['#fffbd8','#ffcd61','#ee8641']),umber,2.5);
  shape(c,'M-9-1v5M9-1v5M-3 6Q0 10 3 6','',umber,3.2);
  shape(c,'M-19-4l4 2M19-4l-4 2M-4-12l1 3M4-12l-1 3','','#bf552e',2.6);
  spark(c,0,-24,4);
  shape(c,'M-37-16Q-28-36-8-39M26 31Q38 22 39 13','', '#fff5c5',2.3);
  spot(c,-23,-27,3,'#fffcda');
}
export function rim(c:Brush){
  const metal=brass(c,255);
  shape(c,'M-254 220C-240 295 240 295 254 220L254 238C242 315-241 315-254 238Z',metal,umber,3.5);
  shape(c,'M-242 219C-215 282 216 282 242 219','',metal,8);
  shape(c,'M-250 220C-224 288 225 289 250 220','', '#ffe199',3.2);
  shape(c,'M-252 236C-226 307 226 307 252 236','', '#ad4c30',2.2);
  shape(c,'M-237 259C-200 320 200 320 237 259','',metal,4);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    for(let i=0;i<26;i++){
      const a=(i+.35)/26*1.36;
      spot(c,240*Math.sin(a),242+56*Math.cos(a),1.6*Math.cos(a)+.65,'#ffe193',1.85);
    }
    for(const x of [68,138,199]){
      const y=267+61*Math.sqrt(1-(x/248)**2);
      at(c,x,y,1,-.0013*x,()=>{
        spark(c,0,0,9,'#ffd77e');spot(c,-15,0,2.4,'#ffc374');spot(c,15,0,2.4,'#fb9e57');
      });
    }
    shape(c,'M84 312Q98 304 111 311Q117 320 111 323Q104 327 103 321M85 333Q99 340 116 334M168 303q11-2 12-11q2 13-10 21q-9 0-13-8Z','','#ffba5a',2);
    c.restore();
  }
  glow(c,0,297,121,'#ffc84351',49);
  at(c,0,325,1,0,()=>badge(c));
  glow(c,-193,255,58,'#ffe78a82',18);
  spark(c,-195,254,13,'#fff6bb');
}
