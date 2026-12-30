import {drawings,prefix,pinKey,previewKey} from '../lake/folios.mjs';
import {loans,pin,pinned} from './constellations.mjs';
import {starlight} from './starlight';
import {draw,type Scene} from './paint';
import styles from './gallery.css?inline';

type Entry=ReturnType<typeof drawings>[number];
type View={scene:Scene,time:number,angle:number};
const title=(item:Entry)=>item.work.name||'未命名星座';

export function gallery(root:HTMLElement,snapshot:()=>View,finish:()=>void){
  const room=root.closest('dialog')!;
  root.innerHTML=`
    <style>${styles}</style>
    <div class="preview">
      <canvas id="star-window" width="1220" height="670" role="img"></canvas>
      <span>明信片预览</span>
    </div>
    <div class="portfolio">
      <div class="shelves" role="group" aria-label="挑选星座">
        <button id="borrowed">借一幅</button>
        <button id="own-stars">我的星图</button>
        <a href="/lake/#draw">去画一幅 ↗</a>
      </div>
      <div class="rack" role="group" aria-label="预览星座"></div>
      <div class="decision">
        <p role="status" id="star-note"></p>
        <button id="place-star">挂到小宇宙</button>
      </div>
    </div>`;
  const get=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
  const outer=get<HTMLCanvasElement>('#star-window');
  const ctx=outer.getContext('2d')!;
  ctx.scale(2,2);
  const borrowed=get<HTMLButtonElement>('#borrowed'),personal=get<HTMLButtonElement>('#own-stars');
  const rack=get('.rack'),note=get('#star-note'),action=get<HTMLButtonElement>('#place-star');
  let mine:Entry[]=[],current:Entry|null=null,selection:Entry;
  let shared=true,available=true;
  let view:View;
  function choose(item:Entry){
    selection=item;
    const {scene,time,angle}=view;
    draw(ctx,610,335,{...scene,art:starlight(item.work)},time,angle,true);
    outer.setAttribute('aria-label',title(item)+'的星球明信片预览');
    const chosen=current?.key===item.key;
    action.textContent=chosen?'摘下星座':'挂到小宇宙';
    action.toggleAttribute('data-remove',chosen);
    action.disabled=!available;
    note.textContent=!available?'仅可预览，浏览器存储不可用。':chosen?
      '「'+title(item)+'」正在天上。':'「'+title(item)+'」只在本机保存。';
    for(const [i,slot] of [...rack.children].entries()){
      slot.setAttribute('aria-pressed',String((shared?loans:mine)[i]===selection));
    }
  }
  function display(borrow:boolean){
    shared=borrow;
    borrowed.setAttribute('aria-pressed',String(shared));
    personal.setAttribute('aria-pressed',String(!shared));
    const entries=shared?loans:mine;
    rack.replaceChildren();
    for(const [i,item] of entries.entries()){
      const slot=document.createElement('button');
      const image=document.createElement('canvas');
      image.width=320;image.height=186;image.setAttribute('aria-hidden','true');
      starlight(item.work)(image.getContext('2d')!,160,94,232,134);
      const label=document.createElement('b');
      label.textContent=title(item);
      slot.title=title(item);
      slot.toggleAttribute('data-current',item.key===current?.key);
      slot.append(image,label);
      slot.onclick=()=>choose(item);
      slot.onkeydown=e=>{
        const delta=({ArrowLeft:-1,ArrowRight:1,ArrowDown:3,ArrowUp:-3} as Record<string,number>)[e.key];
        if(!delta)return;
        e.preventDefault();
        const next=(i+delta+entries.length)%entries.length;
        const target=rack.children[next] as HTMLButtonElement;
        target.focus();target.click();
      };
      rack.append(slot);
    }
    choose(entries.find(item=>item.key===current?.key)??entries[0]);
  }
  function open(){
    view=snapshot();
    try{
      mine=drawings(localStorage);
      current=pinned(localStorage);
      available=true;
    }catch{
      current=null;mine=[];available=false;
    }
    personal.hidden=!mine.length;
    personal.textContent='我的星图 '+mine.length;
    let requested:Entry|undefined;
    try{
      const id=sessionStorage.getItem(previewKey);
      if(id){
        sessionStorage.removeItem(previewKey);
        requested=mine.find(item=>item.key===id);
      }
    }catch{}
    display(!requested&&(!mine.length||!!current&&loans.some(item=>item.key===current?.key)));
    if(requested)choose(requested);
  }
  borrowed.onclick=()=>display(true);
  personal.onclick=()=>display(false);
  function changed(){
    const focus=rack.contains(document.activeElement)||[personal,action].includes(document.activeElement as HTMLButtonElement);
    open();
    // The same action button may now mean "remove" instead of "hang".
    action.disabled=true;
    note.textContent='本机星图已更新，请重新选择。';
    if(focus)borrowed.focus();
  }
  action.onclick=()=>{
    try{
      if(!pin(localStorage,selection.key===current?.key?null:selection,current)){
        changed();
        return;
      }
    }catch{
      note.textContent='没能保存，请检查本机存储。';
      return;
    }
    finish();
  };
  addEventListener('storage',e=>{
    if(!room.open||e.key&&e.key!==pinKey&&!e.key.startsWith(prefix))return;
    changed();
  });
  addEventListener('pageshow',e=>{if(e.persisted&&room.open)open()});
  return {open};
}
