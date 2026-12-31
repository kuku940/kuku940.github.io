// A strip of closed rings along a spine. Weld the seam so both the
// illumination and the silhouette stay smooth as an animal turns.
export function sculpture(){
  const vertices=[],indices=[];
  function strip(part,steps,sides,point,closed){
    const base=vertices.length/7;
    for(let i=0;i<=steps;i++)for(let j=0;j<sides;j++){
      const [x,y,z]=point(i/steps,j/(closed?sides:sides-1));
      vertices.push(x,y,z,part,0,0,0);
      if(i===0||(!closed&&j===sides-1))continue;
      const a=base+(i-1)*sides+j,b=base+(i-1)*sides+(j+1)%sides;
      indices.push(a,b,a+sides,b,b+sides,a+sides);
    }
  }
  function rings(part,steps,sides,point){
    strip(part,steps,sides,(t,f)=>point(t,Math.cos(f*2*Math.PI),Math.sin(f*2*Math.PI)),true);
  }
  function sheet(part,rows,columns,point){
    strip(part,rows,columns+1,point,false);
  }
  function oval(part,x,y,z,a,b,c,steps=12,sides=18){
    rings(part,steps,sides,(t,u,v)=>{
      const r=Math.sin(t*Math.PI);
      return [x-a*Math.cos(t*Math.PI),y+b*v*r,z+c*u*r];
    });
  }
  function finish(){
    const data=new Float32Array(vertices);
    if(data.length/7>65536)throw Error('Reef mesh needs more than 16 bits');
    for(let j=0;j<indices.length;j+=3){
      const a=indices[j]*7,b=indices[j+1]*7,c=indices[j+2]*7;
      const x=data[b]-data[a],y=data[b+1]-data[a+1],z=data[b+2]-data[a+2];
      const u=data[c]-data[a],v=data[c+1]-data[a+1],w=data[c+2]-data[a+2];
      for(let k=j;k<j+3;k++){
        const n=indices[k]*7+4;
        data[n]+=y*w-z*v;
        data[n+1]+=z*u-x*w;
        data[n+2]+=x*v-y*u;
      }
    }
    for(let n=4;n<data.length;n+=7){
      const length=Math.hypot(data[n],data[n+1],data[n+2]);
      if(length<1e-10){
        // A triangle at a collapsed pole may have zero area.
        data[n+1]=1;
      }else{
        data[n]/=length;data[n+1]/=length;data[n+2]/=length;
      }
    }
    return {vertices:data,indices:new Uint16Array(indices)};
  }
  return {rings,oval,sheet,finish};
}
