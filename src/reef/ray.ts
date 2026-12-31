import {manta} from './manta.mjs';
import {solid} from './solid';
import type {GL,Layer} from './gl';

const vertex=`
uniform vec4 center;
uniform vec3 bearing;
out vec3 p;
out vec3 world;
out vec3 N;
flat out int id;
vec3 bend(vec3 a){
  // Bend an arc along the outer fin, with the trailing edge lagging.
  float span=max(0.,abs(a.x)-.34);
  float theta=span*.96*sin(time*2.33+a.z*.87-.77*span+.77);
  if(abs(theta)>.0002){
    float radius=span/theta;
    a.x=sign(a.x)*(.34+sin(theta)*(radius-a.y));
    a.y+=radius*(1.-cos(theta))+a.y*(cos(theta)-1.);
  }
  if(id==1){
    float t=-a.z-.7;
    a.x+=.094*t*t*sin(time*2.-1.7*t);
    a.y+=.067*t*t*sin(time*2.33-1.21*t);
  }
  return rotate(a,bearing);
}
void main(){
  id=int(material);
  p=position;
  vec3 a=bend(p);
  world=center.xyz+center.w*a;
  vec3 u=normalize(cross(normal,abs(normal.z)<.8?vec3(0,0,1):vec3(0,1,0)));
  vec3 v=cross(normal,u);
  N=normalize(cross(bend(p+u*.001)-a,bend(p+v*.001)-a));
  gl_Position=project(world);
}`;
const fragment=`
flat in int id;
in vec3 p;
in vec3 N;
in vec3 world;
out vec4 color;
float hash(vec2 a){
  vec3 k=fract(a.xyx*vec3(.1387,.1579,.1813));
  k+=dot(k,k.yzx+19.19);
  return fract((k.x+k.z)*k.y);
}
float line(vec2 q,vec2 a,vec2 b){
  vec2 ab=b-a;
  return length(q-a-ab*clamp(dot(q-a,ab)/dot(ab,ab),0.,1.));
}
float spark(vec2 q){
  q=abs(q);
  return min(length(q),(.25*max(q.x,q.y)+1.86*min(q.x,q.y)));
}
vec3 stars(vec2 q,float aa){
  vec2 a=vec2(.31,.19),b=vec2(.61,-.054),c=vec2(.79,.15),d=vec2(1.19,-.12);
  float rim=min(min(line(q,a,b),line(q,b,c)),line(q,c,d));
  float dotD=min(min(spark(q-a),spark(q-b)),min(spark(q-c),spark(q-d)));
  float light=exp(-26.*rim);
  float s=1.-smoothstep(.017-aa,.021+aa,dotD);
  float thread=1.-smoothstep(.002,.005+aa,rim);
  return vec3(1.,.64,.16)*(thread*.53+.13*light+s*1.3)+vec3(1.,.95,.75)*exp(-34.*dotD);
}
void main(){
  vec3 eye=normalize(vec3(windowBox.zw,eyeZ)-world);
  vec3 n=normalize(N);
  if(dot(n,eye)<0.)n=-n;
  float edge=pow(max(0.,1.-dot(n,eye)),2.4);
  vec3 L=normalize(vec3(-.38,1.,.16));
  float direct=clamp(dot(n,L)*.5+.5,0.,1.);
  float gloss=pow(max(0.,dot(n,normalize(L+eye))),26.);
  vec3 pearl=vec3(.69,.99,1.);
  vec3 ink=vec3(.033,.03,.15);
  vec3 base=mix(vec3(.093,.26,.84),vec3(.29,.08,.71),deep);
  vec3 light=mix(vec3(.08,.89,1.),vec3(.78,.36,1.),deep);
  vec3 c=base;
  if(id==0){
    vec2 q=vec2(abs(p.x),p.z);
    float aa=min(.035,.62*length(fwidth(q)));
    float n=q.x/1.87;
    float tip=sqrt(max(0.,1.-pow(n,12.)));
    float front=-.21+(1.11*(1.-pow(n,1.27))+.012)*tip;
    float back=-.21-(.33*(1.-n*n)+.35*exp(-19.*n*n)+.09*pow(1.-n,4.))*tip;
    float stripe=min(front-q.y,q.y-back);
    float seam=.026*(1.-n*n)*((2.*q.y-front-back)/max(.001,front-back));
    float belly=1.-smoothstep(-.014,.018,p.y-seam);
    float rim=1.-smoothstep(.008,.125,stripe);
    c=mix(ink,base,.47+direct*.45);
    c=mix(c,light,.14+.43*rim+.17*cos(q.x*5.-q.y*2.7));
    vec2 spot=vec2(q.x*8.+.36*sin(11.*q.y),q.y*8.);
    vec2 cell=floor(spot);
    float h=hash(cell);
    float r=length(fract(spot)-.35-.29*vec2(hash(cell+3.),hash(cell+23.)));
    float dotMask=smoothstep(.11,.21,h)*(1.-smoothstep(.03,.19+6.*aa,r));
    c+=dotMask*pearl*.92*smoothstep(.065,.183,stripe)*smoothstep(.41,.68,length(q));
    c+=stars(q,aa);
    vec3 bellyColor=mix(vec3(.92,.99,1.),vec3(.27,.63,.94),min(1.,q.x*.51+rim*.47));
    // Five paired gill slits on the ventral side.
    float gill=abs(fract( (q.y-.38*(q.x-.19))*14. )-.5);
    float g=(1.-smoothstep(.04,.085+12.*aa,gill))*smoothstep(.1,.14,q.x)*
      (1.-smoothstep(.23,.26,q.x))*step(.119,q.y)*step(q.y,.47);
    bellyColor-=g*vec3(.34,.23,.13);
    c=mix(c,bellyColor,belly);
    c=mix(c,pearl,.86*(1.-smoothstep(.008,.022+aa,stripe)));
    c+=.21*exp(-26.*length(q-vec2(0,.42)))*vec3(.67,1.,1.);
  }else if(id==1)c=mix(base,pearl,smoothstep(.86,2.9,-p.z));
  else if(id==3)c=mix(base,pearl,smoothstep(.75,1.2,p.z));
  else if(id==4)c=ink;
  else if(id==5)c=mix(ink,vec3(1.,.77,.35),smoothstep(.701,.804,p.z));
  else if(id==6)c=ink*.65+vec3(.1,.37,.55)*(1.-smoothstep(.002,.09,p.y));
  else if(id==7)c=vec3(1.6);
  else if(id==8)c=ink*.4;
  c*=.67+.33*direct;
  if(id==0){
    float blush=length((vec3(abs(p.x),p.y,p.z)-vec3(.242,-.014,.815))*vec3(.8,1.35,.71));
    c=mix(c,vec3(1.,.39,.49),.82*(1.-smoothstep(.026,.088,blush)));
  }
  if(id<=3){
    vec2 w=world.xz*4.;
    float band=sin(w.x+.86*sin(w.y+time*.49)+time*.51)+cos(w.y+sin(w.x-time*.55));
    c+=vec3(.17,.33,.35)*exp(-6.*abs(band))*direct;
    c+=edge*light*.48+gloss*pearl*.22;
  }
  vec3 fog=mix(vec3(.042,.34,.54),vec3(.075,.072,.29),deep);
  color=vec4(mix(c,fog,.81*smoothstep(1.8,14.,-world.z)),1.);
}`;

export function rayLayer(gl:GL):Layer{
  const mesh=solid(gl,manta(),vertex,fragment);
  const center=mesh.location('center'),bearing=mesh.location('bearing');
  return {
    draw(scene){
      mesh.begin(scene);
      const {time:t,view}=scene;
      const a=scene.ray??{x:0,y:0,z:0,yaw:.51,pitch:-.28,roll:.1*Math.sin(2*t),size:Math.min(1.55,.5*view.hx)};
      gl.uniform4f(center,a.x,a.y,a.z,a.size);
      gl.uniform3f(bearing,a.yaw,a.pitch,a.roll);
      mesh.render();
    },
    dispose:mesh.dispose
  };
}
