import test from 'node:test';
import assert from 'node:assert/strict';
import {activity} from '../src/activity.mjs';
import {validPath} from '../src/path.mjs';

test('updates rank independently of publication, without duplicate debuts or unreleased notes',()=>{
  const game={href:'/articles/a.html',kind:'game',date:'2026-11-01',title:'A'};
  const post={href:'/b/',kind:'article',date:'2026-11-02',title:'B',revisions:[{date:'2026-11-03',description:'revision'}]};
  const versions=[{date:'2026-11-05'}, {date:'2026-11-04',description:'new'}, {date:game.date}];
  const {events,latest}=activity([post,game],{[game.href]:versions},[],Date.parse('2026-11-03T16:00Z'));
  assert.deepEqual(events.map(e=>e.kind),['游戏更新','文章修订','文章发布','游戏发布']);
  assert.equal(events[0].href,'/games/a/');
  assert.deepEqual(latest.map(p=>p.date),[game.date,post.date]);
  assert.equal(latest[0].update.description,'new');
  assert.equal(latest[1].update.description,'revision');
  assert.equal(game.update,undefined);
  assert.equal(validPath('labs/test'),false);
  assert.equal(validPath('log'),false);
});
