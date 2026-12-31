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
  tint=color*min(1.,size*.5);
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
  const data=new Float32Array(4096*8);
  let used=0;
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(let i=0;i<2;i++){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
  }
  gl.bindVertexArray(null);
  function emitAt([x,y,z]:number[]):Emit{
    return (a,b,c,r,tint,opacity=1)=>{
      if(used>=data.length)return;
      data[used++]=a+x;data[used++]=b+y;data[used++]=c+z;data[used++]=r;
      data[used++]=(tint>>16&255)/255;data[used++]=(tint>>8&255)/255;
      data[used++]=(tint&255)/255;data[used++]=opacity;
    };
  }
  function paint(v:View){
    if(!used)return;
    draw.use();gl.enable(gl.BLEND);gl.depthMask(false);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.uniformMatrix4fv(projection,false,v.matrix);
    gl.uniform1f(scale,gl.drawingBufferHeight/(2*v.halfH));
    gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,used);
    gl.drawArrays(gl.POINTS,0,used/8);
    gl.depthMask(true);gl.disable(gl.BLEND);
    used=0;
  }
  return {paint,emitAt,dispose(){
    gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);draw.dispose();
  }};
}
