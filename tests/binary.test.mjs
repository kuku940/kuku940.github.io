import test from 'node:test';
import assert from 'node:assert/strict';
import {demo,design,parseSystem,serialize} from '../src/binary/system.mjs';
import {validPath} from '../src/path.mjs';

test('binary: same pair and anniversary reproduce the sky independently of wishes',()=>{
  const value={...demo,a:'北 & 南',b:'B+#',wish:'25% / 星空'};
  assert.deepEqual(parseSystem(serialize(value)),value);
  assert.deepEqual(design(value),design({...value,wish:'new'}));
  assert.notEqual(design(value).seed,design(demo).seed);
  assert.notEqual(design(value).seed,design({...value,date:'2026-12-16'}).seed);
  assert.equal(validPath('binary/post'),false);
});
test('binary: reject malformed links, rolled dates, missing names and oversized wishes',()=>{
  for(const hash of ['#v1?','#v2?foo',serialize({...demo,a:'  '}),serialize({...demo,b:'a'.repeat(13)}),
    serialize({...demo,date:'2026-02-29'}),serialize({...demo,wish:'x'.repeat(37)})]){
    assert.equal(parseSystem(hash),null);
  }
});
