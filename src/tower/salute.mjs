// A burst is sampled analytically. A slow frame, tab switch or still photo
// will land on the same trails as a real-time frame at the same instant.
/** @type {Array<[number, number, number, number, number, ('cat'|'heart')?]>} */
const score=[
  [0,.206,278,213,0],[.08,.806,319,239,1],
  [.8,.309,412,109,2],[1.05,.68,229,116,3],[1.7,.093,404,124,1],
  [2.22,.87,253,151,2],[2.96,.215,263,173,3],[3.18,.735,380,139,0],
  [4.08,.88,381,146,1],[4.56,.105,361,99,2],
  [5.10,.244,289,184,0,'cat'],[5.68,.768,268,197,2,'heart'],
  [6.9,.098,357,121,1],[7.25,.70,438,125,3],[7.84,.27,242,204,2],
  [8.13,.865,245,218,0],[8.67,.712,337,139,1],[9.1,.121,429,124,0],
  [9.82,.78,297,209,3,'cat'],[10.05,.211,299,200,2,'heart'],
  [11.28,.86,388,118,2],[11.66,.153,386,142,1],
  [12.10,.715,225,144,0],[12.64,.31,220,131,3],
  [13.02,.116,402,125,2],[13.11,.886,412,157,3],
  [13.21,.207,264,203,0],[13.36,.777,286,211,1]
];
const tau=Math.PI*2;
function hearts(a){
  const x=Math.sin(a)**3;
  const y=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2)/16;
  return {x,y};
}

function stars(shape,i,n){
  const a=i*tau/n;
  if(shape==='heart')return hearts(a);
  if(shape==='cat'){
    if(i<66){
      const u=i*tau/66;
      const x=Math.cos(u),y=Math.sin(u);
      const ear=Math.max(0,1-4.5*Math.abs(Math.abs(x)-.73));
      return {x,y:.74*y-(y<0 ? .64*ear:0)};
    }
    if(i<82){
      const v=i*tau/8;
      return {x:(i<74?-.39:.39)+.053*Math.cos(v),y:.094*Math.sin(v)};
    }
    const x=(i-82)/13*.47-.235;
    return {x,y:.2+.096*Math.sin(Math.PI*Math.abs(x)/.235)};
  }
  const r=i%3===0 ? .63 : i%5===0 ? .34 : 1;
  return {x:r*Math.cos(a),y:r*Math.sin(a)};
}

export const salute=score.map(([time,x,y,size,tone,shape])=>{
  const points=Array.from({length:96},(_,i)=>stars(shape,i,96));
  return {time,x,y,size,tone,shape,points,life:shape?2.44:2.28};
});

export function sparkAt(point,age){
  const d=(1-Math.exp(-3.5*age))*1.026;
  return {x:point.x*d,y:point.y*d+.52*age*age};
}

export function skyTime(t,preview,quiet){
  if(quiet)return t<0?-2:14;
  if(!preview||t<=12)return t;
  // End the preview on the double bouquet, without a jump at the freeze.
  return 12+(t-12)*(1-(t-12)/8);
}
