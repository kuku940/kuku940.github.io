import * as T from 'three'
import { terrain, train, skyWhale } from './models.js'
import { field, direction, track, TAU, railKind, clamp } from './world.mjs'

const yAxis = new T.Vector3(0, 1, 0)
const vec = (...values) => new T.Vector3(...values)
export function build(canvas, world, moonColor) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  const stage = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.035, 160)
  const land = field(),
    ground = terrain(stage, land),
    cars = train(stage),
    whale = skyWhale()
  const sun = new T.DirectionalLight(0xffecd4, 2.5),
    fill = new T.HemisphereLight(0xfff6d9, 0x9ab6ff, 1.8)
  const bounce = new T.DirectionalLight(0xffb063, 1.5)
  bounce.position.set(1, 0.3, -1)
  const stars = new T.BufferGeometry(),
    points = []
  for (let i = 0; i < 1500; i++) {
    const v = vec(...direction(i * 2.399963, Math.asin((i + 0.5) / 750 - 1))).multiplyScalar(
      42 + 12 * Math.cos(i * 0.762),
    )
    points.push(...v.toArray())
  }
  stars.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const dust = new T.Points(
    stars,
    new T.PointsMaterial({ size: 0.117, color: 0xfff0bc, transparent: true, opacity: 0.77 }),
  )
  const moon = new T.Group()
  moon.add(
    new T.Mesh(
      new T.SphereGeometry(0.61, 32, 18),
      new T.MeshStandardMaterial({
        color: moonColor || 0xffba42,
        emissive: moonColor || 0xff932d,
        emissiveIntensity: 0.34,
      }),
    ),
  )
  const ring = new T.Mesh(
    new T.RingGeometry(0.81, 1.17, 64),
    new T.MeshBasicMaterial({ color: moonColor || 0xffec9f, side: T.DoubleSide }),
  )
  ring.rotation.x = 1.33
  moon.add(ring)
  stage.add(dust, sun, fill, bounce, moon, whale)
  const ray = new T.Raycaster(),
    pointer = new T.Vector2()
  const look = new T.Object3D(),
    cab = new T.PerspectiveCamera()
  let aspect = 1,
    dist = 18,
    encounter = -1,
    meetingAt = 0,
    zoom = 0,
    time = 0,
    angle = 0.43,
    speed = 1,
    zoomTo = 0,
    seen = false
  let rotation = 0.15,
    tilt = 0.36,
    paused = false,
    pixelLimit = 1.65
  let orbitDistance = 1
  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight)
    renderer.setPixelRatio(Math.min(devicePixelRatio, pixelLimit, Math.sqrt(1840000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = aspect = w / h
    const target = Math.max(1, Math.min(aspect * 1.18, 1.25))
    dist = Math.max(19, 6.96 / Math.sin(Math.atan(0.384 * Math.min(aspect * 0.94, 0.78 * target))))
  }
  function updateLight() {
    const i = world.sun
    sun.position.set(
      ...[
        [-4, 6, 3],
        [5, 1, 2],
        [-2, 3, -1],
      ][i],
    )
    sun.color.set([0xfff1de, 0xffb06d, 0xa2dbff][i])
    sun.intensity = [2.38, 2.42, 1][i]
    fill.color.set([0xfffada, 0xffcdce, 0x92b3ff][i])
    fill.intensity = [1.65, 1.2, 1.04][i]
    bounce.intensity = [1.08, 1.46, 0.64][i]
  }
  function refresh(reset = true) {
    if (reset) land.reset(world.edits)
    ground.shape()
    ground.populate(world.edits, clamp(world.age, 0, 4))
    updateLight()
  }
  const committed = new Float32Array(land.values.length)
  function focus(x, y) {
    const rect = canvas.getBoundingClientRect()
    pointer.set((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height)
    ray.setFromCamera(pointer, camera)
    return ray.intersectObjects([ground.mesh, ground.sea])[0]?.point.normalize().toArray()
  }
  function plan() {
    encounter = -1
    for (let n = 18; n < 145; n++) {
      const a = angle + (n * TAU) / 144
      const k = railKind(land.height(a), a)
      if (k === 'bridge' || (k === 'land' && railKind(land.height(a - 0.15), a - 0.15) === 'tunnel')) {
        encounter = a
        break
      }
    }
    if (encounter < 0) encounter = angle + 1.14
  }
  function start(ride, instant) {
    if (ride) {
      plan()
      seen = false
      paused = false
      speed = 1
    }
    zoomTo = ride ? 1 : 0
    if (instant) zoom = zoomTo
  }
  function render(dt, free) {
    if (zoomTo !== zoom) zoom = clamp(zoom + Math.sign(zoomTo - zoom) * dt * 0.72, 0, 1)
    const mix = zoom * zoom * (3 - 2 * zoom)
    if (!paused || !zoomTo) {
      time += dt
      angle += dt * (zoomTo ? 0.34 * speed : 0.083)
    }
    cars.place(angle, time)
    const a = angle - 0.227,
      up = vec(Math.sin(a), 0, Math.cos(a)),
      forward = vec(Math.cos(a), 0, -Math.sin(a))
    look.position.set(...direction(rotation, tilt)).multiplyScalar(dist * orbitDistance)
    look.up.set(0, 1, 0)
    look.lookAt(0, 0, 0)
    cab.position.copy(up).multiplyScalar(track(a) + 1.02)
    cab.up.copy(up)
    cab.lookAt(
      cab.position
        .clone()
        .add(forward)
        .addScaledVector(up, -0.38)
        .addScaledVector(yAxis, aspect > 0.83 ? -0.58 : -0.09),
    )
    // Camera looks along local -Z. Travel to a chase position above the rails,
    // then down into the car, so the flight never cuts through the globe.
    const station = up.clone().multiplyScalar(13).addScaledVector(forward, -3)
    const carriage = cab.position
      .clone()
      .addScaledVector(forward, aspect > 0.83 ? -0.14 : -0.38)
      .addScaledVector(yAxis, aspect > 0.83 ? -0.25 : -0.165)
    const outer = look.position.clone().normalize()
    const axis = vec().crossVectors(outer, up).normalize()
    if (mix < 0.68) {
      const u = mix / 0.68
      camera.position
        .copy(outer)
        .applyAxisAngle(axis, outer.angleTo(up) * u)
        .multiplyScalar(T.MathUtils.lerp(look.position.length(), station.length(), u))
        .addScaledVector(forward, -3 * u)
    } else camera.position.lerpVectors(station, carriage, (mix - 0.68) / 0.32)
    const flightLook = vec().copy(camera.position).negate().normalize()
    const flightUp = look.up.clone()
    camera.up.copy(flightUp)
    camera.lookAt(camera.position.clone().add(flightLook))
    if (mix > 0.44) camera.quaternion.slerp(cab.quaternion, clamp((mix - 0.44) / 0.56, 0, 1))
    camera.fov = 42 + mix * 34
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const near = vec(aspect * (0.285 - 0.79 * mix), 0.19 + 0.32 * mix, -1)
      .normalize()
      .multiplyScalar(16)
    moon.position.copy(near).applyQuaternion(camera.quaternion).add(camera.position)
    moon.quaternion.copy(camera.quaternion)
    moon.rotateZ(0.39)
    moon.scale.setScalar(Math.min(1, aspect * 1.2))
    dust.rotation.y = time * 0.002
    if (!free) seen = false
    if (free && zoomTo && !seen && angle > encounter && mix >= 0.98 && railKind(land.height(a), a) !== 'tunnel') {
      seen = true
      meetingAt = time
    }
    const since = time - meetingAt
    whale.visible = !!zoomTo && seen && mix > 0.93
    let lamp
    if (whale.visible) {
      const approach = clamp(since / 2.25, 0, 1)
      const span = Math.min(1, aspect * 1.19)
      const x = (1 - approach) ** 2 * 9 * aspect + span * 0.29 * Math.sin(since * 0.83)
      whale.position
        .set(x, 1.79 + 0.16 * Math.sin(since * 1.7), -5.9)
        .applyQuaternion(camera.quaternion)
        .add(camera.position)
      whale.quaternion.copy(camera.quaternion)
      whale.rotateZ(-0.08 + 0.072 * Math.sin(since * 1.48))
      whale.rotateY(-0.15)
      whale.scale.setScalar(span * (1.1 + 0.077 * Math.sin(since)))
      whale.stroke(time)
      lamp = whale.localToWorld(vec(0.31, 0.65, 0.16)).project(camera)
    }
    renderer.render(stage, camera)
    return { seen, lamp, kind: railKind(land.height(a), a), angle, moving: zoom !== zoomTo }
  }
  function snapshot(avatar) {
    const square = document.createElement('canvas'),
      side = avatar ? 480 : Math.min(1800, canvas.width)
    square.width = side
    square.height = avatar ? side : Math.round(side / camera.aspect)
    const ctx = square.getContext('2d')
    if (avatar) {
      dust.visible = moon.visible = false
      const portrait = camera.clone()
      portrait.aspect = 1
      portrait.fov = 42
      portrait.position.normalize().multiplyScalar(19.9)
      portrait.lookAt(0, 0, 0)
      portrait.updateProjectionMatrix()
      const edge = Math.min(768, renderer.capabilities.maxTextureSize)
      renderer.setSize(edge, edge, false)
      renderer.render(stage, portrait)
      ctx.drawImage(canvas, 0, 0, side, side)
      moon.visible = dust.visible = true
      resize()
      renderer.render(stage, camera)
    } else {
      renderer.render(stage, camera)
      ctx.drawImage(canvas, 0, 0, side, square.height)
    }
    return square
  }
  resize()
  refresh()
  return {
    render,
    resize,
    refresh,
    focus,
    land,
    updateLight,
    snapshot,
    start,
    plan,
    rotate(dx, dy) {
      rotation += dx
      tilt = clamp(tilt + dy, -1.42, 1.42)
    },
    zoom(d) {
      orbitDistance = clamp(orbitDistance + d, 0.72, 1.27)
    },
    setSpeed(s) {
      speed = s
    },
    pause(value) {
      paused = value
    },
    reduce() {
      if (pixelLimit > 1) {
        pixelLimit = Math.max(1, pixelLimit - 0.35)
        resize()
      }
    },
    reshape: ground.shape,
    beginStroke() {
      committed.set(land.values)
    },
    preview(edit) {
      land.values.set(committed)
      land.apply(edit)
      ground.shape()
    },
    trainAt(x, y) {
      const r = canvas.getBoundingClientRect()
      pointer.set(((x - r.left) * 2) / r.width - 1, 1 - ((y - r.top) * 2) / r.height)
      ray.setFromCamera(pointer, camera)
      const first = ray.intersectObjects([cars.engine, cars.coach, ground.mesh, ground.sea], true)[0]
      return first?.object.parent === cars.engine || first?.object.parent === cars.coach
    },
  }
}
