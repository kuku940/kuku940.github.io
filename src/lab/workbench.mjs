import {EditorView,keymap,lineNumbers,placeholder} from '@codemirror/view';
import {EditorState} from '@codemirror/state';
import {defaultKeymap,history,historyKeymap,indentWithTab} from '@codemirror/commands';
import {HighlightStyle,syntaxHighlighting} from '@codemirror/language';
import {json} from '@codemirror/lang-json';
import {tags} from '@lezer/highlight';
import {catalog} from './catalog.mjs';
import {convert,limit,timeValue} from './convert.mjs';

const $=id=>document.getElementById(id);
const links=Array.from(document.querySelectorAll('[data-tool]'));
const groups=new Map(links.map(link=>[link,link.parentElement]));
const pinned=new Set();
const drafts=new Map();
let key,form,result,timer,revision=0,toastTimer;
function toast(message){
  $('lab-toast').textContent=message;
  $('lab-toast').hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('lab-toast').hidden=true,2300);
}
const colors=HighlightStyle.define([
  {tag:tags.propertyName,color:'var(--accent)'},
  {tag:tags.string,color:'var(--string)'},
  {tag:[tags.bool,tags.null],color:'var(--bool)',fontWeight:'bold'},
  {tag:tags.number,color:'var(--number)'},
]);
const editors={};
for(const id of ['source','second','result'])editors[id]=new EditorView({parent:$('lab-'+id)});
function loadEditor(id,text,isJson){
  const readonly=id==='result';
  const extensions=[EditorView.lineWrapping,lineNumbers(),EditorView.contentAttributes.of({
    'aria-label':$('title-'+id).textContent,spellcheck:'false',autocorrect:'off',autocapitalize:'off'
  })];
  if(isJson)extensions.push(json(),syntaxHighlighting(colors));
  if(readonly)extensions.push(EditorState.readOnly.of(true),EditorView.editable.of(false),EditorView.contentAttributes.of({tabindex:'0'}));
  else extensions.push(history(),keymap.of([...defaultKeymap,...historyKeymap,indentWithTab]),
    placeholder('输入文本…'),EditorView.updateListener.of(update=>{
      if(!update.docChanged)return;
      form[id]=update.state.doc.toString();
      schedule();
    }));
  editors[id].setState(EditorState.create({doc:text,extensions}));
}
function put(id,text){
  const view=editors[id];
  view.dispatch({changes:{from:0,to:view.state.doc.length,insert:text},selection:{anchor:0},scrollIntoView:true});
}
function measure(id,value){
  $('size-'+id).textContent=value.split('\n').length+' 行 · '+Array.from(value).length.toLocaleString()+' 字符';
}
function schedule(delay=160){
  clearTimeout(timer);
  result=null;
  const current=++revision;
  $('lab-copy').disabled=$('lab-save').disabled=true;
  $('lab-swap').disabled=key!=='diff';
  $('lab-valid').hidden=true;
  measure('source',form.source);
  if(key==='diff')measure('second',form.second);
  timer=setTimeout(async()=>{
    try{
      const output=await convert(key,form.source,form);
      if(current===revision)show(output);
    }catch(e){
      if(current===revision)show(null,e.message);
    }
  },delay);
}
function show(output,error=''){
  const {parts,text='',image}=output||{};
  result=output;
  $('lab-error').hidden=!error;
  $('lab-error').querySelector('span').textContent=error;
  $('lab-diff').hidden=!parts;
  $('lab-diff').replaceChildren();
  $('lab-qr').hidden=!image;
  if(!image)$('lab-qr').querySelector('img').removeAttribute('src');
  $('lab-result').hidden=!!(parts||image||error);
  if(image)$('lab-qr').querySelector('img').src=image;
  if(parts){
    for(const part of parts){
      const el=document.createElement(part.added?'ins':part.removed?'del':'span');
      el.textContent=part.value;
      $('lab-diff').append(el);
    }
  }
  loadEditor('result',parts?'':text,key==='json'||key==='yaml'&&!form.mode);
  const valid=!!(text||image);
  $('lab-copy').disabled=$('lab-save').disabled=!valid;
  $('lab-swap').disabled=key!=='diff'&&!valid;
  $('lab-valid').hidden=!valid;
  $('lab-valid').querySelector('span').textContent=key==='json'?'JSON 有效':key==='diff'?
    (parts.some(p=>p.added||p.removed)?'存在差异':'内容一致'):'已生成';
  if(!valid||image)$('size-result').textContent=image?catalog.qr.modes[form.mode]:'';
  else measure('result',text);
}

function sample(){
  const t=catalog[key];
  return {source:key==='time'?timeValue(Date.now(),0):t.sample||'',second:t.second||'',mode:0,indent:2,variant:false,count:5};
}
function options(){
  for(const [index,b] of Array.from($('lab-modes').children).entries())b.setAttribute('aria-pressed',String(index===form.mode));
  $('lab-spacing').hidden=!(key==='json'&&!form.mode||key==='yaml');
  $('lab-indent').value=form.indent;
  $('lab-amount').hidden=$('lab-generate').hidden=key!=='uuid';
  $('lab-count').value=form.count;
  $('lab-variant').hidden=!['base64','url'].includes(key);
  $('lab-variant').querySelector('span').textContent=key==='url'?'完整 URL':'URL 安全';
  $('lab-check').checked=form.variant;
  $('lab-swap').hidden=!['base64','url','yaml','diff'].includes(key);
  $('lab-reset').hidden=key==='uuid';
  const reset=key==='time'?'当前时间':'载入示例';
  $('lab-reset').title=reset;
  $('lab-reset').setAttribute('aria-label',reset);
  $('lab-reset').querySelector('span').textContent=reset;
  $('title-source').textContent=key==='diff'?'原文本':key==='time'&&form.mode===2?'北京时间':'输入';
  $('title-result').textContent=key==='diff'?'差异':key==='qr'?'二维码':'输出';
  $('pane-second').hidden=key!=='diff';
  $('pane-source').hidden=key==='uuid';
}
function display(){
  options();
  loadEditor('source',form.source,key==='json'||key==='yaml'&&form.mode);
  loadEditor('second',form.second,false);
  schedule(0);
}
function activate(){
  const slug=location.hash.slice(1);
  key=Object.hasOwn(catalog,slug)?slug:'json';
  if(!drafts.has(key))drafts.set(key,sample());
  form=drafts.get(key);
  const tool=catalog[key];
  $('lab').dataset.current=key;
  $('lab-title').textContent=tool.name;
  document.title=tool.name+' · 轨道实验室 | 不卜博客';
  const icon=links.find(a=>a.dataset.tool===key).querySelector('svg').cloneNode(true);
  $('lab-icon').replaceChildren(icon);
  $('lab-modes').replaceChildren(...tool.modes.map((label,index)=>{
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>{
      if(index===form.mode)return;
      if(key==='time'&&result?.stamp!==undefined)form.source=timeValue(result.stamp,index);
      form.mode=index;
      if(key==='yaml'||key==='time')display();
      else {options();schedule(0)}
    };
    return button;
  }));
  directory();
  display();
}
$('lab-indent').onchange=e=>{form.indent=Number(e.target.value);schedule(0)};
$('lab-check').onchange=e=>{form.variant=e.target.checked;schedule(0)};
$('lab-count').oninput=e=>{form.count=e.target.valueAsNumber;schedule()};
$('lab-generate').onclick=()=>schedule(0);
$('lab-reset').onclick=()=>{
  if(key==='time')put('source',timeValue(Date.now(),form.mode));
  else {Object.assign(form,sample());display()}
};
$('lab-swap').onclick=()=>{
  if(key==='diff')[form.source,form.second]=[form.second,form.source];
  else {form.source=result.text;form.mode=1-form.mode}
  display();
};
async function copy(text){
  try{await navigator.clipboard.writeText(text);toast('已复制')}
  catch{toast('剪贴板不可用，请手动复制')}
}
$('lab-link').onclick=()=>copy(location.origin+location.pathname+'#'+key);
$('lab-copy').onclick=async()=>{
  if(!result?.image)return copy(result.text);
  try{
    const image=await (await fetch(result.image)).blob();
    await navigator.clipboard.write([new ClipboardItem({'image/png':image})]);
    toast('已复制二维码');
  }catch{toast('无法复制图片，请下载 PNG')}
};
$('lab-save').onclick=()=>{
  const a=document.createElement('a');
  const suffix=key==='json'||key==='yaml'&&!form.mode?'json':key==='yaml'?'yaml':key==='qr'?'png':'txt';
  a.download=key+'.'+suffix;
  a.href=result.image||URL.createObjectURL(new Blob([result.text],{type:'text/plain;charset=utf-8'}));
  a.click();
  if(!result.image)setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
for(const id of ['source','second']){
  const pane=$('pane-'+id),file=$('file-'+id);
  const button=op=>pane.querySelector('[data-'+op+']');
  button('clear').onclick=()=>{put(id,'');editors[id].focus()};
  button('open').onclick=()=>file.click();
  async function read(load){
    const current=revision;
    try{
      const text=await load();
      if(current!==revision)return;
      if(text.length>limit)return toast('内容超过 128 K 个字符');
      put(id,text);
    }catch(e){toast(e.message)}
  }
  button('paste').onclick=()=>read(async()=>{
    try{return await navigator.clipboard.readText()}catch{throw new Error('请允许剪贴板访问或手动粘贴')}
  });
  file.onchange=()=>{
    const selected=file.files[0];
    file.value='';
    if(!selected)return;
    read(async()=>{
      if(selected.size>limit*4)throw new Error('文件过大');
      try{return new TextDecoder('utf-8',{fatal:true}).decode(await selected.arrayBuffer())}
      catch{throw new Error('请选择 UTF-8 文本文件')}
    });
  };
}

const query=$('lab-query'),star=$('lab-star'),menu=$('lab-menu');
function directory(){
  const filter=query.value.trim().toLowerCase();
  for(const a of links){
    const id=a.dataset.tool;
    const target=pinned.has(id)?$('lab-pinned'):groups.get(a);
    target.append(a);
    if(id===key)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  for(const a of document.querySelectorAll('.tool-group a')){
    const id=a.dataset.tool;
    a.hidden=![a.textContent,id,catalog[id]?.keywords].join(' ').toLowerCase().includes(filter);
  }
  for(const group of document.querySelectorAll('.tool-group'))group.hidden=!group.querySelector('a:not([hidden])');
  $('no-tool').hidden=!!document.querySelector('.tool-group:not([hidden])');
  star.setAttribute('aria-pressed',String(pinned.has(key)));
  star.title=pinned.has(key)?'取消置顶':'置顶工具';
  star.setAttribute('aria-label',star.title);
}
const storageKey='bubu:lab:pinned';
try{
  for(const id of JSON.parse(localStorage.getItem(storageKey)||'[]'))if(Object.hasOwn(catalog,id))pinned.add(id);
}catch{}
star.onclick=()=>{
  if(pinned.has(key))pinned.delete(key);
  else pinned.add(key);
  try{localStorage.setItem(storageKey,JSON.stringify([...pinned]))}catch{toast('置顶仅在当前页面生效')}
  directory();
};
query.oninput=directory;
query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)document.querySelector('.tool-group a:not([hidden])')?.click()};
function expand(open){
  menu.setAttribute('aria-expanded',String(open));
  $('lab-directory').classList.toggle('visible',open);
}
menu.onclick=()=>expand(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{
  if(!e.target.closest('.lab-sidebar')||e.target.closest('.tool-group a'))expand(false);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){expand(false);menu.focus()}});
addEventListener('hashchange',activate);
activate();
