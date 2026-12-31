import {keeper} from '../album/keeper';
import {motto,souvenir} from './stub';

const byId=(id:string)=>document.getElementById(id)!;
const studio=byId('studio') as HTMLDialogElement;
const proof=byId('proof') as HTMLCanvasElement;
const note=byId('note') as HTMLInputElement;
const plain=byId('plain'),ticket=byId('ticket'),message=byId('message'),info=byId('info');
const link=byId('print') as HTMLAnchorElement;
const keep=keeper('reef',studio,info);

export function review(photo:HTMLCanvasElement,deep:boolean,when:Date,finish:()=>void){
  const place=deep?'水母深海':'珊瑚浅滩';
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
    const title=place+' · '+(message.hidden?'原画面':'纪念票');
    proof.setAttribute('aria-label',title+'预览');
    info.textContent='正在生成图片…';
    const fail=()=>info.textContent='没有生成文件，可以截屏留念。';
    handle=requestAnimationFrame(()=>{
      if(rev!==serial||!alive)return;
      try{
        proof.toBlob(blob=>{
          if(rev!==serial||!alive||!studio.open)return;
          if(!blob){fail();return}
          try{
            file=URL.createObjectURL(blob);
            link.href=file;
            link.download='星海水族馆-'+place+(message.hidden?'':'纪念票')+'.png';
            link.removeAttribute('aria-disabled');
            keep(blob);
            info.textContent=proof.width+' × '+proof.height+' · PNG';
          }catch{fail()}
        },'image/png');
      }catch{fail()}
    });
  }
  function select(framed:boolean){
    edit=undefined;
    message.hidden=!framed;
    plain.setAttribute('aria-pressed',String(!framed));
    ticket.setAttribute('aria-pressed',String(framed));
    try{
      if(framed)edit=souvenir(proof,photo,deep,when,note.value);
      else{
        proof.width=photo.width;proof.height=photo.height;
        proof.getContext('2d')!.drawImage(photo,0,0);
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
    alive=false;cancel();
    plain.onclick=ticket.onclick=byId('dismiss').onclick=link.onclick=null;
    studio.oncancel=studio.onclose=note.oninput=null;
    note.value='';
    proof.width=proof.height=photo.width=photo.height=1;
    studio.close();
    finish();
  }
  note.placeholder=motto(deep);
  link.onclick=()=>{downloaded=true};
  plain.onclick=()=>select(false);
  ticket.onclick=()=>select(true);
  note.oninput=()=>{if(edit){edit(note.value);prepare()}};
  byId('dismiss').onclick=close;
  studio.oncancel=e=>{e.preventDefault();close()};
  studio.onclose=()=>{if(!studio.open)close()};
  studio.showModal();
  select(true);
}
