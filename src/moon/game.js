import { icon, mountTools, sfx } from './controls.js'
import { colors, homeKey, photoKey, roomKey, rooms, route, readHome } from './state.mjs'

const urls = ['/moon/whale.webp', '/moon/lake.webp', '/moon/home.webp']
const arts = []
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const W = 1672,
  H = 941,
  pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, abs, pow, sqrt, min, max } = Math
const clamp = (a, x, b) => max(a, min(x, b)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (t) => 1 - (1 - clamp(0, t, 1)) ** 3
const choices = [
  { x: 998, y: 295, name: '鲸鱼的梦', ink: colors[0], luna: '薄荷月', sub: '鲸鱼的梦是薄荷味的。' },
  { x: 1217, y: 211, name: '营火余烬', ink: colors[1], luna: '蜜糖月', sub: '把这一小团温暖带回家。' },
  { x: 1038, y: 678, name: '湖上晚霞', ink: colors[2], luna: '桃花月', sub: '落日还在湖底等你。' },
]
const canvas = $('#fx'),
  portrait = matchMedia('(orientation:portrait) and (max-width:760px)'),
  motion = matchMedia('(prefers-reduced-motion:reduce)')
const reduce = {
  get matches() {
    return motion.matches || document.documentElement.dataset.motion === 'off'
  },
}
let c = canvas.getContext('2d'),
  time = 0,
  page = 0,
  aim = { x: 998, y: 295 },
  chosen = 0,
  light = 0,
  photo = null,
  drag = null,
  items = [],
  moon = { x: 1220, y: 291, phase: 0 },
  fly = 0,
  fish = {},
  sparks = [],
  ripples = [],
  tool = 'move',
  caught = null
function rnd(i) {
  let z = sin(i * 97.93 + 187) * 37199.38
  return z - Math.floor(z)
}
function oval(x, y, r, color, ry = r, a = 0) {
  c.beginPath()
  c.ellipse(x, y, Math.max(0.01, r), Math.max(0.01, ry), a, 0, tau)
  c.fillStyle = color
  c.fill()
}
function glow(x, y, r, col, alpha = 1, stretch = 1) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, col)
  g.addColorStop(0.38, col + '7c')
  g.addColorStop(1, col + '00')
  c.save()
  c.translate(x, y)
  c.scale(1, stretch)
  c.globalAlpha *= alpha
  c.fillStyle = g
  c.fillRect(-r, -r, r * 2, r * 2)
  c.restore()
}
function curve(path, col, width = 2) {
  c.strokeStyle = col
  c.lineWidth = width
  c.stroke(new Path2D(path))
}
function shape(path, col) {
  c.fillStyle = col
  c.fill(new Path2D(path))
}
const starPath = new Path2D('M0 -1.2Q.1 -.12 .88 0Q.08 .11 0 1.2Q-.07 .08 -.88 0Q-.09 -.12 0 -1.2')
function star(x, y, r, col = '#fff6c5', rot = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(rot)
  c.scale(r, r)
  c.fillStyle = col
  c.fill(starPath)
  c.restore()
}
function sparkle(x, y, r, col = '#ffcd6e') {
  glow(x, y, r * 3, col, 0.52)
  star(x, y, r, col)
  star(x, y, r * 0.68, '#fffce0')
}
function burst(x, y, col, count = 30, power = 1) {
  if (reduce.matches) return
  for (let i = 0; i < count; i++) {
    let a = Math.random() * tau,
      v = (90 + Math.random() * 340) * power
    sparks.push({
      x,
      y,
      dx: cos(a) * v,
      dy: sin(a) * v - 120,
      age: 0,
      life: 0.5 + Math.random() * 1.1,
      r: 2 + Math.random() * 6,
      col: i % 4 ? col : '#fff6c2',
    })
  }
  if (sparks.length > 145) sparks.splice(0, sparks.length - 145)
}
function ripple(x, y, col) {
  if (!reduce.matches) ripples.push({ x, y, col, t: 0 })
}
function transient(dt) {
  for (const e of ripples) {
    e.t += dt
    if (e.t > 1.4) continue
    c.save()
    c.globalAlpha = 0.86 * (1 - e.t / 1.4)
    c.lineWidth = 2
    c.strokeStyle = e.col
    c.beginPath()
    c.ellipse(e.x, e.y, 13 + 120 * e.t, 3 + 24 * e.t, 0, 0, tau)
    c.stroke()
    c.restore()
  }
  for (const s of sparks) {
    s.age += dt
    s.x += dt * s.dx
    s.y += dt * s.dy
    s.dy += 480 * dt
    s.dx *= pow(0.35, dt)
    if (s.age > s.life) continue
    const k = 1 - s.age / s.life
    star(s.x, s.y, k * s.r, s.col, s.age)
  }
  if (sparks.length) sparks = sparks.filter((e) => e.age < e.life)
  if (ripples.length) ripples = ripples.filter((e) => e.t < 1.4)
}
function glitter(x, y, rx, ry, col, n = 24) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < n; i++) {
    const z = rnd(i + 23),
      b = time * (0.7 + z) + i * 2.2
    c.globalAlpha = 0.17 + 0.24 * (1 + sin(b * 2))
    const X = x + rx * (rnd(i) - 0.5) * 2 + 12 * cos(b * 0.6),
      Y = y + ry * (rnd(i + 79) - 0.5) * 2 + 16 * sin(b * 0.8)
    if (i % 7 === 0) star(X, Y, 4 + z * 5, col)
    else oval(X, Y, z * 2.1 + 0.8, col)
  }
  c.restore()
}
function shimmer(x, y, col, wide = 90, h = 145) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 33; i++) {
    const z = i / 33,
      k = 1 - z * 0.65,
      a = time * 1.8 + i * 1.75
    c.globalAlpha = (0.09 + 0.075 * sin(a)) * k
    oval(
      x + wide * (rnd(i + 5) - 0.5) * k + 12 * sin(a * 0.7),
      y + h * z + 2 * sin(a),
      wide * (0.1 + 0.6 * rnd(36 - i)) * k,
      col,
      0.8 + 1.8 * rnd(i - 9),
    )
  }
  c.restore()
}
function constellation(x, y, col, n = 7) {
  let pts = []
  c.save()
  c.translate(x, y)
  for (let i = 0; i < n; i++) pts.push([(i - 3) * 56, (rnd(i + 3) - 0.48) * 123 + sin(i + time) * 6])
  c.beginPath()
  pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)))
  c.lineWidth = 1.6
  c.strokeStyle = col + 'a2'
  c.stroke()
  pts.forEach(([a, b], i) => sparkle(a, b, i === 3 ? 17 : 6 + 4 * rnd(i), col))
  c.restore()
}
const fw = 576,
  fh = 416
function finder() {
  let x = aim.x - fw / 2,
    y = aim.y - fh / 2,
    ink = choices[chosen].ink
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.roundRect(0, 0, fw, fh, 20)
  c.clip()
  c.fillStyle = ink + '0b'
  c.fillRect(0, 0, fw, fh)
  constellation(fw / 2, fh * 0.44, ink)
  glitter(fw * 0.5, fh * 0.5, fw * 0.45, fh * 0.46, ink, 19)
  c.restore()
}
function aimMarks() {
  const color = choices[chosen].ink
  c.save()
  c.translate(aim.x, aim.y)
  for (const k of [1, -1])
    for (const j of [1, -1]) {
      c.save()
      c.scale(k, j)
      c.translate(-fw / 2, -fh / 2)
      curve('M0 48V16Q0 0 16 0H53', '#03163799', 7)
      curve('M0 48V16Q0 0 16 0H53', '#fff6da', 4)
      c.restore()
    }
  const r = 34 + sin(time * 2) * 2
  c.strokeStyle = '#ffffffb0'
  c.lineWidth = 1.4
  c.beginPath()
  c.arc(0, 0, r, 0, tau)
  c.stroke()
  for (let i = 0; i < 4; i++) {
    c.rotate(pi / 2)
    curve('M0 25V43', '#fff8dd', 3)
  }
  c.fillStyle = '#fffede'
  oval(0, 0, 3, c.fillStyle)
  c.translate(0, fh / 2 + 14)
  c.fillStyle = '#041634bc'
  c.beginPath()
  c.roundRect(-68, -20, 136, 40, 20)
  c.fill()
  star(-46, 0, 8, color)
  c.fillStyle = '#ffffec'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '600 21px "PingFang SC",sans-serif'
  c.fillText(choices[chosen].name, 9, 0)
  c.restore()
}
function exposure() {
  glitter(1059, 280, 576, 226, '#ffd273', 64)
  glitter(274, 787, 245, 92, '#ffca78', 17)
  shimmer(1040, 685, '#ffcc98', 103, 172)
  glow(545, 777, 110, '#ff8a2f', 0.28 + 0.06 * sin(time * 6))
  glow(468, 523, 30, '#ffc03b', 0.34)
  glow(1217, 156, 58, '#ffaf28', 0.35 + 0.14 * cos(time * 7))
  const t = (time * 0.16) % 1
  if (t < 0.33) {
    c.save()
    c.globalAlpha = sin((t / 0.33) * pi) * 0.9
    let x = 692 - 1120 * t,
      y = 22 + 537 * t
    curve('M' + x + ' ' + y + 'l112 -54', '#ffd996a1', 1.4)
    sparkle(x, y, 6)
    c.restore()
  }
}
function lunar(x, y, r, phase, col, a = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(r / 100, r / 100)
  glow(0, 0, 212, col, 0.42)
  glow(0, 0, 135, '#fff8af', 0.18)
  const g = c.createLinearGradient(-70, -90, 40, 98)
  g.addColorStop(0, '#fffbd5')
  g.addColorStop(0.46, '#ffdf92')
  g.addColorStop(1, col)
  c.save()
  c.beginPath()
  c.arc(0, 0, 99, 0, tau)
  if (phase !== 1) {
    const offset = phase === 0 ? 51 : 114
    c.moveTo(offset + 99, -40)
    c.arc(offset, -40, 99, 0, tau, true)
  }
  c.clip('evenodd')
  c.beginPath()
  c.arc(0, 0, 99, 0, tau)
  c.clip()
  c.fillStyle = g
  c.fillRect(-100, -100, 200, 200)
  for (let i = 0; i < 70; i++) {
    let a = i * 1.38,
      d = 99 * sqrt(rnd(i + 4))
    oval(cos(a) * d, sin(a) * d, 2 + rnd(i + 33) * 10, i % 3 ? '#f992341c' : '#fffed14a', rnd(i + 15) * 5 + 1, a)
  }
  for (const [a, b, m] of [
    [-72, 2, 8],
    [-46, 51, 13],
    [12, 75, 6],
    [18, -46, 14],
    [60, 13, 12],
    [-7, -20, 5],
  ]) {
    oval(a, b, m, '#bb682437')
    oval(a - 1, b - 2, m * 0.9, '#fca64744')
  }
  c.lineWidth = 4
  c.strokeStyle = '#fffbd7'
  c.beginPath()
  c.arc(0, 0, 97, 0, tau)
  c.stroke()
  c.restore()
  if (phase === 0) {
    sparkle(44, -4, 20, col)
    star(24, 31, 7, '#fff9d5')
  }
  star(-77, -60, 10)
  star(-46, 74, 8)
  c.restore()
}
// A flexible spine, a separate forked tail and a pair of translucent fins.
function koi(x, y, s, angle, col, phase) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(s, s)
  const wag = sin(time * 5 + phase),
    b = wag * 9
  glow(-7, 0, 86, col, 0.25, 0.47)
  c.fillStyle = col + 'ac'
  c.beginPath()
  c.moveTo(-26, b * 0.6)
  c.bezierCurveTo(-37, b, -48, b - 21, -66, b * 2 - 18)
  c.quadraticCurveTo(-60, b * 2, -49, b * 1.5)
  c.quadraticCurveTo(-64, b * 2, -68, b * 2 + 21)
  c.quadraticCurveTo(-50, b + 19, -26, b * 0.6)
  c.fill()
  c.beginPath()
  c.moveTo(45, 0)
  c.bezierCurveTo(30, -21, 1, -16, -39, b)
  c.bezierCurveTo(2, 12, 23, 23, 45, 0)
  const g = c.createLinearGradient(-37, 0, 44, 0)
  g.addColorStop(0, col + '55')
  g.addColorStop(0.64, col)
  g.addColorStop(1, '#fff4cb')
  c.fillStyle = g
  c.fill()
  c.strokeStyle = '#fff5d9'
  c.lineWidth = 1.4
  c.stroke()
  shape('M12 4Q6 20 -10 24L-3 11Z', col + 'bd')
  curve('M13 -12Q6 -2 16 11', '#fff3bd', 1.8)
  oval(30, -3, 3.2, '#19304a')
  oval(31, -4, 1.4, '#fff8cc')
  star(-6, 0, 5, '#fff7c9')
  oval(-19, b * 0.46, 1.9, '#fff7c9')
  c.restore()
}
function school(x, y, rx, ry, n, col, s = 1) {
  for (let i = 0; i < n; i++) {
    const angle = (i * tau) / n + time * (0.43 + rnd(i + 1) * 0.25)
    const u = x + rx * cos(angle),
      v = y + ry * sin(angle) + sin(angle * 4 + i) * 16
    let theta = Math.atan2(ry * cos(angle), -rx * sin(angle))
    koi(u, v, (0.42 + rnd(i + 10) * 0.36) * s, theta, i % 3 ? col : '#ffda85', i)
  }
}
function nightLake() {
  const v = fish,
    k = v.progress,
    ink = choices[light].ink
  glitter(604, 649, 370, 135, ink, 33)
  glitter(1371, 430, 133, 106, '#ffc570', 14)
  glow(1464, 381, 140, '#ffad41', 0.33 + 0.08 * sin(time * 5))
  shimmer(1014, 350, '#ffac4c', 91, 140)
  shimmer(514, 346, '#6cfcfc', 129, 122)
  let x = v.x,
    y = v.y + 5 * sin(time * 2.4),
    z = 0
  if (v.state === 'cast') {
    const u = v.anim
    x = mix(821, x, u)
    y = mix(170, y, u) - 350 * sin(pi * u)
  } else if (v.state === 'ready') {
    y = 435 + sin(time * 2) * 9
    x = 823 + sin(time * 1.6) * 34
  } else if (v.state === 'bite') {
    y -= k * 99
    y += sin(time * 11) * 6
    x += 30 * sin(time * 5) * (1 - k)
    const q = 0.3 + 0.7 * k
    c.save()
    c.globalAlpha = q * 0.82
    lunar(x - 9, y + 95, 47 + k * 68, light, ink, -0.5 + k * 0.5)
    c.restore()
    school(x, y + 75, 100 + 107 * k, 55, 4, ink, 0.94)
    glow(x, y, 86, ink, 0.42, 0.32)
  } else if (v.state === 'lift' || v.state === 'caught') {
    const p = v.state === 'caught' ? 1 : v.anim
    z = p
    x = mix(v.x, 726, ease(p))
    y = mix(v.y - 40, 339, ease(p)) - 84 * sin(pi * p)
    shimmer(726, 448, '#ffdd90', 140, 250)
    glow(726, 478, 210, ink, 0.16, 0.4)
    school(x, y, 155 + p * 43, 98 + p * 43, 6, ink, 1.14)
  }
  if (v.state !== 'caught') {
    c.save()
    c.globalAlpha = 1 - z
    c.beginPath()
    c.moveTo(823, 162)
    c.quadraticCurveTo(832 + (x - 823) * 0.7 + 23 * sin(time * 2) * (1 - k), mix(182, y, 0.52), x, y)
    c.strokeStyle = '#00142b99'
    c.lineWidth = 4
    c.stroke()
    c.strokeStyle = '#fff6ca'
    c.lineWidth = 2
    c.stroke()
    c.restore()
  }
  if (v.state === 'caught' || v.state === 'lift') {
    lunar(x, y, 95 + z * 36, light, ink, -0.15 + sin(time) * 0.08)
    glitter(x, y, 226, 160, ink, 30)
    return
  }
  if (v.state === 'bite' || v.state === 'wait') {
    for (let i = 0; i < 3; i++) {
      const r = (time * 0.64 + i / 3) % 1
      c.strokeStyle = ink
      c.globalAlpha = 0.82 * (1 - r)
      c.lineWidth = 2.6
      c.beginPath()
      c.ellipse(x, y + 7, 103 * r + 8, 24 * r + 4, 0, 0, tau)
      c.stroke()
    }
    c.globalAlpha = 1
  }
  sparkle(x, y, 21 + sin(time * 3) * 3, ink)
  if (v.state === 'bite') {
    c.save()
    c.translate(x, y - 42)
    c.rotate(sin(time * 7) * 0.14)
    c.lineWidth = 7
    curve('M0 -12V-45M-20 -6L-36 -27M21 -7L35 -26', '#fff2b1', 6)
    c.restore()
  }
}
function hanging(item, i) {
  const { x, y, type } = item
  if (type === 'print') {
    c.save()
    c.translate(x, y)
    c.rotate(-0.12 + 0.045 * sin(time + i))
    if (photo) c.drawImage(photo, -107, -68, 214, (photo.height * 214) / photo.width)
    else {
      c.fillStyle = '#fffbe6'
      c.fillRect(-107, -68, 214, 178)
      if (arts[0]) c.drawImage(arts[0], 676, 70, 697, 505, -99, -60, 198, 143)
      else {
        c.fillStyle = '#11244a'
        c.fillRect(-99, -60, 198, 143)
        lunar(0, 10, 56, 0, '#80f4ed')
      }
    }
    oval(0, -57, 8, '#cc4628')
    oval(-2, -59, 4, '#ff9461')
    c.restore()
  } else if (type === 'lantern') {
    c.save()
    c.translate(x, y)
    c.rotate(0.08 * sin(time * 1.7 + i))
    glow(0, 0, 116, '#ff9d29', 0.63 + sin(time * 3 + i) * 0.06)
    curve('M0 -112V-40M-12 -36Q-10 -59 0 -55Q10 -59 12 -36', '#ffdc9c', 2.6)
    oval(0, 2, 31, '#dd652e', 38)
    oval(-3, 0, 27, '#ffab44', 36)
    oval(-2, 0, 18, '#ffdc71', 36)
    oval(0, 0, 10, '#fffbd0', 32)
    oval(0, -34, 17, '#2a2542', 6)
    oval(0, 34, 17, '#3b2242', 6)
    curve('M-3 38L-7 67M0 38V70M3 38L5 65', '#ff8b4b', 3)
    star(0, 0, 12, '#fff')
    c.restore()
  } else if (type === 'bloom') {
    c.save()
    c.translate(x, y)
    glow(0, -40, 94, '#6bf1c0', 0.29)
    for (let j = 0; j < 9; j++) {
      let u = (j - 4) * 10 + 4 * sin(time + j),
        v = -22 - rnd(j + i * 2) * 50
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(u * 0.36, v * 0.67, u, v)
      c.strokeStyle = '#74ca91'
      c.lineWidth = 2.2
      c.stroke()
      oval(0.4 * u + (j - 4) * 3, v * 0.4, 11, j % 2 ? '#82cf76' : '#b8ee85', 4, u < 0 ? 0.4 : -0.4)
      sparkle(u, v, 9 + rnd(i + j) * 9, j % 2 ? '#ffb05f' : '#a1fbef')
    }
    c.restore()
  }
}
function heavens(q, col) {
  const k = sin(pi * q)
  c.save()
  c.globalAlpha *= k
  c.globalCompositeOperation = 'lighter'
  // Each shaft fades gradually towards the zenith. Leave the observatory in shadow.
  for (let j = 0; j < 2; j++) {
    const a = time * 0.54 + j * 0.95
    const g = c.createLinearGradient(0, -218, 0, 15)
    g.addColorStop(0, '#5067ff00')
    g.addColorStop(0.52, col + '20')
    g.addColorStop(0.81, '#68f7de5c')
    g.addColorStop(0.94, col + 'a3')
    g.addColorStop(1, '#37ded300')
    c.fillStyle = g
    for (let x = -12; x <= W + 20; x += 6) {
      const y = 241 + 87 * sin(x * 0.006 + a) + 45 * sin(x * 0.012 + a * 0.6) - j * 62
      const gap = clamp(0.06, (abs(x - 827) - 146) / 230, 1)
      c.globalAlpha = k * gap * (0.47 + 0.16 * sin(x * 0.29 + a)) * (j ? 0.7 : 1)
      c.save()
      c.transform(1, 0, -0.24, 1 + 0.14 * sin(x * 0.11 + a), x, y)
      c.fillRect(-4, -218, 8, 234)
      c.restore()
    }
  }
  for (let j = 0; j < 23; j++) {
    const t = (q * 1.41 + rnd(j)) % 1
    const x = W * rnd(j - 7) + 200 - 550 * t,
      y = -13 + 369 * t
    c.globalAlpha = sin(pi * t) * k * 0.92
    const g = c.createLinearGradient(x, y, x + 114, y - 76)
    g.addColorStop(0, '#fff2bd')
    g.addColorStop(1, col + '00')
    curve('M' + x + ' ' + y + 'l114 -76', g, 1 + (j % 3))
    star(x, y, 7, '#ffeabc')
  }
  c.restore()
}
function garden() {
  const ink = moonTone().ink
  if (fly > 0) heavens(1 - fly / 7, ink)
  glitter(796, 378, 350, 162, '#ffe6a0', 44)
  glitter(780, 785, 111, 89, '#a4fdff', 19)
  shimmer(772, 488, ink, 94, 112)
  glow(822, 272, 120, '#ffb34d', 0.24 + 0.08 * sin(time * 3))
  for (let i = 0; i < 28; i++) {
    const t = (time * 0.42 + rnd(i + 19)) % 1
    const x = (i % 2 ? 797 : 941) + (i % 2 ? 1 : -1) * 15 * t + 14 * rnd(i + 4) + 3 * sin(t * 5)
    c.save()
    c.globalAlpha = 0.6 * sin(pi * t)
    oval(x, 644 + t * 169, 1.4, '#b7ffff', 6 + 5 * rnd(i))
    c.restore()
  }
  lunar(moon.x, moon.y, 107, moon.phase, ink, 0.04 * sin(time))
  glitter(moon.x, moon.y, 173, 126, ink, 21)
  c.save()
  c.globalCompositeOperation = 'lighter'
  glow(moon.x, moon.y, 345, ink, 0.1)
  glow(795 + clamp(-150, (moon.x - 800) * 0.48, 143), 512, 127, ink, 0.25, 0.37)
  c.restore()
  let last = moon
  for (const item of items)
    if (item.type === 'lantern') {
      const mx = (last.x + item.x) / 2,
        my = (last.y + item.y) / 2 + 20
      curve(
        'M' + last.x + ' ' + (last.y - 9) + 'Q' + mx + ' ' + my + ' ' + item.x + ' ' + (item.y - 111),
        '#ffdd9988',
        2,
      )
      for (let j = 1; j < 10; j++) {
        const t = j / 10,
          x = (1 - t) ** 2 * last.x + 2 * t * (1 - t) * mx + t * t * item.x
        const y = (1 - t) ** 2 * (last.y - 9) + 2 * t * (1 - t) * my + t * t * (item.y - 111)
        sparkle(x, y, 4 + (j % 2) * 2, '#ffcd82')
      }
      last = item
    }
  items.forEach(hanging)
  if (fly > 0) {
    const q = 1 - fly / 7
    for (let i = 0; i < 13; i++) {
      const u = clamp(0, q * 1.36 - i * 0.03, 1),
        a = u * tau,
        side = i % 2 ? 1 : -1
      if (u <= 0 || u >= 1) continue
      const rx = 275 + rnd(i) * 210,
        ry = 117 + rnd(i + 3) * 123
      const x = 780 + cos(a - pi * 0.5) * rx * side,
        y = 540 - (1 - cos(a)) * ry
      const angle = Math.atan2(-sin(a) * ry, cos(a) * rx * side)
      koi(x, y, (0.57 + rnd(i + 7) * 0.7) * Math.pow(sin(pi * u), 0.38), angle, i % 3 ? ink : '#ffc466', i)
      sparkle(x - 54 * cos(angle), y - 54 * sin(angle), 6 * sin(pi * u), ink)
    }
  } else if (moon.y > 438 && moon.y < 647 && moon.x > 545 && moon.x < 1000) school(796, 525, 188, 47, 4, ink)
}
function render(dt = 0) {
  c.clearRect(0, 0, W, H)
  c.lineJoin = c.lineCap = 'round'
  if (page === 0) {
    exposure()
    finder()
    aimMarks()
  }
  if (page === 1) nightLake()
  if (page === 2) garden()
  transient(dt)
}

const by = (id) => document.getElementById(id),
  action = by('action'),
  stage = by('stage'),
  card = by('print'),
  output = by('photo')
const scenes = [
  ['第一幕　·　借一颗星', '把<em>月亮</em>钓回家', '拖动取景框，拍下你喜欢的光。'],
  ['第二幕　·　月海夜钓', '湖里有个<em>月亮</em>', '点水面抛竿，等星星咬钩。'],
  ['第三幕　·　回到星球', '今晚<em>月色</em>真好', '拖动月亮，试着放进池塘。'],
]
let dialogKind = '',
  frame = 0,
  prev = 0,
  msgTimer = 0,
  prevAction = '',
  enabled = false,
  undo = [],
  catchCount = 0,
  lastDrop = 0,
  storageWarningShown = false
const collection = [
  ['move', '移动'],
  ['lantern', '星灯'],
  ['bloom', '星花'],
  ['print', '相纸'],
]
const progress = () =>
  (by('action').querySelector('.ring circle').style.strokeDashoffset = 302 * (1 - fish.progress))
const tone = () => choices[light]
const moonTone = () => choices[caught ?? light]
const currentDate = () => new Date().toLocaleDateString('sv-SE').replaceAll('-', '.')
function message(str, length = 2400) {
  clearTimeout(msgTimer)
  by('toast').hidden = !str
  by('toast').textContent = str
  if (str) msgTimer = setTimeout(() => (by('toast').hidden = true), length)
}
function stale() {
  if (!storageWarningShown) {
    message('存储空间不足或已关闭，变动只在本页保留。', 4200)
    storageWarningShown = true
  }
}
function record() {
  try {
    localStorage.setItem(homeKey, JSON.stringify({ items, moon, light, catchCount, caught }))
  } catch {
    stale()
  }
}
function keepPhoto() {
  try {
    localStorage.setItem(photoKey, photo.toDataURL('image/jpeg', 0.9))
  } catch {
    stale()
  }
}
async function restore() {
  const data = readHome()
  if (!data) return
  ;({ items, moon, light, catchCount, caught } = data)
  chosen = light
  aim = { x: tone().x, y: tone().y }
  try {
    const url = localStorage.getItem(photoKey)
    if (!url?.startsWith('data:image/jpeg;base64,')) return
    const img = new Image()
    img.src = url
    await img.decode()
    photo = img
  } catch {} // A damaged print does not invalidate a furnished planet.
}
function remember(n) {
  try {
    localStorage.setItem(roomKey, rooms[n])
    localStorage.setItem('bubu:recent:' + route, String(Date.now()))
  } catch {
    stale()
  }
}
function resize() {
  const w = canvas.getBoundingClientRect().width
  const scale = clamp(0.42, (w * min(1.55, devicePixelRatio)) / W, 1.16)
  canvas.width = Math.round(W * scale)
  canvas.height = Math.round(H * scale)
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
  if (enabled) {
    if (page === 0) focusAt(aim.x, aim.y)
    if (page === 2 && portrait.matches) {
      const [l, r] = bounds()
      moon.x = clamp(l + 94, moon.x, r - 94)
    }
    render()
  }
}
function point(x, y) {
  const b = canvas.getBoundingClientRect()
  return { x: ((x - b.x) / b.width) * W, y: ((y - b.y) / b.height) * H }
}
function bounds() {
  const b = $('.port').getBoundingClientRect()
  return [point(b.x, 0).x, point(b.right, 0).x]
}
function focusAt(x, y, pin) {
  aim = { x: clamp(fw / 2 + 18, x, W - fw / 2 - 18), y: clamp(fh / 2 + 16, y, H - fh / 2 - 53) }
  if (portrait.matches) {
    const view = W / 1.5066
    let start = clamp(0, aim.x + fw / 2 + 28 - view, W - view)
    start = Math.max(start, Math.min(171, aim.x - fw / 2 - 23))
    by('world').style.left = (-start * 100) / view + '%'
  } else by('world').style.left = ''
  $('.titles').classList.toggle('dimmed', !portrait.matches && aim.x - fw / 2 < 608 && aim.y - fh / 2 < 344)
  $('.info').classList.toggle('dimmed', !portrait.matches && aim.x + fw / 2 > 1230 && aim.y + fh / 2 > 756)
  let d = Infinity,
    best = 0
  choices.forEach((o, i) => {
    let n = (aim.x - o.x) ** 2 + (aim.y - o.y) ** 2
    if (n < d) {
      d = n
      best = i
    }
  })
  chosen = pin ?? best
  all('#spots button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === chosen)))
  if (page === 0) actionUI('camera', choices[chosen].name, '拍下这束光')
}
function actionUI(id, label, hint) {
  const key = id + label + hint
  if (key === prevAction) return
  prevAction = key
  by('cue').textContent = label
  by('hint').textContent = hint
  action.setAttribute('aria-label', label + (/[！…]$/.test(label) ? '' : '，') + hint)
  action.title = hint
  action.querySelector('span').innerHTML = icon(id)
  action.classList.toggle('ready', page === 1 && fish.state === 'bite' && !fish.pulling)
}
function albumUI() {
  const album = by('album')
  album.innerHTML = icon('print') + (photo ? '我的相片' : '试拍一张')
  album.hidden = page === 1 && !photo
  by('undo').disabled = !undo.length
}
function resetFish() {
  fish = { state: 'ready', progress: 0, anim: 0, x: 701, y: 560, pulling: false, wait: 0 }
  progress()
}
// A slow response for an earlier tab must never cover the current one.
let request = 0
const restored = restore()
async function art(n) {
  if (arts[n]) return arts[n]
  const img = new Image()
  img.src = urls[n]
  await img.decode()
  arts[n] = img
  return img
}
async function setPage(n) {
  const id = ++request
  enabled = false
  drag = null
  fish.pulling = false
  cancelAnimationFrame(frame)
  frame = 0
  if (card.open) card.close()
  message('')
  stage.inert = true
  stage.setAttribute('aria-busy', 'true')
  by('retry').hidden = true
  action.disabled = true
  $('footer').inert = true
  const wait = setTimeout(() => {
    if (id === request) message('正在铺开夜空…', 30000)
  }, 220)
  try {
    const [image] = await Promise.all([art(n), restored])
    if (id !== request) return
    image.id = 'art'
    if (image !== by('art')) by('art').replaceWith(image)
  } catch {
    if (id === request) {
      message('')
      by('retry').hidden = false
      by('story').textContent = '画面没能加载，试试重新载入，或换一幕。'
      by('retry').onclick = () => setPage(n)
    }
    return
  } finally {
    clearTimeout(wait)
    if (id === request) {
      stage.inert = false
      stage.removeAttribute('aria-busy')
    }
  }
  enabled = true
  $('footer').inert = false
  action.disabled = false
  if (location.hash !== rooms[n] && (n !== 0 || location.hash))
    history.replaceState(null, '', location.pathname + location.search + rooms[n])

  message('')
  drag = null
  page = n
  by('world').style.left = ''
  $('.info').classList.remove('dimmed')
  $('.titles').classList.remove('dimmed')
  fly = 0
  sparks = []
  ripples = []
  prevAction = ''
  if (card.open) card.close()
  document.documentElement.dataset.page = n
  by('art').alt = [
    '小猫举起相机，背着篝火营地的云鲸正游过黄昏的湖面。',
    '小猫坐在木码头上钓鱼，金色的小鱼点亮湖底。',
    '瀑布从小星球的池塘倾泻而下，天文台门口等着一只小猫。',
  ][n]
  by('world').classList.remove('enter')
  void stage.offsetWidth
  by('world').classList.add('enter')
  const [chapter, title, desc] = scenes[n]
  $('.episode').textContent = chapter
  $('h1').innerHTML = title
  by('story').textContent = desc
  all('[data-tab]').forEach((b, i) => b.setAttribute('aria-current', String(i === n)))
  by('decor').hidden = n !== 2
  by('revise').hidden = n !== 2
  by('spots').hidden = n === 2
  resetFish()
  albumUI()
  if (n === 0) {
    by('spots').innerHTML = choices
      .map((o) => '<button style="--dot:' + o.ink + '">' + o.name + '</button>')
      .join('')
    all('#spots button').forEach(
      (btn, i) =>
        (btn.onclick = () => {
          focusAt(choices[i].x, choices[i].y, i)
          sfx('click')
          render()
        }),
    )
    by('note').textContent = '每一种光，都会钓起不同的月亮'
    canvas.ariaLabel = '点击或用方向键移动取景框，按空格拍照'
  } else if (n === 1) {
    by('spots').innerHTML = '<button style="--dot:' + tone().ink + '">星饵 · ' + tone().name + '</button>'
    by('spots').firstChild.onclick = () => setPage(0)
    by('note').textContent = '点水面选落点，咬钩后按住收线'
    canvas.ariaLabel = '点水面抛竿，按住水面或空格收线'
    actionUI('hook', '抛竿', photo ? '用刚拍到的光做鱼饵' : '用一颗星星做鱼饵')
  } else {
    selectTool('move')
    canvas.ariaLabel = '点选装饰后点击星球放置。方向键移动月亮，按 P 在月亮旁放置装饰，空格键生成明信片。'
    actionUI('camera', '寄一张明信片', '把星球保存成图片')
  }
  remember(n)
  resize()
  schedule()
}
function cast(x = 704, y = 590) {
  if (fish.state !== 'ready') return
  Object.assign(fish, {
    state: 'cast',
    x: clamp(portrait.matches ? 534 : 305, x, 1010),
    y: clamp(476, y, 730),
    anim: 0,
  })
  sfx('water')
  actionUI('hook', '等一等…', '看水里的星光')
  by('story').textContent = '水底有什么东西，正在靠近。'
  schedule()
}
function pull() {
  if (fish.state === 'ready') {
    cast()
    return
  }
  if (fish.state === 'caught') {
    setPage(2)
    return
  }
  if (fish.state !== 'bite') return
  fish.pulling = true
  fish.progress = min(1, fish.progress + 0.14)
  action.classList.remove('ready')
  sfx('pop')
  actionUI('pull', '再拉一点', '按住或连续轻点')
  ripple(fish.x, fish.y, tone().ink)
  schedule()
}
function advance(dt) {
  const v = fish
  if (page === 1) {
    if (v.state === 'cast') {
      v.anim += dt / (reduce.matches ? 0.16 : 0.64)
      if (v.anim >= 1) {
        v.state = 'wait'
        v.anim = 0
        v.wait = 0.87
        sfx('water')
        ripple(v.x, v.y, tone().ink)
        burst(v.x, v.y, tone().ink, 19, 0.45)
      }
    } else if (v.state === 'wait') {
      v.wait -= dt
      if (v.wait <= 0) {
        v.state = 'bite'
        v.wait = 1
        sfx('pop')
        ripple(v.x, v.y, tone().ink)
        actionUI('pull', '咬钩啦！', '按住收线，也可以连点')
        by('story').textContent = '这条「鱼」怎么圆圆的？'
      }
    } else if (v.state === 'bite') {
      if (v.pulling) v.progress = min(1, v.progress + dt * 0.57)
      progress()
      if (v.progress >= 1) {
        v.pulling = false
        v.state = 'lift'
        v.anim = 0
        burst(v.x, v.y - 35, tone().ink, 92, 1.25)
        ripple(v.x, v.y, '#fff4cf')
        sfx('whoosh')
        actionUI('moon', '钓到月亮了！', '等它飞出水面')
      }
    } else if (v.state === 'lift') {
      v.anim += dt / (reduce.matches ? 0.16 : 1.45)
      if (v.anim >= 1) {
        v.state = 'caught'
        v.anim = 1
        catchCount++
        undo = []
        moon.phase = light
        caught = light
        record()
        remember(2)
        actionUI('home', '带月亮回家', '点这里布置星球')
        by('story').textContent = '你用' + tone().name + '钓起了一轮' + tone().luna + '。'
        by('note').textContent = '你已经钓起 ' + catchCount + ' 次月亮'
        burst(726, 339, tone().ink, 42, 0.75)
        by('spots').innerHTML = '<button style="--dot:' + tone().ink + '">再钓一次</button>'
        by('spots').firstChild.onclick = () => setPage(1)
      }
    }
  }
  if (fly > 0) fly = max(0, fly - dt)
}
function schedule() {
  if (enabled && !frame && !document.hidden && !card.open) frame = requestAnimationFrame(tick)
}
function tick(now) {
  frame = 0
  if (!enabled || document.hidden || card.open) return
  let dt = min(0.075, (now - prev) / 1000)
  if (dt >= 0.032 || reduce.matches) {
    prev = now
    if (!reduce.matches) time += dt
    advance(dt)
    render(dt)
  }
  if (!reduce.matches || (page === 1 && (fish.pulling || ['cast', 'wait', 'lift'].includes(fish.state))))
    schedule()
}
function checkpoint() {
  undo.push(JSON.stringify({ items, moon }))
  if (undo.length > 30) undo.shift()
  by('undo').disabled = false
}
function selectTool(k) {
  tool = k
  all('#decor button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === k)))
  by('story').textContent = {
    move: '拖动月亮，试着放进池塘。',
    lantern: '点两处挂灯，星光会连成一串。',
    bloom: '点一片草地，让星花盛开。',
    print: photo ? '点一下，挂上你刚才拍的照片。' : '先去第一幕拍一张照片吧。',
  }[k]
  by('note').textContent = '拖动摆件可挪动位置，布置会留在这台设备上。'
}
function place(p) {
  if (tool === 'print' && !photo) {
    message('先去第一幕拍一张照片吧。')
    return
  }
  if (tool === 'move') {
    const found = [...items]
      .reverse()
      .find(
        (e) => Math.hypot(p.x - e.x, p.y - e.y + (e.type === 'bloom' ? 31 : 0)) < (e.type === 'print' ? 105 : 64),
      )
    const focus = Math.hypot(p.x - moon.x, p.y - moon.y) < 110 ? moon : found
    checkpoint()
    return focus || moon
  }
  if (items.length >= 24) {
    message('星球已经满啦，先收起一些摆件吧。')
    return
  }
  checkpoint()
  const it = { x: p.x, y: p.y, type: tool }
  items.push(it)
  burst(p.x, p.y, moonTone().ink, 14, 0.43)
  sfx('pop')
  return it
}
function moveTo(o, p) {
  const [l, r] = bounds(),
    pad = o === moon ? 98 : o.type === 'print' ? 110 : 50
  o.x = clamp(l + pad, p.x, r - pad)
  o.y = clamp(o === moon ? 108 : o.type === 'lantern' ? 94 : 80, p.y, H - (o.type === 'print' ? 125 : 77))
}
function drop(o) {
  if (o === moon && o.x >= 545 && o.x <= 1000 && o.y > 438 && o.y < 647) {
    sfx('water')
    burst(800, 525, '#93ffff', 76, 1.35)
    ripple(819, 534, '#ffefad')
    if (!reduce.matches) fly = 7
    by('story').textContent = reduce.matches ? '月亮身旁，游来一群小鱼。' : '看，鱼群游上了天空。'
  } else if (o === moon) {
    sfx('pop')
    burst(o.x, o.y, '#ffde9f', 20, 0.65)
  }
  record()
  render()
}
by('clear').onclick = () => {
  if (!items.length) {
    message('星球上还没有摆件。')
    return
  }
  checkpoint()
  items = []
  sfx('click')
  render()
  record()
}
by('undo').onclick = () => {
  if (undo.length) {
    ;({ items, moon } = JSON.parse(undo.pop()))
    fly = 0
    record()
    albumUI()
    render()
    sfx('click')
  }
}
by('cycle').onclick = () => {
  checkpoint()
  moon.phase = (moon.phase + 1) % 3
  burst(moon.x, moon.y, moonTone().ink, 32, 0.62)
  record()
  render()
  sfx('pop')
}
by('undo').insertAdjacentHTML('afterbegin', icon('undo'))
by('cycle').insertAdjacentHTML('afterbegin', icon('moon'))
by('decor').innerHTML = collection
  .map(([k, name]) => '<button data-tool="' + k + '">' + icon(k) + name + '</button>')
  .join('')
all('[data-tool]').forEach(
  (b) =>
    (b.onclick = () => {
      sfx('click')
      selectTool(b.dataset.tool)
    }),
)
function paper(w, h) {
  let v = document.createElement('canvas')
  v.width = w
  v.height = h
  return v
}
function souvenir(gardenPhoto) {
  // Render at print resolution, independent of viewport size and pixel ratio.
  const v = paper(gardenPhoto ? 1792 : 920, gardenPhoto ? 1204 : 873),
    prevC = c
  c = v.getContext('2d')
  c.fillStyle = '#fffaec'
  c.fillRect(0, 0, v.width, v.height)
  c.textBaseline = 'middle'
  c.lineJoin = c.lineCap = 'round'
  let label = '',
    subtitle = '',
    pad = gardenPhoto ? 60 : 36
  if (gardenPhoto) {
    c.save()
    c.translate(pad, pad)
    c.beginPath()
    c.rect(0, 0, W, H)
    c.clip()
    c.drawImage(arts[2], 0, 0, W, H)
    garden()
    c.restore()
    label = '今晚，月亮住在我家。'
    subtitle = moonTone().luna + '    /    不卜星球     ·     ' + currentDate()
  } else {
    c.save()
    c.translate(pad, pad)
    c.beginPath()
    c.rect(0, 0, 848, (848 * fh) / fw)
    c.clip()
    c.scale(848 / fw, 848 / fw)
    c.translate(fw / 2 - aim.x, fh / 2 - aim.y)
    c.drawImage(arts[0], 0, 0, W, H)
    exposure()
    finder()
    c.restore()
    label = tone().name
    subtitle = tone().sub
  }
  const top = gardenPhoto ? 1065 : 727
  c.fillStyle = '#172842'
  c.textAlign = 'left'
  c.font = '900 ' + (gardenPhoto ? 56 : 50) + 'px "Songti SC",serif'
  c.fillText(label, pad + 18, top)
  c.font = '500 ' + (gardenPhoto ? 28 : 26) + 'px "PingFang SC",sans-serif'
  c.fillStyle = '#485465'
  c.fillText(subtitle, pad + 20, top + 64)
  if (!gardenPhoto) {
    c.textAlign = 'right'
    c.font = '24px Georgia,serif'
    c.fillText(currentDate(), v.width - 52, top + 64)
  }
  c.save()
  c.translate(v.width - (gardenPhoto ? 149 : 116), top - (gardenPhoto ? 0 : 12))
  c.rotate(-0.15)
  const red = '#d36542'
  c.strokeStyle = red
  c.lineWidth = 2.5
  c.beginPath()
  c.ellipse(0, 0, 67, 36, 0, 0, tau)
  c.stroke()
  c.textAlign = 'center'
  c.fillStyle = red
  c.font = 'bold 22px "Songti SC",serif'
  c.fillText('不卜星球', 0, 1)
  star(-53, 0, 6, red)
  star(53, 0, 6, red)
  c.restore()
  c = prevC
  return v
}
function showCard(source, kind) {
  dialogKind = kind
  output.width = source.width
  output.height = source.height
  output.getContext('2d').drawImage(source, 0, 0)
  by('close').innerHTML = kind === 'new' ? icon('retry') + '重拍' : '返回'
  by('save').innerHTML = icon('save') + (kind === 'garden' ? '保存明信片' : '保存相片')
  by('next').hidden = kind === 'garden' || (kind === 'old' && page !== 0)
  by('next').innerHTML = '去夜钓' + icon('next')
  card.setAttribute('aria-label', kind === 'garden' ? '星球明信片' : '拍立得相片')
  card.showModal()
  if (frame) cancelAnimationFrame(frame)
  frame = 0
}
function snap() {
  if (!enabled || card.open) return
  if (page === 1) {
    pull()
    return
  }
  if (!reduce.matches) by('flash').animate([{ opacity: 0.78 }, { opacity: 0 }], 280)
  sfx('snap')
  if (page === 0) {
    light = chosen
    photo = souvenir(false)
    record()
    keepPhoto()
    remember(1)
    albumUI()
    showCard(photo, 'new')
  } else showCard(souvenir(true), 'garden')
}
by('album').onclick = () => {
  if (photo) showCard(photo, 'old')
  else if (page === 0) snap()
  else setPage(0)
}
by('close').onclick = () => card.close()
by('next').onclick = () => setPage(1)
by('save').onclick = () => {
  try {
    const a = document.createElement('a')
    a.download = (dialogKind === 'garden' ? '月亮住在我家' : tone().name) + '-' + currentDate() + '.png'
    a.href = output.toDataURL('image/png')
    document.body.append(a)
    a.click()
    a.remove()
    sfx('click')
  } catch {
    by('save').textContent = '浏览器不支持下载'
  }
}
card.addEventListener('close', schedule)
card.addEventListener('click', (e) => {
  if (e.target === card) card.close()
})
all('[data-tab]').forEach(
  (b) =>
    (b.onclick = () => {
      sfx('click')
      setPage(+b.dataset.tab)
    }),
)
let skipClick = false
action.addEventListener('pointerdown', (e) => {
  skipClick = false
  if (e.button !== 0 || page !== 1 || fish.state !== 'bite') return
  e.preventDefault()
  action.setPointerCapture(e.pointerId)
  skipClick = true
  pull()
})
action.onclick = (e) => {
  if (skipClick && e.detail) {
    skipClick = false
    return
  }
  skipClick = false
  snap()
}
function release(e) {
  fish.pulling = false
  if (drag && e.pointerId === drag.id) {
    if (page === 0 && drag.grab && !drag.moved) {
      const p = point(e.clientX, e.clientY)
      focusAt(p.x, p.y)
      render()
    }
    if (page === 2 && drag.obj) drop(drag.obj)
    drag = null
  }
}
window.addEventListener('pointerup', release)
window.addEventListener('pointercancel', release)
window.addEventListener('blur', () => {
  fish.pulling = false
  drag = null
})
canvas.addEventListener('pointerdown', (e) => {
  if (!enabled || e.button !== 0 || drag) return
  const p = point(e.clientX, e.clientY)
  canvas.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId }
  if (page === 0) {
    drag.origin = point(0, 0).x
    drag.grab = Math.abs(p.x - aim.x) < fw / 2 && Math.abs(p.y - aim.y) < fh / 2
    drag.dx = drag.grab ? aim.x - p.x : 0
    drag.dy = drag.grab ? aim.y - p.y : 0
    if (!drag.grab) focusAt(p.x, p.y)
  }
  if (page === 1) {
    if (fish.state === 'ready') cast(p.x, p.y)
    else if (fish.state === 'bite') pull()
    else if (fish.state === 'caught') {
      burst(p.x, p.y, tone().ink, 33, 0.64)
      sfx('water')
    }
    ripple(p.x, p.y, '#b7ffff')
  }
  if (page === 2) {
    drag.obj = place(p)
    if (drag.obj) moveTo(drag.obj, p)
  }
  render()
})
canvas.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const p = point(e.clientX, e.clientY)
  if (page === 0) {
    drag.moved = true
    focusAt(p.x + drag.dx + drag.origin - point(0, 0).x, p.y + drag.dy)
  }
  if (page === 2 && drag.obj) moveTo(drag.obj, p)
  if (page === 1 && fish.state === 'bite' && performance.now() - lastDrop > 180) {
    ripple(p.x, p.y, tone().ink)
    lastDrop = performance.now()
  }
  if (reduce.matches) render()
})
window.addEventListener('keydown', (e) => {
  if (!enabled || e.altKey || e.metaKey || e.ctrlKey || card.open) return
  if (e.key === ' ' && (e.target === action || e.target === canvas || e.target === document.body)) {
    e.preventDefault()
    if (!e.repeat) snap()
    return
  }
  if (e.key === 'Enter' && e.target === canvas) {
    e.preventDefault()
    snap()
    return
  }
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
  if (dir && (e.target === canvas || e.target === document.body)) {
    e.preventDefault()
    const [dx, dy] = dir
    if (page === 0) focusAt(aim.x + dx * 30, aim.y + dy * 30)
    if (page === 2) {
      if (!e.repeat) checkpoint()
      moveTo(moon, { x: moon.x + dx * 20, y: moon.y + dy * 20 })
      record()
    }
    render()
  }
  if (page === 2 && e.key.toLowerCase() === 'p' && tool !== 'move') {
    const o = place({ x: moon.x, y: moon.y })
    if (o) drop(o)
  }
})
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') fish.pulling = false
  if (
    enabled &&
    page === 2 &&
    !card.open &&
    e.key.startsWith('Arrow') &&
    (e.target === canvas || e.target === document.body)
  )
    drop(moon)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    fish.pulling = false
    drag = null
    cancelAnimationFrame(frame)
    frame = 0
  } else schedule()
})
function motionChanged() {
  sparks = []
  ripples = []
  fly = 0
  schedule()
}
motion.addEventListener('change', motionChanged)
addEventListener('storage', (event) => {
  if (event.key === 'bubu-motion' || event.key === null) {
    if (event.newValue === 'off') document.documentElement.dataset.motion = 'off'
    else delete document.documentElement.dataset.motion
    motionChanged()
  }
})
addEventListener('pagehide', () => {
  cancelAnimationFrame(frame)
  frame = 0
  drag = null
  fish.pulling = false
})
addEventListener('pageshow', (event) => {
  if (event.persisted) schedule()
})
new ResizeObserver(resize).observe(canvas)
mountTools(message)
function openHash() {
  setPage(Math.max(0, rooms.indexOf(location.hash)))
}
addEventListener('hashchange', openHash)
openHash()
