import {shader,type GL,type Layer} from './gl';

const surface=`
out vec2 uv;
void main(){
  uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(uv*2.-1.,0.,1.);
}
`;
const water=`
in vec2 uv;
out vec4 color;

float hash(float a){return fract(sin(a*73.16+4.7)*4375.816);}
float noise(float a){
  float b=floor(a),u=fract(a);
  return mix(hash(b),hash(b+1.),u*u*(3.-2.*u));
}
float sq(float v){return v*v;}
float gleam(vec2 p,float t){
  p=mat2(.8,.6,-.6,.8)*p;
  vec2 r=p+sin(p.yx*1.4+t)+.43*cos(p*2.1-t);
  r+=sin(r.yx*1.33+t*.6)*.62;
  vec2 n=abs(sin(r*1.37+cos(r.yx*1.1-t*.5)));
  return pow(max(0.,1.-abs(n.x-n.y)),10.);
}
void main(){
  vec2 ndc=uv*2.-1.;
  vec2 glass=ndc*windowBox.xy;
  vec2 slope=(glass-windowBox.zw)/eyeZ;
  float y=uv.y;
  float t=time*.31;
  float x=glass.x+.56*windowBox.z;
  float center=-min(windowBox.x*.32,1.82)+.24*sin(.5*t);
  float source=x-center;
  float light=exp(-.096*sq(source-.82*(1.-y)));
  float haze=exp(-3.*sq(y-.68)-.044*sq(x));
  vec3 navy=mix(vec3(.023,.047,.175),vec3(.045,.022,.136),deep);
  vec3 sea=mix(vec3(.022,.34,.59),vec3(.064,.073,.304),deep);
  vec3 sun=mix(vec3(.065,.82,.9),vec3(.06,.41,.65),deep);
  vec3 c=mix(navy,sea,.82*haze+.12*y);
  c=mix(c,sun,light*pow(y,2.7));
  c+=vec3(.065,.025,.108)*exp(-sq((y-.21)*7.));
  // Thin refracted shafts fan out from the moving pool on the surface.
  float v=(source-.92*(1.-y))/(1.55+7.*(1.-y));
  float beam=noise(v*11.+t*.36)*.46+noise(v*26.-t*.32)*.3+
    noise(v*62.+.34*cos(t-v*4.))*.18+noise(v*143.-t)*.06;
  float shafts=pow(beam,3.)*smoothstep(.03,1.,y)*(.16+.84*light);
  c+=mix(vec3(.37,.76,.72),vec3(.16,.35,.48),deep)*shafts;
  c+=vec3(.26,.16,.028)*light*pow(y,9.)*(1.-deep);
  // Intersect the view ray with the rippling ceiling. Fade wavy lines
  // into blue fog as the plane recedes, before undersampling the pattern.
  float upper=max(.02,slope.y);
  float d=(4.8-windowBox.w)/upper;
  float ceiling=smoothstep(.61,.92,y)*(1.-smoothstep(18.,40.,d));
  if(ceiling>.001){
    vec2 p=vec2(windowBox.z+slope.x*d,d);
    float w=gleam(p*vec2(.37,.85),t);
    float r=gleam(p*vec2(.91,1.44)+8.,-t*.8);
    float broad=.5+.5*sin(p.y*2.43+sin(p.x*2.+t)*1.62+cos(p.y*3.23-t)*.8);
    float glint=pow(max(0.,w*.68+r*.42+broad*.25),2.);
    vec3 foam=vec3(.55,.79,.84)*(.24+light*1.04);
    c+=ceiling*(glint*foam-.07*(1.-broad))*(1.-.66*deep);
  }
  c+=vec3(.53,.39,.22)*exp(-sq(source*.95)-sq((y-1.04)*9.))*(1.-deep);
  float floorD=(-4.2-windowBox.w)/min(-.01,slope.y);
  float floorMask=(1.-smoothstep(14.,32.,floorD))*(1.-smoothstep(.07,.35,y));
  if(floorMask>.001){
    vec2 p=vec2(windowBox.z+slope.x*floorD,floorD);
    float glow=gleam(p*vec2(.48,.55),t*.75);
    float shine=.34+glow*.47+.1*sin(p.x+p.y);
    c+=floorMask*(1.-.8*deep)*vec3(.04,.19,.22)*shine*(.35+.65*light);
  }
  c*=1.-.33*dot(ndc,ndc)*.5;
  c+=vec3(.085,.014,.074)*smoothstep(.4,1.,abs(ndc.x))*(1.-y);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  color=vec4(c+grain*.009,1.);
}
`;
export function waterLayer(gl:GL):Layer{
  const program=shader(gl,surface,water);
  return {
    draw(frame){
      program.use(frame);
      gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    dispose:program.dispose
  };
}
