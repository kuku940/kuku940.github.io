import {solid} from './solid';
import {seafloor} from './bed.mjs';
import type {GL,Layer} from './gl';

const vertex=`
out vec3 world;
out vec3 N;
flat out int id;
void main(){
  id=int(material);
  vec3 k=vec3(windowBox.xy,1.);
  N=normalize(normal/k);
  world=position*k;
  gl_Position=project(world);
}
`;
const fragment=`
in vec3 world;
in vec3 N;
flat in int id;
out vec4 color;
void main(){
  vec3 n=normalize(N);
  if(dot(n,vec3(windowBox.zw,eyeZ)-world)<0.)n=-n;
  vec3 facet=normalize(cross(dFdx(world),dFdy(world)));
  n=normalize(mix(n,facet,.32));
  vec3 L=normalize(vec3(-.46,1.,.31));
  float k=.47+.52*dot(n,L);
  float h=-world.z;
  float t=.44*time;
  vec3 p=world;
  vec2 w=p.xz+vec2(p.y*.71,.39*p.x);
  float seam=sin(w.x*1.84+cos(w.y*2.55+t))+cos(w.y*1.59+sin(w.x*1.69+t));
  float pattern=exp(-7.*abs(seam));
  float sky=smoothstep(-.12,.78,n.y);
  float grain=fract(sin(dot(floor(world*97.),vec3(.37,63.,.999)))*15412.83)-.5;
  vec3 night=vec3(.014,.019,.104);
  vec3 water=mix(vec3(.07,.22,.43),vec3(.071,.054,.213),deep);
  vec3 ice=mix(vec3(.055,.79,.88),vec3(.358,.326,.91),deep);
  vec3 c;
  if(id==0){
    float sand=smoothstep(.1,.89,cos(w.x*.64+w.y*.75+seam*.54));
    c=water*(.36+.76*k)+vec3(.06,.044,.091)*sand;
    c+=ice*(.09+.37*pattern)*sky*(1.-.73*deep);
    c+=grain*.045;
  }else{
    float bands=.5+.5*cos(p.y*5.+p.x*1.4+sin(p.z*4.)+sin(p.x*3.)+grain*.5);
    c=mix(night,water,.63*k+.12*bands);
    c+=ice*(.065+.19*bands+.17*pattern)*sky;
    c+=vec3(.13,.042,.083)*pow(max(0.,1.-dot(facet,n)),2.);
    c+=ice*.17*smoothstep(.81,.98,n.y+grain*.095);
    c+=vec3(.093,.016,.102)*smoothstep(.19,.77,bands)*k;
    c+=grain*.019;
  }
  float mist=smoothstep(3.8,21.,h);
  c=mix(c,water,.82*mist);
  c*=1.-.34*smoothstep(.27,1.,deep);
  color=vec4(c,1.);
}
`;
export function rocksLayer(gl:GL):Layer{
  const mesh=solid(gl,seafloor(),vertex,fragment);
  return {draw(scene){mesh.begin(scene);mesh.render()},dispose:mesh.dispose};
}
