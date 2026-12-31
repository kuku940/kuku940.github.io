import {keeper} from '../album/keeper';
import type {Moment} from './theatre';
import {show} from './chimes.mjs';

const dialog=document.querySelector<HTMLDialogElement>('#studio')!;
const proof=document.querySelector<HTMLCanvasElement>('#proof')!;
const take=document.querySelector<HTMLSelectElement>('#take')!;
const note=document.querySelector<HTMLInputElement>('#note')!;
const label=document.getElementById('note-label')!;
const dismiss=document.getElementById('dismiss')!;
const info=document.getElementById('info')!;
const save=document.querySelector<HTMLAnchorElement>('#print')!;
const keep=keeper('clock',dialog,info);
const options=[...dialog.querySelectorAll<HTMLButtonElement>('[data-format]')];

export function studio(view:HTMLCanvasElement,moment:Moment,leave:()=>void,initial='now'){
  let alive=true,version=0,url='',saved=false,request=0;
  let change:((s:string)=>void)|undefined;
  function clear(){
    version++;keep();
    cancelAnimationFrame(request);
    save.removeAttribute('href');save.setAttribute('aria-disabled','true');
    if(url){
      const prev=url;
      if(saved)setTimeout(()=>URL.revokeObjectURL(prev),15000);
      else URL.revokeObjectURL(prev);
    }
    url='';saved=false;
  }
  function prepare(name:string){
    clear();
    const id=version;
    const failed=()=>info.textContent='无法生成文件，可以截屏留念。';
    const size=proof.width+' × '+proof.height;
    proof.setAttribute('aria-label','星光钟楼 · '+name+'预览');
    info.textContent='正在生成图片…';
    request=requestAnimationFrame(()=>{
      if(!alive||!dialog.open||id!==version)return;
      try{
        proof.toBlob(blob=>{
          if(!alive||!dialog.open||id!==version)return;
          if(!blob){failed();return}
          try{
            url=URL.createObjectURL(blob);save.href=url;
            save.download='星光钟楼-'+name+'.png';
            save.removeAttribute('aria-disabled');keep(blob);
            info.textContent=name+' · '+size+' · PNG';
          }catch{failed()}
        },'image/png');
      }catch{failed()}
    });
  }
  function simple(){
    if(!alive||!dialog.open)return;
    dialog.dataset.simple='';
    clear();
    proof.width=view.width;proof.height=view.height;
    const c=proof.getContext('2d');
    if(!c){info.textContent='画纸没有展开，请回到钟楼截屏。';return}
    c.drawImage(view,0,0);
    prepare('当前画面');
  }
  function done(){
    if(!alive)return;
    alive=false;clear();
    dialog.oncancel=dialog.onclose=null;
    take.onchange=null;
    dismiss.onclick=note.oninput=save.onclick=null;
    for(const button of options)button.onclick=null;
    note.value='';proof.width=proof.height=1;
    leave();
  }
  info.textContent='正在冲洗照片…';
  save.onclick=()=>{saved=true};
  // A native dialog returns focus before the asynchronous close event.
  // Release immediately so an instant second shutter press is accepted.
  function exit(){dialog.close();done()}
  dismiss.onclick=exit;
  delete dialog.dataset.simple;
  take.value=initial;take.disabled=true;
  label.hidden=false;
  note.placeholder=show(moment.reading)?'把第一束星光送给你':'愿这一刻，慢一点';
  for(const button of options){
    button.disabled=true;
    button.setAttribute('aria-pressed',String(button===options[0]));
  }
  dialog.showModal();
  dialog.oncancel=e=>{e.preventDefault();exit()};
  dialog.onclose=()=>{if(!dialog.open)done()};
  import('./keepsake').then(({keepsake,formats,portrait})=>{
    if(!alive||!dialog.open)return;
    let selected=0;
    const render=(i:number)=>{
      selected=i;
      const still=portrait(moment,take.value);
      note.placeholder=show(still.reading)?'把第一束星光送给你':'愿这一刻，慢一点';
      label.hidden=i!==0;
      options.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
      try{
        change=keepsake(proof,still,i,note.value);
        prepare(formats[i].name);
      }catch{simple()}
    };
    options.forEach((el,i)=>{el.disabled=false;el.onclick=()=>render(i)});
    take.disabled=false;
    take.onchange=()=>render(selected);
    note.oninput=()=>{
      if(!change||label.hidden)return;
      try{change(note.value);prepare(formats[0].name)}catch{simple()}
    };
    render(0);
  }).catch(simple);
}
