// Each panel in the broadcast sheet is also the illustration for a keepsake.
const art=new Image();
art.src='/post/on-air.webp';
const ink='#15234a',paper='#fff3d4';
function write(c,text,x,y,width,lineHeight){
  let line='';
  for(const ch of text){
    if(c.measureText(line+ch).width>width&&!/[，。！？」、]/.test(ch)){
      c.fillText(line,x,y);
      y+=lineHeight;
      line='';
    }
    line+=ch;
  }
  c.fillText(line,x,y);
}
export async function postcard(panel,station,title,message){
  await art.decode();
  const canvas=document.createElement('canvas');
  canvas.width=1200;canvas.height=800;
  const c=canvas.getContext('2d');
  c.fillStyle=ink;c.fillRect(0,0,1200,800);
  c.save();
  c.beginPath();c.roundRect(22,22,1156,756,32);c.clip();
  c.fillStyle=paper;c.fillRect(0,0,1200,800);
  for(let i=-800;i<1200;i+=82){
    for(const [color,offset] of [['#ec6651',0],['#415f9a',41]]){
      c.fillStyle=color;
      for(const y of [22,758]){
        c.beginPath();c.moveTo(i+offset,y);c.lineTo(i+offset+20,y);
        c.lineTo(i+offset+39,y+20);c.lineTo(i+offset+19,y+20);c.fill();
      }
    }
  }
  c.fillStyle=ink;
  c.font='italic 900 41px system-ui';c.fillText('ORBIT FM',68,121);
  c.font='700 29px system-ui';c.fillText('不卜的星际电台',294,118);
  c.save();
  c.translate(304,425);c.rotate(-.045);
  c.fillStyle='#fff';c.shadowColor='#51281838';c.shadowBlur=14;
  c.fillRect(-238,-238,476,476);
  c.drawImage(art,panel%3*512+4,Math.floor(panel/3)*512+4,504,504,-222,-222,444,444);
  c.restore();
  c.font='bold 24px monospace';c.fillText('✦  VIA BINARY STAR POST',70,719);
  c.strokeStyle='#ad8467';c.lineWidth=2;c.setLineDash([6,9]);
  c.beginPath();c.moveTo(584,78);c.lineTo(584,722);c.stroke();c.setLineDash([]);
  c.font='bold 28px system-ui';c.fillText(station,626,140,340);
  c.save();
  c.translate(1050,147);c.rotate(.23);
  c.strokeStyle=c.fillStyle='#cb5234';c.lineWidth=3;c.textAlign='center';
  for(const r of [64,73]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
  c.font='800 23px system-ui';c.fillText('双星邮局',0,-4);
  c.font='bold 15px monospace';c.fillText('✦  POST  ✦',0,27);c.restore();
  c.font='900 44px system-ui';c.fillText(title,626,293,504);
  c.font='500 30px system-ui';write(c,message,628,372,463,50);
  c.fillStyle='#a14d36';c.font='bold 22px system-ui';
  c.fillText('寄往 · 此刻的你',625,704);
  c.font='bold 22px monospace';c.fillText(new Date().toLocaleDateString('zh-CN'),965,704,168);
  c.restore();
  const data=await new Promise(resolve=>canvas.toBlob(resolve));
  if(!data)throw new Error('PNG unavailable');
  const a=document.createElement('a');
  a.download='orbit-fm-'+station+'.png';
  a.href=URL.createObjectURL(data);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
