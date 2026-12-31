import {rotation} from './model.mjs';
import {lens} from './lens.mjs';
export type View=ReturnType<typeof lens>;
export type GL=WebGL2RenderingContext;
export type Mesh={vertices:Float32Array;indices:Uint16Array|Uint32Array};
export type Transform={pos?:number[];angles?:number[];size?:number};

export function program(gl:GL,vs:string,fs:string){
  const p=gl.createProgram();
  if(!p)throw Error('No projection');
  function add(type:number,text:string){
    const s=gl.createShader(type);
    if(!s)throw Error('No shader');
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+text);
    gl.compileShader(s);
    gl.attachShader(p!,s);gl.deleteShader(s);
  }
  try{
    add(gl.VERTEX_SHADER,vs);add(gl.FRAGMENT_SHADER,fs);gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
      throw Error(gl.getAttachedShaders(p)?.map(s=>gl.getShaderInfoLog(s)).join('\n')||gl.getProgramInfoLog(p)||'No projection');
    }
  }catch(e){gl.deleteProgram(p);throw e}
  return {use:()=>gl.useProgram(p),dispose:()=>gl.deleteProgram(p),at:(name:string)=>gl.getUniformLocation(p,name)};
}

const vertex=`
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 tint;
uniform mat4 projection;
uniform vec4 placement;
uniform mat3 rotation;
out vec3 N;
out vec3 position;
flat out float shine;
out vec3 dye;
void main(){
  position=placement.xyz+placement.w*(rotation*point);
  gl_Position=projection*vec4(position,1.);
  N=rotation*normal;
  shine=tint.w;
  dye=tint.rgb;
}`;
const fragment=`
in vec3 N;
in vec3 position;
flat in float shine;
in vec3 dye;
uniform vec3 toward;
uniform vec3 target;
uniform float perspective;
uniform highp sampler2DArrayShadow atlas;
uniform mat4 sunlight;
uniform vec4 island;
uniform float softness;
uniform bool polished;
vec4 reflection(vec3 n,vec3 eye){
  float rim=1.-clamp(dot(n,eye),0.,1.);
  vec3 r=reflect(-eye,n);
  vec3 tint=mix(vec3(.185,.69,.97),vec3(.85,.99,1.),smoothstep(.18,.65,rim));
  vec3 key=normalize(vec3(-.79,.587,.111));
  float gleam=pow(max(0.,dot(r,key)),88.);
  float ribbon=pow(max(0.,dot(r,normalize(vec3(.99,r.y*.89,-.22)))),157.);
  float blue=smoothstep(.09,.67,rim)*.42;
  float line=1.-smoothstep(.02,.062,abs(rim-.647));
  float edge=smoothstep(.806,.94,rim);
  float sheen=.051+.36*rim*rim+blue+.151*line+.56*edge;
  tint=mix(tint,vec3(.17,.38,.86),smoothstep(.679,.8,rim));
  tint=mix(tint,vec3(.97,1.,.96),min(1.,gleam*2.+edge+ribbon*.71+line*.74));
  return vec4(tint,min(1.,sheen+.89*gleam+.54*ribbon));
}
float lamp(vec3 n){
  if(island.w<0.)return 1.;
  vec3 p=(sunlight*vec4(position-island.xyz+n*.009,1.)).xyz*.5+.5;
  p.z-=.000026;
  vec2 a=softness*vec2(.45,.91),b=vec2(-a.y,a.x);
  return .25*(texture(atlas,vec4(p.xy+a,island.w,p.z))+
    texture(atlas,vec4(p.xy-a,island.w,p.z))+
    texture(atlas,vec4(p.xy+b,island.w,p.z))+
    texture(atlas,vec4(p.xy-b,island.w,p.z)));
}
out vec4 pixel;
void main(){
  vec3 n=normalize(N);
  vec3 ray=normalize(toward-perspective*(position-target));
  float air=.91*smoothstep(.234,1.095,-perspective*dot(position-target,toward));
  if(polished){pixel=reflection(n,ray);pixel.a*=1.-air;return;}
  vec3 sun=normalize(vec3(-.59,.81,.45));
  float diffuse=max(0.,dot(n,sun));
  float edge=pow(max(0.,1.-dot(ray,n)),2.55);
  float gloss=max(0.,dot(n,normalize(ray+sun)));
  vec3 key=vec3(1.,.849,.636);
  vec3 blue=vec3(.35,.86,1.);
  vec3 ambient=mix(vec3(.53,.32,.71),vec3(.71,.8,1.),n.y*.5+.5);
  vec3 color=dye*(ambient*.73+vec3(.66,.567,.476)*diffuse);
  vec3 accent=mix(key,blue,smoothstep(-.51,.49,n.x));
  color+=pow(gloss,42.)*vec3(.46,.416,.39)+pow(gloss,9.)*.09*key;
  color+=accent*edge*(.145+.245*max(0.,n.y+.35));
  color+=dye*.45*blue*max(0.,n.x*.7-n.z*.66);
  color+=vec3(.12,.034,.092)*max(0.,-n.y);
  float visibility=lamp(n);
  color*=mix(vec3(.475,.54,.75),vec3(1.),visibility);
  if(shine>.5)color=dye*(.942+.115*diffuse)+.142*edge*key;
  color=mix(color,vec3(.154,.228,.506),air);
  pixel=vec4(color,1.);
}`;

export function display(gl:GL,resolution=320){
  const draw=program(gl,vertex,fragment);
  const projection=draw.at('projection'),toward=draw.at('toward'),focus=draw.at('target');
  const perspective=draw.at('perspective'),place=draw.at('placement'),axes=draw.at('rotation');
  // A private depth layer per island can be reused from every camera
  // angle, including after the whole park is rearranged for a resize.
  const source=lens(1,1,[0,.83,0],4.55,
    Math.atan2(.81,Math.hypot(-.59,.45)),Math.atan2(-.59,.45));
  const light=program(gl,vertex,'void main(){}');
  const lightProjection=light.at('projection');
  const shadeAxes=light.at('rotation'),shadePlace=light.at('placement');
  const islandId=draw.at('island'),polished=draw.at('polished');
  function glass(paint:()=>void){
    gl.uniform1i(polished,1);
    gl.depthMask(false);gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    try{paint()}finally{
      gl.disable(gl.BLEND);gl.depthMask(true);
      gl.uniform1i(polished,0);
    }
  }
  const fb=gl.createFramebuffer(),texture=gl.createTexture(),type=gl.TEXTURE_2D_ARRAY;
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(type,texture);
  gl.texStorage3D(type,1,gl.DEPTH_COMPONENT16,resolution,resolution,9);
  gl.texParameteri(type,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(type,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(type,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(type,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(type,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(type,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.activeTexture(gl.TEXTURE0);
  draw.use();
  gl.uniform1i(draw.at('atlas'),1);
  gl.uniformMatrix4fv(draw.at('sunlight'),false,source.matrix);
  gl.uniform1f(draw.at('softness'),.79/resolution);
  let casting=false;
  function shadows(list:(()=>void)[]){
    const viewport=gl.getParameter(gl.VIEWPORT);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.viewport(0,0,resolution,resolution);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    light.use();gl.uniformMatrix4fv(lightProjection,false,source.matrix);
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.12,1.);
    casting=true;
    try{
      list.forEach((paint,i)=>{
        gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,texture,0,i);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('No light buffer');
        gl.clear(gl.DEPTH_BUFFER_BIT);
        paint();
      });
    }finally{
      casting=false;
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(viewport[0],viewport[1],viewport[2],viewport[3]);
    }
  }
  function island(index=-1,pos=[0,0,0]){
    gl.uniform4f(islandId,pos[0],pos[1],pos[2],index);
  }
  const id=new Float32Array(rotation().flat());
  function begin(v:View){
    draw.use();
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);
    gl.uniformMatrix4fv(projection,false,v.matrix);
    gl.uniform3fv(toward,v.back);
    gl.uniform3fv(focus,v.target);
    gl.uniform1f(perspective,v.inv);island();
  }
  function upload({vertices,indices}:Mesh){
    const vertex=gl.createBuffer(),index=gl.createBuffer(),object=gl.createVertexArray();
    gl.bindVertexArray(object);
    gl.bindBuffer(gl.ARRAY_BUFFER,vertex);
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    for(let i=0;i<3;i++){
      gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,12*i);
      gl.enableVertexAttribArray(i);
    }
    gl.bindVertexArray(null);
    const type=indices instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;
    const count=indices.length;
    function paint({pos=[0,0,0],angles,size=1}:Transform={}){
      gl.bindVertexArray(object);
      gl.uniform4f(casting?shadePlace:place,pos[0],pos[1],pos[2],size);
      gl.uniformMatrix3fv(casting?shadeAxes:axes,false,angles?rotation(...angles).flat():id);
      gl.drawElements(gl.TRIANGLES,count,type,0);
    }
    function dispose(){
      gl.deleteVertexArray(object);gl.deleteBuffer(vertex);gl.deleteBuffer(index);
    }
    return {paint,dispose};
  }
  function dispose(){
    gl.deleteTexture(texture);gl.deleteFramebuffer(fb);
    light.dispose();draw.dispose();
  }
  return {begin,upload,dispose,shadows,island,glass};
}
