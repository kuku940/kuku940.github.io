import {miniature,gold,brass,ivory,navy,bulb} from './isles.mjs';
import {lamp,star,whiskers} from './props.mjs';
import {turn,light} from './model.mjs';

const radius=.966,hub=1.492,axis=-.131,depth=.285;
const cabins=[0xff4149,0xff9227,0x29d8aa,0x38abff,0xb36fff,0xfc5384];
const travel=t=>-t*turn/24;
const mint=light(0x93ffef),cherry=0xc43342;

function rim(m){
  for(const k of [-1,1]){
    const z=depth*k;
    m.local(0,0,z,[0,turn/4],()=>{
      m.hoop(cherry,0,0,0,radius,.044,64,8);
      m.hoop(gold,0,.029*k,0,radius,.023,64,6);
      m.hoop(gold,0,0,0,.68,.022,48,6);
    });
    for(let j=0;j<12;j++)m.local(0,0,z,[0,0,j*turn/12],()=>{
      m.rod(j%2?brass:gold,[0,0,0],[0,radius,0],j%2?.018:.04,.018,8);
      m.rod(mint,[.258,.623,0],[0,radius,.01],.011,.011,6);
      m.ball(j%2?mint:bulb,0,.677,.025*k,.038,.038,.038,8);
    });
  }
  for(let j=0;j<36;j++)m.local(0,0,0,[0,0,j*turn/36],()=>{
    if(j%6===0)m.rod(navy,[0,radius,-depth-.023],[0,radius,depth+.035],.046);
    for(const k of [-1,1])m.ball(j%2?mint:bulb,0,radius,k*(depth+.042),.045,.045,.045,8);
  });
}

function gondola(m,tint){
  m.drum(brass,0,-.061,0,.026,.128,.03,8);
  m.drum(tint,0,-.139,0,.213,.114,.082,14);
  m.drum(gold,0,-.194,0,.215,.019,.215,14);
  m.drum(light(0xffdb93),0,-.261,0,.162,.129,.171,14);
  for(let j=0;j<6;j++){
    const a=turn*j/6;
    m.drum(navy,.167*Math.cos(a),-.262,.167*Math.sin(a),.017,.157,.016,6);
  }
  m.drum(tint,0,-.356,0,.129,.109,.204,14);
  m.hoop(gold,0,-.31,0,.196,.019,16,6);
  m.ball(bulb,0,-.409,0,.056,.026,.056,8);
}

export function wheel(){
  const {m,move,finish}=miniature(0x157581);
  const {rod,box,local,ball}=m;
  for(const k of [-1,1]){
    const z=axis+k*.449;
    for(const d of [-1,1]){
      rod(cherry,[d*.76,.053,z],[0,hub,z],.09,.063,12);
      rod(gold,[d*.77,.056,z+k*.073],[0,hub,z+k*.051],.021,.021,8);
      box(navy,d*.759,.109,z,.278,.207,.282);
      box(gold,d*.759,.199,z,.288,.037,.292);
    }
    box(brass,0,.063,z,1.903,.124,.326);
    box(gold,0,.085,z,1.92,.033,.342);
    for(let i=-9;i<=9;i++)ball(bulb,i*.1,.061,z+k*.173,.031,.031,.031,6);
  }
  rod(navy,[0,hub,-.677],[0,hub,.451],.158);
  rod(gold,[0,hub,-.709],[0,hub,-.67],.221);
  local(0,hub,-.722,[turn/2],()=>star(m,0,0,0,.191,bulb));
  local(0,hub,.503,[0,-.22],()=>{
    whiskers(m);
    star(m,0,.592,.621,.368,gold);
  },.348);
  for(const k of [-1,1]){
    lamp(m,k*.707,.829,.526,mint);
    lamp(m,k*1.148,-.284,.428);
  }
  move(rim,t=>({pos:[0,hub,axis],angles:[0,0,travel(t)]}));
  cabins.forEach((tint,i)=>move(p=>gondola(p,tint),t=>{
    const a=travel(t)-i*turn/6;
    return {pos:[-Math.sin(a)*radius,hub+Math.cos(a)*radius,axis]};
  }));
  return finish();
}
