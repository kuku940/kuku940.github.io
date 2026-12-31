// x is measured in mouth radii. y measures distance down the fall,
// relative to the tilted surface rather than the top of the viewport.
export const current=`
float bend(float y,float t){
  float tall=1.-smoothstep(.606,1.56,screen.x/screen.y);
  float wave=.107*sin(12.81*y-1.126*t)+.173*sin(6.4*y-4.22*t);
  float lean=sin(t*6.91+y*2.)*.143;
  return smoothstep(.0,.516,y)*(wave-.279+lean)*(.674+.527*tall)-.487*y;
}
float spread(float y){return .577+.455*smoothstep(.0,.462,y);}
`;

export const waterfall=current+`
vec3 cascade(vec3 scene,vec2 pos,float pixel){
  float t=timeflow.x;
  vec2 d=pos-lens.xy;
  float v=(d.y-tan(roll)*d.x)/screen.y;
  float across=d.x/lens.z;
  float y=v-.054;
  float depth=smoothstep(-.046,.066,y);
  float x=(across-bend(y,t))/spread(y);
  float canvas=1.-smoothstep(1.15,2.143,abs(x));
  float head=smoothstep(-.079,.035,y);
  float running=timeflow.z*smoothstep(-.17,.094,3.4*(t-.254)-v);
  if(v<-.151||canvas<=.0)return scene;

  float fall=v-t*1.227;
  vec2 p=vec2(x*.286,fall*.581);
  vec2 q=p+.157*marble(p*.791)*(.315+depth);
  vec2 w=q+.056*marble(q*1.651);
  vec4 vein=ore(w*vec2(1.97,1.06));
  vec4 edge=ore(w*vec2(6.726,2.02));
  vec4 grain=ore(w*vec2(18.738,3.21));
  float shift=(q.x-p.x)*2.68+.125*(vein.r-.5);
  float n=x+.188*cos(v*12.+t*4.16)+shift;
  float cloud=exp(-1.374*x*x);
  float chasm=abs(n);
  float spine=exp(-9.*chasm);
  float fibre=.287*vein.r+.274*edge.g+.243*grain.r+.196*grain.b;
  float silk=smoothstep(.41,.826,fibre);
  float mist=exp(-3.*abs(x+.084-shift));
  float ray=exp(-11.*abs(vein.r+edge.g*.17-.714));
  float filament=sq(silk)+ray*silk;
  float bolts=.521*cloud+.739*mist+1.16*spine;
  float gates=exp(-6.32*abs(y-.027));
  float aurora=exp(-11.*abs(chasm-.866))+exp(-12.*abs(chasm-.674));
  float rush=cloud*(.159+1.117*gates);
  float longSilk=ore(vec2(1.88*(x+shift*.62),fall*.276)).r;
  float strands=ore(vec2(4.81*(x+shift*.572),fall*.39)).g;
  float veil=exp(-7.1*abs(chasm-.48));
  float shiny=smoothstep(.528,.824,longSilk*.497+strands*.507);
  vec3 hue=mix(vec3(.093,.277,.62),vec3(.143,.541,.791),fibre);
  vec3 ink=hue*bolts*(.451+fibre*.511)+frost*(.38*cloud+mist)*filament;
  ink+=vec3(.092,.845,.881)*aurora*(.597*silk+.074+.528*ray);
  ink+=vec3(.864,.892,1.)*(spine*.551+.397*rush+filament*rush);
  ink+=gilt*(.209*spine+.26*pow(pixel,5.))*bolts;
  ink+=vec3(.09,.27,.603)*(.147+.312*silk);
  ink*=.635+.136*gates;
  ink+=(cloud+veil)*(.146+.491*gates)*vec3(.18,.593,.978);
  ink+=vec3(.57,.843,1.)*(shiny+.048)*(.218+.586*gates+.25*veil)*(.316+cloud);
  ink*=.763+.471*grain.b;
  ink=ink/(1.+ink*.554);
  scene+=canvas*head*ink*running;
  return scene;
}
`;
