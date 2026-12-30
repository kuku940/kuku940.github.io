import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wrapSky,openSky} from '../src/lake/gift.mjs';

const work={name:'蓝鲸座🐋',ink:1,lines:[[[-176,-116],[176,116],[0,0]],[[1,-2]]]};
test('sky gifts only carry this drawing and the chosen greeting in the URL fragment',()=>{
  const message='星星在说，晚安！';
  const hash=wrapSky({...work,at:99,raw:'not included'},message);
  assert.match(hash,/^#sky=1\.[A-Za-z0-9_-]+$/);
  assert.deepEqual(openSky(hash),{work,message});
  assert.deepEqual(openSky(wrapSky(work)),{work,message:''});
  assert.deepEqual(openSky(wrapSky(work,'<b>只是文字</b>')),{work,message:'<b>只是文字</b>'});
  for(let i=0;i<hash.length;i++)assert.equal(openSky(hash.slice(0,i)),null);
  assert.equal(openSky(hash+'AA'),null);
});

test('sky gifts fit the chart even with the longest name, greeting and 16 connected strokes',()=>{
  const full={name:'星'.repeat(12),ink:2,lines:[Array(57).fill([176,-116]),...Array(15).fill([[-176,116]])]};
  const message='礼'.repeat(32);
  const hash=wrapSky(full,message);
  assert.ok(hash.length<480);
  assert.deepEqual(openSky(hash),{work:full,message});
  assert.deepEqual(openSky(wrapSky({...work,ink:0,name:'',lines:[[[0,0]]]})).work.lines,[[[0,0]]]);
});

test('sky gifts reject broken or out-of-bounds drawings, control characters and malformed text',()=>{
  for(const value of [null,{},undefined,'','#draw','#sky=2.Qw','#sky=1.'+'A'.repeat(5000),'#sky=1.AAQq*Ukj']){
    assert.equal(openSky(value),null);
  }
  for(const specimen of [{ink:-1},{ink:3},{ink:0.5},{name:'a'.repeat(13)},{name:'\ud800'},{name:'\u202ehidden'},
    {lines:[]},{lines:[[]]},{lines:[[[0,117]]]},{lines:[[[177,0]]]},{lines:[[[0,.1]]]},
    {lines:Array(17).fill([[1,1]])},{lines:[Array(73).fill([1,1])]}]){
    assert.equal(wrapSky({...work,...specimen}),null);
  }
  for(const text of ['x'.repeat(33),'x\ny','\0','\udc00','\u2066hello'])assert.equal(wrapSky(work,text),null);
  const fragment=bytes=>'#sky=1.'+Buffer.from(bytes).toString('base64url');
  for(const bytes of [
    [3,1,0,0,128,0,0],[0,1,0,0,0,0,0],[0,1,0,0,128,0,255],[0,1,0,0,129,128,0],
    [0,1,1,0,192,128,0,0],[0,1,0,2,226,63,128,0,0],[0,1,0,0,192,0,0],
  ])assert.equal(openSky(fragment(bytes)),null);
});
