import {model,light} from './model.mjs';
import {navy,brass,ivory,gold,bulb} from './isles.mjs';
import {whiskers,star} from './props.mjs';

const red=0xf13434,berry=0xaa1536;
function bogie(m){
  m.rounded(navy,0,.172,0,.323,.09,.66,.044,1);
  m.rounded(gold,0,.209,0,.338,.033,.664,.016,1);
  for(const side of [-1,1]){
    for(const z of [-.186,.184]){
      m.rod(navy,[side*.091,.115,z],[side*.151,.115,z],.087,.087,14);
      m.rod(red,[side*.149,.115,z],[side*.168,.115,z],.065,.065,14);
      m.rod(gold,[side*.166,.115,z],[side*.181,.115,z],.031,.031,12);
    }
    m.rod(gold,[side*.17,.116,-.181],[side*.17,.116,.18],.012,.012,7);
  }
  m.box(brass,0,.134,-.36,.094,.041,.122);
  m.box(brass,0,.134,.359,.089,.039,.116);
}

export function engine(){
  const m=model(),{rod,drum,rounded,ball,hoop,box}=m;
  bogie(m);
  rounded(berry,0,.377,-.179,.351,.381,.301,.039);
  rounded(navy,0,.581,-.176,.413,.084,.371,.041);
  box(gold,0,.536,-.177,.381,.024,.341);
  for(const k of [-1,1]){
    rounded(navy,k*.164,.427,-.189,.06,.198,.204,.026,1);
    rounded(bulb,k*.188,.427,-.189,.031,.168,.17,.015,1);
    box(brass,k*.207,.427,-.189,.017,.171,.026);
    ball(bulb,k*.14,.208,.344,.039,.039,.039,8);
  }
  rod(red,[0,.356,-.063],[0,.356,.293],.144,.146,20);
  for(let i=0;i<3;i++)rod(i?gold:navy,[0,.356,.051+.113*i],[0,.356,.079+.113*i],.153,.153,20);
  rod(navy,[0,.356,.311],[0,.356,.352],.152,.152,18);
  m.local(0,.368,.352,[0,-.123],()=>whiskers(m),.136);
  drum(brass,0,.562,.161,.064,.204,.088,14);
  drum(navy,0,.659,.161,.101,.08,.106,16);
  hoop(gold,0,.69,.161,.099,.016,16,6);
  ball(0xff7625,0,.511,.002,.058,.08,.058);
  return m.finish();
}

export function coach(tint){
  const m=model(),{rounded,box,local}=m;
  bogie(m);
  rounded(tint,0,.342,0,.327,.302,.592,.039);
  for(const k of [-1,1]){
    for(let i=-1;i<=1;i++)rounded(bulb,k*.167,.397,i*.181,.019,.117,.121,.009,1);
    box(ivory,k*.162,.29,0,.021,.028,.584);
    local(0,.352,k*.301,[k<0?Math.PI:0],()=>star(m,0,0,0,.105,bulb));
  }
  rounded(gold,0,.494,0,.364,.032,.619,.015,1);
  rounded(navy,0,.536,0,.384,.097,.642,.047);
  for(let i=-1;i<=1;i++)rounded(light(0xffbf74),0,.587,.163*i,.178,.016,.093,.008,1);
  return m.finish();
}

export function train(){
  return [engine(),coach(0xe13e47),coach(0x0ebdb7)];
}

export function cars(track,s){
  return [s,s-.756,s-1.512].map(distance=>{
    const {pos,yaw}=track.at(distance);
    return {pos,angles:[yaw]};
  });
}
