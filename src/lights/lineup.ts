import {openSky} from '../lake/gift.mjs';
import {loans} from '../haven/constellations.mjs';
import {starlight} from '../haven/starlight';
import {entry,drawings,capacity,prefix,encoreKey} from '../lake/folios.mjs';
import type {Artwork} from '../lake/pigments';

type Card={work:Artwork;key:string;raw:string};
export function lineup(freeze:()=>void,resume:()=>void,change:(work:Artwork|undefined,focus:boolean)=>void){
  const dialog=document.querySelector<HTMLDialogElement>('#casting')!;
  const cast=document.querySelector<HTMLButtonElement>('#cast')!;
  const builtins=document.getElementById('loan')!;
  const list=document.getElementById('works')!;
  const note=document.getElementById('availability')!;
  const status=document.getElementById('changed')!;
  const keys=new WeakMap<Element,string>();
  const invited=dialog.querySelector<HTMLButtonElement>('#invited')!;
  let active:Card|undefined,guest:Card|undefined;

  function valid(card:Card){
    if(card===guest||loans.some(item=>item.key===card.key))return true;
    try{return entry(localStorage,card.key)?.raw===card.raw}catch{return false}
  }
  function show(card?:Card){
    if(card&&!valid(card)){
      refresh();
      status.textContent='这幅画已更改，请重新选择。';
      return;
    }
    active=card;
    change(card?.work,true);
    dialog.close();
  }
  function preview(card:Card){
    const button=document.createElement('button');
    const icon=document.createElement('canvas');
    const name=document.createElement('span');
    const work=card.work;
    name.textContent=work.name||'无名星座';
    button.title=name.textContent;
    keys.set(button,card.key);
    button.setAttribute('aria-pressed',String(active?.key===card.key));
    button.onclick=()=>show(card);
    icon.width=252;icon.height=140;icon.setAttribute('aria-hidden','true');
    const pen=icon.getContext('2d');
    if(pen)starlight(work)(pen,126,73,192,100,0);
    button.append(icon,name);
    return button;
  }
  function refresh(){
    const focused=document.activeElement&&keys.get(document.activeElement);
    if(guest)invited.setAttribute('aria-pressed',String(active===guest));
    builtins.replaceChildren(...loans.map(preview));
    list.replaceChildren();
    try{
      const cards=drawings(localStorage).slice(0,capacity);
      list.replaceChildren(...cards.map(preview));
      note.textContent=cards.length?'':'在星座画室存好一幅画，就能带来加演。';
    }catch{note.textContent='暂时读不到本机画册，可以选上面的星座。'}
    if(focused){
      const options=Array.from(dialog.querySelectorAll('button'));
      (options.find(button=>keys.get(button)===focused)??dialog.querySelector<HTMLButtonElement>('#original')!).focus();
    }
  }
  function reconcile(){
    if(active&&!valid(active)){
      active=undefined;
      change(undefined,false);
    }
    if(dialog.open)refresh();
  }
  cast.onclick=()=>{
    freeze();
    status.textContent='';
    refresh();
    dialog.showModal();
    dialog.scrollTop=0;
  };
  dialog.querySelector<HTMLButtonElement>('#original')!.onclick=()=>show();
  dialog.querySelector<HTMLButtonElement>('#close-cast')!.onclick=()=>dialog.close();
  dialog.onclose=()=>{
    builtins.replaceChildren();list.replaceChildren();
    resume();
  };
  addEventListener('storage',e=>{if(e.key===null||e.key.startsWith(prefix))reconcile()});
  addEventListener('pageshow',reconcile);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reconcile()});
  function arrive(){
    const hash=location.hash;
    if(hash!=='#cast'&&!hash.startsWith('#sky='))return;
    let card:Card|null=null;
    if(hash==='#cast'){
      // Only the album sets a one-use reference. A copied link opens the picker.
      try{
        const key=sessionStorage.getItem(encoreKey);
        sessionStorage.removeItem(encoreKey);
        if(key)card=entry(localStorage,key);
      }catch{}
    }else{
      const gift=openSky(hash);
      if(gift){
        guest=card={key:'letter',work:{...gift.work,name:''},raw:''};
        invited.hidden=false;
        invited.onclick=()=>show(guest);
      }
    }
    try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
    if(card)show(card);
    else if(hash==='#cast')cast.click();
  }
  return {dialog,arrive};
}
