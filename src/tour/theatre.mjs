import {miniature,gold,brass,ivory,navy,bulb} from './isles.mjs';
import {star} from './props.mjs';
import {turn,light} from './model.mjs';

const red=0xdc2740,maroon=0x701939,blue=0x2e507e,mint=light(0x74ffdb);

function spool(m){
  const {rod,hoop,ball,local}=m;
  rod(navy,[0,0,-.122],[0,0,.122],.384,.384,32);
  for(const k of [-1,1]){
    rod(gold,[0,0,.119*k],[0,0,.169*k],.426,.426,40);
    local(0,0,k*.172,[0,turn/4],()=>hoop(ivory,0,0,0,.391,.021,40,6));
    ball(brass,0,0,k*.172,.106,.106,.043);
    ball(bulb,0,0,k*.203,.053);
    for(let i=0;i<6;i++){
      const a=turn*i/6,x=Math.cos(a)*.253,y=Math.sin(a)*.253;
      rod(navy,[x,y,k*.168],[x,y,k*.18],.093,.093,14);
    }
  }
}

function saucer(m){
  m.ball(0x20e9c8,0,.066,0,.134,.161,.134);
  m.hoop(gold,0,.031,0,.137,.021,16,6);
  m.ball(blue,0,0,0,.296,.103,.296,18);
  m.hoop(mint,0,0,0,.292,.018,20,6);
  for(let j=0;j<9;j++){
    const a=j*turn/9;
    m.ball(bulb,.239*Math.cos(a),.062,.239*Math.sin(a),.024,.024,.024,6);
  }
  m.rod(brass,[0,.211,0],[0,.294,0],.013);
  m.ball(0xfb4557,0,.305,0,.043);
}

export function theatre(){
  const {m,move,finish}=miniature(0x445292);
  const {rounded,box,ball,rod,drum,local,hoop}=m;
  rounded(maroon,0,.674,-.168,1.681,1.334,.962,.149);
  rounded(red,0,1.154,-.168,1.813,.421,1.036,.147);
  rounded(blue,0,1.369,-.169,1.727,.141,1.088,.07);
  rounded(gold,0,1.301,-.169,1.758,.058,1.086,.029);
  for(const side of [-1,1]){
    const x=side*.664;
    drum(red,x,.647,.308,.182,1.289,.182,18);
    for(const h of [.082,.575,.727,1.101,1.25])hoop(gold,x,h,.308,.18,.024,18,6);
    for(let i=0;i<5;i++)ball(bulb,x,.193+i*.074,.491,.023,.023,.023,8);
    box(navy,side*.19,.313,.313,.362,.625,.114);
    box(light(0xff9e4f),side*.19,.319,.382,.297,.535,.036);
    for(let i=1;i<4;i++)box(brass,side*.19,i*.157,.413,.344,.024,.027);
    box(gold,side*.064,.299,.435,.043,.158,.05);
    rod(brass,[side*.482,1.375,-.485],[side*.482,1.941,-.485],.071);
    rod(gold,[side*.482,1.941,-.557],[side*.482,1.941,-.339],.079);
    move(spool,t=>({pos:[side*.482,1.941,-.239],angles:[0,0,t*1.18]}));
    // Velvet ropes, either side of a short carpet.
    for(const z of [.633,1.093]){
      drum(brass,side*.437,.04,z,.084,.08,.056,10);
      drum(gold,side*.437,.171,z,.031,.303,.023,10);
      ball(gold,side*.437,.332,z,.069);
      rod(red,[side*.437,.309,z],[side*.437,.186,.865],.031);
    }
  }
  rounded(red,0,.042,.792,.699,.076,.973,.037);
  for(const x of [-.314,.314])box(gold,x,.08,.789,.021,.01,.89);
  rounded(brass,0,.861,.438,1.883,.396,.556,.117);
  rounded(navy,0,.866,.473,1.812,.313,.553,.091);
  for(const k of [-1,1]){
    for(let i=-8;i<=8;i++)ball(i%2?bulb:mint,i*.102,.853+k*.155,.72,.034,.034,.034,8);
    for(const i of [1,2])star(m,k*(.202+.176*i),.856,.768,i===1?.101:.071,bulb);
  }
  rod(gold,[0,.923,.625],[0,.923,.844],.341,.341,32);
  rod(red,[0,.923,.839],[0,.923,.864],.283,.283,32);
  // Triangular play badge.
  local(.018,.923,.861,[0,0,-turn/4],()=>rod(light(ivory),[0,0,0],[0,0,.031],.195,.195,3));
  local(0,.952,-.711,[turn/2],()=>{
    box(navy,0,0,0,1.38,.58,.091);
    for(let j=-2;j<=2;j++){
      box(blue,j*.268,0,.052,.226,.352,.044);
      star(m,j*.268,0,.077,.083,bulb,.182*j);
    }
    for(const k of [-1,1])for(let i=-6;i<=6;i++)box(ivory,i*.096,.219*k,.05,.051,.053,.023);
  });
  move(saucer,t=>({pos:[-.965+.109*Math.sin(t),1.376+.149*Math.cos(t*1.43),.865],angles:[t,-.191,.206]}));
  return finish();
}
