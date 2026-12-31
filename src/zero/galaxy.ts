import {program,type GL} from '../tour/display';
import type {Sky} from './steer';
import type {Moment} from './field';
import {current} from './river';
import {ink} from './pigment';

export const whorl=`
vec3 whorl(vec2 p,float phase){
  float r=length(p),a=atan(p.y,p.x+.00001);
  vec2 spun=rot(phase+3.241*log(.19+r))*p;
  vec4 feather=ore(spun*.421+vec2(.19,.613));
  float angle=a+phase+3.241*log(.19+r)+.78*(feather.r-.5);
  float arm=pow(.5+.5*cos(2.*angle),4.);
  float veins=pow(.5+.5*cos(angle*4.+.72),5.);
  float core=exp(-19.*r);
  float hot=exp(-9.6*r);
  float cloud=exp(-2.789*r);
  float dots=pow(sat(.133+feather.a),13.);
  float flare=.523+feather.g+.517*feather.r+.195*feather.b;
  vec3 haze=vec3(.349,.459,.882)*cloud*(.563+.74*flare);
  vec3 starlight=mix(vec3(.721,.593,1.),vec3(1.,.681,.387),1.-smoothstep(.09,.479,r));
  vec3 spiral=starlight*cloud*(arm*1.867+veins*.427)*sq(flare);
  spiral+=cloud*(1.029+arm)*dots*vec3(1.,.872,.63);
  vec3 heart=vec3(1.,.621,.215)*hot*1.657+vec3(1.,.908,.713)*core*4.81;
  return (heart+spiral+haze)*(1.-smoothstep(.68,1.,r));
}
`;

const vertex=`
uniform vec2 screen;
uniform vec4 lens;
uniform float roll;
uniform float flow;
uniform float strength;
out vec2 uv;
flat out float phase;
flat out float alpha;
${current}
const vec2 corner[6]=vec2[6](vec2(-1.,-1.),vec2(-1.,1.),vec2(1.,-1.),
  vec2(1.,-1.),vec2(-1.,1.),vec2(1.,1.));
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  float i=float(gl_VertexID/6);
  float k=fract(i*.6173),z=fract(i*1.41847);
  uv=corner[gl_VertexID%6];
  float v=fract((i+.93+.137*sin(i*73.9))*.125+(flow-.552)*(.281+.026*z))*1.028;
  float y=v-.054;
  float x=(bend(y,flow)+(.138*sin(1.976*i)-.188*cos(v*12.+flow*4.16))*spread(y))*lens.z;
  vec2 p=lens.xy+vec2(x,v*screen.y+tan(roll)*x);
  float radius=.074+.049*z*z;
  float tilt=-.481-.251*(k-.5);
  alpha=.694*strength*smoothstep(.037,.098,v)*(1.-smoothstep(.899,1.018,v));
  if(i>7.5){
    p=screen*vec2(.5+(.331+.161*k)*sign(.5-k),.177+.819*z);
    p.y-=(flow-.54)*(.326+.082*k);
    alpha=strength*(.199+.285*k);
    radius*=.434+.384*k;
    tilt+=.281*k;
  }
  phase=13.24*i+flow*(3.6+z*2.);
  vec2 q=p+turn(tilt)*(uv*radius*vec2(1.,.389+.153*k));
  gl_Position=vec4((q/screen-.5)*vec2(2.,-2.),0.,1.);
}`;
const fragment=ink+whorl+`
in vec2 uv;
flat in float phase;
flat in float alpha;
out vec4 pixel;
void main(){
  vec3 glow=whorl(uv,phase);
  pixel=vec4(vec3(1.,.85,.654)*glow/(1.273+.59*glow)*alpha,1.);
}`;

export function galaxy(gl:GL){
  const shader=program(gl,vertex,fragment);
  const {at}=shader;
  const screen=at('screen'),lens=at('lens'),roll=at('roll'),flow=at('flow'),strength=at('strength');
  function paint({w,h,unit}:Sky,f:Moment){
    if(f.river===0)return;
    shader.use();
    const {ring:r}=f;
    gl.uniform2f(screen,w/unit,h/unit);
    gl.uniform4f(lens,r.x/unit,r.y/unit,r.width/unit,r.height/unit);
    gl.uniform1f(roll,r.roll);
    gl.uniform1f(flow,f.u);
    gl.uniform1f(strength,f.river);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArrays(gl.TRIANGLES,0,6*16);
    gl.disable(gl.BLEND);
  }
  return {paint,dispose:shader.dispose};
}
