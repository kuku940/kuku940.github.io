import { clamp, railKind, TAU } from './world.mjs'

export const stops = {
  lake: { name: '镜湖湾', cue: '湖面有一条长长的影子，追上火车了。', print: '你挖的湖里，多了一条鲸鱼的倒影。' },
  peak: { name: '极光岭', cue: '快出山了，有一束绿光翻过了山脊。', print: '山是你捏的，极光是它带来的。' },
  grove: { name: '萤火林', cue: '树林里的小灯，怎么一盏盏飞起来了？', print: '你种下的树，长出了一整夜的萤火。' },
  rain: { name: '雨后桥', cue: '雨停了。快看，彩虹的另一头在动。', print: '你留下的那朵雨云，送来了彩虹。' },
  sky: { name: '星落原', cue: '小猫竖起了耳朵。你听见那一声了吗？', print: '隔着一整片星海，它认出了你的汽笛。' },
}

// Look a little ahead of the passenger. On mountainous planets favour open
// track for the entire reveal, but never wait forever for a tunnel to end.
export function journey(map, edits, start) {
  let kind = 'sky',
    target = start + 1.74
  for (let i = edits.length - 1; i >= 0; i--) {
    const [x, y, z, delta, tool] = edits[i]
    const lon = Math.atan2(x, z)
    const h = map.height(lon, Math.asin(clamp(y, -1, 1)))
    if (tool === 2 && h > 0) kind = 'rain'
    else if (tool === 1 && h > 0.02 && h < 1.1) kind = 'grove'
    else if (!tool && delta < 0 && h <= 0.01) kind = 'lake'
    else if (!tool && delta > 0 && h > 0.26) kind = 'peak'
    else continue
    target = lon - 0.14
    break
  }
  let score = Infinity,
    best = target
  for (let i = -20; i <= 20; i++) {
    const candidate = target + (i * TAU) / 144
    let cost = Math.abs(i)
    for (const offset of [-0.34, -0.23, -0.12, 0, 0.12, 0.23, 0.34]) {
      const t = candidate + offset
      const type = railKind(map.height(t), t)
      if (type === 'tunnel') cost += 30
      if (kind === 'lake' && type === 'bridge') cost -= 2
    }
    if (cost < score) {
      best = candidate
      score = cost
    }
  }
  // Continue forward from the train the visitor tapped. For a stop that
  // is already alongside the cab, take a lap so the camera can settle.
  const distance = 1.5 + ((((best - start - 1.5) % TAU) + TAU) % TAU)
  const cruise = clamp(distance / 10, 0.34, 0.67)
  return { kind, cruise, encounter: start + distance, overhead: score >= 30, ...stops[kind] }
}

export function ease(a, b, x) {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
