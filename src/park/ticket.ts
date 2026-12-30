// Draw only local artwork from the chart. Never put the visitor's text into markup.
async function picture(svg:SVGElement,w:number,h:number){
  const copy=svg.cloneNode(true) as SVGElement;
  copy.setAttribute('width',String(w));
  copy.setAttribute('height',String(h));
  copy.removeAttribute('style');
  copy.removeAttribute('hidden');
  const img=new Image();
  const xml=new XMLSerializer().serializeToString(copy);
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
  await img.decode();
  return img;
}

export async function printPass(canvas:HTMLCanvasElement,stops:HTMLAnchorElement[],pilot:SVGElement){
  const [ship,...art]=await Promise.all([picture(pilot,360,336),...stops.map(el=>picture(el.querySelector('svg')!,360,260))]);
  const c=canvas.getContext('2d');
  if(!c)throw Error('canvas');
  const day=new Date();
  const date=[day.getFullYear(),day.getMonth()+1,day.getDate()].map(n=>String(n).padStart(2,'0')).join('.');
  const count=stops.filter(el=>el.hasAttribute('data-visited')).length;
  const navy='#122449',cream='#fff7dd',red='#c6422e';
  const paper=document.createElement('canvas');
  paper.width=canvas.width=1080;paper.height=canvas.height=1440;
  const ctx=paper.getContext('2d')!;
  const text=(s:string,x:number,y:number,size:number,color=navy,align:CanvasTextAlign='left',weight=800)=>{
    ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Avenir Next",system-ui,sans-serif';ctx.textAlign=align;ctx.fillText(s,x,y);
  };
  const box=(x:number,y:number,w:number,h:number,r:number,fill:string)=>{
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
  };
  ctx.fillStyle=navy;ctx.fillRect(0,0,1080,1440);
  box(24,24,1032,1392,48,cream);
  ctx.save();ctx.clip();
  const dusk=ctx.createLinearGradient(0,20,1080,310);
  dusk.addColorStop(0,'#16376c');dusk.addColorStop(.7,'#312c69');dusk.addColorStop(1,'#a65b94');
  ctx.fillStyle=dusk;ctx.fillRect(24,24,1032,260);
  for(let i=0;i<220;i++){
    const x=24+(i*157%1031),y=27+(i*i*73%249);
    ctx.fillStyle=i%4?'#fff8cf85':'#ffd55c';
    ctx.beginPath();ctx.arc(x,y,i%5===0?3:1.6,0,Math.PI*2);ctx.fill();
  }
  ctx.strokeStyle='#ffda6c';ctx.lineWidth=3;ctx.setLineDash([6,12]);
  ctx.beginPath();ctx.moveTo(450,210);ctx.bezierCurveTo(716,300,789,38,650,112);ctx.bezierCurveTo(531,175,760,251,920,112);ctx.stroke();
  ctx.translate(863,156);ctx.rotate(-.19);ctx.drawImage(ship,-119,-111,238,222);ctx.restore();
  text('不 卜   ✦   宇 宙 游 乐 园',85,110,32,'#ffdb68');
  text('星际纪念票',77,222,84,cream);
  text('旅客',82,370,33,'#855536');
  text(date,995,370,37,navy,'right');
  const palette=['#77c9e2','#ffc46c','#6ed5b3','#c3a7f6','#7ea1ff','#f39c91','#faac67','#88d8dc','#9483db'];
  stops.forEach((el,i)=>{
    const x=219+i%3*321,y=549+Math.floor(i/3)*268;
    ctx.save();ctx.translate(x,y);ctx.rotate([-.044,.035,-.025,.025,-.04,.045,-.035,.03,-.03][i]);
    box(-138,-115,276,230,9,palette[i]);
    ctx.lineWidth=12;ctx.strokeStyle=cream;ctx.setLineDash([1,16]);ctx.lineCap='round';ctx.stroke();ctx.setLineDash([]);
    box(-121,-98,242,150,6,['#214171','#623f61','#24606f','#603f7d','#264367','#3d2c65','#684378','#204574','#211b52'][i]);
    for(let j=0;j<32;j++){
      const u=-114+(j*71%227),v=-90+((j*j*53+i*11)%133);
      ctx.fillStyle='#fff2b7';ctx.fillRect(u,v,j%3?2:4,j%3?2:4);
    }
    ctx.drawImage(art[i],-97,-93,194,140);
    text(el.querySelector('b')!.textContent!,0,92,31,navy,'center');
    if(el.hasAttribute('data-visited')){
      ctx.translate(98,-79);ctx.rotate(-.33);ctx.strokeStyle=red;ctx.lineWidth=5;
      ctx.beginPath();ctx.arc(0,0,42,0,Math.PI*2);ctx.fillStyle=cream;ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.arc(0,0,34,0,Math.PI*2);ctx.lineWidth=2;ctx.stroke();
      ctx.beginPath();ctx.moveTo(-17,-1);ctx.lineTo(-4,13);ctx.lineTo(18,-15);ctx.lineWidth=9;ctx.stroke();
    }
    ctx.restore();
  });
  ctx.strokeStyle='#bda481';ctx.lineWidth=3;ctx.setLineDash([12,10]);
  ctx.beginPath();ctx.moveTo(24,1245);ctx.lineTo(1056,1245);ctx.stroke();ctx.setLineDash([]);
  for(const x of [24,1056]){
    ctx.beginPath();ctx.arc(x,1245,31,0,Math.PI*2);ctx.fillStyle=navy;ctx.fill();
  }
  text(count===9?'九站都到过啦！':count?'已到访  '+count+' / 9  站':'下一站，由你来选',82,1327,43,red);
  text('kuku940.github.io/map/',84,1376,28,navy,'left',600);
  for(let i=0;i<9;i++){
    const x=564+i*50;
    ctx.beginPath();ctx.arc(x,1332,17,0,Math.PI*2);
    ctx.lineWidth=3;ctx.strokeStyle=navy;ctx.stroke();
    if(stops[i].hasAttribute('data-visited')){
      ctx.fillStyle=navy;ctx.fill();text('✦',x,1342,26,'#ffda65','center');
    }
  }
  return (name:string)=>{
    c.drawImage(paper,0,0);
    c.font='800 42px system-ui,sans-serif';c.fillStyle=navy;
    c.fillText(name.trim()||'星际旅人',182,372,488);
  };
}
