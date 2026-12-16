import {WebGLRenderer,Texture,RepeatWrapping,Scene,OrthographicCamera,SphereGeometry,Mesh,ShaderMaterial} from 'three';

// Render the pair into a fixed-size atlas; the sky and card share the same sprites.
export function suns(image){
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context)return null;
  const renderer=new WebGLRenderer({canvas,context,alpha:true});
  renderer.setSize(512,256,false);
  const camera=new OrthographicCamera(-2,2,1,-1,.1,8);
  camera.position.z=4;
  const scene=new Scene(),geometry=new SphereGeometry(.99,64,40);
  const plasma=new Texture(image);
  plasma.wrapS=RepeatWrapping;
  plasma.needsUpdate=true;
  const stars=[-1,1].map(x=>{
    const material=new ShaderMaterial({
      uniforms:{plasma:{value:plasma},tint:{value:[1,1,1]}},
      vertexShader:`
        varying vec2 coord;
        varying float face;
        void main(){
          coord=uv;
          face=(normalMatrix*normal).z;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 coord;
        varying float face;
        uniform sampler2D plasma;
        uniform vec3 tint;
        void main(){
          float dust=texture2D(plasma,coord).r;
          float hot=smoothstep(.26,.94,dust);
          float rim=pow(1.-clamp(face,0.,1.),2.);
          vec3 color=mix(tint*(.65+.38*dust),vec3(1.),.68*hot+.25*face);
          gl_FragColor=vec4(color+rim*.85,1.);
        }`
    });
    const star=new Mesh(geometry,material);
    star.position.x=x;
    scene.add(star);
    return star;
  });
  return {
    render(colors,time){
      if(context.isContextLost())return null;
      stars.forEach((s,i)=>{
        s.rotation.set(.3,time*(i?-.15:.11),i ? .45 : -.3);
        s.material.uniforms.tint.value=colors[i].map(x=>x/255);
      });
      renderer.render(scene,camera);
      return canvas;
    },
    dispose(){
      stars.forEach(s=>s.material.dispose());
      geometry.dispose();
      plasma.dispose();
      renderer.dispose();
    }
  };
}
