import fragment from './horizon.frag?raw';
import {random,type Ink} from './paint';
const vertex=`#version 300 es
out vec2 uv;
void main(){
  uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(2.*uv-1.,0.,1.);
}`;

// Keep the high-frequency shader confined to the vicinity of the lens.
// The original 2D disk remains available without GPU acceleration.
export function createLens(){
  const layer=document.createElement('canvas');
  layer.width=792;layer.height=504;
  const gl=layer.getContext('webgl2',{antialias:false,depth:false,powerPreference:'low-power'});
  if(!gl)return;
  const program=gl.createProgram()!;
  function attach(type:number,source:string){
    const shader=gl!.createShader(type)!;
    gl!.shaderSource(shader,source);
    gl!.compileShader(shader);
    if(!gl!.getShaderParameter(shader,gl!.COMPILE_STATUS)){
      console.warn(gl!.getShaderInfoLog(shader));return false;
    }
    gl!.attachShader(program,shader);gl!.deleteShader(shader);return true;
  }
  if(!attach(gl.VERTEX_SHADER,vertex)||!attach(gl.FRAGMENT_SHADER,fragment))return;
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  const uniform=(key:string)=>gl.getUniformLocation(program,key);
  const center=uniform('center'),size=uniform('size'),radius=uniform('radius');
  const clock=uniform('clock'),power=uniform('power'),tilt=uniform('tilt');
  function texture(key:string,index:number,wrap:number){
    gl!.activeTexture(gl!.TEXTURE0+index);
    gl!.bindTexture(gl!.TEXTURE_2D,gl!.createTexture());
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MIN_FILTER,gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_WRAP_S,wrap);
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_WRAP_T,wrap);
    gl!.uniform1i(uniform(key),index);
  }
  texture('noiseMap',1,gl.REPEAT);
  const roll=random(193);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>roll()*256));
  texture('sky',0,gl.CLAMP_TO_EDGE);
  return {
    upload(sky:HTMLCanvasElement,w:number,h:number){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sky);
      gl.uniform2f(size,w*2,h*2);
    },
    draw(c:Ink,x:number,y:number,r:number,t:number,strength:number,angle:number,detail:number){
      if(gl.isContextLost())return false;
      const unit=[72,48,32][detail],w=11*unit,h=7*unit;
      gl.viewport(0,0,w,h);
      gl.uniform2f(center,x,y);gl.uniform1f(radius,r);gl.uniform1f(clock,t);
      gl.uniform1f(power,strength);gl.uniform1f(tilt,angle);
      gl.drawArrays(gl.TRIANGLES,0,3);
      c.drawImage(layer,0,layer.height-h,w,h,x-5.5*r,y-3.5*r,11*r,7*r);
      return true;
    }
  };
}
