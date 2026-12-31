import {sculpture} from './mesh.mjs';
import {dice} from './bed.mjs';

// Anchor a small thicket to each ledge, in order from the far channel
// to the two edges by the glass. Positions refer to the central eye.
export const ledges=[
  [-.625,-.614,-6.64,.31],
  [.793,-.67,-5.8,.28],
  [-.973,-.64,-2.93,.47],
  [.971,-.72,-2.49,.44],
  [-.708,-.963,-.82,.39],
  [.69,-1.023,-.37,.377]
];
export function nursery(){
  const {rings,oval,finish}=sculpture();
  const roll=dice(4110);
  let zone=0;
  function fan(type,x,y,z,len,r,angle,depth){
    const curl=(roll()-.5)*.72;
    const side=Math.sin(angle),up=Math.cos(angle),sz=(roll()-.5)*.51;
    const axis=t=>[x+len*t*Math.sin(angle+t*curl),y+len*t*Math.cos(angle+t*curl),z+len*sz*t];
    rings(zone+type,3,5,(t,u,v)=>{
      const [a,b,c]=axis(t);
      const w=r*(1-.53*t+.12*Math.sin(5*t));
      return [a+w*u*up,b-w*u*side,c+w*v];
    });
    const [a,b,c]=axis(.968);
    if(depth===0){
      oval(zone+type+1,a,b,c,r*1.03,r*1.26,r*1.03,3,5);
      return;
    }
    const next=angle*.72+curl*.6;
    const dir=roll()>.5?1:-1;
    fan(type,a,b,c,len*(.64+roll()*.25),r*.683,next+dir*.27,depth-1);
    const [d,e,f]=axis(.37+roll()*.28);
    fan(type,d,e,f,len*(.49+roll()*.43),r*.662,next-dir*(.58+.43*roll()),depth-1);
    if(depth>1&&roll()>.48){
      fan(type,a,b,c,len*.62,r*.532,next-dir*.34,depth-2);
    }
  }
  function cup(x,y,z,h,w,lean){
    const profile=[[0,.71],[.57,.94],[.93,1.04],[1,1],[1,.74],[.88,.68],[.52,0]];
    rings(zone+4,6,12,(t,u,v)=>{
      const [g,r]=profile[Math.round(t*6)];
      return [x+lean*g*h+u*w*r,y+h*g-w*.31*v,z+v*w*r];
    });
    oval(zone+5,x+lean*.76*h,y+h*.766,z,w*.68,w*.14,w*.68,4,8);
  }
  function leaf(x,y,z,h,w,slant){
    const seed=roll()*6;
    rings(zone+6,10,5,(t,u,v)=>{
      const size=w*Math.pow(Math.sin(t*Math.PI),.6);
      const skew=.14*Math.sin(seed+t*6.12);
      return [x+h*t*(slant+skew)+u*size,y+h*t,z+size*(v*.17+u*.37)+Math.sin(t*4.1)*.13*h];
    });
  }
  for(let i=0;i<ledges.length;i++){
    zone=i*10;
    const dir=i%2===0?1:-1;
    oval(zone+7,0,-.34,.012,.72,.53,.58,8,12);
    // The outer shelf continues down into the rock, behind the roots.
    rings(zone+7,8,16,(t,u,v)=>{
      const w=(.94-.39*t)*Math.sqrt(1-t**9);
      return [u*w+.047*Math.sin(7*v+t*4),.03-2.5*(1-t),v*w+.083];
    });
    oval(zone+7,.12,-.39,.48,.644,.453,.301,6,10);
    oval(zone+7,-.424,-.199,.32,.42,.28,.31,6,10);
    for(let p=0;p<7;p++){
      const t=p*1.87+i;
      oval(zone+7,.224*p-.672,-.162-.08*Math.abs(Math.sin(t)),.59,
        .204,.16+.047*Math.sin(t*3),.151,5,7);
    }
    for(let j=0;j<9;j++){
      const x=roll()*.96-.48;
      leaf(x,-.12,-.13-roll()*.23,.56+roll()*.83,.049+.06*roll(),.35*x+.51*(roll()-.5));
    }
    for(let j=-1;j<=1;j++){
      fan(i%3===1?2:0,dir*.076,.046,.08+.064*j,.275+roll()*.159,.063+roll()*.014,
        j*.78+dir*.15,4);
    }
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.103;
      cup(x*dir-.171,-.013,.27+roll()*.13,.24+roll()*.26,.052+roll()*.056,x*dir*1.33);
    }
    for(let j=0;j<10;j++){
      const x=roll()*1.1-.55;
      leaf(x,.026,.354+roll()*.106,.133+roll()*.39,.042+.056*roll(),x*.744);
    }
  }
  return finish();
}
