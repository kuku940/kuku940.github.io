import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sync,community } from '../scripts/threads.mjs';

test('reader interaction activates only for an installed app with a supported category',async()=>{
  const enabled=await community(null,async()=>Response.json({repositoryId:'R',categories:[{name:'Announcements',id:'C'}]}));
  assert.deepEqual(enabled,{id:'R',name:'Announcements',category:'C'});
  assert.equal(await community(enabled,async()=>new Response(null,{status:403})),null);
  assert.equal(await community(enabled,async()=>new Response(null,{status:502})),enabled);
});
import { recentReplies } from '../src/replies.mjs';

test('discussion creation is idempotent across title changes and ignores user-supplied markers',async()=>{
  const issues=[];
  const api=async(path,data)=>{
    if(path) return issues;
    const issue={...data,user:{login:'github-actions[bot]'},number:issues.length+1,comments:0,reactions:{'+1':4}};
    issues.push(issue);
    return issue;
  };
  const post={title:'测试',href:'/notes/test/'};
  await sync([post],api);
  assert.equal(post.number,1);
  await sync([{...post,title:'新标题'}],api);
  assert.equal(issues.length,1);
  assert.equal(post.likes,4);
  assert.equal(await sync([post],api,true),false);
  issues[0].reactions['+1']++;
  assert.equal(await sync([post],api,true),true);
  assert.equal(post.likes,4);
  assert.equal(await sync([{title:'other',href:'/notes/new/'}],api,true),true);
  assert.equal(issues.length,1);
  issues[0].user.login='someone';
  await sync([post],api);
  assert.equal(post.number,2);
  await assert.rejects(sync([{title:'invalid',href:'//example.org/'}],api));
});

test('the latest ten replies span pages and only public display fields are kept',async()=>{
  const rows=Array.from({length:23},(_,i)=>({
    id:i+1, created_at:'2026-12-14T11:00:00Z',user:{login:'demo'},body:'文字',extra:'ignored'
  }));
  const replies=await recentReplies(rows.length,page=>rows.slice((page-1)*10,page*10));
  assert.equal(replies.length,10);
  assert.deepEqual(replies[0],{id:23,author:'demo',date:'2026-12-14',text:'文字'});
  assert.equal(replies[9].id,14);
});

test('edited and deleted comments trigger publication; errors preserve the last snapshot',async()=>{
  const posts=[{title:'test',href:'/test/'}];
  const comments=[{id:5,created_at:'2026-12-14',user:null,body:'before'}];
  let issue;
  const api=async(path,data)=>{
    if(data) return issue={...data,user:{login:'github-actions[bot]'},number:2,comments:1};
    if(path.startsWith('?')) return issue ? [issue] : [];
    assert.equal(path,'/2/comments?per_page=10&page=1');
    return comments;
  };
  await sync(posts,api);
  assert.equal(await sync(posts,api,true),false);
  comments[0].body='edited';
  assert.equal(await sync(posts,api,true),true);
  comments.pop();
  await assert.rejects(sync(posts,api),/Missing comments/);
  assert.equal(posts[0].recent[0].text,'before');
  issue.comments=0;
  assert.equal(await sync(posts,api,true),true);
  await sync(posts,api);
  assert.deepEqual(posts[0].recent,[]);
});
