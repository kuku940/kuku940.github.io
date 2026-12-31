import {solid} from './solid';
import {jellyfish,bloom} from './medusa.mjs';
import type {GL,Layer} from './gl';

const vertex=`
uniform vec4 centers[${bloom.length}];
uniform vec2 phase[${bloom.length}];
out vec3 pos;
out vec3 world;
out vec3 N;
flat out int id;
flat out int kind;
flat out float strength;
void main(){
  id=int(material);
  vec4 spot=centers[gl_InstanceID];
  vec2 wave=phase[gl_InstanceID];
  kind=int(wave.y);
  float offset=wave.x;
  float beat=time*(1.73+.12*offset)+offset;
  float thrust=pow(.5+.5*sin(beat),2.);
  float pulse=1.-.276*thrust;
  vec3 p=position;
  pos=p;
  if(id<=1){
    p.xz*=pulse;
    p.y*=1.+.16*thrust;
  }else if(id==2||id==4){
    float t=max(0.,-.13-p.y);
    float carry=1.-.276*pow(.5+.5*sin(beat-t*1.94),2.);
    p.xz*=carry;
    p.x+=.213*t*sin(beat*.49-t*1.93)+.053*t*cos(beat-t*4.+p.z);
    p.z+=.24*t*cos(beat*.62-t*1.51);
  }
  float tilt=.156*sin(time*.73+offset);
  p.xy=turn(tilt)*p.xy;
  N=normal;
  N.xy=turn(tilt)*N.xy;
  float scale=1.-spot.z/eyeZ;
  float glide=time*.234+offset;
  vec2 center=spot.xy+vec2(.096*cos(glide),.143*sin(glide)+.039*sin(beat-1.4));
  center.y-=.36*(1.-deep);
  vec3 base=vec3(center*windowBox.xy*scale,spot.z);
  world=base+p*spot.w*min(windowBox.y,1.43*windowBox.x)*scale;
  strength=deep*(.76+.24*thrust)*(.87+.045*spot.z);
  gl_Position=project(world);
}
`;
const fragment=`
in vec3 pos;
in vec3 world;
in vec3 N;
flat in int id;
flat in int kind;
flat in float strength;
out vec4 color;
void main(){
  vec3 normal=normalize(N);
  vec3 eye=normalize(vec3(windowBox.zw,eyeZ)-world);
  float rim=pow(max(0.,1.-abs(dot(eye,normal))),2.);
  vec3 plum=vec3(.55,.137,.979);
  vec3 b=kind==0?vec3(.082,.78,1.):kind==1?vec3(.99,.175,.527):vec3(.257,.461,1.);
  vec3 c=kind==0?vec3(.278,1.,.887):kind==1?vec3(1.,.657,.34):vec3(.969,.471,1.);
  float e=.052;
  vec3 tint=b;
  if(id==0){
    float a=atan(pos.z,pos.x);
    float line=pow(.5+.5*cos(a*12.+.391*sin(7.*pos.y)),13.);
    float seeds=pow(.5+.5*cos(24.*a),6.)*exp(-179.*(pos.y-.056)*(pos.y-.056));
    float edge=1.-smoothstep(-.117,.182,pos.y);
    float flash=sin(7.*pos.y+2.*time);
    tint=mix(plum,b,.571+.37*flash);
    tint=mix(tint,c,.176+rim*.75);
    tint+=vec3(.7,.82,1.)*(.91*seeds+.56*rim);
    e+=.17+.52*rim+.136*line+.116*edge+.132*flash;
  }else if(id==1){
    tint=c+.26;e=.361+rim*.26;
  }else if(id==2){
    tint=mix(plum,c,.54+.24*cos(time+6.*pos.y));
    e=.11+.26*rim;
  }else if(id==3){
    tint=c+.23;e=.37;
  }else{
    tint=mix(b,c,.55+.31*cos(time*2.+pos.y*4.2));
    e=.28+.21*cos(time*2.+pos.y*4.2);
  }
  color=vec4(tint,e*strength*smoothstep(-2.34,-.69,pos.y));
}
`;

export function jellyLayer(gl:GL):Layer{
  const jelly=solid(gl,jellyfish(),vertex,fragment);
  const centers=jelly.location('centers[0]'),phase=jelly.location('phase[0]');
  const spots=new Float32Array(bloom.flatMap(row=>row.slice(0,4)));
  const offsets=new Float32Array(bloom.flatMap(row=>row.slice(4)));
  return {
    draw(scene){
      if(scene.deep<=0)return;
      jelly.begin(scene);
      gl.uniform4fv(centers,spots);gl.uniform2fv(phase,offsets);
      gl.depthMask(false);gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
      jelly.render(scene.light?4:bloom.length);
      gl.depthMask(true);gl.disable(gl.BLEND);
    },
    dispose:jelly.dispose
  };
}
