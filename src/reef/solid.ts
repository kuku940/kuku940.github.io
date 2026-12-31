import {shader,type GL,type Scene} from './gl';

const body= `
layout(location=0) in vec3 position;
layout(location=1) in float material;
layout(location=2) in vec3 normal;
mat2 turn(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
vec3 rotate(vec3 p,vec3 bearing){
  p.xy=turn(bearing.z)*p.xy;
  p.yz=turn(-bearing.y)*p.yz;
  p.zx=turn(bearing.x)*p.zx;
  return p;
}
`;
type Mesh={vertices:Float32Array;indices:Uint16Array};
export function solid(gl:GL,mesh:Mesh,vs:string,fs:string){
  const program=shader(gl,body+vs,fs);
  const geom=gl.createVertexArray();
  const vbo=gl.createBuffer(),ibo=gl.createBuffer();
  gl.bindVertexArray(geom);
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===1?1:3,gl.FLOAT,false,28,[0,12,16][i]);
  }
  gl.bindVertexArray(null);
  const count=mesh.indices.length;
  function begin(scene:Scene){
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
    gl.bindVertexArray(geom);program.use(scene);
  }
  function render(n=1){
    gl.drawElementsInstanced(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0,n);
    gl.bindVertexArray(null);
  }
  function dispose(){
    gl.deleteVertexArray(geom);gl.deleteBuffer(vbo);gl.deleteBuffer(ibo);
    program.dispose();
  }
  return {begin,render,dispose,geom,location:program.location};
}
