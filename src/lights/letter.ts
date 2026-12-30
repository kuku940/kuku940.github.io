import {Formation,blue,ice,white,gold,rose,lilac,orange,trail,tau,type XYZ} from './lanterns';

import {encore} from './encore';
import type {Artwork} from '../lake/pigments';

export function letter(work?:Artwork){
  const f=new Formation();
  // A ribbed, hollow heart, viewed at a shallow angle.
  f.joint=1;
  if(work)encore(f,work);
  else for(let k=-3;k<=3;k++){
    const size=1-.051*k*k,z=36*k;
    f.row(133-22*Math.abs(k),[blue,lilac,rose,rose,gold,orange,rose][k+3],t=>{
      const a=t*tau;
      return [Math.sin(a)**3*158*size,
        -(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*9.2*size-15,z];
    },k===0?1.3:.88);
  }
  f.joint=2;
  const line=(n:number,color:number,points:XYZ[])=>f.row(n,color,trail(points,false),1.1);
  line(54,white,[[135,-106,43],[239,-141,34],[202,-59,68],[177,-89,55],[135,-106,43]]);
  line(18,ice,[[173,-90,59],[239,-141,34],[182,-84,69]]);
  line(12,ice,[[173,-90,59],[175,-56,65],[190,-76,59]]);
  if(work){
    f.curve(48,ice,[[-154,132,-42],[-36,151,-24],[156,115,12],[227,53,17],[213,-29,30],[176,-79,46]],.86);
    f.curve(25,lilac,[[121,144,15],[229,91,25],[249,32,22],[209,-54,32]],.84);
  }else{
    f.curve(78,ice,[[-252,66,-24],[-235,112,6],[-85,88,127],[60,24,150],[137,-50,89],[158,-90,58]],.97);
    f.curve(51,lilac,[[-242,127,13],[-108,116,104],[32,56,154],[106,6,124]],.78);
  }
  f.joint=0;
  f.star(-236,-20,54,23,gold);f.star(-153,-144,-20,13,white);
  f.star(225,53,13,28,rose);f.star(139,126,-38,14,ice);
  return f.surround();
}
