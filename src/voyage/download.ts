import {keeper} from '../album/keeper';
// The plain screenshot is still available if the ticket artwork cannot load.
const keep=document.querySelector<HTMLButtonElement>('#download')!;
const text=document.querySelector<HTMLElement>('#developed')!;
export const collectPrint=keeper('voyage',document.getElementById('darkroom')!,text);
export function download(source:HTMLCanvasElement,filename:()=>string){
  const controls=document.querySelectorAll<HTMLInputElement|HTMLButtonElement>('#paper,#photo,#inscription,#download');
  const enable=(value:boolean)=>controls.forEach(control=>{control.disabled=!value});
  let open=true;
  enable(true);
  keep.onclick=()=>{
    const name=filename(),{width,height}=source;
    enable(false);
    text.textContent='正在生成图片…';
    const done=(img:Blob|null)=>{
      if(!open)return;
      enable(true);
      if(!img){text.textContent='这张没有生成，请再试一次。';return}
      try{
        const link=document.createElement('a');
        const url=URL.createObjectURL(img);
        setTimeout(()=>URL.revokeObjectURL(url),15000);
        link.href=url;link.download=name;
        link.click();
        text.textContent='已生成 '+width+' × '+height+' 的 PNG 图片。';
      }catch{
        text.textContent='浏览器未能保存图片，可以先截屏留念。';
      }
    };
    try{source.toBlob(done,'image/png')}catch{done(null)}
  };
  return ()=>{
    open=false;collectPrint();
    enable(true);keep.disabled=true;keep.onclick=null;
    text.textContent='正在准备相纸…';
  };
}
export function screenshot(view:HTMLCanvasElement,day:string){
  const print=document.querySelector<HTMLCanvasElement>('#sample')!;
  const dialog=document.querySelector<HTMLDialogElement>('#darkroom')!;
  const info=document.querySelector<HTMLElement>('#detail')!;
  dialog.classList.remove('loading');
  dialog.classList.add('simple');
  text.textContent='相纸未能加载，可以保存当前画面。';
  info.textContent='原画面 · '+view.width+' × '+view.height+' 像素';
  keep.querySelector('span')!.textContent='保存当前画面';
  print.width=view.width;print.height=view.height;
  print.setAttribute('aria-label','当前夜航画面');
  const copy=print.getContext('2d');
  if(copy)copy.drawImage(view,0,0);
  else print.hidden=true;
  collectPrint(copy?print:view);
  const dispose=download(copy?print:view,()=>'云鲸夜航-'+day+'.png');
  return ()=>{
    dispose();
    print.width=print.height=1;print.hidden=false;
    info.textContent='';
    dialog.classList.remove('simple');
  };
}
