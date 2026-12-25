import {type Stage,visible,rand,tau,ease} from './stage';
import {glint,shine} from './leviathan';

export function gravity(s:Stage){
  const {width:w,height:h}=s;
  const cx=w*.5,cy=h*.48,R=Math.min(95,w*.144,h*.14);
  const targets=visible('.brand img,.tools > a > svg,.tools > button:not(#display-settings) > svg,.home-links svg,.forecast button svg,.section svg,.launchpad span svg,.kicker svg,.browse button svg,.port h2 svg,.caption svg,.row button svg,.shore button svg,.shore-links svg,.sky-pin,.plane,.twinkle')
    .filter(({box})=>box.width<130 && box.y>4).slice(0,18);
  for(const [i,{element,box:b}] of targets.entries()){
    const clone=element.cloneNode(true) as HTMLElement;
    const style=getComputedStyle(element);
    clone.removeAttribute('class');clone.removeAttribute('id');
    Object.assign(clone.style,{color:style.color,background:style.backgroundColor,borderRadius:style.borderRadius,
      padding:style.padding,display:'block',width:'100%',height:'100%'});
    const token=s.add('orbit-speck','',b.x,b.y,b.width);
    token.style.height=b.height+'px';token.append(clone);
    const dx=cx-b.x-b.width/2,dy=cy-b.y-b.height/2;
    const phase=Math.atan2(-dy,-dx);
    const keys:Keyframe[]=[];
    for(let j=0;j<=80;j++){
      const p=j/80, capture=ease(p,.1+.009*i,.55),release=ease(p,.702,.92+i*.003);
      const a=phase+capture*1.9+ease(p,.22,.72)*6.7;
      const r=R*(1.5+.41*(i%3))*(1-.45*ease(p,.61,.7))+R*3.2*Math.sin(release*Math.PI);
      const mix=capture*(1-release);
      const x=(dx+Math.cos(a)*r)*mix;
      const y=(dy+Math.sin(a)*r*.82)*mix-24*Math.sin(Math.PI*ease(p,0,.3))+Math.sin(ease(p,.92,1)*Math.PI)*5;
      keys.push({translate:x+'px '+y+'px',rotate:(mix*400)+'deg',scale:1+mix*(Math.min(1.55,30/b.width)-1)});
    }
    s.animate(element,[{opacity:0},{opacity:0}],6400);
    s.animate(token,keys,6400);
  }
  s.add('sneeze','阿嚏！',cx+R*.21,cy-R*.9);
  let poke=-1;
  s.tap=(x,y)=>{
    if(s.time()<.8||s.time()>4.4||Math.hypot(x-cx,y-cy)>R*1.55)return false;
    if(s.time()-poke>.4)poke=s.time();
    return true;
  };
  const dust=Array.from({length:66},()=>[rand(0,tau),rand(1.1,3.4),rand(1,5)]);
  s.surface((c,t)=>{
    const grow=ease(t,.46,2),collapse=ease(t,4.2,4.59),puff=ease(t,4.59,5.55);
    const tickle=ease(t,poke,poke+.4);
    const r=R*grow*(1-collapse*.62)*(1-puff)*(1+.17*Math.sin(tickle*tau));
    if(!r)return;
    c.translate(cx,cy);
    c.rotate(-.22);c.globalAlpha=grow*(1-puff);
    shine(c,0,0,r*4,'#251159ee');shine(c,0,0,r*2.3,'#fb7671ee');
    for(const [phase,radius,size] of dust){
      const a=phase+t*1.7;
      glint(c,Math.cos(a)*r*radius,Math.sin(a)*r*radius*.74,size,'#fff7a8');
    }
    const arc=(radius:number,ratio:number,color:string,start:number,end:number,weight:number)=>{
      c.beginPath();c.ellipse(0,0,radius,ratio*radius,0,start,end);
      c.strokeStyle=color;c.lineWidth=weight;c.stroke();
    };
    arc(r*2.3,.3,'#fc8546',0,tau,9);arc(r*2.62,.32,'#ffdc8d',0,tau,2);
    c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle='#080b28';c.fill();
    arc(r,1,'#ffc756',0,tau,r*.23);arc(r*.89,1,'#fffdf0',0,tau,r*.06);
    for(let j=0;j<12;j++){
      const k=(j*.44+t*.91)%1;
      arc(r*(1.3+j*.129),.29,j%2?'#fff8aa':'#ff8263',k*2.2,k*2.2+.93,j%2?2:4);
    }
    arc(r*2.32,.26,'#fff6c6',0,Math.PI,r*.086);
    for(const x of [-.31,.31]){
      c.beginPath();c.moveTo((x+Math.sign(x)*.12)*r,-r*.28);c.lineTo(x*r,-r*.18);
      c.lineTo((x+Math.sign(x)*.12)*r,-r*.08);c.strokeStyle='#fff9c4';c.lineWidth=3;c.stroke();
    }
    if(tickle<1){
      arc(R*(1+tickle*2),1,'#ffffcd',0,tau,3*(1-tickle));
      glint(c,0,-r*.28,11*(1-tickle),'#ffdb70');
    }
    if(puff)arc(R*puff*3.2,1,'#fff1b3',0,tau,3);
  });
  return 6400;
}
