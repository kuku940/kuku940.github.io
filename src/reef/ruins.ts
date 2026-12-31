import {solid} from './solid';
import {orrery} from './temple.mjs';
import type {GL,Layer} from './gl';

const vertex=`
out vec3 point;
out vec3 N;
flat out int id;
void main(){
  id=int(material);
  vec3 p=position;
  if(id>=7){
    float a=float(id-7);
    float t=time*(.31+a*.14)+a*2.1+.44;
    vec3 orbit=vec3(cos(t),sin(t),0.)*(id==9?.735:.638);
    orbit.yz=turn(id==9?1.01:1.24)*orbit.yz;
    orbit.xy=turn(id==9?-.807:.365)*orbit.xy;
    p+=orbit+vec3(0.,1.31,0.);
  }
  point=p;
  float size=min(windowBox.y*.523,windowBox.x*.59);
  float angle=-.36;
  p.xz=turn(angle)*p.xz;
  N=normal;N.xz=turn(angle)*N.xz;
  vec3 base=vec3(windowBox.x*1.0,-windowBox.y*1.385,-9.16);
  gl_Position=project(p*size+base);
}
`;
const fragment=`
in vec3 point;
in vec3 N;
flat in int id;
out vec4 color;
void main(){
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  float light=.48+.46*dot(n,normalize(vec3(-.76,1.,.6)));
  vec3 gold=vec3(.96,.67,.33),jade=vec3(.06,.94,.91);
  vec3 stone=mix(vec3(.048,.088,.235),vec3(.15,.46,.59),light);
  vec3 c=stone;
  if(id==1)c=mix(stone,gold,.42*light+.22);
  if(id==2)c*=vec3(.63,1.21,1.24);
  if(id==3)c=vec3(1.18,.87,.52);
  if(id==4){
    float y=point.y-1.31-.37*point.x;
    float strip=.5+.5*cos(y*41.+sin(y*22.+time*.12)*.85);
    c=mix(jade,vec3(.14,.26,.88),.51+.49*strip);
    c=c*(.42+.79*light)+pow(1.-n.z,2.)*vec3(.36,.89,1.);
  }
  if(id==5)c=gold*1.17;
  if(id==6)c=jade*.89;
  if(id>=7)c=vec3(1.32,1.07,.68);
  float wave=abs(sin(dot(point,vec3(3.,2.,.58))+.64*sin(point.y*9.+time*.45)+time*.41));
  c+=.135*exp(-3.*wave)*jade*light;
  vec3 fog=mix(vec3(.049,.213,.436),vec3(.113,.058,.285),deep);
  c=mix(c,fog,(id<3?.38:.22)+.34*(1.-smoothstep(-.6,.67,point.y)));
  c*=mix(vec3(1.),vec3(.81,.65,.98),deep);
  color=vec4(c,1.);
}
`;
export function ruinsLayer(gl:GL):Layer{
  const mesh=solid(gl,orrery(),vertex,fragment);
  return {draw(scene){mesh.begin(scene);mesh.render()},dispose:mesh.dispose};
}
