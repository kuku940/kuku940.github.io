import type {Universe,Point} from './universe';
import type {Orb} from './orbits';
import {wishText} from './wish';
import {galaxyKey as key} from './catalog';

export function seedFrom(hash:string){
  const raw=new URLSearchParams(hash.slice(1)).get('seed');
  return raw&&/^\d{1,5}$/.test(raw)&&Number(raw)<65521?Number(raw):undefined;
}

// Keep one named moment, never the live trails or simulation history.
function read(){
  try{
    const {seed,bodies}=JSON.parse(localStorage.getItem(key)||'null');
    if(seed!==undefined&&(!Number.isInteger(seed)||seed<0||seed>65520))return;
    if(!Array.isArray(bodies)||!bodies.length||bodies.length>36)return;
    const stars:Orb[]=[];
    for(const {x,y,vx,vy,r,color,orbit,kind,mass,name} of bodies){
      if(![x,y,vx,vy,r,mass,orbit??0].every(n=>Number.isFinite(n)&&Math.abs(n)<1e5)
        ||r<1||r>36||mass<=0||!['ocean','rings','comet'].includes(kind)
        ||typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))return;
      stars.push({x,y,vx,vy,r,color,orbit,kind,mass,trail:[],name:typeof name==='string'?wishText(name):undefined});
    }
    return {seed,stars};
  }catch{}
}

export function registry(root:HTMLElement,world:Universe,freeze:()=>()=>void,render:()=>void,notice:(s:string)=>void){
  const dialog=root.querySelector<HTMLDialogElement>('#christen')!;
  const field=dialog.querySelector<HTMLInputElement>('#star-name')!;
  const list=dialog.querySelector('select')!;
  const restore=root.querySelector<HTMLButtonElement>('#my-stars')!;
  const label={ocean:'海洋星',rings:'巨行星',comet:'彗星'};
  let resume:(()=>void)|undefined;
  function choose(){
    field.value=world.bodies[list.selectedIndex].name||'';
    field.setCustomValidity('');
    field.select();
  }
  function open(body?:Orb){
    if(!world.bodies.length){notice('先放一颗星星吧');return}
    resume=freeze();
    list.replaceChildren(...world.bodies.map((b,i)=>new Option((i+1)+' · '+(b.name||label[b.kind!]),String(i))));
    list.selectedIndex=body?world.bodies.indexOf(body):list.length-1;
    dialog.showModal();choose();
  }
  list.onchange=choose;
  field.oninput=()=>field.setCustomValidity('');
  root.querySelector<HTMLButtonElement>('#name-star')!.onclick=()=>open();
  dialog.querySelector<HTMLButtonElement>('#dismiss')!.onclick=()=>dialog.close();
  dialog.onclose=()=>{resume?.();resume=undefined};
  dialog.querySelector('form')!.onsubmit=e=>{
    e.preventDefault();
    const name=wishText(field.value);
    if(!name){field.setCustomValidity('写一个看得见的名字吧');field.reportValidity();return}
    world.bodies[list.selectedIndex].name=name;
    try{
      localStorage.setItem(key,JSON.stringify({seed:world.originSeed,bodies:world.bodies.map(({trail,...b})=>b)}));
      restore.hidden=false;
      localStorage.setItem('bubu:recent:/play/galaxy/',String(Date.now()));
      notice('已保存到「我的星系」');
    }catch{notice('浏览器无法保存，仅本次有效')}
    dialog.close();render();
    if(e.submitter?.id==='celebrate'){
      location.assign('/play/particles/#'+new URLSearchParams({wish:name}));
    }
  };
  restore.hidden=!read();
  restore.onclick=()=>{
    const saved=read();
    if(!saved){restore.hidden=true;notice('没找到保存的星系');return}
    try{localStorage.setItem('bubu:recent:/play/galaxy/',String(Date.now()))}catch{}
    world.originSeed=saved.seed;
    history.replaceState(null,'',location.pathname+location.search+(saved.seed===undefined?'':'#seed='+saved.seed));
    world.reset();world.bodies=saved.stars;
    delete root.dataset.mergers;
    render();notice('回到了取名的那一刻');
  };
  return (at:Point)=>{
    const hit=world.bodies.filter(b=>{
      const p=world.project(b);
      return Math.hypot(at.x-p.x,at.y-p.y)<Math.max(b.r*1.18,19);
    }).sort((a,b)=>b.y-a.y)[0];
    if(hit)open(hit);
    return !!hit;
  };
}
