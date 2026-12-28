import { chapters } from './story.js'

const q = (selector) => document.querySelector(selector)
const art = q('.art')
const pins = q('#pins')
const tabs = document.querySelectorAll('nav button')
const dialog = q('dialog')
const two = (n) => String(n).padStart(2, '0')
let chapter = -1
let frame = 0

// Use a separate image per chapter so stale load events cannot change the new scene.
function loadPainting() {
  const { id, alt } = chapters[chapter]
  art.querySelector('picture')?.remove()
  q('#retry').hidden = true
  q('#load').textContent = '原画加载中…'
  pins.hidden = true
  const picture = document.createElement('picture')
  const small = document.createElement('source')
  small.media = '(max-width: 600px)'
  small.srcset = './' + id + '-small.webp'
  const image = new Image()
  image.alt = alt
  image.fetchPriority = 'high'
  image.onload = () => {
    if (!picture.isConnected) return
    image.hidden = false
    q('#load').textContent = ''
    q('#retry').hidden = true
    pins.hidden = false
  }
  image.onerror = () => {
    if (!picture.isConnected) return
    image.hidden = true
    q('#load').textContent = '插画暂时没能载入'
    q('#retry').hidden = false
    pins.hidden = true
  }
  picture.append(small, image)
  art.insertBefore(picture, pins)
  image.src = './' + id + '.webp'
}
q('#retry').onclick = loadPainting

// A short, silent call and response. Only keep the last eight beats in memory.
const light = q('#glow')
let beats = []
let echoTimer, flashTimer
function clearEcho() {
  clearTimeout(echoTimer)
  clearTimeout(flashTimer)
  beats = []
  light.className = ''
}
function flash(kind) {
  clearTimeout(flashTimer)
  light.className = kind
  flashTimer = setTimeout(() => (light.className = ''), 150)
}
function signal() {
  const now = performance.now()
  if (beats.length && now - beats.at(-1) < 220) return
  clearTimeout(echoTimer)
  beats.push(now)
  beats = beats.slice(-8)
  q('.hint').textContent = '你敲了 ' + beats.length + ' 下，停一秒等它回应。'
  flash('call')
  echoTimer = setTimeout(() => {
    const pattern = beats
    beats = []
    function answer(i) {
      flash('reply')
      if (i + 1 < pattern.length) {
        echoTimer = setTimeout(() => answer(i + 1), pattern[i + 1] - pattern[i])
      } else {
        q('.hint').textContent = '鲸背上的星光跟着你闪了 ' + pattern.length + ' 下。再试试换个节奏？'
      }
    }
    answer(0)
  }, 950)
}
document.addEventListener('visibilitychange', clearEcho)
function switchChapter(k) {
  chapter = k
  const c = chapters[k]
  q('h1').textContent = c.title
  q('.head p').textContent = c.subtitle
  q('#tag').textContent = c.tag
  tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', i === k))
  pins.replaceChildren()
  c.scenes.forEach(([x, y, title], i) => {
    const pin = document.createElement('button')
    pin.className = 'pin'
    pin.style.setProperty('--x', x + '%')
    pin.style.top = y + '%'
    pin.appendChild(document.createElement('b')).textContent = i + 1
    pin.title = title
    pin.setAttribute('aria-label', i + 1 + ' ' + title)
    pin.onclick = () => {
      show(k, i)
      if (c.id === 'train' && i === 2) signal()
    }
    pins.append(pin)
  })
  q('.notes').replaceChildren(
    ...c.notes.map(([heading, text]) => {
      const note = document.createElement('div')
      note.appendChild(document.createElement('strong')).textContent = heading
      note.appendChild(document.createElement('p')).textContent = text
      return note
    }),
  )
  loadPainting()
}
function show(k, n) {
  if (k !== chapter || n !== frame) clearEcho()
  if (k !== chapter) switchChapter(k)
  frame = n
  const c = chapters[k]
  const [, , title, story, hint] = c.scenes[n]
  pins.querySelectorAll('button').forEach((pin, i) => pin.setAttribute('aria-pressed', i === n))
  q('#counter').textContent = two(n + 1) + ' / ' + two(c.scenes.length)
  q('h2').textContent = title
  q('#story').textContent = story
  q('.hint').textContent = hint
  q('.next span').textContent = n + 1 === c.scenes.length ? c.next : '下一格'
  const hash = '#' + c.id + '-' + (n + 1)
  if (location.hash !== hash) history.replaceState(null, '', hash)
}
function advance(step) {
  if (frame + step < 0) {
    const k = (chapter + chapters.length - 1) % chapters.length
    show(k, chapters[k].scenes.length - 1)
  } else if (frame + step >= chapters[chapter].scenes.length) {
    show((chapter + 1) % chapters.length, 0)
  } else show(chapter, frame + step)
}
function fromHash() {
  const match = /^#([a-z]+)-(\d+)$/.exec(location.hash)
  const k = chapters.findIndex((c) => c.id === match?.[1])
  const n = Number(match?.[2]) - 1
  if (chapters[k]?.scenes[n]) show(k, n)
  else show(0, 0)
}
window.addEventListener('hashchange', fromHash)
tabs.forEach((tab, k) => (tab.onclick = () => show(k, 0)))
q('.next').onclick = () => advance(1)
q('.prev').onclick = () => advance(-1)
q('#view').onclick = () => {
  clearEcho()
  const c = chapters[chapter]
  q('dialog img').alt = c.alt
  q('dialog img').src = './' + c.id + '.webp'
  dialog.showModal()
}
dialog.onclick = () => dialog.close()
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  if (e.key === 'ArrowRight') advance(1)
  if (e.key === 'ArrowLeft') advance(-1)
})

let start
art.onpointerdown = (e) => {
  start = e.isPrimary && e.pointerType !== 'mouse' && !e.target.closest('button') ? e : null
}
art.onpointercancel = () => (start = null)
art.onpointerup = (e) => {
  if (!start || e.pointerId !== start.pointerId) return
  const dx = e.clientX - start.clientX,
    dy = e.clientY - start.clientY
  start = null
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(dx < 0 ? 1 : -1)
}
fromHash()
