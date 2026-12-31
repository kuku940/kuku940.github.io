import type {GL} from '../tour/display';
import type {Sky} from './steer';
import {design} from './gesture.mjs';

export type Galaxy=ReturnType<typeof design>;
export function projection({w,h,m,seed}:Sky){
  return {x:seed[0],y:seed[1],rx:w*m(.475,.512),ry:h*m(.443,.441)};
}

export function pathTexture(gl:GL){
  const texture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  const path=new Float32Array(257*2);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,257,1,0,gl.RG,gl.FLOAT,null);
  gl.activeTexture(gl.TEXTURE0);
  let last:Galaxy|undefined;
  function write(drawing:Galaxy){
    if(last===drawing)return;
    last=drawing;
    for(let i=0;i<=256;i++)path.set(drawing.curve(i/256),i*2);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,257,1,gl.RG,gl.FLOAT,path);
    gl.activeTexture(gl.TEXTURE0);
  }
  return {write,dispose:()=>gl.deleteTexture(texture)};
}

export const eddies=`
uniform highp sampler2D stroke;
uniform vec4 chart;
uniform float bloom;
const float tau=6.28318531;
vec2 curve(float t){
  float s=sat(t)*256.;
  int i=min(int(s),255);
  vec2 a=texelFetch(stroke,ivec2(i,0),0).rg;
  vec2 b=texelFetch(stroke,ivec2(i+1,0),0).rg;
  return mix(a,b,s-float(i));
}
float tide(float t,float i){
  return i*tau/6.+.157*sin(7.*t+i*.82)*sin(i*1.21);
}
float awaken(float r){
  return 1.-smoothstep(max(.001,bloom*1.56-.29),.013+bloom*1.75,r);
}
`;

export const petals=eddies+`
vec3 plume(float i,float angle,float progress,float r,float a,float size,float grain){
  float theta=a+tide(progress,i);
  float side=atan(sin(angle-theta),cos(angle-theta));
  float width=.282+.389*size+.066*sin(8.28*r+4.62*i);
  float s=side/width;
  float split=sin(i*13.253+8.22*progress)*.163;
  s+=.094*sin(16.*r+4.69*i)+split;
  float along=r+(1.-bloom)*.37;
  vec2 k=vec2(along*.584+i*.376,s*.116);
  vec2 w=k+.139*marble(k*.427);
  vec2 q=k+.061*marble(w*.681);
  vec4 cloud=ore(q*vec2(1.619,2.61));
  vec4 hair=ore(q*vec2(2.69,7.34));
  vec4 grainy=ore(q*vec2(3.798,13.87));
  float swirl=(q.y-k.y)*8.7+.053*(cloud.r-.5);
  float raw=abs(side/width);
  float fringe=1.-smoothstep(.818,1.48,raw);
  float dist=abs(s+swirl);
  float run=smoothstep(.076,.873,r);
  float limit=1.-smoothstep(.322,1.136,dist);
  float center=exp(-4.414*dist);
  float edge=exp(-77.*abs(dist-.731))+.39*exp(-32.*abs(dist-.68));
  float feather=exp(-54.*abs(dist-.547-.09*hair.g));
  float line=.287*cloud.r+.237*hair.r+.286*hair.g+.19*grainy.g;
  float glow=exp(-6.84*abs(line-.681));
  float silk=pow(sat(.237+line),3.);
  float streak=exp(-167.38*abs(.672-line));
  float dust=pow(grain,48.)*1.82;
  float heat=smoothstep(-.784,.773,-sin(theta+.081)+.321*sin(i*3.12));
  vec3 red=mix(vec3(.246,.031,.134),vec3(.976,.109,.027),sat(glow+center));
  vec3 blue=mix(vec3(.041,.102,.313),vec3(.041,.637,.812),sat(silk*.845+edge));
  vec3 hue=mix(blue,red,heat);
  vec3 inner=mix(vec3(1.,.474,.163),vec3(.428,.222,.534),smoothstep(.034,.413,r));
  vec3 dye=mix(inner,hue,run);
  float glitter=ore(q*vec2(.9,21.)).r;
  float intensity=silk*.632+glow*.582+streak*.671+center*.512+dust;
  float warm=smoothstep(.266,.793,grainy.r);
  float veins=exp(-78.*abs(grainy.r-.71))*silk;
  float fold=exp(-22.*abs(dist-.563))*.434+.42*exp(-16.*abs(dist-.76));
  vec3 arm=dye*(.241+intensity)*limit*1.121;
  vec3 lace=mix(gilt,mix(vec3(.566,.839,1.),vec3(1.,.557,.217),heat),run);
  arm+=lace*(edge+fold*.539)*(1.+glitter)*.92;
  arm+=mix(gilt,lace,run)*feather*.855;
  arm+=gilt*(veins+.251*warm*hair.r)*limit;
  arm+=mix(frost,gilt,heat)*sq(silk)*(.29+center)*limit;
  arm+=dye*exp(-1.743*dist)*.286;
  arm*=.742+.386*grainy.b;
  arm*=fringe*(1.-smoothstep(.944,1.624,r));
  arm+=gilt*edge*fringe*(.693+.763*silk)*exp(-1.166*r);
  arm+=vec3(.294,.149,.216)*limit*sq(glow)*fringe;
  arm+=gilt*exp(-4.5*r)*pow(max(0.,1.-dist),2.21)*2.36*fringe;
  return arm*(1.-smoothstep(.62,.853,abs(side)));
}
vec3 flower(vec2 delta,float grain){
  vec2 p=delta/chart.zw;
  float r=length(p);
  float angle=atan(p.y,p.x+.000001);
  float gate=awaken(r)*smoothstep(.0,.237,bloom);
  float progress=min(1.,r);
  vec2 path=curve(progress);
  float a=path.x+(1.-bloom)*.831;
  float slot=(angle-a)*6./tau;
  float i=mod(floor(slot+.5),6.);
  vec3 arm=plume(i,angle,progress,r,a,path.y,grain);
  float offset=fract(slot+.5)-.5;
  if(abs(offset)>.094){
    float j=mod(i+sign(offset),6.);
    arm+=plume(j,angle,progress,r,a,path.y,grain);
  }
  vec3 light=gilt*(.063/(.021+r)*exp(-r*2.7)+2.39*exp(-245.*abs(p.y)-3.1*r));
  return (arm+light)*gate;
}
`;
