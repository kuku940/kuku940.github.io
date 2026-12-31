import {miniature,gold,brass,ivory,navy,bulb} from './isles.mjs';
import {star,whiskers} from './props.mjs';
import {turn,light} from './model.mjs';

function print(m){
  // An invented sunset, drawn only from little solids. The tour never
  // opens the photo database or shows anything from someone's album.
  m.rounded(ivory,0,.389,0,.726,.811,.048,.022,1);
  m.box(0x3c76af,0,.426,.029,.626,.61,.024);
  m.ball(0xff975b,.109,.514,.047,.133,.133,.017,16);
  m.box(0x35bdca,0,.239,.056,.625,.235,.016);
  m.box(0x8dfdff,.12,.29,.069,.205,.024,.01);
  m.box(ivory,.078,.238,.069,.147,.015,.01);
  star(m,-.174,.605,.072,.079,bulb);
  m.box(0xe9a569,-.054,.043,.027,.398,.025,.019);
  m.box(0xf36f5a,.21,.043,.027,.073,.025,.019);
  m.box(0xf6cd80,0,.397,-.027,.635,.677,.021);
  m.local(0,.452,-.047,[turn/2],()=>star(m,0,0,0,.21,ivory));
}

function daisy(m,x,z,size,petal){
  m.local(x,0,z,[x,-.356],()=>{
    for(let i=0;i<5;i++)m.local(0,0,0,[i*turn/5],()=>m.ball(petal,0,.038,.1,.076,.066,.102,8));
    m.ball(bulb,0,.103,0,.081,.064,.081,8);
  },size);
}

export function camera(){
  const {m,move,finish}=miniature(0xf59c6a);
  const {rod,drum,box,ball,hoop,rounded,local}=m;
  const mint=0x3cd2b4,coral=0xf24c46,deep=0x13576d;
  rounded(deep,0,.124,-.143,1.875,.247,1.047,.118);
  rounded(mint,0,.761,.014,2.042,1.219,.838,.197,3);
  rounded(ivory,0,.981,.018,2.06,.818,.866,.166,3);
  rounded(coral,0,.583,.016,2.066,.107,.884,.053);
  rounded(gold,0,.501,.016,2.061,.05,.881,.024);
  rounded(navy,.066,.304,.438,1.102,.142,.074,.034);
  rounded(brass,.067,.277,.488,1.024,.032,.048,.016,1);
  for(const [color,x] of [[coral,-.784],[gold,-.71],[mint,-.636]]){
    box(color,x,.94,.461,.075,.607,.027);
  }
  rounded(deep,-.686,1.145,.473,.457,.289,.12,.057);
  rounded(light(0xffffc0),-.686,1.145,.539,.38,.19,.052,.024);
  for(let i=-2;i<=2;i++)box(0xffcc68,-.686+i*.074,1.146,.57,.015,.177,.009);
  drum(brass,.741,1.396,.039,.166,.087,.166,20);
  drum(coral,.741,1.463,.039,.143,.076,.131,20);
  for(const [color,r,z,h] of [[navy,.518,.437,.16],[brass,.48,.523,.067],[gold,.456,.563,.097],[deep,.397,.626,.114]]){
    rod(color,[.136,.911,z-h/2],[.136,.911,z+h/2],r,r,40);
  }
  local(.136,.911,.664,[0,turn/4],()=>{
    hoop(navy,0,0,0,.392,.04,40,8);
    hoop(light(0x83ffff),0,.032,0,.332,.019,40,6);
    ball(0x1e2f79,0,.027,0,.341,.147,.341,32);
  });
  ball(light(0xb3ffff),.021,1.049,.806,.074,.051,.014);
  ball(light(ivory),.126,1.121,.797,.032,.031,.016);
  ball(0x259ea9,.253,.79,.796,.094,.044,.016);
  star(m,.769,.922,.482,.147,gold,-.196);
  rounded(navy,0,.986,-.415,1.09,.69,.164,.077);
  rounded(0x24769b,0,.99,-.526,.931,.539,.08,.04);
  local(0,.986,-.592,[turn/2],()=>{
    ball(light(0xffbf68),-.216,.058,0,.104,.104,.018);
    box(0x23b7b4,0,-.098,.023,.88,.233,.025);
    for(let i=0;i<3;i++)box(light(ivory),-.219+i*.015,-.042-i*.064,.052,.237-i*.051,.024,.01);
    star(m,.197,.118,.073,.066,bulb);
  });
  for(let i=0;i<3;i++)ball(i?bulb:coral,.72,1.141-i*.158,-.43,.058);
  local(.222,1.771,-.419,[-.086,-.179,-.117],()=>whiskers(m),.606);
  for(const x of [-.084,.53])ball(ivory,x,1.419,-.146,.138,.119,.163);
  local(-.673,1.361,-.326,[-.26,-.102,.239],()=>print(m),.891);
  for(let i=0;i<9;i++){
    const a=.442+i*.286;
    daisy(m,1.128*Math.cos(a),1.114*Math.sin(a),i%3?.791:.956,i%2?ivory:coral);
  }
  move(print,t=>{
    const out=Math.pow((1+Math.sin(t*1.72))*.5,.6);
    return {pos:[.067,.296-.138*out,.493+.624*out],angles:[0,-1.352]};
  });
  move(p=>star(p,0,0,0,.216,bulb),t=>({
    pos:[-.83,1.281,.636],angles:[0,0,t],size:.03+.94*Math.pow(.5+.5*Math.cos(1.72*t+1),9)
  }));
  return finish();
}
