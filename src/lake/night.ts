import {type Brush,at,glow,ink,random,shore,spot,spark,stroke,tau,wash,width} from './brush';

function galaxy(c:Brush){
  const rand=random(2384);
  c.save();
  c.globalCompositeOperation='lighter';
  // Scatter dust along a curved spine, leaving a narrow dark lane between arms.
  for(let pass=0;pass<3;pass++){
    const x0=[1570,2460,3920][pass];
    for(let i=0;i<2400;i++){
      const p=rand()*1.25-.11;
      const x=x0-p*1120;
      const y=-44+p*550+75*Math.sin(4*p+pass);
      const spread=rand()+rand()+rand()-1.5;
      const v=spread*112+Math.cos(19*p)*19;
      if(i%12===0){
        glow(c,x,y+v,26+rand()*106,i%24?'#665cba19':'#00beee16');
      }else{
        c.globalAlpha=rand()*.7;
        c.fillStyle=i%3?'#affff9':'#ffe7c1';
        const r=.45+rand()*1.2;
        c.fillRect(x,y+v+(v>0?11:-8),r,r);
      }
    }
  }
  c.restore();
}

function curtains(c:Brush){
  const rand=random(112);
  c.save();
  c.globalCompositeOperation='lighter';
  // Closely spaced streamers vary in depth and follow three different folds.
  for(let j=0;j<3;j++){
    const ribbon=wash(c,-1,0,['#c458fc00','#835cff18','#3eb3eb30','#3debe679','#64f4bc92','#aefff100']);
    for(let x=0;x<width;x+=2){
      const u=x/width;
      const y=210+j*55+Math.sin(u*14+j*1.5)*72+Math.sin(u*32+j*.71)*47+Math.sin(u*60+j*3.1)*14;
      const z=105+65*(1+Math.cos(23*u+j*1.3))+rand()*48;
      c.save();
      const gap=1-.66*Math.exp(-(((x-2212)/197)**2));
      c.globalAlpha=gap*(.62+.16*Math.sin(x*.023+j)+rand()*.21)*[.58,.63,.38][j];
      c.translate(x,y);
      c.transform(1,0,Math.sin(u*4+1.64)*z*.49,z,0,0);
      c.fillStyle=ribbon;
      c.fillRect(0,-1,2.8,1);
      c.restore();
    }
  }
  c.restore();
}

function giant(c:Brush,x:number,y:number){
  at(c,x,y,1,-.33,()=>{
    glow(c,0,0,185,'#ffae663e');
    const halo=wash(c,-125,126,['#fff09f','#ffc16b','#ea7464','#842e61','#291e5e']);
    spot(c,0,0,119,halo);
    c.save();c.clip();
    const rand=random(302);
    for(let i=0;i<116;i++){
      const y=rand()*240-120;
      c.globalAlpha=.04+rand()*.21;
      stroke(c,'M-140 '+y+' q160 34 288 2',i%3?'#fff3b3':'#673760',rand()*6);
    }
    c.globalAlpha=1;
    const shadow=c.createRadialGradient(-46,-76,23,-41,-88,204);
    shadow.addColorStop(0,'#ffeca688');shadow.addColorStop(.38,'#ff945400');shadow.addColorStop(.67,'#a23a7655');shadow.addColorStop(1,'#1d154ce0');
    c.fillStyle=shadow;c.fillRect(-130,-130,260,260);
    c.restore();
    stroke(c,'M-115 18C-154 -142 65 -161 107 -49','#fff4a298',3);
    for(const [r,w,tint] of [[182,12,'#df8c7aaa'],[196,3,'#ffce90'],[215,10,'#ffdcade0'],[230,2,'#fff0c8'],[238,1,'#ffd18b99']] as const){
      c.lineWidth=w;c.strokeStyle=tint;c.beginPath();
      const occlusion=Math.acos(115/r);
      c.ellipse(0,5,r,r*.146,0,Math.PI+occlusion,tau-occlusion,true);
      c.stroke();
    }
    spark(c,-198,18,14);
    spot(c,187,-67,14,wash(c,-80,-55,['#fff4b6','#ff955b','#6a3979']));
  });
}

export function night(c:Brush){
  c.fillStyle=wash(c,-22,shore,['#050f32','#112367','#254592','#4b6ab2','#ed9aa7','#ffe69a']);
  c.fillRect(0,0,width,shore);
  glow(c,2160,370,870,'#249be481',420);
  glow(c,3320,316,530,'#f261bf44',290);
  galaxy(c);
  curtains(c);
  const rand=random(32103);
  for(let i=0;i<6700;i++){
    const x=rand()*width,y=rand()*478,r=rand()**4*1.35+.25;
    c.globalAlpha=.38+rand()*.6;
    if(i%62===0){
      glow(c,x,y,14,'#00eaff99');
      spark(c,x,y,2+rand()*6,i%3?'#fffdda':'#76fafa');
    }else{
      c.fillStyle=i%5?'#fdf7eb':'#7dd8ff';
      c.fillRect(x,y,r,r);
    }
  }
  c.globalAlpha=1;
  giant(c,1180,214);
  at(c,2234,178,1,-.38,()=>{
    glow(c,0,0,140,'#ffdd752e');glow(c,0,0,64,'#ffd68453');
    ink(c,'M28 34A47 47 0 1 1 -14 -45A44 44 0 0 0 28 34Z',wash(c,-45,46,['#fffbd5','#ffefaa','#ffcb6b']));
    spark(c,15,-8,16);
    spark(c,24,-23,4);
  });
  for(let i=0;i<7;i++){
    at(c,3042+rand()*620,rand()*205+120,.4+rand()*.8,-.47,()=>{
      const g=c.createLinearGradient(0,0,227,0);
      g.addColorStop(0,'#fff5be');g.addColorStop(1,'#f3ccf700');
      ink(c,'M0 -2L227 0L0 2Z',g);
      glow(c,0,0,32,'#ffac67c9');spark(c,0,0,i%2?8:5);
    });
  }
}
