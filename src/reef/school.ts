import {patrol} from './current.mjs';
import {minnow} from './fish.mjs';
import {solid} from './solid';
import type {GL,Layer,Costume} from './gl';

const vertex=`
layout(location=3) in vec4 center;
layout(location=4) in vec4 bearing;
layout(location=5) in vec4 detail;
out vec3 p;
out vec3 world;
out vec3 N;
flat out int id;
flat out int kind;
flat out float glow;
flat out float slot;
void main(){
  id=int(material);
  kind=int(bearing.w);
  glow=detail.y;
  slot=detail.z;
  p=position;
  float tall=slot>0.?1.:kind==0?.82:kind==1?1.48:1.08;
  if(id==1&&slot<.5){
    p.y*=kind==2?1.36:.96;
    if(kind==2)p.z-=.17*smoothstep(.43,.66,-p.z);
  }
  if((id==2||id==3)&&slot<.5){
    float flare=smoothstep(.19,.42,abs(p.y));
    if(kind==1)p.z-=.31*flare;
    if(kind==2)p.y*=.77;
  }
  p.y*=id<5?tall:1.;
  if(id>=5)p.y+=.06*(tall-1.);
  // Painted eyes live on both cheeks, even at postcard resolution.
  // Fold the small eyes of the stock school inside the hull.
  if(slot>0.){
    if(id>=5)p=vec3(0.);
    if(id==4){
      p.z=.17+(p.z-.17)*.78;
      p.y-=.052;
    }
  }
  float cycle=time*(kind==0?8.3:kind==1?5.3:6.2)+detail.x;
  vec3 a=p;
  float tail=max(0.,.33-p.z);
  a.x+=sin(cycle+3.*p.z)*tail*tail*.18;
  if(id==4)a.x+=sin(cycle)*.045*sign(p.x);
  world=center.xyz+center.w*rotate(a,bearing.xyz);
  N=rotate(normal,bearing.xyz);
  gl_Position=project(world);
}
`;
const fragment=`
in vec3 p;
in vec3 world;
in vec3 N;
flat in int id;
flat in int kind;
flat in float glow;
flat in float slot;
uniform highp sampler2DArray suits;
out vec4 color;
void main(){
  vec3 eye=normalize(vec3(windowBox.zw,eyeZ)-world);
  vec3 n=normalize(N);
  if(dot(n,eye)<0.)n=-n;
  float edge=pow(max(0.,1.-dot(n,eye)),2.2);
  float lit=clamp(.6+.54*dot(n,normalize(vec3(-.12,.89,.35))),0.,1.);
  vec3 dark=vec3(.039,.034,.15);
  vec3 pearl=vec3(1.,.972,.825);
  vec3 a=kind==0?vec3(1.,.25,.062):kind==1?vec3(.13,.24,.9):vec3(.59,.064,.68);
  vec3 b=kind==0?vec3(1.,.944,.17):kind==1?vec3(.087,1.,.97):vec3(1.,.42,.56);
  vec3 c=mix(a,b,.52+.36*cos(p.z*4.2-p.y*4.85));
  if(slot>0.){
    a=textureLod(suits,vec3(.04,.46,slot-1.),0.).rgb;
    b=textureLod(suits,vec3(.04,.21,slot-1.),0.).rgb;
  }
  if(id==0){
    float z=p.z-.28*p.y*p.y;
    float aa=clamp(length(fwidth(p.zy)),.005,.082);
    if(slot>0.){
      vec2 uv=(vec2(552.,288.)+600.*vec2(p.z,-p.y))/vec2(960.,576.);
      c=texture(suits,vec3(uv,slot-1.)).rgb;
    }else if(kind==0){
      float tape=min(abs(z-.229),min(abs(z+.106),abs(z+.36)+.016));
      float v=smoothstep(.051,.061+aa,tape);
      c=mix(pearl,mix(dark*.54,c,smoothstep(.069,.088+aa,tape)),v);
    }else if(kind==1){
      float v=abs(z-.48*p.y*p.y+.053*p.y);
      c=mix(c,dark,.88*(1.-smoothstep(.056,.067+aa,min(abs(v-.291),v))));
      c+=.52*pearl*(1.-smoothstep(.012,.025+aa,abs(v-.171)));
    }else{
      float line=.054*cos(6.*z)+.124*z;
      c=mix(c,pearl,.96*(1.-smoothstep(.02,.034+aa,abs(p.y-line))));
      c+=.46*vec3(1.,.38,.015)*smoothstep(-.069,.12,p.y);
    }
    if(slot<.5)c=mix(c,pearl,.54*smoothstep(.1,.32,-p.y));
    float lip=abs(p.y+.044-7.*p.x*p.x);
    if(slot<.5)c=mix(c,dark,(1.-smoothstep(.006,.012+aa*.32,lip))*smoothstep(.559,.575,p.z));
  }else if(id<5){
    float folds=sin(58.*p.y+19.*p.z);
    c=mix(a,b,.48+folds*.23+.25*lit);
    c+=.28*pearl*smoothstep(.62,.79,-p.z);
  }else if(id==5)c=pearl;
  else if(id==6)c=dark*.55;
  else c=vec3(1.42);
  if(id<5){
    c*=mix(slot>0.?.77:.55,1.14,lit)+glow*.5;
    c+=b*edge*(slot>0.?.22:.43)+deep*(slot>0.?.14:.23)*a;
    c+=pearl*(slot>0.?.22:.52)*pow(max(0.,dot(n,normalize(vec3(-.3,1.,.36)+eye))),26.);
  }
  vec3 fog=mix(vec3(.052,.29,.52),vec3(.069,.068,.276),deep);
  color=vec4(mix(c,fog,.91*smoothstep(.53,10.6,-world.z)),1.);
}`;
export function schoolLayer(gl:GL):Layer{
  const mesh=solid(gl,minnow(),vertex,fragment);
  const buffer=gl.createBuffer();
  // Independent mip chains prevent colours bleeding between neighbours.
  // The empty school only needs a single pixel to keep the sampler complete.
  const target=gl.TEXTURE_2D_ARRAY;
  const suits=gl.createTexture();
  gl.bindTexture(target,suits);
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  let loaded:Costume[]|undefined;
  function upload(skins?:Costume[]){
    const {width=1,height=1}=skins?.[0]?.body??{};
    gl.texImage3D(target,0,gl.RGBA8,width,height,skins?.length||1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    skins?.forEach(({body},index)=>{
      gl.texSubImage3D(target,0,0,0,index,width,height,1,gl.RGBA,gl.UNSIGNED_BYTE,body);
    });
    if(skins?.length)gl.generateMipmap(target);
    loaded=skins;
  }
  upload();
  gl.bindVertexArray(mesh.geom);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  const data=new Float32Array(12*64);
  gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i+3);
    gl.vertexAttribPointer(i+3,4,gl.FLOAT,false,48,i*16);
    gl.vertexAttribDivisor(i+3,1);
  }
  gl.bindVertexArray(null);
  return {
    draw(scene){
      const fish=scene.fish??patrol(scene.view,scene.time,scene.light);
      if(!fish.length)return;
      const count=Math.min(fish.length,64);
      for(let i=0;i<count;i++)data.set(fish[i],i*12);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count*12);
      gl.bindTexture(target,suits);
      if(loaded!==scene.skins)upload(scene.skins);
      mesh.begin(scene);
      mesh.render(count);
    },
    dispose(){gl.deleteTexture(suits);gl.deleteBuffer(buffer);mesh.dispose()}
  };
}
