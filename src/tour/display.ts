import {rotation} from './model.mjs';
import type {lens} from './lens.mjs';
export type View=ReturnType<typeof lens>;
export type GL=WebGL2RenderingContext;
export type Mesh={vertices:Float32Array;indices:Uint16Array|Uint32Array};
export type Transform={pos?:number[];angles?:number[];size?:number};

export function program(gl:GL,vs:string,fs:string){
  const p=gl.createProgram();
  if(!p)throw Error('No projection');
  function add(type:number,text:string){
    const s=gl.createShader(type);
    if(!s)throw Error('No shader');
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+text);
    gl.compileShader(s);
    gl.attachShader(p!,s);gl.deleteShader(s);
  }
  try{
    add(gl.VERTEX_SHADER,vs);add(gl.FRAGMENT_SHADER,fs);gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
      throw Error(gl.getAttachedShaders(p)?.map(s=>gl.getShaderInfoLog(s)).join('\n')||gl.getProgramInfoLog(p)||'No projection');
    }
  }catch(e){gl.deleteProgram(p);throw e}
  return {use:()=>gl.useProgram(p),dispose:()=>gl.deleteProgram(p),at:(name:string)=>gl.getUniformLocation(p,name)};
}

const vertex=`
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 tint;
uniform mat4 projection;
uniform vec4 placement;
uniform mat3 rotation;
out vec3 N;
out vec3 position;
flat out float shine;
out vec3 dye;
void main(){
  position=placement.xyz+placement.w*(rotation*point);
  gl_Position=projection*vec4(position,1.);
  N=rotation*normal;
  shine=tint.w;
  dye=tint.rgb;
}`;
const fragment=`
in vec3 N;
in vec3 position;
flat in float shine;
in vec3 dye;
uniform vec3 toward;
uniform vec3 target;
uniform float perspective;
out vec4 pixel;
void main(){
  vec3 n=normalize(N);
  vec3 ray=normalize(toward-perspective*(position-target));
  vec3 sun=normalize(vec3(-.59,.81,.45));
  float diffuse=max(0.,dot(n,sun));
  float edge=pow(max(0.,1.-dot(ray,n)),2.55);
  float gloss=max(0.,dot(n,normalize(ray+sun)));
  vec3 key=vec3(1.,.849,.636);
  vec3 blue=vec3(.35,.86,1.);
  vec3 ambient=mix(vec3(.53,.32,.71),vec3(.71,.8,1.),n.y*.5+.5);
  vec3 color=dye*(ambient*.73+vec3(.66,.567,.476)*diffuse);
  vec3 accent=mix(key,blue,smoothstep(-.51,.49,n.x));
  color+=pow(gloss,42.)*vec3(.46,.416,.39)+pow(gloss,9.)*.09*key;
  color+=accent*edge*(.145+.245*max(0.,n.y+.35));
  color+=dye*.45*blue*max(0.,n.x*.7-n.z*.66);
  color+=vec3(.12,.034,.092)*max(0.,-n.y);
  if(shine>.5)color=dye*(.942+.115*diffuse)+.142*edge*key;
  float air=perspective*smoothstep(2.,27.,-dot(position-target,toward));
  color=mix(color,vec3(.22,.24,.54),min(.7,air*2.84));
  pixel=vec4(color,1.);
}`;

export function display(gl:GL){
  const draw=program(gl,vertex,fragment);
  const projection=draw.at('projection'),toward=draw.at('toward'),focus=draw.at('target');
  const perspective=draw.at('perspective'),place=draw.at('placement'),axes=draw.at('rotation');
  const id=new Float32Array(rotation().flat());
  function begin(v:View){
    draw.use();
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);
    gl.uniformMatrix4fv(projection,false,v.matrix);
    gl.uniform3fv(toward,v.back);
    gl.uniform3fv(focus,v.target);
    gl.uniform1f(perspective,v.inv);
  }
  function upload({vertices,indices}:Mesh){
    const vertex=gl.createBuffer(),index=gl.createBuffer(),object=gl.createVertexArray();
    gl.bindVertexArray(object);
    gl.bindBuffer(gl.ARRAY_BUFFER,vertex);
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    for(let i=0;i<3;i++){
      gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,12*i);
      gl.enableVertexAttribArray(i);
    }
    gl.bindVertexArray(null);
    const type=indices instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;
    const count=indices.length;
    function paint({pos=[0,0,0],angles,size=1}:Transform={}){
      gl.bindVertexArray(object);
      gl.uniform4f(place,pos[0],pos[1],pos[2],size);
      gl.uniformMatrix3fv(axes,false,angles?rotation(...angles).flat():id);
      gl.drawElements(gl.TRIANGLES,count,type,0);
    }
    function dispose(){
      gl.deleteVertexArray(object);gl.deleteBuffer(vertex);gl.deleteBuffer(index);
    }
    return {paint,dispose};
  }
  return {begin,upload,dispose:draw.dispose};
}
