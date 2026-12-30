// Run with node scripts/midway.mjs to repaint the three static backdrops.
// Neither Playwright nor this drawing program runs in the visitor's browser.
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';

function midway({width,scale,quality}){
  const mobile=width===624,mid=width===960,height=640,bank=464;
  const paper=document.createElement('canvas');
  paper.width=width*scale;
  paper.height=height*scale;
  const c=paper.getContext('2d');
  c.lineJoin=c.lineCap='round';c.scale(scale,scale);
  let seed=123216;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const tau=Math.PI*2,night='#161338',lemon='#ffe77d',pearl='#fffacf',coral='#ff6175',jade='#52ddd2';
  function place(x,y,z,draw,angle=0){
    c.save();c.translate(x,y);c.scale(z,z);c.rotate(angle);draw();c.restore();
  }
  function fill(path,color,line,w=1.5){
    if(color){c.fillStyle=color;c.fill(path)}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(path)}
  }
  function draw(d,...args){fill(new Path2D(d),...args)}
  function dot(x,y,r,color,ry=r,line,w){
    const p=new Path2D();p.ellipse(x,y,r,ry,0,0,tau);fill(p,color,line,w);
  }
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function fade(start,end,...colors){
    const g=c.createLinearGradient(0,start,0,end);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
  }
  function glow(x,y,r,color,h=r){
    place(x,y,1,()=>{
      c.scale(1,h/r);
      const light=c.createRadialGradient(0,0,0,0,0,r);
      light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00');
      rect(-r,-r,2*r,2*r,light);
    });
  }
  function star(x,y,r,color=pearl){
    place(x,y,r,()=>draw('M-1 0Q-.1 -.07 0 -1.4Q.1 -.07 1 0Q.09 .07 0 1.4Q-.09 .07 -1 0',color));
  }
  function light(x,y,r,col=lemon){
    glow(x,y,r*6,col+'94');dot(x,y,r,col);dot(x,y,r*.58,pearl);
  }
  function bloom(x,y,r,col){
    glow(x,y,r,col+'45');
    for(let i=0;i<66;i++){
      const a=i*tau/66+rand()*.09,s=r*(rand()*.4+.66);
      const k=i%3?col:pearl;
      const arc=t=>[x+Math.cos(a)*s*t,y+Math.sin(a)*s*t+.16*r*t*t];
      for(let j=0;j<10;j++){
        const t=.13+j*.077;
        c.globalAlpha=(j+1)*.068;
        draw('M'+arc(t)+' L'+arc(t+.07),null,k,.95);
      }
      c.globalAlpha=1;
      light(...arc(.9),.8+rand(),k);
      for(let j=0;j<3;j++)dot(...arc(.93+rand()*.16),rand()+.35,k);
    }
  }

  // Sky, moon and fireworks.
  rect(0,0,width,bank,fade(0,bank,'#0d1037','#15255d','#4b47a0','#ba63ab','#ff9c8d','#ffde81'));
  for(const [x,y,col] of [[.64,154,'#39f7f84a'],[.18,78,'#aa60ff52'],[.4,404,'#ffb98ac0']])glow(width*x,y,width*.42,col,210);
  for(let i=0;i<width*.88;i++){
    const x=rand()*width,y=rand()*350,r=rand()**5;
    c.globalAlpha=rand()*.72+.23;
    dot(x,y,.35+r*.87,'#f8ffff');if(r>.93)star(x,y,1+rand()*3);
  }
  c.globalAlpha=1;
  place(mobile?540:mid?807:1093,mobile?74:mid?109:120,mobile?.64:mid?.91:1,()=>{
    glow(0,0,154,'#ff9a488c');glow(0,0,91,'#ffe288cc');
    draw('M10 -46 A48 48 0 1 0 47 8 A39 39 0 0 1 10 -46',fade(-42,40,pearl,lemon,'#ffac4f'),'#fff7a7',2);
    star(23,-20,12);star(42,-45,6);star(-18,28,5);
  });
  bloom(mobile?44:mid?205:290,134,mobile?50:mid?75:105,'#ff94be');
  bloom(mobile?width-24:width-85,255,mobile?44:74,'#bdfdff');
  if(!mobile)bloom(104,230,60,'#9bf5ff');
  // Distant, overlapping hills and the rooftops on the opposite bank.
  for(let j=0;j<3;j++){
    let d='M-5 480';
    for(let x=-5;x<width+12;x+=11){
      const y=338+43*j+15*Math.sin(x*.036+j)+24*Math.sin(x*.012+j)+rand()*12;
      d+=' L'+x+' '+y;
    }
    draw(d+' V480Z',['#8d519280','#5f4388a2','#3d3270'][j]);
  }
  for(let j=0;j<2;j++)for(let x=0;x<width;){
    const w=7+rand()*14,h=(10+rand()*38)+(j?0:24),y=bank-h;
    const col=j?'#2d2155':'#533878';
    rect(x,y,w,h,col);
    if(rand()>.45)draw('M'+x+' '+y+'l'+w/2+' -'+(rand()*22+6)+' L'+(x+w)+' '+y+'Z',col);
    for(let i=0;i<w-3;i+=5)for(let k=0;k<h;k+=7)if(rand()>.52)
      rect(x+i+2,y+k+2,2.5,3,rand()>.52?'#ffad72':'#fff7a4');
    x+=w+rand()*3;
  }
  // High tension rails with closely spaced lamps following the curves.
  function rail(){
    const y=t=>332+24*Math.cos(t*.044)-44*Math.sin(.017*t)+200*(t/500)**12;
    for(let t=0;t<505;t+=22){
      const h=y(t);draw('M'+t+' 464V'+h+' L'+(t+22)+' '+(h+94),null,'#3c2254',3);
    }
    let d='M0 '+y(0);for(let x=3;x<505;x+=3)d+='L'+x+' '+y(x);
    draw(d,null,night,10);draw(d,null,'#e66e95',4);
    for(let t=0;t<505;t+=5)light(t,y(t)-1,1.4);
  }
  for(const side of [-1,1]){
    c.save();c.translate(width/2,0);c.scale(side*(mobile?.56:mid?.82:1),1);
    c.translate(-(mobile?528:mid?613:709),0);rail();c.restore();
  }
  function tent(x,z,col){
    place(x,bank,z,()=>{
      draw('M-54 0V-51Q-20 -62 0 -119Q16 -65 54 -51V0Z',fade(-87,0,col,pearl,'#843559'),night,2);
      draw('M0 -115Q-7 -71 -29 -54V0H-43V-54Q-12 -69 0 -115M0 -115Q7 -71 29 -54V0H43V-54Q12 -69 0 -115M-7 -51L0 -115L7 -51Z',col);
      draw('M-10 0Q-3 -24 0 -47Q4 -24 10 0Z',night);
      draw('M-54 -51Q0 -45 54 -51M0 -117V-142',null,night,3);
      draw('M1 -143L31 -138L1 -130Z',col,night,1);
      for(let i=-5;i<=5;i++)light(i*10,-47-i*i*.16,1.8);
    });
  }
  for(const side of [0,width])for(let i=0;i<(mobile?3:mid?4:6);i++)tent(side+(side?-1:1)*(i*78-6), (mobile?.39:.55)+rand()*.47,[coral,jade,lemon][i%3]);
  // A painted merry-go-round with a crown of light and little wooden horses.
  function carousel(){
    draw('M-112 0V-19Q-90 -23 -91 -43V-119H91V-43Q91 -23 112 -19V0Z',fade(-95,0,'#602757','#a44a61','#361538'),night,4);
    dot(0,-111,100,'#60214c',14,night,4);
    for(let i=-2;i<=2;i++){
      place(i*38,-56+(i%2)*9,1,()=>{
        rect(-2,-69,4,91,lemon);
        draw('M-11 3Q-20 7 -16 15Q-18 3 -8 0 M-9 4L-15 11L-12 20M7 3L14 3L18 12',null,lemon,4);
        draw('M-13 -2Q-9 -9 3 -6Q3 -19 9 -19L9 -25L14 -18L19 -10L16 -7L10 -10Q14 8 -2 7Q-14 8 -13 -2Z',i%2?lemon:pearl,night,1.5);
        draw('M-9 -5Q-2 6 3 -6Z',coral);dot(13,-14,1,night);
      });
    }
    draw('M0 -198Q-43 -137 -117 -122L-115 -104Q0 -88 115 -104L117 -122Q43 -137 0 -198Z',fade(-185,-100,coral,'#ff9861','#933040'),night,3);
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      draw('M0 -196Q18 -151 50 -119H22L0 -196M0 -196Q35 -140 109 -120H85Q35 -136 0 -196',pearl);
      c.restore();
    }
    draw('M-116 -122Q0 -110 116 -122M-115 -102Q0 -88 115 -102M-110 -19Q0 -6 110 -19',null,lemon,4);
    for(let i=-12;i<=12;i++){
      light(i*9,-104-i*i*.04,2.3);
      light(i*8.5,-7-i*i*.04,2);
    }
    draw('M0 -184V-223',null,night,3);
    draw('M1 -224Q27 -234 46 -218L32 -218L40 -205Q15 -221 1 -211Z',coral,night);
    light(0,-226,3);star(0,-189,13);
  }
  place(mobile?19:mid?156:181,bank,mobile?.58:mid?.79:1.12,carousel);
  function fountain(){
    draw('M-32 0Q0 -33 -24 -89H24Q0 -35 32 0Z',fade(-80,0,'#ffd879','#30306b'),night,3);
    for(let j=0;j<2;j++){
      const y=j?-9:-84,w=j?130:62;
      dot(0,y+4,w,'#342663',13,night,3);
      dot(0,y,w,jade,8,pearl,2);
      for(let k=-9;k<=9;k++){
        const peak=70+rand()*45-Math.abs(k)*6;
        const reach=k*w/10;
        const jet=t=>[reach*t,y-11-peak*t*(1-t)*4];
        const color=k%2?jade:'#e4feff';
        draw('M0 '+(y-6)+'q'+reach*.53+' '+(-2*peak)+' '+reach+' -4',null,color,2.2);
        for(let i=0;i<16;i++){
          const [x,h]=jet(rand());
          dot(x+rand()*5-1,h-rand()*8,rand()*1.7,color);
        }
      }
    }
    glow(0,-132,140,'#85ffff7b');light(0,-202,9);
    star(0,-202,23);
  }
  place(mobile?width-17:mid?811:1116,bank,mobile?.6:mid?.76:1,fountain);
  rect(0,bank-7,width,9,'#281738');
  for(let x=0;x<width;x+=13)light(x,bank-6,1.7);
  // Mirror scanlines, then scatter warm and cold reflections over the water.
  rect(0,bank,width,height-bank,fade(bank,height,'#744695','#232462','#090f32'));
  c.globalAlpha=.46;
  for(let j=0;j<height-bank;j+=2){
    const d=(rand()-.5)*(j*.34+9);
    c.drawImage(paper,0,(bank-4-j*1.12)*scale,width*scale,2*scale,d-32,bank+j,width+64,2);
  }
  c.globalAlpha=1;
  for(let i=0;i<width*1.5;i++){
    const x=rand()*width,y=bank+rand()**2*(height-bank),w=rand()*(y-bank)*.11+1;
    dot(x,y,w,['#ffcc6877','#fff8c772','#04073594','#ff788451','#61fbff69'][i%5],.4+rand()*.68);
  }
  for(const side of [0,1]){
    const x=side?width-146:172;
    for(let i=0;i<150;i++){
      const y=rand()*(height-bank),w=rand()*12;
      dot(x+(rand()-.5)*(y*.8+88),bank+y,w,side?'#88fcff92':'#ffbb589d',rand()*1.5);
    }
  }
  const shade=c.createLinearGradient(0,0,width,0);
  for(const t of [0,.15,.39,.52,.68,.85,1]){
    const k=mobile?.12+.35*Math.sin(Math.PI*t):Math.max(0,.64-Math.abs(.5-t)*1.84);
    shade.addColorStop(t,'rgba(10,9,55,'+k+')');
  }
  rect(0,0,width,height,shade);
  rect(0,bank+32,width,150,fade(bank+32,height,'#08092800','#0a072d99'));
  return paper.toDataURL('image/webp',quality).split(',')[1];
}

const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
  const page=await browser.newPage();
  for(const [width,file] of [[1280,'fair'],[960,'fair-mid'],[624,'fair-tall']]){
    const image=await page.evaluate(midway,{width,scale:1.25,quality:.72});
    await writeFile(new URL('../public/orbits/'+file+'.webp',import.meta.url),Buffer.from(image,'base64'));
  }
}finally{await browser.close()}
