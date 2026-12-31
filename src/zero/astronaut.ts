import {silk} from "./silk";
import {program,type GL,type Mesh} from '../tour/display';
import type {Sky} from './steer';
import type {Moment} from './field';
import {pose} from './pose.mjs';
import {suit} from './suit.mjs';
import {ink} from './pigment';

const vertex=`
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 color;
uniform vec4 scale;
uniform mat3 axis;
uniform vec3 joint;
out vec3 local;
out vec3 world;
out vec3 N;
out vec3 dye;
flat out float material;
void main(){
  local=point;world=axis*point+joint;
  N=axis*normal;dye=color.rgb;material=color.a;
  gl_Position=vec4(scale.xy+world.xy*scale.zw,-world.z*.009,1.);
}`;
const fragment=ink+`
in vec3 local;
in vec3 world;
in vec3 N;
in vec3 dye;
flat in float material;
uniform bool glass;
uniform vec3 sun;
uniform float blue;
out vec4 pixel;
void main(){
  vec3 n=normalize(N);
  float rim=1.-sat(n.z);
  float light=dot(sun,n);
  float grain=dust(gl_FragCoord.xy);
  vec3 key=mix(vec3(1.,.742,.393),vec3(.752,.953,1.),blue*.621);
  vec3 view=vec3(0.,0.,1.);
  if(glass){
    vec3 shine=normalize(vec3(.767*sun.xy,.477));
    float hot=pow(sat(dot(n,shine)),157.);
    float ray=pow(sat(dot(n,shine)),37.);
    float plane=abs(n.y-.49+n.x*.26);
    float arc=smoothstep(.463,.861,rim);
    float glint=pow(sat(dot(n,normalize(vec3(-sun.x,.173,.28)))),73.);
    vec3 skin=mix(vec3(.072,.152,.255),key,.23+.76*sat(light*1.56));
    float edge=smoothstep(.494,.821,rim);
    float ring=exp(-79.*abs(n.z-.288));
    float mirror=exp(-4.8*plane)*(.07+rim*.09);
    float alpha=.043+.064*rim+edge*.871+glint*.443+.63*ring+hot+ray*.49+mirror;
    vec3 color=skin+.466*vec3(.372,.694,1.)*glint;
    color+=key*(.431*arc+.56*ring+.447*ray+hot);
    pixel=vec4(color,min(1.,alpha));return;
  }
  float sparkle=pow(sat(dot(n,normalize(view+sun))),32.);
  float ao=.957-.379*exp(-.008*dot(world-vec3(0.,-3.,9.),world-vec3(0.,-3.,9.)));
  float wall=.901+.109*grain;
  vec3 ink=dye;
  float metal=step(.5,material)*(1.-step(1.5,material));
  float silk=step(1.5,material)*(1.-step(2.5,material));
  float fuzz=step(2.5,material);
  if(fuzz>.5){
    vec2 q=.097*local.xy;
    q.x+=.053*sin(7.*q.y+3.*q.x);
    vec4 nap=ore(q*vec2(.738,.132));
    float curl=pow(abs(sin(local.x*.464-.128*abs(local.y)+.9*nap.r)),7.);
    ink=mix(ink,vec3(.562,.237,.078),.857*curl*smoothstep(-4.,5.,local.y));
    wall*=.739+nap.r*.465+nap.g*.236;
    ao*=.62+.33*smoothstep(-10.,5.,local.y);
  }
  float warm=sat(.31+.88*light);
  vec3 base=vec3(.484,.419,.386)+n.y*.13+blue*vec3(.014,.115,.219);
  vec3 diffuse=base+key*(1.417*warm);
  vec3 paint=wall*ink*diffuse*ao;
  vec3 sheen=vec3(0.);
  if(metal>.5){
    float band=abs(n.x-.348*n.z);
    float stripe=exp(-7.*band)+.32*exp(-64.*abs(band-.238));
    paint=ink*(.28+stripe*.877+1.12*warm);
    sheen+=key*(stripe*.37+.893*sparkle);
  }
  float glow=pow(rim,2.46)*(.283+.984*sat(light*1.73));
  sheen+=key*(glow+.195*sparkle)*(1.-.45*silk);
  sheen+=vec3(.174,.387,.591)*blue*rim*rim;
  pixel=vec4(paint+sheen,1.);
}`;

function upload(gl:GL,data:Mesh){
  const vertex=gl.createBuffer(),index=gl.createBuffer(),object=gl.createVertexArray();
  gl.bindVertexArray(object);
  gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
  for(let i=0;i<3;i++){
    gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,12*i);
    gl.enableVertexAttribArray(i);
  }
  gl.bindVertexArray(null);
  const count=data.indices.length;
  function draw(){
    gl.bindVertexArray(object);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  }
  function dispose(){
    gl.deleteVertexArray(object);gl.deleteBuffer(vertex);gl.deleteBuffer(index);
  }
  return {draw,dispose};
}

export function astronaut(gl:GL){
  const shader=program(gl,vertex,fragment);
  const {at}=shader,scale=at('scale'),axis=at('axis'),joint=at('joint'),glass=at('glass');
  const sun=at('sun'),blue=at('blue');
  const cloth=silk(gl);
  const parts=suit();
  const models=Object.fromEntries(Object.entries(parts).map(([k,m])=>[k,upload(gl,m)]));
  function draw(key:string,part:{axes:number[][];pivot:number[]}){
    gl.uniformMatrix3fv(axis,false,part.axes.flat());
    gl.uniform3fv(joint,part.pivot);models[key].draw();
  }
  function paint(box:Sky,f:Moment){
    const q=pose(box,f);
    cloth.paint(box,f,q.knot);
    const {w,h}=box;
    gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);
    shader.use();
    gl.uniform4f(scale,2*q.x/w-1,1-2*q.y/h,2*q.size/w,2*q.size/h);
    const dir=[.712*q.lean,.616,-.481];
    gl.uniform3fv(sun,dir.map(v=>v/Math.hypot(...dir)));
    gl.uniform1f(blue,f.river);
    gl.uniform1i(glass,0);
    draw('torso',q.torso);draw('head',q.head);
    draw('sleeve',q.right);draw('sleeve',q.left);
    for(const leg of q.legs)draw('leg',leg);
    gl.uniform1i(glass,1);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    draw('helmet',q.head);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);
    return q;
  }
  function dispose(){
    for(const m of Object.values(models))m.dispose();
    shader.dispose();cloth.dispose();
  }
  return {paint,dispose};
}
