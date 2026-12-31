import {distance,windowAt} from './view.mjs';
export type View=NonNullable<ReturnType<typeof windowAt>>;
export type GL=WebGL2RenderingContext;
export type Pose={x:number;y:number;z:number;yaw:number;pitch:number;roll:number;size:number};
export type Treat={x:number;y:number;z:number;age:number};
export type Costume={body:HTMLCanvasElement;side:HTMLCanvasElement};
export type Scene={
  view:View;time:number;deep:number;ray?:Pose;light?:boolean;
  fish?:number[][];skins?:Costume[];treats?:Treat[];
};
export type Layer={draw:(scene:Scene)=>void;dispose:()=>void};

export const common=`
precision highp float;
uniform vec4 windowBox;
uniform float time;
uniform float deep;
const float eyeZ=${distance.toFixed(2)};
vec4 project(vec3 p){
  float w=eyeZ-p.z;
  vec2 xy=(p.xy*eyeZ-windowBox.zw*p.z)/windowBox.xy;
  return vec4(xy,w*1.005-.27,w);
}
`;
export function shader(gl:GL,vertex:string,fragment:string){
  const program=gl.createProgram();
  if(!program)throw Error('No water program');
  function compile(type:number,code:string){
    const stage=gl.createShader(type);
    if(!stage)throw Error('No water shader');
    gl.shaderSource(stage,'#version 300 es\n'+common+code);
    gl.compileShader(stage);
    gl.attachShader(program!,stage);
    gl.deleteShader(stage);
  }
  try{
    compile(gl.VERTEX_SHADER,vertex);
    compile(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
      const logs=gl.getAttachedShaders(program)?.map(s=>gl.getShaderInfoLog(s)).join('\n');
      throw Error(logs||gl.getProgramInfoLog(program)||'Could not link shaders');
    }
  }catch(error){gl.deleteProgram(program);throw error}
  const location=(name:string)=>gl.getUniformLocation(program,name);
  const box=location('windowBox'),phase=location('time'),dive=location('deep');
  function use({view:v,time,deep}:Scene){
    gl.useProgram(program);
    gl.uniform4f(box,v.hx,v.hy,v.px,v.py);
    gl.uniform1f(phase,time);gl.uniform1f(dive,deep);
  }
  return {use,location,dispose:()=>gl.deleteProgram(program)};
}
