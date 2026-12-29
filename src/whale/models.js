import * as T from 'three'
import { lake, glow } from './light.js'
import { R, track, cols, rows, count, clamp, direction, TAU, railKind, runoff } from './world.mjs'
const v = (...a) => new T.Vector3(...a)
const yAxis = v(0, 1, 0)
const shapes = {
  box: new T.BoxGeometry(),
  round: new T.IcosahedronGeometry(1, 1),
  stone: new T.IcosahedronGeometry(1, 0),
  cone: new T.ConeGeometry(1, 1, 8),
  pole: new T.CylinderGeometry(1, 1, 1, 10),
}
const matte = new T.MeshStandardMaterial({ roughness: 0.89, flatShading: true })
const bright = new T.MeshBasicMaterial()
const c = new T.Color()
// Batch little wooden parts by shape, independent of the number of trees or sleepers.
function kit(parent, needles = matte) {
  const buckets = new Map(),
    piece = new T.Object3D()
  function add(shape, color, position, size, rotation = [], frame = null, glow = false) {
    const name = shape + (glow ? 'Light' : '')
    if (!buckets.has(name)) buckets.set(name, { shape, glow, items: [] })
    piece.position.set(...position)
    piece.scale.set(...size)
    piece.rotation.set(...(rotation.length ? rotation : [0, 0, 0]))
    piece.updateMatrix()
    if (frame) piece.matrix.premultiply(frame)
    buckets.get(name).items.push([piece.matrix.clone(), color])
  }
  function commit() {
    for (const { shape, glow, items } of buckets.values()) {
      const mesh = new T.InstancedMesh(shapes[shape], glow ? bright : shape === 'cone' ? needles : matte, items.length)
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, c.set(color))
      })
      parent.add(mesh)
    }
  }
  return { add, commit }
}
function clear(group) {
  for (const mesh of group.children) mesh.dispose()
  group.clear()
}
function frame(theta, lat, r) {
  const up = v(...direction(theta, lat))
  const front = v(Math.cos(theta), 0, -Math.sin(theta))
  return new T.Matrix4().makeBasis(up.clone().cross(front), up, front).setPosition(up.clone().multiplyScalar(r))
}
export function terrain(parent, map) {
  const g = new T.BufferGeometry(),
    positions = new Float32Array(count * 3),
    colors = new Float32Array(count * 3),
    indices = []
  for (let j = 0; j < rows; j++)
    for (let k = 0; k < cols; k++) {
      const i = j * (cols + 1) + k,
        a = i + cols + 1
      indices.push(i, i + 1, a, a, i + 1, a + 1)
    }
  g.setIndex(indices)
  g.setAttribute('position', new T.BufferAttribute(positions, 3))
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }))
  const water = g.clone()
  water.deleteAttribute('color')
  const depths = new T.BufferAttribute(new Float32Array(count), 1)
  water.setAttribute('depthBelow', depths)
  const sea = new T.Mesh(water, lake())
  const breeze = { value: 0 },
    needles = matte.clone()
  needles.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze
    shader.vertexShader =
      'uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      transformed.x += .08*(position.y+.5)*sin(breeze*1.75+instanceMatrix[3].x*1.6+instanceMatrix[3].z);
    `,
      )
  }
  const windowLight = v()
  const chimney = new T.Group()
  parent.add(chimney)
  for (let i = 0; i < 5; i++) glow(chimney, 0xfff4de, 1, [0, 0, 0])
  for (let i = 0; i < count * 3; i++) water.attributes.position.array[i] = map.normals[i] * R
  parent.add(mesh, sea)
  const flora = new T.Group(),
    line = new T.Group()
  parent.add(flora, line)
  const palette = [0xffedbb, 0xebd895, 0xb0cb47, 0x67ae40, 0x28976a, 0x47664d, 0xa2724c, 0xd79e79, 0xfff9e4]
  const levels = [0, 0.069, 0.19, 0.39, 0.65, 0.78, 0.95, 1.23]
  function shape() {
    for (let i = 0; i < count; i++) {
      let h = clamp(map.values[i], -0.8, 2),
        y = map.normals[3 * i + 1]
      const t = ((i % (cols + 1)) * TAU) / cols
      // A narrow cutting always leaves the track bed clear. Tall hills grow a vaulted roof.
      if (Math.abs(y) < 0.108) h = Math.min(h, track(t) - R - 0.12)
      for (let j = 0; j < 3; j++) positions[3 * i + j] = map.normals[3 * i + j] * (R + h)
      depths.array[i] = -h
      let band = 0
      while (h > levels[band]) band++
      c.set(palette[band]).multiplyScalar(0.9 + 0.12 * Math.sin(i * 732.17))
      c.toArray(colors, i * 3)
    }
    depths.needsUpdate = true
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true
    g.computeBoundingSphere()
  }
  function populate(edits, age) {
    clear(flora)
    clear(line)
    const trees = kit(flora, needles),
      rails = kit(line)
    let seed = 48271
    const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    function pine(t, lat, s) {
      const h = map.height(t, lat)
      if (h < 0.04 || h > 1.02 || Math.abs(lat) < 0.16) return
      const m = frame(t, lat, R + h - 0.056)
      const add = (...args) => trees.add(...args, [], m)
      add('round', 0x527c35, [0, 0.038, 0], [s * 0.38, 0.067, s * 0.36])
      add('pole', 0x844323, [0, s * 0.23, 0], [s * 0.07, s * 0.56, s * 0.07])
      const set = rand() < 0.5 ? [0x064f4b, 0x087259, 0x2c9764] : [0x116552, 0x2e934f, 0x86b843]
      for (let i = 0; i < 3; i++)
        add('cone', set[i], [0, s * (0.45 + i * 0.234), 0], [s * (0.35 - i * 0.064), s * 0.57, s * (0.35 - i * 0.064)])
    }
    for (let i = 0; i < 990; i++) {
      const t = rand() * TAU,
        lat = Math.asin(rand() * 2 - 1),
        h = map.height(t, lat)
      if (h < -0.04) {
        const size = 0.04 + 0.16 * rand()
        if (i % 3 !== 0) continue
        trees.add(
          'round',
          i % 2 ? 0x9dfaed : 0xfffbcc,
          [0, 0, 0],
          [0.024, 0.012, size],
          [],
          frame(t, lat, R + 0.01),
          i % 2 === 1,
        )
        continue
      }
      if (Math.abs(lat) < 0.16 || h < 0.01) continue
      if (i < 325) pine(t, lat, 0.24 + rand() * 0.54)
      else {
        const s = 0.027 + rand() * 0.05
        trees.add(
          'stone',
          h > 0.64 ? 0xb49775 : i % 2 ? 0xffd953 : 0xffecb5,
          [0, 0.02, 0],
          [s, s * 1.4, s],
          [],
          frame(t, lat, R + h),
        )
      }
    }
    for (const spring of edits.filter((e) => e[4] === 2).slice(-8)) {
      const flow = runoff(map, spring)
      const source = flow[0]
      const site = frame(source.lon, source.lat, R + Math.max(0, source.h))
      for (let j = -1; j <= 1; j++) {
        trees.add('round', 0xfff8e9, [0.18 * j, 0.94 - 0.07 * Math.abs(j), 0], [0.24, 0.2, 0.24], [], site)
      }
      for (let i = 0; i < 7; i++) {
        trees.add(
          'pole',
          0x94ecff,
          [0.19 * Math.sin(i * 7), 0.16 + i * 0.08, 0.13 * Math.cos(i * 3)],
          [0.011, 0.105, 0.011],
          [],
          site,
          true,
        )
      }
      let previous
      for (const { lon, lat, h } of flow) {
        const alt = Math.abs(Math.sin(lat)) < 0.108 ? Math.min(track(lon) - R - 0.12, h) : h
        const point = v(...direction(lon, lat)).multiplyScalar(R + Math.max(0.01, alt) + 0.035)
        if (previous) {
          const length = previous.distanceTo(point)
          const midway = previous.clone().lerp(point, 0.5)
          const orientation = new T.Quaternion().setFromUnitVectors(yAxis, previous.clone().sub(point).normalize())
          const step = new T.Matrix4().makeRotationFromQuaternion(orientation).setPosition(midway)
          trees.add('pole', 0x35c9ed, [0, 0, 0], [0.078, length + 0.05, 0.078], [], step)
          trees.add('round', 0xc4f9ff, [0, length / 2, 0], [0.058, 0.041, 0.078], [], step, true)
        }
        previous = point
      }
      const basin = flow.at(-1)
      if (basin.h > 0 && Math.abs(basin.lat) > 0.12)
        trees.add('round', 0x25bbd1, [0, 0.035, 0], [0.27, 0.068, 0.24], [], frame(basin.lon, basin.lat, R + basin.h))
    }
    for (const [x, y, z, , plant] of edits)
      if (plant === 1) {
        for (let i = 0; i < 9; i++)
          pine(
            Math.atan2(x, z) + Math.sin(i * 2.4) * 0.045 * Math.sqrt(i),
            Math.asin(y) + Math.cos(i * 2.4) * 0.048 * Math.sqrt(i),
            0.42 + rand() * 0.23 + age * 0.03,
          )
      }
    for (let i = 0; i < 44; i++) pine(-0.8 + rand() * 0.5, 0.2 + rand() * 0.56, 0.26 + rand() * 0.55)
    // Tiny observatory on the hillside, with a lit window, door and chimney.
    const house = frame(0.45, 1.02, R + Math.max(0, map.height(0.45, 1.02)))
      .multiply(new T.Matrix4().makeRotationY(-1.45))
      .scale(v(1.24, 1.24, 1.24))
    windowLight.set(0, 0.52, 0.48).applyMatrix4(house)
    house.decompose(chimney.position, chimney.quaternion, chimney.scale)
    const block = (color, p, size, rot = [], lit = false) => trees.add('box', color, p, size, rot, house, lit)
    block(0x885332, [0, 0.035, 0], [0.89, 0.69, 0.82])
    block(0x613d2a, [0, 0.43, -0.38], [0.21, 0.45, 0.05])
    for (const side of [-1, 1]) {
      block(0x634028, [side * 0.26, 0.52, -0.38], [0.206, 0.24, 0.06])
      block(0xffdf9d, [side * 0.26, 0.52, -0.42], [0.155, 0.2, 0.02], [], true)
      block(0xffdda0, [side * 0.4, 0.94, 0.23], [0.18, 0.075, 0.21])
    }
    block(0xffce73, [0, 0.5, 0], [0.85, 0.56, 0.72])
    block(0xb3462d, [0.23, 0.88, 0], [0.68, 0.12, 0.95], [0, 0, -0.55])
    block(0xce5330, [-0.23, 0.88, 0], [0.68, 0.12, 0.95], [0, 0, 0.55])
    block(0x764131, [0.21, 0.96, 0.16], [0.18, 0.55, 0.19])
    block(0x663f2a, [-0.44, 0.42, -0.12], [0.07, 0.39, 0.22])
    block(0xffed91, [-0.45, 0.56, 0.16], [0.08, 0.21, 0.19], [], true)
    block(0xffe59a, [0, 0.52, 0.37], [0.34, 0.22, 0.02], [], true)
    const N = 176,
      span = TAU / N
    for (let i = 0; i < N; i++) {
      const t = i * span,
        r = track(t),
        h = map.height(t),
        m = frame(t, 0, r),
        kind = railKind(h, t)
      const b = (col, p, size, rot = [], lit = false) => rails.add('box', col, p, size, rot, m, lit)
      const len = r * span * 1.05
      b(i % 2 ? 0x87472c : 0xb16c38, [0, -0.062, 0], [0.68, 0.09, len * 0.68])
      for (const side of [-1, 1]) {
        b(0x482320, [side * 0.22, -0.12, 0], [0.12, 0.13, len])
        b(0xffc269, [side * 0.18, 0.008, 0], [0.049, 0.05, len])
      }
      if (i % 2 === 0) {
        const drop = r - R - Math.max(-0.11, Math.min(h, r - R - 0.15)) + 0.08
        for (const side of [-1, 1]) b(0x854028, [side * 0.22, -drop / 2 - 0.08, 0], [0.066, drop, 0.09])
        if (kind === 'bridge') b(0xd68648, [0, -drop * 0.6, 0], [0.06, 0.07, 0.66], [0.75, 0, 0])
      }
      if (kind === 'tunnel') {
        for (let j = 0; j < 9; j++) {
          const a = (j * Math.PI) / 8
          b(
            i % 4 ? 0x695656 : 0xb87543,
            [0.78 * Math.cos(a), 0.24 + 1.27 * Math.sin(a), 0],
            [0.23, 0.52, len * 1.25],
            [0, 0, a],
          )
        }
        if (i % 4 === 0) b(0xffdf8a, [0, 1.35, 0], [0.15, 0.062, 0.08], [], true)
      } else if (i % 10 === 0) {
        b(0x653625, [0.39, 0.24, 0], [0.028, 0.56, 0.03])
        b(0xffde84, [0.39, 0.56, 0], [0.1, 0.14, 0.1], [], true)
        rails.add('cone', 0xaa4c25, [0.39, 0.67, 0], [0.12, 0.095, 0.12], [], m)
      }
    }
    trees.commit()
    rails.commit()
  }
  return { shape, populate, mesh, sea, chimney, windowLight, breeze }
}

export function train(parent) {
  const driver = new T.Group()
  function car(engine) {
    const group = new T.Group()
    parent.add(group)
    const { add, commit } = kit(group)
    add('box', 0x742126, [0, 0.15, 0], [0.58, 0.14, 0.95])
    add('box', 0xffaa33, [0, 0.205, 0], [0.62, 0.045, 0.99])
    if (engine) {
      add('pole', 0xe0381c, [0, 0.39, 0.17], [0.189, 0.61, 0.189], [Math.PI / 2, 0, 0])
      for (const z of [-0.05, 0.27, 0.45])
        add('pole', 0xffbb30, [0, 0.39, z], [0.196, 0.039, 0.196], [Math.PI / 2, 0, 0])
      add('pole', 0x632838, [0, 0.39, 0.48], [0.16, 0.03, 0.16], [Math.PI / 2, 0, 0])
      add('round', 0xffef9b, [0, 0.48, 0.51], [0.084, 0.085, 0.05], [], null, true)
      add('pole', 0x322638, [0, 0.65, 0.3], [0.08, 0.23, 0.08])
      add('pole', 0xffb541, [0, 0.77, 0.3], [0.115, 0.06, 0.115])
      add('box', 0xc5281f, [0, 0.32, -0.28], [0.52, 0.23, 0.38])
      // Pivot around the collar so the driver's ears turn toward the call.
      const head = new T.Group()
      driver.position.set(0, 0.5, -0.46)
      head.position.copy(driver.position).negate()
      driver.add(head)
      group.add(driver)
      const cat = kit(head)
      cat.add('round', 0xffe6bd, [0, 0.59, -0.46], [0.17, 0.153, 0.142])
      cat.add('round', 0xf2521b, [0, 0.458, -0.46], [0.178, 0.052, 0.158])
      cat.add('round', 0x5a2622, [0, 0.565, -0.606], [0.014, 0.01, 0.012])
      for (const s of [-1, 1]) {
        cat.add('cone', 0xffdda1, [s * 0.111, 0.718, -0.462], [0.071, 0.112, 0.07], [0, 0, -s * 0.22])
        cat.add('cone', 0xee9267, [s * 0.111, 0.728, -0.492], [0.043, 0.083, 0.043], [0, 0, -s * 0.22])
        cat.add('round', 0x171934, [s * 0.068, 0.605, -0.594], [0.023, 0.031, 0.013])
        cat.add('round', 0xffffff, [s * 0.068, 0.62, -0.609], [0.008, 0.008, 0.005], [], null, true)
        cat.add('round', 0xff9a74, [s * 0.095, 0.56, -0.58], [0.026, 0.011, 0.012])
      }
      cat.commit()
      add('box', 0xdc3022, [0, 0.82, -0.28], [0.66, 0.075, 0.5])
      for (const s of [-1, 1]) {
        add('box', 0xffdf81, [s * 0.247, 0.61, -0.28], [0.02, 0.285, 0.28], [], null, true)
        for (const z of [-0.46, -0.1]) add('box', 0xc1361d, [s * 0.24, 0.61, z], [0.052, 0.43, 0.07])
      }
    } else {
      for (const s of [-1, 1]) {
        add('box', 0xffa321, [s * 0.28, 0.32, 0], [0.06, 0.19, 0.96])
        add('box', 0x93411e, [0, 0.32, s * 0.43], [0.56, 0.18, 0.072])
      }
      add('box', 0xc33418, [0, 0.31, -0.25], [0.54, 0.21, 0.09])
    }
    for (const z of [-0.31, 0, 0.31])
      for (const x of [-0.26, 0.26]) {
        add('pole', 0x332136, [x, 0.13, z], [0.127, 0.078, 0.127], [0, 0, Math.PI / 2])
        add('pole', 0xffb331, [x * 1.18, 0.13, z], [0.072, 0.025, 0.072], [0, 0, Math.PI / 2])
      }
    commit()
    return group
  }
  const engine = car(true),
    coach = car(false)
  const smoke = Array.from({ length: 8 }, () => {
    return glow(parent, 0xfff5d7, 1, [0, 0, 0])
  })
  function place(a, time) {
    engine.matrix.copy(frame(a, 0, track(a)))
    coach.matrix.copy(frame(a - 0.188, 0, track(a - 0.188)))
    for (const car of [engine, coach]) {
      car.matrixAutoUpdate = false
      car.matrixWorldNeedsUpdate = true
    }
    smoke.forEach((ball, i) => {
      const u = (time * 0.68 + i / 8) % 1
      ball.position
        .set(0.74 * u + 0.12 * u * Math.sin(7 * u), 0.82 + u * 1.55, 0.3 - u * 1.12)
        .applyMatrix4(engine.matrix)
      ball.scale.setScalar(0.23 + u * 0.85)
      ball.material.opacity = (1 - u) * 0.65
    })
  }
  return { place, engine, coach, driver }
}

// Revolve tapered cross-sections about the spine. Pectoral fins and tail have
// their own pivots, letting the flukes lead a vertical swimming stroke.
export function skyWhale() {
  const body = new T.Group()
  const profile = [
    [-2.45, 0.12, 0.12],
    [-2.34, 0.18, 0.32],
    [-2, 0.15, 0.53],
    [-1.25, 0.03, 0.71],
    [-0.44, -0.05, 0.74],
    [0.42, -0.1, 0.57],
    [1.23, -0.05, 0.31],
    [1.85, 0.17, 0.16],
    [2.06, 0.35, 0.09],
  ]
  const positions = [],
    indices = [],
    tints = []
  profile.forEach(([x, y, r], i) => {
    for (let j = 0; j <= 24; j++) {
      const a = (j * Math.PI) / 12
      positions.push(x, y + Math.cos(a) * r, r * Math.sin(a) * 1.12)
      c.set(Math.cos(a) < -0.26 ? 0xffe7b6 : Math.cos(a) < 0.43 ? 0xfff4dd : 0xfffaf0)
      c.toArray(tints, tints.length)
      if (i && j) {
        const n = i * 25 + j
        indices.push(n - 26, n - 25, n, n - 26, n, n - 1)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  body.add(new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })))
  const { add, commit } = kit(body)
  add('round', 0xfff3dc, [-2.43, 0.12, 0], [0.031, 0.121, 0.135])
  add('round', 0x102449, [-1.64, 0.14, 0.68], [0.116, 0.139, 0.076])
  add('round', 0xfffbec, [-1.665, 0.184, 0.753], [0.024, 0.024, 0.009], [], null, true)
  add('round', 0xffae7a, [-1.48, 0.008, 0.757], [0.11, 0.041, 0.034])
  for (let j = 0; j < 3; j++) {
    const x = -0.92 + j * 0.22,
      h = 0.43 + (j % 2) * 0.25
    add('pole', 0x70422c, [x, 0.75, 0], [0.027, 0.29, 0.027])
    for (let i = 0; i < 3; i++)
      add(
        'cone',
        [0x186053, 0x227551, 0x56a14d][i],
        [x, 0.77 + h * i * 0.27, 0],
        [0.19 - 0.03 * i, h * 0.61, 0.19 - 0.03 * i],
      )
  }
  // Tufts of cloud around the campsite and a constellation along the flank.
  for (let i = 0; i < 17; i++) {
    const u = i / 16,
      x = -1.69 + 2.81 * u
    add(
      'round',
      i % 2 ? 0xfff7df : 0xdfebff,
      [x, 0.74 - 0.4 * u + 0.046 * Math.sin(i * 2), 0.17],
      [0.19, 0.12 + 0.05 * Math.cos(i * 2), 0.24],
    )
  }
  for (let i = 0; i < 13; i++) {
    const u = i / 12
    const x = -1.08 + 2.47 * u,
      y = 0.12 * Math.sin(u * 8) - 0.15
    const z = 0.81 - 0.13 * u - 0.42 * u * u
    add('round', 0xffd879, [x, y, z], [0.022, 0.024, 0.023], [], null, true)
  }
  const emblem = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.073 : 0.157
    emblem[i ? 'lineTo' : 'moveTo'](r * Math.sin(a), r * Math.cos(a))
  }
  const star = new T.Mesh(new T.ShapeGeometry(emblem), new T.MeshBasicMaterial({ color: 0xffb522, side: T.DoubleSide }))
  star.position.set(-0.97, -0.17, 0.84)
  body.add(star)
  glow(body, 0xffc95e, 0.55, [-0.97, -0.21, 0.84])
  add('cone', 0xff9726, [0.04, 0.786, 0], [0.397, 0.534, 0.354], [0, 0.7, 0])
  add('cone', 0x542727, [0.045, 0.726, 0.17], [0.194, 0.364, 0.212], [0, 0.56, 0])
  add('round', 0xffc63d, [0.31, 0.627, 0.16], [0.071, 0.133, 0.076], [], null, true)
  add('pole', 0x6a321c, [0.56, 0.545, 0], [0.016, 0.3, 0.016])
  add('box', 0xef4121, [0.56, 0.71, 0], [0.177, 0.09, 0.12])
  commit()
  const tail = new T.Group(),
    fin = new T.Group()
  tail.position.set(1.9, 0.24, 0)
  fin.position.set(-0.62, -0.14, 0.71)
  const fluke = kit(tail)
  for (const s of [-1, 1])
    fluke.add('round', 0xfff8de, [0.15 + s * 0.33, 0.27, s * 0.21], [0.52, 0.16, 0.24], [0, -0.34, s * 0.55])
  fluke.commit()
  const wing = kit(fin)
  wing.add('round', 0xf6e7cf, [0.45, -0.23, 0.32], [0.8, 0.23, 0.26], [0, -0.4, -0.53])
  wing.commit()
  body.add(fin, tail)
  body.stroke = (time, leap = 0) => {
    fin.rotation.z = 0.26 * Math.cos(time * 2.8) - 0.74 * leap
    tail.rotation.z = 0.35 * Math.sin(time * 2.8)
  }
  return body
}
