const icons = {
  sound: '<path d="M11 4L5 9H2V15H5L11 20Z M15 8Q19 12 15 16 M18 4Q26 12 18 20"/>',
  mute: '<path d="M11 4L5 9H2V15H5L11 20Z M16 9L22 15M22 9L16 15"/>',
  expand: '<path d="M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15"/>',
  undo: '<path d="M9 5L3 10L9 15M3 10H15A6 6 0 0 1 21 16V19"/>',
  moon: '<path d="M20 14A9 9 0 0 1 10 3A9.3 9.3 0 1 0 20 14ZM17 3V9M14 6H20"/>',
  print:
    '<rect x="3" y="2" rx="1.5" width="18" height="20"/><path d="M3 17H21M3 14L9 8L13 12L16 9L21 14"/><circle cx="15.5" cy="6" r="1"/>',
  lantern:
    '<path d="M12 1V5M7 5H17M7 17H17M10 18V22M14 18V22"/><rect x="4" y="5" width="16" height="12" rx="6"/><ellipse cx="12" cy="11" rx="3" ry="6"/>',
  bloom:
    '<path d="M12 12V22M12 19Q11 13 4 14Q4 20 12 19M12 21Q13 15 20 16Q19 22 12 21M12 1L14 5L19 7L14 9L12 13L10 9L5 7L10 5Z"/>',
  move: '<path d="M4 12H20M12 4V20M9 6L12 3L15 6M9 18L12 21L15 18M6 9L3 12L6 15M18 9L21 12L18 15"/>',
  camera:
    '<path d="M3 7H7L9 4H15L17 7H21Q22 7 22 9V19Q22 20 21 20H3Q2 20 2 19V9Q2 7 3 7Z"/><circle cx="12" cy="13" r="4.2"/>',
  hook: '<circle cx="14" cy="4" r="2"/><path d="M14 6V16A5.5 5.5 0 0 1 3 16V12L6 15M20 7V12M17.5 9.5H22.5"/>',
  pull: '<path d="M6 10L12 4L18 10M6 18L12 12L18 18"/>',
  home: '<path d="M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21"/>',
  save: '<path d="M12 3V16M7 11L12 16L17 11M3 16V21H21V16"/>',
  next: '<path d="M4 12H20M14 6L20 12L14 18"/>',
  retry: '<path d="M3 11A9 9 0 1 1 5 18M3 5V11H9"/>',
}
export const icon = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[k] + '</svg>'
let audioCtx,
  onSound = false
export function sfx(kind) {
  if (!onSound) return
  try {
    const ctx = audioCtx,
      now = ctx.currentTime
    if (ctx.state === 'suspended') ctx.resume()
    const [len, freq, end, vol] = {
      snap: [0.15, 2550, 470, 0.27],
      water: [0.34, 920, 100, 0.18],
      pop: [0.092, 1170, 2200, 0.11],
      whoosh: [0.86, 170, 1500, 0.19],
      click: [0.055, 720, 190, 0.12],
    }[kind]
    const count = Math.ceil(ctx.sampleRate * len),
      data = ctx.createBuffer(1, count, ctx.sampleRate),
      a = data.getChannelData(0)
    for (let i = 0; i < count; i++) a[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.setValueAtTime(freq, now)
    f.frequency.exponentialRampToValueAtTime(end, now + len)
    f.Q.value = kind === 'water' ? 5 : 0.74
    src.buffer = data
    src.connect(f)
    f.connect(g)
    g.connect(ctx.destination)
    g.gain.setValueAtTime(0.001, now)
    g.gain.exponentialRampToValueAtTime(vol, now + (kind === 'whoosh' ? 0.28 : 0.008))
    g.gain.exponentialRampToValueAtTime(0.0001, now + len)
    if (kind === 'snap') {
      g.gain.setValueAtTime(0.001, now + 0.052)
      g.gain.setValueAtTime(0.13, now + 0.072)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15)
    }
    src.start()
    src.stop(now + len)
  } catch {}
}
export function mountTools(message) {
  const by = (id) => document.getElementById(id)
  by('sound').innerHTML = icon('mute')
  by('expand').innerHTML = icon('expand')
  by('sound').onclick = () => {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)()
      onSound = !onSound
      by('sound').setAttribute('aria-pressed', String(onSound))
      by('sound').innerHTML = icon(onSound ? 'sound' : 'mute')
      by('sound').ariaLabel = by('sound').title = onSound ? '关闭音效' : '打开音效'
      sfx('click')
    } catch {
      message('当前浏览器不能播放音效')
    }
  }
  if (!document.fullscreenEnabled) by('expand').hidden = true
  by('expand').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      message('当前浏览器不支持全屏')
    }
  }
}
