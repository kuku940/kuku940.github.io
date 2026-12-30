import {whale} from './whale.mjs';
import {openSky,wrapSky} from './gift.mjs';
import type {Artwork} from './pigments';

interface Host{
  hang:(work:Artwork)=>void;
  leave:()=>void;
  edit:(work:Artwork)=>void;
}

// The public letter can be redrawn, photographed and re-sent like any gift.
const invitation:{work:Artwork,message:string}={
  work:whale,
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
  get('show-gift').onclick=()=>{
    // Only the shape and colour travel in the fragment, never the note or title.
    const drawing=wrapSky({...work,name:''});
    if(drawing)location.assign('/lights/'+drawing);
  };
  get('take-gift').onclick=()=>host.edit(work);
  open.focus({preventScroll:true});
  return true;
}
