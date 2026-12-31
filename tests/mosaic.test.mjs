import test from 'node:test';
import assert from 'node:assert/strict';
import {mosaic} from '../src/album/mosaic.mjs';

test('album: the poster accepts only one to four photos with usable dimensions',()=>{
  const frame={width:1200,height:1600};
  for(const invalid of [null,[],[undefined],[{width:0,height:72}],[{width:1,height:0}],[{width:-1,height:-1}],[{width:1.1,height:1}],Array(5).fill(frame)]){
    assert.equal(mosaic(invalid),null);
  }
});

test('album: all printed photographs keep their complete frame, order and even gutters',()=>{
  const pool=[[1200,1600],[1080,1920],[1920,1080],[1600,1600],[1030,2242],[1800,1120],[2180,510]];
  for(let n=1;n<=4;n++){
    for(let i=0;i<pool.length**n;i++){
      const photos=Array.from({length:n},(_,j)=>{
        const [width,height]=pool[Math.floor(i/pool.length**j)%pool.length];
        return {width,height};
      });
      const {width,height,margin,head,foot,boxes}=mosaic(photos);
      assert.equal(boxes.length,n);
      for(const [idx,b] of boxes.entries()){
        assert.ok(b.x>=margin-.001&&b.y>=head-.001);
        assert.ok(b.x+b.w<=width-margin+.001&&b.y+b.h<=height-foot+.001);
        assert.ok(Math.abs(b.w/b.h-photos[idx].width/photos[idx].height)<1e-8);
        for(const prev of boxes.slice(0,idx)){
          assert.ok(prev.x+prev.w+33.999<=b.x||prev.y+prev.h+33.999<=b.y);
        }
      }
    }
  }
});

import {selection} from '../src/album/selection.mjs';

test('album: draft starts with the current photo and respects opt-in order across pages',()=>{
  const rows=Array.from({length:19},(_,i)=>({id:i+1,token:String(i+1)}));
  const pick=selection(rows,17);
  const ids=()=>pick.picked.map(row=>row.id);
  assert.equal(pick.page,2);assert.equal(pick.sheets,3);
  assert.deepEqual(ids(),[17]);assert.equal(pick.toggle(6),false);
  pick.go(1);assert.equal(pick.page,0);
  assert.ok(pick.toggle(4)&&pick.toggle(3));
  pick.go(1);assert.equal(pick.toggle(0),true);
  assert.deepEqual(ids(),[17,5,4,9]);
  assert.equal(pick.toggle(1),false);
  pick.reverse();assert.equal(pick.rank(5),3);
  pick.go(-1);assert.ok(pick.toggle(4));
  assert.deepEqual(ids(),[9,4,17]);
  rows.reverse();
  assert.equal(pick.validIn(rows),true);
  assert.equal(pick.validIn(rows.filter(row=>row.id!==17)),false);
  assert.equal(pick.validIn(rows.map(row=>row.id===17?{...row,token:'different'}:row)),false);
  assert.equal(pick.visible[0].id,1);
  pick.picked.length=0;assert.equal(pick.picked.length,3);
  assert.equal(selection(rows,99),null);assert.equal(selection(rows,2,0),null);
});
