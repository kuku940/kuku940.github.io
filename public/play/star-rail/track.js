// All strokes live in a unit chart. Distance samples make a wobbly finger
// and a mouse with a high event rate travel over the same railway.
const RailMap = (() => {
  const tau = Math.PI * 2
  const names = {
    wave: '云间波浪',
    ring: '环形虫洞',
    spiral: '螺旋星环',
    heart: '双星相遇',
    bolt: '闪电风暴',
    free: '自由航线',
    chaos: '失重乱流',
  }
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y)
  const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
  const clamp = (a, min = 0, max = 1) => Math.max(min, Math.min(a, max))
  function sample(p, t) {
    const z = clamp(t) * (p.length - 1),
      i = Math.floor(z)
    return mix(p[i], p[Math.min(i + 1, p.length - 1)], z - i)
  }
  function measure(p) {
    return p.reduce((a, b, i) => (i ? a + dist(b, p[i - 1]) : 0), 0)
  }
  function uniform(p, n = 192) {
    const len = measure(p)
    if (!len) return []
    let i = 1,
      start = 0,
      edge = dist(p[0], p[1])
    return Array.from({ length: n + 1 }, (_, j) => {
      const at = (j / n) * len
      while (start + edge < at && i < p.length - 1) {
        start += edge
        i++
        edge = dist(p[i - 1], p[i])
      }
      return mix(p[i - 1], p[i], edge ? clamp((at - start) / edge) : 0)
    })
  }
  function smooth(p) {
    let pts = uniform(p)
    for (const step of [1, 2, 3]) {
      pts = pts.map((q, i) =>
        i === 0 || i === pts.length - 1
          ? q
          : mix(q, mix(pts[Math.max(0, i - step)], pts[Math.min(pts.length - 1, i + step)], 0.5), 0.56),
      )
    }
    return uniform(pts)
  }
  function preset(name) {
    if (name === 'bolt')
      return uniform(
        [
          [0.05, 0.77],
          [0.46, 0.12],
          [0.34, 0.62],
          [0.71, 0.18],
          [0.56, 0.85],
          [0.95, 0.29],
        ].map(([x, y]) => ({ x, y })),
      )
    return uniform(
      Array.from({ length: 241 }, (_, i) => {
        const t = i / 240,
          a = t * tau
        switch (name) {
          case 'heart':
            return {
              x: 0.5 + 0.32 * Math.sin(a) ** 3,
              y:
                0.45 -
                0.026 * (13 * Math.cos(a) - 5 * Math.cos(a * 2) - 2 * Math.cos(a * 3) - Math.cos(a * 4)),
            }
          case 'ring':
            return { x: 0.5 - 0.33 * Math.cos(a), y: 0.5 - 0.39 * Math.sin(a) }
          case 'spiral':
            return {
              x: 0.5 - (0.45 - 0.42 * t) * Math.cos(2.4 * a),
              y: 0.5 - (0.48 - 0.44 * t) * Math.sin(2.4 * a),
            }
          default:
            return {
              x: 0.05 + 0.9 * t,
              y: 0.51 - 0.28 * Math.sin(a * 1.45 - 0.55) - 0.073 * Math.sin(a * 2.7),
            }
        }
      }),
    )
  }
  function detect(p) {
    const xs = p.map((q) => q.x),
      ys = p.map((q) => q.y)
    const x = Math.min(...xs),
      y = Math.min(...ys),
      w = Math.max(...xs) - x,
      h = Math.max(...ys) - y
    if (Math.min(w, h) < 0.044) return 'free'
    const norm = p.map((q) => ({ x: (q.x - x) / w, y: (q.y - y) / h }))
    let change = 0,
      bends = 0,
      lastSign = 0,
      prev
    for (let i = 0; i <= 24; i++) {
      const q = sample(norm, i / 24)
      const angle = Math.atan2(q.y - 0.5, q.x - 0.5)
      if (i) {
        const arc = angle - prev
        change += Math.atan2(Math.sin(arc), Math.cos(arc))
        const dy = q.y - sample(norm, (i - 1) / 24).y
        if (Math.abs(dy) > 0.048) {
          if (lastSign && Math.sign(dy) !== lastSign) bends++
          lastSign = Math.sign(dy)
        }
      }
      prev = angle
    }
    const len = measure(norm)
    if (len > 6.3 || bends > 7) return 'chaos'
    if (Math.abs(change) > tau * 1.32) return 'spiral'
    if (dist(norm[0], norm.at(-1)) < 0.32 && len > 2.4) {
      const notch = norm.filter((q) => Math.abs(q.x - 0.5) < 0.052)
      return notch.length > 0 && Math.min(...notch.map((q) => q.y)) > 0.079 ? 'heart' : 'ring'
    }
    return bends >= 4 ? 'bolt' : bends >= 2 ? 'wave' : 'free'
  }
  function stretch(p, index, delta) {
    return p.map((q, i) => {
      const influence = Math.exp(-(((i - index) / (0.085 * p.length)) ** 2))
      return { x: clamp(q.x + delta.x * influence), y: clamp(q.y + delta.y * influence) }
    })
  }
  return { names, dist, sample, mix, clamp, measure, preset, uniform, smooth, detect, stretch }
})()
