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

import {manta} from '../src/reef/manta.mjs';
test('reef: the ray has a welded, symmetric swimming surface and bounded index costs',()=>{
  const {vertices,indices}=manta();
  const total=vertices.length/7;
  assert.ok(total<8000&&indices.length/3<16000);
  const parts=new Set(),hull=new Set();
  const key=(x,y,z)=>[x,y,z].map(a=>Math.round(a*1e5)).join(',');
  for(let i=0;i<vertices.length;i+=7){
    const [x,y,z,part,a,b,c]=vertices.subarray(i,i+7);
    assert.ok(Math.hypot(x,y,z)<3&&Math.abs(Math.hypot(a,b,c)-1)<.00001);
    parts.add(part);
    if(part===0)hull.add(key(x,y,z));
  }
  assert.equal(parts.size,9);
  for(let i=0;i<vertices.length&&vertices[i+3]===0;i+=7){
    assert.ok(hull.has(key(-vertices[i],vertices[i+1],vertices[i+2])));
  }
  for(let k=0;k<indices.length;k+=3){
    const part=vertices[indices[k]*7+3];
    for(let j=k;j<k+3;j++){
      assert.ok(indices[j]<total);
      assert.equal(vertices[indices[j]*7+3],part);
    }
  }
});

import {glide} from '../src/reef/current.mjs';
test('reef: the ray looks along its route and stays within view while the eye shifts',()=>{
  for(const [w,h] of [[280,652],[390,844],[768,1024],[844,390],[1366,768],[3440,1440]]){
    for(const pan of [-1,0,1]){
      const view=windowAt(w,h,pan,pan);
      for(let t=0;t<22;t+=.1){
        const p=glide(view,t),q=glide(view,t+.0001);
        const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z;
        const along=Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz;
        const fit=(along*Math.cos(p.pitch)+Math.sin(p.pitch)*dy)/Math.hypot(dx,dy,dz);
        assert.ok(fit>.99999);
        const a=onGlass(view,p);
        assert.ok(a.x>w*.13&&a.x<w*.87&&a.y>h*.19&&a.y<h*.71);
      }
    }
  }
});

import {minnow} from '../src/reef/fish.mjs';
test('reef: school geometry fits one instanced draw with mirrored fins, eyes and a forked tail',()=>{
  const {vertices:v,indices:i}=minnow();
  assert.ok(v.length/7<850&&i.length/3<1600);
  assert.ok(Math.max(...i)<v.length/7&&v.every(Number.isFinite));
  const parts=new Map();
  for(let k=0;k<v.length;k+=7){
    const a=parts.get(v[k+3])||[];
    a.push([v[k],v[k+1],v[k+2]]);
    parts.set(v[k+3],a);
  }
  assert.equal(parts.size,8);
  for(const id of [4,5,6,7]){
    const points=parts.get(id);
    assert.ok(Math.abs(points.reduce((s,p)=>s+p[0],0))<.00001);
  }
  const tails=parts.get(1).filter(p=>p[2]<-.824);
  assert.ok(tails.some(p=>p[1]>.1)&&tails.some(p=>p[1]<-.1));
});

import {patrol} from '../src/reef/current.mjs';
test('reef: small fish split to pass the snout without hiding the ray in the main view',()=>{
  for(const [w,h] of [[390,844],[768,1024],[1366,768]]){
    const view=windowAt(w,h);
    const light=patrol(view,0,true);
    assert.ok(light.length<30&&light.length>12);
    for(let t=0;t<85;t+=.4){
      const a=glide(view,t),r=.9*a.size;
      const face={x:a.x+Math.sin(a.yaw)*r*Math.cos(a.pitch),y:a.y+r*Math.sin(a.pitch),
        z:a.z+Math.cos(a.yaw)*r*Math.cos(a.pitch)};
      const p=onGlass(view,face);
      const fish=patrol(view,t);
      assert.equal(fish.length,43);
      for(const row of fish){
        assert.ok(row.length===12&&row.every(Number.isFinite));
        const [x,y,z,s]=row;
        if(z<=face.z)continue;
        const q=onGlass(view,{x,y,z});
        assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>.43*r*p.scale+.48*q.scale*s);
      }
    }
  }
});

import {orrery} from '../src/reef/temple.mjs';
import {nursery,ledges} from '../src/reef/garden.mjs';
import {seafloor} from '../src/reef/bed.mjs';

test('reef: the planetarium, reef and garden are repeatable and fit 16-bit indices',()=>{
  let buffers=0;
  for(const generate of [orrery,seafloor,nursery]){
    const {vertices,indices}=generate();
    buffers+=vertices.byteLength+indices.byteLength;
    assert.deepEqual(vertices,generate().vertices);
    assert.ok(vertices.every(Number.isFinite));
    assert.ok(indices.every(i=>i<vertices.length/7));
    assert.equal(indices.length%3,0);
    if(generate===nursery){
      assert.ok(vertices.length/7<=40000);
      for(let k=3;k<vertices.length;k+=7)assert.ok(ledges[Math.floor(vertices[k]/10)]);
    }
  }
  assert.ok(buffers<3100000);
});

import {bloom,jellyfish} from '../src/reef/medusa.mjs';
test('reef: a jellyfish shares a scalloped bell with evenly spaced trailing filaments',()=>{
  const {vertices,indices}=jellyfish();
  assert.ok(indices.length/3<8500&&vertices.every(Number.isFinite));
  const byPart=new Map();
  for(let i=0;i<vertices.length;i+=7){
    const id=vertices[i+3];
    byPart.set(id,(byPart.get(id)??0)+1);
  }
  assert.equal(byPart.get(4),12*25*5);
  assert.ok(bloom.every(row=>row.length===6&&row[2]<0&&row[3]>0));
});

import {drop,supper,visitLength} from '../src/reef/supper.mjs';
test('reef: consecutive stars attract distinct fish, and snapshots do not change their appetite',()=>{
  for(const light of [false,true]){
    const s=[],v=windowAt(390,844);
    assert.equal(drop(s,v,NaN,87,0,light),false);
    for(let i=0;i<3;i++)assert.ok(drop(s,v,51+i*96,78+i*240,i*.19,light));
    assert.equal(drop(s,v,100,200,.72,light),false);
    assert.equal(new Set(s.flatMap(t=>t.guests.map(g=>g.id))).size,12);
    const stamp=supper(s,v,1.7,light);
    assert.equal(stamp.treats.length,3);
    assert.deepEqual(supper(s,v,1.7,light),stamp);
    const end=visitLength+.45;
    assert.deepEqual(supper(s,v,end,light),{fish:patrol(v,end,light),treats:[]});
    assert.ok(drop(s,v,270,410,end,light));
    assert.equal(s.length,1);
  }
});

test('reef: visiting fish turn smoothly and the tip of each snout reaches its star',()=>{
  for(const [w,h] of [[390,844],[1366,768]]){
    const v=windowAt(w,h,-.6);
    for(const u of [.14,.5,.88]){
      const start=3.45,servings=[];
      drop(servings,v,w*u,h*.58,start);
      const pos=r=>[Math.sin(r[4])*Math.cos(r[5]),Math.sin(r[5]),Math.cos(r[4])*Math.cos(r[5])];
      const prev=new Map();
      let ate=0;
      for(let frame=0;frame<344;frame++){
        const {fish,treats}=supper(servings,v,start+frame/60);
        for(const g of servings[0].guests){
          const row=fish.find(r=>r[8]===g.id);
          const dir=pos(row),last=prev.get(g.id);
          if(last)assert.ok(dir.reduce((s,n,i)=>s+n*last[i],0)>Math.cos(Math.PI/10));
          prev.set(g.id,dir);
          if(frame===Math.round((g.arrival+.18)*60)){
            const p=treats[0],dist=[p.x,p.y,p.z].map((n,i)=>n-row[i]-.60*row[3]*dir[i]);
            assert.ok(Math.hypot(...dist)<.14);
            ate++;
          }
        }
      }
      assert.equal(ate,4);
    }
  }
});

import {lagoon} from '../src/reef/lagoon.mjs';
test('reef: still mode composes the bite and the destination without starting the clock',()=>{
  const l=lagoon(true,false);
  l.size(390,844);
  l.feed(200,444);
  l.zone(true);
  const photo=l.frame();
  assert.equal(photo.deep,1);
  assert.ok(photo.fish.filter(f=>f[9]>0).length===4);
  l.advance(30000);
  assert.deepEqual(l.frame(),photo);
  l.feed(155,389);
  assert.equal(l.frame().treats.length,1);
  l.motion(false);
  l.advance(50000);
  assert.ok(l.frame().time<=.1);
  l.zone(false);
  l.simplify();
  assert.equal(l.light,false);
  for(let i=0;i<125;i++)l.advance(40);
  assert.equal(l.frame().deep,0);
  l.simplify();
  assert.ok(l.light&&l.frame().fish.length<30);
});

test('reef: a dive reverses from the current depth and pan never overshoots the window',()=>{
  const l=lagoon(false,false);
  l.size(1366,768);
  l.zone(true);l.look(-19,38);
  for(let i=0;i<21;i++)l.advance(32);
  const before=l.frame();
  l.zone(false);
  assert.equal(l.frame().deep,before.deep);
  assert.ok(before.deep>.33&&before.deep<.55);
  assert.ok(l.pan===-1&&l.lift===1);
  l.advance(32);
  assert.ok(l.frame().deep<before.deep);
  const still=l.frame();
  l.motion(true);
  assert.deepEqual(l.frame(),still);
  l.size(0,0);
  assert.deepEqual(l.frame(),still);
});

import {exposure} from '../src/reef/view.mjs';
test('reef: the camera keeps the exact view ratio to a pixel and bounds output memory',()=>{
  for(const w of [280,360,390,768,820,1280,1366,1920,4096]){
    for(const h of [280,390,560,844,1024,1440,2160,4096]){
      const {width,height}=exposure(windowAt(w,h));
      assert.ok(width*height<=2700000&&Math.max(width,height)<=2160);
      assert.ok(Math.abs(width*h-height*w)<Math.max(w,h)+.01);
    }
  }
});

import {outline,onBody,texture,quota,cost,validDesign} from '../src/reef/scales.mjs';
test('reef: paper coordinates agree with both flanks of the actual fish geometry',()=>{
  const {vertices}=minnow();
  assert.equal(outline.length,18);
  let checks=0;
  for(let i=0;i<vertices.length&&vertices[i+3]===0;i+=7){
    const [,y,z]=vertices.subarray(i,i+3);
    const [x,v]=texture(z,y);
    assert.ok(onBody(x,v,1)&&onBody(x,576-v,1));checks++;
  }
  assert.equal(checks,216);
  assert.equal(onBody(20,10),false);
  assert.equal(onBody(552,288),true);
  assert.equal(onBody(NaN,288),false);
});

test('reef: reject over-budget or malformed brush commands before painting',()=>{
  const line={ink:3,tool:0,size:2,points:[426,371,665,252]};
  const work={name:'橘子汽水',coat:1,strokes:[line]};
  assert.ok(validDesign(work));assert.equal(cost(work),2);
  for(const change of [{name:'\u202e'},{coat:99},{strokes:null},{strokes:Array(quota.strokes+1).fill(line)}]){
    assert.equal(validDesign({...work,...change}),false);
  }
  for(const patch of [{tool:1},{ink:-2},{size:4},{points:[0,0,1]},{points:[0,577]},
      {points:[null,null]},{points:Array(2*quota.points+2).fill(2)}]){
    assert.equal(validDesign({...work,strokes:[{...line,...patch}]}),false);
  }
});

import {patterns,example} from '../src/reef/patterns.mjs';
test('reef: every sample fits the same drawing tools and leaves room to paint',()=>{
  const names=new Set();
  for(const i of patterns.keys()){
    const fish=example(i);
    assert.ok(validDesign(fish));assert.ok(cost(fish)<quota.points/4);
    assert.ok(fish.strokes.length<=quota.strokes/2);
    names.add(fish.name);
    fish.strokes[0].points[0]=-1;
    assert.ok(validDesign(example(i)));
  }
  assert.equal(names.size,6);
});

import {friends,capacity,arrivalTime} from '../src/reef/friends.mjs';
test('reef: new arrivals stay in view, use stable slots and return without spinning',()=>{
  for(const [w,h] of [[280,568],[812,375],[820,1024],[1366,768],[920,280]]){
    const v=windowAt(w,h,1,-1);
    for(const [start,index] of [[2.92,4],[6.57,3],[31.39,1]]){
      let prev;
      for(let frame=0;frame<=184;frame++){
        const time=start+frame/30;
        const list=friends(v,time,capacity+1,{index,start});
        assert.equal(list.length,capacity);
        const r=list[index];
        assert.equal(r[10],index+1);
        assert.ok(r[8]>1000&&r.every(Number.isFinite));
        const p=onGlass(v,{x:r[0],y:r[1],z:r[2]});
        assert.ok(p.x>0&&p.x<w&&p.y>0&&p.y<h);
        if(prev){
          const d=prev[4]-r[4];
          assert.ok(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))<.14);
        }
        if(frame/30>=arrivalTime)assert.deepEqual(r,friends(v,time,capacity)[index]);
        prev=r;
      }
    }
  }
});

test('reef: the newest fish swims up to a star even with reduced motion',()=>{
  for(const quiet of [true,false])for(const small of [true,false]){
    const l=lagoon(quiet,false);
    l.size(390,844);
    if(small)l.simplify();
    l.stock(['青','白','粉','黄','红','紫','蓝'],5);
    const first=l.frame();
    assert.equal(first.skins.length,6);
    assert.equal(first.fish.filter(r=>r[10]).length,6);
    assert.ok(l.feed(80,350));
    if(!quiet)for(let t=0;t<52;t++)l.advance(40);
    const scene=l.frame();
    assert.equal(first.skins,scene.skins);
    const guests=scene.fish.filter(r=>r[9]>0);
    assert.equal(guests.length,4);
    assert.deepEqual(guests.filter(r=>r[10]).map(r=>r[10]),[6]);
    assert.deepEqual(l.frame(),scene);
    l.stock([]);
    assert.equal(l.frame().treats.length,0);
    assert.ok(l.frame().fish.every(r=>!r[10]&&!r[9]));
  }
});

test('reef: first release leaves the ray’s smile in frame and keeps the close-up steady when panning',()=>{
  for(const [w,h] of [[280,568],[390,844],[700,700],[1366,768],[920,280]]){
    const neutral=windowAt(w,h),wave={index:0,start:0};
    const ray=glide(neutral,0);
    const face=onGlass(neutral,{x:ray.x+.89*ray.size*Math.cos(ray.pitch)*Math.sin(ray.yaw),
      y:ray.y+.89*ray.size*Math.sin(ray.pitch),z:ray.z+.89*ray.size*Math.cos(ray.pitch)*Math.cos(ray.yaw)});
    const coords=(v)=>{
      const [x,y,z,k]=friends(v,0,1,wave)[0],p=onGlass(v,{x,y,z});
      return {...p,len:p.scale*k};
    };
    const p=coords(neutral);
    assert.ok(Math.hypot((p.x-face.x)/(.73*p.len),(p.y-face.y)/(.39*p.len))>1);
    for(const pan of [-1,1]){
      const q=coords(windowAt(w,h,pan,-pan));
      assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<.001);
    }
  }
});

import {draft,trace} from '../src/reef/draft.mjs';
test('reef: stamp placement, clipped swipes and jitter respect paper coordinates',()=>{
  const stamp=trace(1,3,0);
  stamp.add(10,200);assert.equal(stamp.finish(),undefined);
  stamp.add(552.45,276.63);stamp.add(Infinity,0);
  assert.deepEqual(stamp.finish().points,[552,277]);
  const line=trace(0,4,1);
  for(let x=-4;x<970;x+=.1)line.add(x,289);
  assert.deepEqual(line.finish().points,[0,289,960,289]);
  const cross=trace(4,2,2);
  cross.add(502,-166);cross.add(502,750);
  assert.deepEqual(cross.finish().points,[502,0,502,576]);
});

test('reef: template swaps, erasing and redo stay reversible up to the drawing budget',()=>{
  const empty={name:'',coat:1,strokes:[]},pad=draft(empty);
  pad.set(example(4));pad.set(empty);pad.undo();
  assert.deepEqual(pad.get(),example(4));
  pad.redo();assert.equal(pad.get(),empty);
  pad.undo();pad.undo();assert.ok(pad.canRedo&&!pad.canUndo);
  const mark={ink:1,tool:2,size:1,points:[426,289]};
  for(let i=0;i<quota.strokes;i++)assert.ok(pad.add(mark));
  assert.ok(pad.full&&!pad.canRedo);assert.equal(pad.add(mark),false);
  pad.undo();assert.ok(!pad.full&&pad.canRedo);
  assert.ok(pad.add({...mark,tool:4}));assert.equal(pad.canRedo,false);
});

test('reef: smoothing retains both sides of a sharp corner after pen-up',()=>{
  const line=trace(0,2,0);
  for(let i=0;i<=72;i+=3)line.add(480+i,264+i);
  for(let i=3;i<=72;i+=3)line.add(552+i,336-i);
  assert.deepEqual(line.finish().points,[480,264,549,333,552,336,555,333,624,264]);
  const busy=trace(0,1,1);
  for(let i=0;i<20000;i++)busy.add(i%2?490:532,i%7*10+220);
  assert.ok(busy.mark.points.length<=2048&&busy.finish().points.length<=2048);
});

import {group} from '../src/reef/group.mjs';
test('reef: a group portrait brings everyone forward without touching the running simulation',()=>{
  for(const [w,h] of [[280,812],[390,844],[768,1024],[600,600],[820,520],[1920,1080],[844,280]]){
    const sim=lagoon(false,false);
    sim.size(w,h);sim.look(.8,.34);sim.advance(73);
    const empty=sim.frame();
    assert.equal(group(empty),empty);
    for(let n=1;n<=capacity;n++){
      sim.stock(Array.from({length:n},(_,i)=>i),0);
      sim.feed();
      const start=sim.frame(),picture=group(start);
      assert.equal(picture.fish.length,n);
      assert.ok(picture.ray&&picture.treats.length===0);
      for(const [i,r] of picture.fish.entries()){
        assert.ok(r.every(Number.isFinite));
        assert.equal(r[10],i+1);
        const p=onGlass(picture.view,{x:r[0],y:r[1],z:r[2]});
        assert.ok(p.x>w*.1&&p.x<w*.9&&p.y>h*.28&&p.y<h*.9);
        assert.ok(Math.abs(Math.sin(r[4])*Math.cos(r[5]))>.95);
      }
      assert.deepEqual(sim.frame(),start);
    }
  }
});
