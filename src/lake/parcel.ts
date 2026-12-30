import {openSky} from './gift.mjs';
import type {Artwork} from './pigments';

interface Host{
  hang:(work:Artwork)=>void;
  leave:()=>void;
  edit:(work:Artwork)=>void;
}

// The public letter can be redrawn, photographed and re-sent like any gift.
const invitation:{work:Artwork,message:string}={
  work:{name:'云鲸座',ink:1,lines:[
    [[-161,16],[-151,-19],[-124,-45],[-88,-58],[-48,-60],[-12,-49],[19,-31],[46,-4],[78,14],[102,11],
      [95,-14],[98,-44],[119,-26],[126,-7],[144,-24],[172,-28],[166,-1],[150,19],[125,29],
      [111,54],[79,73],[34,87],[-21,91],[-79,83],[-125,65],[-151,44],[-161,16]],
    [[-161,16],[-140,22],[-118,17]],
    [[-108,-12],[-99,-6],[-87,-12]],
    [[-41,47],[-28,69],[2,81],[8,64],[-7,50]],
    [[-63,-65],[-78,-86],[-97,-88]],
    [[-52,-72],[-52,-92],[-44,-110]],
    [[-39,-69],[-20,-83],[-2,-80]]
  ]},
  message:'让小鲸鱼陪你游一会儿。今晚的星星，分你一半。'
};

export function deliver(root:HTMLElement,hash:string,host:Host){
  const present=hash==='#letter'?invitation:openSky(hash);
  if(!present)return false;
  const {work,message}=present;
  const get=<T extends HTMLElement=HTMLButtonElement>(id:string)=>root.querySelector<T>('#'+id)!;
  const sealed=get<HTMLElement>('sealed'),letter=get<HTMLElement>('unsealed');
  const words=get<HTMLElement>('sky-words');
  sealed.hidden=false;letter.hidden=true;
  root.hidden=false;
  root.removeAttribute('data-open');
  root.setAttribute('aria-label','星湖来信');
  words.textContent=message||'给你一片会发光的夜空。';
  const open=get('untie');
  open.onclick=()=>{
    sealed.hidden=true;
    letter.hidden=false;
    root.setAttribute('data-open','');
    host.hang(work);
    words.focus({preventScroll:true});
  };
  get('again').onclick=()=>host.hang(work);
  get('skip-letter').onclick=get('see-lake').onclick=host.leave;
  get('take-gift').onclick=()=>host.edit(work);
  open.focus({preventScroll:true});
  return true;
}
