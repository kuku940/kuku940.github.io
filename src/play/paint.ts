// Shared drawing primitives. Cache intricate textures in small offscreen canvases.
export type Ink=CanvasRenderingContext2D;
export const turn=Math.PI*2;
export const colors=['#ffbf56','#4fe8f9','#ff724a','#ed85ca','#ac9aff','#4a91ff'];
export function random(seed:number){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
export function circle(c:Ink,x:number,y:number,r:number,fill:string|CanvasGradient){
  c.fillStyle=fill;
  c.beginPath(); c.arc(x,y,r,0,turn); c.fill();
}
export function glow(c:Ink,x:number,y:number,r:number,color:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  circle(c,x,y,r,g);
}
export function sparkle(c:Ink,x:number,y:number,r:number,color:string){
  c.fillStyle=color; c.beginPath();c.moveTo(x,y-r);
  for(let i=0;i<4;i++){
    const a=i*turn/4;
    c.quadraticCurveTo(x,y,x+r*Math.cos(a),y+r*Math.sin(a));
  }
  c.fill();
}
export function arc(c:Ink,r:number,a:number,b:number,color:string,width:number){
  c.strokeStyle=color;c.lineWidth=width;
  c.beginPath();c.arc(0,0,r,a,b);c.stroke();
}
const sprites=new Map<string,HTMLCanvasElement>();
export function stamp(c:Ink,key:string,pixels:number,r:number,draw:(ctx:Ink)=>void){
  if(!sprites.has(key)){
    const layer=document.createElement('canvas');
    layer.width=layer.height=pixels;
    const ctx=layer.getContext('2d')!;
    ctx.translate(pixels/2,pixels/2);
    ctx.scale(pixels/200,pixels/200);
    draw(ctx);
    sprites.set(key,layer);
  }
  c.drawImage(sprites.get(key)!,-r,-r,2*r,2*r);
}
function sphere(c:Ink,color:string,ring:boolean){
  const roll=random(color.charCodeAt(2)*751);
  glow(c,0,0,83,color+'74');
  if(ring){
    c.save();c.scale(1,.23);
    for(let i=0;i<33;i++)arc(c,58+i,Math.PI,turn,i%6?'#f5b894ab':'#ffe4ad',.75);
    c.restore();
  }
  circle(c,0,0,44,color);c.save();c.clip();
  for(let i=0;i<65;i++){
    const y=roll()*96-48;
    c.beginPath();c.moveTo(-52,y);
    c.bezierCurveTo(-22,y+8,23,y+10-8*roll(),52,y);
    c.strokeStyle=roll()<.45?'#2620573b':'#fffccd55';
    c.lineWidth=roll()<.23?roll()*6:.4;
    c.stroke();
  }
  const shade=c.createRadialGradient(-24,-20,5,-24,-20,73);
  shade.addColorStop(0,'#fffbd9b0');shade.addColorStop(.4,'#fff6cd08');
  shade.addColorStop(.6,'#22165711');shade.addColorStop(.84,'#130832c9');shade.addColorStop(1,'#110d32');
  circle(c,0,0,45,shade);
  arc(c,44,0,turn,color+'c0',3);arc(c,43,3.5,5,'#fffbe6aa',2.4);
  arc(c,35,3.65,4.18,'#fffbe699',3);
  c.restore();
  if(ring){
    c.save();c.scale(1,.23);
    for(let i=0;i<33;i++)arc(c,58+i,0,Math.PI,i===23||i===26?'#381f54':'#ffe5a888',.65+roll());
    arc(c,76,0,Math.PI,'#fff8cf',4);
    c.restore();
  }
}
export function planet(c:Ink,x:number,y:number,r:number,color:string,ring=false){
  c.save();c.translate(x,y);c.rotate(ring?-.32:.25);
  stamp(c,color+ring,240,r*2.27,ctx=>sphere(ctx,color,ring));c.restore();
}
function corona(c:Ink){
  const roll=random(94);
  glow(c,0,0,100,'#ff6c118f');
  glow(c,0,0,54,'#ff5a00');glow(c,0,0,38,'#ffab0d');
  for(let i=0;i<840;i++){
    const a=roll()*turn;
    c.rotate(a);c.fillStyle=i%3?'#ffcd472b':'#fffbd450';
    c.fillRect(24,-.16,2+roll()**4*42,.24+roll()*.3);
  }
  for(let i=0;i<260;i++){
    const a=roll()*turn;
    circle(c,Math.cos(a)*25,Math.sin(a)*25,roll()**2*4.5,'#ff960d62');
  }
  const g=c.createRadialGradient(-4,-6,5,0,0,25);
  g.addColorStop(0,'#ffffed');g.addColorStop(.67,'#fff294');g.addColorStop(.95,'#ffb21c');g.addColorStop(1,'#fffcad');
  circle(c,0,0,25,g);
  for(let i=0;i<3800;i++){
    const d=Math.sqrt(roll())*24,a=roll()*turn;
    circle(c,Math.cos(a)*d,Math.sin(a)*d,roll()*.46,i%3?'#ffffc781':'#ff6b073e');
  }
}
export function sun(c:Ink,time:number){
  c.save();c.rotate(time*.04);
  stamp(c,'corona',512,156,corona);
  for(let i=0;i<12;i++){
    c.rotate(2.4);
    c.beginPath();c.moveTo(36,-8);
    c.bezierCurveTo(47,0,52+6*Math.sin(i+time),-13,37,6);
    c.strokeStyle='#ffed7e9a';c.lineWidth=.8;c.stroke();
  }
  c.restore();
}
function disk(c:Ink){
  const roll=random(275);
  glow(c,0,0,100,'#ff2d0052');
  glow(c,0,0,62,'#e82509a4');
  // Back of the disk bends over the silhouette. The near side cuts across it.
  for(let i=0;i<350;i++){
    const f=roll(),a=f*50+36,y=25+f*31;
    const opacity=(1-f)**2;
    c.globalAlpha=opacity*.75;
    c.strokeStyle=f<.12?'#fff6c3':f<.35?'#ff9e28':'#ed3f18';
    c.lineWidth=.25+roll()*1.1;
    c.beginPath();c.moveTo(-a,0);
    c.bezierCurveTo(-a*.31,0,-a*.53,-y,0,-y);
    c.bezierCurveTo(a*.53,-y,a*.34,0,a,0);c.stroke();
  }
  c.globalAlpha=1;
  glow(c,0,0,36,'#fff29a');
  for(let i=0;i<240;i++){
    const r=22+roll()**2*18;
    c.globalAlpha=.38*(1-(r-22)/18);
    arc(c,r,0,turn,r<23.3?'#fffddc':r<29?'#ff9618':'#ff4428',.7);
  }
  c.globalAlpha=1;
  circle(c,0,0,22,'#03010d');
  arc(c,21.6,0,turn,'#ff6515',.32);
  arc(c,22.35,0,turn,'#fffcde',.72);
  c.save();c.scale(1,.15);
  for(let i=0;i<450;i++){
    const r=26+roll()**1.35*69;
    c.globalAlpha=(1-(r-26)/69)**1.6;
    arc(c,r,r>35?-.69:0,Math.PI+(r>35 ? .69 : 0),r<37?'#fff6ba':i%3?'#ff710d':'#ffb339',roll()*1.6);
  }
  for(let i=0;i<90;i++){
    const r=31+roll()*61;
    c.globalAlpha=roll()*.84;
    arc(c,r,0,Math.PI,i%3?'#ff973f':'#fffccc',.13);
  }
  c.restore();
  c.save();c.scale(1,.055);
  glow(c,-21,70,76,'#ffeb74e1');glow(c,22,70,72,'#ff871ab7');
  c.restore();
  glow(c,-29,2,10,'#ffe67cbe');
}
export function hole(c:Ink,x:number,y:number,r:number,time:number){
  c.save();c.translate(x,y);c.rotate(-.235);
  stamp(c,'horizon',1024,r*4.54,disk);
  c.scale(r,r*.15);
  for(let i=0;i<176;i++){
    const d=1.45+i%43*.052,a=i*2.4+time*3.1/d**1.5;
    if(Math.sin(a)<0&&Math.abs(Math.cos(a)*d)<1.1)continue;
    arc(c,d,a,a+.025+(i%5)*.019,i%3?'#ffd282c7':'#fffcdba8',i%3 ? .016 : .048);
  }
  c.restore();
}

let lastSeed=-1;
export function spiral(c:Ink,r:number,t:number,seed:number){
  if(lastSeed!==seed){sprites.delete('spiral');lastSeed=seed}
  const arms=seed%4+2;
  const shades=[['#97bcff','#ffcbcf'],['#8efadd','#65a1ff'],['#ffa25c','#fff2a9'],['#d58afd','#f481aa']][Math.floor(seed/17)%4];
  c.save();c.rotate(t*.18+seed);
  stamp(c,'spiral',1000,r,ctx=>{
    const roll=random(90+seed);
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<17000;i++){
      const d=roll()**.7;
      const radius=5+d*89;
      const a=(3.4+(seed%19)*.14)*d+(i%arms)*turn/arms+(roll()+roll()-1)*(.28+.48*d);
      const x=Math.cos(a)*radius,y=Math.sin(a)*radius;
      ctx.globalAlpha=.97-d*.75;
      if(i%15===0)glow(ctx,x,y,5,shades[i%2]+'24');
      if(i%31===0)sparkle(ctx,x,y,.56+roll()*.88,'#fff3be');
      else circle(ctx,x,y,.07+roll()**5*.36,shades[i%2]);
    }
  });
  c.restore();
}
