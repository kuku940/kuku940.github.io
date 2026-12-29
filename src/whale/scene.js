import * as T from 'three'
import { terrain, train, skyWhale } from './models.js'
import { field, direction, track, railKind, clamp } from './world.mjs'
import { lightField } from './light.js'
import { reunion } from './reunion.js'
import { journey, ease } from './journey.mjs'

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
  const lights = lightField(stage, ground, cars, whale, sun)
  const choreograph = reunion(stage, cars, whale)
  const ray = new T.Raycaster(),
    pointer = new T.Vector2()
  const look = new T.Object3D(),
    cab = new T.PerspectiveCamera()
  let aspect = 1,
    dist = 18,
    route,
    quiet = false,
    jumpAt = -100,
    requestedAt = null,
    meetingAt = null,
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
    lights.light(i)
  }
  function refresh(reset = true) {
    if (reset) land.reset(world.edits)
    ground.shape()
    ground.populate(world.edits, clamp(world.age, 0, 4))
    lights.plant(world.edits, land)
    updateLight()
  }
  const committed = new Float32Array(land.values.length)
  function focus(x, y) {
    const rect = canvas.getBoundingClientRect()
    pointer.set((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height)
    ray.setFromCamera(pointer, camera)
    return ray.intersectObjects([ground.mesh, ground.sea])[0]?.point.normalize().toArray()
  }
  function start(ride, instant) {
    quiet = instant
    if (ride) {
      route = journey(land, world.edits, angle)
      seen = false
      meetingAt = null
      jumpAt = -100
      requestedAt = null
      paused = false
      speed = 1
    }
    zoomTo = ride ? 1 : 0
    if (instant) zoom = zoomTo
    return route
  }
  function render(dt, free) {
    if (zoomTo !== zoom) zoom = clamp(zoom + Math.sign(zoomTo - zoom) * dt * 0.72, 0, 1)
    const mix = ease(0, 1, zoom)
    if (!paused || !zoomTo) {
      time += dt
      // Coast on the open stretch for the greeting. Slow down again through a leap.
      const pace =
        free && meetingAt !== null && !quiet
          ? 0.115 + 0.885 * Math.min(ease(5.5, 7, time - meetingAt), ease(2.6, 3.6, time - jumpAt))
          : 1
      const cruise = zoomTo && meetingAt === null ? route.cruise : 0.34
      angle += dt * (zoomTo ? cruise * speed * pace : 0.083)
    }
    const onBoard = !!zoomTo && mix >= 0.98
    if (onBoard && meetingAt === null && angle >= route.encounter) meetingAt = time
    const since = meetingAt === null ? -1 : time - meetingAt
    const signal = onBoard ? ease(0.78, 0.14, route.encounter - angle) : 0
    if (!free) requestedAt = null
    if (onBoard && free && !quiet && requestedAt !== null && !paused) {
      const clear = [-0.36, -0.25, -0.12, 0, 0.12].every(
        (offset) => railKind(land.height(angle + offset), angle + offset) !== 'tunnel',
      )
      if (clear || route.overhead || time - requestedAt > 4) {
        jumpAt = time
        requestedAt = null
      }
    }
    const jump = time - jumpAt
    const leap = quiet || !onBoard || !free || jump >= 3.1 ? 0 : Math.sin((Math.PI * jump) / 3.1) ** 2
    seen = free && onBoard && since >= (quiet ? 0 : 1.48)
    const anticipation = free && onBoard && meetingAt === null && signal > 0.08
    const appear = free && onBoard && since >= 0
    const focusWhale = !quiet && appear ? ease(0, 1.4, since) : 0
    const shade = quiet || !free ? 0 : signal * (1 - ease(0, 1.4, since))
    sun.intensity = [2.38, 2.42, 1][world.sun] * (1 - 0.68 * shade)
    fill.intensity = [1.65, 1.2, 1.04][world.sun] * (1 - 0.51 * shade)
    // Warm the cab and the lantern side of the whale during the night crossing.
    bounce.position.set(1, 0.3, -1).lerp(camera.position, appear ? 0.88 : 0)
    bounce.intensity = [1.08, 1.46, 0.64][world.sun] + (appear && world.sun === 2 ? 0.82 : 0)
    cars.place(angle, time)
    const a = angle - 0.227,
      up = vec(Math.sin(a), 0, Math.cos(a)),
      forward = vec(Math.cos(a), 0, -Math.sin(a))
    look.position.set(...direction(rotation, tilt)).multiplyScalar(dist * orbitDistance)
    look.up.set(0, 1, 0)
    look.lookAt(0, 0, 0)
    const overhead = onBoard && route.overhead ? signal : 0
    cab.position.copy(up).multiplyScalar(track(a) + 1.02 + 1.84 * overhead)
    cab.up.copy(up)
    cab.lookAt(
      cab.position
        .clone()
        .add(forward)
        .addScaledVector(up, -0.38 + focusWhale * 0.11 + leap * 0.47 - overhead * 0.19)
        .addScaledVector(yAxis, aspect > 0.83 ? -0.58 - focusWhale * 0.035 : -0.09 - focusWhale * 0.04),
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
    camera.fov = 42 + mix * 34 + 5 * focusWhale + 12 * leap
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
    const kind = railKind(land.height(a), a)
    choreograph({
      time,
      route,
      signal,
      active: onBoard && (free || route.kind !== 'sky'),
      since,
      jump,
      leap,
      aspect,
      quiet,
      angle: a,
      small: pixelLimit <= 1,
      pixel: renderer.getPixelRatio(),
      free,
    })
    let lamp
    if (whale.visible) lamp = whale.localToWorld(vec(0.31, 0.65, 0.16)).project(camera)
    lights.tick(time, mix, leap, pixelLimit <= 1)
    renderer.render(stage, camera)
    return { seen, lamp, kind, angle, moving: zoom !== zoomTo, anticipation, since, jump, route }
  }
  // Called synchronously just after render. No extra draw, PNG encoding or
  // download on the animation path. Keep at most one bounded canvas per trip.
  function capture() {
    const pic = document.createElement('canvas')
    const scale = Math.min(1, 1440 / Math.max(canvas.width, canvas.height))
    pic.width = Math.round(canvas.width * scale)
    pic.height = Math.round(canvas.height * scale)
    pic.getContext('2d').drawImage(canvas, 0, 0, pic.width, pic.height)
    return pic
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
      // The edit view is authoritative even while the camera is leaving the cab.
      portrait.position.set(...direction(rotation, tilt)).multiplyScalar(19.9)
      portrait.lookAt(0, 0, 0)
      portrait.updateProjectionMatrix()
      const edge = Math.min(768, renderer.capabilities.maxTextureSize)
      // Restore the atmosphere, windows and chimney for the portrait only.
      lights.tick(time, 0, 0, pixelLimit <= 1)
      renderer.setSize(edge, edge, false)
      renderer.render(stage, portrait)
      ctx.drawImage(canvas, 0, 0, side, side)
      moon.visible = dust.visible = true
      lights.tick(time, ease(0, 1, zoom), 0, pixelLimit <= 1)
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
    capture,
    destination() {
      return journey(land, world.edits, angle).name
    },
    answer() {
      if (seen && !quiet) requestedAt = time
    },
    setQuiet(value) {
      quiet = value
      if (value) {
        zoom = zoomTo
        requestedAt = null
        jumpAt = -100
      }
    },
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
