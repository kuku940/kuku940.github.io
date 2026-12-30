import {paintSky} from './sky';
import {launchUrl,recentUrl} from '../play/catalog';

const chart=document.querySelector<HTMLElement>('.chart')!;
const canvas=chart.querySelector('canvas')!;
const pilot=chart.querySelector<SVGElement>('#pilot')!;
const nodes=Array.from(chart.querySelectorAll<HTMLAnchorElement>('.station'));
const pass=document.querySelector<HTMLElement>('.pass')!;
const depart=pass.querySelector<HTMLAnchorElement>('#depart')!;
const guide=pass.querySelector<HTMLButtonElement>('#guide')!;
const legend=document.querySelector<HTMLElement>('.legend')!;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let current=-1;
let flight:Animation|undefined;
const label=(node:Element)=>node.querySelector('b')!.textContent!;
const number=(i:number)=>String(i+1).padStart(2,'0');
function move(animate:boolean){
  const node=nodes[current];
  const box=chart.getBoundingClientRect();
  const from=pilot.getBoundingClientRect();
  const at=node.getBoundingClientRect();
  const x=at.x-box.x+at.width*(at.x-box.x>box.width*.7 || current===0 ? .1 : .9);
  const y=Math.max(30,at.y-box.y+at.height*.09);
  flight?.cancel();
  pilot.style.left=x+'px';
  pilot.style.top=y+'px';
  pilot.style.visibility='visible';
  if(!animate||reduced.matches||document.documentElement.dataset.motion==='off')return;
  const dx=from.x+from.width/2-box.x-x;
  const dy=from.y+from.height/2-box.y-y;
  flight=pilot.animate([
    {transform:`translate(-50%,-50%) translate(${dx}px,${dy}px)`},
    {transform:`translate(-50%,-50%) translate(${dx*.45}px,${Math.max(20-y,dy*.45-52)}px) rotate(${dx>0?-17:17}deg)`},
    {transform:'translate(-50%,-50%)'}
  ],{duration:540,easing:'cubic-bezier(.36,.08,.26,1)'});
}
function choose(index:number,animate=true){
  nodes[current]?.removeAttribute('aria-current');
  current=index;
  const node=nodes[index];
  node.setAttribute('aria-current','true');
  pass.querySelector('h2 small')!.textContent='№ '+number(index);
  pass.querySelector('h2 span')!.textContent=label(node);
  pass.querySelector('p')!.textContent=node.dataset.hint!;
  depart.href=node.getAttribute('href')!;
  depart.setAttribute('aria-label','出发去'+label(node));
  move(animate);
}
function select(index:number){
  history.replaceState(history.state,'','#'+nodes[index].dataset.id);
  choose(index);
}
function refresh(){
  let visited=0,available=true;
  nodes.forEach(node=>{
    let played=false;
    try{
      const stamp=Number(localStorage.getItem('bubu:recent:'+node.dataset.key));
      played=Number.isSafeInteger(stamp)&&stamp>0;
    }catch{available=false}
    node.toggleAttribute('data-visited',played);
    node.setAttribute('aria-label',label(node)+(played?'，玩过':''));
    if(played)visited++;
    node.href=played?recentUrl(node.dataset.key!):launchUrl(node.dataset.key!);
  });
  document.querySelector('#tally')!.textContent=String(visited);
  legend.textContent=available?'点地图选站，再点一次出发。足迹来自这台设备的游玩记录。':'点地图选站，再点一次出发。浏览器暂时无法读取足迹。';
  const hashIndex=nodes.findIndex(node=>node.dataset.id===location.hash.slice(1));
  const first=nodes.findIndex(node=>!node.hasAttribute('data-visited'));
  choose(hashIndex>=0?hashIndex:Math.max(0,first),false);
}
for(const [i,node] of nodes.entries()){
  node.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||current===i)return;
    event.preventDefault();
    select(i);
  });
  node.addEventListener('keydown',event=>{
    const row=Math.floor(i/3);
    const column=row===1?5-i:i%3;
    const dirs:Record<string,number[]>={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
    if(!Object.hasOwn(dirs,event.key))return;
    event.preventDefault();
    const [dr,dc]=dirs[event.key];
    const r=(row+dr+3)%3,c=(column+dc+3)%3;
    const next=3*r+(r===1?2-c:c);
    nodes[next].focus({preventScroll:true});
    select(next);
  });
}
guide.onclick=()=>{
  const next=nodes.findIndex((_,i)=>i>0&&!nodes[(current+i)%nodes.length].hasAttribute('data-visited'));
  select((current+(next<0?1:next))%nodes.length);
};
pass.hidden=false;
legend.hidden=false;
refresh();
addEventListener('pageshow',refresh);
addEventListener('hashchange',refresh);
addEventListener('storage',refresh);
new ResizeObserver(()=>{paintSky(canvas);move(false)}).observe(chart);
function freeze(){
  const inactive=document.hidden || chart.hasAttribute('data-away') || !!document.querySelector('dialog[open]');
  chart.toggleAttribute('data-still',inactive);
  if(inactive)flight?.finish();
}
new IntersectionObserver(([entry])=>{chart.toggleAttribute('data-away',!entry.isIntersecting);freeze()}).observe(chart);
document.addEventListener('visibilitychange',freeze);
new MutationObserver(freeze).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
