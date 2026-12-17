import test from 'node:test';
import assert from 'node:assert/strict';
import {experiments,defaults,evaluate} from '../src/components/labs/experiments.mjs';
import {scenarios,simulate} from '../src/components/labs/pool-simulation.mjs';

function stats(name,settings={},step=0){
  const model=experiments[name];
  return evaluate(model,{...defaults(model),...settings},step).stats.map(s=>s.value);
}

test('GC separates reachability from reclaimed space',()=>{
  assert.deepEqual(stats('heap',{held:false}),['34 MB','16 MB','0 MB']);
  assert.deepEqual(stats('heap',{gc:true}),['22 MB','22 MB','12 MB']);
  assert.deepEqual(stats('heap',{gc:true,held:false}),['16 MB','16 MB','18 MB']);
});
test('burst admission queues before starting workers beyond core',()=>{
  assert.deepEqual(stats('pool'),[4,4,2]);
  assert.deepEqual(stats('pool',{queue:8,max:8}),[2,8,0]);
  assert.equal(evaluate(experiments.pool,defaults(experiments.pool)).rows[2].text,'#7 · #8');
});
test('report deadline counts only completed work and excludes rejections from late reports',()=>{
  const note=values=>evaluate(experiments.pool,{...defaults(experiments.pool),...values}).note;
  assert.match(note({}),/交付 8 份，迟到 0 份，拒绝 2 份。最后一份在第 2 秒/);
  assert.match(note({queue:8}),/交付 4 份，迟到 6 份，拒绝 0 份。最后一份在第 5 秒/);
  assert.match(note({queue:8,core:4}),/交付 8 份，迟到 2 份，拒绝 0 份。最后一份在第 3 秒/);
  assert.match(note({jobs:1}),/交付 1 份，迟到 0 份，拒绝 0 份。最后一份在第 1 秒/);
  assert.match(note({max:5,queue:5}),/交付 10 份，迟到 0 份/);
  assert.match(note({jobs:7,max:5,queue:5}),/交付 4 份，迟到 3 份/);
  assert.match(note({jobs:7,max:5,queue:5,core:5}),/交付 7 份，迟到 0 份/);
});
test('compensation failure keeps the reservation; lost replies lead to reconciliation',()=>{
  assert.deepEqual(stats('saga',{stuck:true},3),['4 / 6','待重试','1 件']);
  assert.deepEqual(stats('saga',{stuck:true},5),['6 / 6','已取消','0 件']);
  assert.deepEqual(stats('saga',{issue:2},4),['5 / 5','已确认','0 件']);
});
test('nested retries multiply unless blocked',()=>{
  assert.deepEqual(stats('retries'),[90,0,0]);
  assert.deepEqual(stats('retries',{breaker:true}),[5,85,0]);
  assert.equal(stats('retries',{a:0})[0],30);
});
test('causal mask excludes future keys before softmax',()=>{
  assert.equal(stats('attention')[2],'7.00');
  assert.deepEqual(stats('attention',{position:1,score:5}).slice(1),[1,'0.00']);
  assert.equal(stats('attention',{position:1,mask:false})[2],'7.00');
});
test('evidence must survive chunking, retrieval and ranking',()=>{
  for(const options of [{k:3},{join:true},{join:true,k:2,rank:false}]){
    assert.equal(stats('rag',options)[2],'证据不足');
  }
  assert.equal(stats('rag',{join:true,k:2})[2],'650 元');
});
test('tool loop requests missing input and stops on exhausted budget',()=>{
  assert.deepEqual(stats('react',{known:false},1),['2 / 2','等待用户','0 / 3']);
  assert.deepEqual(stats('react',{mode:2},4),['5 / 5','未确认','3 / 3']);
  assert.deepEqual(stats('react',{mode:1},4),['5 / 5','完成','3 / 3']);
});
test('parallel tasks respect dependencies and review cost',()=>{
  assert.deepEqual([1,2,3].map(slots=>stats('team',{slots})[1]),['18 s','12 s','11 s']);
  assert.equal(stats('team',{redo:true})[1],'17 s');
});
test('context reserves output and compresses only older history',()=>{
  assert.deepEqual(stats('context'),['9,200','1,008','112.3%']);
  assert.deepEqual(stats('context',{summary:true}),['6,500','1,692','79.3%']);
  assert.deepEqual(stats('context',{summary:true,turns:2}),stats('context',{turns:2}));
});

test('pool replay conserves requests, separates rejection from lateness and saturates JDBC',()=>{
  const frames=scenarios.map(s=>simulate(s));
  for(const [i,series] of frames.entries()){
    for(const f of series){
      assert.equal(f.done+f.active+f.queued+f.rejected,f.second*2000);
      assert.ok(f.borrowed<=50 && f.active<=scenarios[i].max && f.queued<=scenarios[i].queue);
      assert.ok(f.late<=f.done && f.pending+f.borrowed<=f.active);
    }
  }
  assert.equal(frames[0][4].queued,9200);
  assert.deepEqual(frames.map(series=>series.at(-1).throughput),[1250,1250,1250,2000,2000]);
  assert.deepEqual(frames.slice(0,2).map(s=>s.at(-1).pending),[90,290]);
  assert.deepEqual(frames.map(s=>s.at(-1).rejected),[4830,4630,8880,0,0]);
  assert.equal(frames[2].at(-1).p99,240);
});
test('pool deadlines group by arrival, including rejected and unfinished requests',()=>{
  const series=scenarios.map(s=>simulate(s));
  assert.equal(series[0][0].cohort,null);
  assert.deepEqual(series[0][1].cohort,{second:1,onTime:160,total:2000});
  assert.deepEqual(series.map(s=>s.at(-1).cohort.onTime),[0,0,1250,2000,2000]);
  // Workers created by a failed offer immediately serve the triggering requests.
  assert.equal(series[0][6].cohort.onTime,200-16);
  assert.equal(series[1][6].cohort.onTime,400-16);
});
test('resource budgets expose additional constraints',()=>{
  assert.equal(stats('burst',{replicas:20})[2],40);
  assert.equal(stats('headroom')[2],-192);
  assert.deepEqual(stats('capacity'),[1250,'连接',750]);
  assert.equal(stats('deadline',{delay:120})[2],'成功');
  assert.equal(stats('deadline',{delay:50})[2],'仍失败');
  assert.equal(stats('deadline')[2],'放弃');
});
test('terminal transitions and idempotency keys suppress duplicate side effects',()=>{
  for(const order of [0,1]){
    assert.equal(stats('race',{order})[2],1);
    assert.equal(stats('race',{order,guard:false})[2],3);
  }
  assert.deepEqual(stats('delivery'),[2,1,0]);
  assert.deepEqual(stats('delivery',{key:false}),[2,2,1]);
});
test('answers vary with retrieved evidence and tool observations',()=>{
  assert.equal(stats('rag',{k:2,join:true,amount:720})[2],'720 元');
  const run=mode=>evaluate(experiments.react,{...defaults(experiments.react),mode,station:1},99).rows.at(-1).text;
  assert.match(run(1),/宁波/);
  assert.doesNotMatch(run(2),/宁波/);
  assert.match(run(3),/核对/);
  assert.deepEqual([1,2,3].map(k=>stats('fusion',{k})[0]),['落选',1,3]);
});
test('inference budget, fan-out and stale memory counterexamples',()=>{
  assert.deepEqual(stats('kv'),[128,16,24]);
  assert.equal(stats('kv',{heads:1})[1],64);
  assert.equal(stats('quorum')[0],'90.44%');
  assert.equal(stats('memory',{policy:2,corrected:true,stale:true})[2],'500 元');
  assert.equal(stats('memory',{policy:2,corrected:true})[2],'650 元');
  assert.equal(stats('context',{reserve:400})[1],'208');
});
