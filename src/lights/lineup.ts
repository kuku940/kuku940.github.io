import {loans} from '../haven/constellations.mjs';
import {starlight} from '../haven/starlight';
import {entry,drawings,capacity} from '../lake/folios.mjs';
import type {Artwork} from '../lake/pigments';

type Card={work:Artwork;key:string;raw:string};
export function lineup(freeze:()=>void,resume:()=>void,change:(work:Artwork|undefined,focus:boolean)=>void){
  const dialog=document.querySelector<HTMLDialogElement>('#casting')!;
  const cast=document.querySelector<HTMLButtonElement>('#cast')!;
  const builtins=document.getElementById('loan')!;
  const list=document.getElementById('works')!;
  const note=document.getElementById('availability')!;
  const status=document.getElementById('changed')!;
  let active:Card|undefined;

  function valid(card:Card){
    if(loans.some(item=>item.key===card.key))return true;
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
    button.setAttribute('aria-pressed',String(active?.key===card.key));
    button.onclick=()=>show(card);
    icon.width=252;icon.height=140;icon.setAttribute('aria-hidden','true');
    const pen=icon.getContext('2d');
    if(pen)starlight(work)(pen,126,73,192,100,0);
    button.append(icon,name);
    return button;
  }
  function refresh(){
    builtins.replaceChildren(...loans.map(preview));
    list.replaceChildren();
    try{
      const cards=drawings(localStorage).slice(0,capacity);
      list.replaceChildren(...cards.map(preview));
      note.textContent=cards.length?'':'在星座画室存好一幅画，就能带来加演。';
    }catch{note.textContent='暂时读不到本机画册，可以选上面的星座。'}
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
  addEventListener('storage',reconcile);
  addEventListener('pageshow',reconcile);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reconcile()});
  return dialog;
}
