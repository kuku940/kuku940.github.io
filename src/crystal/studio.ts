import {keeper} from '../album/keeper';
import type {Artwork} from '../lake/pigments';
import type {Moment} from './theatre';

const dialog=document.querySelector<HTMLDialogElement>('#studio')!;
const proof=document.querySelector<HTMLCanvasElement>('#proof')!;
const info=document.getElementById('info')!;
const save=document.querySelector<HTMLAnchorElement>('#wallpaper')!;
const keep=keeper('crystal',dialog,info);
const ornament=document.querySelector<HTMLSelectElement>('#ornament')!;
const sizes=[...dialog.querySelectorAll<HTMLButtonElement>('[data-size]')];
const close=document.querySelector<HTMLButtonElement>('#close-studio')!;

export function studio(frozen:Moment,view:HTMLCanvasElement,place:string,leave:()=>void){
  let live=true,version=0,src='',used=false;
  const changes=new AbortController();
  const controls=(busy:boolean)=>{
    ornament.disabled=busy;
    for(const button of sizes)button.disabled=busy;
  };
  function clear(){
    version++;keep();
    if(src){
      const prev=src;
      if(used)setTimeout(()=>URL.revokeObjectURL(prev),15000);
      else URL.revokeObjectURL(prev);
    }
    src='';used=false;
    save.removeAttribute('href');
    save.setAttribute('aria-disabled','true');
  }
  function prepare(name:string){
    const current=version;
    const detail=proof.width+' × '+proof.height+' · PNG';
    proof.setAttribute('aria-label',place+' · '+name+'壁纸预览');
    info.textContent='正在生成壁纸…';
    const failed=()=>{info.textContent='未能生成文件，可以截屏保存。'};
    try{
      proof.toBlob(blob=>{
        if(current!==version||!dialog.open)return;
        if(!blob){failed();return}
        try{
          src=URL.createObjectURL(blob);
          save.href=src;save.download='云鲸水晶球-'+place+'-'+name+'.png';
          save.removeAttribute('aria-disabled');keep(blob);
          info.textContent=dialog.hasAttribute('data-simple')?'当前画面 · '+detail:detail;
        }catch{failed()}
      },'image/png');
    }catch{failed()}
  }
  function simple(){
    if(!live||!dialog.open)return;
    clear();
    dialog.dataset.simple='';
    proof.width=view.width;proof.height=view.height;
    const c=proof.getContext('2d');
    if(c){
      c.drawImage(view,0,0);
      prepare('当前画面');
    }else info.textContent='画纸没有展开，请返回水晶球截屏保存。';
  }
  function done(){
    live=false;changes.abort();
    clear();
    close.onclick=ornament.onchange=save.onclick=null;
    for(const button of sizes)button.onclick=null;
    ornament.options.length=1;
    proof.width=proof.height=1;
    leave();
  }
  close.onclick=()=>dialog.close();
  save.onclick=()=>{used=true};
  delete dialog.dataset.simple;
  info.textContent='正在准备画纸…';
  controls(true);
  dialog.showModal();
  dialog.addEventListener('close',done,{once:true});
  Promise.all([import('./wall'),import('../haven/constellations.mjs')]).then(([{formats,wall},{loans,pinned}])=>{
    if(!live||!dialog.open)return;
    const pieces:Artwork[]=loans.map(({work})=>work);
    pieces.forEach((art,i)=>ornament.add(new Option(art.name,String(i))));
    // Read only the artwork currently on display. If another tab takes
    // it down, do not silently substitute a different drawing in the PNG.
    let lastKey='',lastRaw='';
    function syncStar(){
      if(!live||!dialog.open||dialog.hasAttribute('data-simple'))return;
      let star:ReturnType<typeof pinned>=null;
      try{star=pinned(localStorage)}catch{}
      if(star&&loans.some(x=>x.key===star?.key))star=null;
      const key=star?.key??'',raw=star?.raw??'';
      if(key===lastKey&&raw===lastRaw)return;
      lastKey=key;lastRaw=raw;
      const redraw=ornament.selectedIndex>loans.length;
      pieces.length=loans.length;
      ornament.options.length=loans.length+1;
      if(star){
        pieces.push(star.work);
        ornament.add(new Option(star.work.name||'我的星座',String(loans.length)));
      }
      if(redraw){ornament.selectedIndex=0;render()}
    }
    let selected=matchMedia('(orientation:landscape)').matches?1:0;
    const render=()=>{
      clear();
      sizes.forEach((node,i)=>node.setAttribute('aria-pressed',String(i===selected)));
      const format=formats[selected];
      const art=pieces[ornament.selectedIndex-1];
      try{
        wall(proof,frozen,format,art);
        prepare(format.name);
      }catch{simple()}
    };
    sizes.forEach((node,i)=>node.onclick=()=>{
      if(i===selected)return;
      selected=i;render();
    });
    ornament.onchange=render;
    syncStar();
    addEventListener('storage',syncStar,{signal:changes.signal});
    controls(false);
    render();
  }).catch(simple);
}
