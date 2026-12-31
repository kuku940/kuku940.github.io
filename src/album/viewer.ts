function swipe(target:HTMLElement,step:(by:number)=>void){
  let finger=-1,x=0,y=0,dragged=false;
  target.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||target.hasAttribute('data-zoom')){
      finger=-1;dragged=true;return;
    }
    x=e.clientX;y=e.clientY;finger=e.pointerId;dragged=false;
    target.setPointerCapture(finger);
  });
  target.addEventListener('pointerup',e=>{
    if(e.pointerId!==finger)return;
    finger=-1;
    const dx=e.clientX-x,dy=e.clientY-y;
    dragged=Math.hypot(dx,dy)>12;
    if(Math.abs(dx)>Math.min(64,target.offsetWidth*.16)&&Math.abs(dx)>1.5*Math.abs(dy)){
      step(dx<0?1:-1);
    }
  });
  target.addEventListener('lostpointercapture',e=>{
    if(finger===e.pointerId){finger=-1;dragged=true}
  });
  target.addEventListener('click',e=>{
    // A mouse drag may still synthesize a click. Keyboard activation is
    // independent of the last pointer movement.
    if(e.detail&&dragged){e.preventDefault();e.stopImmediatePropagation()}
  },true);
}

export function viewer(step:(by:number)=>void){
  const dialog=document.querySelector<HTMLDialogElement>('#viewer')!;
  const inspect=document.querySelector<HTMLButtonElement>('#inspect')!;
  const pan=dialog.querySelector<HTMLElement>('#pan')!;
  const photo=dialog.querySelector<HTMLImageElement>('#full')!;
  const details=dialog.querySelector<HTMLElement>('#details')!;
  const error=dialog.querySelector<HTMLElement>('#error')!;
  const control=(key:string)=>dialog.querySelector<HTMLButtonElement>('#'+key)!;
  const scale=control('scale');
  let url='',alt='',key='';
  function zoom(on:boolean){
    pan.toggleAttribute('data-zoom',on);
    scale.setAttribute('aria-pressed',String(on));
    scale.setAttribute('aria-label',on?'适应屏幕':'原尺寸查看');
    scale.querySelector('span')!.textContent=on?'适应屏幕':'原尺寸';
    pan.scrollLeft=(pan.scrollWidth-pan.clientWidth)/2;
    pan.scrollTop=(pan.scrollHeight-pan.clientHeight)/2;
  }
  function sync(){
    if(dialog.open&&url){
      photo.src=url;photo.alt=alt;photo.hidden=false;
    }else{
      photo.hidden=true;photo.removeAttribute('src');
    }
  }
  swipe(inspect,step);
  swipe(pan,step);
  inspect.onclick=()=>{
    if(!url)return;
    dialog.showModal();
    sync();
  };
  dialog.onclose=()=>{
    if(!dialog.open){zoom(false);sync()}
  };
  control('fold').onclick=()=>dialog.close();
  control('before').onclick=()=>step(-1);
  control('after').onclick=()=>step(1);
  scale.onclick=()=>zoom(!pan.hasAttribute('data-zoom'));
  dialog.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.shiftKey||e.ctrlKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      if(pan.hasAttribute('data-zoom'))return;
      e.preventDefault();step(e.key==='ArrowLeft'?-1:1);
    }
  };
  return {
    select(caption:string,description:string,single:boolean,token:string){
      alt=description;
      if(key!==token||!url){
        key=token;url='';
        zoom(false);sync();
        error.textContent='正在展开照片…';
        inspect.disabled=scale.disabled=true;
      }else photo.alt=alt;
      details.textContent=caption;
      control('before').disabled=control('after').disabled=single;
    },
    ready(file:string){
      if(url&&file===url)return;
      url=file;
      error.textContent=file?'':'未能读取这张照片。';
      inspect.disabled=scale.disabled=!file;
      sync();
    },
    close(){dialog.close();url='';sync()}
  };
}
