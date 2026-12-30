// Paint one star chart per size. Motion is confined to the small foreground sprites.
export function paintSky(canvas:HTMLCanvasElement){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const scale=Math.min(2,devicePixelRatio,2000/Math.max(w,h));
  if(!w||!h)return;
  const c=canvas.getContext('2d');
  if(!c)return;
  canvas.width=Math.round(w*scale);
  canvas.height=Math.round(h*scale);
  c.scale(scale,scale);
  let seed=217;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const unit=Math.max(.67,w/1100);
  const sky=c.createLinearGradient(0,0,0,h);
  ['#091533','#182b62','#38367a','#865799','#f9a57e'].forEach((v,i)=>sky.addColorStop([0,.32,.67,.92,1][i],v));
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  function haze(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,tint:string){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  c.globalCompositeOperation='lighter';
  haze(c,w*.9,h*.05,h*.72,'#432d853d');
  haze(c,w*.22,h*.31,h*.83,'#15669a77');
  // The dust lane runs diagonally across both horizontal and vertical charts.
  for(let i=0;i<1760;i++){
    const u=rand();
    const x=w*u,y=h*(.83-u*.76+.12*Math.sin(u*6.2)+.32*(rand()+rand()+rand()-1.5));
    if(i<116)haze(c,x,y,(12+rand()*62)*unit,['#fab4ee13','#5cdbff15','#9b99ff18'][i%3]);
    c.fillStyle=rand()>.4?'#ffe3be7a':'#8cdcffaa';
    c.fillRect(x,y,rand()+.25,rand()+.25);
  }
  for(let i=0;i<1550;i++){
    const x=rand()*w,y=rand()*h,r=(.3+rand()**7*1.42)*unit;
    const hue=['#fffbd9','#8dfff9','#a8cdff','#ffc999'][i%4];
    if(r>unit*1.44)haze(c,x,y,r*6,hue+'4d');
    c.globalAlpha=.24+rand()*.64;
    c.fillStyle=hue;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    if(i%44===0){
      c.globalAlpha=.9;
      const s=(rand()*5+3)*unit;
      c.beginPath();c.moveTo(x,y-s);c.quadraticCurveTo(x,y,x+s*.75,y);
      c.quadraticCurveTo(x,y,x,y+s);c.quadraticCurveTo(x,y,x-s*.75,y);c.quadraticCurveTo(x,y,x,y-s);c.fill();
    }
  }
  c.globalAlpha=1;
  for(const [u,v,angle,l] of [[.23,.3,-.44,138],[.62,.2,-.54,70],[.78,.63,-.5,114],[.046,.62,-.48,70]]){
    c.save();c.translate(u*w,v*h);c.rotate(angle);c.scale(unit,unit);
    const g=c.createLinearGradient(0,0,l,0);
    g.addColorStop(0,'#fff5b9');g.addColorStop(.27,'#f9a85285');g.addColorStop(1,'#ffb97800');
    c.fillStyle=g;c.beginPath();c.moveTo(0,-1.2);c.lineTo(l,0);c.lineTo(0,1.5);c.fill();
    haze(c,0,0,12,'#ffa853b0');haze(c,0,0,4,'#fff6ce');c.restore();
  }
  c.globalCompositeOperation='source-over';
  c.save();c.translate(w*.49,h*1.58);
  for(const radius of [h*1.03,h*1.46,h*1.49]){
    c.beginPath();c.arc(0,0,radius,Math.PI,Math.PI*2);c.strokeStyle='#ffeeae30';c.lineWidth=.85;c.stroke();
  }
  for(let i=-78;i<=78;i++){
    const a=i*.01;
    const r=h*1.49;
    c.strokeStyle=i%5?'#ffe3ab27':'#ffe3ab55';
    c.beginPath();c.moveTo(r*Math.sin(a),-r*Math.cos(a));
    c.lineTo((r+(i%5?4:10))*Math.sin(a),-(r+(i%5?4:10))*Math.cos(a));c.stroke();
  }
  c.restore();
  // Build the horizon out of layers of rim-lit cumulus clouds.
  const cloudColors=[
    ['#ffeba8','#ffbd8d','#cc7596','#98639c'],
    ['#ffe9c9','#feb3a6','#a26a9c','#594889'],
    ['#ffceac','#d283a1','#654981','#30336b'],
    ['#b47aaa','#7c5496','#3f3877','#182654']
  ];
  cloudColors.forEach((colors,j)=>{
    const blobs=[];
    for(let i=0;i<75;i++){
      const u=rand(),x=w*u;
      const height=.97+j*.05-.22*Math.pow(Math.abs(u*2-1),4)-.022*Math.sin(u*14+j);
      const y=h*(height+rand()*.035);
      const r=(.018+rand()*.06)*h;
      blobs.push({x,y,r});
    }
    blobs.sort((a,b)=>a.y-a.r-b.y+b.r);
    for(const {x,y,r} of blobs){
      const g=c.createRadialGradient(x-r*.25,y+r*.26,0,x,y,r);
      for(let i=0;i<4;i++)g.addColorStop([0,.7,.96,1][i],colors[3-i]);
      c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
      // A smooth bank below masks the gaps between cotton tops.
    }
    c.beginPath();
    for(let x=0;x<=w+4;x+=4){
      const u=x/w;
      c.lineTo(x,h*(1.01+j*.05-.22*Math.pow(Math.abs(u*2-1),4)-.022*Math.sin(u*14+j)));
    }
    c.lineTo(w,h);c.lineTo(0,h);c.closePath();
    c.fillStyle=colors[3];c.fill();
    if(j===3){
      const edge=c.createLinearGradient(0,h*.93,0,h);
      edge.addColorStop(0,'#29225700');edge.addColorStop(1,'#2922579c');
      c.fillStyle=edge;c.fillRect(0,h*.93,w,h*.07);
    }
  });
}
