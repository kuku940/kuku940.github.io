import {shader,type GL,type Layer} from './gl';
import {lastBite} from './supper.mjs';

const vertex=`
uniform vec4 snack[3];
flat out float age;
out vec2 uv;
void main(){
  vec4 s=snack[gl_InstanceID];
  int i=gl_VertexID;
  uv=vec2(i==0||i==3||i==5?-1.:1.,i==0||i==1||i==3?-1.:1.);
  age=s.w;
  gl_Position=project(s.xyz+vec3(uv*1.14,0.));
}
`;
const fragment=`
in vec2 uv;
flat in float age;
out vec4 color;
const float eat=${lastBite};
float star(vec2 p){
  float t=abs(mod(atan(p.x,p.y)+.6283185,1.256637)-.6283185);
  vec2 a=vec2(0.,1.),b=vec2(.286,.394);
  vec2 d=vec2(sin(t),cos(t))*length(p)-a;
  vec2 v=b-a;
  return length(d-v*clamp(dot(v,d)/dot(v,v),0.,1.))*sign(d.y*v.x-d.x*v.y);
}
float heart(vec2 p){
  p.y-=.19*sqrt(abs(p.x))*2.9;
  return length(p*vec2(.94,1.21))-.815;
}
float pearl(vec2 p){
  vec2 s=abs(p);
  return exp(-57.*length(s))+.2*exp(-17.*length(s))+
    .87*max(0.,1.-min(s.x,s.y)*173.-max(s.x,s.y)*17.);
}
void main(){
  float r=length(uv);
  float burst=smoothstep(eat-.24,eat+.095,age);
  float release=clamp(age-eat+.192,0.,1.2);
  float flash=.5+.5*cos(age*10.);
  float size=(.133+.025*flash)*(.71+.37*smoothstep(0.,.19,age))*(1.-.44*smoothstep(.86,2.4,age));
  float angle=.29*sin(age*3.43)+age*.441;
  vec2 p=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*uv/size;
  float shape=star(p);
  vec3 gold=mix(vec3(1.,.51,.074),vec3(1.,1.,.76),smoothstep(-.84,.47,p.y));
  vec3 rose=vec3(1.,.192,.486);
  vec3 tint=mix(gold,rose,burst);
  vec2 lift=uv-vec2(.09*sin(7.*release)*release,release*.566);
  float love=heart(lift/(.117+.035*sin(9.*release)));
  float dist=mix(shape,love,burst);
  float fade=1.-smoothstep(eat+.55,eat+1.06,age);
  float aa=clamp(fwidth(dist),.022,.29);
  float core=1.-smoothstep(.017-aa,.049+aa,dist);
  float border=1.-smoothstep(.094-aa,.152+aa,dist);
  vec3 fill=mix(vec3(1.,.94,.72),tint,core);
  fill+=.46*exp(-29.*length(lift-vec2(-.04,.069)));
  float ring=abs(r-.64*(1.-exp(-3.5*age)));
  float wave=exp(-107.*ring)*(1.-smoothstep(.14,.75,age));
  float sparkle=0.;
  for(int i=0;i<9;i++){
    float n=float(i);
    float a=n*2.39996+age*.98;
    float reach=(.17+.068*cos(3.*n+.52*age)+release*(.43+.094*sin(n)));
    vec2 pad=reach*vec2(sin(a),cos(a))+vec2(0.,release*.21);
    sparkle+=pearl(uv-pad)*(.53+.44*cos(5.*age+3.1*n));
  }
  vec3 glow=mix(vec3(1.,.677,.16),vec3(1.,.247,.47),burst);
  glow*=.61*exp(-2.12*max(0.,dist))+.67*sparkle;
  glow+=vec3(.41,.71,1.)*.92*wave;
  color=vec4((border*fill+.89*glow)*fade,border*fade);
}
`;

export function mealLayer(gl:GL):Layer{
  const program=shader(gl,vertex,fragment);
  const snack=program.location('snack[0]');
  const data=new Float32Array(12);
  return {
    draw(scene){
      const treats=scene.treats;
      if(!treats?.length)return;
      const count=Math.min(treats.length,3);
      for(let i=0;i<count;i++){
        const s=treats[i];
        data.set([s.x,s.y,s.z,s.age],4*i);
      }
      program.use(scene);
      gl.uniform4fv(snack,data);
      gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);
      gl.depthMask(true);gl.disable(gl.BLEND);
    },
    dispose:program.dispose
  };
}
