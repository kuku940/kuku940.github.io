import {load,type Photo} from './shelf';
import {decode} from './decode';
import {preparePoster} from './press';

type Settings={rows:Photo[];edition:number;caption:string;cat:CanvasImageSource|null};
async function read(row:Photo,preview:boolean){
  const data=await load(row,preview);
  if(!data)throw Error('Missing print');
  return decode(data);
}

export function sketch(canvas:HTMLCanvasElement){
  const cache=new Map<string,ReturnType<typeof read>>();
  let generation=0;
  function prune(tokens:string[]){
    const released=[];
    for(const [key,pending] of cache){
      if(tokens.includes(key))continue;
      cache.delete(key);
      released.push(pending.then(img=>img.release(),()=>{}));
    }
    return Promise.all(released);
  }
  function dispose(){
    ++generation;
    canvas.width=canvas.height=1;
    return prune([]);
  }
  async function render({rows,edition,caption,cat}:Settings){
    const ticket=++generation;
    if(!rows.length||rows.length>4)throw Error('Invalid selection');
    prune(rows.map(row=>row.token));
    const pages=rows.map(row=>{
      let file=cache.get(row.token);
      if(!file){
        file=read(row,true);
        cache.set(row.token,file);
        file.catch(()=>{if(cache.get(row.token)===file)cache.delete(row.token)});
      }
      return file;
    });
    const images=await Promise.all(pages);
    if(ticket!==generation)return false;
    const place=preparePoster(canvas,rows,edition,caption,cat,920);
    images.forEach((item,i)=>place(i,item.image));
    return true;
  }
  return {dispose,render};
}

// Draw one full file at a time. Do not hold four decoded camera images
// alongside the final print, especially on phones with small canvas limits.
export async function publish({rows,edition,caption,cat}:Settings,cancelled:()=>boolean){
  const sheet=document.createElement('canvas');
  try{
    const place=preparePoster(sheet,rows,edition,caption,cat);
    for(const [i,row] of rows.entries()){
      if(cancelled())return null;
      const file=await read(row,false);
      try{
        if(cancelled())return null;
        place(i,file.image);
      }finally{file.release()}
    }
    const blob=await new Promise<Blob>((resolve,reject)=>{
      sheet.toBlob(b=>b?resolve(b):reject(Error('No printable file')),'image/png');
    });
    return cancelled()?null:{blob,width:sheet.width,height:sheet.height};
  }finally{
    sheet.width=sheet.height=1;
  }
}
