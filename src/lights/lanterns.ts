// Model space is centred on the choreography. Positive z faces the audience.
export const count=960;
export const colors=['#40caff','#72fff9','#fff6d7','#ffb039','#ff6599','#c395ff','#6580ff','#70ffbc','#ff763a'];
export const [blue,ice,white,gold,rose,lilac,indigo,mint,orange]=colors.map((_,i)=>i);
export type XYZ=[number,number,number];
export type Bulb={x:number,y:number,z:number,tint:number,power:number,joint:number};
export type Path=(u:number)=>XYZ;
export const tau=Math.PI*2;
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

export function trail(points:XYZ[],curved=true):Path{
  const n=points.length-1;
  return u=>{
    const i=Math.min(n-1,Math.floor(n*u)),t=n*u-i;
    const a=points[Math.max(i-1,0)],b=points[i],c=points[i+1],d=points[Math.min(n,i+2)];
    const value=(k:number)=>curved?
      b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k]))):
      lerp(b[k],c[k],t);
    return [value(0),value(1),value(2)];
  };
}
export function loop(x:number,y:number,z:number,rx:number,ry=rx,rz=0,tilt=0):Path{
  const cos=Math.cos(tilt),sin=Math.sin(tilt);
  return u=>{
    const a=tau*u,l=rx*Math.cos(a),v=ry*Math.sin(a);
    return [x+l*cos-v*sin,y+l*sin+v*cos,z+rz*Math.sin(a)];
  };
}

export class Formation{
  lights:Bulb[]=[];
  joint=0;
  dot([x,y,z]:XYZ,tint:number,power=1){
    this.lights.push({x,y,z,tint,power,joint:this.joint});
  }
  // Equal distances on a curve prevent hot spots near bends.
  row(n:number,tint:number,path:Path,power=1){
    const samples=Math.max(32,n*3);
    let a=path(0),length=0;
    const distances=[0];
    for(let i=1;i<=samples;i++){
      const b=path(i/samples);
      length+=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      distances.push(length);a=b;
    }
    let j=1;
    for(let i=0;i<n;i++){
      const d=length*(i+.25)/n;
      while(j<samples&&distances[j]<d)j++;
      const u=(j-1+(d-distances[j-1])/(distances[j]-distances[j-1]||1))/samples;
      this.dot(path(u),tint,power);
    }
  }
  curve(n:number,tint:number,points:XYZ[],power=1){
    this.row(n,tint,trail(points),power);
  }
  star(x:number,y:number,z:number,r:number,tint:number){
    const vertices:XYZ[]=Array.from({length:9},(_,i)=>{
      const a=i*tau/8,l=i%2?r*.29:r;
      return [x+Math.cos(a)*l,y+Math.sin(a)*l*1.25,z];
    });
    this.row(16,tint,trail(vertices,false),1.22);
  }
  // Distant lights frame each sculpture and keep the cast constant.
  surround(){
    const available=count-this.lights.length;
    this.joint=-1;
    for(let i=0;i<available;i++){
      const angle=i*2.399963,scale=.85+.14*Math.sin(i*79);
      this.dot([308*scale*Math.cos(angle),167*scale*Math.sin(angle),-74+45*Math.sin(i)],
        [lilac,ice,gold,blue][i%4],.5+.21*Math.cos(i*5));
    }
    return this.lights;
  }
}
