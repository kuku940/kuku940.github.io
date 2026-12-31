import {at,layer,shape,spot,spark,stroke,wash,type Brush} from '../voyage/art';
import {stage} from './stage.mjs';
import {theatre,type Moment} from './theatre';
import {jewel,shadow,lemon,foil,sweep} from './enamel';
import {show} from './chimes.mjs';
export {portrait} from './chimes.mjs';
import {stamp} from './control.mjs';

export const formats=[
  {name:'明信片',width:1200,height:1600},
  {name:'手机',width:1080,height:1920},
  {name:'电脑',width:1920,height:1080}
];
const color='#10234c',cream='#fff5d7';

function print(c:Brush,w:number,h:number,m:Moment){
  const scene=theatre(c,stage(w,h,1));
  try{scene.paint(m)}finally{scene.dispose()}
}

function frame(c:Brush){
  const metal=sweep(c,580,['#9f5829','#ffdb7d','#fff9d0','#edab45','#ffed94','#d18a3b']);
  shape(c,'M-600 0H600V1600H-600Z',wash(c,0,1600,['#153763',color,shadow,color]),'');
  shape(c,'M-576 25H576V1575H-576Z','',metal,5);
  shape(c,'M-566 35H566V1565H-566Z','',foil,2);
  shape(c,'M-544 1186H544V1485Q482 1485 482 1543H-482Q-482 1485-544 1485Z',cream,metal,9);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    stroke(c,'M540 1190V1524H503M548 63H517L538 82M555 1504V1546H520',foil,4);
    jewel(c,530,1532,13,false);
    spark(c,559,1557,12,lemon);
    c.restore();
  }
}

function plaque(c:Brush){
  const spun=sweep(c,370,['#cf612b','#ffcb56','#ffffbe','#e5a84d','#fff799','#ae611e']);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    shape(c,'M195 1139H509L461 1190L512 1233H256L225 1213Z',wash(c,1142,1232,['#ec7249','#ad2a32','#f68950']),shadow,5);
    stroke(c,'M284 1153H471M308 1218H470',lemon,3);
    spark(c,409,1183,19,lemon);spark(c,445,1175,8,lemon);
    c.restore();
  }
  shape(c,'M-342 1122H342Q342 1154 370 1154V1210Q342 1210 342 1242H-342Q-342 1210-370 1210V1154Q-342 1154-342 1122Z',color,spun,7);
  c.fillStyle=cream;c.font='900 52px system-ui,sans-serif';c.textAlign='center';
  c.fillText('不卜  ·  星光钟楼',0,1199,502);
  jewel(c,-304,1180,18,true);jewel(c,304,1180,18,true);
}

function dedication(c:Brush,m:Moment,message:string){
  const event=show(m.reading);
  c.save();
  c.beginPath();c.rect(-495,1255,990,164);c.clip();
  c.fillStyle=cream;c.fillRect(-495,1255,990,164);
  const note=message.trim()||(event?'把第一束星光送给你':'愿这一刻，慢一点');
  const segments=typeof Intl.Segmenter==='function'
    ?Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(note),s=>s.segment):Array.from(note);
  const font=' "Songti SC", "Noto Serif CJK SC", serif';
  c.fillStyle=color;c.font='900 64px'+font;c.textAlign='center';c.textBaseline='middle';
  if(c.measureText(note).width<=940)c.fillText(note,0,1344,945);
  else{
    const mid=Math.ceil(segments.length/2);
    c.font='850 50px'+font;
    c.fillText(segments.slice(0,mid).join(''),0,1307,955);
    c.fillText(segments.slice(mid).join(''),0,1375,955);
  }
  c.restore();
}

function postmark(c:Brush,m:Moment){
  const r=m.reading,event=show(r);
  c.textAlign='center';c.textBaseline='middle';
  c.font='750 32px system-ui,sans-serif';c.fillStyle='#634032';
  const {time}=stamp(r);
  const mark=event?(event.year-1)+'   ✦   '+event.year:
    [r.year,r.month,r.day].join('.')+'    ✦    '+time;
  c.fillText(mark,0,1468,557);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    stroke(c,'M301 1466H429M331 1477H414','#b57332',2.5);
    spark(c,458,1465,20,'#ba5b33');spot(c,430,1465,3,'#ba5b33');
    c.restore();
  }
}

export function keepsake(canvas:HTMLCanvasElement,m:Moment,index:number,note=''){
  const {width,height}=formats[index];
  const c=canvas.getContext('2d',{alpha:false});
  if(!c)throw Error('Canvas unavailable');
  if(index){print(c,width,height,m);return}
  canvas.width=width;canvas.height=height;
  const image=layer(1080,1134);
  print(image,1080,1134,m);
  at(c,600,0,1,0,()=>{
    c.lineJoin=c.lineCap='round';
    frame(c);c.drawImage(image.canvas,-540,56);
    shape(c,'M-540 56H540V1190H-540Z','',foil,7);
    plaque(c);postmark(c,m);
  });
  image.canvas.width=image.canvas.height=1;
  // An edit repaints only the paper below the ribbon. All particles,
  // strokes and folds stay frozen at the instant the shutter was pressed.
  const write=(text:string)=>at(c,600,0,1,0,()=>dedication(c,m,text));
  write(note);
  return write;
}
