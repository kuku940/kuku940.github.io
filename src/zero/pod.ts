import {ormolu} from './ormolu';
import {program,type GL} from '../tour/display';
import type {Moment} from './field';
import type {Sky} from './steer';
import {pod} from './frame.mjs';
import {leviathan} from './leviathan.mjs';
import {ink} from './pigment';
import {whorl} from './galaxy';

const vertex=`
layout(location=0) in vec3 point;
layout(location=1) in float kind;
layout(location=2) in vec3 normal;
uniform vec4 placement;
uniform float beat;
uniform float level;
uniform float heading;
out vec3 N;
out vec3 local;
out vec3 axis;
flat out float part;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 moving(vec3 p){
  bool flipper=kind==1.&&point.y<.072;
  float spine=flipper?max(p.x,.147):p.x;
  float force=1.-smoothstep(-.365,.213,spine);
  float phase=beat+6.21*spine;
  float fin=sin(.724*beat-1.038);
  if(flipper){
    float flex=smoothstep(.068,.241,abs(p.z));
    p.y+=.05*fin*flex;
    p.x-=.023*cos(beat)*flex;
  }
  if(kind==2.){
    float flap=cos(beat-1.58);
    p.y+=(p.x+.376)*flap*.24;
  }
  p.y+=.086*force*sin(phase);
  p.z+=.039*force*cos(phase*.874);
  p.yz=rot(.297+.11*sin(.717*beat)+.586*force)*p.yz;
  p.xz=rot(.068+.078*sin(beat*.264))*p.xz;
  p.xy=rot(heading)*p.xy;
  return p;
}
void main(){
  vec3 p=moving(point);
  vec3 a=normalize(cross(normal,abs(normal.x)<.97?vec3(1.,0.,0.):vec3(0.,1.,0.)));
  vec3 b=cross(normal,a);
  N=normalize(cross(moving(point+.001*a)-p,moving(point+.001*b)-p));
  part=kind;axis=normal;local=point;
  gl_Position=vec4(placement.xy+p.xy*placement.zw,.651-level*1.235-p.z*.267,1.);
}`;

const fragment=ink+whorl+`
in vec3 N;
in vec3 axis;
in vec3 local;
flat in float part;
uniform float beat;
uniform float level;
uniform float arrival;
uniform float id;
out vec4 pixel;
${ormolu}
vec3 ivory(vec3 n,vec2 p,float gate){
  float throat=axis.y+.05*axis.z;
  float phase=throat*47.+p.x*14.+3.48*sin(7.*p.x+3.*throat)+1.72*sin(26.*p.x+throat*1.3);
  float rib=.5+.5*sin(phase);
  float dark=sat(.46+.53*n.z);
  float silk=sat(-n.y*.68+.24*n.x+.18);
  vec3 cream=mix(vec3(.214,.317,.571),vec3(1.,.846,.609),silk);
  cream*=.694+.31*pow(rib,.69);
  cream+=vec3(.309,.257,.186)*pow(rib,6.)*dark;
  cream+=gilt*.763*exp(-107.*abs(gate));
  return cream;
}
vec3 midnight(vec2 p,vec3 n,float grain){
  vec2 v=p*vec2(1.461,3.927);
  vec2 q=v+.167*marble(v*.319);
  vec4 dye=ore(q);
  vec4 hair=ore(q*vec2(2.957,3.801));
  float filament=sat(.879*dye.r+.477*hair.g-.169);
  float cloud=exp(-8.*abs(filament-.536));
  float thread=exp(-128.*abs(filament-.628));
  vec3 dark=vec3(.012,.068,.199),lapis=vec3(.064,.356,.764);
  vec3 sea=mix(dark,lapis,sq(filament));
  sea+=vec3(.107,.423,.627)*cloud*(hair.r*.836+.13);
  sea+=gilt*thread*sq(hair.g)*1.92;
  float points=pow(grain,124.)*(1.+1.37*cloud);
  sea+=mix(frost,gilt,dye.a)*points;
  vec3 light=normalize(vec3(.321,.815,-.417));
  float gleam=sq(sat(.234+dot(light,n)));
  sea+=gleam*vec3(.319,.741,.946);
  return sea;
}
void main(){
  if(id>0.){pixel=vec4(id/255.,0.,0.,1.);return;}
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  float grain=fract(dust(gl_FragCoord.xy)+ore(gl_FragCoord.xy/512.).a);
  float rim=1.-sat(n.z);
  vec2 p=local.xy;
  float line=axis.y+.031+smoothstep(.19,.404,local.x)*.042;
  line+=.121*sin(p.x*22.41+1.68)-smoothstep(.375,.471,p.x)*.573;
  if(part>0.)p.y+=local.z*.48;
  vec3 skin=midnight(p,n,grain);
  if(part==0.){
    float mouth=smoothstep(-.249,.228,p.x);
    skin+=whorl((p-vec2(-.008,.064))*vec2(9.83,19.276),.234*beat)*vec3(.764,.517,.289);
    skin+=whorl((p-vec2(-.216,.029))*vec2(17.,38.),.178*beat)*vec3(.681,.471,.243);
    skin+=constellation(p)*vec3(.998,.816,.479);
    float cream=(1.-smoothstep(-.051,.064,line))*(1.-exp(-242.*sq(p.x-.102)-278.*sq(p.y+.036)));
    skin+=gilt*sq(grain)*exp(-84.*abs(line-.741))*1.26;
    skin+=vec3(.86,.524,.21)*pow(grain,39.)*smoothstep(.33,.61,line);
    skin=mix(skin,ivory(n,p,line),cream*mouth);
    skin*=1.-.746*exp(-72.*abs(line-.047))*smoothstep(.07,.37,p.x);
    skin+=gilt*1.36*exp(-88.*abs(line-.098))*smoothstep(.24,.45,p.x);
  }else if(part<3.){
    skin*=.582;
    skin+=vec3(.046,.116,.213);
    skin+=frost*.118*sin(35.*p.x+12.*p.y);
    skin=enamel(skin,p,part,grain,rim);
  }
  skin+=vec3(.373,.592,.727)*pow(rim,2.)*.484;
  skin+=mix(gilt,vec3(.942,.996,1.),smoothstep(-.24,.24,n.y))*pow(rim,4.87)*1.669;
  if(part==3.)skin=vec3(.236,.131,.109);
  if(part==4.)skin=vec3(.006,.017,.046);
  if(part==5.)skin=vec3(1.,.922,.613);
  float air=1.-level;
  vec3 tone=mix(skin,vec3(.306,.561,.761),.278*air);
  pixel=vec4(tone,arrival*(1.-air*.184));
}`;

function upload(gl:GL,detail:boolean){
  const {vertices,indices}=leviathan(detail);
  const object=gl.createVertexArray(),a=gl.createBuffer(),b=gl.createBuffer();
  gl.bindVertexArray(object);
  gl.bindBuffer(gl.ARRAY_BUFFER,a);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);
  gl.vertexAttribPointer(1,1,gl.FLOAT,false,28,12);
  gl.vertexAttribPointer(2,3,gl.FLOAT,false,28,16);
  for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
  gl.bindVertexArray(null);
  const count=indices.length;
  return {
    paint(){gl.bindVertexArray(object);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)},
    dispose(){gl.deleteVertexArray(object);gl.deleteBuffer(a);gl.deleteBuffer(b)}
  };
}

export function procession(gl:GL){
  const shader=program(gl,vertex,fragment);
  const {at}=shader;
  const placement=at('placement'),beat=at('beat'),level=at('level'),heading=at('heading'),arrival=at('arrival');
  const close=upload(gl,true),far=upload(gl,false),id=at('id');
  const radius=14,side=radius*2+1;
  let fb:WebGLFramebuffer|null=null;
  const buffers:WebGLRenderbuffer[]=[];
  const samples=new Uint8Array(side*side*4);
  function attach(slot:number,format:number){
    const layer=gl.createRenderbuffer();
    if(!layer)throw Error('No whale surface');
    buffers.push(layer);gl.bindRenderbuffer(gl.RENDERBUFFER,layer);
    gl.renderbufferStorage(gl.RENDERBUFFER,format,side,side);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,slot,gl.RENDERBUFFER,layer);
  }
  // Render only a fingertip-sized tile on a tap. The actual bent mesh
  // and depth test decide which animal is visible under the pointer.
  function pick(box:Sky,f:Moment,x:number,y:number){
    if(f.river<.27||f.u<.332||gl.isContextLost())return -1;
    const w=Math.round(box.w),h=Math.round(box.h);
    try{
      if(!fb){
        fb=gl.createFramebuffer();
        if(!fb)throw Error('No picking surface');
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        attach(gl.COLOR_ATTACHMENT0,gl.RGBA8);
        attach(gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT16);
        gl.bindRenderbuffer(gl.RENDERBUFFER,null);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('No whale depth');
      }else gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      gl.viewport(radius-Math.floor(x),radius+1+Math.floor(y)-h,w,h);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      paint(box,f,true);
      gl.readPixels(0,0,side,side,gl.RGBA,gl.UNSIGNED_BYTE,samples);
      let best=radius*radius+1,result=-1;
      for(let j=0,k=0;j<side;j++)for(let i=0;i<side;i++,k+=4){
        const d=(i-radius)**2+(j-radius)**2;
        if(d>=best||!samples[k]||samples[k]>6)continue;
        best=d;result=samples[k]-1;
      }
      return result;
    }finally{
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    }
  }
  function paint(box:Sky,f:Moment,identify=false){
    if(!f.river)return;
    const {w,h}=box;
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    shader.use();
    for(const whale of pod(box,f.u)){
      const {x,y,width,angle,depth}=whale;
      gl.uniform4f(placement,2*x/w-1,1-2*y/h,2*width/w,2*width/h);
      gl.uniform1f(heading,angle);gl.uniform1f(beat,whale.beat);
      gl.uniform1f(id,identify?whale.id+1:0);
      gl.uniform1f(level,depth);gl.uniform1f(arrival,f.river);
      (depth===1?close:far).paint();
    }
    gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  }
  function dispose(){
    close.dispose();far.dispose();shader.dispose();
    for(const layer of buffers)gl.deleteRenderbuffer(layer);
    gl.deleteFramebuffer(fb);
  }
  return {paint,pick,dispose};
}
