import {program,type GL} from '../tour/display';
import type {Sky} from './steer';
import {eddies,projection} from './blossom';
import {whorl} from './galaxy';
import {ink} from './pigment';

const vertex=ink+eddies+`
uniform vec2 screen;
uniform bool galaxy;
uniform float pixels;
out vec2 uv;
out vec3 radiance;
flat out float phase;
flat out float flare;
const vec2 corner[6]=vec2[6](vec2(-1.,-1.),vec2(-1.,1.),vec2(1.,-1.),
  vec2(1.,-1.),vec2(-1.,1.),vec2(1.,1.));
float random(inout uint seed){
  seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;
  return float(seed)/4294967296.;
}
void main(){
  int index=galaxy?gl_VertexID/6:gl_VertexID;
  uint seed=uint(index+13)*3006334199u;
  float i=float(index%6);
  float k=random(seed),z=random(seed),l=random(seed),v=random(seed),w=random(seed),h=random(seed);
  bool far=galaxy?index>=6:index>=21600;
  float radius=.492+.087*sin(7.912*i);
  float r=galaxy?radius:mix(.05,1.44,k);
  if(!galaxy&&index<8100)r=radius+(k+v+h-1.5)*.23;
  if(far)r=.58+.929*z;
  float t=min(r,1.);
  vec2 path=curve(t);
  float angle=path.x+tide(t,i)+(1.-bloom)*.831;
  float size=.539+1.994*pow(w,7.)+2.91*pow(v,121.);
  vec2 p=chart.xy+r*chart.zw*vec2(cos(angle),sin(angle));
  float drop=awaken(r)*smoothstep(.02,.38,bloom);
  phase=5.76*k+1.684*bloom;
  if(far)angle+=tau*h;
  if(!galaxy){
    angle+=(l+z+v-1.5)*(.193+path.y*.6);
    p=chart.xy+r*chart.zw*vec2(cos(angle),sin(angle));
    if(far){
      p=screen*vec2(k,h);
      size*=.719;
      drop*=.547;
    }
    radiance=mix(vec3(1.246,.653,.164),vec3(.854,.949,1.),h);
    radiance*=drop*(.438+.672*l);
    float px=size*(.47+.539*pixels/817.);
    flare=step(2.276,size);
    gl_PointSize=max(1.57,px*1.5)*(1.+1.543*flare);
  }else{
    if(far)p=chart.xy+r*chart.zw*vec2(cos(angle),sin(angle));
    uv=corner[gl_VertexID%6];
    float width=far?.026+.053*k:.096+.059*z;
    p+=rot(angle-.352)*(uv*vec2(1.,.424)*width);
    radiance=vec3(1.,.814,.579)*drop*(far?.596:1.);
    flare=-1.;
  }
  gl_Position=vec4((p/screen-.5)*vec2(2.,-2.),0.,1.);
}`;
const fragment=ink+whorl+`
in vec2 uv;
in vec3 radiance;
flat in float phase;
flat in float flare;
out vec4 pixel;
void main(){
  if(flare<0.){
    vec3 glow=whorl(uv,phase);
    pixel=vec4(glow/(1.312+.401*glow)*radiance,1.);
  }else{
    vec2 d=gl_PointCoord-.5;
    float r=dot(d,d);
    float star=exp(-(19.+131.*flare)*r)+flare*.267*exp(-11.*r);
    pixel=vec4(radiance*star,1.);
  }
}`;

export function firstStars(gl:GL){
  const shader=program(gl,vertex,fragment);
  const {at}=shader;
  const screen=at('screen'),chart=at('chart'),amount=at('bloom'),galaxy=at('galaxy'),pixels=at('pixels');
  shader.use();gl.uniform1i(at('stroke'),1);
  function paint(box:Sky,bloom:number){
    shader.use();
    const {w,h,unit}=box;
    const {x,y,rx,ry}=projection(box);
    gl.uniform2f(screen,w/unit,h/unit);
    gl.uniform4f(chart,x/unit,y/unit,rx/unit,ry/unit);
    gl.uniform1f(amount,bloom);
    gl.uniform1f(pixels,Math.min(gl.drawingBufferWidth,gl.drawingBufferHeight));
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.uniform1i(galaxy,1);
    gl.drawArrays(gl.TRIANGLES,0,18*6);
    gl.uniform1i(galaxy,0);
    gl.drawArrays(gl.POINTS,0,29400);
    gl.disable(gl.BLEND);
  }
  return {paint,dispose:shader.dispose};
}
