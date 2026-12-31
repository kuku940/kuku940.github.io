// Painted light stops, in Beijing minutes. Celestial paths are decorative.
const keys=['zenith','high','low','horizon','ridge','fold','snow','blue','pine','ice'];
const stops=[
  [   0,1,   '060d32 102256 3a4181 f49091 353775 22295b 9cb7e5 485c98 101c49 e6f4ff'],
  [ 240,1,   '0b143d 1d3261 535897 c3849f 464c87 323769 b1bee2 5b6fa2 152453 d5dff9'],
  [ 345,.72, '2a3470 715c9a ca809e ffc897 796791 4c4781 ffd5b4 8e8ab9 313162 e5eaff'],
  [ 405,.18, '4165ac bd95ba ffaa88 fff6bc b47e90 886795 fff0c4 e6abac 433d6a fff4dc'],
  [ 495,0,   '2466b0 61b5de abdef5 fff1cf 6c9ac0 5070a4 fffce7 a6c4e0 1d4270 effbff'],
  [ 720,0,   '1959a5 42a4e0 82d3f7 fff7d2 5194bf 3868a4 fffff4 9bceef 123f68 f1fcff'],
  [ 925,0,   '3377be 74bbef bfe7f2 fff1bc 789bc4 5374a1 ffffe6 a5c7e8 234073 edfaff'],
  [1030,.09, '524e9c d0789d ff9759 fff294 b36a83 855388 ffeabd e39c9f 402858 fff0d3'],
  [1105,.61, '192561 624497 d668a5 ffa26a 644184 3b3074 fcbda8 9c76ae 241f56 f5e7ff'],
  [1190,1,   '0b1443 26337a 70549a ff9485 463f8a 29235e d6b1d8 695d9f 171944 e2ecff'],
  [1330,1,   '070e32 162861 264e84 93c0ca 293e70 1c2459 9cd7e4 3f6898 0a1842 defaff']
];
stops.push([1440,...stops[0].slice(1)]);
const colors=stops.map(([, ,row])=>row.split(' ').map(s=>s.match(/../g).map(h=>parseInt(h,16))));
const smooth=x=>x*x*(3-2*x);
const clamp=x=>Math.max(0,Math.min(1,x));

function orbit(t,moon){
  const progress=clamp(t);
  // Leave the brightest hours clear of the tower's silhouette.
  const u=moon?progress:1-progress;
  const travel=.064+.25*u+.536*smooth(clamp((u-.51)/.25));
  const x=moon?travel:1-travel;
  const y=.635-(moon ? .445 : .406)*Math.sin(Math.PI*progress);
  return {x,y,alpha:smooth(clamp(Math.min(t,1-t)*10))};
}

export function light(minutes){
  const m=(minutes%1440+1440)%1440;
  const next=stops.findIndex(([at])=>at>m);
  const [start,n]=stops[next-1],[end,k]=stops[next];
  const t=smooth((m-start)/(end-start));
  /** @type {Record<string,string>} */
  const palette={};
  for(const [i,key] of keys.entries()){
    let value=0;
    for(let j=0;j<3;j++){
      value=value*256+Math.round(colors[next-1][i][j]*(1-t)+colors[next][i][j]*t);
    }
    palette[key]='#'+value.toString(16).padStart(6,'0');
  }
  const {zenith,high,low,horizon,ridge,fold,snow,blue,pine,ice}=palette;
  return {zenith,high,low,horizon,ridge,fold,snow,blue,pine,ice,night:n+(k-n)*t,
    sun:orbit((m-310)/810,false),moon:orbit(((m+450)%1440)/865,true)};
}
