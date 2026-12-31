import {sketch,publish} from './layout';
import {selection} from './selection.mjs';
import {frame} from './frame';
import {dated,places} from './manifest.mjs';
import type {Photo} from './shelf';

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const dialog=get<HTMLDialogElement>('press');
const cat=document.querySelector<HTMLImageElement>('#guide .invite img')!;
const sheet=get<HTMLCanvasElement>('draft');
const caption=get<HTMLInputElement>('motto');
const previous=get<HTMLButtonElement>('prev-set'),next=get<HTMLButtonElement>('next-set');
const reverse=get<HTMLButtonElement>('reverse'),make=get<HTMLButtonElement>('expose');
const close=get<HTMLButtonElement>('close-press');
const save=get<HTMLAnchorElement>('save-issue'),note=get('press-note'),blank=get('blank');
const colors=[...dialog.querySelectorAll<HTMLButtonElement>('[data-edition]')];
const slots=[...dialog.querySelectorAll<HTMLButtonElement>('.shot')].map(button=>({
  button,picture:frame(button.querySelector('img')!),badge:button.querySelector('b')!
}));

export function edit(photos:Photo[],current:number){
  const pick=selection(photos,current);
  if(!pick||dialog.open)return;
  const chosen=pick;
  const arrange=get('arrange'),decorate=get('decorate');
  function panel(styling:boolean){
    dialog.toggleAttribute('data-decorate',styling);
    arrange.setAttribute('aria-pressed',String(!styling));
    decorate.setAttribute('aria-pressed',String(styling));
  }
  panel(false);
  arrange.onclick=()=>panel(false);
  decorate.onclick=()=>panel(true);
  const draft=sketch(sheet);
  let edition=0,version=0,url='',saved=false,alive=true,request=0;
  const settings=()=>({edition,caption:caption.value,rows:chosen.picked,cat:cat.naturalWidth?cat:null});
  const invalidate=()=>{
    ++version;
    cancelAnimationFrame(request);
    save.hidden=true;
    save.removeAttribute('href');
    if(url){
      const prev=url;
      if(saved)setTimeout(()=>URL.revokeObjectURL(prev),15000);
      else URL.revokeObjectURL(prev);
    }
    saved=false;url='';
    make.hidden=false;make.disabled=true;
  };
  function done(){
    if(!alive)return;
    alive=false;
    invalidate();
    draft.dispose();
    caption.value='';sheet.hidden=true;
    for(const {button,picture} of slots){button.onclick=null;picture.clear()}
    for(const item of colors)item.onclick=null;
    arrange.onclick=decorate.onclick=reverse.onclick=next.onclick=previous.onclick=make.onclick=save.onclick=caption.oninput=close.onclick=null;
    dialog.onclose=dialog.oncancel=null;
    if(!get('photos').hidden)get('compose').focus({preventScroll:true});
  }
  function exit(){dialog.close();done()}
  function refresh(){
    invalidate();
    const id=version;
    const count=chosen.picked.length;
    get('picked-count').textContent=count+' / 4';
    reverse.disabled=count<2;
    for(const [i,color] of colors.entries())color.setAttribute('aria-pressed',String(edition===i));
    for(const [i,item] of chosen.visible.entries()){
      const n=chosen.rank(item.id);
      slots[i].button.setAttribute('aria-pressed',String(!!n));
      slots[i].badge.textContent=n?String(n):'';
    }
    if(!count){
      sheet.hidden=true;blank.hidden=false;blank.textContent='点选照片，最多四张';
      note.textContent='从下面选一张喜欢的照片。';
      return;
    }
    note.textContent='预览仅在本机生成';
    request=requestAnimationFrame(async()=>{
      try{
        if(!await draft.render(settings())||version!==id)return;
        sheet.hidden=false;blank.hidden=true;make.disabled=false;
      }catch{
        if(id!==version)return;
        blank.hidden=false;sheet.hidden=true;
        blank.textContent='有照片无法读取';
        note.textContent='请取消选中该照片或重新打开相册。';
      }
    });
  }
  const page=()=>{
    const visible:Photo[]=chosen.visible;
    get('sheet').textContent=(chosen.page+1)+' / '+chosen.sheets;
    previous.parentElement!.hidden=chosen.sheets<=1;
    slots.forEach(({button,picture},slot)=>{
      const row=visible[slot];
      button.hidden=!row;
      if(!row){picture.clear();return}
      const title=places[row.place].title+' · '+dated(row.added)+' · #'+row.id;
      button.setAttribute('aria-label',title);
      const n=chosen.rank(row.id);
      button.setAttribute('aria-pressed',String(!!n));
      slots[slot].badge.textContent=n?String(n):'';
      button.onclick=()=>{
        if(!chosen.toggle(slot)){
          note.textContent='最多四张，点已选照片可以取消。';return;
        }
        refresh();
      };
      picture.show(row).catch(()=>{if(alive)note.textContent='有照片已移除，请重新选片。'});
    });
  };
  make.onclick=async()=>{
    const id=version;
    make.disabled=true;
    note.textContent='正在用原图冲印…';
    try{
      const result=await publish(settings(),()=>version!==id);
      if(!result||id!==version)return;
      url=URL.createObjectURL(result.blob);
      save.href=url;
      save.hidden=false;make.hidden=true;
      note.textContent=result.width+' × '+result.height+' · PNG';
      if(document.activeElement===make||document.activeElement===document.body)save.focus({preventScroll:true});
    }catch{
      if(id!==version)return;
      make.disabled=false;
      note.textContent='未能冲印，请重新打开或减少照片。';
    }
  };
  save.onclick=()=>{saved=true};
  previous.onclick=()=>{chosen.go(-1);page()};
  next.onclick=()=>{chosen.go(1);page()};
  reverse.onclick=()=>{chosen.reverse();refresh()};
  colors.forEach((el,i)=>el.onclick=()=>{edition=i;refresh()});
  caption.oninput=refresh;
  close.onclick=exit;
  dialog.oncancel=e=>{e.preventDefault();exit()};
  dialog.onclose=()=>{if(!dialog.open)done()};
  dialog.showModal();
  dialog.scrollTop=0;
  page();refresh();
  return (all:Photo[])=>{
    if(!alive||chosen.validIn(all))return;
    exit();
    get('feedback').textContent='所选照片已变更，请重新选择。';
  };
}
