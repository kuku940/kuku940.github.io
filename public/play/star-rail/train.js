;(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const screen = $('world'),
    ctx = screen.getContext('2d', { alpha: false })
  const mini = $('mini').getContext('2d')
  const { sample, measure, clamp, smooth, preset, detect, stretch, dist, names } = RailMap
  const TAU = 2 * Math.PI,
    { sin, cos, abs, min, max, round, exp, pow } = Math
  const mix = (a, b, t) => a + (b - a) * t
  const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
  const mod = (x) => x - Math.floor(x)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const key = 'bubu:railway:v1'
  const recentKey = 'bubu:recent:/play/star-rail/'
  const resumeKey = 'bubu:railway:resume:v1'
  const minTrackLength = 0.04
  const compact = (points) => points.map(({ x, y }) => ({ x: +x.toFixed(4), y: +y.toFixed(4) }))
  const pages = ['intro', 'map', 'ride', 'finish', 'receipt']
  const worlds = ['万鲸迁徙', '土星大弯道', '天空之海', '凌晨两点的地球', '时间失灵的地方', '宇宙尽头']
  const cues = [
    '拉响汽笛，听听谁会回答你。',
    '前方是断轨，准备好展开翅膀了吗？',
    '海底有一座沉没的车站，要下车看看吗？',
    '雨落在了车窗上。想留一句话吗？',
    '另一列火车，记得你在云海里的每个动作。',
    '铁轨到头了。伸手碰一碰那颗光点。',
  ]
  const labels = ['呼唤鲸群', '展开翅膀', '下车探海', '窗上写字', '回应过去', '触碰微光']
  const pad = (n) => String(n).padStart(2, '0')
  const icon = {
    muted: 'M3 9H7L12 5V19L7 15H3Z M16 9L22 15 M22 9L16 15',
    sound: 'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 6Q25 12 19 18',
    full: 'M3 9V4H9 M15 4H21V9 M21 15V20H15 M9 20H3V15',
    stop: 'M9 5V19 M15 5V19',
    photo: 'M3 7H7L9 4H15L17 7H21V20H3Z M16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
  }
  function symbol(k, v = k) {
    $(k).innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icon[v] + '"/></svg>'
  }
  symbol('sound', 'muted')
  symbol('full')
  symbol('stop')
  symbol('photo')
  if (!document.fullscreenEnabled) $('full').hidden = true
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('当前窗口暂时不能全屏')
    }
  }
  let w,
    h,
    dpr,
    unit,
    portrait,
    quiet = false,
    line = preset('wave'),
    kind = 'wave',
    undo = null
  let page = 'intro',
    mode = '',
    paused = false,
    editing = false,
    t = 0,
    rideTime = 0,
    chapter = 0,
    elapsed = 0
  let last = 0,
    frame,
    tipTimer,
    pen = null,
    ink = [],
    photo = null,
    chosen = false,
    whistles = [],
    replay = [],
    boosts = []
  let wing = -20,
    reply = -20,
    boost = -20,
    warp = -20,
    entered = 0
  let pearls = [],
    souvenir,
    flash = 0,
    resumeSound = false
  const stars = Array.from({ length: 165 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
    Math.random(),
  ])
  const sceneTime = 12
  const ratio = () => clamp(elapsed / sceneTime)
  const stationPos = () => (chapter % 2 ? 1 - ratio() : ratio())
  const data = {}
  let ready,
    readyIntro = false,
    started = false
  function image(name, path) {
    const im = new Image()
    data[name] = im
    im.src = window.railArt?.[name] || path
    return im.decode().catch(() => {
      if (!im.naturalWidth) {
        $('error').hidden = false
        throw Error('无法加载 ' + path)
      }
    })
  }
  function prepare() {
    if (!ready)
      ready = Promise.all([
        image('worlds', 'worlds.webp'),
        image('cab', 'cab.webp'),
        image('whale', '../../orbits/cloud-whale.webp'),
        image('globe', 'globe.webp'),
      ])
    return ready
  }
  function validLine(points) {
    return Array.isArray(points) && points.length === 193 && points.every(
      (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y) && clamp(p.x) === p.x && clamp(p.y) === p.y,
    ) && measure(points) > minTrackLength
  }
  function restore() {
    try {
      const prior = JSON.parse(localStorage.getItem(key))
      if (validLine(prior?.line)) {
        line = prior.line
        kind = Object.hasOwn(names, prior.kind) ? prior.kind : detect(line)
      }
      quiet = localStorage.getItem('bubu-motion') === 'off'
    } catch {}
    quiet = quiet || reduced.matches
  }
  restore()
  // Keep unfinished rides separate from the completed line on the homepage.
  // Older tabs must not replace or clear a later departure.
  let parked = false
  function checkpoint() {
    if (parked || (page !== 'ride' && !editing) || mode === 'reveal' || !souvenir) return
    try {
      const at = souvenir.getTime()
      if (Number(localStorage.getItem(recentKey)) !== at) return
      const stride = max(1, Math.ceil(replay.length / 120))
      const stop = {
        at, chapter, kind, line: compact(line), whistles, boosts, pearls, rideTime,
        replay: replay.filter((_, i) => i % stride === 0),
      }
      // A large photo or a full storage quota should never cost the player their route.
      if (chosen && photo) {
        try {
          const image = photo instanceof Image ? photo.src : photo.toDataURL('image/webp', 0.85)
          if (image.length < 600000) {
            localStorage.setItem(resumeKey, JSON.stringify({ ...stop, image }))
            parked = true
            return
          }
        } catch {}
      }
      localStorage.setItem(resumeKey, JSON.stringify(stop))
      parked = true
    } catch {}
  }
  function readStop() {
    try {
      const stop = JSON.parse(localStorage.getItem(resumeKey))
      if (stop?.at > 0 && stop.at === Number(localStorage.getItem(recentKey)) &&
          Number.isInteger(stop.chapter) && stop.chapter >= 0 && stop.chapter < worlds.length &&
          Number.isFinite(stop.rideTime) && validLine(stop.line)) return stop
    } catch {}
  }
  function clearStop() {
    try {
      if (Number(localStorage.getItem(recentKey)) === souvenir.getTime()) localStorage.removeItem(resumeKey)
    } catch {}
  }
  function saveTrip() {
    clearStop()
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          kind,
          line: compact(line),
          at: Date.now(),
        }),
      )
      return true
    } catch {
      return false
    }
  }
  function toast(msg) {
    clearTimeout(tipTimer)
    $('tip').textContent = msg
    $('tip').hidden = false
    tipTimer = setTimeout(() => ($('tip').hidden = true), 1850)
  }
  function resize() {
    w = screen.clientWidth
    h = screen.clientHeight
    unit = min(h, w)
    portrait = w <= h
    dpr = min(devicePixelRatio || 1, 2, Math.sqrt(2350000 / max(1, w * h)))
    screen.width = round(w * dpr)
    screen.height = round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    pen = null
    draw()
  }
  const artPath = (c, pts, box) => {
    const { x, y, width, height } = box
    c.beginPath()
    pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](x + width * q.x, y + height * q.y))
  }
  const dot = (x, y, r, fill, c = ctx) => {
    c.fillStyle = fill
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.fill()
  }
  function star(x, y, size, color, c = ctx) {
    c.fillStyle = color
    c.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8,
        r = (i % 2 ? 0.26 : 1) * size
      c.lineTo(x + r * cos(a), y + r * sin(a) * 1.16)
    }
    c.fill()
  }
  function glow(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const lineStyle = (c, col, width) => {
    c.lineWidth = width
    c.strokeStyle = col
    c.lineJoin = c.lineCap = 'round'
    c.stroke()
  }
  function paintStars(speed = 1) {
    ctx.save()
    stars.forEach(([x, y, s, m], i) => {
      ctx.globalAlpha = quiet ? 0.7 : 0.58 + 0.38 * sin(t * 1.9 + m * 32)
      const X = mod(x - t * speed * 0.001 * s) * w,
        Y = mod(y - t * speed * 0.003 * m) * h
      if (i % 14 === 1) star(X, Y, 3 + s * 4, '#ffe69e')
      else dot(X, Y, 0.35 + s * 1.35, i % 3 ? '#fff4cc' : '#ceeeff')
    })
    ctx.restore()
  }
  function fit(im, anchor = 0.5, frameNo = -1, scale = 1, posY = 0.5) {
    if (!im?.naturalWidth) return
    const tile = frameNo >= 0
    const iw = im.naturalWidth / (tile ? 2 : 1),
      ih = im.naturalHeight / (tile ? 2 : 1)
    const a = tile ? (frameNo % 2) * iw : 0,
      b = tile ? Math.floor(frameNo / 2) * ih : 0
    const k = max(w / (iw - 4), h / (ih - 4)) * scale
    const W = (iw - 4) * k,
      H = (ih - 4) * k
    ctx.drawImage(im, a + 2, b + 2, iw - 4, ih - 4, (w - W) * anchor, (h - H) * posY, W, H)
  }
  function desk(zoom = 1) {
    if (!portrait) {
      fit(data.globe, 0.43, -1, zoom, 0.52)
      return
    }
    // Leave the edges of the picture in shadow on a tall screen so both
    // the cat and the globe remain visible throughout the pull-back.
    const width = min(h * 1.76, w * 1.68) * zoom,
      height = width * 0.563
    const left = w * 0.5 - width * 0.52,
      top = h * 0.46 - height * 0.49
    ctx.fillStyle = '#06132d'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(data.globe, left, top, width, height)
    const shade = ctx.createLinearGradient(0, top, 0, top + height)
    for (const [u, color] of [
      [0, '#06132d'],
      [0.145, '#06132d00'],
      [0.835, '#06132d00'],
      [1, '#06132d'],
    ])
      shade.addColorStop(u, color)
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, w, h)
  }
  function souvenirTrail() {
    // Anchor the personal route to the snow globe in the 1672 × 941 painting.
    const scale = max(w / 1668, h / 937)
    const W = portrait ? min(h * 1.76, w * 1.68) : 1668 * scale
    const H = portrait ? W * 0.563 : 937 * scale
    const x = portrait ? w * 0.5 - W * 0.52 : (w - W) * 0.43
    const y = portrait ? h * 0.46 - H * 0.49 : (h - H) * 0.5
    const box = { x: x + 0.286 * W, y: y + 0.36 * H, width: 0.237 * W, height: 0.285 * H }
    const step = quiet ? 0.6 : mod((t - entered) * 0.092)
    ctx.save()
    ctx.globalAlpha = 0.79
    artPath(ctx, line, box)
    lineStyle(ctx, '#ffab2f55', 6)
    lineStyle(ctx, '#ffdd82', 1.4)
    const p = sample(line, step)
    const X = box.x + p.x * box.width,
      Y = box.y + p.y * box.height
    glow(X, Y, unit * 0.047, '#ffbd49')
    star(X, Y, unit * 0.014, '#fffde4')
    ctx.restore()
  }
  function intro() {
    if (portrait) {
      const im = data.express,
        k = min(w * 1.94, h * 1.42),
        height = k * 0.563
      const y = h * 0.55 - height * 0.52
      ctx.drawImage(im, w * 0.52 - k * 0.723, y, k, height)
      const fade = ctx.createLinearGradient(0, y, 0, y + height)
      for (const [v, col] of [
        [0, '#06132d'],
        [0.23, '#06132d00'],
        [0.83, '#06132d00'],
        [1, '#06132d'],
      ])
        fade.addColorStop(v, col)
      ctx.fillStyle = fade
      ctx.fillRect(0, y - 1, w, height + 2)
    } else fit(data.express, 0.6)
    paintStars(0.5)
  }
  function chartBox() {
    const top = portrait ? min(212, 0.32 * h) : min(0.31 * h, 148),
      bottom = portrait ? min(180, 0.29 * h) : min(0.31 * h, 160)
    const wide = min(w * (portrait ? 0.88 : 0.78), 1140),
      high = max(80, h - top - bottom)
    return { x: (w - wide) / 2, y: top, width: wide, height: high }
  }
  function plot(c, pts, box, marker, isLarge = false) {
    if (pts.length < 2) return
    c.save()
    artPath(c, pts, box)
    lineStyle(c, '#f598324d', isLarge ? 14 : 9)
    lineStyle(c, '#ffc455', isLarge ? 4 : 3)
    if (isLarge) {
      lineStyle(c, '#fff8e0', 1.5)
      for (let j = 0; j <= 12; j++) {
        const p = sample(pts, j / 12),
          x = box.x + p.x * box.width,
          y = box.y + p.y * box.height
        if (j % 12 === 0) {
          dot(x, y, 12, '#123259', c)
          dot(x, y, 9, '#ffd578', c)
          star(x, y, 7, '#843d20', c)
        } else star(x, y, 5.2, '#fffbd8', c)
      }
    }
    const q = sample(pts, marker),
      X = box.x + q.x * box.width,
      Y = box.y + q.y * box.height
    dot(X, Y, 11, '#ffb14166', c)
    dot(X, Y, 6, '#fff8d2', c)
    c.restore()
  }
  function map() {
    fit(data.worlds, 0.5, 0)
    ctx.fillStyle = '#061332bd'
    ctx.fillRect(0, 0, w, h)
    paintStars()
    const box = chartBox()
    ctx.save()
    ctx.setLineDash([2, 7])
    ctx.strokeStyle = '#f6e7bf44'
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.ellipse(
        w * 0.5,
        box.y + box.height * 0.5,
        box.width * (0.47 - i * 0.095),
        box.height * (0.44 - i * 0.08),
        -0.1,
        0,
        TAU,
      )
      ctx.stroke()
    }
    ctx.restore()
    plot(ctx, pen?.points || line, box, editing ? stationPos() : quiet ? 0.42 : mod(t * 0.095), true)
  }
  function mapText() {
    $('lineName').textContent = names[kind]
    $('go').textContent = editing ? '回到列车　→' : '鸣笛出发　→'
    $('undo').disabled = !undo
    for (const b of document.querySelectorAll('[data-line]'))
      b.setAttribute('aria-pressed', String(kind === b.dataset.line))
  }
  function switchPage(name) {
    page = name
    for (const id of pages) $(id).hidden = id !== name
    document.body.dataset.view = name
    $('stop').hidden = name !== 'ride'
    $('tip').hidden = true
    pen = null
    if (name === 'map') mapText()
    if (name !== 'ride') {
      mode = ''
      document.body.dataset.mode = ''
    }
    draw()
    wake()
  }
  function change(points, k) {
    undo = { line, kind }
    line = points
    kind = k || detect(points)
    mapText()
    draw()
  }
  for (const b of document.querySelectorAll('[data-line]'))
    b.onclick = () => change(preset(b.dataset.line), b.dataset.line)
  $('undo').onclick = () => {
    if (undo) {
      ;({ line, kind } = undo)
      undo = null
      mapText()
      draw()
    }
  }
  function chartPoint(x, y) {
    const box = chartBox()
    return { x: clamp((x - box.x) / box.width), y: clamp((y - box.y) / box.height) }
  }
  screen.onpointerdown = (e) => {
    if (pen || paused || e.button !== 0) return
    const { clientX: x, clientY: y, pointerId: id } = e
    if (page === 'intro') {
      board()
      return
    }
    if (page === 'finish') {
      $('print').click()
      return
    }
    if (page === 'map') {
      const q = chartPoint(x, y),
        box = chartBox()
      let best = e.pointerType === 'touch' ? 26 : 17,
        idx = -1
      line.forEach((p, i) => {
        const d = Math.hypot(p.x * box.width + box.x - x, p.y * box.height + box.y - y)
        if (d < best) {
          best = d
          idx = i
        }
      })
      pen = { id, origin: q, idx, points: idx < 0 ? [q] : line }
    } else if (page === 'ride') {
      if (mode === 'glass') {
        const stroke = [{ x: x / w, y: y / h }]
        ink.push(stroke)
        if (ink.length > 64) ink.shift()
        pen = { id, stroke }
      } else if (mode === 'dive') findShell(x, y)
      else if (chapter === 5 && Math.hypot(x - w * 0.5, y - h * 0.46) < max(58, unit * 0.14)) action()
      else if (!mode && chapter === 0) action()
    }
    if (pen) screen.setPointerCapture(id)
  }
  screen.onpointermove = (e) => {
    if (!pen || pen.id !== e.pointerId) return
    const x = e.clientX,
      y = e.clientY
    if (page === 'map') {
      const q = chartPoint(x, y)
      if (pen.idx < 0) {
        if (dist(q, pen.points.at(-1)) > 0.003 && pen.points.length < 1750) pen.points.push(q)
      } else pen.points = stretch(line, pen.idx, { x: q.x - pen.origin.x, y: q.y - pen.origin.y })
    } else if (pen.stroke && pen.stroke.length < 650) pen.stroke.push({ x: x / w, y: y / h })
  }
  screen.onpointerup = (e) => {
    if (!pen || pen.id !== e.pointerId) return
    if (page === 'map' && pen.points !== line) {
      // Validate the exact points that will be reloaded, including storage rounding.
      const points = compact(smooth(pen.points))
      if (measure(points) > minTrackLength) change(points)
    }
    pen = null
  }
  screen.onpointercancel = () => {
    pen = null
  }

  // Each station traverses the drawing once. Reverse on alternate legs
  // so the rails never jump from the last point back to the first.
  function position(progress) {
    const lap = Math.floor(progress),
      u = mod(progress)
    return sample(line, lap % 2 ? 1 - u : u)
  }
  function track() {
    const progress = chapter + ratio()
    const base = position(progress),
      ahead = position(progress + 0.04),
      previous = position(progress - 0.04)
    const sway = quiet ? 0.14 : 1
    const tilt = clamp((previous.x - ahead.x) * 0.98, -0.22, 0.22) * sway
    const roll = tilt + (!quiet && kind === 'chaos' ? 0.12 * sin(t * 4) : 0)
    const root = w * 0.5,
      railY = h * (h < 500 ? 0.729 : 0.766)
    const gauge = min(w * 0.139, h * 0.109)
    const pull = clamp((rideTime - boost) / 0.22) * clamp((boost + 2.6 - rideTime) / 0.65)
    const flight =
      chapter === 1
        ? max(
            clamp((rideTime - wing) * 2) * clamp(wing + 3.3 - rideTime),
            ease((ratio() - 0.52) * 12) * ease((0.88 - ratio()) * 10),
          )
        : 0
    const horizon = h * (0.365 + pull * 0.055)
    // Pinhole projection. Rails, ties, lampposts and lights share the same depth.
    function project(z) {
      const scale = 1 / (1 + z * (1 + pull * 0.26))
      const q = position(progress + z * 0.085)
      const ramp = ease(z / 1.4) * ease((6.4 - z) / 4.4)
      const swayX = ramp * ((q.x - base.x) * 1.32 + 0.12 * (sin(z + progress * 9) - sin(progress * 9)))
      const swayY = ramp * (0.48 * (q.y - base.y) + 0.035 * (sin(z * 2 + progress * 12) - sin(progress * 12)))
      const x = root + scale * min(w, h * 1.45) * swayX * (portrait ? 0.72 : 1)
      const y = horizon + scale * (railY - horizon + h * swayY * (portrait ? 0.58 : 0.73))
      return { x, y, d: gauge * scale, s: scale, z }
    }
    ctx.save()
    ctx.translate(root, railY)
    ctx.rotate(roll)
    ctx.translate(-root, -railY)
    const nodes = []
    let phase = mod(progress * 144)
    for (let i = 80; i >= -6; i--) nodes.push(project((i - phase) * 0.086))
    function bar(a, b, l, r, col) {
      ctx.beginPath()
      ctx.moveTo(a.x + a.d * l, a.y)
      ctx.lineTo(b.x + b.d * l, b.y)
      ctx.lineTo(b.x + b.d * r, b.y)
      ctx.lineTo(a.x + a.d * r, a.y)
      ctx.fillStyle = col
      ctx.fill()
    }
    const gap = (z) => chapter === 1 && progress + z * 0.085 > 1.56 && progress + z * 0.085 < 1.78
    const last = (z) => progress + z * 0.085 > 5.6
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i],
        b = nodes[i + 1]
      if (gap(a.z) || last(a.z)) continue
      ctx.globalAlpha = clamp((6.8 - a.z) * 0.44)
      if ((i + Math.floor(progress * 144)) % 2 === 0) {
        const down = { ...a, y: a.y + max(1, 6 * a.s) }
        bar(a, down, -1.24, 1.24, '#552c36')
        bar(a, { ...a, y: a.y + max(1, 2.8 * a.s) }, -1.24, 1.24, '#e9a661')
      }
      for (const side of [-1, 1]) {
        bar(a, b, side - 0.125, side + 0.125, '#462338')
        bar(a, b, side - 0.09, side + 0.09, chapter === 2 ? '#08d8e9' : '#f0a549')
        bar(a, b, side - 0.042, side + 0.042, '#fff5af')
        if ((80 - i + Math.floor(progress * 144)) % 14 === 0) {
          const X = a.x + side * a.d * 1.3,
            Y = a.y - 0.36 * a.d
          ctx.fillStyle = '#73332a'
          ctx.fillRect(X - a.d * 0.025, Y, a.d * 0.05, a.d * 0.37)
          glow(X, Y, 0.26 * a.d, '#ffb548')
          dot(X, Y, max(1, 0.065 * a.d), '#fff8b7')
        }
      }
    }
    ctx.globalAlpha = 1
    const size = gauge * 2.94,
      bob = quiet ? 0 : sin(t * 18) * 1.1
    const shift = flight * h * 0.093 + (chapter === 5 ? ease((ratio() - 0.48) / 0.26) * h * 0.12 : 0)
    if (chapter === 4 && replay.length) {
      const p = replay[min(replay.length - 1, Math.floor(ratio() * replay.length))]
      const pass = rideTime - reply < 3.2
      const X = root + (pass ? -0.26 : 0.27) * min(w, h * 1.66) + p.x * unit * 0.12
      const Y = h * (0.38 + p.y * 0.18)
      const s = size * (pass ? 0.75 : 0.57)
      ctx.globalAlpha = 0.76
      glow(X, Y - s * 0.4, s * 0.75, '#93ecff')
      ctx.drawImage(data.cab, X - s * 0.5, Y - s, s, s)
      if (p.horn) ring(X, Y - s * 0.45, s * 0.77, '#fff7c0', 2)
      if (p.fast) star(X, Y, s * 0.13, '#80e7ff')
      ctx.globalAlpha = 1
    }
    if (flight > 0.01) wings(root, railY - shift - size * 0.27, size, flight)
    if (!quiet) {
      for (let i = 0; i < 12; i++) {
        const age = mod(t * 0.58 + i / 12)
        ctx.globalAlpha = 0.24 * (1 - age)
        dot(
          root + size * age * (sin(i * 6.2) * 0.2 + tilt),
          railY - size * (1 + age * 0.65) - shift,
          size * (0.03 + age * 0.09),
          '#fff8db',
        )
      }
      ctx.globalAlpha = 1
    }
    ctx.drawImage(data.cab, root - size * 0.5, railY - size + bob - shift, size, size)
    if (!quiet) {
      for (let i = 0; i < 52; i++) {
        const [sx, sy, q] = stars[i],
          f = mod(t * 1.7 + sx)
        const X = root + (i % 2 ? 1 : -1) * gauge * (1 + f * sy * 2),
          Y = railY - shift + f * h * (q - 0.14) * 0.25
        ctx.globalAlpha = 1 - f
        dot(X, Y, 1 + q * 1.5, pull ? '#9ceaff' : '#ffde80')
      }
      ctx.globalAlpha = 1
    }
    ctx.restore()
    if (!quiet && (pull || warp + 1.5 > rideTime)) streaks(pull || 0.84)
  }
  function ring(x, y, r, color, width = 1) {
    ctx.beginPath()
    ctx.arc(x, y, max(0, r), 0, TAU)
    lineStyle(ctx, color, width)
  }
  function wings(x, y, s, a) {
    ctx.save()
    for (const sign of [-1, 1]) {
      ctx.save()
      ctx.translate(x + sign * s * 0.35, y)
      ctx.scale(sign * s * a, s * a)
      for (let i = 0; i < 4; i++) {
        ctx.beginPath()
        ctx.moveTo(0, 0.06)
        ctx.quadraticCurveTo(0.16, -0.16, 0.77 - i * 0.12, -0.34 + i * 0.14)
        ctx.quadraticCurveTo(0.53, 0.04 + i * 0.045, 0, 0.11)
        ctx.fillStyle = i % 2 ? '#ffcf70' : '#fff0b2'
        ctx.fill()
        lineStyle(ctx, '#984628', 0.012)
      }
      ctx.restore()
    }
    ctx.restore()
  }
  function streaks(v) {
    ctx.save()
    ctx.lineWidth = 1.4
    for (let i = 0; i < 94; i++) {
      const [q, b, z] = stars[i],
        a = q * TAU,
        d = mod(t * 1.25 + b)
      const r = 0.16 + d * d * 0.57,
        len = d * (0.08 + z * 0.16)
      ctx.globalAlpha = d * v
      ctx.strokeStyle = i % 2 ? '#fff6b0' : '#80eeff'
      ctx.beginPath()
      ctx.moveTo(w * (0.5 + cos(a) * r), h * (0.44 + sin(a) * r))
      ctx.lineTo(w * (0.5 + cos(a) * (r + len)), h * (0.44 + sin(a) * (r + len)))
      ctx.stroke()
    }
    ctx.restore()
  }
  function whales() {
    const summoned = whistles.length > 0
    const call = summoned ? rideTime - whistles.at(-1) : 50
    for (let i = 0; i < 8; i++) {
      const transit = mod(0.11 + i * 0.228 + t * (quiet ? 0 : 0.012))
      const W = min(w, h * 1.4) * (0.065 + 0.022 * i)
      ctx.globalAlpha = 0.7
      ctx.drawImage(
        data.whale,
        w * (1.15 - transit * 1.45),
        h * (0.18 + 0.047 * (i % 5) + 0.032 * sin(i * 13 + t * 0.64)),
        W,
        W * 0.335,
      )
    }
    ctx.globalAlpha = 1
    const join = call < 5 ? ease(call / 1.3) * ease((5 - call) / 1.6) : 0
    const W = min(w, h * 1.46) * (0.51 + 0.51 * join),
      X = w * (0.82 - 0.98 * ratio()) - W * 0.25
    const Y = h * ((portrait ? 0.332 : 0.24) + 0.04 * sin(ratio() * TAU))
    ctx.drawImage(data.whale, mix(X, w * 0.5 - W * 0.5, join), mix(Y, h * 0.526, join), W, W * 0.335)
    if (call < 1.4)
      ring(w * 0.5, h * 0.53, unit * call * 0.38, 'rgba(255,252,182,' + (1 - call / 1.4) + ')', 2)
  }
  function deepSea() {
    for (let i = 0; i < 72; i++) {
      const [x, y, f] = stars[i]
      const X = w * mod(x + 0.013 * sin(t * f + i)),
        Y = h * mod(y - t * 0.08 * (f + 0.24))
      ring(X, Y, f * f * 5 + 0.9, '#bcfbff9c')
    }
    if (mode !== 'dive') return
    pearls.forEach((q) => {
      if (q.found) return
      const x = w * q.x,
        y = h * q.y
      glow(x, y, 42, '#ffce78')
      dot(x, y, 11, '#ffd385')
      dot(x - 3, y - 3, 6, '#fffce2')
      star(x + 7, y - 8, 6, '#fff')
    })
  }
  function findShell(x, y) {
    const q = pearls.find((p) => !p.found && Math.hypot(p.x * w - x, p.y * h - y) < 36)
    if (!q) return
    q.found = true
    fx('spark')
    const n = pearls.filter((p) => p.found).length
    $('talk').textContent = n === 3 ? '三颗夜明珠都亮了，带它们一起回家。' : '捡到第 ' + n + ' 颗夜明珠了！'
    if (n === 3) capture(false)
  }
  function rain() {
    ctx.save()
    ctx.beginPath()
    for (const [x, y, f] of stars) {
      const X = w * mod(x - t * 0.09),
        Y = h * mod(y + t * (0.33 + f * 0.38))
      ctx.moveTo(X, Y)
      ctx.lineTo(X - 3 - f * 2, Y + 12 + f * 14)
    }
    lineStyle(ctx, '#d6ecff6e', 1.12)
    if (mode === 'glass') {
      ctx.fillStyle = '#b0d5f257'
      ctx.fillRect(0, 0, w, h)
      for (const pts of ink) {
        artPath(ctx, pts, { x: 0, y: 0, width: w, height: h })
        lineStyle(ctx, '#1e385f66', 13)
        lineStyle(ctx, '#fff7d9', 5)
      }
    }
    ctx.restore()
  }
  function anomaly() {
    const drift = quiet ? 0 : t
    if (kind === 'heart') {
      for (const s of [-1, 1]) {
        const x = w * 0.5 + s * unit * (0.12 + 0.2 * (1 + cos(ratio() * TAU)) * 0.5),
          y = h * 0.32
        const g = ctx.createRadialGradient(x - 10, y - 12, 1, x, y, 0.075 * unit)
        g.addColorStop(0, '#ffe7b6')
        g.addColorStop(0.58, s === 1 ? '#e38698' : '#64cccf')
        g.addColorStop(1, '#1a284e')
        dot(x, y, 0.075 * unit, g)
      }
    }
    if (kind === 'bolt' && mod(drift * 0.45) < 0.16 && !quiet) {
      for (const x of [0.17, 0.78]) {
        ctx.beginPath()
        for (let i = 0; i < 14; i++)
          ctx.lineTo(w * x + unit * 0.08 * sin(i * 18 + Math.floor(t * 9)), i * h * 0.03)
        lineStyle(ctx, '#b7d4ff40', 6)
        lineStyle(ctx, '#e7faff', 1.8)
      }
    }
    if (kind === 'spiral' || kind === 'ring' || chapter === 4) {
      ctx.save()
      ctx.translate(w * 0.5, h * 0.4)
      ctx.rotate(drift * 0.28)
      for (let i = 0; i < 14; i++) {
        const phase = mod(i / 14 + drift * 0.24)
        const r = unit * (0.095 + phase * phase * 0.86)
        ctx.globalAlpha = (1 - phase) * 0.8
        ctx.beginPath()
        ctx.arc(0, 0, r, phase * TAU, phase * TAU + (kind === 'spiral' ? 2.6 : 5.96))
        lineStyle(ctx, i % 2 ? '#9effff' : '#ffd796', 1 + phase * 3)
        star(cos(phase * TAU) * r, sin(phase * TAU) * r, 5, '#fff')
      }
      ctx.restore()
    }
  }
  function scene() {
    const stage = chapter,
      phase = ratio()
    const sway = position(stage + phase).x - 0.5
    if (stage <= 3) {
      fit(data.worlds, 0.5 + sway * (quiet ? 0.05 : 0.44), stage, 1.04 + phase * 0.075)
      if (stage === 0) whales()
      if (stage === 1) paintStars()
      if (stage === 2) deepSea()
    } else {
      if (stage === 4) {
        fit(data.worlds, 0.5, 1, 1.34)
        ctx.fillStyle = '#170e44c9'
        ctx.fillRect(0, 0, w, h)
      }
      paintStars(stage === 5 ? 0.1 : 2)
    }
    if (stage < 5) anomaly()
    if (!mode || mode === 'light') {
      if (stage !== 5 || phase < 0.94) track()
      ctx.globalAlpha = 1
    }
    if (stage === 3) rain()
    if (stage === 5) {
      ctx.fillStyle = 'rgba(3,6,24,' + 0.95 * ease(phase * 1.05) + ')'
      ctx.fillRect(0, 0, w, h)
      const s = unit * (0.009 + phase * 0.028) * (quiet ? 1 : 0.92 + 0.08 * sin(t * 4))
      glow(w * 0.5, h * 0.46, s * 4, '#fdab47')
      star(w * 0.5, h * 0.46, s, '#fff8b7')
    }
    if (mode === 'reveal') {
      const a = ease((t - entered) / 2.8)
      const zoom = 1 + 4 * (1 - a) ** 3
      ctx.save()
      ctx.globalAlpha = ease(a * 4)
      desk(zoom)
      ctx.restore()
      ctx.globalAlpha = 1 - a
      glow(w * 0.5, h * 0.46, unit * 0.6, '#ffe699')
      ctx.globalAlpha = 1
    }
    if (!quiet && !mode && chapter < 5 && phase > 0.92) streaks(ease((phase - 0.92) / 0.08))
    if (!mode && elapsed < 0.65 && !quiet) {
      ctx.fillStyle = 'rgba(255,238,196,' + 0.49 * (1 - elapsed / 0.65) + ')'
      ctx.fillRect(0, 0, w, h)
    }
    const box = { x: 16, y: 10, width: 228, height: 96 }
    mini.clearRect(0, 0, 260, 118)
    plot(mini, line, box, stationPos())
    $('measure').style.transform = 'scaleX(' + (chapter + phase) / 6 + ')'
  }
  function draw() {
    ctx.fillStyle = '#06132d'
    ctx.fillRect(0, 0, w, h)
    if (!w) return
    if (page === 'intro' && readyIntro) intro()
    if (page === 'map') map()
    if (page === 'ride') scene()
    if (page === 'finish' || page === 'receipt') {
      desk()
      souvenirTrail()
    }
    if (flash > t && !quiet) {
      ctx.fillStyle = 'rgba(255,246,211,' + min(0.6, (flash - t) * 3) + ')'
      ctx.fillRect(0, 0, w, h)
    }
  }

  let audio
  function fx(name) {
    if (!resumeSound || !audio) return
    try {
      const signal = audio.createOscillator(),
        level = audio.createGain(),
        now = audio.currentTime
      const wh = name === 'whistle',
        duration = wh ? 0.88 : 0.19
      signal.frequency.value = wh ? 450 : name === 'snap' ? 140 : 960
      signal.frequency.exponentialRampToValueAtTime(wh ? 322 : name === 'snap' ? 48 : 1360, now + duration)
      signal.type = wh ? 'triangle' : 'sine'
      level.gain.setValueAtTime(0.0001, now)
      level.gain.exponentialRampToValueAtTime(0.085, now + 0.035)
      level.gain.exponentialRampToValueAtTime(0.0001, now + duration)
      signal.connect(level).connect(audio.destination)
      signal.start()
      signal.stop(now + duration)
    } catch {}
  }
  $('sound').onclick = async () => {
    try {
      audio ||= new AudioContext()
      await audio.resume()
      resumeSound = !resumeSound
      $('sound').setAttribute('aria-pressed', String(resumeSound))
      $('sound').setAttribute('aria-label', resumeSound ? '关闭音效' : '开启音效')
      symbol('sound', resumeSound ? 'sound' : 'muted')
      fx('whistle')
    } catch {
      toast('此浏览器无法播放汽笛声')
    }
  }
  async function board(stop) {
    if (started) return
    started = true
    $('board').disabled = true
    fx('spark')
    try {
      await prepare()
      editing = false
      if (stop) {
        line = stop.line
        kind = Object.hasOwn(names, stop.kind) ? stop.kind : detect(line)
        if (typeof stop.image === 'string' && /^data:image\/(webp|png);base64,/.test(stop.image)) {
          const image = new Image()
          image.src = stop.image
          try {
            await image.decode()
            photo = image
            chosen = true
          } catch {}
        }
        depart(stop)
      } else switchPage('map')
    } catch {
      $('error').hidden = false
    } finally {
      started = false
      $('board').disabled = false
    }
  }
  $('retry').onclick = () => location.reload()
  $('board').onclick = () => board()
  function setMode(next) {
    mode = next
    document.body.dataset.mode = mode
    entered = t
    pen = null
    const explore = mode === 'glass' || mode === 'dive'
    $('act').textContent = explore ? '回到车上' : labels[chapter]
    $('boost').hidden = !!mode || chapter === 5
    $('next').hidden = !!mode || chapter === 5
    $('edit').hidden = !!mode || chapter === 5
    $('photo').hidden = mode === 'light' || mode === 'reveal'
    $('ride').hidden = mode === 'reveal'
    $('stop').hidden = mode === 'reveal'
  }
  function arrive(id) {
    chapter = id
    elapsed = 0
    boost = -20
    wing = -20
    reply = -20
    setMode('')
    $('stationNo').textContent = '第 ' + pad(chapter + 1) + ' 站　/　06'
    $('location').textContent = worlds[chapter]
    $('talk').textContent =
      chapter === 3 && new Date().getHours() === 2
        ? '这么晚还醒着呀。热可可给你，窗户借你画。'
        : cues[chapter]
    $('boost').textContent = '加速'
    fx(chapter === 5 ? 'spark' : 'whistle')
  }
  function depart(stop) {
    if (!stop) {
      photo = null
      chosen = false
    }
    whistles = Array.isArray(stop?.whistles) ? stop.whistles.filter(Number.isFinite) : []
    boosts = Array.isArray(stop?.boosts) ? stop.boosts : []
    replay = Array.isArray(stop?.replay) ? stop.replay.filter(p => Number.isFinite(p?.x) && Number.isFinite(p.y)) : []
    pearls = Array.isArray(stop?.pearls) ? stop.pearls.filter(p => Number.isFinite(p?.x) && Number.isFinite(p.y)) : []
    ink = []
    rideTime = stop?.rideTime ?? 0
    warp = -20
    souvenir = new Date()
    try {
      localStorage.setItem(recentKey, String(souvenir.getTime()))
    } catch {}
    clearStop()
    undo = null
    arrive(stop?.chapter ?? 0)
    switchPage('ride')
    if (stop && !photo) capture(false)
  }
  $('go').onclick = () => {
    if (editing) {
      editing = false
      switchPage('ride')
      warp = rideTime
      fx('spark')
    } else depart()
  }
  $('edit').onclick = () => {
    if (!paused && !mode) {
      editing = true
      undo = null
      switchPage('map')
    }
  }
  function capture(manual) {
    if (!manual && chosen) return
    const shot = document.createElement('canvas'),
      k = min(1, 1280 / screen.width, 1280 / screen.height)
    shot.width = round(screen.width * k)
    shot.height = round(screen.height * k)
    shot.getContext('2d').drawImage(screen, 0, 0, shot.width, shot.height)
    photo = shot
    chosen = manual
    if (manual) {
      flash = t + 0.21
      fx('snap')
      toast('这张风景会印在车票上')
    }
  }
  $('photo').onclick = () => capture(true)
  $('boost').onclick = () => {
    if (mode || chapter === 5) return
    boost = rideTime
    boosts.push([chapter, ratio()])
    fx('spark')
    $('boost').textContent = '疾驰中'
  }
  function advance() {
    if (!photo) capture(false)
    if (chapter < 5) arrive(chapter + 1)
    else {
      elapsed = sceneTime
      setMode('light')
    }
  }
  $('next').onclick = advance
  function action() {
    if (paused || mode === 'reveal') return
    if (mode === 'dive' || mode === 'glass') {
      capture(false)
      setMode('')
      $('talk').textContent = '慢慢坐好，我们继续往前走。'
      return
    }
    fx('whistle')
    switch (chapter) {
      case 0:
        whistles.push(rideTime)
        $('talk').textContent = '听见了！那头最大的云鲸，正朝我们游过来。'
        break
      case 1:
        wing = rideTime
        $('talk').textContent = '不抓紧的话，围巾就要飞走啦！'
        break
      case 2:
        setMode('dive')
        if (!pearls.length)
          pearls = [
            [0.22, 0.41],
            [0.72, 0.54],
            [0.44, 0.66],
          ].map(([x, y]) => ({ x, y, found: false }))
        $('talk').textContent = pearls.every((p) => p.found)
          ? '小灯都点亮了。'
          : '点亮三颗金色夜明珠，列车会等你。'
        break
      case 3:
        setMode('glass')
        $('talk').textContent = '在起雾的玻璃上写字。按相机，把这一幕印在车票上。'
        break
      case 4:
        reply = rideTime
        $('talk').textContent = '原来第一次鸣笛时，回应我的还有你。'
        break
      case 5:
        setMode('reveal')
        $('saveWarning').hidden = saveTrip()
        wake()
        fx('spark')
        break
    }
  }
  $('act').onclick = action
  function pause(value) {
    if (page !== 'ride' || mode === 'reveal') return
    paused = value
    $('pause').hidden = !paused
    $('ride').inert = paused
    document.querySelector('header').inert = paused
    if (paused) {
      pen = null
      $('play').focus({ preventScroll: true })
    } else wake()
  }
  $('stop').onclick = () => pause(true)
  $('play').onclick = () => pause(false)
  $('restart').onclick = () => {
    pause(false)
    editing = false
    switchPage('map')
  }
  $('replay').onclick = () => {
    editing = false
    switchPage('map')
  }
  document.addEventListener('keydown', (e) => {
    if (e.repeat || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 'Escape') {
      if (page === 'ride') pause(!paused)
      else if (page === 'map' && editing) $('go').click()
      else if (page === 'map') switchPage('intro')
      return
    }
    if (e.target.closest('button,a') && ['Enter', ' '].includes(e.key)) return
    if (paused) return
    if (e.key === 'Enter' && page === 'intro') board()
    else if (e.key === 'Enter' && page === 'map') $('go').click()
    else if (page === 'ride' && mode !== 'reveal') {
      if (e.key === ' ') {
        e.preventDefault()
        action()
      }
      if (e.key === 'ArrowUp') $('boost').click()
      if (e.key === 'ArrowRight' && chapter < 5 && !mode) advance()
      if (e.key.toLowerCase() === 'p' && !$('photo').hidden) $('photo').click()
      if (mode === 'dive' && Number(e.key) >= 1 && Number(e.key) <= 3) {
        const p = pearls[Number(e.key) - 1]
        findShell(w * p.x, h * p.y)
      }
    }
  })
  function ticket() {
    const paper = $('paper'),
      c = paper.getContext('2d')
    paper.width = 1080
    paper.height = 1320
    const type = (
      txt,
      x,
      y,
      size,
      weight = 650,
      align = 'left',
      color = '#2f2443',
      face = '"PingFang SC",system-ui',
    ) => {
      c.fillStyle = color
      c.font = weight + ' ' + size + 'px ' + face
      c.textAlign = align
      c.fillText(txt, x, y)
    }
    c.fillStyle = '#fff0ca'
    c.fillRect(0, 0, 1080, 1320)
    c.strokeStyle = '#bb7434'
    c.lineWidth = 3
    c.strokeRect(26, 26, 1028, 1268)
    type('不卜星际铁路局', 68, 105, 42, 900)
    type('B U B U    •    R A I L W A Y', 1010, 102, 26, 700, 'right', '#955727', 'Georgia')
    const shot = photo || data.express
    const x = 64,
      y = 150,
      sw = 952,
      sh = 525
    const s = max(sw / shot.width, sh / shot.height)
    c.save()
    c.beginPath()
    c.roundRect(x, y, sw, sh, 18)
    c.clip()
    // Fit portrait snapshots in full over a dark, wide copy of the scenery.
    if (shot.height > shot.width) {
      c.drawImage(shot, x, y + (sh - shot.height * s) * 0.5, sw, s * shot.height)
      c.fillStyle = '#02091ca6'
      c.fillRect(x, y, sw, sh)
      c.drawImage(shot, 540 - (shot.width / shot.height) * sh * 0.5, y, (shot.width / shot.height) * sh, sh)
    } else
      c.drawImage(
        shot,
        x + (sw - shot.width * s) * 0.5,
        y + (sh - shot.height * s) * 0.54,
        shot.width * s,
        shot.height * s,
      )
    c.restore()
    type('地球', 68, 788, 70, 900, 'left', '#2b2443', '"Songti SC",serif')
    type('宇宙尽头', 1010, 788, 70, 900, 'right', '#2b2443', '"Songti SC",serif')
    c.strokeStyle = '#b67536'
    c.setLineDash([9, 10])
    c.beginPath()
    c.moveTo(288, 768)
    c.lineTo(678, 768)
    c.stroke()
    c.setLineDash([])
    star(482, 768, 20, '#c36927', c)
    type('星轨特快  /  06 站', 70, 857, 29)
    type(
      [souvenir.getFullYear(), pad(souvenir.getMonth() + 1), pad(souvenir.getDate())].join('.') +
        '   ' +
        pad(souvenir.getHours()) +
        ':' +
        pad(souvenir.getMinutes()),
      1010,
      857,
      29,
      600,
      'right',
    )
    c.fillStyle = '#142548'
    c.beginPath()
    c.roundRect(64, 915, 490, 322, 20)
    c.fill()
    for (const [sx, sy, k] of stars) dot(82 + sx * 450, 928 + sy * 289, k * 1.8, '#ffdfa6', c)
    plot(c, line, { x: 92, y: 940, width: 434, height: 265 }, 1)
    type(names[kind], 603, 981, 43, 900)
    type('同行  /  太空猫 和 你', 605, 1051, 29)
    type('呼唤鲸群 ' + whistles.length + ' 次    加速 ' + boosts.length + ' 次', 605, 1105, 27)
    type('带回夜明珠 ' + pearls.filter((p) => p.found).length + ' 颗', 605, 1158, 27)
    type('今天，有人陪我去看宇宙了。', 605, 1232, 26, 750, 'left', '#ae4637')
  }
  $('print').onclick = () => {
    ticket()
    switchPage('receipt')
  }
  $('save').onclick = () => {
    $('paper').toBlob((blob) => {
      if (!blob) {
        toast('暂时无法保存车票')
        return
      }
      const url = URL.createObjectURL(blob),
        a = document.createElement('a')
      a.href = url
      a.download = '星轨特快-' + names[kind] + '.png'
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    })
  }
  if (location.protocol === 'file:') {
    for (const id of ['home', 'return']) {
      $(id).href = '#'
      $(id).onclick = (e) => {
        e.preventDefault()
        switchPage('intro')
      }
    }
  }
  function frameStep(dt) {
    t += dt
    if (page !== 'ride') return
    if (mode === 'reveal') {
      if (t - entered > (quiet ? 0.5 : 2.8)) switchPage('finish')
      return
    }
    if (mode) return

    // Scenery keeps animating on the map and during stops, but the train waits.
    rideTime += dt
    const speedy = rideTime - boost < 2.6
    if (!speedy && $('boost').textContent !== '加速') $('boost').textContent = '加速'
    elapsed += dt * (speedy ? 2.16 : 1)
    if (chapter === 0) {
      const p = position(ratio())
      replay.push({ x: p.x - 0.5, y: p.y - 0.5, fast: speedy, horn: rideTime - whistles.at(-1) < 1.3 })
      if (!photo && elapsed >= 4.7) capture(false)
    }
    if (elapsed >= sceneTime) advance()
  }
  function tick(now) {
    frame = 0
    if (paused || document.hidden) return
    const gap = now - last,
      interval = page === 'ride' || page === 'map' ? 1000 / 45 : 1000 / 24
    if (gap >= interval - 1) {
      const dt = min(0.085, gap * 0.001)
      last = now
      frameStep(dt)
      draw()
    }
    if (
      !frame &&
      mode !== 'light' &&
      page !== 'receipt' &&
      !(quiet && (page === 'intro' || page === 'finish'))
    )
      frame = requestAnimationFrame(tick)
  }
  function wake() {
    if (!frame && !paused && !document.hidden) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      checkpoint()
      cancelAnimationFrame(frame)
      frame = 0
      pen = null
    } else {
      parked = false
      wake()
    }
  })
  window.addEventListener('resize', resize)
  window.addEventListener('pagehide', checkpoint)
  resize()
  if (location.hash === '#resume') {
    const stop = readStop()
    if (stop) board(stop)
  }
  image('express', 'express.webp')
    .then(() => {
      readyIntro = true
      draw()
      wake()
    })
    .catch(() => {})
})()
