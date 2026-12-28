// Keep the JPEG separate. Dragging a lamp should only write a few coordinates.
export const homeKey = 'bubu:moon:v1'
export const photoKey = 'bubu:moon:instant:v1'
export const roomKey = 'bubu:moon:room'
export const rooms = ['#camera', '#lake', '#home']
export const colors = ['#80f4ed', '#ffbb76', '#ffabcb']
export const route = '/play/moon/'

export function resumeMoon() {
  try {
    const room = localStorage.getItem(roomKey)
    if (rooms.includes(room)) return route + room
  } catch {}
  return route
}
function point(o) {
  return Number.isFinite(o?.x) && o.x >= 0 && o.x <= 1672 && Number.isFinite(o.y) && o.y >= 0 && o.y <= 941
}
const variant = (i) => Number.isInteger(i) && i >= 0 && i < colors.length
export function decodeHome(raw) {
  try {
    const data = JSON.parse(raw)
    if (!point(data?.moon) || !variant(data.moon.phase) || !variant(data.light) || !Array.isArray(data.items))
      return null
    const { x, y, phase } = data.moon
    return {
      moon: { x, y, phase },
      light: data.light,
      caught: variant(data.caught) ? data.caught : null,
      catchCount: Number.isSafeInteger(data.catchCount) && data.catchCount >= 0 ? data.catchCount : 0,
      items: data.items
        .filter((item) => point(item) && ['bloom', 'lantern', 'print'].includes(item.type))
        .slice(-24)
        .map(({ x, y, type }) => ({ x, y, type })),
    }
  } catch {
    return null
  }
}
export function readHome() {
  try {
    return decodeHome(localStorage.getItem(homeKey))
  } catch {
    return null
  }
}
