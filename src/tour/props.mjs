import {turn,light} from './model.mjs';
import {gold,brass,ivory,navy,bulb} from './isles.mjs';

export function star(m,x,y,z,size,color=gold,tilt=0){
  m.local(x,y,z,[0,0,tilt],()=>{
    const point=i=>{
      const a=i*turn/10,k=i%2?.483:1;
      return [-k*Math.sin(a),k*Math.cos(a),0];
    };
    for(let j=0;j<10;j++){
      const a=point(j),b=point(j+1);
      m.facet(color,a,b,[0,0,.324]);
      m.facet(color,b,a,[0,0,-.324]);
    }
  },size);
}

export function lamp(m,x,z,h=.56,tint=bulb){
  m.drum(brass,x,.054,z,.068,.108,.048,10);
  m.drum(navy,x,h*.464,z,.032,h*.824,.022,10);
  m.drum(gold,x,h-.089,z,.032,.08,.091,8);
  m.ball(tint,x,h,z,.105,.118,.105,10);
  m.drum(gold,x,h+.109,z,.103,.084,.014,8);
}

export function fir(m,x,z,h,snow=true){
  m.local(x,0,z,[],()=>{
    m.drum(0x753646,0,.157,0,.076,.314,.063,8);
    for(let i=0;i<3;i++){
      const y=.353+.206*i,r=.339-.052*i;
      m.drum([0x0c696c,0x1e9381,0x27bc9e][i],0,y,0,r,.41,.008,10);
      if(snow)m.drum(0xe2faff,0,y+.074,0,r*.799,.343,.002,10);
    }
    if(h>.61)m.ball(bulb,0,1,0,.05,.055,.05,8);
  },h);
}

export function whiskers(m,cap=false,fur=ivory){
  const {ball,rod,drum}=m;
  const ginger=0xff8a32,eye=0x130e29;
  ball(fur,0,0,0,1,.704,.73,24);
  for(const k of [-1,1]){
    rod(ginger,[k*.609,.323,-.025],[k*.848,.924,-.093],.328,.065,12);
    rod(0xff7166,[k*.61,.398,.147],[k*.833,.855,-.007],.206,.019,10);
    ball(eye,k*.34,.033,.68,.113,.157,.082,14);
    ball(light(0xffffff),k*.34-.022,.093,.755,.03,.04,.017,8);
    ball(0xff8c77,k*.527,-.147,.581,.158,.087,.077);
    for(let i=0;i<2;i++)rod(navy,[k*.69,-.18+i*.109,.494],[k*1.034,-.25+i*.235,.456],.021,.013,6);
    rod(eye,[0,-.131,.72],[k*.112,-.21,.708],.024,.022,8);
    rod(eye,[k*.112,-.21,.708],[k*.21,-.144,.702],.022,.021,8);
  }
  ball(0x943440,0,-.103,.745,.082,.059,.052);
  for(let i=-1;i<=1;i++)rod(ginger,[i*.136,.359,.62],[i*.19,.57,.419],.032,.056,8);
  if(!cap)return;
  m.local(-.05,.69,0,[0,0,.086],()=>{
    drum(navy,0,-.045,0,.524,.182,.566,24);
    drum(gold,0,.013,0,.577,.068,.592,24);
    ball(0x265790,0,.156,0,.732,.265,.646,18);
    ball(0x111939,0,-.088,.468,.587,.072,.438,20);
    ball(gold,0,.151,.644,.196,.196,.047);
    ball(navy,0,.151,.678,.148,.148,.033);
    star(m,0,.155,.715,.124,bulb);
  });
}

export function keeper(m,x,y,z,h=1,yaw=0){
  m.local(x,y,z,[yaw],()=>{
    m.ball(0x14518b,0,.294,0,.313,.309,.267);
    for(const k of [-1,1]){
      m.ball(ivory,k*.145,.068,.09,.133,.078,.175);
      m.ball(ivory,k*.264,.309,.146,.099,.121,.119);
    }
    for(let i=0;i<2;i++)m.ball(gold,0,.227+i*.093,.27,.032,.031,.026,8);
    m.hoop(0xed344a,0,.417,0,.279,.081,20,8);
    m.local(.172,.309,.243,[.312,0,.382],()=>m.box(0xea2547,0,0,0,.107,.246,.065));
    m.local(0,.677,.016,[0,-.13],()=>whiskers(m,true),.396);
    m.rod(0xff892d,[-.177,.171,-.125],[-.424,.279,-.142],.083,.068);
    m.rod(0xff892d,[-.423,.226,-.139],[-.474,.494,-.14],.073,.069);
    m.ball(ivory,-.474,.494,-.14,.074);
  },h);
}
