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
