import {solid} from './solid';
import {ledges,nursery} from './garden.mjs';
import type {GL,Layer} from './gl';

const vertex=`
uniform vec4 beds[${ledges.length}];
out vec3 N;
out vec3 coral;
flat out int id;
flat out float depth;
void main(){
  int row=int(material)/10;
  id=int(material)-row*10;
  vec4 b=beds[row];
  float k=1.-b.z/eyeZ;
  vec3 base=vec3(b.xy*windowBox.xy*k,b.z);
  depth=-b.z;
  float size=b.w*min(windowBox.y,1.2*windowBox.x)*k;
  vec3 p=position;
  float wave=sin(time*1.14+base.x+.6*base.z+p.x+2.24*p.y);
  p.x+=(id==6?.176:.021)*max(0.,p.y)*wave;
  p.z+=.043*max(0.,p.y)*cos(time*.72+base.z);
  coral=position;
  N=normal;
  gl_Position=project(p*size+base);
}
`;
const fragment=`
in vec3 N;
in vec3 coral;
flat in int id;
flat in float depth;
out vec4 color;
void main(){
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  float edge=pow(max(0.,1.-n.z),2.);
  float k=.56+.43*dot(n,normalize(vec3(-.65,1.,.22)));
  float y=coral.y;
  float tip=smoothstep(-.02,.95,y);
  vec3 vio=vec3(.452,.092,.76);
  vec3 pink=vec3(1.,.195,.346);
  vec3 mint=vec3(.148,1.001,.826);
  vec3 amber=vec3(1.,.742,.147);
  vec3 ink=vec3(.022,.043,.159);
  vec3 c;
  if(id==0)c=mix(mix(vio,pink,.74),mix(vec3(1.,.633,.417),pink,deep),tip);
  else if(id==1)c=mix(vec3(1.31,.694,.42),vec3(1.3,.725,.878),deep);
  else if(id==2)c=mix(vio,mix(vec3(.548,.48,1.),vec3(.396,.78,1.),deep),tip);
  else if(id==3)c=mix(vec3(.938,.656,1.35),mint,deep);
  else if(id==4)c=mix(vio,amber,smoothstep(.076,.54,y));
  else if(id==5)c=amber*1.7;
  else if(id==6)c=mix(ink,mix(mint,vec3(.181,.514,.922),deep),smoothstep(-.03,1.37,y));
  else c=mix(ink,vec3(.126,.243,.46),k);
  c*=.58+.62*k;
  c+=.24*edge*c;
  if(id==6)c+=mint*.11*edge;
  if(id==7){
    float wet=.5+.5*cos(24.*y+3.*coral.x+sin(coral.x*8.));
    c+=vec3(.028,.183,.205)*smoothstep(.38,.88,n.y)*wet;
    c*=.7+.29*wet;
  }
  if(id<6)c+=deep*.21*tip*c;
  if(id<7)c=mix(ink,c,.26+.74*smoothstep(.06,.5,y));
  vec3 fog=mix(vec3(.05,.203,.46),vec3(.058,.045,.23),deep);
  color=vec4(mix(c,fog,smoothstep(-1.,12.,depth)*.83),1.);
}
`;
export function coralLayer(gl:GL):Layer{
  const mesh=solid(gl,nursery(),vertex,fragment);
  const beds=mesh.location('beds[0]');
  const data=new Float32Array(ledges.flat());
  return {
    draw(scene){
      mesh.begin(scene);
      gl.uniform4fv(beds,data);
      mesh.render();
    },
    dispose:mesh.dispose
  };
}
