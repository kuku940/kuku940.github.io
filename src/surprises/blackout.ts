import {type Stage,clamp} from './stage';
import lantern from './lantern.svg?raw';
import {glint,tinyDoodles} from './chalk';

const socket='<svg viewBox="0 0 176 74" fill="none" stroke="#162047" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M1 48Q22 65 36 43M136 39Q155 19 175 40" stroke="#ffd464" stroke-width="10"/><path d="M39 17H63Q73 17 73 29V55Q73 62 64 62H39Q29 62 29 51V27Q29 17 39 17Z" fill="#ffd657"/><path d="M54 28V37M66 28V37M50 48Q57 55 65 48"/><g class="prong"><path d="M111 30H89M111 46H89" stroke="#fffadb" stroke-width="7"/><path d="M107 20H124Q146 20 146 39Q146 57 124 57H107Z" fill="#ff794c"/><path d="M118 27V49" stroke="#ffe4a7"/></g><path d="M81 14L76 5M91 15L99 6M86 9V2" stroke="#ffffaa"/></svg>';

export function blackout(s:Stage){
  const {width:w,height:h}=s;
  const size=Math.min(226,w*.41,h*.44);
  const cx=w-size-Math.min(48,w*.04),cy=h-size*.95+2;
  const x0=cx+size*76/240,y0=cy+size*186/240;
  const x=w*.29,y=h*.48;
  const shade=s.add('power-shade');
  const cat=s.add('rescuer',lantern+'<span>插头跑哪儿了？</span>',cx,cy,size);
  cat.querySelector('svg')!.style.overflow='visible';
  const torch=cat.querySelector<SVGGElement>('.torch')!;
  const plug=document.createElement('button');
  plug.type='button';plug.id='reconnect';plug.setAttribute('aria-label','接上插头，恢复供电');
  plug.innerHTML=socket;
  plug.style.left=x+'px';plug.style.top=y+'px';
  document.body.append(plug);
  s.clean.push(()=>plug.remove());
  const radius=Math.min(w*.26,h*.26,154);
  let plugged=0,tx=0,ty=0,px=x0*.5,py=y0*.56,lastMove=-9;
  function point(x:number,y:number){tx=x;ty=y;lastMove=s.time()}
  function restore(){
    if(plugged)return;
    plugged=s.time()||.01;
    plug.disabled=true;
    cat.querySelector('span')!.textContent='来电啦！';
    s.layer.classList.add('lit');
    s.wait(1250,s.finish);
  }
  plug.onclick=restore;
  window.addEventListener('pointermove',event=>point(event.clientX,event.clientY),{signal:s.signal,passive:true});
  s.tap=(x,y)=>{point(x,y);return true};
  s.wait(7300,restore);
  s.surface((c,t)=>{
    if(plugged){
      const k=clamp((t-plugged)/1.1);
      for(let i=0;i<21;i++){
        const a=i*2.4,r=radius*(1.5+i%4*.27)*Math.sqrt(k);
        glint(c,x+Math.cos(a)*r,y+Math.sin(a)*r,8*(1-k),i%3?'#ffed75':'#88ffff');
      }
      return;
    }
    if(t-lastMove>1.6){
      tx=t>5.35?x:w*(.4+.23*Math.sin(t*1.65));
      ty=t>5.35?y:h*(.42+.24*Math.cos(t*2.28));
    }
    px+=(tx-px)*.24;py+=(ty-py)*.24;
    const a=Math.atan2(y0-py,x0-px);
    torch.style.transform='rotate('+(clamp(a,-.19,1.65)-.47)+'rad)';
    shade.style.background='radial-gradient(circle '+radius+'px at '+px+'px '+py+'px,#ffe7940d,#fff0b52b 55%,#041033b8 89%,#020820e6)';
    plug.style.opacity=String(clamp(1.24-Math.hypot(px-x,py-y)/radius,.14,1));
    tinyDoodles(c,w,h,px,py,radius);
  });
  return 8800;
}
