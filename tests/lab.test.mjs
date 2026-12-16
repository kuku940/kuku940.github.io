import test from 'node:test';
import assert from 'node:assert/strict';
import {convert,limit} from '../src/lab/convert.mjs';
import {validPath} from '../src/path.mjs';

test('JSON keeps original tokens and rejects malformed or excessively nested data',async()=>{
  const text='{"id":900719925474099312345,"id":-0.00,"name":"A B","empty":[]}';
  const formatted=await convert('json',text,{indent:4});
  assert.match(formatted.text,/\n    "id"/);
  assert.equal((await convert('json',formatted.text,{mode:1})).text,text);
  await assert.rejects(convert('json','{"a":2,}'));
  await assert.rejects(convert('json','['.repeat(81)+']'.repeat(81)));
  assert.equal(validPath('tools/json'),false);
});

test('YAML and JSON conversion handles Unicode, booleans and unsafe integers',async()=>{
  const doc={name:'轨道实验室',items:[null,true,'true']};
  const yaml=await convert('yaml',JSON.stringify(doc),{mode:1});
  assert.deepEqual(JSON.parse((await convert('yaml',yaml.text)).text),doc);
  await assert.rejects(convert('yaml','id: 9223372036854775807'),/安全范围/);
  await assert.rejects(convert('yaml','a: &x hello\nb: *x'));
});

test('Base64 and URL components round trip UTF-8 and reject invalid input',async()=>{
  const input='中文?/&=+ x\n';
  for(const key of ['url','base64']){
    const {text}=await convert(key,input);
    assert.equal((await convert(key,text,{mode:1})).text,input);
    await assert.rejects(convert(key,'%%%',{mode:1}));
  }
  const encoded=await convert('base64',input,{variant:true});
  assert.doesNotMatch(encoded.text,/[+/=]/);
  assert.equal((await convert('base64',encoded.text,{mode:1,variant:true})).text,input);
  await assert.rejects(convert('base64','a'.repeat(limit+1)));
});

test('Unix conversion respects UTC+8, milliseconds, leap days and negative times',async()=>{
  assert.equal((await convert('time','1970-01-01 08:00',{mode:2})).stamp,0);
  assert.match((await convert('time','-1',{mode:1})).text,/07:59:59.999/);
  assert.match((await convert('time','2024-02-29',{mode:2})).text,/2024-02-28T16:00:00/);
  await assert.rejects(convert('time','2026-02-29',{mode:2}));
});

test('hash, UUID and diff output',async()=>{
  assert.equal((await convert('hash','abc')).text,'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const ids=(await convert('uuid','',{count:10,mode:1})).text.split('\n');
  assert.equal(new Set(ids).size,10);
  assert.ok(ids.every(v=>/^[0-9A-F]{8}-[0-9A-F]{4}-4/.test(v)));
  await assert.rejects(convert('uuid','',{count:501}));
  const diff=await convert('diff','a\nb',{second:'a\nc'});
  assert.equal(diff.text,'  a\n- b\n+ c');
  assert.equal(diff.parts.map(p=>p.value).join(''),'a\nb\nc');
});
