import test from 'node:test';
import assert from 'node:assert/strict';
import {decode,encode,chord,songs,variation} from '../src/radio/score.mjs';

test('radio scores fit a fragment, preserve chords and reject invalid links',()=>{
  for(const song of songs){
    for(const steps of [song.steps,variation(),Array(16).fill(255)]){
      const score={bpm:song.bpm,voice:song.voice,steps};
      assert.deepEqual(decode(encode(score)),score);
    }
  }
  assert.deepEqual(chord(129),['E5','C4']);
  for(const raw of ['v1-50-0-a','v1-177-0-'+'0'.repeat(32),'v1-80-4-'+'1'.repeat(32),'junk'])assert.equal(decode(raw),null);
});
