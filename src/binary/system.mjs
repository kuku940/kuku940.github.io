export const demo={a:'xiaoyu',b:'xiaoxi',date:'2026-12-15',wish:''};
export const line='宇宙没有为我们安排相遇，但我们可以选择彼此的轨道。';

export function parseSystem(hash){
  if(!hash.startsWith('#v1?')||hash.length>1500)return null;
  const q=new URLSearchParams(hash.slice(4));
  const [a,b,date,wish]=['a','b','date','wish'].map(k=>(q.get(k)||'').trim());
  if(!a||!b||a.length>12||b.length>12||wish.length>36||/[\u0000-\u001f\ufffd]/.test(a+b+wish))return null;
  if(!/^[1-9]\d{3}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||
    new Date(date).toISOString().slice(0,10)!==date)return null;
  return {a,b,date,wish};
}
export function serialize(system){
  const {a,b,date,wish}=system;
  return '#v1?'+new URLSearchParams({a,b,date,wish});
}
export function randomFor(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function design({a,b,date}){
  let seed=2166136261;
  for(const c of JSON.stringify([a,b,date]))seed=Math.imul(seed^c.codePointAt(0),16777619)>>>0;
  const random=randomFor(seed);
  return {
    seed,id:String(seed%1000000).padStart(6,'0'),
    period:Math.round(40+random()*30),
    tilt:-.12-random()*.24,depth:.37+random()*.1,
    ratio:.73+random()*.11,size:.8+random()*.28,
    colors:[[66,Math.floor(158+random()*85),255],[255,Math.floor(107+random()*77),Math.floor(80+random()*104)]]
  };
}
