import {diff,cross,unit} from './lens.mjs';
import {turn,light} from './model.mjs';
import {bulb,ivory,navy,gold} from './isles.mjs';
import {whiskers} from './props.mjs';

// Elliptical cross sections running from the narrow tail to the nose.
// Each station in the profile stores X, the spine height and both radii.
const profile=[
  [-.851,.226,.039,.051],[-.764,.144,.092,.116],[-.538,.01,.144,.18],
  [-.269,-.017,.264,.304],[.02,.014,.391,.41],[.342,.031,.448,.463],
  [.61,.03,.409,.428],[.841,.028,.306,.344],[.987,.017,.182,.219],
  [1.052,.002,.091,.124],[1.071,0,0,0]
];
function frame(t){
  const i=Math.max(0,Math.min(9,Math.floor(t))),k=t-i;
  const a=profile[Math.max(i-1,0)],b=profile[i],c=profile[i+1],d=profile[Math.min(i+2,10)];
  return b.map((v,n)=>{
    const p=.5*(c[n]-a[n]),q=.5*(d[n]-v),r=c[n]-v;
    return v+k*(p+k*(3*r-2*p-q+k*(p+q-2*r)));
  });
}
function place(t,u,v){
  const [x,y,h,w]=frame(t);
  return [x,y+h*u,-w*v];
}
function blue(t,u,v){
  const a=place(t-.001,u,v),b=place(t+.001,u,v);
  const [,,h,w]=frame(Math.min(9.999,t));
  const normal=unit(cross(diff(b,a),[0,-h*v,-w*u]));
  const color=u<-.13?0xffedcf:u>.81?0xb8f4ff:u>.2?0x75d2fc:0x74b5ef;
  return [place(t,u,v),normal,color];
}
const cheek=(t,u,k)=>place(t,u,-Math.sqrt(1-u*u)*k);

function features(m,k){
  const {local,ball,rod}=m;
  const [x,y,z]=cheek(6.29,.118,k);
  local(x,y,z,[k===1?.35:turn/2-.35],()=>{
    ball(navy,0,0,.015,.064,.091,.044,16);
    ball(light(0xfffcdf),-.013,.033,.056,.018,.026,.009,8);
  });
  ball(0xfd8c92,...cheek(5.822,-.132,k),.09,.049,.035);
  let last;
  for(let i=0;i<=14;i++){
    const p=cheek(6.98+i*3.02/14,-.129-.285*Math.sin(i*turn/33),k);
    if(last)rod(0x343056,last,p,.014,.014,8);
    last=p;
  }
  for(const [t,u,s] of [[3.15,.26,.029],[3.43,.16,.019],[3.81,.471,.022],
    [4,.294,.035],[5,.413,.025],[5.19,.594,.037],[7.261,.274,.019]]){
    ball(bulb,...cheek(t,u,k),s,s,s,8);
  }
}

export function cloudwhale(m){
  m.strip(0x87cafa,60,32,(t,u,v)=>blue(t*10,u,v));
  for(const k of [-1,1]){
    features(m,k);
    m.local(-.038,-.219,k*.493,[k*.618,0,.646],()=>{
      m.ball(0x66b5fc,0,0,0,.397,.076,.166,20);
      m.ball(0xe5fbf8,-.102,.032,-k*.041,.273,.049,.116);
    });
  }
  for(const [x,y,r] of [[-.51,.139,.071],[-.374,.193,.096],[-.19,.289,.141],
    [.023,.37,.193],[.184,.407,.174],[.357,.461,.142],[.534,.438,.086]]){
    m.ball(0xf0feff,x,y,0,r,r*.836,r*1.256);
  }
}

export function flukes(m){
  m.ball(0x7bc6f2,-.042,.021,0,.116,.079,.133);
  for(const k of [-1,1]){
    m.local(-.149,.127,k*.182,[k*.37,0,-.721],()=>{
      m.ball(0x77c5fe,0,0,0,.264,.075,.146,16);
      m.ball(ivory,-.106,.029,0,.168,.043,.118);
    });
  }
}

export function rider(m){
  m.ball(ivory,0,.116,0,.162,.172,.157);
  m.hoop(0xf24139,0,.206,0,.148,.04,20);
  m.local(0,.378,0,[],()=>whiskers(m),.236);
  m.ball(0x2b8bad,0,.381,-.074,.284,.281,.201,18);
  m.local(0,.378,0,[0,turn/4],()=>m.hoop(gold,0,0,0,.287,.026));
  for(const k of [-1,1])m.ball(ivory,k*.13,.111,.109,.056,.061,.097);
}
