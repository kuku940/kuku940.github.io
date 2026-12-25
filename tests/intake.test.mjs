import {test} from 'node:test';
import assert from 'node:assert/strict';
import {zipSync,strToU8} from 'fflate';
import {backupBundle,intake,prepare,serialize} from '../src/editor/intake.mjs';
import {readHTML,repository} from '../src/editor/repository.mjs';
import {htmlPreview} from '../src/editor/sandbox.mjs';
import {destination,kindOf} from '../src/kinds.mjs';
import {validPath} from '../src/path.mjs';

const zip=entries=>new File([zipSync(Object.fromEntries(Object.entries(entries).map(([key,value])=>[key,strToU8(value)])))],'pack.zip');
const html='<head><title>Demo</title></head><body><canvas></canvas><p>游戏</p><svg><title>图示</title></svg></body>';

test('editor and static routes reserve generated files and asset paths',async()=>{
  const doc=await intake(new File(['# Title\ntext'],'entry.md'));
  for(const path of ['rss.xml','rss.xml/post','404','404.html','index.html','posts/index.html',
    'next-release.json','threads.json','sitemap-index.xml','sitemap-0.xml','favicon.svg',
    '_astro/mod','uploads/image','orbits/image','%72ss.xml',' rss.xml','tools/json','journal','play/galaxy']){
    doc.meta.path=path;
    assert.equal(validPath(path),false,path);
    assert.throws(()=>prepare(doc,{posts:[]}),/路径/,path);
  }
  assert.ok(validPath('notes/rss.xml-explained'));
  assert.ok(validPath('2026/12/16/redis-avalanche'));
});

test('replacing Markdown preserves omitted classification and respects explicit changes',async()=>{
  for(const ext of ['md','mdx']){
    const name='post.'+ext;
    const previous=await intake(new File(['---\ncategory: 看得见的架构\ntags: [Java]\n---\n# 原稿'],name));
    previous.remote={path:'src/posts/'+name,sha:'original'};
    const updated=await intake(new File(['# 新正文'],name),previous);
    assert.equal(updated.meta.category,'看得见的架构');
    assert.deepEqual(updated.meta.tags,['Java']);
    const changed=await intake(new File(['---\ncategory: 随笔\ntags: []\n---\n# 新正文'],name),previous);
    assert.equal(changed.meta.category,'随笔');
    assert.deepEqual(changed.meta.tags,[]);
  }
});

test('game metadata and URL are stable across replacement; stale revisions fail',async()=>{
  const path='public/articles/old.html',sha='123';
  const old=readHTML(html,path);
  old.remote={path,sha};
  old.meta.date='2026-12-01';
  old.meta.category='小游戏';
  const doc=await intake(new File([html],'different.html'),old);
  assert.equal(doc.meta.date,old.meta.date);
  assert.equal(doc.meta.kind,'game');
  assert.equal(destination({kind:'game',href:'/articles/old.html'}),'/games/old/');
  doc.meta.title='游戏 & <demo>';
  const [change]=prepare(doc,{posts:[{path,sha}]});
  assert.equal(change.path,path);
  assert.equal(readHTML(change.content,path).meta.title,doc.meta.title);
  assert.match(change.content,/<svg><title>图示/);
  assert.throws(()=>prepare(doc,{posts:[{path,sha:'other'}]}),/远程/);
  await assert.rejects(intake(new File(['abc'],'new.md'),old),/原格式/);
});

test('game import accepts an implicit head, preserves scripts and appends release notes atomically',async()=>{
  const path='public/articles/game.html',sha='123';
  const old=readHTML(html,path);
  old.meta.kind='game';
  old.remote={path,sha};
  const body='<canvas></canvas><script>const keep = "</head>";</script>';
  const source='<!doctype html><html lang="zh"><meta charset="utf-8"><title>Game</title><meta name="release-note" content="新增赛道">'+body+'</html>';
  const doc=await intake(new File([source],'new.html'),old);
  const state={posts:[{path,sha,source:html}],releases:{'/articles/game.html':[{title:'初版'}]}};
  assert.equal(prepare(doc,state).length,1);
  doc.meta.draft=false;
  const [game,log]=prepare(doc,state);
  assert.ok(game.content.includes('</head>'+body));
  assert.equal(game.path,path);
  assert.equal(log.path,'src/game-releases.json');
  const records=JSON.parse(log.content)['/articles/game.html'];
  assert.equal(records[0].description,'新增赛道');
  assert.equal(records[1].title,'初版');
  assert.equal(state.releases['/articles/game.html'].length,1);
});

test('MDX stays MDX and imported metadata is editable',async()=>{
  const doc=await intake(new File(['# 新实验\n\n正文\n<Demo/>'],'test.mdx'));
  assert.equal(doc.meta.title,'新实验');
  assert.equal(doc.meta.description,'正文');
  assert.match(prepare(doc,{posts:[]})[0].path,/\.mdx$/);
  doc.meta.kind='game';
  assert.throws(()=>prepare(doc,{posts:[]}),/HTML/);
  assert.throws(()=>kindOf({kind:'unknown'}));
});

test('ZIP scopes local resources to an immutable directory and previews scripts as data',async()=>{
  const doc=await intake(zip({'demo/index.html':html+'<script src="./a.js"></script><img src="cover.png">','demo/a.js':'alert(1)','demo/cover.png':'img'}));
  assert.equal(doc.assets.length,2);
  assert.equal(doc.meta.cover,doc.assets[1].path.slice(6));
  assert.match(serialize(doc),/<base href="\/bundles\//);
  assert.match(htmlPreview(doc.body,doc.assets),/src="data:text\/javascript;base64,/);
  const changes=prepare(doc,{posts:[]});
  assert.equal(changes.length,3);
  const restored=await intake(new File([await backupBundle(doc,'index.html')],'backup.zip'));
  assert.equal(restored.assets.length,2);
  assert.notEqual(restored.meta.cover,doc.meta.cover);
  assert.ok(restored.assets.some(a=>a.path==='public'+restored.meta.cover));
  await assert.rejects(repository(()=>assert.fail()).commit({bundles:new Set([changes[1].path])},changes,'test'),/只能新增/);
  const md=await intake(zip({'post.md':'# title\n![alt](img.png)','img.png':'img'}));
  assert.ok(md.body.includes(md.meta.cover));
});

test('reject ambiguous, missing, oversized and out-of-scope assets',async()=>{
  for(const entries of [
    {'../a.md':'oops'}, {'file.md':'a','second.html':html},
    {'file.md':'![test](missing.jpg)','a.jpg':'img'},
    {'a.html':html,'code.exe':'x'}, {'file.md':'a'.repeat(2100000)}
  ])await assert.rejects(intake(zip(entries)));
});

test('publishing a changed Markdown article keeps prior revisions and skips unchanged bodies',async()=>{
  const path='src/posts/demo.md',sha='original';
  const old=await intake(new File(['# 原稿'],'demo.md'));
  old.meta.date='2020-01-01';
  old.meta.draft=false;
  old.meta.revisions=[{date:'2020-01-02',description:'旧记录'}];
  old.remote={path,sha};
  const state={posts:[{path,sha,doc:old}]};
  const updated=await intake(new File(['# 新正文'],'demo.md'),old);
  updated.meta.draft=false;
  const result=await intake(new File([prepare(updated,state)[0].content],'demo.md'));
  assert.equal(result.meta.revisions.length,2);
  assert.equal(result.meta.revisions[1].description,'旧记录');
  assert.equal(old.meta.revisions.length,1);
  const unchanged=await intake(new File([prepare(old,state)[0].content],'demo.md'));
  assert.deepEqual(unchanged.meta.revisions,old.meta.revisions);
});
