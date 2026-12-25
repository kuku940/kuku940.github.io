#version 300 es
precision highp float;
uniform sampler2D sky;
uniform sampler2D noiseMap;
uniform vec2 center;
uniform vec2 size;
uniform float radius;
uniform float clock;
uniform float power;
uniform float tilt;
in vec2 uv;
out vec4 outputColor;

float noise(vec2 p){return texture(noiseMap,p/256.).r;}
float wisps(vec2 p){
  return .51*noise(p)+.26*noise(p*2.31)+.15*noise(p*5.67)+.08*noise(p*12.8);
}
// Differential rotation winds the density field into fine spiral filaments.
vec3 plasma(float r,float theta,float side,float depth){
  float flow=clock*2.2/pow(max(1.,r),1.5);
  float a=theta-flow+1.35*r;
  vec2 at=vec2(cos(a),sin(a));
  float gas=wisps(vec2(r*7.+2.*at.x,r*3.+at.y*2.));
  float radial=r+.034*gas+.016*at.x;
  float filament=wisps(vec2(radial*68.+at.y*1.4,radial*9.+at.x*3.));
  float heat=exp(-(r-1.12)*.88);
  float doppler=clamp(1.-.36*side/sqrt(r),.4,1.7);
  float light=heat*(.35+pow(gas*1.8,2.2))*pow(filament*2.,2.4)*doppler*depth;
  vec3 color=mix(vec3(1.,.098,.016),vec3(1.,.64,.28),min(1.,heat*doppler));
  color=mix(color,vec3(.43,.73,1.),power*.69);
  return color*light*2.3;
}
void main(){
  // Local units are shadow radii. The two arcs approximate secondary images of the far disk.
  vec2 point=vec2(uv.x-.5,.5-uv.y)*vec2(11.,7.);
  float d=max(.001,length(point));
  vec2 p=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*point;
  float x=p.x,y=p.y;
  float bend=(1.-smoothstep(3.,5.25,d))/(d*d);
  vec2 ray=point*(1.-min(2.,1.46*bend));
  vec2 samplePoint=.5+(center+ray*radius)/size;
  vec3 background=texture(sky,samplePoint).rgb;
  vec3 color=background*(.86+.14*smoothstep(1.,3.,d));
  float rim=abs(d-1.);
  vec3 warm=mix(vec3(1.,.23,.035),vec3(.26,.63,1.),power);
  float outer=exp(-1.17*rim);
  color+=warm*(.24*outer+.08*exp(-.27*d));
  float lens=d+.035*sin(atan(y,x)*2.+clock*.25);
  if(d>1.){
    float ring=(lens-1.)*5.1;
    float arc=smoothstep(.85,1.08,lens)*(1.-smoothstep(1.18,1.82,lens));
    vec3 stream=plasma(1.18+max(.0,ring),atan(y,x),x/d,y<0.?1.2:.54);
    color+=stream*arc;
    color+=warm*.35*exp(-2.4*rim);
  }else color=vec3(.008,.003,.025)+warm*.07*exp(-23.*rim);
  color+=(warm+vec3(.97,.75,.56))*3.7*exp(-115.*rim)+warm*.66*exp(-16.*rim);

  float u=y-.15*exp(-x*x*.26);
  float projectedY=u/(.123+.022*sin(.54*clock));
  float dist=length(vec2(x,projectedY));
  float front=smoothstep(-.05,.055,u);
  float edge=1.-smoothstep(3.1,5.38,dist);
  float cover=max(front,smoothstep(.93,1.35,abs(x)));
  float inner=smoothstep(1.09,1.46,dist);
  if(edge*cover>0.){
    float theta=atan(projectedY,x);
    color+=plasma(max(1.,dist),theta,x/max(dist,.001),1.4)*inner*edge*cover;
  }
  float haze=exp(-5.8*abs(u))*exp(-abs(x)*.42);
  color+=warm*haze*(.66+power)*max(cover,smoothstep(.72,1.2,d));
  color+=vec3(1.,.89,.65)*exp(-48.*abs(u-.188))*exp(-.24*x*x)*1.6;
  // Soft highlight shoulder, with the original sky retained at the texture seam.
  vec3 image=1.-exp(-color*1.16);
  float mask=1.-smoothstep(.77,1.,max(abs(point.x)/5.5,abs(point.y)/3.5));
  outputColor=vec4(image*mask,mask);
}
