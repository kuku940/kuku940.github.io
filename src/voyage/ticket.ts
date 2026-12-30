import {type Brush,at,edge,ivory,gold,layer,shape,spark,spot,wash} from './art';
import {type Passage} from './sky';
import {seal} from './seals';
import {expose,type Moment} from './exposure';

const paper='#fff6d9',orange='#e75439',blue='#34548e';
export const names=['风车港','萤火树','月亮灯塔'];
const faces='system-ui, "PingFang SC", sans-serif';
export const ticketWidth=1800,ticketHeight=1120;
export function scenePrint(moment:Moment){
  const photo=layer(1240,760);
  expose(photo,moment);
  return photo.canvas;
}
function pen(c:Brush,text:string,x:number,y:number,size:number,color:string,width:number,weight=800){
  c.font=weight+' '+size+'px '+faces;
  c.fillStyle=color;
  c.fillText(text,x,y,width);
}
function band(c:Brush,x:number,y:number,w:number,h:number,r:number,color:string){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function paw(c:Brush){
  for(const [x,y,r] of [[-28,-9,9],[-10,-25,10],[13,-24,10],[28,-6,9]]){
    spot(c,x,y,r,ivory,r*1.19);
  }
  shape(c,'M-20 11Q-1-20 18 8Q40 35 5 29Q1 26-7 29Q-38 34-20 11Z',ivory,'');
}
function stub(c:Brush,lights:number){
  const ink=wash(c,5,1112,['#142452','#244073','#132052']);
  c.fillStyle=ink;c.fillRect(1360,0,440,1120);
  c.save();
  c.textAlign='center';
  const lit=names.filter((_,i)=>lights&(1<<i)).length;
  pen(c,'夜 航 印 记',1575,85,42,ivory,330);
  spark(c,1425,69,12,gold);spark(c,1726,69,12,gold);
  for(let i=0;i<3;i++){
    const earned=Boolean(lights&(1<<i));
    const x=1575,y=236+i*293;
    const tilt=[-.104,.065,-.06][i];
    at(c,x,y,1.55,tilt,()=>seal(c,i as Passage,earned));
    pen(c,names[i],x,y+149,32,earned?paper:'#becee3',300,690);
    if(earned){spark(c,x-108,y+137,9,gold);spark(c,x+108,y+137,9,gold)}
    if(i<2){
      c.save();c.setLineDash([4,11]);
      c.beginPath();c.moveTo(1407,y+180);c.lineTo(1745,y+180);
      c.strokeStyle='#f5f2ff67';c.lineWidth=2.2;c.stroke();c.restore();
    }
  }
  band(c,1423,1011,304,71,35,lit===3?gold:'#456397');
  pen(c,lit===3?'全 程 点 亮':'已点亮  '+lit+' / 3',1575,1059,33,lit===3?edge:ivory,270);
  c.restore();
}
function perforate(c:Brush){
  c.save();
  c.globalCompositeOperation='destination-out';
  for(let j=0;j<30;j++){
    const y=58+j*34.6;
    for(const x of [0,1800])spot(c,x,y,8,edge,8.4);
    spot(c,1360,y,4.4,edge,5.8);
  }
  spot(c,1360,0,31,edge);spot(c,1360,1120,31,edge);
  c.restore();
}
function title(c:Brush,where:string){
  at(c,105,92,.9,-.22,()=>{
    spot(c,0,0,51,edge);
    spot(c,0,0,47,orange);
    paw(c);
  });
  pen(c,'云鲸夜航',172,117,71,edge,400,900);
  for(const [x,y,r] of [[483,79,18],[508,105,8],[523,67,6]])spark(c,x,y,r,orange);
  pen(c,'不卜宇宙游乐园',561,110,36,blue,337,720);
  band(c,992,55,315,77,38,edge);
  spark(c,1034,95,14,gold);
  c.textAlign='center';pen(c,where,1162,108,42,ivory,221);c.textAlign='left';
}
function edgeTape(c:Brush){
  for(let j=0;j<31;j++){
    at(c,41+41.6*j,26,1,0,()=>{
      shape(c,'M-13-6H11L2 6H-22Z',j%2?blue:orange,'');
    });
  }
}
export function ticket(c:Brush,photo:HTMLCanvasElement,m:Moment,day:string,message:string){
  c.canvas.width=ticketWidth;c.canvas.height=ticketHeight;
  c.lineCap=c.lineJoin='round';
  c.save();
  c.beginPath();c.roundRect(0,0,ticketWidth,ticketHeight,38);c.clip();
  c.fillStyle=wash(c,0,1120,[paper,'#ffefc8',paper]);
  c.fillRect(0,0,ticketWidth,ticketHeight);
  edgeTape(c);
  at(c,0,1068,1,0,()=>edgeTape(c));
  title(c,names[m.route]);
  band(c,53,155,1254,774,24,edge);
  c.save();
  c.beginPath();c.roundRect(60,162,1240,760,17);c.clip();
  c.drawImage(photo,60,162);
  c.restore();
  const note=message.trim()||['和云鲸一起，等风来。','有些星星，住在树上。','天亮以前，陪你回家。'][m.route];
  pen(c,note,64,1016,43,edge,890,740);
  shape(c,'M997 967V1031','', '#cdad74',3);
  c.textAlign='center';
  pen(c,day,1155,1011,39,blue,265,700);
  c.textAlign='left';
  stub(c,m.lights);
  perforate(c);
  c.restore();
}
