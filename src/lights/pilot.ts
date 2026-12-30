import {Formation,blue,ice,white,gold,rose,lilac,orange,loop,trail,type XYZ} from './lanterns';

export function pilot(){
  const f=new Formation();
  // Helmet, neck rings and the reflections in the curved visor.
  f.row(141,ice,loop(0,-16,0,152,152));
  f.row(75,blue,t=>loop(0,-16,-40,151,149)(t*.76+.12),.78);
  f.curve(23,white,[[-128,-78,43],[-97,-119,39],[-49,-146,44],[-17,-151,62]]);
  f.curve(14,lilac,[[110,-94,76],[132,-57,61],[138,-21,48]]);
  f.curve(35,gold,[[-105,98,-7],[-98,131,16],[-39,152,53],[36,152,53],[94,134,17],[106,95,-7]],1.25);
  f.curve(32,orange,[[-99,125,-8],[-82,151,21],[0,169,42],[87,149,14],[99,125,-8]],.97);
  for(const sign of [-1,1]){
    const mirror=(path:XYZ[])=>path.map(([x,y,z])=>[x*sign,y,z] as XYZ);
    const arc=(n:number,tint:number,points:XYZ[],power=1)=>f.curve(n,tint,mirror(points),power);
    arc(69,gold,[[0,-68,77],[31,-64,72],[77,-102,53],[91,-98,49],[96,-34,54],[111,9,50],[92,54,52],[47,75,73],[0,78,86]],1.08);
    arc(17,rose,[[57,-55,78],[77,-80,65],[82,-30,75],[60,-51,76]]);
    arc(17,orange,[[39,66,83],[83,47,66],[101,9,55],[95,-13,54]],.75);
    arc(9,rose,[[50,18,101],[76,16,89]],1.1);
    arc(8,white,[[0,23,112],[12,34,111],[23,32,110],[30,24,109]]);
    arc(8,white,[[74,27,98],[124,18,72]]);
    arc(8,white,[[73,37,98],[122,50,72]]);
    f.row(26,blue,loop(sign*154,-3,-6,20,38,6));
    f.row(12,gold,loop(sign*159,-3,2,8,21));
  }
  f.row(14,white,loop(-43,-7,104,6,13),1.32);
  f.curve(11,white,[[28,-1,109],[42,-14,105],[57,-1,102]],1.15);
  f.row(10,rose,trail([[-9,12,115],[9,12,115],[0,21,116],[-9,12,115]],false),1.2);
  f.curve(9,orange,[[-18,-65,79],[-12,-44,94],[-5,-63,86]]);
  f.curve(9,orange,[[6,-66,86],[15,-41,91],[23,-64,80]]);
  f.joint=1;
  // One paw, with four pads: the whole assembly waves as a unit.
  f.curve(47,white,[[188,122,38],[166,91,50],[173,63,60],[189,59,54],[191,45,56],[206,41,51],[216,49,49],
    [232,46,40],[242,60,39],[254,70,37],[252,93,33],[229,120,32],[188,122,38]],1.08);
  f.row(14,rose,loop(209,95,73,17,11,2,-.1));
  for(let k=-1;k<=1;k++)f.row(7,rose,loop(210+21*k,61+Math.abs(k)*11,69,4,6));
  f.joint=0;
  f.star(-213,-87,34,26,gold);f.star(218,-41,16,32,ice);f.star(-232,43,58,12,white);
  f.star(146,-124,5,12,rose);f.star(-163,115,11,15,lilac);
  return f.surround();
}
