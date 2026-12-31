import {miniature,gold,brass,ivory,navy,bulb} from './isles.mjs';
import {turn,light} from './model.mjs';
import {fir,star} from './props.mjs';

const wall=0x264876,ice=0xa8efff,port=0xfb542a,shine=light(0x82fdf9);

function telescope(m){
  m.ball(navy,0,0,0,.267,.267,.267,20);
  const tube=(from,to,r,color)=>m.rod(color,[0,0,from],[0,0,to],r,r,26);
  tube(0,.643,.193,0x58bfdd);
  tube(.316,.399,.221,navy);
  tube(.413,.469,.232,gold);
  tube(.482,1.062,.248,port);
  tube(.51,.566,.26,navy);
  tube(.631,.658,.257,gold);
  tube(.979,1.106,.289,navy);
  tube(1.116,1.151,.243,0x133663);
  m.local(0,0,1.122,[0,turn/4],()=>m.hoop(gold,0,0,0,.274,.032,32));
  m.ball(0x28e6df,0,0,1.15,.198,.198,.068,20);
  m.ball(light(ivory),-.072,.052,1.219,.039,.057,.013);
}

function sailboat(m){
  const {box,rod,facet,ball}=m;
  m.rounded(0xd0403b,0,.064,0,.59,.157,.269,.074);
  box(gold,0,.112,0,.568,.036,.271);
  rod(brass,[0,.107,0],[0,.694,0],.019);
  const sail=(color,p,q,r)=>{
    facet(color,p,q,r);facet(color,q,p,r);
  };
  sail(ivory,[-.279,.192,0],[-.031,.192,.051],[-.031,.597,0]);
  sail(0x52ceb9,[.029,.529,0],[.039,.192,.047],[.248,.192,0]);
  sail(0xfd493f,[.009,.694,0],[.011,.584,0],[.202,.651,.046]);
  ball(bulb,0,.719,0,.029);
}

function lantern(m){
  m.drum(light(0xff8c49),0,0,0,.098,.266,.128,8);
  m.drum(light(0xffd864),0,-.057,0,.114,.114,.12,8);
  m.hoop(brass,0,-.136,0,.097,.013,14,6);
  m.ball(bulb,0,-.107,0,.051,.064,.051,8);
}

export function observatory(){
  const {m,move,finish}=miniature(0x146eb5);
  const {drum,box,hoop,local,rod}=m;
  local(-.173,0,-.308,[],()=>{
    drum(navy,0,.079,0,.834,.158,.784,30);
    drum(wall,0,.478,0,.669,.71,.669,32);
    for(let i=0;i<14;i++)local(0,0,0,[i*turn/14],()=>{
      box(navy,0,.447,.645,.209,.441,.099);
      box(light(0xffb166),0,.455,.697,.151,.344,.042);
      box(wall,0,.44,.732,.026,.377,.027);
      box(wall,0,.493,.727,.186,.031,.031);
    });
    hoop(gold,0,.22,0,.69,.025,40);
    hoop(gold,0,.688,0,.69,.029,40);
    drum(navy,0,.774,0,.778,.127,.778,40);
    drum(port,0,.801,0,.787,.052,.787,40);
    m.strip(ice,12,60,(t,u,v)=>{
      const a=turn*.25*t,r=Math.cos(a),b=Math.sin(a);
      const band=Math.cos(10*Math.atan2(v,u));
      return [[.736*r*u,.821+.714*b,.736*r*v],[r*u,b,r*v],band>.367?wall:ice];
    });
    for(let j=0;j<10;j++)local(0,0,0,[turn*j/10],()=>{
      star(m,0,.821,.804,.067,bulb);
    });
  });
  move(telescope,t=>({pos:[-.173,1.372,-.308],angles:[.963+.414*Math.sin(t*.484),-.584-.13*Math.cos(t*.697)]}));
  fir(m,-1.004,.244,.734,false);
  fir(m,-.872,.647,.442,false);
  fir(m,.713,-.658,.681,false);
  for(let j=0;j<14;j++){
    const x=-.536+.103*j,z=j%2?.618+.227*Math.cos(1.3*j):.956+.115*Math.sin(j*2.22);
    rod(j%3?0x4cd6f1:shine,[x,.016,z],[x+.136,.016,z],.012,.011,6);
  }
  move(sailboat,t=>({pos:[.409+.181*Math.sin(t*.612),.024,.761],angles:[-.21,0,.063*Math.cos(t*2.14)]}));
  for(const [x,y,z] of [[-1.029,1.572,.319],[-.811,2.112,-.134],[1.067,1.038,-.292]]){
    move(lantern,t=>({pos:[x+.083*Math.sin(t+x),y+.157*Math.sin(t+y),z],angles:[t*.3,.21,.163*Math.sin(t)]}));
  }
  return finish();
}
