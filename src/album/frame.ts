import {load,type Photo} from './shelf';

// Reuse the same image element across page turns. A slot owns at most one
// object URL. Ignore old reads even if they finish after a newer selection.
export function frame(img:HTMLImageElement,small=true){
  let key='',url='',revision=0;
  let pending:Promise<string>=Promise.resolve('');
  function clear(){
    revision++;key='';
    img.removeAttribute('src');
    img.hidden=true;
    if(url)URL.revokeObjectURL(url);
    url='';
    pending=Promise.resolve('');
  }
  async function paint(row:Photo,ticket:number){
    // Combine synchronous changes (a refresh, then the restored selection).
    await Promise.resolve();
    if(ticket!==revision)return '';
    const file=await load(row,small);
    if(ticket!==revision)return '';
    if(!file)throw Error('Missing print');
    img.src=url=URL.createObjectURL(file);
    await img.decode();
    if(ticket!==revision)return '';
    img.hidden=false;
    return url;
  }
  function show(row:Photo){
    const next=row.id+':'+row.token;
    if(key===next)return pending;
    clear();key=next;
    const ticket=revision;
    pending=paint(row,ticket).catch(error=>{
      if(ticket!==revision)return '';
      clear();throw error;
    });
    return pending;
  }
  return {clear,show};
}
