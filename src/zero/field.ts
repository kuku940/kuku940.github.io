import {firstStars} from "./first-stars";
import {petals,type Galaxy,projection,pathTexture} from './blossom';
import {procession} from "./pod";
import {galaxy} from "./galaxy";
import {waterfall} from "./river";
import {astronaut} from "./astronaut";
import {program,type GL} from '../tour/display';
import {dust} from './dust';
import {eclipse} from './eclipse';
import {pigment,ink} from './pigment';
import type {Sky} from './steer';
import {frame} from './frame.mjs';

export type Moment=ReturnType<typeof frame>;
const vertex=`
out vec2 uv;
void main(){
  vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  uv=vec2(v.x,1.-v.y);
  gl_Position=vec4(2.*v-1.,0.,1.);
}`;
const fragment=ink+`
in vec2 uv;
uniform vec2 screen;
uniform vec4 lens;
uniform float roll;
uniform vec4 timeflow;
uniform float grain;
out vec4 color;

${petals}
${eclipse}
${waterfall}
// The faint blue dust behind the lens is also visible in the whirlpool.
vec3 space(vec2 p){
  vec2 q=rot(.62)*p*vec2(.215,.463);
  vec2 bent=q+marble(q*.386)*.178;
  vec2 wisps=bent+marble(bent*.841)*.102;
  vec4 dye=ore(wisps),mote=ore(wisps*4.);
  float cloud=sat((dye.r-.285)*1.7);
  float wall=1.-smoothstep(.01,.35,abs(dye.r-.706));
  float folds=.39*dye.g+.31*mote.g+.154*mote.r+.166*cloud;
  vec3 hue=mix(vec3(.028,.062,.121),vec3(.133,.222,.345),smoothstep(.52,.838,folds));
  float ribbon=exp(-54.*abs(dye.r+.044*mote.r-.717));
  vec3 nebula=hue*(.283*cloud+wall*sq(folds)*.784+ribbon*sq(folds)*1.084);
  return vec3(.007,.014,.026)+nebula*(.62+.51*mote.b);
}

void main(){
  float pixel=dust(gl_FragCoord.xy);
  vec2 p=(uv-.5)*screen;
  float flow=timeflow.x;
  vec2 d=rot(-roll)*(uv*screen-lens.xy);
  vec2 local=d/lens.zw;
  float radius=length(local);
  vec2 pull=.034*d/(.32+dot(d,d));
  vec3 scene=space(p-pull+vec2(.035,-.096)*flow);
  scene*=1.-.53*dot(uv-.5,uv-.5);
  if(timeflow.w<1.)scene=mix(horizon(scene,local,radius,pixel),scene,timeflow.w);
  if(timeflow.z>0.)scene=cascade(scene,uv*screen,pixel);
  if(bloom>0.){
    vec3 light=flower(uv*screen-chart.xy,fract(pixel+ore(gl_FragCoord.xy/512.).a));
    scene+=light/(1.+.639*light);
  }
  color=vec4(scene+(.013+.045*min(.45,scene.b))*(pixel-.5),1.);
}`;

export function field(gl:GL){
  const shader=program(gl,vertex,fragment);
  const plate=pigment(gl);
  const motes=dust(gl);
  const gyres=galaxy(gl);
  const cat=astronaut(gl);
  const whales=procession(gl);
  const {at}=shader;
  const screen=at('screen'),lens=at('lens'),roll=at('roll'),timeflow=at('timeflow'),grain=at('grain');
  const stars=firstStars(gl);
  const flower=pathTexture(gl),chart=at('chart'),bloom=at('bloom');
  shader.use();gl.uniform1i(at('stroke'),1);
  function paint(box:Sky,f:Moment,drawing?:Galaxy,amount=0){
    const {ring:r}=f,{unit,w,h}=box;
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,plate);
    shader.use();
    if(drawing&&amount>0){
      const {x,y,rx,ry}=projection(box);
      gl.uniform4f(chart,x/unit,y/unit,rx/unit,ry/unit);
      flower.write(drawing);
    }
    gl.uniform1f(bloom,drawing?amount:0);
    gl.uniform2f(screen,w/unit,h/unit);
    gl.uniform4f(lens,r.x/unit,r.y/unit,r.width/unit,r.height/unit);
    gl.uniform1f(roll,r.roll);
    gl.uniform4f(timeflow,f.u,f.turn,f.river,f.vanish);
    gl.uniform1f(grain,Math.min(gl.drawingBufferWidth,gl.drawingBufferHeight));
    gl.drawArrays(gl.TRIANGLES,0,3);
    motes.paint(box,f);
    gyres.paint(box,f);
    whales.paint(box,f);
    if(drawing&&amount>0)stars.paint(box,amount);
    cat.paint(box,f);
  }
  function dispose(){stars.dispose();flower.dispose();whales.dispose();cat.dispose();gyres.dispose();motes.dispose();shader.dispose();gl.deleteTexture(plate)}
  return {paint,pick:whales.pick,dispose};
}
