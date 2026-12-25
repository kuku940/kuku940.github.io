import {random,glow,circle,sparkle,type Ink} from './paint';
import type {Fireworks} from './fireworks';

export function wishText(raw:string){
  const clean=raw.slice(0,256).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim().normalize('NFC');
  const segments=typeof Intl.Segmenter==='function'
    ? Array.from(new Intl.Segmenter('zh').segment(clean),s=>s.segment)
    : Array.from(clean);
  return segments.slice(0,8).filter(g=>g.length<=24).join('');
}

// Sampling the actual font also works with handwriting, CJK and emoji.
type Light={x:number,y:number,delay:number,intensity:number,drift:number};
function constellation(words:string){
  const mask=document.createElement('canvas');
  const ctx=mask.getContext('2d',{willReadFrequently:true})!;
  const font='900 156px "PingFang SC","Noto Sans CJK SC","Microsoft YaHei",system-ui,sans-serif';
  ctx.font=font;
  mask.width=Math.ceil(ctx.measureText(words).width)+36;mask.height=230;
  ctx.font=font;ctx.fillText(words,18,169);
  const pixels=ctx.getImageData(0,0,mask.width,mask.height).data;
  const lights:Light[]=[];
  const roll=random(2001);
  const stride=mask.width>610?6:4;
  for(let y=1;y<mask.height;y+=stride)for(let x=0;x<mask.width;x+=stride){
    if(pixels[(y*mask.width+x)*4+3]<70)continue;
    lights.push({x:x-mask.width/2+(roll()-.5)*2,y:y-112+(roll()-.5)*2,
      delay:roll()*.58+x/mask.width*.39,intensity:.39+roll()*.61,drift:roll()*2-1});
  }
  return {lights,width:mask.width};
}
const clamp=(v:number)=>Math.min(1,Math.max(0,v));

export class Skywriting{
  age=0;
  private stars;
  constructor(public words:string){
    this.stars=constellation(words);
  }
  step(dt:number,dust:Fireworks,w:number,h:number){
    const before=this.age;
    this.age+=dt;
    for(let i=0;i<9;i++){
      const start=.69+i*.51;
      if(before<start&&this.age>=start){
        const side=i%2?-1:1;
        const x=w*side*(.49+.33*Math.sin(i+1.3)**2);
        const y=h*(i%3===0?-.63:i%3===1 ? .18 :-.34);
        dust.fire({x,y},Math.min(w*.26,85+i%3*23));
      }
    }
  }
  draw(c:Ink,w:number,h:number,detail=0){
    const t=this.age,base=h*.61,top=-h*.2;
    const scale=Math.min(.85,w*1.63/this.stars.width,h*.54/185);
    c.save();c.globalCompositeOperation='lighter';
    for(let k=0;k<5;k++){
      const u=t-k*.066;
      if(u<0||u>1.25)continue;
      const p=clamp(u/.95),tip=base+(top-base)*(1-(1-p)**2);
      const x=(k-2)*w*(.06+.096*p);
      c.globalAlpha=clamp((1.25-u)*3.3);
      glow(c,x,tip,42,'#ffaa489d');sparkle(c,x,tip,14,'#fff59b');
      for(let i=0;i<44;i++){
        const f=i/44,a=f*.46;
        const y=base+(top-base)*(1-(1-clamp(p-a))**2);
        circle(c,x-(k-2)*w*.096*a+f*Math.cos(k*57+i*11)*8,y,1.8-f*1.4,i%3?'#ffab45':'#fffcea');
      }
    }
    c.translate(0,top);
    const dissipate=clamp((t-4.5)/1.9);
    const size=Math.max(1,scale*(this.stars.width>610?3:2.35));
    if(t>.84){
      c.globalAlpha=clamp((t-.84)*1.7)*(1-dissipate);
      c.scale(1,.34);glow(c,0,0,w*.91,'#ff8b341a');c.scale(1,1/.34);
      for(const s of this.stars.lights){
        const a=clamp((t-.84-s.delay)*1.6);
        if(!a)continue;
        const spread=(1-a)**3;
        const x=scale*s.x*(1-spread)+s.drift*(48*spread+dissipate*68);
        const y=scale*s.y*(1-spread)+spread*60*Math.sin(s.x)+dissipate**2*180*s.intensity;
        const flash=1+.37*Math.sin(s.delay*90+t*5);
        c.globalAlpha=a*clamp(1.4-dissipate*(1.37+s.delay*.55))*s.intensity;
        if(detail<2||s.intensity>.76)circle(c,x,y,size*2.6,'#ff83373a');
        if(detail===2){
          c.fillStyle=s.intensity>.71?'#fffdec':'#ffcb60';
          c.fillRect(x-size,y-size,2*size,2*size);
        }else circle(c,x,y,size*flash,s.intensity>.71?'#fffdec':'#ffcb60');
        if(s.intensity>.951)sparkle(c,x,y,size*3.8*flash,'#fffddd');
      }
    }
    c.restore();
  }
}
