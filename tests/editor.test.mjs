import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openFile, exportFile, fresh } from '../src/editor/document.mjs';
import { releaseTime } from '../src/publication.mjs';

test('new files default to unpublished, plain Markdown keeps its body', () => {
  const doc = openFile('\uFEFF## 标题\r\n\r\n正文', '文章.md');
  assert.equal(doc.meta.title, '文章');
  assert.equal(releaseTime(doc.meta), Infinity);
  assert.equal(openFile(exportFile(doc), 'other.md').body, '## 标题\n\n正文');
  assert.throws(() => exportFile(fresh()), /标题/);
});

test('metadata, schedule and custom keys survive editing', () => {
  const doc = openFile(['---','title: 测试','path: notes/x','date: 2026-12-12',
    'publishAt: 2026-12-19T09:30:00+08:00','tags: 写作，技术','custom: [1, 2]','---','','正文'].join('\n'), 'a.md');
  doc.meta.title = '标题: "你好" #1\n第二行';
  const saved = openFile(exportFile(doc), 'out.md');
  assert.equal(saved.meta.title, doc.meta.title);
  assert.equal(saved.meta.path, 'notes/x');
  assert.deepEqual(saved.meta.custom, [1,2]);
  assert.deepEqual(saved.meta.tags, ['写作','技术']);
  assert.equal(releaseTime(saved.meta), Date.parse('2026-12-19T01:30:00Z'));
});

test('reject invalid fields and reserved pages', () => {
  for (const field of ['date: null','draft: "false"','title: [1]','publishAt: bad']) {
    assert.throws(()=>openFile('---\n'+field+'\n---\ntext', 'test.md'));
  }
  const doc = openFile('text', 'test.md');
  for (const path of ['editor','editor/post','../a','notes//x']) {
    doc.meta.path = path;
    assert.throws(()=>exportFile(doc), /路径/);
  }
});
