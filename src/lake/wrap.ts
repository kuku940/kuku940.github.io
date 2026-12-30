import {wrapSky} from './gift.mjs';
import type {Artwork} from './pigments';

export function giftPanel(dialog:HTMLDialogElement,current:()=>Artwork,
                          miniature:(canvas:HTMLCanvasElement,work:Artwork)=>void){
  const get=<T extends HTMLElement=HTMLButtonElement>(s:string)=>dialog.querySelector<T>(s)!;
  const panel=get<HTMLElement>('#wrap-sky'),editor=get<HTMLElement>('.book');
  const start=get('#give'),back=get('#gift-back'),copy=get('#copy-sky');
  const message=get<HTMLInputElement>('#gift-message'),fallback=get<HTMLInputElement>('#sky-url');
  const link=get<HTMLAnchorElement>('#try-sky'),status=get<HTMLElement>('#wrap-note');
  let revision=0;
  function refresh(){
    revision++;
    fallback.hidden=true;fallback.value='';
    const hash=wrapSky(current(),message.value.trim());
    status.textContent=hash?'':'请调整星座名字或留言后再试。';
    copy.disabled=!hash;
    if(hash)link.href=location.pathname+hash;
    else link.removeAttribute('href');
  }
  start.onclick=()=>{
    if(!current().lines.length)return;
    editor.hidden=true;
    panel.hidden=false;
    dialog.setAttribute('aria-labelledby','gift-title');
    dialog.scrollTop=0;
    const work=current();
    get<HTMLElement>('#gift-name').textContent=work.name||'一份星光';
    miniature(get<HTMLCanvasElement>('#wrap-sky canvas'),work);
    refresh();
    back.focus({preventScroll:true});
  };
  message.oninput=refresh;
  copy.onclick=async()=>{
    if(!link.hasAttribute('href'))return;
    const turn=++revision;
    const url=link.href;
    try{
      await navigator.clipboard.writeText(url);
      if(turn!==revision)return;
      fallback.hidden=true;
      status.textContent='链接已复制，发给想送的人吧。';
    }catch{
      if(turn!==revision)return;
      status.textContent='请手动复制选中的链接。';
      fallback.hidden=false;
      fallback.value=url;
      fallback.focus();fallback.select();
    }
  };
  function leave(){
    if(panel.hidden)return;
    revision++;
    message.value=fallback.value=status.textContent='';
    fallback.hidden=panel.hidden=true;
    link.removeAttribute('href');
    editor.hidden=false;
    dialog.setAttribute('aria-labelledby','draw-title');
    dialog.scrollTop=0;
    if(dialog.open)start.focus({preventScroll:true});
  }
  back.onclick=leave;
  dialog.addEventListener('keydown',e=>{
    if(!panel.hidden&&!e.isComposing&&e.key==='Escape'){
      e.preventDefault();
      leave();
    }
  });
  dialog.addEventListener('close',leave);
}
