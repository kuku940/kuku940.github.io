import { EditorView } from '@codemirror/view';
import { editorState, format, insert } from './commands';
import { fresh, openFile } from './document.mjs';
import { backupBundle, formatOf, intake, serialize } from './intake.mjs';
import { kindOf } from '../kinds.mjs';
import { htmlPreview } from './sandbox.mjs';
import { validPath } from '../path.mjs';
import example from '../../examples/article.md?raw';
import {center} from './center.mjs';

const el = <T extends HTMLElement = HTMLElement>(id:string)=>document.getElementById(id) as T;
const title=el<HTMLInputElement>('title');
const studio=el('studio');
const library=el<HTMLDialogElement>('library');
const preferences=el<HTMLDialogElement>('preferences');
const meta=el<HTMLFormElement>('meta');
const form=el<HTMLFormElement>('address');
const dialog=el<HTMLDialogElement>('insert');
const file=el<HTMLInputElement>('file');
const narrow=matchMedia('(max-width:700px)');
let notifyTimer=0;
function notify(message:string) {
  const box=el('message');
  box.textContent=message;
  box.hidden=false;
  clearTimeout(notifyTimer);
  notifyTimer=window.setTimeout(()=>box.hidden=true,3500);
}

const prefix='bubu:doc:';
const last='bubu:last';
type Draft=ReturnType<typeof fresh> & {updated?:number,syncHash?:string,conflict?:boolean,assets?:{path:string,base64:string}[]};
function sample() {
  const doc=fresh();
  doc.body=openFile(example,'article.md').body;
  doc.meta.title='从写作到发布';
  doc.meta.tags=['Astro','写作'];
  return doc;
}
function load(id:string):Draft|null {
  const data=localStorage.getItem(prefix+id);
  const value=data?JSON.parse(data):null;
  return value?.deleted?null:value;
}
function initial():Draft {
  try {return load(localStorage.getItem(last)||'') || sample()}
  catch {return sample()}
}
let doc=initial();
let dirty=false;
let timer=0;

function save() {
  clearTimeout(timer);
  if (!dirty) return true;
  try {
    // Avoid overwriting a revision saved by another tab.
    const disk=load(doc.id);
    if (doc.updated && disk?.updated!==doc.updated) {
      doc.id=crypto.randomUUID();
      delete doc.syncHash;
      notify('另一窗口有更新，当前内容已另存为新稿');
    }
    doc.updated=Date.now();
    localStorage.setItem(prefix+doc.id,JSON.stringify(doc));
    localStorage.setItem(last,doc.id);
    dirty=false;
    el('saved').textContent='已保存到本机';
    return true;
  } catch {
    el('saved').textContent='保存失败，请导出备份';
    return false;
  }
}
function changed() {
  dirty=true;
  el('saved').textContent='保存中…';
  clearTimeout(timer);
  timer=window.setTimeout(save,350);
}
let previewTimer=0,previewRevision=0;
function refresh(text:string) {
  const revision=++previewRevision;
  clearTimeout(previewTimer);
  const frame=el<HTMLIFrameElement>('html-preview');
  const raw=formatOf(doc)==='html';
  frame.hidden=!raw;
  rendered.hidden=raw;
  if(raw){
    el('stats').textContent=Math.ceil(new Blob([text]).size/1024)+' KB · '+(doc.assets?.length||0)+' 个资源';
  }else{
    const count=text.replace(/\s/g,'').length;
    el('stats').textContent=count+' 字  ·  '+Math.max(1,Math.ceil(count/400))+' 分钟';
  }
  const editing=studio.dataset.view==='source';
  if(editing||!raw)frame.removeAttribute('srcdoc');
  const output=el('output');
  if((editing||raw)&&output.hasChildNodes())output.replaceChildren();
  if(editing)return;
  if(raw){
    previewTimer=window.setTimeout(()=>{frame.srcdoc=htmlPreview(text,doc.assets)},350);
    return;
  }
  previewTimer=window.setTimeout(async()=>{
    const current=()=>revision===previewRevision;
    try{
      const {preview}=await import('./preview');
      if(current())await preview(output,text,revision,current,doc.assets);
    }catch{
      if(current())output.textContent=text;
    }
  },180);
}
function state() {
  return editorState(doc.body, text=>{doc.body=text;changed();refresh(text)});
}
const editor = new EditorView({parent:el('code'),state:state()});
const rendered=el('result');
function showTitle() {
  title.value=doc.meta.title;
  const format=formatOf(doc);
  studio.dataset.format=format;
  el('preview-label').textContent=format==='html'?'隔离预览':format==='mdx'?'静态预览':'实时预览';
  el('code').previousElementSibling!.lastChild!.textContent=' '+(format==='md'?'Markdown':format.toUpperCase());
  rendered.querySelector('h1')!.textContent=doc.meta.title;
}
showTitle();
window.addEventListener('bubu:synced',()=>{
  if(dirty)return;
  const synced=load(doc.id);
  if(!synced){
    if(doc.updated){
      localStorage.removeItem(last);
      const next=localDrafts()[0];
      switchTo(next??fresh(),!!next);
    }
    return;
  }
  const replaced=synced.body!==doc.body||JSON.stringify(synced.meta)!==JSON.stringify(doc.meta);
  doc=synced;
  if(replaced){
    editor.setState(state());
    showTitle();
    refresh(doc.body);
  }
});
el('saved').textContent=doc.updated?'已保存到本机':'示例稿';
title.oninput=()=>{
  doc.meta.title=title.value;
  rendered.querySelector('h1')!.textContent=title.value;
  changed();
};
window.addEventListener('pagehide',save);
window.addEventListener('beforeunload',event=>{
  if(!save()){event.preventDefault();event.returnValue=true}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});

function mode(view:string) {
  if(narrow.matches && view==='split') view='source';
  const wasEditing=studio.dataset.view==='source';
  studio.dataset.view=view;
  if(!previewRevision||wasEditing!==(view==='source'))refresh(doc.body);
  studio.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===view)));
  editor.requestMeasure();
}
studio.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>b.onclick=()=>mode(b.dataset.mode!));
mode('split');
narrow.onchange=()=>mode('split');
editor.scrollDOM.addEventListener('scroll',()=>{
  if(studio.dataset.view!=='split')return;
  const scroll=editor.scrollDOM;
  const fraction=scroll.scrollTop/Math.max(1,scroll.scrollHeight-scroll.clientHeight);
  rendered.scrollTop=fraction*(rendered.scrollHeight-rendered.clientHeight);
});

function focusMode(active:boolean) {
  document.body.classList.toggle('focused',active);
  el('focus').setAttribute('aria-pressed',String(active));
  editor.requestMeasure();
}
el('focus').onclick=()=>focusMode(!document.body.classList.contains('focused'));
document.addEventListener('keydown',event=>{
  if(document.querySelector('dialog[open]'))return;
  if(event.key==='Escape')focusMode(false);
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){
    event.preventDefault();save();
  }
});

function switchTo(next:Draft, persist=true) {
  if(!save()){ notify('请先导出当前文章');return }
  doc=next;
  editor.setState(state());
  showTitle();
  rendered.scrollTop=0;
  refresh(doc.body);
  if(studio.dataset.view==='render') mode('split');
  library.close();
  if(persist){
    changed();
    save();
  }else{
    el('saved').textContent='空白稿';
  }
}
el('new').onclick=()=>{switchTo(fresh());title.focus()};
el('sample').onclick=()=>switchTo(sample());
studio.querySelectorAll<HTMLButtonElement>('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog')!.close());

function localDrafts(){
  return Object.keys(localStorage).filter(k=>k.startsWith(prefix))
    .map(k=>load(k.slice(prefix.length))).filter((d):d is Draft=>!!d)
    .sort((a,b)=>(b.updated??0)-(a.updated??0));
}
function showLibrary() {
  if (!save()) return;
  const list=el('documents');
  list.replaceChildren();
  try {
    const drafts=localDrafts();
    if(!drafts.length)list.textContent='暂无草稿';
    for (const item of drafts) {
      const entry=el<HTMLTemplateElement>('entry').content.firstElementChild!.cloneNode(true) as HTMLElement;
      const name=item.meta.title||'未命名文章';
      const button=entry.querySelector<HTMLButtonElement>('.switch')!;
      button.textContent=name+(item.conflict?' · 同步副本':'');
      const details=document.createElement('small');
      details.textContent=new Date(item.updated!).toLocaleString('zh-CN');
      button.append(details);
      if (doc.id===item.id) button.setAttribute('aria-current','true');
      button.onclick=()=>{
        const latest=load(item.id);
        if(latest)switchTo(latest);
        else entry.remove();
      };
      entry.querySelector<HTMLButtonElement>('.remove')!.onclick=()=>{
        if(!confirm('删除草稿「'+name+'」？下次云同步时将同步删除。')) return;
        if(load(item.id)?.updated!==item.updated){
          notify('草稿已在另一窗口更改，请重新打开草稿箱');
          library.close();
          return;
        }
        const current=load(item.id)!;
        if(current.syncHash){
          localStorage.setItem(prefix+item.id,JSON.stringify({
            id:item.id,deleted:true,updated:Date.now(),syncHash:current.syncHash
          }));
        }else localStorage.removeItem(prefix+item.id);
        if(doc.id===item.id) {
          localStorage.removeItem(last);
          const next=localDrafts()[0];
          switchTo(next ?? fresh(),!!next);
        } else {
          entry.remove();
          if(!list.children.length)list.textContent='暂无草稿';
        }
      };
      list.append(entry);
    }
    library.showModal();
  } catch { notify('无法读取本机草稿') }
}
el('drafts').onclick=showLibrary;
async function ingest(selected:File,previous?:Draft){
  try{
    const next=await intake(selected,previous);
    el<HTMLDialogElement>('workspace').close();
    switchTo(next);
    if(doc.id===next.id)el('settings').click();
  }catch(error){
    const message=error instanceof Error?error.message:'导入失败';
    if(el<HTMLDialogElement>('workspace').open)el('work-status').textContent=message;
    else notify(message);
  }
}
function selectFile(previous?:Draft){
  file.value='';
  file.onchange=()=>{if(file.files?.[0])ingest(file.files[0],previous)};
  file.click();
}
el('import').onclick=()=>selectFile();
const paper=studio.querySelector<HTMLElement>('.paper')!;
for(const event of ['dragover','dragleave','drop'] as const){
  paper.addEventListener(event,e=>{
    const transfer=e.dataTransfer;
    if(!transfer?.types.includes('Files'))return;
    paper.classList.toggle('drop',event==='dragover');
    e.preventDefault();
    if(event!=='drop'||transfer.files[0]?.type.startsWith('image/'))return;
    e.stopPropagation();
    if(transfer.files.length!==1)return notify('每次导入一个文件或 ZIP');
    ingest(transfer.files[0]);
  },true);
}

function shanghai(iso:string) {
  if(!iso)return '';
  if(iso.length===10)return iso+'T00:00';
  return new Date(Date.parse(iso)+8*3600000).toISOString().slice(0,19);
}
function field(name:string){return meta.elements.namedItem(name) as HTMLInputElement}
function invalid(name:string,message:string) {
  field(name).setCustomValidity(message);
  field(name).reportValidity();
}
for (const name of ['path','cover']) field(name).oninput=()=>field(name).setCustomValidity('');
el('settings').onclick=()=>{
  const data=doc.meta;
  const html=formatOf(doc)==='html';
  field('path').readOnly=!!doc.remote;
  meta.querySelector<HTMLOptionElement>('option[value=game]')!.disabled=!html;
  field('kind').value=kindOf(data,html);
  for (const name of ['path','cover']) field(name).setCustomValidity('');
  for(const name of ['path','cover','description','category'])field(name).value=data[name]||'';
  field('date').value=data.date.slice(0,10);
  field('tags').value=data.tags.join(', ');
  field('publishAt').value=shanghai(data.publishAt);
  field('pinned').checked=data.pinned;
  field('draft').checked=data.draft;
  preferences.showModal();
};
meta.onsubmit=event=>{
  event.preventDefault();
  const next={...doc.meta};
  for(const name of ['path','cover','description','category'])next[name]=field(name).value.trim();
  next.kind=field('kind').value;
  if(formatOf(doc)==='html'?!/^articles\/(?!.*\.\.)(?!.*[?#%\\]).+\.html$/.test(next.path):!validPath(next.path))return invalid('path','路径无效或与站点页面冲突');
  if(next.cover && !/^(stack$|\/(?!\/)|https:\/\/)/.test(next.cover)) return invalid('cover','请填写站内路径或 HTTPS 地址');
  next.date=field('date').value+doc.meta.date.slice(10);
  const schedule=field('publishAt').value;
  next.publishAt=schedule ? schedule+'+08:00' : undefined;
  next.pinned=field('pinned').checked;
  next.draft=field('draft').checked;
  next.tags=[...new Set(field('tags').value.split(/[,，]/).map(tag=>tag.trim()).filter(Boolean))];
  next.category ||= '未分类';
  doc.meta=next;
  changed();save();preferences.close();
};
async function download(copy:boolean) {
  try {
    const source=serialize(doc);
    if(copy) {
      await navigator.clipboard.writeText(source);
      notify('已复制源码');
    } else {
      const a=document.createElement('a');
      const format=formatOf(doc);
      const name=doc.meta.path.split('/').at(-1)+(format==='html'?'':'.'+format);
      const bundle=doc.assets?.length?await backupBundle(doc,name):null;
      a.href=URL.createObjectURL(bundle?new Blob([bundle],{type:'application/zip'}):new Blob([source],{type:'text/plain;charset=utf-8'}));
      a.download=bundle?name+'.zip':name;
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      notify(doc.meta.draft?'已导出草稿':'已导出源码');
    }
  } catch(error) {
    notify(error instanceof Error?error.message:'导出失败');
    if(!title.value.trim())title.focus();
  }
}
el('download').onclick=()=>download(false);
el('copy-md').onclick=()=>download(true);

let image=false;
const caption=form.elements.namedItem('caption') as HTMLInputElement;
const url=form.elements.namedItem('url') as HTMLInputElement;
studio.querySelectorAll<HTMLButtonElement>('[data-command]').forEach(b=>{
  b.onmousedown=e=>e.preventDefault();
  b.onclick=()=>{
    const action=b.dataset.command!;
    if(action==='image'||action==='link'){
      image=action==='image';
      dialog.querySelector('h2')!.textContent=image?'插入图片':'插入链接';
      const {from,to}=editor.state.selection.main;
      caption.value=editor.state.sliceDoc(from,to)||(image?'图片':'链接');
      url.value='';
      url.setCustomValidity('');
      dialog.showModal();
      url.focus();
    } else format(editor,action);
  };
});
form.onsubmit=event=>{
  event.preventDefault();
  const address=url.value.trim();
  if(!address||!URL.canParse(address,location.href)||!['http:','https:'].includes(new URL(address,location.href).protocol)) {
    url.setCustomValidity('地址无效');url.reportValidity();return;
  }
  dialog.close();
  const label=caption.value.replace(/[\\[\]]/g,'\\$&');
  const href=address.replace(/[<>\\ ]/g,c=>encodeURIComponent(c));
  insert(editor,(image?'!':'')+'['+label+'](<'+href+'>)');
};
url.oninput=()=>url.setCustomValidity('');
center({current:()=>doc,open:switchTo,insert:(text:string)=>insert(editor,text),save,changed,notify,selectFile,ingest});
