import {program,type GL} from '../tour/display';
import {ink} from './pigment';
import {mix} from './time.mjs';
import type {Sky} from './steer';
import type {Moment} from './field';

const vertex=`
uniform vec2 viewport;
uniform vec2 neck;
uniform vec2 hem;
uniform float progress;
uniform float drop;
uniform float height;
out vec3 thread;
out vec2 uv;

// Two travelling waves move at different speeds along twisted silk.
// Their phase is locked to the dial, so even the folds can run backwards.
vec3 weave(float t,float w){
  float stretch=smoothstep(0.,.24,t);
  float pulse=15.31*t-31.72*progress;
  float loop=9.83*t-18.64*progress;
  vec2 tangent=normalize(hem-neck);
  vec2 up=vec2(-tangent.y,tangent.x);
  vec2 p=mix(neck,hem,t);
  p.y+=(1.-drop)*height*.142*sin(t*3.91);
  p.x-=drop*height*(.389*sin(3.142*pow(t,.542)));
  p.y-=drop*height*.427*sin(3.142*t)*(1.-t);
  float lift=.103*sin(pulse-.913)+.027*sin(loop+.724);
  lift+=.177*exp(-45.*(t-.823)*(t-.823))*(1.-drop);
  float warp=.115*cos(pulse-.475)+.057*cos(loop+.432);
  p+=height*stretch*(tangent*warp*t*t+up*lift);
  float width=height*(.053+.136*t+.169*t*t);
  float phase=.176+.998*sin(.657*pulse)+.317*sin(.37*loop);
  float d=(.126*sin(5.12*w+loop)+.193*sin(loop))*(.37+t)+.28*w*w;
  vec2 stack=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*vec2(w,d);
  float z=.326*sin(loop-1.3)*height*stretch+width*stack.y;
  p+=width*(up*stack.x+tangent*(.207*w*cos(pulse-.35)+.092*sin(3.*w-loop)));
  return vec3(p,z/height);
}
void main(){
  float t=float(gl_VertexID/17)/268.;
  float w=float(gl_VertexID%17)*.125-1.;
  vec3 p=weave(t,w);
  gl_Position=vec4((p.xy/viewport-.5)*vec2(2.,-2.),-p.z*.647,1.);
  thread=vec3(p.xy/height,p.z);uv=vec2(t,w);
}`;
const fragment=ink+`
in vec3 thread;
in vec2 uv;
uniform float progress;
out vec4 pixel;
void main(){
  vec3 n=normalize(cross(dFdx(thread),dFdy(thread)));
  if(n.z<0.)n=-n;
  vec2 p=vec2(uv.x-.15*progress,uv.y);
  float sheen=pow(abs(dot(n,normalize(vec3(.42,-.791,.552)))),8.);
  float iridescent=pow(1.-abs(n.z),1.54);
  vec4 dye=ore(p*vec2(.39,.683));
  float braid=ore(p*vec2(.73,2.58)).r;
  float rim=pow(abs(uv.y),29.);
  vec3 dark=vec3(.153,.006,.013),red=vec3(.832,.087,.037);
  float facing=.219+.451*sat(n.x*.47-n.y*.677)+.28*n.z;
  float exposure=facing+.373*thread.z+.479*(dye.r-.5)+.289*(braid-.5);
  vec3 silk=mix(dark,red,sat(exposure-.143));
  silk+=vec3(.598,.096,.018)*sheen+vec3(.417,.108,.026)*iridescent;
  silk+=vec3(.711,.215,.054)*rim*(.463+.71*exposure);
  pixel=vec4(silk,1.);
}`;

export function silk(gl:GL){
  const shader=program(gl,vertex,fragment);
  const {at}=shader;
  const viewport=at('viewport'),neck=at('neck'),hem=at('hem'),progress=at('progress');
  const drop=at('drop'),height=at('height');
  const object=gl.createVertexArray(),index=gl.createBuffer();
  const indices=[];
  for(let i=0;i<268;i++)for(let j=0;j<16;j++){
    const a=i*17+j;
    indices.push(a,a+17,a+1,a+1,a+17,a+18);
  }
  gl.bindVertexArray(object);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  function paint(box:Sky,f:Moment,knot:number[]){
    const {w,h,m}=box;
    const endX=m(-.31*w,-.077*w);
    const endY=knot[1]-m(.026,.199)*h;
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
    shader.use();
    gl.uniform2f(viewport,w,h);
    gl.uniform2fv(neck,knot);
    gl.uniform2f(hem,mix(endX,m(.083*w,-.09*w),f.river),mix(endY,1.093*h,f.river));
    gl.uniform1f(progress,f.u);
    gl.uniform1f(drop,f.river);
    gl.uniform1f(height,f.scale*(1+f.river*.984));
    gl.bindVertexArray(object);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
  }
  function dispose(){shader.dispose();gl.deleteBuffer(index);gl.deleteVertexArray(object)}
  return {paint,dispose};
}
