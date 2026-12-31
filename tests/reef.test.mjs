import test from 'node:test';
import assert from 'node:assert/strict';
import {windowAt,onGlass,atDepth,surface,distance} from '../src/reef/view.mjs';

test('reef: pointer and projected star agree at any depth across a camera move',()=>{
  for(const [w,h] of [[280,280],[390,844],[844,390],[1920,1080],[2160,3840],[3440,1440]]){
    for(const dx of [-1,0,.65])for(const dy of [-.8,0,1]){
      const view=windowAt(w,h,dx,dy);
      for(const x of [0,.16*w,w/2,w])for(const y of [0,h*.09,h*.5,h])for(const z of [-32,-9,-1,0,1.5,4.3]){
        const pt=atDepth(view,x,y,z);
        const back=onGlass(view,pt);
        assert.ok(Math.abs(x-back.x)<1e-8&&Math.abs(y-back.y)<1e-8);
        assert.ok(back.scale>0);
      }
      assert.equal(onGlass(view,{x:0,y:0,z:distance}),null);
    }
  }
  assert.equal(windowAt(0,320),null);
});

test('reef: distant and foreground schools exhibit opposite parallax as a swimmer moves',()=>{
  const a=windowAt(375,812),b=windowAt(375,812,1,0);
  const shift=z=>onGlass(b,{x:0,y:0,z}).x-onGlass(a,{x:0,y:0,z}).x;
  assert.ok(shift(1)<0&&shift(-6)>0);
  assert.equal(shift(0),0);
  for(const dpr of [.7,1,2,3,4])for(const light of [false,true]){
    for(const [w,h] of [[320,568],[390,844],[1366,768],[3200,1800],[5120,1440]]){
      const {width,height}=surface(w,h,dpr,light);
      assert.ok(width*height<=(light?782000:2100000));
      assert.ok(Math.max(width,height)<=4096);
      assert.ok(Math.abs((width/height)/(w/h)-1)<.008);
    }
  }
});
