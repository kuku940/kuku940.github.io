import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evolve,sunMass,previewPath} from '../src/play/orbits.ts';

function orbit(x,mass=31){
  return {x,y:0,vx:0,vy:Math.sqrt(sunMass/x),r:12,color:'#0ff',mass,trail:[]};
}

test('a circular orbit stays bounded for 100 revolutions with the live integration step',()=>{
  const planet=orbit(80);
  const bodies=[planet];
  let error=0;
  const period=2*Math.PI*80/planet.vy;
  for(let i=0;i<100*period*120;i++){
    evolve(bodies,1/120,700);
    error=Math.max(error,Math.abs(Math.hypot(planet.x,planet.y)-80));
  }
  assert.ok(error<.01,String(error));
});
test('merging bodies conserve mass and momentum and create a single impact',()=>{
  const a=orbit(90,20),b=orbit(94,80);
  a.vx=8;b.vx=-2;
  const initial=a.vy*a.mass+b.vy*b.mass;
  const group=[a,b],impacts=[];
  evolve(group,0,500,(p,color,merged)=>impacts.push(merged));
  assert.equal(group.length,1);
  assert.deepEqual(impacts,[true]);
  assert.equal(group[0].mass,100);
  assert.ok(Math.abs(group[0].vx)<1e-9);
  assert.ok(Math.abs(group[0].vy*100-initial)<1e-9);
});
test('the probe follows the forecast without mutating the solar system',()=>{
  const group=[orbit(166,140)],before=structuredClone(group);
  const path=previewPath(group,orbit(85),900);
  assert.deepEqual(group,before);
  const probe=orbit(85);group.push(probe);
  assert.equal(path.length,90);
  for(let i=1;i<=900;i++){
    evolve(group,1/120,900);
    if(i%10)continue;
    const point=path[i/10-1];
    assert.ok(Math.hypot(probe.x-point.x,probe.y-point.y)<.4);
  }
});
