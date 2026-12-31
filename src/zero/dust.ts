import {current} from './river';
import {program,type GL} from '../tour/display';
import type {Sky} from './steer';
import type {Moment} from './field';

const vertex=`
uniform vec2 screen;
uniform vec4 lens;
uniform float roll;
uniform vec4 timeflow;
uniform float grain;
out vec3 light;
out float halo;
out float crosslight;
${current}
float random(inout uint seed){
  seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;
  return float(seed)/4294967296.;
}
const float tau=6.28318531;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  uint seed=uint(gl_VertexID+1)*2147483659u+716381357u;
  seed*=2246822519u;
  float k=random(seed),v=random(seed),w=random(seed),l=random(seed);
  float z=random(seed),r=random(seed),s=random(seed);
  float u=timeflow.x;
  vec2 p;
  float size=.53+2.3*pow(l,11.);
  float alpha=.49+.51*s;
  light=mix(vec3(1.,.646,.286),vec3(.622,.834,1.),smoothstep(.52,.71,w));
  crosslight=0.;
  if(gl_VertexID<7800){
    // Far stars are occluded by the horizon. Only nearby dust crosses it.
    p=(vec2(k,v)-.5)*(screen+.54)+screen*.5;
    p+=vec2(-.14,.291)*(u-.3)*(.185+z);
    vec2 d=rot(-roll)*(p-lens.xy);
    p+=.038*(p-lens.xy)/(.35+dot(d,d));
    alpha*=smoothstep(.973,1.,length((rot(-roll)*(p-lens.xy))/lens.zw));
    alpha*=.51+.217*sin(38.*z*u+24.*w);
    alpha*=1.+.47*timeflow.z;
    size+=.55*z;
  }else if(gl_VertexID<12200){
    float a=k*tau-u*(4.8+1.41*z);
    float gap=.011+.271*pow(v,2.46);
    vec2 picked=vec2(cos(a),sin(a))*(1.+gap);
    p=lens.xy+rot(roll)*(picked*lens.zw);
    alpha*=(.542-.281*sin(a))*(1.-.58*v);
    light=mix(vec3(.932,.391,.083),vec3(1.,.879,.496),z);
  }else if(gl_VertexID<19600){
    float x=7.84*(fract(k-u*(.746+.14*z))-.5);
    float offset=(v+w+r-1.5)*.14;
    float y=.47*exp(-.161*x*x)-.098-.068*x+offset+.048;
    p=lens.xy+rot(roll)*(vec2(x,y)*lens.zw);
    light=mix(vec3(1.,.476,.138),vec3(1.,.942,.657),z);
    alpha*=1.-timeflow.y;
    size+=.498*z;
  }else{
    float v=fract(k+u*(.78+.471*z)) * 1.62-.163;
    float y=v-.054;
    float band=v*12.+u*4.16;
    float channel=(r+w+s-1.5);
    float width=step(.379,l)*.537+.332;
    float gap=channel*width-.188*cos(band);
    gap+=.18*(l-.5)*sin(17.*v-u*4.);
    float axis=bend(y,u)+gap*spread(y);
    float x=axis*lens.z;
    p=lens.xy+vec2(x,v*screen.y+tan(roll)*x);
    light=mix(vec3(.419,.749,1.),vec3(1.582,.851,.249),smoothstep(.164,.512,l));
    light=mix(light,vec3(1.,.92,.79),smoothstep(.821,1.,r));
    float gate=smoothstep(-.17,.094,3.4*(u-.254)-v);
    float edge=smoothstep(.005,.126,v);
    alpha=(.357+.897*s)*gate*edge*timeflow.z;
    size=.521+1.646*r*r+.467*z+4.236*pow(l,124.);
    crosslight=smoothstep(4.62,5.6,size);
    alpha*=.782+.334*sin(k*32.+u*(8.+z*24.));
  }
  gl_Position=vec4((p/screen-.5)*vec2(2.,-2.),0.,1.);
  float px=size*(.581+.476*grain/850.);
  halo=step(2.54,size);
  light*=alpha*min(1.,px*.826)*(1.-timeflow.w);
  gl_PointSize=max(1.49,px*1.52)*(1.+halo*1.48);
}`;
const fragment=`
in vec3 light;
in float halo;
in float crosslight;
out vec4 pixel;
void main(){
  vec2 d=gl_PointCoord-.5;
  float r=dot(d,d);
  float star=exp(-(19.+138.*halo)*r)+halo*.196*exp(-12.*r);
  star+=crosslight*(exp(-48.*abs(d.x*d.y)*71.)*.657+.23)*exp(-17.*r);
  pixel=vec4(light*star,1.);
}`;

export function dust(gl:GL){
  const shader=program(gl,vertex,fragment);
  const {at}=shader;
  const screen=at('screen'),lens=at('lens'),roll=at('roll'),timeflow=at('timeflow'),grain=at('grain');
  function paint({unit,w,h}:Sky,f:Moment){
    if(f.vanish===1)return;
    const {ring:r}=f;
    shader.use();
    gl.uniform2f(screen,w/unit,h/unit);
    gl.uniform4f(lens,r.x/unit,r.y/unit,r.width/unit,r.height/unit);
    gl.uniform1f(roll,r.roll);
    gl.uniform4f(timeflow,f.u,f.turn,f.river,f.vanish);
    gl.uniform1f(grain,Math.min(gl.drawingBufferWidth,gl.drawingBufferHeight));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArrays(gl.POINTS,0,f.turn===1?12200:19600);
    if(f.river>0)gl.drawArrays(gl.POINTS,19600,29400);
    gl.disable(gl.BLEND);
  }
  return {paint,dispose:shader.dispose};
}
