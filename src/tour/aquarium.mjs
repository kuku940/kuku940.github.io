import {miniature,gold,brass,navy,ivory,bulb} from './isles.mjs';
import {turn,light} from './model.mjs';
import {star} from './props.mjs';

const neon=light(0x72fff4),reef=0xf74768;

function tang(m,coat,fin){
  const {ball,local}=m;
  m.strip(coat,36,18,(t,u,v)=>{
    const a=(t-.5)*Math.PI,r=Math.cos(a),k=Math.sin(a);
    const pale=Math.abs(k-.474)<.104||Math.abs(k+.326)<.112;
    const stripe=pale?ivory:Math.abs(k-.474)<.162||Math.abs(k+.326)<.184?navy:coat;
    const h=Math.hypot(u*r/.194,v*r/.307,k/.459);
    return [[u*r*.194,-v*r*.307,k*.459],[u*r/.194/h,-v*r/.307/h,k/.459/h],stripe];
  });
  for(const k of [-1,1]){
    local(0,k*.078,-.476,[0,k*.733],()=>ball(fin,0,0,0,.054,.091,.201));
    local(k*.199,-.063,.042,[k*.565,0,.29],()=>ball(fin,0,0,0,.039,.083,.166));
    ball(navy,k*.123,.059,.317,.056,.082,.071);
    ball(light(0xffffff),k*.169,.084,.338,.017,.021,.019,8);
    ball(0xff8292,k*.15,-.048,.276,.031,.043,.057,10);
  }
  local(0,.266,-.087,[0,-.335],()=>ball(fin,0,0,0,.05,.109,.24));
  ball(0xad3246,0,-.041,.449,.073,.027,.025);
}

function coral(m,x,z,h,tint){
  m.local(x,0,z,[x*.8],()=>{
    const twig=(a,b,r)=>{
      m.rod(tint,a,b,r,r*.706,7);
      m.ball(tint,...b,r*.759,r*.759,r*.759,7);
    };
    twig([0,0,0],[.05,.941,0],.091);
    for(const k of [-1,1]){
      const y=k===1?.271:.463;
      twig([0,y,0],[.248*k,y+.162,.061],.082);
      twig([.248*k,y+.162,.061],[.269*k,y+.403,.039],.068);
    }
  },h);
}

function swim(t,small){
  const a=t*.729+3.448+(small?2.596:0);
  const s=Math.sin(a),c=Math.cos(a);
  return {pos:[-.353*s,1.326+.072*Math.sin(a*2)+(small?-.239:.169),.711*c],
    angles:[Math.atan2(-.353*c,-.711*s)+.132*Math.sin(6.64*t),-.13*c,.114*s],size:small?.611:.868};
}

export function aquarium(){
  const {m,move,finish}=miniature(0x26c5c4);
  const {local,hoop,ball,drum}=m;
  drum(navy,0,.074,0,.918,.146,.869,32);
  drum(0x1d7998,0,.154,0,.873,.103,.806,32);
  hoop(gold,0,.119,0,.885,.037);
  for(const k of [-1,1]){
    drum(0x6ec5d4,k*.789,.566,0,.12,.84,.106,12);
    for(const y of [.19,.661,.905])drum(gold,k*.789,y,0,.139,.064,.139,12);
    ball(neon,k*.789,.995,0,.128);
    coral(m,k*.723,.748,k===1?.577:.832,k===1?0xff7338:reef);
    coral(m,k*.946,-.647,.749,0xdb60e3);
    coral(m,k*.254,-.843,.616,0xff9672);
    for(let j=0;j<4;j++)ball(j%2?0x179185:0x60e2a0,k*(.424+j*.192),.086,.661,.204,.151,.167,10);
  }
  local(0,1.331,0,[0,turn/4],()=>{
    hoop(gold,0,0,0,.883,.062,54,8);
    hoop(neon,0,0,0,.79,.017,52,6);
  });
  for(let i=0;i<28;i++){
    const a=i*turn/28;
    ball(i%2?bulb:neon,.882*Math.cos(a),1.331+.882*Math.sin(a),.056,.036,.036,.036,8);
  }
  star(m,0,2.238,0,.268,gold);
  star(m,0,2.238,.085,.14,bulb);
  move(p=>tang(p,0xff6524,0xf63133),t=>swim(t,false));
  move(p=>tang(p,0x3893ff,0xffbf16),t=>swim(t,true));
  return finish((t,emit)=>{
    for(let i=0;i<32;i++){
      const a=(i*.732+t*.152)%1,k=i%2?-1:1;
      emit(k*(.921+.17*Math.sin(i+t)),.334+1.83*a,.331+.224*Math.cos(i+t),
        .092+.039*(i%4),0x92fff9,Math.sin(a*Math.PI)*.79);
    }
  });
}
