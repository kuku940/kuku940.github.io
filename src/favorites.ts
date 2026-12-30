const bag=document.querySelector<HTMLElement>('[data-favorites]')!;
const get=<T extends HTMLElement=HTMLElement>(s:string)=>bag.querySelector<T>(s)!;
const list=get('#shelf-items');
const restore=get('.restore'),undo=get<HTMLButtonElement>('[data-undo]');
let removed:{key:string,stamp:number,button:HTMLButtonElement}|undefined;
function dismiss(){
  const hadFocus=restore.contains(document.activeElement);
  restore.hidden=true;
  removed=undefined;
  if(hadFocus)(list.querySelector<HTMLElement>('.row:not([hidden]) h3 a')??get('[data-empty] a')).focus();
}
function checkUndo(){
  if(!removed)return;
  try{
    if(localStorage.getItem(removed.key)===String(removed.stamp))return;
  }catch{}
  dismiss();
}
document.addEventListener('bubu:favorite',event=>{
  const {key,stamp,button,keyboard}=(event as CustomEvent).detail;
  if(!list.contains(button))return;
  if(stamp>0){checkUndo();return}
  removed={button,key,stamp};
  const name=button.closest('.row').querySelector('h3').textContent.trim();
  get('.restore span').textContent='已移除「'+name+'」';
  restore.hidden=false;
  if(keyboard)undo.focus({preventScroll:true});
});
undo.onclick=()=>{
  if(!removed)return;
  const {key,stamp,button}=removed;
  try{
    // A different tab or cloud sync may already have superseded this removal.
    if(localStorage.getItem(key)!==String(stamp)){dismiss();return}
    button.click();
    if(button.getAttribute('aria-pressed')==='true'){
      button.focus();
      dismiss();
    }
  }catch{dismiss()}
};
get('[data-dismiss]').onclick=dismiss;
restore.onkeydown=e=>{if(e.key==='Escape')dismiss()};
addEventListener('storage',checkUndo);
addEventListener('pageshow',checkUndo);
export {};
