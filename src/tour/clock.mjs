import {light,turn} from './model.mjs';
import {miniature,gold,brass,ivory,navy,bulb} from './isles.mjs';
import {keeper,fir,lamp,star} from './props.mjs';

function bell(m){
  m.rod(brass,[0,.01,0],[0,-.121,0],.024);
  m.ball(gold,0,-.187,0,.141,.139,.141,16);
  m.drum(gold,0,-.252,0,.191,.142,.131,20);
  m.hoop(brass,0,-.268,0,.172,.013,18);
  m.hoop(gold,0,-.329,0,.201,.031,20);
  m.drum(0x9e3826,0,-.333,0,.194,.012,.194,20);
  m.ball(bulb,0,-.366,0,.052);
  star(m,0,-.182,.145,.046,bulb);
}

export function tower(){
  const {m,move,finish}=miniature(0xc2e7ff);
  const {drum,box,hoop,ball,rod,local}=m;
  const brick=0xce3941,roof=0x17677c,z=-.184;
  drum(navy,0,.051,z,.684,.102,.674,8);
  drum(brick,0,.771,z,.579,1.403,.51,8);
  for(const y of [.135,.817,1.444]){
    drum(navy,0,y,z,.612,.098,.604,8);
    drum(gold,0,y+.032,z,.625,.036,.621,8);
  }
  for(let i=0;i<8;i++)local(0,0,z,[turn*i/8],()=>{
    box(ivory,0,.731,.541,.074,1.33,.066);
    local(0,0,0,[turn/16],()=>{
      box(navy,0,.478,.515,.226,.379,.04);
      box(light(0xffb751),0,.49,.54,.177,.264,.03);
      box(brass,0,.496,.567,.188,.025,.032);
      box(brass,0,.473,.565,.029,.283,.026);
      box(ivory,0,.311,.551,.248,.048,.116);
    });
  });
  box(navy,0,.34,.389,.349,.548,.078);
  box(0x105464,0,.306,.44,.296,.532,.063);
  box(gold,0,.258,.483,.019,.456,.017);
  for(const k of [-1,1]){
    box(bulb,k*.067,.402,.479,.083,.16,.03);
    ball(gold,k*.036,.248,.484,.026);
  }
  for(let i=0;i<3;i++)box(i%2?0xffd595:ivory,0,.026+i*.021,.826-i*.157,.587-i*.06,.052+i*.043,.168);
  drum(roof,0,1.814,z,.791,.716,.121,12);
  drum(0x84f3fa,0,1.524,z,.757,.05,.702,12);
  hoop(gold,0,1.463,z,.768,.035);
  for(let i=0;i<6;i++)local(0,0,z,[turn*i/6],()=>{
    rod(gold,[0,1.489,.772],[0,2.175,.126],.023,.019);
    ball(bulb,0,1.488,.756,.061);
  });
  ball(gold,0,2.167,z,.142);
  drum(gold,0,2.283,z,.034,.229,.02,8);
  star(m,0,2.446,z,.181,bulb,.047);

  const face=1.18;
  rod(navy,[0,face,.364],[0,face,.584],.493,.493,44);
  local(0,face,.599,[0,turn/4],()=>{
    drum(light(0xffe3a0),0,0,0,.417,.046,.417,48);
    hoop(gold,0,0,0,.456,.061,44);
    hoop(brass,0,.023,0,.386,.019);
  });
  for(let i=0;i<12;i++)local(0,face,.631,[0,0,turn*i/12],()=>{
    box(navy,0,.32,0,i%3?.031:.045,i%3?.069:.097,.026);
  });
  for(const [length,rate,offset,color,depth] of [[.207,1/216,-.96,navy,.665],[.288,1/18,.742,0x0b5373,.73]]){
    move(p=>{
      p.rod(color,[0,-.076,0],[0,length,0],.034,.022);
      p.ball(color,0,length,0,.031);
    },time=>({pos:[0,face,depth],angles:[0,0,offset-time*turn*rate]}));
  }
  ball(brick,0,face,.757,.065);
  for(const k of [-1,1]){
    const x=.882*k;
    rod(brass,[0,1.248,-.018],[x,1.248,-.018],.045);
    rod(gold,[x-.281*k,1.254,-.018],[x-.054*k,1.451,-.018],.045);
    rod(gold,[x-.099*k,1.441,-.018],[x+.104*k,1.441,-.018],.054);
    ball(gold,x+.113*k,1.441,-.018,.082);
    move(bell,t=>({pos:[x,1.416,-.018],angles:[0,0,.51*Math.sin(5.8*t+k)]}));
    fir(m,k*.751,-.635,.924);
    lamp(m,k*.76,.963,.394);
  }
  fir(m,-1.011,.272,.723);
  fir(m,-.784,.602,.492);
  keeper(m,.501,.003,.688,.734,-.34);
  return finish();
}
