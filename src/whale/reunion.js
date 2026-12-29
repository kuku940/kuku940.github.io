import * as T from 'three'
import { ease } from './journey.mjs'
import { clamp, TAU } from './world.mjs'

// A strip of sky behind the landscape. Transparent fragments are shaded only
// where the opaque scenery did not already fill the depth buffer.
function skyCurtain() {
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms: { mode: { value: 0 }, clock: { value: 0 }, fade: { value: 0 }, aspect: { value: 1 } },
      vertexShader: `varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,.99998,1.);}`,
      fragmentShader: `
      varying vec2 coord;
      uniform float mode, clock, fade, aspect;
      void main(){
        vec2 p=coord;
        float x=(p.x-.5)*aspect;
        float t=clock*.45;
        vec3 light;
        if(mode==1.){
          float r=length(vec2(x+.1*aspect,p.y-.13));
          float band=(r-.58)/.112;
          vec3 rainbow=.57+.43*cos(6.283*(.68*(1.-band)-vec3(.0,.33,.67)));
          float core=smoothstep(-.08,.12,band)*(1.-smoothstep(.88,1.08,band));
          float veil=.22*exp(-13.*abs(r-.64))+.16*exp(-95.*abs(r-.758));
          light=rainbow*(.53*core+veil);
        }else{
          float w=x*3.7+t*.57;
          float curve=.68+.084*sin(w)+.06*cos(w*1.8-t)+.023*sin(2.*w+t);
          float height=p.y-curve;
          float stripe=.76+.14*sin(w*22.+t)+.08*sin(w*37.+2.*t);
          float veil=exp(-abs(height)*7.2)*smoothstep(-.03,.015,height);
          vec3 hue=mix(vec3(.06,1.,.61),vec3(.57,.23,1.),smoothstep(.0,.25,height));
          light=hue*stripe*(.59*veil+.38*exp(-abs(height)*75.));
          light+=vec3(.09,.35,.46)*exp(-abs(height+.045*sin(3.*w)-.08)*18.);
        }
        gl_FragColor=vec4(light,fade*smoothstep(.13,.46,p.y)*smoothstep(.001,.16,max(light.g,max(light.r,light.b))));
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -4
  return sky
}

function sparks(n) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('power', new T.BufferAttribute(new Float32Array(n), 1).setUsage(T.DynamicDrawUsage))
  const points = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { pixel: { value: 1 }, hue: { value: new T.Color() }, fade: { value: 0 } },
      vertexShader: `
      uniform float pixel;
      attribute float power;
      varying float energy;
      void main(){
        energy=power;
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp((5.+power*22.)*pixel*5./max(1.,-p.z),1.,46.);
      }
    `,
      fragmentShader: `
      uniform vec3 hue;
      uniform float fade;
      varying float energy;
      void main(){
        vec2 d=abs(gl_PointCoord-.5)*2.;
        float r=length(d);
        float core=1.-smoothstep(.04,.25,r);
        float flare=max(0.,1.-min(d.x,d.y)*13.-max(d.x,d.y));
        gl_FragColor=vec4(mix(hue,vec3(1.,.97,.78),core),fade*energy*(core+flare+.51*exp(-r*4.)));
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  points.frustumCulled = false
  return points
}

export function reunion(stage, cars, whale) {
  const sky = skyCurtain(),
    motes = sparks(166)
  stage.add(sky, motes)
  const anchor = new T.Matrix4(),
    point = new T.Vector3()
  const up = new T.Vector3(),
    along = new T.Vector3(),
    side = new T.Vector3(),
    downTrack = new T.Vector3()
  const yAxis = new T.Vector3(0, 1, 0)
  const colors = { sky: 0xffb639, rain: 0x9ceaff, lake: 0x5ff8ff, grove: 0xffde43, peak: 0x95ffd5 }
  function pose({ time, route, active, since, jump, leap, aspect, quiet, angle, signal, small, pixel, free }) {
    const theme = route?.kind,
      reach = Math.min(1, aspect * 1.22)
    const entering = quiet ? 1 : ease(0, 1.85, since)
    const glide = quiet ? 0 : Math.sin(time * 1.38)
    const crossing = quiet ? 0 : Math.sin(TAU * clamp(jump / 3.1, 0, 1)) * leap
    const alive = active && free && since >= 0
    const turn = active ? signal : 0
    cars.driver.rotation.y = turn * (0.45 + 0.08 * glide)
    cars.driver.rotation.x = turn * (0.14 + leap * 0.27)
    cars.driver.rotation.z = turn * (-0.17 + 0.06 * glide)
    whale.visible = alive
    sky.visible = turn > 0 && (theme === 'rain' || theme === 'peak')
    if (sky.visible) {
      const u = sky.material.uniforms
      u.mode.value = theme === 'rain' ? 1 : 2
      u.clock.value = quiet ? 0 : time
      u.aspect.value = aspect
      u.fade.value = turn * (0.84 + 0.16 * glide)
    }
    motes.visible = turn > 0
    if (!active || turn === 0) return
    // In the train's tangent plane, +X runs toward the outer window and
    // -Z goes down the valley. The whale flies a separate arc from the cab.
    up.set(Math.sin(angle), 0, Math.cos(angle))
    along.set(Math.cos(angle), 0, -Math.sin(angle))
    const bearing = aspect > 0.83 ? 0.54 : 0.215
    downTrack.copy(along).multiplyScalar(Math.cos(bearing)).addScaledVector(yAxis, -Math.sin(bearing))
    side.copy(downTrack).cross(up)
    anchor.makeBasis(side, up, downTrack.negate()).setPosition(point.copy(up).multiplyScalar(6.5))
    const lake = theme === 'lake'
    const x =
      (1 - entering) * (aspect * 4.75) +
      reach * ((aspect > 0.83 ? 0.42 : -0.2) + 0.25 * Math.sin(0.78 * time) + crossing * 2.5)
    const arc = quiet ? 0 : Math.sin(entering * Math.PI)
    const h = (lake ? 0.03 : 0.47) + glide * 0.21 + (1 - entering) * (lake ? -3.6 : -2.6) + 1.34 * arc + leap * 2.45
    const depth = 6.3 + 3.4 * (1 - entering) + 0.44 * Math.sin(0.63 * time) - leap * 2.2
    const scale = Math.min(1, aspect * 1.07) * (1.12 + 0.038 * glide) * (1 - 0.17 * leap)
    if (alive) {
      whale.position.set(x, h, -depth).applyMatrix4(anchor)
      whale.quaternion.setFromRotationMatrix(anchor)
      whale.rotateZ(-0.04 - 0.37 * (1 - entering) + 0.11 * arc + 0.069 * glide - crossing * 0.7)
      whale.rotateY(-0.15 + crossing * 0.68)
      whale.rotateX(-0.06 + leap * 0.41)
      whale.scale.setScalar(scale)
      whale.stroke(quiet ? 0 : time, leap)
    }
    const attrs = motes.geometry.attributes,
      u = motes.material.uniforms
    u.fade.value = turn
    u.pixel.value = pixel
    u.hue.value.set(colors[theme])
    const count = small ? 78 : 166
    motes.geometry.setDrawRange(0, count)
    const t = quiet ? 1.25 : time
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        k = (i * 0.61803 + 0.083 * t) % 1
      const pulse = 0.54 + 0.39 * Math.sin(a * 18 + t * 2.81)
      if (i % 3 === 0 && alive) {
        // Each fleck lags a little further behind the tail.
        const s = (i * 0.173 + t * 0.41) % 1
        point.set(x + scale * (1.31 + 3.85 * s), h + 0.17 + Math.sin(a + s * 5) * s * 0.64, -depth + Math.cos(a) * s)
        attrs.power.setX(i, (1 - s) * pulse)
      } else if (leap > 0 && i % 2) {
        const s = clamp((jump - 0.57 - (i % 17) * 0.019) / 3.08, 0, 1)
        point.set(
          reach * (s * 8 * Math.cos(a) + 0.42),
          2.27 + Math.sin(a) * s * 3 - 4 * s * s,
          -4.3 + Math.cos(a * 18) * s * 2,
        )
        attrs.power.setX(i, Math.min(1, leap * 6) * pulse)
      } else if (theme === 'grove') {
        const phi = a * 23 + t * 0.26
        point.set(
          Math.sin(phi) * reach * 3.6,
          (k - 0.48) * 3.6 + 0.35 * Math.cos(phi * 2),
          -3.1 + Math.cos(a * 4) * 1.6,
        )
        attrs.power.setX(i, (0.29 + 0.8 * pulse) * Math.sin(Math.PI * k))
      } else if (lake && i % 2) {
        point.set(Math.sin(a) * reach * 4, -1.78 + k * (1 - k) * 7.4, -(2.7 + 1.91 * Math.cos(a)))
        attrs.power.setX(i, (0.45 + pulse) * (1 - k))
      } else {
        point.set(
          Math.sin(a) * reach * 6 + 0.3 * Math.sin(t + i),
          (theme === 'grove' ? 4.2 : 6.7) * k - 1.88,
          -1.4 - 7.6 * ((i * 0.1237) % 1),
        )
        attrs.power.setX(i, pulse * Math.sin(Math.PI * k) * (theme === 'grove' ? 1 : 0.62))
      }
      point.applyMatrix4(anchor)
      attrs.position.setXYZ(i, point.x, point.y, point.z)
    }
    attrs.power.needsUpdate = attrs.position.needsUpdate = true
  }
  return pose
}
