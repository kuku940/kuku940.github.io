// An accretion disc seen on both sides of its own horizon. Distances
// are measured in projected ring radii, so the caustic can turn over.
export const eclipse=`
float streaks(float s,float v,float offset,float strength){
  vec2 q=vec2(.186*s,.552*v)+offset;
  vec4 n=ore(q*.781);
  q.y+=strength*.097*(n.r-.5);
  q.x+=.087*(n.g-.5);
  vec4 churn=ore(q*vec2(1.453,1.853));
  q.y+=.037*strength*(churn.r-.5);
  vec4 hair=ore(q*vec2(1.538,5.484));
  vec4 silk=ore(q*vec2(3.802,12.423));
  float ink=.212*n.r+.274*churn.g+.331*hair.r+.183*silk.g;
  return (.066+1.06*sq(ink)+2.81*sq(smoothstep(.457,.728,ink)))*
         (.251+.798*silk.b+.561*hair.a);
}
vec3 lamplight(float power,float haze){
  vec3 exposure=fire*haze*.373+vec3(1.,.542,.191)*power;
  return exposure/(1.+.492*exposure)+vec3(.006,.037,.089)*min(1.,power);
}
vec3 horizon(vec3 scene,vec2 p,float r,float pixel){
  float t=timeflow.x,flip=timeflow.y;
  float shift=t*4.51;
  float aspect=lens.w/lens.z;
  float x=p.x,y=p.y;
  float d=r-1.;
  float lineWidth=1./(grain*lens.z*max(.18,aspect));
  float band=1.-smoothstep(.22,1.,flip);
  float rear=smoothstep(-.47,-.05,-y);
  float back=y+.059*x;
  float gradient=.5*(d-back-length(vec2(d+back,.275)));
  float above=mix(d,gradient,band);
  float brush=x+.52*atan(x,max(0.,-y)+.227);
  vec2 eddy=vec2(brush-(1.949+.267*sin(shift*3.)),above-.144);
  vec2 flow=(rot(3.74*exp(-29.*dot(eddy,eddy)))-mat2(1.))*eddy;
  float slip=streaks(brush+flow.x-shift,above+flow.y,.114,.787);
  float warp=ore(vec2(.252*brush-shift*.087,.627*above)).r-.5;
  above+=warp*(.027+.15*smoothstep(.0,.31,above));
  float thin=max(.0048,lineWidth*.707);
  float margin=abs(d);
  float ring=1.-smoothstep(-.013,.0,d);
  scene*=1.-ring*.983;
  float heat=exp(-21.*margin)*.391+exp(-7.984*margin)*.097;
  float halo=1.01*exp(-67.*margin)+2.43*exp(-margin/thin);
  float iris=exp(-16.5*margin)*step(.0,d)*streaks((p.x+sin(p.y))*.416-shift,d,.564,.38);
  float drape=rear*smoothstep(-.044,.01,d)*band;
  float light=exp(-13.*abs(above-.024))+.361*exp(-7.*abs(above-.141));
  float shade=exp(-4.*abs(above))*drape;
  float arcs=(slip*.98+.69*exp(-32.*abs(above+.014)))*light*drape;
  arcs+=.683*exp(-114.*abs(above+.008))*drape;
  // The nearer side crosses the void below the centre of the circle.
  float crossfall=.47*exp(-.161*x*x)-.098-.068*x;
  float dy=y-crossfall;
  float shear=x+shift-.271*dy;
  float disturbance=ore(vec2(.247*shear,.821*dy)).r-.5;
  dy+=disturbance*(.039+.12*abs(dy));
  float filaments=streaks(shear,dy,.31,.671);
  float distance=abs(dy);
  float jet=.51+.49*exp(-.5*abs(x));
  float foreground=filaments*jet*(2.201*exp(-57.*distance)+1.257*exp(-16.8*distance));
  float glints=pow(fract(pixel+ore(gl_FragCoord.xy/512.).a),34.)*9.1;
  float spray=glints*(sq(light)*drape*sq(slip)+band*exp(-16.*distance)*filaments);
  float veil=band*jet*(.641*exp(-12.*distance)+.29*exp(-3.*distance));
  vec3 emission=lamplight(halo+arcs+iris+.657*spray+band*(foreground*1.45+.579*exp(-81.*distance)),
    heat+.17*shade+.59*veil);
  if(flip>0.){
    float glow=exp(-4.28*abs(d-.124))*smoothstep(-.143,.031,d);
    float thread=streaks(.74*brush-shift,d,.161,.916);
    vec3 lid=lamplight(glow*(.373+sq(thread))*.583,glow*.469);
    emission+=lid*flip;
  }
  return scene+emission;
}
`;
