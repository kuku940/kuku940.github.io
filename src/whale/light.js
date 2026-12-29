import * as T from 'three'
import { R } from './world.mjs'

// The lake uses the same mesh as the globe. Depth comes from the actual
// brush strokes. Reflections use the moving train and whale, not a second pass.
export function lake() {
  return new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      tint: { value: new T.Color() },
      gleam: { value: new T.Color() },
      keyLight: { value: new T.Vector3() },
      engine: { value: new T.Vector3() },
      visiting: { value: false },
      whaleSpace: { value: new T.Matrix4() },
    },
    vertexShader: `
      attribute float depthBelow;
      varying float depth;
      varying vec3 pos;
      void main(){
        depth=depthBelow;
        pos=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying float depth;
      varying vec3 pos;
      uniform float clock;
      uniform vec3 keyLight, tint, gleam, engine;
      uniform bool visiting;
      uniform mat4 whaleSpace;
      void main(){
        vec3 n=normalize(pos);
        vec3 eye=normalize(cameraPosition-pos);
        float facing=clamp(dot(eye,n),0.,1.);
        float weave=sin(dot(pos,vec3(8.,31.,13.))+clock*1.68);
        float wave=sin(dot(pos,vec3(13.,-39.,10.))-clock*2.5+weave*.71);
        vec3 ray=reflect(-eye,normalize(n+.023*vec3(weave,wave,-wave)));
        float light=max(0.,dot(n,keyLight));
        float d=max(0.,depth+.012*wave);
        vec3 sea=mix(vec3(.105,.81,.69),vec3(.002,.38,.51),smoothstep(.0,.19,d));
        sea=mix(sea,vec3(.008,.079,.34),smoothstep(.14,.61,d));
        sea=sea*tint*(.66+.48*light)+vec3(.03,.19,.34)*pow(1.-facing,3.);
        float surf=1.-smoothstep(.002,.035,d);
        surf+=.45*(1.-smoothstep(.001,.009,abs(d-.053-.018*weave)));
        sea=mix(sea,vec3(.87,1.,.97)*sqrt(tint),clamp(surf,0.,1.));
        float glint=pow(max(0.,dot(ray,keyLight)),38.);
        float ripple=smoothstep(.88,1.,wave)*smoothstep(.25,.82,weave);
        sea+=gleam*(glint*(.42+ripple)+.32*ripple);
        vec3 offset=engine-pos;
        float hit=length(offset-ray*max(0.,dot(offset,ray)));
        sea+=vec3(.95,.31,.038)*(1.-smoothstep(.16,.43,hit))*(.51+.25*wave);
        if(visiting){
          vec3 origin=((whaleSpace*vec4(pos,1.)).xyz+vec3(.56,0.,0.))*vec3(.47,1.58,1.43);
          vec3 travel=normalize((whaleSpace*vec4(ray,0.)).xyz*vec3(.47,1.58,1.43));
          float distanceToWhale=length(origin+travel*max(0.,-dot(origin,travel)));
          sea=mix(sea,gleam,.56*(1.-smoothstep(.79,1.18,distanceToWhale)));
        }
        gl_FragColor=vec4(sea,1.);
        #include <colorspace_fragment>
      }
    `,
  })
}

let soft
export function glow(parent, color, size, position) {
  if (!soft) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 80
    const c = canvas.getContext('2d'),
      g = c.createRadialGradient(40, 40, 0, 40, 40, 40)
    for (const [r, a] of [
      [0, 1],
      [0.1, 0.74],
      [0.28, 0.32],
      [0.54, 0.085],
      [1, 0],
    ])
      g.addColorStop(r, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 80, 80)
    soft = new T.CanvasTexture(canvas)
  }
  const obj = new T.Sprite(
    new T.SpriteMaterial({ map: soft, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  )
  obj.scale.set(size, size, 1)
  obj.position.set(...position)
  parent.add(obj)
  return obj
}

export function lightField(scene, ground, cars, whale, sun) {
  // Back faces make a single feathered rim outside the silhouette.
  const halo = new T.Mesh(
    new T.SphereGeometry(R + 1.65, 48, 32),
    new T.ShaderMaterial({
      transparent: true,
      side: T.BackSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { sky: { value: new T.Color() }, keyLight: { value: new T.Vector3() } },
      vertexShader: `
      varying vec3 pos;
      void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
      fragmentShader: `
      varying vec3 pos;
      uniform vec3 keyLight, sky;
      void main(){
        vec3 dir=normalize(cameraPosition-pos);
        float r=length(cross(dir,pos));
        float rim=max(0.,r-5.02);
        float sun=clamp(dot(normalize(pos+dir*dot(dir,-pos)),keyLight),0.,1.);
        float a=(.6+.36*sun)*exp(-rim*2.25)*(1.-smoothstep(1.1,1.61,rim));
        gl_FragColor=vec4(mix(sky,vec3(1.,.86,.49),sun*sun),a);
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  scene.add(halo)
  const windows = glow(scene, 0xffad38, 2.45, [0, 0, 0])
  const lamp = glow(whale, 0xff9b16, 1.6, [0.31, 0.69, 0.29])
  const nose = glow(cars.engine, 0xffce53, 1.25, [0, 0.48, 0.56])
  const sea = ground.sea.material.uniforms
  const centres = []
  const glints = new T.BufferGeometry()
  const dots = new T.BufferAttribute(new Float32Array(72 * 3), 3).setUsage(T.DynamicDrawUsage)
  glints.setAttribute('position', dots)
  const fireflies = new T.Points(
    glints,
    new T.PointsMaterial({
      color: 0xffcf42,
      map: soft,
      size: 0.26,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  fireflies.frustumCulled = false
  scene.add(fireflies)
  function plant(edits, land) {
    centres.length = 0
    for (let j = edits.length - 1; j >= 0 && centres.length < 12; j--) {
      const [x, y, z, , type] = edits[j]
      if (type !== 1) continue
      const height = land.height(Math.atan2(x, z), Math.asin(y))
      if (height > 0.02 && height <= 1.02) centres.push(new T.Vector3(x, y, z).multiplyScalar(R + height + 0.52))
    }
    glints.setDrawRange(0, centres.length * 6)
  }
  function light(i) {
    halo.material.uniforms.sky.value.set([0x43ddff, 0xff8a69, 0x727aff][i])
    halo.material.uniforms.keyLight.value.copy(sun.position).normalize()
    sea.keyLight.value.copy(sun.position).normalize()
    sea.tint.value.set([0xffffff, 0xf2b6d9, 0x6078bf][i])
    sea.gleam.value.set([0xd7ffff, 0xffc265, 0x87eaff][i])
    fireflies.material.opacity = [0, 0.62, 0.98][i]
    windows.position.copy(ground.windowLight)
    windows.material.opacity = [0.21, 0.92, 1][i]
    nose.material.opacity = [0.24, 0.63, 0.97][i]
  }
  function tick(time, mix, flash, small) {
    halo.visible = mix < 0.3
    sea.clock.value = time
    sea.visiting.value = whale.visible && !small
    if (sea.visiting.value) sea.whaleSpace.value.copy(whale.matrixWorld).invert()
    sea.engine.value.setFromMatrixPosition(cars.engine.matrix)
    lamp.scale.setScalar(1.6 + flash * 1.4)
    lamp.material.opacity = 0.77 + 0.14 * Math.sin(time * 4)
    fireflies.visible = !small && centres.length > 0 && fireflies.material.opacity > 0
    if (fireflies.visible) {
      for (let j = 0; j < centres.length * 6; j++) {
        const p = centres[Math.floor(j / 6)],
          a = time * 0.71 + j * 12.95
        dots.setXYZ(
          j,
          p.x + 0.46 * Math.sin(a),
          p.y + 0.44 * Math.sin(j + a * 1.21),
          p.z + 0.32 * Math.cos(2 * j + a * 0.82),
        )
      }
      dots.needsUpdate = true
    }
    windows.visible = mix < 0.5
    ground.breeze.value = time
    ground.chimney.visible = !small && mix < 0.28
    if (ground.chimney.visible)
      ground.chimney.children.forEach((p, i) => {
        const u = (time * 0.38 + i / 5) % 1
        p.position.set(0.45 + 0.62 * u * u, 1.42 + u * 1.3, -0.2 + Math.sin(u * 5) * 0.08)
        p.scale.setScalar(0.26 + 0.69 * u)
        p.material.opacity = (1 - u) * 0.72
      })
  }
  return { light, tick, plant }
}
