import {group} from './group.mjs';
import type {Scene} from './gl';
import {keeper} from '../album/keeper';
import {motto,souvenir} from './stub';

const byId=(id:string)=>document.getElementById(id)!;
const studio=byId('studio') as HTMLDialogElement;
const proof=byId('proof') as HTMLCanvasElement;
const note=byId('note') as HTMLInputElement;
const plain=byId('plain'),ticket=byId('ticket'),message=byId('message'),info=byId('info');
const link=byId('print') as HTMLAnchorElement;
const keep=keeper('reef',studio,info);

type Shot={photo:HTMLCanvasElement;deep:boolean;scene:Scene};
export function review({photo,deep,scene}:Shot,when:Date,finish:()=>void,
    take:(frame:Scene)=>HTMLCanvasElement,together=false){
  const gather=byId('gather');
  let portrait:HTMLCanvasElement|undefined,posing=false;
  gather.hidden=!scene.skins?.length;
  gather.setAttribute('aria-pressed','false');
  const place=deep?'水母深海':'珊瑚浅滩';
  // Reuse only the most recent caption per framing. Rerasterising the
  // large scaled photo can round edges differently after canvas resizes.
  const tickets=new Map<boolean,{label:string;blob:Blob}>();
  let serial=0,handle=0,file='',downloaded=false,alive=true;
  let edit:((s:string)=>void)|undefined;
  function cancel(){
    ++serial;
    cancelAnimationFrame(handle);
    keep();
    link.removeAttribute('href');link.setAttribute('aria-disabled','true');
    if(file){
      const previous=file;
      if(downloaded)setTimeout(()=>URL.revokeObjectURL(previous),15000);
      else URL.revokeObjectURL(previous);
    }
    file='';downloaded=false;
  }
  function prepare(){
    cancel();
    const rev=serial;
    const title=place+(posing?' · 小鱼合影':'')+' · '+(message.hidden?'原画面':'纪念票');
    proof.setAttribute('aria-label',title+'预览');
    info.textContent='正在生成图片…';
    const fail=()=>info.textContent='没有生成文件，可以截屏留念。';
    const framed=!message.hidden,label=note.value.trim(),mode=posing;
    function ready(blob:Blob|null){
      if(rev!==serial||!alive||!studio.open)return;
      if(!blob){fail();return}
      if(framed)tickets.set(mode,{label,blob});
      try{
        file=URL.createObjectURL(blob);
        link.href=file;
        link.download='星海水族馆-'+place+(posing?'-小鱼合影':'')+(message.hidden?'':'纪念票')+'.png';
        link.removeAttribute('aria-disabled');
        keep(blob);
        info.textContent=proof.width+' × '+proof.height+' · PNG';
      }catch{fail()}
    }
    const saved=tickets.get(mode);
    if(framed&&saved?.label===label){ready(saved.blob);return}
    handle=requestAnimationFrame(()=>{
      if(rev!==serial||!alive)return;
      try{
        proof.toBlob(ready,'image/png');
      }catch{fail()}
    });
  }
  function select(framed:boolean){
    edit=undefined;
    message.hidden=!framed;
    plain.setAttribute('aria-pressed',String(!framed));
    ticket.setAttribute('aria-pressed',String(framed));
    const image=posing&&portrait?portrait:photo;
    plain.textContent=posing?'无边框':'原画面';
    try{
      if(framed)edit=souvenir(proof,image,deep,when,note.value);
      else{
        proof.width=image.width;proof.height=image.height;
        proof.getContext('2d')!.drawImage(image,0,0);
      }
      prepare();
    }catch{
      cancel();
      if(framed)select(false);
      else info.textContent='无法打开画纸，请返回水族馆截屏。';
    }
  }
  function close(){
    if(!alive)return;
    alive=false;cancel();tickets.clear();
    gather.onclick=plain.onclick=ticket.onclick=byId('dismiss').onclick=link.onclick=null;
    studio.oncancel=studio.onclose=note.oninput=null;
    note.value='';
    if(portrait)portrait.width=portrait.height=1;
    proof.width=proof.height=photo.width=photo.height=1;
    studio.close();
    finish();
  }
  note.placeholder=motto(deep);
  link.onclick=()=>{downloaded=true};
  function arrange(){
    try{
      // Always use the fish and water from the shutter press, even if
      // a second tab has just edited or removed one of these fish.
      portrait??=take(group(scene));
      posing=!posing;
      gather.setAttribute('aria-pressed',String(posing));
      select(!message.hidden);
    }catch{
      info.textContent='合影暂时不可用，仍可保存原来的照片';
    }
  }
  gather.onclick=arrange;
  plain.onclick=()=>select(false);
  ticket.onclick=()=>select(true);
  note.oninput=()=>{if(edit){edit(note.value);prepare()}};
  byId('dismiss').onclick=close;
  studio.oncancel=e=>{e.preventDefault();close()};
  studio.onclose=()=>{if(!studio.open)close()};
  studio.showModal();
  message.hidden=false;
  if(together&&!gather.hidden){
    arrange();
    if(posing)return;
  }
  select(true);
}
