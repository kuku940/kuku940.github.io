import type {Place} from './shelf';

type Source=Blob|HTMLCanvasElement;
function freeze(source:Source){
  if(source instanceof Blob)return Promise.resolve(source);
  return new Promise<Blob>((resolve,reject)=>{
    source.toBlob(blob=>blob?resolve(blob):reject(Error('Print failed')),'image/png');
  });
}

// Bind once per camera. Clear on close or edit to keep a late save
// from changing the status or destination of the next print.
export function keeper(place:Place,scope:HTMLElement,info:HTMLElement){
  const button=scope.querySelector<HTMLButtonElement>('[data-collect]')!;
  const label=button.querySelector('span')!;
  const title='收进相册，仅存此浏览器';
  let revision=0;
  return function ready(source?:Source){
    const current=++revision;
    label.textContent='收进相册';
    button.disabled=!source;
    button.title=title;
    button.setAttribute('aria-label',title);
    delete button.dataset.saved;
    button.removeAttribute('aria-busy');
    button.onclick=null;
    if(!source)return;
    button.onclick=async()=>{
      if(button.hasAttribute('aria-busy'))return;
      if(button.dataset.saved){
        location.assign('/album/#p-'+button.dataset.saved);
        return;
      }
      button.setAttribute('aria-busy','true');
      info.textContent='正在存入此浏览器…';
      try{
        const [file,{preserve}]=await Promise.all([freeze(source),import('./print')]);
        const {row,fresh}=await preserve(place,file);
        if(current!==revision)return;
        button.dataset.saved=String(row.id);
        label.textContent=button.title='查看相册';
        button.removeAttribute('aria-label');
        info.textContent=fresh?'已收进相册，仅存此浏览器。':'这张已经在相册里了。';
      }catch{
        if(current!==revision)return;
        info.textContent='相册暂不可用，请直接下载。';
      }finally{
        if(current===revision)button.removeAttribute('aria-busy');
      }
    };
  };
}
