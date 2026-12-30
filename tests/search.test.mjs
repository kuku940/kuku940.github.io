import test from 'node:test';
import assert from 'node:assert/strict';
import {rankDestinations,namedStop} from '../src/search.mjs';

const items=[
  ['星际自动贩卖机','售货机 月背末班车 车票'],
  ['我的小宇宙','星球 书信 星球明信片'],
  ['星际电台','OrbitFM 银河快讯 听电台'],
  ['星座画室','星座 星湖画星座 画板 画星座'],
  ['星湖观景台','星湖 星座 灯塔'],
  ['星轨特快','轨道 轨道车票 车票'],
  ['售货机','星际自动贩卖机'],
  ['游园地图','地图'],
].map(([title,aliases])=>({title,aliases}));
const search=term=>rankDestinations(items,term).map(x=>x.title);

test('park search ranks title and alias matches ahead of partial matches',()=>{
  assert.deepEqual(search('售货机'),['售货机','星际自动贩卖机']);
  assert.deepEqual(search('星际自动贩卖机'),['星际自动贩卖机','售货机']);
  assert.deepEqual(search('星湖'),['星湖观景台','星座画室']);
  assert.deepEqual(search('星座'),['星座画室','星湖观景台']);
  assert.deepEqual(search('车票'),['星际自动贩卖机','星轨特快']);
  assert.deepEqual(search('地图'),['游园地图']);
});
test('park search joins split titles, folds full-width letters and matches all words in one destination',()=>{
  assert.deepEqual(search('  ＯｒＢｉｔ　ＦＭ '),['星际电台']);
  assert.deepEqual(search('星 轨  特快'),['星轨特快']);
  assert.deepEqual(search('车票 轨道'),['星轨特快']);
  assert.deepEqual(search('轨道，车票'),['星轨特快']);
  assert.deepEqual(search('  星湖  画板  '),['星座画室']);
  assert.deepEqual(search('星湖 车票'),[]);
  assert.deepEqual(search('  '),[]);
  assert.deepEqual(search('... ！！'),[]);
  assert.deepEqual(search('<img>'),[]);
  assert.deepEqual(search('明信片星球'),[]);
});

test('scenic search selects a single named stop without spilling between routes',()=>{
  assert.deepEqual(namedStop('/voyage/','云鲸　月亮 灯塔'),{id:'beacon',name:'月亮灯塔'});
  assert.deepEqual(namedStop('/lake/','星湖 灯塔'),{id:'beacon',name:'灯塔湾'});
  assert.equal(namedStop('/voyage/','萤火虫').id,'grove');
  assert.equal(namedStop('/crystal/','水晶球 萤火树').id,'grove');
  assert.equal(namedStop('/crystal/','手机壁纸 灯塔').id,'beacon');
  assert.equal(namedStop('/crystal/','壁纸'),undefined);
  assert.equal(namedStop('/voyage/','风车 萤火树'),undefined);
  assert.equal(namedStop('/lake/','星湖'),undefined);
  assert.equal(namedStop('/map/','萤火树'),undefined);
});
