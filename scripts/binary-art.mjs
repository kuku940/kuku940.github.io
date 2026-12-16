// Offline: a warped dust lane and a seamless stellar photosphere.
import sharp from 'sharp';
let seed=726;
const random=()=> (seed=seed*16807%2147483647)/2147483647;
const table=Float64Array.from({length:65536},random);
const at=(x,y)=>table[(x&255)+(y&255)*256];
const mix=(a,b,t)=>a+(b-a)*t;
const sat=t=>Math.max(0,Math.min(1,t));
const curve=t=>t*t*(3-2*t);
function field(x,y,n=8){
  let sum=0,amp=.54;
  for(let i=0;i<n;i++){
    const a=Math.floor(x),b=Math.floor(y),u=curve(x-a),v=curve(y-b);
    sum+=amp*(mix(mix(at(a,b),at(a+1,b),u),mix(at(a,b+1),at(a+1,b+1),u),v)-.5);
    [x,y]=[1.67*x-1.21*y+3,1.21*x+1.67*y+9];
    amp*=.59;
  }
  return sum;
}
async function render(name,width,height,paint){
  const data=new Uint8ClampedArray(width*height*3);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    data.set(paint(i/width,j/height),(j*width+i)*3);
  }
  const out=await sharp(data,{raw:{width,height,channels:3}}).webp({quality:91}).toFile('public/orbits/'+name+'.webp');
  console.log(name,out.size);
}
await render('plasma',768,384,(x,y)=>{
  function gas(a){
    const b=y*10,k=field(a,b,4);
    return field(a+1.6*k,b+k,7)*.72+field(a*4-k,b*4+2*k)*.9;
  }
  const c=128+mix(gas(x*20),gas(x*20-20),curve(x))*270;
  return [c,c,c];
});
await render('binary',2200,1440,(x,y)=>{
  const a=x*7,b=y*5;
  const warp=field(a,b,4);
  const gas=field(a*1.8+warp,b*2-1.4*warp,9);
  const wisp=field(4*a+gas,5*b+warp,7);
  const offset=y-.5+(x-.5)*.43+.18*warp+.07*gas;
  const lane=Math.exp(-Math.abs(offset)*7);
  const light=lane*sat(.31+gas*1.8+.65*wisp)*(.32+Math.abs(x-.5)*1.55);
  const tint=curve(sat((x-.30)*2.45+.33*warp));
  const pin=random()>.998?random()**2*200:0;
  const grain=pin+(random()-.5)*(5+24*lane);
  return [4,6,19].map((base,i)=>base+grain+lane*[8,11,31][i]+light*mix([21,88,192][i],[190,59,82][i],tint)+light**3*108);
});
