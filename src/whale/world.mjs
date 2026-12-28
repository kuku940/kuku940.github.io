// All sculpting happens in unit-sphere coordinates, so dragging across the
// longitude seam or the poles has exactly the same falloff as anywhere else.
export const key = 'bubu:whale:world:v1',
  portrait = 'bubu:whale:portrait',
  freeKey = 'bubu:whale:free'
export const R = 5,
  TAU = 2 * Math.PI,
  cols = 144,
  rows = 84,
  count = (rows + 1) * (cols + 1)
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const track = (t) => R + 0.49 + 0.1 * Math.sin(2 * t + 0.75)
export function direction(t, p) {
  return [Math.sin(t) * Math.cos(p), Math.sin(p), Math.cos(t) * Math.cos(p)]
}
export function restore(raw) {
  const empty = { edits: [], sun: 0, steps: [] }
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed?.edits)) return empty
    const edits = parsed.edits
      .filter(
        (a) =>
          Array.isArray(a) &&
          a.length === 5 &&
          a.every(Number.isFinite) &&
          Math.abs(Math.hypot(a[0], a[1], a[2]) - 1) < 0.001 &&
          Math.abs(a[3]) <= 2 &&
          [0, 1, 2].includes(a[4]),
      )
      .slice(0, 160)
    const steps =
      Array.isArray(parsed.steps) &&
      parsed.steps.length <= edits.length &&
      parsed.steps.every((s, i, a) => Number.isInteger(s) && s < edits.length && (i ? s > a[i - 1] : s === 0))
        ? parsed.steps
        : []
    return {
      edits,
      steps: steps.length ? steps : edits.map((_, i) => i),
      sun: [0, 1, 2].includes(parsed.sun) ? parsed.sun : 0,
    }
  } catch {
    return empty
  }
}
export function sample(x, y, z) {
  const hill = (a, b, r) =>
    Math.exp((x * Math.sin(a) * Math.cos(b) + y * Math.sin(b) + z * Math.cos(a) * Math.cos(b) - 1) * r)
  const land =
    0.14 +
    0.14 * Math.sin(6 * x + 4 * y) * Math.cos(5 * z - 3 * y) +
    0.13 * Math.sin(9 * y - 3 * z + 5 * x) +
    0.06 * Math.cos(19 * x + 8 * z)
  const river = (x + 0.18 + 0.14 * Math.sin(y * 8)) / 0.119
  return (
    land +
    1.57 * hill(-0.84, 0.83, 28) +
    1.38 * hill(1.52, 0.08, 24) +
    1.28 * hill(-2.4, -0.4, 16) +
    0.84 * hill(-0.49, -0.83, 38) -
    0.55 * hill(-0.28, 0.24, 38) -
    0.5 * hill(2.68, 0.05, 4) -
    0.54 * Math.exp(-river * river) * clamp(z * 4, 0, 1)
  )
}
export function change(x, y, z, edit) {
  const weight = 1 - (1 - x * edit[0] - y * edit[1] - z * edit[2]) * (edit[4] ? 105 : 22)
  return weight > 0 ? weight * weight * edit[3] : 0
}
export function field() {
  const normals = new Float32Array(count * 3),
    base = new Float32Array(count),
    values = new Float32Array(count)
  for (let j = 0, i = 0; j <= rows; j++) {
    const lat = Math.PI * (j / rows - 0.5)
    for (let k = 0; k <= cols; k++, i++) {
      const v = direction(((k % cols) * TAU) / cols, lat)
      normals.set(v, i * 3)
      base[i] = sample(...v)
    }
  }
  values.set(base)
  function apply(edit) {
    if (edit[4] === 2) return
    for (let i = 0; i < count; i++)
      values[i] += change(normals[3 * i], normals[3 * i + 1], normals[3 * i + 2], edit)
  }
  function reset(edits) {
    values.set(base)
    for (const edit of edits) apply(edit)
  }
  function height(t, lat = 0) {
    const k = ((((t / TAU) % 1) + 1) % 1) * cols,
      j = clamp(lat / Math.PI + 0.5, 0, 1) * rows
    const u = k % 1,
      v = j % 1,
      i = Math.floor(j) * (cols + 1) + Math.floor(k)
    const a = values[i] * (1 - u) + values[i + 1] * u
    return clamp(v ? a * (1 - v) + v * (values[i + cols + 1] * (1 - u) + values[i + cols + 2] * u) : a, -0.8, 2)
  }
  return { normals, values, apply, reset, height }
}
export function railKind(elevation, t) {
  if (elevation > track(t) - R + 0.47) return 'tunnel'
  return elevation < 0.01 ? 'bridge' : 'land'
}

// Descend on the curved surface until reaching the ocean or a local basin.
// Stored springs are traced again after each sculpt so damming a valley diverts them.
export function runoff(land, point) {
  let lon = Math.atan2(point[0], point[2]),
    lat = Math.asin(clamp(point[1], -1, 1))
  const path = []
  for (let step = 0; step < 54; step++) {
    const h = land.height(lon, lat)
    path.push({ lon, lat, h })
    if (h <= 0) break
    let best = h - 0.001,
      move
    for (let j = 0; j < 12; j++) {
      const bearing = (j * TAU) / 12
      const u = lon + (0.035 * Math.sin(bearing)) / Math.max(0.12, Math.cos(lat))
      const v = clamp(lat + 0.035 * Math.cos(bearing), -Math.PI / 2, Math.PI / 2)
      const test = land.height(u, v)
      if (test < best) {
        best = test
        move = [u, v]
      }
    }
    if (!move) break
    ;[lon, lat] = move
  }
  return path
}
