import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {allowed,checkArticle,repository,readHTML,updateHTML,archiveImage} from '../src/editor/repository.mjs';
import {openFile} from '../src/editor/document.mjs';
import {lock,unlock,exchange,merge} from '../src/vault.mjs';

const example=readFileSync('examples/article.md','utf8');
test('new posts cannot overwrite existing URLs, stale files or workflow paths',()=>{
  const doc=openFile(example,'a.md');
  const posts=[{path:'src/posts/a.md',sha:'a',doc}];
  assert.throws(()=>checkArticle(doc,posts),/已有/);
  doc.remote={path:posts[0].path,sha:'b'};
  assert.throws(()=>checkArticle(doc,posts),/远程/);
  doc.remote.sha='a';
  assert.match(checkArticle(doc,posts),/发布流程/);
  for(const path of ['.github/workflows/pages.yml','public/articles/../other.html','src/posts/settings.js','public/uploads/a.svg']) assert.equal(allowed(path),false);
});
test('commits use a single non-forced fast-forward and reject stale heads',async()=>{
  const calls=[];
  const client=repository(async(path,method,payload)=>{
    calls.push({path,method,payload});
    if(path.endsWith('/git/ref/heads/master'))return {object:{sha:'live'}};
    if(path.endsWith('/git/trees'))return {sha:'tree'};
    return {sha:'commit'};
  });
  const changes=[{path:'src/posts/a.md',content:'test'},{path:'src/posts/old.md',remove:true}];
  await assert.rejects(client.commit({head:'old'},changes,'test'),/分支/);
  assert.equal(calls.length,1);
  await client.commit({head:'live',base:'base'},changes,'update');
  assert.equal(calls[2].payload.tree[1].sha,null);
  assert.equal(calls.at(-1).method,'PATCH');
  assert.deepEqual(calls.at(-1).payload,{sha:'commit',force:false});
});
test('updating a standalone report preserves its scripts and markup',()=>{
  const original=readFileSync('examples/report.html','utf8');
  const updated=updateHTML(original,{draft:true,category:'A&B',tags:'One,Two'});
  const doc=readHTML(updated,'public/articles/r.html');
  assert.equal(doc.meta.draft,true);
  assert.equal(doc.meta.category,'A&B');
  assert.deepEqual(doc.meta.tags,['One','Two']);
  assert.equal(updated.slice(updated.indexOf('</head>')),original.slice(original.indexOf('</head>')));
});
test('vault contents are encrypted, and wrong keys cannot overwrite the cloud copy',async()=>{
  const key='a long random test phrase';
  const favorites={'/post/':-100};
  const content=await lock(favorites,key);
  assert.ok(!content.includes('/post/'));
  assert.deepEqual(await unlock(content,key),favorites);
  let writes=0;
  const api=async(path,method)=>{
    if(method)writes++;
    const gist={id:'1',public:false,files:{'bubu-favorites.enc':{content}}};
    return path.includes('?')?[gist]:gist;
  };
  await assert.rejects(exchange(api,'favorites','wrong password',{}),/口令/);
  assert.equal(writes,0);
  assert.deepEqual(merge({'/post/':90},favorites,'favorites'),favorites);
});
test('conflicting drafts keep both texts',()=>{
  const doc=openFile(example,'a.md');
  const result=merge({[doc.id]:doc},{[doc.id]:{...doc,body:'other'}},'drafts');
  assert.deepEqual(Object.values(result).map(d=>d.body),[doc.body,'other']);
  const again=merge({[doc.id]:{...doc,body:'other'}},result,'drafts');
  assert.equal(Object.keys(again).length,2);
  assert.equal(Object.keys(merge(result,again,'drafts')).length,2);
});

function mockRepo(large=false){
  const path='src/posts/article.md';
  const calls=[];
  const client=repository(async url=>{
    calls.push(url);
    if(url.endsWith('/heads/master'))return {object:{sha:'other'}};
    if(url.includes('/git/commits/'))return {tree:{sha:url.split('/').pop()}};
    if(url.includes('/git/trees/')){
      const tree=[{mode:'100644',type:'blob',path,sha:url.includes('/mine?')?'myBlob':'otherBlob'}];
      if(large)tree.push({...tree[0],path:'src/posts/large.md',size:2097153,sha:'large'});
      return {tree};
    }
    if(url.includes('/git/blobs/'))return {encoding:'base64',size:example.length,content:Buffer.from(example).toString('base64')};
    if(url.includes('/commits?'))return [{sha:'older'}];
    throw new Error(url);
  });
  return {client,path,calls};
}

test('publish refresh reads only the committed snapshot, even when master advances',async()=>{
  const {client}=mockRepo();
  const mine=await client.load('mine');
  const latest=await client.load();
  assert.equal(mine.posts[0].doc.remote.sha,'myBlob');
  assert.equal(latest.posts[0].doc.remote.sha,'otherBlob');
  assert.throws(()=>checkArticle(mine.posts[0].doc,latest.posts),/远程/);
});

test('oversized entries do not stop the catalogue and are never overwritten',async()=>{
  const {client,calls}=mockRepo(true);
  const state=await client.load();
  assert.equal(state.posts.length,1);
  assert.equal(state.skipped.length,1);
  assert.ok(!calls.some(url=>url.endsWith('/blobs/large')));
  const doc=structuredClone(state.posts[0].doc);
  checkArticle(doc,state.posts,state.skipped);
  doc.meta.path='notes/new';
  assert.throws(()=>checkArticle(doc,state.posts,state.skipped),/路径/);
  await assert.rejects(client.commit(state,[{path:'src/posts/large.md',content:'x'}]),/覆盖/);
});

test('size limits apply to UTF-8 including front matter and every batch write',async()=>{
  const doc=openFile(example,'a.md');
  doc.body='文'.repeat(700000);
  assert.throws(()=>checkArticle(doc,[]),/2 MB/);
  const {client,calls}=mockRepo();
  await assert.rejects(client.commit({},[{path:'src/posts/a.md',content:'ok'},
    {path:'public/articles/r.html',content:doc.body}]),/2 MB/);
  assert.equal(calls.length,0);
});

test('image trash preserves the asset and supports restore without permanent removal',async()=>{
  const path='public/uploads/pic.webp';
  const state={images:[{path}],archived:new Set()};
  const change=archiveImage(state,path);
  assert.notEqual(change.path,path);
  assert.deepEqual(JSON.parse(change.content),[path]);
  state.archived.add(path);
  assert.deepEqual(JSON.parse(archiveImage(state,path,true).content),[]);
  await assert.rejects(mockRepo().client.commit(state,[{path,remove:true}]),/回收站/);
});

test('history pagination stays on the same commit and encodes the path',async()=>{
  const {client,calls}=mockRepo();
  const path='public/articles/汉 字.html';
  await client.history('mine',path,2);
  const params=new URL(calls[0],'https://api.github.com').searchParams;
  assert.equal(params.get('sha'),'mine');
  assert.equal(params.get('page'),'2');
  assert.equal(params.get('path'),path);
});

function gistStore(){
  const rows=[];
  const api=async (path,method,payload)=>{
    if(path.startsWith('/gists?'))return structuredClone(rows);
    if(method==='POST'){
      const row={...payload,id:String(rows.length+1)};
      rows.push(row);
      return structuredClone(row);
    }
    const row=rows.find(g=>path==='/gists/'+g.id);
    if(method==='PATCH'){
      for(const [name,file] of Object.entries(payload.files)){
        if(file===null)delete row.files[name];
        else row.files[name]=file;
      }
    }
    return structuredClone(row);
  };
  return {api,rows};
}
test('legacy vault migration, one-sided edits, conflicts and repeat sync',async()=>{
  const {api,rows}=gistStore();
  const doc=openFile(example,'a.md'),id=doc.id;
  const password='test passphrase';
  const sync=local=>exchange(api,'drafts',password,local);
  const content=await lock({[id]:doc},password);
  rows.push({id:'1',public:false,files:{'bubu-drafts.enc':{content}}});
  const start=await sync({});
  const newer=await sync({[id]:{...start[id],body:'new'}});
  assert.equal(Object.keys(newer).length,1);
  assert.equal((await sync(start))[id].body,'new');
  const both=await sync({[id]:{...start[id],body:'conflict'}});
  assert.deepEqual(Object.values(both).map(d=>d.body).sort(),['conflict','new']);
  assert.equal(Object.keys(await sync(both)).length,2);
  assert.equal(Object.keys(rows[0].files).length,1);
});

test('deleted drafts stay deleted after stale sync and concurrent edits survive as a copy',async()=>{
  const {api}=gistStore();
  const doc=openFile(example,'sample.md'),id=doc.id;
  const sync=local=>exchange(api,'drafts','test passphrase',local);
  const start=await sync({[id]:doc});
  const removed=await sync({[id]:{id,deleted:true,updated:100,syncHash:start[id].syncHash}});
  assert.equal(removed[id].deleted,true);
  assert.equal(Object.values(await sync(start)).filter(x=>!x.deleted).length,0);
  const edited=await sync({[id]:{...start[id],body:'offline edits'}});
  assert.equal(edited[id].deleted,true);
  assert.deepEqual(Object.values(edited).filter(x=>x.conflict).map(x=>x.body),['offline edits']);
  assert.equal(Object.keys(await sync(edited)).length,2);
});

test('an edit between read and PATCH survives and is merged on retry',async()=>{
  const {api,rows}=gistStore();
  const sync=(service,data)=>exchange(service,'favorites','test password',data);
  const start=await sync(api,{'/test/':1});
  const competing=async (url,method,payload)=>{
    if(method==='PATCH')await sync(api,{...start,'/second/':3});
    return api(url,method,payload);
  };
  await assert.rejects(sync(competing,{'/test/':-2}),/并发/);
  assert.equal(Object.keys(rows[0].files).length,2);
  assert.deepEqual(await sync(api,{}),{'/test/':-2,'/second/':3});
  assert.equal(Object.keys(rows[0].files).length,1);
});
