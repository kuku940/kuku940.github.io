import {update,type Photo} from './shelf';
import {places,dated} from './manifest.mjs';
import {frame} from './frame';

export function discard(current:()=>Photo|undefined,removed:(row:Photo)=>void){
  const dialog=document.querySelector<HTMLDialogElement>('#confirm')!;
  const confirm=document.querySelector<HTMLButtonElement>('#remove-now')!;
  const cancel=document.querySelector<HTMLButtonElement>('#cancel-remove')!;
  const details=document.querySelector<HTMLElement>('#which')!;
  const warning=document.querySelector<HTMLElement>('#remove-error')!;
  const miniature=frame(document.querySelector<HTMLImageElement>('#miniature')!);
  let target:Photo|undefined;
  const busy=(on:boolean)=>{
    confirm.disabled=cancel.disabled=on;
  };
  const release=()=>{
    target=undefined;miniature.clear();dialog.close();
  };
  document.getElementById('discard')!.onclick=()=>{
    const row=current();
    if(!row||dialog.open)return;
    target=row;
    details.textContent=places[row.place].title+' · '+dated(row.added)+' · #'+row.id;
    warning.textContent='';
    busy(false);
    dialog.showModal();
    miniature.show(row).catch(()=>{
      if(target===row)warning.textContent='预览不可用，请核对照片编号。';
    });
  };
  dialog.oncancel=e=>{
    e.preventDefault();
    if(!cancel.disabled)release();
  };
  cancel.onclick=release;
  confirm.onclick=async()=>{
    // Never look up the current index again: a different tab may have
    // changed the order between opening and confirming.
    const row=target;
    if(!row||confirm.disabled)return;
    busy(true);
    try{
      if(!await update(row,'remove')){
        warning.textContent='这张照片已变更，请关闭并刷新相册。';
        cancel.disabled=false;
        cancel.focus();
        return;
      }
    }catch{
      warning.textContent='删除失败，请稍后再试。';
      busy(false);
      cancel.focus();
      return;
    }
    release();
    removed(row);
  };
}
