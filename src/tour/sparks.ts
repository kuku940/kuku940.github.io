import {program,type GL,type View} from './display';

const vertex=`
uniform mat4 projection;
uniform float scale;
layout(location=0) in vec4 point;
layout(location=1) in vec4 color;
out vec4 tint;
void main(){
  gl_Position=projection*vec4(point.xyz,1.);
  float size=scale*point.w/max(.01,gl_Position.w);
  gl_PointSize=clamp(size,2.,142.);
  tint=color;
  tint.a*=min(1.,size*.5)*(1.-.91*smoothstep(1.234,2.095,gl_Position.w));
}`;
const fragment=`
in vec4 tint;
out vec4 pixel;
void main(){
  float r=length(gl_PointCoord*2.-1.);
  float glow=max(0.,1.-r);
  float core=1.-smoothstep(.17,.34,r);
  float power=abs(tint.w);
  pixel=vec4(tint.rgb*(core+.49*glow*glow*glow)*power,core*power);
}`;
export type Emit=(x:number,y:number,z:number,size:number,color:number,opacity?:number)=>void;
export type Dust=(time:number,emit:Emit,density:number)=>void;

// Snow, lanterns and fireflies share one depth-tested point buffer. The
// opaque core occludes older points, while the outer light adds to them.
export function sparks(gl:GL){
  const draw=program(gl,vertex,fragment),vao=gl.createVertexArray(),buffer=gl.createBuffer();
  const projection=draw.at('projection'),scale=draw.at('scale');
  const batch=4096*8;
  let data=new Float32Array(batch);
  let used=0;
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(let i=0;i<2;i++){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
  }
  gl.bindVertexArray(null);
  function emitAt([x,y,z]:number[]):Emit{
    return (a,b,c,r,tint,opacity=1)=>{
      if(used>=data.length){
        const full=data;
        data=new Float32Array(full.length*2);
        data.set(full);
      }
      data[used++]=a+x;data[used++]=b+y;data[used++]=c+z;data[used++]=r;
      data[used++]=(tint>>16&255)/255;data[used++]=(tint>>8&255)/255;
      data[used++]=(tint&255)/255;data[used++]=opacity;
    };
  }
  function paint(v:View){
    if(!used)return 0;
    draw.use();gl.enable(gl.BLEND);gl.depthMask(false);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.uniformMatrix4fv(projection,false,v.matrix);
    gl.uniform1f(scale,gl.drawingBufferHeight/(2*v.halfH));
    for(let start=0;start<used;start+=batch){
      const length=Math.min(batch,used-start);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data,start,length);
      gl.drawArrays(gl.POINTS,0,length/8);
    }
    gl.depthMask(true);gl.disable(gl.BLEND);
    const drawn=used/8;
    used=0;
    return drawn;
  }
  return {paint,emitAt,dispose(){
    gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);draw.dispose();
  }};
}
