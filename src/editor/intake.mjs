import { openFile, exportFile } from './document.mjs';
import { elements, explicitHead, readHTML, updateHTML, bundlePath, checkArticle, htmlPath, releasesPath } from './repository.mjs';
import {releaseTime} from '../publication.mjs';
import { bytes64, un64 } from '../github.mjs';
import { kindOf } from '../kinds.mjs';

const limit=2*1024*1024;
export const formatOf=doc=>doc.remote?.path.split('.').pop()||doc.format||'md';
const isEntry=name=>/\.(?:html|mdx?|markdown)$/i.test(name);
const relative=url=>url&&!/^(?:[a-z]+:|\/|#)/i.test(url);

async function unpack(bytes){
  const {unzipSync}=await import('fflate');
  let total=0;
  const names=new Set();
  const files=unzipSync(bytes,{filter:({name,originalSize})=>{
    if(name.endsWith('/')||name.startsWith('__MACOSX/')||name.endsWith('.DS_Store'))return false;
    if(name.split('/').some(part=>!part||part.startsWith('.')||part!==part.trim())||/[\\:#?%\x00-\x1f]/.test(name)||names.has(name.normalize()))throw new Error('ZIP 路径重复或无效');
    names.add(name.normalize());
    total+=originalSize;
    if(names.size>64||total>limit)throw new Error('ZIP 解压后最多 64 个文件、共 2 MB');
    return true;
  }});
  const entries=Object.keys(files).filter(isEntry);
  if(entries.length!==1)throw new Error('ZIP 必须包含且仅包含一个 MD、MDX 或 HTML 入口');
  const name=entries[0],folder=name.slice(0,name.lastIndexOf('/')+1);
  const base='/bundles/'+crypto.randomUUID()+'/';
  const assets=[];
  for(const [key,data] of Object.entries(files)){
    if(key===name)continue;
    const path='public'+base+key.slice(folder.length);
    if(!key.startsWith(folder)||!bundlePath.test(path)||!data.length)throw new Error('不支持的资源或目录：'+key);
    assets.push({path,base64:bytes64(data)});
  }
  return {name:name.slice(folder.length),bytes:files[name],assets,base};
}

export async function intake(file, previous){
  if(!file.size||file.size>limit)throw new Error('请选择 2 MB 内的非空文件');
  let name=file.name,bytes=new Uint8Array(await file.arrayBuffer()),assets=[],base='';
  if(/\.zip$/i.test(name))({name,bytes,assets,base}=await unpack(bytes));
  if(!isEntry(name))throw new Error('仅支持 MD、MDX、HTML 和 ZIP');
  const format=name.split('.').pop().toLowerCase().replace('markdown','md');
  if(previous&&format!==formatOf(previous))throw new Error('更新文件必须与原格式一致');
  let source=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const html=format==='html';
  const path=previous?.remote?.path||'public/articles/'+name.slice(0,-5)+'.html';
  function asset(url){
    if(!relative(url))return url;
    const parsed=new URL(url,'https://local.test'+base);
    const path=decodeURIComponent(parsed.pathname);
    if(!assets.some(a=>a.path==='public'+path))throw new Error('ZIP 缺少资源：'+url);
    return parsed.pathname+parsed.search+parsed.hash;
  }
  if(html){
    source=explicitHead(source);
    const nodes=elements(source);
    const head=nodes.find(n=>n.tagName==='head')?.sourceCodeLocation?.startTag;
    if(!head)throw new Error('HTML 需要明确的 head 标签');
    if(assets.length){
      if(nodes.some(n=>n.tagName==='base'))throw new Error('ZIP 入口不可自带 base');
      for(const n of nodes){
        if(n.props.src)asset(n.props.src);
        if(n.tagName==='link'&&n.props.rel==='stylesheet')asset(n.props.href);
      }
      source=source.slice(0,head.endOffset)+'<base href="'+base+'">'+source.slice(head.endOffset);
    }
  }
  const doc=html?readHTML(source,path):openFile(source,name,previous?.meta);
  const m=doc.meta;
  doc.format=format;
  if(assets.length)doc.assets=assets;
  if(!html){
    if(m.title===name.replace(/\.[^.]+$/,''))m.title=doc.body.match(/^#\s+(.+)$/m)?.[1]||m.title;
    m.description||=doc.body.split('\n').find(s=>/^[\p{L}\p{N}]/u.test(s))?.slice(0,120)||'';
    m.cover||=doc.body.match(/!\[[^\]]*\]\(([^)\s]+)\)/)?.[1];
    if(assets.length)doc.body=doc.body.replace(/(!\[[^\]]*\]\()([^\s)]+)/g,(_,start,url)=>start+asset(url));
  }
  if(relative(m.cover)&&m.cover!=='stack'){
    m.cover=assets.length?asset(m.cover):html?new URL(m.cover,'https://local.test/'+m.path).pathname:'';
  }
  if(m.cover?.startsWith('data:'))m.cover='';
  if(previous){
    doc.remote=previous.remote;
    m.path=previous.meta.path;
    m.date=previous.meta.date;
    m.pinned=previous.meta.pinned;
    m.publishAt=previous.meta.publishAt;
    m.cover||=previous.meta.cover;
    if(html&&!m.description)m.description=previous.meta.description;
    m.kind||=kindOf(previous.meta,html);
    if(html && m.category==='未分类')m.category=previous.meta.category;
    if(html && !m.tags.length)m.tags=previous.meta.tags;
  }
  if(!m.kind&&html&&/<canvas\b/i.test(source)&&/游戏|gamepad|score/i.test(source))m.kind='game';
  m.kind=kindOf(m,html);
  m.draft=true;
  return doc;
}

export function serialize(doc){
  if(formatOf(doc)!=='html')return exportFile(doc);
  const {title,date,description,category,tags,kind,cover,pinned,draft,publishAt}=doc.meta;
  if(!title.trim())throw new Error('请填写标题');
  return updateHTML(doc.body,{title,date,description,category,tags,kind,cover,pinned,draft,publishAt,'publish-at':null});
}

export function prepare(doc,state){
  const format=formatOf(doc),html=format==='html';
  const path=doc.remote?.path||(html?'public/'+doc.meta.path:'src/posts/'+doc.id+'.'+format);
  if(!doc.remote&&state.posts.some(p=>p.path===path))throw new Error('文件已存在，请从创作中心更新原稿');
  if(doc.remote&&!state.posts.some(p=>p.path===path&&p.sha===doc.remote.sha))throw new Error('远程版本已更新，请重新打开');
  const m=doc.meta;
  kindOf(m,html);
  if(html){
    if(!htmlPath.test(path)||path!==('public/'+m.path)||/[?#%\x00-\x1f]/.test(path)||path.split('/').some(s=>s.startsWith('.')||s.trim()!==s))throw new Error('HTML 路径无效');
    if(m.cover&&!/^(?:\/(?!\/)|https:\/\/)/.test(m.cover))throw new Error('封面路径无效');
    if([m.category,...m.tags].some(v=>!v.trim()||/[/?#\\]/.test(v)||['.','..'].includes(v)))throw new Error('分类或标签无效');
  }
  let entryDoc=doc;
  if(!html && doc.remote){
    const old=state.posts.find(p=>p.path===path)?.doc;
    const revisions=old?.meta.revisions??m.revisions??[];
    if(old && !m.draft && releaseTime(old.meta)<=Date.now() && old.body.trim()!==doc.body.trim()){
      const date=new Date(Math.max(Date.now(),releaseTime(m))+8*3600000).toISOString().slice(0,10);
      const note={date,description:m.description||m.title};
      entryDoc={...doc,meta:{...m,revisions:[note,...revisions.filter(r=>r.date!==date)]}};
    }else if(revisions.length){
      entryDoc={...doc,meta:{...m,revisions}};
    }
  }
  const content=html?serialize(doc):checkArticle(entryDoc,state.posts,state.skipped);
  if(new TextEncoder().encode(content).length>limit)throw new Error('文件超过 2 MB');
  const assets=(doc.assets||[]).map(({path,base64})=>{
    if(!bundlePath.test(path))throw new Error('资源路径无效');
    return {path,base64};
  });
  const changes=[{path,content},...assets];
  if(html && kindOf(m,true)==='game' && !m.draft){
    const old=state.posts.find(p=>p.path===path);
    if(old?.source!==content){
      const key='/'+m.path.split('/').map(encodeURIComponent).join('/');
      const releases=state.releases??{};
      const date=new Date(Math.max(Date.now(),releaseTime(m))+8*3600000).toISOString().slice(0,10);
      const note=elements(content).find(n=>n.tagName==='meta' && n.props.name==='release-note')?.props.content;
      const entry={date,title:old?'游戏更新':'首次发布',description:note?.trim()||m.description||m.title};
      const next={...releases,[key]:[entry,...(releases[key]??[])]};
      changes.push({path:releasesPath,content:JSON.stringify(next,null,2)+'\n'});
    }
  }
  return changes;
}

export async function backupBundle(doc,name){
  const {zipSync,strToU8}=await import('fflate');
  const base=doc.assets[0].path.split('/').slice(0,3).join('/')+'/';
  const files={};
  for(const item of doc.assets){
    if(!item.path.startsWith(base)||!bundlePath.test(item.path))throw new Error('资源路径无效');
    files[item.path.slice(base.length)]=un64(item.base64);
  }
  const url=base.slice(6);
  const source=serialize(doc).replace('<base href="'+url+'">','').replaceAll(url,'./');
  files[name]=strToU8(source);
  return zipSync(files);
}
