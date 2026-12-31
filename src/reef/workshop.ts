import {desk} from './desk';
import {miniature,type Design} from './paint';
import {capacity} from './friends.mjs';
import type {Drawer,Fish} from './drawer';

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const btn=(id:string)=>el<HTMLButtonElement>(id);
type Host={
  returnToWater:(fish?:Fish,pose?:boolean)=>void;
  changed:()=>void;
};

export function workshop(box:Drawer,host:Host){
  const modal=el<HTMLDialogElement>('atelier'),ask=el<HTMLDialogElement>('send-away');
  const room=modal.querySelector<HTMLElement>('.room')!;
  const title=el('atelier-title'),list=el('school-list'),more=btn('one-more');
  let removing:Fish|undefined,visitor:Fish|undefined,busy=false,inPool=false,pose=false;
  function say(text?:string){
    el('paint-status').textContent=text||
      (box.temporary?'浏览器无法保存，小鱼只在本页停留':'小鱼只住在这个浏览器里，最多六条');
  }
  const pad=desk(say,(work,entry)=>void write(entry,work));

  function exit(entry?:Fish){
    if(!busy&&modal.open){
      visitor=entry;
      modal.close();
    }
  }
  function confirm(f:Fish){
    removing=f;
    ask.querySelector('p')!.textContent=f.work.name;
    ask.querySelector('canvas')?.remove();
    ask.querySelector('h2')!.after(miniature(f.work,448));
    ask.showModal();
  }
  function cards(){
    list.replaceChildren();
    for(const f of box.list){
      const entry=el<HTMLTemplateElement>('one-fish').content.cloneNode(true) as DocumentFragment;
      const tile=entry.querySelector('article')!;
      tile.prepend(miniature(f.work));
      tile.querySelector('h3')!.textContent=f.work.name;
      function action(key:string,label:string,activate:()=>void){
        const node=tile.querySelector<HTMLButtonElement>('[data-'+key+']')!;
        node.setAttribute('aria-label',label+' · '+f.work.name);
        node.onclick=activate;
      }
      action('call','游过来',()=>exit(f));
      action('edit','改画',()=>{pad.select(f);view(false)});
      action('remove','移除',()=>confirm(f));
      list.append(entry);
    }
    more.hidden=box.list.length>=capacity;
    btn('pose-together').hidden=!box.list.length;
    if(!box.list.length)say('还没有小鱼，画好后点「放进水里」');
    else if(more.hidden)say('六个位置都住满了，可以改画已有的小鱼');
  }
  function view(pool:boolean){
    inPool=pool;
    el('occupied').textContent=box.list.length+'/'+capacity;
    el('drawing').hidden=el('to-pool').hidden=pool;
    el('my-fish').hidden=el('to-easel').hidden=!pool;
    title.querySelector('span')!.textContent=pool?'我的小鱼':'小鱼画室';
    say();
    if(pool)cards();
    else pad.refresh();
    modal.scrollTop=0;
    if(modal.open)title.focus({preventScroll:true});
  }
  async function write(entry?:Fish,work?:Design){
    if(busy)return;
    if(!entry&&work&&box.list.length>=capacity){
      view(true);say('位置已满，先腾一个位置，再回画纸继续');return;
    }
    busy=room.inert=true;
    say('正在整理小鱼…');
    try{
      const result=await box.update({entry,work});
      busy=room.inert=false;
      if(result.state==='ok'){
        pad.forget(entry);
        host.changed();
        if(work)exit(result.list.find(f=>f.id===result.id));
        else{view(true);say('已经从这台设备移除')}
      }else if(result.state==='full'){
        view(true);say('位置已满，先腾一个位置，再回画纸继续');
      }else if(result.state==='conflict'){
        if(work){
          pad.asNew();view(false);
          say('原作在别处改过，画纸保留了这份修改，可以另存一条');
        }else{
          view(true);say('小鱼已在别处改动，请重新确认');
        }
      }else say('这次没存好，调整一下名字或花纹再试');
    }catch{
      busy=room.inert=false;
      say(work?'保存失败，画纸还在，请检查浏览器可用空间':'移除失败，请再试一次');
    }
  }
  btn('switch-desk').onclick=()=>view(!inPool);
  btn('pose-together').onclick=()=>{pose=true;exit()};
  more.onclick=()=>{pad.select();view(false)};
  btn('leave-desk').onclick=()=>exit();
  btn('keep-fish').onclick=()=>ask.close();
  btn('remove-fish').onclick=()=>{
    const f=removing;
    ask.close();
    if(f)void write(f);
  };
  ask.addEventListener('close',()=>{removing=undefined});
  modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
  modal.addEventListener('close',()=>{
    host.returnToWater(visitor,pose);
    visitor=undefined;pose=false;
  });
  return {
    open(){
      view(inPool);
      modal.showModal();
    },
    get busy(){return busy},
    updated(){
      if(!modal.open||busy)return;
      el('occupied').textContent=box.list.length+'/'+capacity;
      if(inPool)cards();
    }
  };
}
