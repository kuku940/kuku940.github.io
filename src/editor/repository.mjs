import {repo,un64} from '../github.mjs';
import {openFile,exportFile} from './document.mjs';
import {parse} from 'parse5';
import {kindOf} from '../kinds.mjs';

export const articlePath=/^src\/posts\/[^/\\]+\.mdx?$/;
export const htmlPath=/^public\/articles\/(?:[^/\\]+\/)*[^/\\]+\.html$/;
export const imagePath=/^public\/uploads\/[a-zA-Z0-9_-]+\.webp$/;
export const bundlePath=/^public\/bundles\/[a-f0-9-]{36}\/(?:[\p{L}\p{N}_-][\p{L}\p{N}_. -]*\/)*[\p{L}\p{N}_-][\p{L}\p{N}_. -]*\.(?:png|jpe?g|gif|webp|avif|ico|mp3|wav|ogg|mp4|webm|woff2?|ttf|css|js|mjs|json|wasm)$/iu;
const archivePath='src/archived-images.json';
export const releasesPath='src/game-releases.json';
const maxBytes=2*1024*1024;
function checkSize(bytes){
  if(bytes>maxBytes) throw new Error('文件超过 2 MB，请在本地编辑');
}
export function archiveImage(state,path,restore=false){
  if(!state.images.some(file=>file.path===path))throw new Error('图片不存在');
  const archived=new Set(state.archived);
  if(restore) archived.delete(path);
  else archived.add(path);
  return {path:archivePath,content:JSON.stringify([...archived].sort(),null,2)+'\n'};
}
export function allowed(path) {
  return !path.split('/').some(p=>p==='.'||p==='..') && (articlePath.test(path)||imagePath.test(path)||htmlPath.test(path));
}
export function checkArticle(doc,posts,skipped=[]){
  kindOf(doc.meta);
  const source=exportFile(doc);
  checkSize(new TextEncoder().encode(source).length);
  const slug=doc.meta.path.trim();
  if(!doc.body.trim()) throw new Error('正文不能为空');
  if(posts.some(p=>p.path!==doc.remote?.path && p.doc.meta.path.normalize()===slug.normalize())) throw new Error('已有文章使用这个路径');
  if(doc.remote && !posts.some(p=>p.path===doc.remote.path&&p.sha===doc.remote.sha)) throw new Error('远程版本已改变，请重新打开文章并合并本机草稿');
  if(skipped.some(f=>articlePath.test(f.path))&&!posts.some(p=>p.path===doc.remote?.path&&p.doc.meta.path===slug)) {
    throw new Error('存在无法校验路径的文章，暂不能新增或更改路径');
  }
  if([doc.meta.category,...doc.meta.tags].some(v=>!v.trim()||/[/?#\\]/.test(v)||['.','..'].includes(v))) throw new Error('分类或标签包含无效路径字符');
  return source;
}
export function repository(api) {
  const get=path=>api(repo+path);
  const cache=new Map();
  async function text(sha){
    if(!cache.has(sha)){
      const blob=await get('/git/blobs/'+sha);
      checkSize(blob.size);
      if(blob.encoding!=='base64') throw new Error('不支持的文件编码');
      cache.set(sha,new TextDecoder().decode(un64(blob.content)));
    }
    return cache.get(sha);
  }
  async function load(commitSha){
    // After a write, another author may already have advanced master.
    const head=commitSha??(await get('/git/ref/heads/master')).object.sha;
    const {tree:{sha:base}}=await get('/git/commits/'+head);
    const {tree,truncated}=await get('/git/trees/'+base+'?recursive=1');
    if(truncated) throw new Error('仓库目录未完整加载，已停止写入');
    const files=tree.filter(f=>f.type==='blob'&&f.mode==='100644'&&allowed(f.path));
    const archive=tree.find(f=>f.path===archivePath);
    const log=tree.find(f=>f.path===releasesPath);
    const releases=log?JSON.parse(await text(log.sha)):{};
    const archived=new Set(archive?JSON.parse(await text(archive.sha)):[]);
    const posts=[],skipped=[];
    for(const file of files.filter(f=>!imagePath.test(f.path))){
      try{
        checkSize(file.size);
        const source=await text(file.sha);
        const html=htmlPath.test(file.path);
        const doc=html?readHTML(source,file.path):openFile(source,file.path);
        doc.remote={path:file.path,sha:file.sha};
        posts.push({...file,doc,source,html});
      }catch(error){
        if(error.name==='TimeoutError'||error.message.startsWith('GitHub '))throw error;
        skipped.push({path:file.path,reason:error.message});
      }
    }
    const bundles=new Set(tree.filter(f=>f.path.startsWith('public/bundles/')).map(f=>f.path));
    return {head,base,posts,skipped,archived,bundles,releases,images:files.filter(f=>imagePath.test(f.path))};
  }
  async function history(head,path,page){
    const query=new URLSearchParams({sha:head,path,per_page:'100',page:String(page)});
    return get('/commits?'+query);
  }
  async function commit(state,changes,message){
    if(!changes.length)throw new Error('提交范围无效');
    for(const item of changes){
      if(bundlePath.test(item.path)){
        if(!item.base64||item.remove||state.bundles.has(item.path))throw new Error('资源只能新增');
        checkSize(un64(item.base64).length);
        continue;
      }
      const gameLog=item.path===releasesPath && !item.remove &&
        changes.some(change=>htmlPath.test(change.path)&&change.content);
      if(!allowed(item.path)&&item.path!==archivePath&&!gameLog)throw new Error('提交范围无效');
      if(state.skipped?.some(f=>f.path===item.path))throw new Error('不可覆盖未读取的文件');
      if(imagePath.test(item.path)){
        if(!item.base64||item.remove||state.images.some(f=>f.path===item.path))throw new Error('仅可新增图片或移入回收站');
      }else if(!item.remove){
        if(typeof item.content!=='string'||item.base64)throw new Error('提交内容无效');
        checkSize(new TextEncoder().encode(item.content).length);
      }
    }
    const current=await get('/git/ref/heads/master');
    if(current.object.sha!==state.head) throw new Error('分支已更新，请刷新列表后重试');
    const tree=[];
    for(const item of changes){
      const file={path:item.path,mode:'100644',type:'blob'};
      if(item.base64) file.sha=(await api(repo+'/git/blobs','POST',{content:item.base64,encoding:'base64'})).sha;
      else if(item.remove) file.sha=null;
      else file.content=item.content;
      tree.push(file);
    }
    const created=await api(repo+'/git/trees','POST',{base_tree:state.base,tree});
    if(created.sha===state.base) throw new Error('内容没有变化');
    const result=await api(repo+'/git/commits','POST',{tree:created.sha,parents:[state.head],message});
    await api(repo+'/git/refs/heads/master','PATCH',{sha:result.sha,force:false});
    return result.sha;
  }
  return {load,commit,text,get,history};
}

// Read standalone reports without executing their scripts.
export function readHTML(source,path){
  const nodes=elements(source);
  const text=node=>node?.value??node?.childNodes?.map(text).join('')??'';
  const first=tag=>text(nodes.find(n=>n.tagName===tag)).trim();
  const value=k=>nodes.find(n=>n.tagName==='meta'&&(n.props.name===k||n.props.property===k))?.props.content;
  const doc=openFile('',path);
  Object.assign(doc.meta,{
    title:first('title') || value('og:title') || first('h1') || path.split('/').pop().slice(0,-5),
    kind:value('kind'),description:value('description')||value('og:description')||first('p').slice(0,120),
    cover:value('cover')||value('og:image')||nodes.find(n=>n.tagName==='img')?.props.src,
    date:value('date')||value('article:published_time')||doc.meta.date,
    category:value('category')||value('article:section')||'未分类',
    tags:(value('tags')||value('keywords')||'').split(/[,，]/).map(s=>s.trim()).filter(Boolean),
    path:path.slice(7),draft:value('draft')==='true',pinned:value('pinned')==='true',
    publishAt:value('publishAt')||value('publish-at')
  });
  doc.body=source;
  return doc;
}

export function elements(source){
  const nodes=[];
  function visit(node){
    if(node.tagName) nodes.push({...node,props:Object.fromEntries(node.attrs.map(a=>[a.name,a.value]))});
    node.childNodes?.forEach(visit);
  }
  visit(parse(source,{sourceCodeLocationInfo:true}));
  return nodes;
}
// Preserve the original scripts and styles, including inline game bundles.
export function explicitHead(source){
  const tree=parse(source,{sourceCodeLocationInfo:true});
  const html=tree.childNodes.find(n=>n.tagName==='html');
  const head=html.childNodes.find(n=>n.tagName==='head');
  if(!head)throw new Error('无法识别 HTML 文档头');
  if(head.sourceCodeLocation?.startTag)return source;
  const start=html.sourceCodeLocation?.startTag?.endOffset ??
    tree.childNodes.find(n=>n.nodeName==='#documentType')?.sourceCodeLocation.endOffset ?? 0;
  const end=head.childNodes.at(-1)?.sourceCodeLocation?.endOffset ?? start;
  return source.slice(0,start)+'<head>'+source.slice(start,end)+'</head>'+source.slice(end);
}
export function updateHTML(source,changes){
  source=explicitHead(source);
  const nodes=elements(source);
  const head=nodes.find(n=>n.tagName==='head')?.sourceCodeLocation?.startTag;
  if(!head) throw new Error('HTML 需要明确的 head 标签');
  let tags='';
  if(Object.hasOwn(changes,'title')){
    tags+='<title>'+changes.title.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</title>\n';
  }
  for(const [key,value] of Object.entries(changes)){
    if(key==='title'||value==null)continue;
    const escaped=String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
    tags+='<meta name="'+key+'" content="'+escaped+'">\n';
  }
  for(const n of nodes.reverse()){
    if(!(n.tagName==='title'&&n.parentNode.tagName==='head'&&Object.hasOwn(changes,'title'))&&
       (n.tagName!=='meta'||!Object.hasOwn(changes,n.props.name||n.props.property))) continue;
    const loc=n.sourceCodeLocation;
    source=source.slice(0,loc.startOffset)+source.slice(loc.endOffset);
  }
  return source.slice(0,head.endOffset)+'\n'+tags+source.slice(head.endOffset);
}
