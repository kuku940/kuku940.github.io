import { freeKey as key } from './world.mjs'
const home = document.querySelector('.banner.home')
const q = (s) => home.querySelector(s)
const tab = q('#paper-tab'),
  face = q('.home-front'),
  stage = q('#rig'),
  curl = q('#curl')
const strip = q('#cue-strip'),
  hint = q('#stage-line'),
  crank = q('#windup'),
  bulb = q('#bulb'),
  lever = q('#letgo')
const puppet = q('#ropes'),
  front = q('.cloud-whale')
const motion = () =>
  !matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.dataset.motion !== 'off'
let p = 0,
  tween,
  angle = 0,
  speed = 0,
  dragging,
  skip,
  loaded = false,
  free = false,
  flight,
  glide,
  lit = false
const next = strip.querySelector('a')
function endFlight() {
  flight?.cancel()
  glide?.cancel()
  flight = glide = null
  puppet.hidden = free
}
function showRelease(value, flying = false) {
  free = value
  if (!flying) endFlight()
  if (free) {
    lit = false
    stage.removeAttribute('data-lit')
    home.style.removeProperty('--light')
  }
  stage.toggleAttribute('data-free', free)
  lever.disabled = free
  next.href = '/play/whale/' + (free ? '#free' : '')
}
function release(value, flying) {
  showRelease(value, flying)
  try {
    localStorage.setItem(key, free ? '1' : '0')
  } catch {}
}
function syncRelease() {
  try {
    const value = localStorage.getItem(key) === '1'
    if (value !== free) {
      showRelease(value)
      hint.textContent = value ? '上车追云鲸，或转动摇柄叫它回来。' : '它回来啦，再借它一颗星吧。'
    }
  } catch {}
}
addEventListener('storage', (e) => {
  if (e.key === key || e.key === null) syncRelease()
})
addEventListener('pageshow', syncRelease)
function fold(amount) {
  p = Math.max(0, Math.min(1, amount))
  if (!loaded && p > 0) {
    stage.style.backgroundImage = 'url(/whale/stage.webp)'
    puppet.querySelector('img').src = front.currentSrc || front.src
    loaded = true
  }
  // Bow the free edge more while pulling. Both the cutout and paper underside
  // use the same boundary so the painted face stays attached when resizing.
  const offset = 225 - 179 * p,
    bend = 6 * p + 20 * Math.sin(Math.PI * p)
  const edge = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16,
      curve = bend * 4 * t * (1 - t)
    edge.push(offset * (1 - t) + curve + '% ' + (offset * t + curve * 0.4) + '%')
  }
  home.style.setProperty('--q', offset + '%')
  home.style.setProperty('--edge-cut', 'polygon(-100% -100%,300% -100%,' + edge.join(',') + ',-100% 300%)')
  home.style.setProperty('--curl-size', Math.max(0, Math.sin(Math.PI * p)) * 7 + '%')
  home.toggleAttribute('data-fold', p > 0)
  face.inert = p > 0
  stage.hidden = curl.hidden = p === 0
  stage.inert = p < 1
  if (p === 0) {
    stage.removeAttribute('data-wind')
    endFlight()
  } else if (speed) stage.setAttribute('data-wind', '')
}
function settle(open) {
  cancelAnimationFrame(tween)
  const from = p,
    to = open ? 1 : 0,
    start = performance.now(),
    duration = motion() ? 500 * Math.abs(to - from) : 0
  tab.setAttribute('aria-expanded', String(open))
  tab.title = open ? '合上纸角' : '掀开网页的背面'
  tab.setAttribute('aria-label', tab.title)
  tab.firstElementChild.textContent = open ? '×' : '✦'
  strip.hidden = !open
  home.toggleAttribute('data-peeled', open)
  if (!open && location.hash === '#backstage') history.replaceState(null, '', location.pathname + location.search)
  if (open) {
    syncRelease()
    hint.textContent = free
      ? '上车追云鲸，或转动摇柄叫它回来。'
      : lit
        ? '星灯亮了，试试拉下红杆！'
        : '拨动摇柄，把右上方的星灯借给云鲸。'
  }
  function tick(t) {
    const r = duration ? Math.min(1, (t - start) / duration) : 1
    fold(from + (to - from) * (1 - (1 - r) ** 3))
    if (r < 1) tween = requestAnimationFrame(tick)
    else if (open) fold(1)
  }
  tick(start)
}
function drag(node, move, end) {
  node.onpointerdown = (e) => {
    if (e.button !== 0 || dragging) return
    skip = null
    dragging = { node, id: e.pointerId, x: e.clientX, y: e.clientY, angle, start: p }
    node.setPointerCapture(e.pointerId)
  }
  node.onpointermove = (e) => {
    const d = dragging
    if (!d || d.node !== node || d.id !== e.pointerId) return
    const x = e.clientX - d.x,
      y = e.clientY - d.y
    if (!d.moved && Math.hypot(x, y) < 5) return
    d.moved = true
    move(x, y, d)
  }
  node.onlostpointercapture = (e) => {
    const d = dragging
    if (!d || d.id !== e.pointerId) return
    dragging = null
    if (d.moved) {
      skip = node
      end?.(d)
    }
  }
}
tab.onclick = (e) => {
  if (skip === tab && e.detail) return
  const open = !home.hasAttribute('data-peeled')
  settle(open)
  if (open && !e.detail)
    setTimeout(
      () => {
        if (p === 1) crank.focus({ preventScroll: true })
      },
      motion() ? 560 : 0,
    )
}
drag(
  tab,
  (x, y, d) => {
    cancelAnimationFrame(tween)
    fold(d.start - (x / home.clientWidth + y / home.clientHeight) * 0.86)
  },
  () => settle(p > 0.28),
)
function turn(value) {
  angle = value
  const lift = Math.sin((angle * Math.PI) / 180)
  home.style.setProperty('--turn', angle + 'deg')
  home.style.setProperty('--lift', -lift * 14 + '%')
  home.style.setProperty('--roll', lift * 4 + 'deg')
  puppet.style.translate = '0 ' + -lift * 19 + '%'
  puppet.style.rotate = lift * 4 + 'deg'
  if (free) {
    release(false)
    hint.textContent = '它听到摇柄声，游回来啦。再借它一颗星吧。'
    return
  }
  hint.textContent = lit ? '它醒啦！拉红杆，送它上天。' : '摇柄能升降云鲸。把星灯拖到它胸口的 ✦。'
}
crank.onclick = (e) => {
  if (skip !== crank || !e.detail) turn(angle + 65)
}
drag(crank, (x, y, d) => turn(d.angle + (x - y) * 1.7))
q('#breeze').onclick = () => {
  speed = (speed + 1) % 3
  stage.toggleAttribute('data-wind', !!speed)
  stage.style.setProperty('--period', speed === 1 ? '1.5s' : '.55s')
  hint.textContent = [
    '风停了，帐篷里的灯还亮着。',
    '起风了！风把围巾吹到了耳朵边。',
    '大风！快扶稳摇柄，别让帐篷飞走！',
  ][speed]
  if (motion()) {
    const frames = [{ translate: '0 0' }, { translate: speed * 1.5 + 'cqw -1cqw' }, { translate: '0 0' }]
    for (const item of [q('.cat-frame'), puppet]) item.animate(frames, { duration: 1200 })
    q('.scene-art').style.backgroundPosition = ['center', '30% center', 'left center'][speed]
    q('.scene-art').style.backgroundSize = ['100% 100%', '110% 108%', '120% 115%'][speed]
  }
}
function light() {
  if (free) {
    hint.textContent = '它已经飞走啦，去星球上等它吧。'
    return
  }
  lit = true
  stage.setAttribute('data-lit', '')
  home.style.setProperty('--light', '.55')
  hint.textContent = '它的心亮起来了！拉下红杆，松开吊钩。'
  lever.focus({ preventScroll: true })
}
bulb.onclick = (e) => {
  if (skip !== bulb || !e.detail) light()
}
drag(
  bulb,
  (x, y) => {
    bulb.classList.add('dragging')
    bulb.style.translate = x + 'px ' + y + 'px'
    hint.textContent = '把星灯送进胸前那颗 ✦'
  },
  () => {
    const box = bulb.getBoundingClientRect(),
      goal = puppet.getBoundingClientRect()
    bulb.style.translate = ''
    bulb.classList.remove('dragging')
    if (
      Math.hypot(
        box.x + box.width / 2 - goal.x - goal.width * 0.32,
        box.y + box.height / 2 - goal.y - goal.height * 0.49,
      ) < Math.max(44, goal.width * 0.23)
    )
      light()
    else hint.textContent = '再靠近一点，或者直接点一下星灯。'
  },
)
function launch() {
  if (!lit && !free) {
    if (motion())
      puppet.animate(
        [
          { transform: 'rotate(0)' },
          { transform: 'rotate(-6deg)' },
          { transform: 'rotate(5deg)' },
          { transform: 'rotate(0)' },
        ],
        { duration: 450 },
      )
    hint.textContent = '阿嚏！先把发光的星灯放到云鲸胸口。'
    return
  }
  if (free) return
  const flying = motion()
  release(true, flying)
  next.focus({ preventScroll: true })
  hint.textContent = '快看，它自己飞起来了！去捏颗星球，坐火车追上它。'
  if (flying) {
    flight = puppet.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: 'translate(7%,-10%) rotate(6deg)' },
        { transform: 'translate(-35%,-15%) rotate(-8deg)' },
        { transform: 'translate(-155%,-43%)' },
      ],
      { duration: 2450, fill: 'forwards', easing: 'ease-in-out' },
    )
    flight.onfinish = () => {
      if (!p || !free) return
      puppet.hidden = true
      const img = front.cloneNode(false)
      img.className = ''
      img.alt = ''
      img.style.cssText =
        'pointer-events:none;position:fixed;top:5vh;left:0;width:min(64vw,760px);height:auto;z-index:1000'
      document.body.append(img)
      glide = img.animate(
        [
          { transform: 'translate(106vw,0) rotate(8deg)' },
          { transform: 'translate(25vw,22vh) rotate(-8deg)' },
          { transform: 'translate(-110%,55vh) rotate(-15deg)' },
        ],
        { duration: 3100 },
      )
      glide.onfinish = glide.oncancel = () => img.remove()
    }
  }
}
lever.onclick = (e) => {
  if (skip !== lever || !e.detail) launch()
}
drag(
  lever,
  (_, dy, d) => {
    d.distance = dy
    lever.firstElementChild.style.rotate = 22 - Math.min(70, Math.max(0, dy) * 2) + 'deg'
  },
  (d) => {
    lever.firstElementChild.style.rotate = ''
    if (d.distance > 14) launch()
  },
)
tab.hidden = false
function check() {
  if (location.hash === '#backstage') {
    settle(true)
    home.scrollIntoView({ block: 'center' })
  } else if (home.hasAttribute('data-peeled')) settle(false)
}
addEventListener('hashchange', check)
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && p && !document.querySelector('dialog[open]')) {
    settle(false)
    tab.focus({ preventScroll: true })
  }
})
check()
