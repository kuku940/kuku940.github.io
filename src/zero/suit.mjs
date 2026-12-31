import {model} from '../tour/model.mjs';
import {unit} from '../tour/lens.mjs';
import {mix,fade} from './time.mjs';

const cloth=0xe2c596,trim=0x714428,rubber=0x453126;
const brass=0x1bd7a2c,gold=0x1f2be68,stud=0x1563114;
const wool=0x2b0330f,orange=0x3c57836,cream=0x3f2c886;

function jacket(){
  const m=model();
  m.ball(cloth,0,-14,0,16.34,19,12.3,26);
  m.ball(0xb29373,0,-22,0,16.1,10.2,11.4,18);
  for(const y of [-21,-18.36]){
    m.drum(trim,0,y,0,14.04,1.96,14.41,30);
    m.hoop(brass,0,y+.93,0,14.41,.273,30,6);
  }
  // Harness, buckles and the two oxygen bottles.
  for(const i of [-1,1]){
    m.local(10.9*i,-11.4,4.83,[0,0,-i*.113],()=>{
      m.rounded(trim,0,0,0,3.26,24.2,12.5,1.04,2);
      m.rounded(brass,0,-3,3.52,4.28,3.72,6.04,.71,1);
    });
  }
  m.rounded(0x38221c,0,-10.8,12.21,22.56,20.42,8.39,2.24);
  m.rounded(0x784825,0,-10.8,15.8,18.94,18.15,2.04,1);
  m.rounded(0x42291c,0,-10.8,16.61,17.86,16.98,1,.48);
  for(const i of [-1,1]){
    const x=10.18*i;
    m.drum(brass,x,-11,14.1,3.461,15.62,3.461,16);
    for(const k of [-1,1]){
      m.ball(brass,x,-11+k*7.76,14.1,3.44,2.21,3.44,12);
      m.drum(stud,x,-11+k*9.53,14.1,1.67,1.61,1.67,10);
      m.hoop(stud,x,-11+k*6.18,14.1,3.48,.614,16);
      m.hoop(gold,x,-11+k*5.61,14.1,3.48,.202,16);
      m.rod(brass,[x,-11+k*6.92,16.3],[0,-11+k*6.92,16.3],.463,.463,7);
      m.ball(gold,i*6.14,-11+k*5.43,17.08,.484);
    }
  }
  for(let i=0;i<4;i++){
    m.local(0,-10.95,17.05,[0,0,i*Math.PI/2],()=>{
      const h=i%2?4.03:5.97;
      m.facet(gold,[-1.61,0,0],[0,0,1.064],[0,h,0]);
      m.facet(brass,[0,0,1.064],[1.61,0,0],[0,h,0]);
    });
  }
  m.drum(brass,0,1,0,14.91,2.4,15.7,28);
  for(let i=0;i<4;i++)m.local(0,i*1.68-1,.7,[.17*i,.076*Math.sin(i),.13*Math.cos(i*3)],()=>{
    m.hoop(wool,0,0,0,14.86,2.03,36,9);
  });
  m.ball(wool,-10,0,10,5,3,4);
  return m.finish();
}

// Bellows in the pressure suit are geometry. Their seams fold at
// slightly different heights around each sleeve, catching the rim light.
function fabric(m,start,end,width,tip,waves){
  const h=end-start;
  function radius(t,u,v){
    const phase=t*waves*2*Math.PI+1.28*u*Math.sin(9*t)+.78*v;
    const crease=Math.pow((1+Math.cos(phase))/2,3);
    return mix(width,tip,t)+.72*Math.sin(t*Math.PI)-crease*.366;
  }
  m.strip(cloth,waves*7,18,(t,u,v)=>{
    const r=radius(t,u,v);
    const slope=(radius(t-.004,u,v)-radius(t+.004,u,v))/(.008*h);
    return [[u*r,start+t*h,v*r],unit([u,slope*.51,v])];
  });
}

function sleeve(){
  const m=model();
  m.local(0,0,0,[0,0,-Math.PI/2],()=>{
    m.ball(cloth,0,2,0,7.21,8.18,7.21,18);
    fabric(m,2.91,30.74,6.83,4.053,8);
    for(const [y,r] of [[5.36,7.146],[7,7.24],[17.41,6.18],[28.3,4.57],[30.4,4.18]]){
      m.hoop(trim,0,y,0,r,.691,18);
      m.hoop(brass,0,y+.47,0,r,.351,18);
    }
    m.ball(0xefce9c,0,33.14,0,4.39,5.18,3.98,16);
    for(let j=-1;j<=1;j++)m.ball(0xf8d9ad,j*2.22,36.41-.767*Math.abs(j),.01,1.8,2.42,2.61,12);
    m.ball(0xefce9c,3.08,33.88,1.15,1.94,2.91,1.86);
  });
  return m.finish();
}
function boot(){
  const m=model();
  m.ball(cloth,0,-3,0,8.296,10.32,8.436,16);
  fabric(m,-25,-3.96,5.24,8.08,7);
  for(const [y,r] of [[-18,6.63],[-20,6.15],[-23.56,5.52]]){
    m.hoop(trim,0,y,0,r,.628,22);
    m.hoop(brass,0,y-.53,0,r,.216,22);
  }
  m.ball(0xaa7c54,0,-26,0,5.74,7.36,5.66);
  m.local(0,-31,0,[-.131,.489,0],()=>{
    m.rounded(trim,0,0,-1.82,10.42,10.39,16.08,4.04);
    m.rounded(brass,0,-3.15,-1.82,10.64,4.23,16.23,2.06);
    m.rounded(rubber,0,-4.14,-1.82,10,3.42,15.67,1.66);
    for(let j=-3;j<=3;j++)m.box(0x71452e,0,-5.83,-1.91+1.776*j,7.08,.74,.538);
  });
  return m.finish();
}

function tabby(){
  const m=model();
  m.ball(cream,0,-1.82,0,15.34,13.11,12.51,32);
  for(let side of [-1,1]){
    m.local(side*8.197,6.83,1.853,[side*.292,-.137,-side*.439],()=>{
      m.strip(orange,9,18,(t,u,v)=>{
        const depth=1-fade(.12,.98,t);
        const width=.45+6.06*(1-t);
        return [[u*width,11.78*t-1.796,3.68*depth*v+t*t],unit([u,.437,v*1.52])];
      });
    });
    m.ball(cream,side*8.68,-4.95,-1.22,6.8,6.73,9.46,16);
  }
  return m.finish();
}
function helmet(){
  const m=model();
  m.ball(0xfff4d2,0,0,0,21.42,21.42,21.42,56);
  return m.finish();
}
export function suit(){
  return {torso:jacket(),sleeve:sleeve(),leg:boot(),head:tabby(),helmet:helmet()};
}
