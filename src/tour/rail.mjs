import {turn} from './model.mjs';

// A level loop made of tangent lines and quarter circles. Distances
// are true track lengths, including on the return around the wheel.
export function rail(dx,dz){
  const r=1.684,q=turn/4;
  const marks=[],legs=[],knots=[0];
  let length=0,x=-dx,z=dz+r,heading=0;
  function lay(distance,curve=0){
    const a=x,b=z,h=heading;
    function at(d){
      const angle=h+curve*d;
      const u=curve?(Math.sin(angle)-Math.sin(h))/curve:d*Math.cos(h);
      const v=curve?(Math.cos(h)-Math.cos(angle))/curve:d*Math.sin(h);
      return [a+u,b+v,angle];
    }
    const steps=curve?Math.ceil(distance/.107):1;
    for(let i=1;i<=steps;i++)knots.push(length+distance*i/steps);
    legs.push({start:length,at});
    length+=distance;
    [x,z,heading]=at(distance);
  }
  function bend(quarters=-1){
    lay(q*r*Math.abs(quarters),Math.sign(quarters)/r);
  }
  const stop=()=>marks.push(length);
  stop();lay(dx);
  stop();lay(dx);
  stop();bend();lay(dz);
  stop();lay(dz);bend(-.5);
  stop();bend(-.5);lay(dx);
  stop();lay(dx);bend();
  stop();lay(dz-2*r);bend();
  stop();lay(dx);bend(1);
  stop();bend(1);lay(dx);bend();lay(dz-2*r);bend();
  function at(distance){
    const s=(distance%length+length)%length;
    let i=legs.length-1;
    while(i&&s<legs[i].start)i--;
    const [x,z,h]=legs[i].at(s-legs[i].start);
    return {pos:[x,-.18,z],yaw:q-h};
  }
  return {length,marks,knots,at};
}
