// Gilded cloud and constellation motifs use the animal's own coordinates.
// A change of viewpoint reveals different parts of each marking.
export const ormolu=`
float stitch(vec2 q,vec2 a,vec2 b,float sag){
  vec2 d=b-a;
  float t=sat(dot(q-a,d)/dot(d,d));
  float h=4.*sag*t*(1.-t);
  float dist=length(q-mix(a,b,t)-vec2(0.,h));
  return .982*exp(-1748.*dist)+.282*exp(-391.*dist);
}
float node(vec2 p,float scale){
  vec2 q=rot(.732)*p/scale;
  float d=length(q);
  float core=exp(-192.*d)+1.74*exp(-dot(q,q)*91774.);
  float points=exp(-17442.*abs(q.x*q.y)-92.*d);
  return core+1.23*points;
}
vec3 constellation(vec2 p){
  vec2 a=vec2(-.291,.002),b=vec2(-.149,.054),c=vec2(-.081,.039);
  vec2 d=vec2(.087,.037),e=vec2(.193,.065),f=vec2(.312,.058);
  float thread=stitch(p,a,b,.013)+stitch(p,b,c,-.008)+stitch(p,c,d,-.016)
    +stitch(p,d,e,.021)+stitch(p,e,f,-.016);
  float pin=node(p-a,.421)+node(p-b,.645)+node(p-c,1.217)
    +node(p-d,.48)+node(p-e,.761)+node(p-f,.504);
  return vec3(1.,.718,.267)*thread*.791+vec3(1.,.688,.242)*pin;
}
vec3 enamel(vec3 skin,vec2 p,float wing,float grain,float rim){
  vec2 pivot=wing>1.5?vec2(-.456,-.039+sign(local.z)*.102):vec2(-.142,-.023);
  vec2 d=p-pivot;
  float reach=length(d);
  vec2 curl=pivot+rot(4.487*exp(-1043.*dot(d,d)))*d;
  vec2 q=curl*vec2(1.246,3.79);
  vec2 w=q+marble(q*.562)*.119;
  float dye=ore(w).r+.123*ore(w*vec2(1.72,2.681)).g;
  float glow=exp(-5.2*abs(dye-.614));
  float veins=exp(-73.*abs(dye-.584))+.79*exp(-134.*abs(dye-.698));
  float flecks=smoothstep(.964,.997,grain)*sq(glow);
  float arc=wing>1.5?.943:smoothstep(-.046,.12,-p.x);
  float ring=exp(-1203.*abs(reach-.0037*(2.63+atan(d.y,d.x+.0001))));
  vec3 jade=vec3(.032,.139,.158)*glow;
  float leaf=(veins*1.474+flecks+ring+sq(rim)*.817)*(.165+arc);
  float copper=exp(-33.*reach);
  vec3 color=skin+jade*(.161+arc)+vec3(.318,.241,.125)*copper;
  vec3 leafColor=vec3(1.157,.731,.275)+vec3(.221,.127,.059)*grain;
  return mix(color,leafColor,sat(leaf))+.126*leaf;
}
`;
