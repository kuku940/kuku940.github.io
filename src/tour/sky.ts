import {program,type GL,type View} from './display';
import {horizon} from './horizon';

const vertex=`
out vec2 uv;
void main(){
  vec2 a=vec2(float(gl_VertexID&2),float((gl_VertexID<<1)&2));
  gl_Position=vec4(a*2.-1.,0.,1.);
  uv=vec2(a.x,1.-a.y);
}`;
const fragment=`
uniform sampler2D twilight;
uniform vec4 shift;
uniform float ratio;
in vec2 uv;
out vec4 pixel;
vec3 ice(vec2 p){
  vec2 cell=floor(p);
  vec3 noise=fract(vec3(cell.xyx)*vec3(.1531,.1359,.1527));
  noise+=dot(noise,noise.yzx+12.29);
  noise=fract((noise.xxy+noise.yzz)*noise.zyx);
  vec2 point=abs(fract(p)-.13-noise.xy*.74);
  float k=.5+.5*cos(shift.z*(1.4+noise.z)+noise.x*39.);
  float d=length(point);
  float bright=smoothstep(.73,.87,noise.z)*k*k;
  float tooth=smoothstep(0.,.09,.09-d-3.4*min(point.x,point.y));
  return vec3(.63,.9,1.)*bright*(tooth+max(0.,.24-1.6*d));
}
void main(){
  vec2 sampleAt=(uv-.5)*shift.w+.5+shift.xy;
  vec3 rgb=texture(twilight,sampleAt).rgb;
  vec2 p=(uv+shift.xy*1.8)*vec2(ratio,1.)*15.;
  rgb+=ice(p)*(1.-smoothstep(.56,.79,sampleAt.y));
  pixel=vec4(rgb,1.);
}`;

// A single, resolution-bounded sky per orientation. Small viewport changes
// (including the phone's address bar) move the camera without repainting it.
export function sky(gl:GL){
  const shader=program(gl,vertex,fragment),texture=gl.createTexture();
  const shift=shader.at('shift'),ratio=shader.at('ratio');
  const type=gl.TEXTURE_2D;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(type,texture);
  gl.texParameteri(type,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(type,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(type,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  let frame=0;
  function paint(view:View,time:number){
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(type,texture);
    const aspect=view.w/view.h;
    const key=aspect<.8?.63:aspect<1.35?1.06:aspect<1.97?1.68:2.24;
    if(frame!==key){
      const image=horizon(key);
      gl.texImage2D(type,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      image.width=1;
      frame=key;
    }
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
    shader.use();gl.bindVertexArray(null);
    gl.uniform1f(ratio,aspect);
    const x=Math.sin(view.heading)*.023+Math.tanh(view.target[0]*.1)*.009;
    const y=Math.min(.026,Math.max(-.026,(view.tilt-.45)*.125));
    gl.uniform4f(shift,x,y,time,.936);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return {paint,dispose(){gl.deleteTexture(texture);shader.dispose()}};
}
