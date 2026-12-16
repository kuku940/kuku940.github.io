import { elements } from './repository.mjs';

export function previewAsset(assets,url){
  if(!url||!assets?.length)return;
  const match=assets.find(a=>encodeURI(a.path.slice(6))===url);
  if(!match)return;
  const ext=match.path.split('.').pop().toLowerCase();
  const type=({js:'text/javascript',mjs:'text/javascript',css:'text/css',jpg:'image/jpeg',mp3:'audio/mpeg',mp4:'video/mp4'})[ext]||'image/'+ext;
  return 'data:'+type+';base64,'+match.base64;
}

// Keep the preview in an opaque origin, separate from drafts and credentials.
export function htmlPreview(text,assets){
  const policy="default-src 'none'; style-src 'unsafe-inline' data:; script-src 'unsafe-inline' data:; img-src data: blob:; media-src data:; font-src data:";
  const prefix='<!doctype html><meta http-equiv="Content-Security-Policy" content="'+policy+'">';
  if(!assets?.length)return prefix+text;
  const nodes=elements(text);
  const base=nodes.find(n=>n.tagName==='base')?.props.href;
  const edits=[];
  for(const n of nodes){
    const key=n.tagName==='link'?'href':'src';
    const attr=n.sourceCodeLocation?.attrs?.[key];
    if(!attr)continue;
    try{
      const data=previewAsset(assets,new URL(n.props[key],'https://local.test'+base).pathname);
      if(data)edits.push({...attr,value:key+'="'+data+'"'});
    }catch{}
  }
  for(const edit of edits.sort((a,b)=>b.startOffset-a.startOffset)){
    text=text.slice(0,edit.startOffset)+edit.value+text.slice(edit.endOffset);
  }
  return prefix+text;
}
