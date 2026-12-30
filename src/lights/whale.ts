import {Formation,blue,ice,white,gold,rose,lilac,indigo,loop,trail,type XYZ} from './lanterns';

export function whale(){
  const f=new Formation();
  // The spine sweeps up into the tail stock. Each section has a different
  // height and depth, so the lit ribs also read from the side of the lake.
  const spine=trail([[-196,-1,12],[-140,29,23],[-75,30,52],[0,6,91],[86,0,106],[168,5,88],[217,12,54],[236,19,0]]);
  function skin(u:number,a:number):XYZ{
    const [x,y,r]=spine(u);
    return [x,y-r*Math.cos(a),r*.84*Math.sin(a)];
  }
  f.row(76,ice,u=>skin(u,0),1.2);
  f.row(70,white,u=>skin(u,Math.PI),1.1);
  f.row(53,blue,u=>skin(u,.52),.76);
  f.row(54,indigo,u=>skin(u,.94),.86);
  f.row(39,blue,u=>skin(u*.67,1.36),.84);
  f.row(37,lilac,u=>skin(u*.81,-.72),.55);
  f.row(50,ice,u=>skin(u,2.06+.22*Math.sin(u*4)),.94);
  for(const a of [2.43,2.74])f.row(40,white,u=>skin(u*.95,a),.66);
  for(const u of [.24,.34,.435,.535,.63,.72,.81]){
    f.row(10,blue,t=>skin(u,(t-.4)*1.2),.58);
  }

  f.joint=1;
  f.curve(52,ice,[[-189,-3,0],[-206,-36,0],[-249,-59,16],[-289,-55,42],[-271,-23,32],[-241,1,22],[-200,6,0]]);
  f.curve(40,blue,[[-202,7,0],[-227,31,-7],[-276,39,-33],[-252,9,-15],[-212,-7,-4],[-187,-8,0]]);
  f.curve(19,indigo,[[-197,-5,0],[-231,-17,13],[-278,-48,36]],1.15);

  f.joint=2;
  f.curve(53,ice,[[1,33,79],[-34,76,112],[-98,103,145],[-60,114,137],[-10,106,122],[37,63,84]],1.12);
  f.curve(21,blue,[[12,52,85],[-18,83,124],[-82,106,136]]);
  f.joint=0;
  f.curve(10,white,[[87,1,93],[97,-10,94],[111,-12,92],[124,0,89]],1.18);
  f.curve(6,rose,[[95,13,94],[118,14,90]],1.32);
  f.curve(17,gold,[[154,16,80],[176,28,68],[207,30,52],[235,20,3]],1.15);
  f.joint=3;
  for(const side of [-1,1]){
    f.curve(20,ice,[[62,-105,0],[57+side*12,-132,0],[60+side*40,-146,-7],[60+side*56,-127,-14]],.96);
    f.row(5,blue,loop(65+side*62,-112,-3,3,5));
  }
  f.row(8,white,loop(62,-163,4,4,9),.9);
  f.joint=0;
  f.star(-126,-74,22,17,gold);f.star(220,-104,-20,22,gold);
  f.star(-43,-124,-14,10,white);f.star(-210,99,30,12,lilac);
  return f.surround();
}
