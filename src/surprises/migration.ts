import {type Stage,clamp,ease,rand,tau,visible} from './stage';
import {leviathan,glint,shine} from './leviathan';
import look from './look.svg?raw';

type Brush=CanvasRenderingContext2D;
function ring(c:Brush,x:number,y:number,r:number,t:number){
  c.save();c.translate(x,y);c.rotate(-.16);
  for(let i=0;i<4;i++){
    const z=(t*.72+i/4)%1;
    c.beginPath();c.ellipse(0,0,r*(.3+z),r*(.06+z*.2),0,0,tau);
    c.strokeStyle=i%2?'#ffdd8f':'#8efff8';c.lineWidth=(1-z)*4;
    c.save();c.globalAlpha*=1-z;c.stroke();c.restore();
  }
  c.restore();
}

export function migration(s:Stage){
  const {width:w,height:h,hero,frameBox}=s;
  const start=hero && hero.bottom>h*.2 ? hero : visible('.gateway,.chapter')[0]?.box;
  const x0=start?start.left+start.width*.32:w*.26;
  const y0=clamp(start?start.bottom-22:h*.54,h*.25,h*.66);
  const span=Math.min(w*.92,h*1.16,1030);
  const peak=clamp(y0*.7,span*.29,h*.48);
  const planet=document.getElementById('globe')?.getBoundingClientRect();
  const inView=planet && planet.y>0 && planet.bottom<h+24;
  const x1=inView?planet.left+planet.width*(planet.width>planet.height*2.05?.735:.5):w*.5;
  const y1=inView?planet.top+planet.height*.53:h*.67;
  const radius=Math.min(89,w*.154,h*.137);
  const world=document.createElement('canvas');
  world.width=world.height=400;
  const wc=world.getContext('2d');
  if(wc&&!inView){
    wc.translate(200,212);
    if(planet)document.dispatchEvent(new CustomEvent('bubu:planet',{detail:wc}));
    else{
      // Secondary pages have no personal planet renderer, so use a little ringed moon.
      const g=wc.createLinearGradient(0,-98,0,98);
      g.addColorStop(0,'#fff4b3');g.addColorStop(.55,'#ffa666');g.addColorStop(1,'#e2688e');
      wc.rotate(-.31);wc.lineWidth=9;wc.strokeStyle='#ffec9a';
      wc.beginPath();wc.ellipse(0,0,162,29,0,0,tau);wc.stroke();
      wc.beginPath();wc.arc(0,0,96,0,tau);wc.fillStyle=g;wc.fill();
      wc.beginPath();wc.ellipse(0,0,162,29,0,0,Math.PI);wc.stroke();
      glint(wc,76,-74,19,'#fffada');
    }
  }
  const stamp=s.add('tide-end','<small>✧　鲸落星河　✧</small><strong>一只小鲸跟你回家了</strong>');
  stamp.style.top=clamp(y1+radius*1.3, h*.58, h-64)+'px';
  if(frameBox && hero){
    const head=s.add('watcher',look,0,0,frameBox.width);
    const factor=frameBox.width/2041;
    const eye=head.querySelector('.curious')!;
    s.animate(eye,[{opacity:0},{opacity:1,offset:.09},{opacity:1,offset:.8},{opacity:0}],{duration:4800,fill:'both'});
    // The round helmet rolls back, with the face and reflections moving together.
    const portrait=s.add('upturn','',frameBox.x,frameBox.y,frameBox.width);
    const img=document.querySelector<HTMLImageElement>('.cat-frame img')!;
    const copy=img.cloneNode() as HTMLImageElement;
    portrait.append(copy);
    portrait.style.clipPath='ellipse(11.5% 23.8% at 68.4% 27.6%)';
    portrait.style.height=frameBox.height+'px';
    portrait.append(head);
    s.animate(portrait,[{opacity:0,transform:'rotate(0deg)'},{opacity:1,transform:'rotate(0deg)',offset:.06},
      {transform:'rotate(7deg) translateY(-'+8*factor+'px)',offset:.27},{transform:'rotate(6deg)',offset:.7},
      {transform:'rotate(0deg)',opacity:1,offset:.91},{opacity:0}],{duration:4720,fill:'both'});
  }
  const motes=Array.from({length:s.reducedPower?76:156},()=>({x:Math.random(),y:Math.random(),r:rand(.65,2.5),wave:rand(0,tau)}));
  const stars=Array.from({length:66},()=>({phase:Math.random(),wave:rand(0,tau),size:rand(1,5)}));
  const cards=visible('.launchpad a,#arcade .cover,.chapter');
  cards.forEach(({element},i)=>s.animate(element,[
    {translate:'0 0'},{translate:'0 -9px',rotate:i%2?'1.2deg':'-1deg',offset:.25},
    {translate:'0 4px',rotate:'.45deg',offset:.64},{translate:'0 0',rotate:'0deg'}
  ],{duration:1460,delay:5460+i*210,easing:'ease-in-out'}));
  let touch:{x:number,y:number,t:number}|undefined;
  let centerX=0,centerY=0,length=0;
  s.tap=(x,y)=>{
    if(!length||Math.hypot(x-centerX,(y-centerY)*1.8)>length*.56)return false;
    touch={x,y,t:s.time()};
    return true;
  };
  function pose(t:number){
    const rise=ease(t,1.6,5.2),fall=ease(t,5.3,8.72);
    const x=x0+(.504*w-x0)*rise+(x1-.504*w)*fall+Math.sin(fall*Math.PI)*w*.043;
    const y=y0+(peak-y0)*rise+(y1-peak)*fall;
    const size=(.06+.94*rise)*(1-.972*fall);
    return {x,y,size,angle:-.59+.47*rise+.98*fall+.13*Math.sin(t*1.65)};
  }
  s.surface((c,t)=>{
    const night=ease(t,.45,2.3)*(1-ease(t,8.8,10.76));
    c.globalAlpha=night;
    const wash=c.createLinearGradient(0,0,0,h);
    wash.addColorStop(0,'#07143993');wash.addColorStop(.49,'#08184ccd');wash.addColorStop(1,'#2016529a');
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    for(const [i,p] of motes.entries()){
      const flow=ease(t,.7,2.9)*(1-ease(t,3,6));
      const x=p.x*w+(x0-p.x*w)*flow*.76, y=p.y*h+(y0-p.y*h)*flow*.76;
      const r=p.r*(.74+.35*Math.sin(t*2.4+p.wave));
      if(i%8===0)glint(c,x,y,r*2.5,'#ffe698');
      else{c.fillStyle=i%3?'#cffeff':'#97abeb';c.fillRect(x,y,r,r)}
    }
    if(t<5){
      c.save();c.globalAlpha*=1-ease(t,3.1,4.9);
      shine(c,x0,y0,span*.37,'#2eeafb99');
      ring(c,x0,y0,span*.26,t);
      c.restore();
    }
    // Spray follows a ballistic arc out of the portal, behind the body.
    if(t>2.66&&t<5.32){
      for(const a of stars){
        const k=clamp((t-2.66-a.phase*.6)/2.06);
        const dx=Math.cos(a.wave)*span*k*.51;
        const dy=span*k*(.77*k-.61-.22*Math.sin(a.wave));
        glint(c,x0+dx,y0+dy,a.size*1.42*Math.sin(k*Math.PI),a.phase>.52?'#fff4a3':'#99fff6');
      }
    }
    if(t>6.3){
      c.save();const appear=ease(t,6.3,7.9);
      c.translate(x1,y1+(1-appear)*radius*.7);c.scale(appear,appear);
      shine(c,0,0,radius*2.55,'#40e5ffd1');
      if(!inView){
        c.drawImage(world,-radius*2,-radius*2.12,radius*4,radius*4);
      }
      c.restore();
      if(t>8)ring(c,x1,y1,radius*1.65,t-8);
    }
    const {x,y,size,angle}=pose(t);
    if(t>1.45&&t<9.35){
      c.save();
      const alpha=ease(t,1.45,2.62)*(1-ease(t,8.2,9.35));
      c.globalAlpha=alpha;
      // First seen inside the banner; breach the illustrated frame as the whale grows.
      if(start && t<3.65){
        const spill=ease(t,2.72,3.65)*h;
        c.beginPath();c.roundRect(start.x-spill,start.y-spill,start.width+spill*2,start.height+spill*2,19);
        c.clip();
      }
      shine(c,x,y,span*size*.63,'#42ceff77');
      // A pair of long luminous wakes tracing the tail's previous positions.
      for(let j=0;j<3;j++){
        c.beginPath();
        for(let i=0;i<45;i++){
          const q=i/44,prev=pose(t-q*1.9);
          c.lineTo(prev.x-span*prev.size*(.33+q*.32),prev.y+span*prev.size*(Math.sin(q*5-t*2+j*.5)*.065+.08+j*.025));
        }
        c.strokeStyle=['#ffcc8cba','#99fffccc','#8caffc94'][j];c.lineWidth=j+1;c.stroke();
      }
      for(const a of stars){
        const age=(t*.66+a.phase)%1,prev=pose(t-age*1.5);
        const px=prev.x+span*prev.size*(Math.cos(a.wave)*.4-.14*age);
        const py=prev.y+span*prev.size*(Math.sin(a.wave)*.16+.17*age*age);
        glint(c,px,py,a.size*Math.sin(age*Math.PI),a.phase>.5?'#99fff6':'#ffe098');
      }
      centerX=x;centerY=y;length=span*size;
      c.translate(x,y);c.rotate(angle);c.scale(length/650,length/650);
      c.globalAlpha=alpha*(.32+.68*ease(t,2.42,4));
      leviathan(c,t,!s.reducedPower);
      c.restore();
    }else length=0;
    if(t>=8.4){
      const k=ease(t,8.4,9.9);
      shine(c,x1,y1,radius*2.1*(1-k),'#b7fff5dc');
      for(let i=0;i<33;i++){
        const a=i*2.4,r=radius*(.6+i%7*.24)*k;
        glint(c,x1+Math.cos(a)*r,y1+Math.sin(a)*r,6*(1-k),i%2?'#ffea7c':'#acfff3');
      }
    }
    if(t>8.5){
      const k=ease(t,8.5,9.52);
      c.save();
      c.translate(x1+radius*1.36*k,y1-radius*(.6*k+.88*Math.sin(k*Math.PI)+.12*Math.sin(t*4)));
      c.rotate(.3*Math.sin(t*3));
      const scale=radius*k/486;
      c.scale(-scale,scale);
      c.globalAlpha=k;
      leviathan(c,t*1.5,false);
      c.restore();
    }
    if(touch && t-touch.t<1.1){
      const k=(t-touch.t)/1.1;
      for(let i=0;i<17;i++){
        const a=i*tau/17,r=(1-(1-k)**2)*Math.min(90,w*.2);
        glint(c,touch.x+Math.sin(a)*r,touch.y+Math.cos(a)*r-53*k,7*(1-k),'#ffeca7');
      }
    }
  });
  return 10900;
}
