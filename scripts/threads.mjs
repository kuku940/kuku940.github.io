import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { recentReplies } from '../src/replies.mjs';

const repository = 'kuku940/kuku940.github.io';
async function request(path, payload) {
  const response = await fetch('https://api.github.com/repos/'+repository+'/issues'+path,{
    method:payload?'POST':'GET',
    headers:{
      Authorization:'Bearer '+process.env.GITHUB_TOKEN,
      Accept:'application/vnd.github+json',
      'Content-Type':'application/json'
    },
    body:payload && JSON.stringify(payload),
    signal:AbortSignal.timeout(15000)
  });
  if(!response.ok) throw new Error('Issue sync: HTTP '+response.status);
  return response.json();
}

export async function sync(posts, api=request, checkOnly=false) {
  const existing = new Map();
  for(let page=1;;page++){
    const issues=await api('?state=all&per_page=100&page='+page);
    for(const issue of issues){
      if(issue.pull_request || issue.user?.login!=='github-actions[bot]') continue;
      const key=issue.body?.match(/^<!-- bubu:([a-f0-9]{64}) -->/)?.[1];
      if(key) existing.set(key,issue);
    }
    if(issues.length<100) break;
  }
  for(const post of posts){
    const key=createHash('sha256').update(post.href).digest('hex');
    const url=new URL(post.href,'https://kuku940.github.io');
    if(url.origin!=='https://kuku940.github.io') throw new Error('Invalid post URL');
    if(checkOnly && !existing.has(key)) return true;
    const issue=existing.get(key) || await api('',{
      title:'文章讨论 · '+post.title.slice(0,180),
      body:'<!-- bubu:'+key+' -->\n[阅读原文](<'+url.href+'>)\n\n欢迎留言交流。喜欢这篇文章，可以给本帖添加 +1 反应。'
    });
    const recent=await recentReplies(issue.comments,page=>
      api('/'+issue.number+'/comments?per_page=10&page='+page));
    const snapshot={number:issue.number,likes:issue.reactions?.['+1'] ?? 0,comments:issue.comments,recent};
    if(checkOnly){
      if(Object.entries(snapshot).some(([key,value])=>JSON.stringify(post[key])!==JSON.stringify(value))) return true;
    } else Object.assign(post,snapshot,{syncedAt:new Date().toISOString()});
  }
  return false;
}

export async function community(previous,request=fetch){
  try {
    const response=await request('https://giscus.app/api/discussions/categories?repo='+encodeURIComponent(repository),
      {signal:AbortSignal.timeout(7000)});
    if(response.status===403 || response.status===404) return null;
    if(!response.ok)return previous;
    const {repositoryId,categories}=await response.json();
    const category=categories.find(c=>c.name==='Announcements') || categories.find(c=>c.name==='General');
    return category&&repositoryId ? {id:repositoryId,name:category.name,category:category.id} : null;
  }catch{return previous}
}

if(import.meta.main){
  const checkOnly=process.argv.includes('--check');
  let previous=[];
  try {
    const result=await fetch('https://kuku940.github.io/threads.json?run='+process.env.GITHUB_RUN_ID,
      {signal:AbortSignal.timeout(10000)});
    if(result.ok) previous=await result.json();
  } catch { console.warn('Previous discussion snapshot unavailable'); }
  const last=previous[0]?.giscus??null;
  const giscus=await community(last);
  if(checkOnly){
    const publish=!previous.length || JSON.stringify(last)!==JSON.stringify(giscus) || await sync(previous,request,true);
    appendFileSync(process.env.GITHUB_OUTPUT,'publish='+publish+'\n');
  } else {
    const file='dist/threads.json';
    const posts=JSON.parse(readFileSync(file,'utf8'));
    const byPath=new Map(previous.map(post=>[post.href,post]));
    for(const post of posts){
      const old=byPath.get(post.href);
      if(old) Object.assign(post,{...old,title:post.title});
      post.giscus=giscus;
    }
    try {
      await sync(posts);
    } finally {
      writeFileSync(file, JSON.stringify(posts));
    }
  }
}
