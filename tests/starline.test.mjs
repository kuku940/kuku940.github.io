import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sample,trace,field,limits,count,sketch} from '../src/lake/starline.mjs';

test('star lines keep sharp turns and close a loop without storing every touch event',()=>{
  const path=[];
  for(let i=0;i<=100;i++)sample(path,i,0);
  for(let i=100;i>=50;i--)sample(path,i,2*(100-i));
  for(let i=50;i>=4;i--)sample(path,i,2*i);
  const line=trace(path);
  assert.deepEqual(line.at(-1),line[0]);
  assert.ok(line.length<=9);
  assert.ok(line.some(([x,y])=>x===100&&y===0));
  assert.ok(line.some(([x,y])=>x===50&&y===100));
  assert.deepEqual(trace([[0,0],[48,0],[0,0]]),[[0,0],[48,0],[0,0]]);
});

test('star lines are independent of straight-line sampling rate, and snap to existing stars',()=>{
  const p=[[-152,0],[152,0]];
  assert.deepEqual(trace(p),trace(Array.from({length:305},(_,i)=>[i-152,0])));
  assert.deepEqual(trace([[6,-1],[59,3]],[[[0,0],[60,0]]]),[[0,0],[60,0]]);
  assert.deepEqual(trace([[3,4],[4,5],[5,4]]),[[3,4]]);
  assert.deepEqual(trace([[0,0],[5,0],[10,0]]),[[0,0],[10,0]]);
  assert.deepEqual(trace([[10,10],[60,90],[10,10]],[Array(70).fill([165,0])]),[]);
  assert.deepEqual(trace([]),[]);
});

test('a crowded sky and a very long stroke stay inside the drawing budget',()=>{
  const path=[];
  sample(path,NaN,8);sample(path,1,Infinity);
  assert.equal(path.length,0);
  for(let i=0;i<9000;i++)sample(path,300*Math.cos(i),230*Math.sin(i*.71));
  assert.ok(path.length<=limits.samples);
  assert.ok(path.every(([x,y])=>Math.abs(x)<=field.x&&Math.abs(y)<=field.y));
  const book=sketch();
  for(let n=0;n<25;n++)book.add(path);
  assert.ok(count(book.lines)<=limits.points);
  assert.equal(book.add(path),false);
  book.clear();
  for(let i=0;i<limits.lines;i++)assert.ok(book.add([[i*15-120,0]]));
  assert.equal(book.add([[122,0]]),false);
});

test('one stroke is one edit, clear can be undone, and a fresh branch drops redo',()=>{
  const s=sketch();
  s.add([[0,4],[18,0]]);
  s.add([[31,12]]);
  const full=s.lines;
  s.clear();assert.deepEqual(s.lines,[]);
  s.undo();assert.deepEqual(s.lines,full);
  s.undo();assert.equal(s.lines.length,1);
  s.redo();assert.deepEqual(s.lines,full);
  s.undo();s.add([[115,84]]);
  assert.equal(s.canRedo,false);
  s.redo();assert.deepEqual(s.lines.at(-1),[[115,84]]);
  s.undo();s.undo();s.undo();assert.equal(s.canUndo,false);
});
