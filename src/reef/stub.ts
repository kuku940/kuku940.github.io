import {at,spark,spot,stroke,wash,shape,type Brush} from '../voyage/art';

const navy='#102449',sky='#a5fff3',gold='#ffcb57',paper='#fff7db';
export function motto(deep:boolean){
  return deep?'水母提着灯，陪我游过星海':'今天，和小鱼分享了一颗星';
}

export function diver(c:Brush){
  const brass=wash(c,-116,116,['#e17f39',paper,'#ffbe47','#ca6234','#ffe882']);
  // The little pilot's porthole, hinges and screws.
  spot(c,0,6,125,navy);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,'M106 -31L132 -25V34L106 38Z',brass,navy,7);
    stroke(c,'M116 -6H131M116 8H131',navy,4);
    c.restore();
  }
  shape(c,'M-21 -109V-132H20V-109',brass,navy,7);
  spot(c,0,0,119,brass);spot(c,0,0,104,navy);
  spot(c,0,0,96,wash(c,-88,76,['#142b70','#2168a6','#67e5dd']));
  for(let i=0;i<10;i++){
    const x=110*Math.sin(i*Math.PI*.2),y=110*Math.cos(i*Math.PI*.2);
    spot(c,x,y,4.3,navy);spot(c,x,y-1,2.6,paper);
  }
  // Orange cap and cream muzzle, with room inside the glass for ears.
  shape(c,'M-65 4Q-71 -30 -52 -58Q-48 -66 -40 -60L-17 -40Q0 -45 19 -39L49 -61Q57 -65 58 -51Q66 -26 61 2C93 80 -91 88 -65 4Z',
    wash(c,-60,64,['#ffa53e','#ffcd74','#fff2cd']),navy,6);
  shape(c,'M0 -8 Q-9 12 -34 16 Q-70 18 -59 38 C-31 69 48 59 57 30Q51 13 35 15Q7 10 0 -8Z',paper,'');
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,'M38 -35L50 -48L52 -25Z','#f3786f','');
    spot(c,41,19,13,'#ff8e81',8);
    spot(c,28,4,9,navy,12);spot(c,26,0,3.4,'#fff');
    stroke(c,'M0 20Q7 33 17 22M52 14L70 11M51 23L68 28',navy,3.7);
    c.restore();
  }
  spot(c,0,17,6,navy,4.8);
  shape(c,'M-48 52Q0 73 47 52L47 72Q0 93 -48 72Z','#f55d4c',navy,6);
  spark(c,3,70,10,paper);
  stroke(c,'M-76 -41Q-58 -77 -21 -84','#eaffffdd',8);
  spot(c,-79,-24,4,'white');spark(c,74,-46,16);
}

function label(c:Brush,text:string){
  c.save();
  c.beginPath();c.rect(54,111,857,145);c.clip();
  c.fillStyle=navy;
  c.textBaseline='middle';c.font='900 56px "Songti SC","Noto Serif CJK SC",serif';
  if(c.measureText(text).width<=842)c.fillText(text,67,179,842);
  else{
    const glyphs=typeof Intl.Segmenter==='function'
      ?Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(text),i=>i.segment)
      :Array.from(text);
    const mid=Math.ceil(glyphs.length/2);
    c.font='850 44px "Songti SC","Noto Serif CJK SC",serif';
    c.fillText(glyphs.slice(0,mid).join(''),67,151,842);
    c.fillText(glyphs.slice(mid).join(''),67,209,842);
  }
  c.restore();
}

function stub(c:Brush,deep:boolean,now:Date){
  c.fillStyle=wash(c,0,326,[paper,'#fffbe7','#ffe7b1']);
  c.fillRect(0,0,1280,326);
  c.save();c.setLineDash([12,12]);
  stroke(c,'M12 1H1268M937 8V321','#b27b46',3);c.restore();
  stroke(c,'M40 257H896','#b49069',2);
  const dye=deep?'#56449c':'#067278';
  c.fillStyle=dye;
  c.beginPath();c.roundRect(62,42,242,59,30);c.fill();
  c.fillStyle=paper;c.font='780 32px system-ui,sans-serif';c.textBaseline='middle';
  c.fillText('星海水族馆',100,73);
  c.fillStyle=navy;c.font='760 35px system-ui,sans-serif';
  c.fillText(deep?'水母深海':'珊瑚浅滩',341,73);
  for(const [x,r] of [[524,13],[558,7],[711,8],[883,17]])spark(c,x,71,r,'#cd7e25');
  at(c,637,68,.79,-.12,()=>{
    shape(c,'M-51 0Q-14 -42 43 -8L67 -22L63 17L43 6Q-15 40 -51 0Z',gold,navy,4);
    stroke(c,'M17 -14Q11 0 20 14M-3 -21Q-9 -4 -3 19',paper,7);
    spot(c,-28,-3,5,navy);
  });
  stroke(c,'M762 62Q774 50 786 62T811 62T836 62M762 81Q774 69 786 81T811 81T836 81',dye,5);
  c.font='720 28px system-ui,sans-serif';c.fillStyle=dye;
  c.fillText('不卜  ·  宇宙游乐园',67,288);
  const pad=(n:number)=>String(n).padStart(2,'0');
  const date=[now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())].join('.');
  c.textAlign='right';
  c.fillText(date+'      '+pad(now.getHours())+':'+pad(now.getMinutes()),886,288);
  c.textAlign='left';
  at(c,1103,156,.926,.136,()=>diver(c));
  for(const side of [0,1280])spot(c,side,1,17,navy);
  for(const y of [0,326])spot(c,937,y,15,navy);
  spark(c,979,72,14,dye);spark(c,1215,241,22,dye);
  for(const [x,y,r] of [[992,244,12],[1232,86,11],[1228,51,7],[1015,268,6]]){
    spot(c,x,y,r,dye);spot(c,x,y,r-3,paper);
  }
}

// Draw once at print resolution. Edits only replace the caption panel.
export function souvenir(out:HTMLCanvasElement,photo:HTMLCanvasElement,deep:boolean,now:Date,message:string){
  const width=1280,side=32,h=(width-2*side)*photo.height/photo.width;
  const scale=Math.min(1.66,Math.max(.925,photo.width/1216),3100/(h+379));
  out.width=Math.round(width*scale);
  out.height=Math.round((h+379)*scale);
  const c=out.getContext('2d',{alpha:false,willReadFrequently:true});
  if(!c)throw Error('No paper');
  c.lineCap=c.lineJoin='round';
  c.scale(out.width/width,out.height/(h+379));
  c.fillStyle=navy;c.fillRect(0,0,width,h+379);
  c.strokeStyle=sky;c.lineWidth=2;c.strokeRect(12,12,1256,h+21);
  c.strokeStyle=gold;c.lineWidth=5;c.strokeRect(22,22,1236,h+9);
  c.drawImage(photo,side,side,1216,h);
  for(const x of [18,1262]){
    for(const y of [18,h+25]){spot(c,x,y,12,navy);spark(c,x,y,11,gold)}
  }
  at(c,0,h+47,1,0,()=>stub(c,deep,now));
  // Reset the exact paper pixels before each caption. Avoid blending a
  // second outline over the edges of the perforation or helmet.
  const top=Math.ceil((h+154)*out.height/(h+379));
  const bottom=Math.floor((h+303)*out.height/(h+379));
  const blank=c.getImageData(0,top,out.width,bottom-top);
  function edit(text:string){
    c!.putImageData(blank,0,top);
    at(c!,0,h+47,1,0,()=>label(c!,text.trim()||motto(deep)));
  }
  edit(message);
  return edit;
}
