const ink = '#152f4d'
const hues = { peak: '#155f72', lake: '#126796', grove: '#2c6a49', rain: '#a24453', sky: '#903f27' }
const skies = ['none', 'sepia(.22) saturate(1.32) hue-rotate(-15deg)', 'brightness(.57)']

// Render only on explicit download. Keep the exposure of the captured frame
// even if the rider has changed the time of day since the whale appeared.
export function printCard({ photo, sky, sun, name, route, met, angle, beats }) {
  const card = document.createElement('canvas'),
    w = 1280
  const h = Math.round((1200 * photo.height) / photo.width)
  const tall = h > 1300,
    foot = route ? (tall ? 358 : 282) : 180
  card.width = w
  card.height = h + 40 + foot
  const c = card.getContext('2d')
  c.fillStyle = '#fff3d8'
  c.fillRect(0, 0, w, card.height)
  const round = (x, y, w, h, r) => {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
  }
  c.save()
  round(40, 40, 1200, h, 19)
  c.clip()
  c.fillStyle = '#061533'
  c.fillRect(40, 40, 1200, h)
  if (sky.naturalWidth) {
    c.filter = skies[sun]
    c.drawImage(sky, 40, 40, 1200, h)
    c.filter = 'none'
  }
  c.drawImage(photo, 40, 40, 1200, h)
  c.restore()
  function text(s, x, y, size, max, fill = ink, align = 'left', weight = 800) {
    c.fillStyle = fill
    c.textAlign = align
    c.font = weight + ' ' + size + 'px system-ui, "PingFang SC", sans-serif'
    c.fillText(s, x, y, max)
  }
  c.translate(0, h + 40)
  if (!route) {
    text(name + '  ·  掌心星球', 53, 82, 49, 850)
    text('不卜宇宙邮局   ✦   ' + new Date().toLocaleDateString(), 55, 135, 27, 850)
    text('云鲸出逃记', 1215, 93, 34, 315, '#b74625', 'right')
    return card
  }
  const tone = hues[route.kind]
  c.strokeStyle = '#bf9d6f'
  c.lineWidth = 3
  c.setLineDash([10, 11])
  c.beginPath()
  c.moveTo(934, 12)
  c.lineTo(934, foot)
  c.stroke()
  c.setLineDash([])
  const punched = (x, y, r) => {
    c.save()
    c.globalCompositeOperation = 'destination-out'
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }
  for (const x of [0, w]) punched(x, foot * 0.5, 21)
  punched(934, foot, 16)
  const top = tall ? 79 : 66
  text('不卜  /  环星列车     ✦     ' + ['白昼', '晚霞', '月夜'][sun], 62, top, tall ? 37 : 28, 740, tone)
  text(name, 60, foot * 0.55, tall ? 65 : 57, 438)
  c.strokeStyle = tone
  c.lineWidth = 5
  const y = foot * 0.55 - 19
  c.beginPath()
  c.moveTo(526, y)
  c.lineTo(595, y)
  c.lineTo(578, y - 16)
  c.stroke()
  text(route.name, 629, foot * 0.55, tall ? 65 : 57, 277)
  text(met ? route.print : '小猫和我，绕着这颗星球走了一圈。', 64, foot * 0.81, tall ? 38 : 32, 844, ink, 'left', 600)
  c.save()
  c.translate(1100, foot * 0.44)
  c.rotate(-0.13)
  c.strokeStyle = tone
  for (const r of [92, 82]) {
    c.lineWidth = r === 92 ? 5 : 2.2
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.stroke()
  }
  text(met ? '云鲸同行' : '环星纪念', 0, 10, 29, 137, tone, 'center')
  text('✦', 0, -22, 44, 80, tone, 'center')
  text(beats.length ? beats.length + ' 声回响' : '不卜站', 0, 47, 21, 118, tone, 'center')
  c.restore()
  const serial = String(Math.round(angle * 1000) % 1000000).padStart(6, '0')
  text('No. ' + serial, 1100, foot - 27, 24, 246, tone, 'center')
  return card
}
