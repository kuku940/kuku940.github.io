// Offline orbital backplates. Only the WebP files ship to the browser.
import sharp from 'sharp';
import {mkdirSync} from 'node:fs';
const width=2400,height=1040;
let seed=3637;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
const table=Float64Array.from({length:65536},rand);
const at=(x,y)=>table[(x&255)+(y&255)*256];
const mix=(a,b,t)=>a+(b-a)*t;
const sat=t=>Math.min(1,Math.max(0,t));
const smooth=t=>t*t*(3-2*t);
function noise(x,y){
  const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);
  return mix(mix(at(a,b),at(a+1,b),u),mix(at(a,b+1),at(a+1,b+1),u),v);
}
function field(x,y,n=7){
  let value=0,amp=.48;
  for(let i=0;i<n;i++){
    value+=amp*(noise(x,y)-.5);
    amp*=.59;
    [x,y]=[1.67*x-1.23*y+23,1.23*x+1.67*y+9];
  }
  return value;
}
const directory='public/orbits';
mkdirSync(directory,{recursive:true});
for(const [id,space,haze,gas,rim,sea,land,cloud] of [
  ['sky',[4,17,54],[13,86,199],[41,144,230],[78,244,255],[2,70,160],[30,151,181],[208,248,255]],
  ['mars',[32,9,41],[150,37,84],[247,69,65],[255,207,89],[85,19,38],[230,70,29],[255,177,90]],
  ['night',[4,6,27],[36,22,113],[85,82,223],[40,244,223],[4,13,42],[12,37,73],[68,122,165]]
]){
  const pixels=new Uint8Array(width*height*3);
  const night=id==='night',mars=id==='mars';
  for(let row=0;row<height;row++)for(let col=0;col<width;col++){
    const x=col/width,y=row/height;
    const arc= (night?.72:mars?.82:.74)+.74*(x-(mars?.59:.93))**2;
    const z=y-arc;
    const depth=Math.sqrt(Math.max(0,z));
    const light=Math.exp(-Math.abs(x-(mars?.8:.48))*5);
    let color;
    if(z<0){
      const dust=field(x*6,y*4+4,4);
      const lane=y+.79*x-.85+.18*dust;
      const nebula=Math.exp(-Math.abs(lane)*6)*sat(.28+field(x*9,y*8+dust,8)*1.6);
      const lit=.24+.76*smooth(sat((x-.17)*2));
      const glow=Math.exp(z*5),air=Math.exp(z*46);
      const star=rand()>.9991?rand()*158:0;
      color=space.map((c,i)=>c+lit*(haze[i]*(.16+.48*y+glow*.46)+gas[i]*nebula*.64+
        rim[i]*(.4*glow+.78*air)+255*Math.exp(z*145)+light*air*210)+star);
    }else{
      // Foreshortening and warped noise create bands of cloud along the limb.
      const a=x*10+depth,b=depth*7;
      const curl=field(a,b,5),swirl=field(a+curl*2,b-curl*3);
      const coast=field(a*1.8+swirl,b*2+curl);
      const wave=field(a*4+swirl*5,b*5+curl*3,7);
      const terrain=mars?sat(.55+coast+swirl+wave):sat((coast+.02)*12);
      const weather=sat((.07+swirl+wave*.65+field(a*47,b*52,4)*.36)*3.4);
      const shine=Math.exp(-z*9),edge=Math.exp(-z*70);
      const intensity=(.55+.6*light)*(.89+curl*.5+wave*.54);
      const city=night&&coast>.08&&noise(a*5,b*7)>.56&&rand()>.83?rand()**2:0;
      color=sea.map((c,i)=>mix(mix(c,land[i],terrain),cloud[i],weather*(mars?.6:1))*intensity+
        rim[i]*(shine*.61+edge*.48)+255*(edge*.92+light*shine*.35)+city*[375,180,50][i]);
    }
    const grain=(rand()-.5)*5;
    for(let i=0;i<3;i++)pixels[(row*width+col)*3+i]=Math.round(Math.max(0,Math.min(255,color[i]+grain)));
  }
  const img=sharp(pixels,{raw:{width,height,channels:3}});
  for(const [suffix,size] of [['',width],['-sm',1050]]){
    const out=await img.clone().resize(size).webp({quality:88}).toFile(directory+'/'+id+suffix+'.webp');
    console.log(id+suffix,out.size);
  }
}
