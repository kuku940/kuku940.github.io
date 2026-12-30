import {drawings,keep,forget,capacity,sameDrawing,prefix} from './folios.mjs';
import type {Artwork} from './pigments';

type Item=ReturnType<typeof drawings>[number];
interface Studio{
  current:()=>Artwork;
  load:(work:Artwork)=>void;
  miniature:(canvas:HTMLCanvasElement,work:Artwork)=>void;
}

export function folio(dialog:HTMLDialogElement,studio:Studio){
  const get=<T extends HTMLElement=HTMLButtonElement>(s:string)=>dialog.querySelector<T>(s)!;
  const shelf=get<HTMLElement>('#folio'),editor=get<HTMLElement>('.book');
  const back=get('#folio-back'),open=get('#open-folio'),save=get('#file-work'),manage=get('#manage');
  const info=get<HTMLElement>('#file-note'),confirm=get<HTMLElement>('#file-confirm');
  const cells=[...shelf.querySelectorAll<HTMLButtonElement>('.sheet')];
  let list:Item[]=[],deleting=false,picked:Item|undefined;
  const title=(entry:Item)=>entry.work.name||'未命名星座';
  function update(message=''){
    picked=undefined;
    confirm.hidden=true;
    const work=studio.current();
    let canRead=true;
    try{list=drawings(localStorage)}catch{canRead=false;list=[]}
    if(!list.length)deleting=false;
    const duplicate=list.some(item=>sameDrawing(item.work,work));
    save.disabled=!canRead||!work.lines.length||list.length>=capacity||duplicate;
    save.hidden=deleting;
    get<HTMLElement>('#folio-title small').textContent=list.length+' / '+capacity;
    manage.disabled=!list.length;
    manage.setAttribute('aria-pressed',String(deleting));
    get<HTMLElement>('#manage span').textContent=deleting?'完成':'整理';
    shelf.toggleAttribute('data-managing',deleting);
    for(const [i,cell] of cells.entries()){
      const entry=list[i];
      cell.disabled=!entry;
      cell.querySelector('b')!.textContent=entry?title(entry):'';
      const canvas=cell.querySelector('canvas')!;
      if(!entry){
        cell.removeAttribute('aria-label');
        canvas.getContext('2d')!.clearRect(0,0,canvas.width,canvas.height);
        continue;
      }
      cell.setAttribute('aria-label',(deleting?'移除':'打开')+'「'+title(entry)+'」');
      studio.miniature(canvas,entry.work);
    }
    info.textContent=message||(!canRead?'本机存储不可用，仍然可以画画和拍照。':
      deleting?'选择要移除的星图。':duplicate?'这幅星图已经收好了。':
      list.length>=capacity?'星图册已满，整理后可以再存。':
      !list.length&&!work.lines.length?'先回画板画一幅星图吧。':
      list.length?'点一幅星图，回到画板。':'星图只会留在本机浏览器中。');
  }
  function leave(){
    picked=undefined;deleting=false;
    shelf.hidden=true;
    editor.hidden=false;
    dialog.setAttribute('aria-labelledby','draw-title');
    dialog.scrollTop=0;
    if(dialog.open)open.focus({preventScroll:true});
  }
  function cancel(){
    if(shelf.hidden)return;
    if(picked||deleting){
      deleting=false;update();manage.focus();
    }else leave();
  }
  open.onclick=()=>{
    editor.hidden=true;
    shelf.hidden=false;
    dialog.setAttribute('aria-labelledby','folio-title');
    update();dialog.scrollTop=0;
    back.focus({preventScroll:true});
  };
  back.onclick=leave;
  save.onclick=()=>{
    try{
      const result=keep(localStorage,studio.current());
      update(result==='saved'?'已存入本机，点星图可继续画。':result==='duplicate'?'这幅星图已经收好了。':'没有存入，请检查剩余位置。');
    }catch{update('未能保存，请检查本机存储空间。')}
    back.focus({preventScroll:true});
  };
  manage.onclick=()=>{deleting=!deleting;update()};
  cells.forEach((button,i)=>button.onclick=()=>{
    const item=list[i];
    if(!item)return;
    if(deleting){
      picked=item;
      info.textContent='删除「'+title(item)+'」？';
      confirm.hidden=false;
      get('#leave-file').focus();
      return;
    }
    leave();
    studio.load(item.work);
  });
  get('#leave-file').onclick=()=>{update();manage.focus()};
  get('#remove-file').onclick=()=>{
    if(!picked)return;
    deleting=false;
    try{
      update(forget(localStorage,picked)?'已从本机移除。':'这幅星图已经变动，请重新选择。');
    }catch{update('未能移除，请检查本机存储。')}
    back.focus({preventScroll:true});
  };
  dialog.addEventListener('keydown',e=>{
    if(!shelf.hidden&&e.key==='Escape'){e.preventDefault();cancel()}
  });
  dialog.addEventListener('close',leave);
  addEventListener('storage',e=>{
    if(!shelf.hidden&&(!e.key||e.key.startsWith(prefix))){
      update('本机星图已更新。');
      if(!shelf.contains(document.activeElement)||document.activeElement?.matches(':disabled,[hidden]'))back.focus();
    }
  });
}
