import type {GL} from '../tour/display';

// Seamless pigment and mineral dust, built once. Each octave shares
// interpolation weights across rows and wraps on a power-of-two lattice.
export function pigment(gl:GL){
  const n=512;
  let seed=19182351;
  function dust(){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    return (seed>>>0)/4294967296;
  }
  const texels=new Uint8ClampedArray(n*n*4);
  const curves=new Float32Array(n*n*2);
  for(let i=0;i<n*n;i++){
    texels[4*i+2]=dust()*255;
    texels[4*i+3]=dust()*255;
  }
  for(let layer=0;layer<6;layer++){
    const cells=8<<layer,step=n/cells;
    const fraction=Float32Array.from({length:step},(_,i)=>{
      const x=i/step;return x*x*(3-2*x);
    });
    const grid=Float32Array.from({length:cells*cells},()=>dust()-.5);
    const amp=172*.652**layer;
    const sharp=69*.893**layer;
    for(let y=0,k=0;y<n;y++){
      const row=(y/step|0)*cells,below=(row+cells)%grid.length;
      const v=fraction[y%step];
      for(let x=0;x<n;x+=step){
        const col=x/step,right=(col+1)%cells;
        const a=grid[row+col]*(1-v)+grid[below+col]*v;
        const b=grid[row+right]*(1-v)+grid[below+right]*v;
        for(let i=0;i<step;i++){
          const t=a+(b-a)*fraction[i];
          curves[k++]+=amp*t;
          curves[k++]+=sharp*(.431-2*Math.abs(t));
        }
      }
    }
  }
  for(let i=0;i<n*n;i++){
    texels[i*4]=128+curves[i*2];
    texels[i*4+1]=97+curves[i*2+1];
  }
  const texture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA, n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(texels.buffer));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}

export const ink=`
uniform highp sampler2D stone;
vec4 ore(vec2 p){return textureLod(stone,p,0.);}
vec2 marble(vec2 p){return vec2(ore(p).r,ore(p+vec2(.291,.477)).r)-.5;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float dust(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
const vec3 gilt=vec3(1.,.682,.357);
const vec3 fire=vec3(1.,.466,.142);
const vec3 frost=vec3(.356,.685,.982);
`;
