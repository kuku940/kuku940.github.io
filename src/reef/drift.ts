import {shader,type GL,type Layer} from './gl';
import {ledges} from './garden.mjs';

// Bubbles rise from the cups in loose pulses. The more distant, slow
// motes are distributed in 3D so they follow the same parallax as fish.
const vertex=`
uniform vec4 beds[${ledges.length}];
uniform float height;
out vec4 light;
flat out int species;
float seed(float x){
  vec3 p=fract(x*vec3(.0743,.2451,.1947));
  p+=dot(p.yzx,p+23.456);
  return fract((p.x+p.z)*p.y);
}
void main(){
  float i=float(gl_VertexID)+19.;
  float a=seed(i),b=seed(i+3001.),c=seed(i+7913.);
  float flicker=.5+.5*cos(time*(.7+b*.9)+51.*a);
  vec3 point;
  float size;
  float brightness;
  if(gl_VertexID<96){
    int bed=gl_VertexID%${ledges.length};
    vec4 root=beds[bed];
    float k=1.-root.z/eyeZ;
    vec3 base=vec3(root.xy*windowBox.xy*k,root.z);
    float scale=root.w*min(windowBox.y,1.2*windowBox.x)*k;
    float age=fract(a+time*(.072+.056*b));
    point=base+scale*vec3(-.15+(c-.5)*.44,.375,.37);
    point.y+=age*(1.38+.6*b)*windowBox.y*k;
    point.x+=.179*sin(2.*time+4.1*a+age*12.)*age+.64*age*(c-.36);
    point.z+=age*.63*sin(time*.8+i);
    species=0;
    brightness=smoothstep(0.,.057,age)*(1.-smoothstep(.26,.92,age));
    size=(.033+.162*pow(c,3.))*(.81+.33*b);
    light=vec4(.61,.9,1.,brightness*.66);
  }else{
    float z=1.91-13.1*b;
    float k=1.-z/eyeZ;
    float age=fract(c+time*(.01+.021*a));
    point=vec3(windowBox.xy*k*vec2((2.*a-1.)*1.27,(age*2.-1.)*1.24),z);
    point.x+=.296*sin(time*.49+4.6*i);
    point.z+=.428*cos(time*.47+i);
    species=gl_VertexID%8==0?2:1;
    float lit=pow(seed(i+729.),1.7);
    brightness=(.21+.75*flicker)*(.42+.55*lit)*(.67+.55*deep);
    size=species==2?.167+.24*lit:.018+.131*lit;
    if(species==2)brightness*=.37+.58*flicker;
    light=vec4(mix(vec3(.47,.852,.99),vec3(1.,.73,.28),step(.56,seed(i+18.))),brightness);
  }
  gl_Position=project(point);
  gl_PointSize=clamp(height*size*.5*eyeZ/(windowBox.y*gl_Position.w),1.4,87.);
}
`;
const fragment=`
in vec4 light;
flat in int species;
out vec4 color;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=length(p);
  if(r>=1.)discard;
  float v;
  vec3 rgb=light.rgb;
  if(species==0){
    float ring=abs(r-.75);
    float body=.11+.53*pow(r,2.4);
    float glint=exp(-71.*dot(p+vec2(.32,.42),p+vec2(.32,.42)));
    float crescent=exp(-11.*ring)*(.64+.47*p.y);
    v=body*.31+glint*2.+crescent;
    rgb+=.57*glint+vec3(.54,.16,.06)*max(p.y,0.);
  }else{
    v=.37*exp(-3.*r*r)+exp(-78.*r*r);
    if(species==2){
      vec2 q=abs(p);
      v+=pow(max(0.,1.-q.x*q.y*42.-r),3.);
    }
  }
  color=vec4(rgb,v*light.a*(1.-smoothstep(.76,1.,r)));
}
`;
export function driftLayer(gl:GL):Layer{
  const points=shader(gl,vertex,fragment);
  const height=points.location('height'),beds=points.location('beds[0]');
  const data=new Float32Array(ledges.flat());
  return {
    draw(scene){
      points.use(scene);
      gl.uniform1f(height,gl.drawingBufferHeight);
      gl.uniform4fv(beds,data);
      gl.enable(gl.DEPTH_TEST);gl.depthMask(false);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
      gl.drawArrays(gl.POINTS,0,scene.light?370:835);
      gl.depthMask(true);gl.disable(gl.BLEND);
    },
    dispose:points.dispose
  };
}
