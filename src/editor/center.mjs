import {github,repo,bytes64} from '../github.mjs';
import {repository,checkArticle,updateHTML,readHTML,archiveImage} from './repository.mjs';
import {exportFile,openFile} from './document.mjs';
import {formatOf,prepare} from './intake.mjs';
import {kindOf,kinds} from '../kinds.mjs';
import {releaseTime} from '../publication.mjs';
import {unified} from 'unified';
import parse from 'remark-parse';

const $=id=>document.getElementById(id);
const modal=$('workspace'),status=$('work-status'),filter=$('filter'),list=$('catalog');
const stamp=meta=>{
  const date=meta.publishAt||meta.date;
  return Date.parse(date.length===10?date+'T00:00:00+08:00':date);
};

export function center({current,open,save,insert,changed,notify,selectFile,ingest}){
  let client,state,task,tab='all',busy=false,monitor=0;
  function disconnect(){
    client=state=task=null;
    monitor++;
    list.replaceChildren();
    $('access').value='';
    $('connect').hidden=false;
    $('connected').hidden=true;
    status.textContent='';
  }
  addEventListener('pagehide',disconnect);
  $('logout').onclick=disconnect;
  async function run(callback){
    if(busy)return;
    busy=true;
    modal.setAttribute('aria-busy','true');
    $('connected').inert=$('connect').inert=true;
    status.textContent='正在同步…';
    try{
      await callback();
      if(status.textContent==='正在同步…') status.textContent='';
    }catch(e){
      const message=e.message||'操作失败，请重试';
      status.textContent=message;
      if(!modal.open)notify(message);
    }finally{
      busy=false;
      modal.removeAttribute('aria-busy');
      $('connected').inert=$('connect').inert=false;
    }
  }
  modal.oncancel=e=>{if(busy)e.preventDefault()};
  modal.querySelector('[data-close]').onclick=()=>{if(!busy)modal.close()};
  modal.onclose=()=>{$('access').value='';task=null};
  function launch(next,action){
    if(busy)return;
    tab=next;
    task=action;
    filter.value='';
    status.textContent='';
    modal.showModal();
    if(client) run(start);
    else $('access').focus();
  }
  async function start(){
    state=await client.load();
    $('connect').hidden=true;
    $('connected').hidden=false;
    render();
    const action=task;
    task=null;
    if(action)await action();
  }
  $('login').onclick=()=>run(async()=>{
    const token=$('access').value.trim();
    $('access').value='';
    if(!token.startsWith('github_pat_')) throw new Error('请使用细粒度令牌');
    const api=github(token);
    const user=await api('/user');
    if(user.login.toLowerCase()!=='kuku940') throw new Error('仅限站主账号');
    const info=await api(repo);
    if(!info.permissions?.push)throw new Error('当前账号无仓库写权限');
    client=repository(api);
    try{await start()}catch(e){if(!state)client=null;throw e}
  });
  $('access').onkeydown=e=>{if(e.key==='Enter')$('login').click()};
  $('manage').onclick=()=>launch('all');
  $('reload').onclick=()=>run(start);
  filter.oninput=render;
  for(const b of modal.querySelectorAll('[data-tab]'))b.onclick=()=>{
    tab=b.dataset.tab;filter.value='';status.textContent='';render();
  };
  async function watch(sha){
    const link=$('deployment'),id=++monitor;
    link.hidden=false;
    link.href='https://github.com/kuku940/kuku940.github.io/actions';
    link.textContent='已提交 · 等待部署';
    for(let i=0;i<45;i++){
      await new Promise(r=>setTimeout(r,5000));
      if(id!==monitor||!client)return;
      try{
        const runs=await client.get('/actions/workflows/pages.yml/runs?head_sha='+sha);
        if(id!==monitor)return;
        const active=runs.workflow_runs.find(r=>r.head_sha===sha);
        if(!active)continue;
        link.href='https://github.com/kuku940/kuku940.github.io/actions/runs/'+active.id;
        link.textContent=active.status==='completed'?(active.conclusion==='success'?'部署成功':'部署未成功 · 查看'):'正在部署';
        if(active.status==='completed')return;
      }catch{break}
    }
    if(id===monitor)link.textContent='已提交 · 查看部署';
  }
  async function write(changes,message,warning){
    if(!confirm(warning+'\n\n公开仓库 master · '+changes.length+' 个文件'))return false;
    const sha=await client.commit(state,changes,message);
    watch(sha);
    status.textContent='已提交 '+sha.slice(0,7);
    try{state=await client.load(sha);render()}
    catch{throw new Error('提交成功，但刷新失败，请重新载入仓库')}
    return true;
  }
  function entry(title,subtitle){
    const row=document.createElement('div'),label=document.createElement('div'),detail=document.createElement('small');
    row.className='remote-row';
    label.textContent=title;
    detail.textContent=subtitle;
    label.append(detail);
    row.append(label);
    list.append(row);
    return (key,action,name)=>{
      const b=$('asset-actions').content.querySelector('[data-task="'+key+'"]').cloneNode(true);
      if(name){b.title=name;b.setAttribute('aria-label',name)}
      b.onclick=()=>run(action);
      row.append(b);
    };
  }
  const matches=value=>value.toLowerCase().includes(filter.value.trim().toLowerCase());
  function render(){
    list.replaceChildren();
    $('upload').hidden=tab!=='media';
    for(const b of modal.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(tab===b.dataset.tab));
    if(tab==='labels')labels();
    else if(tab==='media'||tab==='trash')gallery();
    else for(const post of state.posts){
      const {doc,path,html}=post,{meta}=doc;
      const pending=!meta.draft&&stamp(meta)>Date.now();
      if(tab==='queue'&&!pending) continue;
      if(!matches([meta.title,path,meta.category,...meta.tags].join(' ')))continue;
      const label=meta.draft?'已下架':pending?'定时 '+new Date(stamp(meta)).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})+' 北京时间':'已发布';
      const add=entry(meta.title,label+' · '+meta.category+' · '+path);
      add('edit',()=>{modal.close();open({...structuredClone(doc),id:crypto.randomUUID()})});
      add('replace',()=>selectFile(doc));
      const row=list.lastChild;
      row.ondragover=e=>{e.preventDefault();row.classList.add('drop')};
      row.ondragleave=()=>row.classList.remove('drop');
      row.ondrop=e=>{
        e.preventDefault();
        row.classList.remove('drop');
        if(e.dataTransfer.files.length===1)ingest(e.dataTransfer.files[0],doc);
        else status.textContent='每次更新一个文件或 ZIP';
      };
      add('history',()=>history(post));
      add(meta.draft?'restore':'hide',async()=>{
        const draft=!meta.draft;
        const content=html?updateHTML(post.source,{draft}):exportFile({...doc,meta:{...meta,draft}});
        await write([{path,content}],draft?'Unlist article':'Relist article',(draft?'从站点下架（仓库仍公开）':'恢复上架')+'「'+meta.title+'」？');
      });
      add('delete',()=>remove(path));
    }
    if(tab==='all') for(const file of state.skipped){
      if(matches(file.path))entry(file.path,'已跳过 · '+file.reason);
    }
    if(!list.children.length)list.textContent='暂无记录';
  }
  async function remove(path){
    if(path.startsWith('public/uploads/')){
      const url=path.slice(7);
      if(state.posts.some(p=>p.source.includes(url)) || current().body.includes(url))throw new Error('图片仍被文章使用');
      if(Object.keys(localStorage).some(k=>k.startsWith('bubu:doc:')&&localStorage.getItem(k)?.includes(url)))throw new Error('图片仍被本地草稿使用');
      await write([archiveImage(state,path)],'Archive '+path,'移入回收站？原图仍公开可用，可随时恢复。');
      return;
    }
    await write([{path,remove:true}],'Remove '+path,'确认删除 '+path+'？历史版本仍保留在 Git 中。');
  }
  function labels(){
    for(const key of ['category','tags']){
      const groups=new Map();
      for(const post of state.posts){
        for(const value of new Set([post.doc.meta[key]].flat())){
          if(!groups.has(value))groups.set(value,[]);
          groups.get(value).push(post);
        }
      }
      for(const [label,posts] of groups){
        if(!matches(label))continue;
        const add=entry(label,(key==='category'?'分类':'标签')+' · '+posts.length+' 篇');
        add('edit',async()=>{
          const name=prompt('批量重命名或合并到已有名称',label)?.trim();
          if(!name||name===label)return;
          if(/[,，\\/#?]/.test(name)||['.','..'].includes(name))throw new Error('名称无效');
          const changes=posts.map(p=>{
            const value=key==='category'?name:[...new Set(p.doc.meta.tags.map(t=>t===label?name:t))];
            const content=p.html?updateHTML(p.source,{[key]:String(value)}):exportFile({...p.doc,meta:{...p.doc.meta,[key]:value}});
            return {path:p.path,content};
          });
          await write(changes,'Update article taxonomy',label+' → '+name+'，确认批量修改？');
        },'批量重命名');
      }
    }
  }
  async function history(post,page=1,more=null){
    const {path}=post;
    const rows=await client.history(state.head,path,page);
    if(more)more.remove();
    else list.replaceChildren();
    for(const row of rows){
      const add=entry(row.commit.message.split('\n')[0],row.commit.author.date+' · '+row.sha.slice(0,7));
      async function snapshot(){
        const file=await client.get('/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+row.sha);
        return client.text(file.sha);
      }
      add('compare',async()=>{
        const {diffLines}=await import('diff');
        const before=await snapshot();
        const parts=diffLines(before,post.source,{timeout:500,maxEditLength:4000});
        if(!parts)throw new Error('差异过大，请在 GitHub 查看');
        const view=$('comparison').querySelector('pre');
        view.replaceChildren();
        for(const part of parts){
          const span=document.createElement(part.added?'ins':part.removed?'del':'span');
          span.textContent=part.value;
          view.append(span);
        }
        $('comparison').showModal();
      });
      add('restore',async()=>{
        const content=await snapshot();
        const old=post.html?readHTML(content,path):openFile(content,path);
        if(!post.html)checkArticle({...old,remote:post.doc.remote},state.posts,state.skipped);
        await write([{path,content}],'Restore '+path+' from '+row.sha.slice(0,7),'用 '+row.sha.slice(0,7)+' 恢复「'+old.meta.title+'」？将新建提交。');
      },'恢复此版本');
    }
    if(rows.length===100){
      const next=document.createElement('button');
      next.textContent='加载更早版本';
      next.className='load-history';
      next.onclick=()=>run(()=>history(post,page+1,next));
      list.append(next);
    }
    status.textContent='历史版本 · '+path+' · 已加载 '+list.querySelectorAll('.remote-row').length+' 条';
  }
  $('publish').onclick=()=>{
    if(!save())return notify('请先备份本机草稿');
    const draft=current();
    launch('all',async()=>{
      const doc=structuredClone(draft);
      doc.meta.draft=false;
      const changes=prepare(doc,state);
      const {path}=changes[0];
      const format=formatOf(doc);
      const type=kinds[kindOf(doc.meta,format==='html')][0];
      if(format==='mdx'){
        const {default:mdx}=await import('remark-mdx');
        unified().use(parse).use(mdx).parse(doc.body);
      }
      const date=releaseTime(doc.meta);
      if(!Number.isFinite(date))throw new Error('日期或定时发布时间无效');
      const action=date>Date.now()?'预约 '+new Date(date).toLocaleString():'发布';
      const warning=format==='md'?'':'\n含可执行代码，仅发布可信来源。';
      if(!await write(changes,'Publish '+doc.meta.title,action+type+'「'+doc.meta.title+'」？\n'+path+'\n将取消仅草稿，文件会立即公开。'+warning))return;
      const result=state.posts.find(p=>p.path===path);
      if(result && current()===draft){
        draft.remote=result.doc.remote;
        delete draft.assets;
        draft.meta.draft=false;
        changed();save();
      }
      modal.close();
      notify('已提交到 master');
    });
  };
  function put(url){
    modal.close();
    insert(formatOf(current())==='html'?'<img src="'+url+'" alt="图片">':'![图片]('+url+')');
  }
  function gallery(){
    for(const file of state.images){
      if(!matches(file.path)||state.archived.has(file.path)!==(tab==='trash'))continue;
      const url=file.path.slice(6);
      const add=entry(file.path.split('/').pop(),Math.ceil(file.size/1024)+' KB');
      const a=document.createElement('a'),img=document.createElement('img');
      img.loading='lazy';
      img.alt='预览图片';
      img.src=imagePreviews.get(url)||url;
      a.href=url;
      a.target='_blank';
      a.rel='noreferrer';
      a.append(img);
      list.lastChild.prepend(a);
      if(tab==='trash'){
        add('restore',()=>write([archiveImage(state,file.path,true)],'Restore '+file.path,'恢复到图片库？'),'恢复图片');
      }else{
        add('edit',()=>put(url),'插入正文');
        add('delete',()=>remove(file.path),'移入回收站');
      }
    }
  }
  async function upload(files){
    if(files.length>8)throw new Error('每次最多 8 张图片');
    const changes=[];
    for(const file of files){
      if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>15728640)throw new Error('仅支持 15 MB 内的 PNG、JPEG 和 WebP');
      const bitmap=await createImageBitmap(file);
      const scale=Math.min(1,2048/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      bitmap.close();
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.85));
      if(blob?.type!=='image/webp')throw new Error('当前浏览器不支持 WebP 编码');
      changes.push({path:'public/uploads/'+crypto.randomUUID()+'.webp',base64:bytes64(new Uint8Array(await blob.arrayBuffer()))});
    }
    if(!await write(changes,'Upload article images','确认公开上传 '+files.length+' 张 WebP 图片并插入正文？'))return;
    for(const file of changes){
      const url=file.path.slice(6);
      imagePreviews.set(url,'data:image/webp;base64,'+file.base64);
      put(url);
    }
  }
  $('images').onclick=()=>launch('media');
  $('upload').onclick=()=>$('pictures').click();
  $('pictures').onchange=e=>{
    const files=Array.from(e.target.files);
    e.target.value='';
    if(files.length) run(()=>upload(files));
  };
  for(const event of ['paste','drop','dragover']){
    $('code').addEventListener(event,e=>{
      const data=e.dataTransfer||e.clipboardData;
      if(!data?.types.includes('Files'))return;
      e.preventDefault();
      e.stopPropagation();
      const files=Array.from(data.files);
      if(files.length&&event!=='dragover')launch('media',()=>upload(files));
    },true);
  }
}
export const imagePreviews=new Map();
