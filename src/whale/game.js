import { printCard } from './ticket.js'
import { build } from './scene.js'
import { restore, clamp, key, freeKey, portrait } from './world.mjs'
import { restore as island, key as havenKey, dayOf } from '../haven/world.mjs'
import { readHome, colors } from '../moon/state.mjs'
const el = (id) => document.getElementById(id)
const canvas = el('orbit')
function play() {
  let persistent = true
  const read = (k) => {
    try {
      return localStorage.getItem(k)
    } catch {
      if (k === key) {
        persistent = false
        el('local').hidden = false
      }
      return null
    }
  }
  const home = island(read(havenKey)),
    world = restore(read(key))
  let free = false
  function syncRelease() {
    const value = read(freeKey)
    free = value === '1' || (value == null && location.hash === '#free')
    el('meet').hidden = free
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const quiet = () => motion.matches || read('bubu-motion') === 'off'
  world.age = dayOf() - home.born
  const islandName = home.name
  el('name').textContent = islandName
  const color = colors[readHome()?.caught]
  const view = build(canvas, world, color)
  try {
    if (!localStorage.getItem(havenKey)) localStorage.setItem(havenKey, JSON.stringify(home))
  } catch {}
  let played = false
  function recordPlay() {
    if (played) return
    try {
      localStorage.setItem('bubu:recent:/play/whale/', String(Date.now()))
      played = true
    } catch {}
  }
  const sky = new Image()
  sky.src = '/whale/sky.webp'
  const title = document.querySelector('h1')
  const tools = [...document.querySelectorAll('[data-tool]')]
  let tool = 'rotate',
    drag,
    ride = false,
    hold = false,
    speed = 1,
    animation = 0,
    prev = 0,
    slow = 0,
    frame,
    echo,
    clearSignal
  let message = '',
    lastKind = '',
    lastSeen = false,
    arrived = false,
    best = null,
    warned = false,
    answered = []
  function hint(text) {
    if (message !== text) el('hint').textContent = message = text
  }
  const cues = {
    rotate: '拖动转一转，按住草地往上捏、往下压。',
    raise: '点一下长出山丘，向上拖能捏出雪峰。',
    sink: '点一下挖湖，沿地面划过，连成河道。',
    plant: '在草坡上点一点，种下小树林。',
    rain: '把雨云放在山坡上，看溪水顺着地势流动。',
  }
  function save(k, value) {
    try {
      localStorage.setItem(k, value)
      return true
    } catch {
      el('local').hidden = false
      return false
    }
  }
  function platform() {
    el('next-stop').textContent = world.edits.length ? '去' + view.destination() : ''
  }
  // A tab may miss storage events. Apply its operation to the latest save.
  let pending = 0
  function syncWorld() {
    if (!persistent || pending || drag) return
    const latest = restore(read(key))
    if (!persistent) return
    const terrainChanged = JSON.stringify(latest.edits) !== JSON.stringify(world.edits)
    const lightChanged = latest.sun !== world.sun
    Object.assign(world, latest)
    el('undo').disabled = !world.edits.length
    if (terrainChanged) {
      view.refresh()
      platform()
    }
    if (lightChanged) sun()
    if (terrainChanged || lightChanged) wake()
  }
  function store(change = { stroke: world.edits.slice(world.steps.at(-1)) }) {
    if (change.sun === undefined) {
      recordPlay()
      platform()
    }
    el('undo').disabled = !world.edits.length
    if (!persistent) return
    pending++
    function commit() {
      const latest = restore(read(key))
      if (!persistent) return
      if (change.sun !== undefined) latest.sun = change.sun
      else if (change.stroke) {
        const clouds = [...latest.edits, ...change.stroke].filter((e) => e[4] === 2).length
        if (latest.edits.length + change.stroke.length > 160 || clouds > 8) {
          hint('另一页刚填满了星球，这一笔没有保存。')
          return
        }
        latest.steps.push(latest.edits.length)
        latest.edits.push(...change.stroke)
      } else {
        // Undo and reset must only remove terrain the visitor actually saw.
        if (JSON.stringify(latest.edits) !== change.before) {
          hint('另一页刚改过地形，已同步。确认后再操作吧。')
          return
        }
        if (change.reset) {
          latest.steps = []
          latest.edits = []
        } else latest.edits.length = latest.steps.pop() ?? 0
      }
      persistent = save(key, JSON.stringify(latest))
    }
    function done() {
      pending--
      syncWorld()
    }
    if (navigator.locks) {
      navigator.locks
        .request(key, commit)
        .catch(() => {
          persistent = false
          el('local').hidden = false
        })
        .finally(done)
    } else {
      commit()
      done()
    }
  }
  addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) syncWorld()
    if (e.key === freeKey || e.key === null) syncRelease()
    if (e.key === 'bubu-motion' || e.key === null) syncMotion()
  })
  addEventListener('pageshow', () => {
    syncRelease()
    syncWorld()
  })
  function update(dt = 0) {
    const before = performance.now()
    if (drag?.dirty) {
      if (drag.edit) view.preview(drag.edit)
      else if (tool === 'plant') view.refresh(false)
      else view.reshape()
      drag.dirty = false
    }
    frame = view.render(dt, free)
    if (frame.lamp) {
      el('echo').style.left = (frame.lamp.x + 1) * 50 + '%'
      el('echo').style.top = (1 - frame.lamp.y) * 50 + '%'
    }
    if (ride) {
      if (!arrived && frame.since >= 0) {
        arrived = true
        el('route-label').textContent = '抵达 · ' + frame.route.name
        if (!free) hint('到啦，' + frame.route.name + '！去网页背面，给云鲸借一颗星。')
      }
      if (!hold && frame.anticipation && !warned) {
        warned = true
        hint(frame.route.cue)
        if (!quietMode) call(false, true)
      } else if (frame.seen && !lastSeen) {
        hint('是那条云鲸！试试连拉三下红绳。')
      } else if (!hold && !frame.seen && !warned && !arrived && lastKind !== frame.kind) {
        hint(
          frame.kind === 'tunnel'
            ? '进山洞啦，数数头顶的灯。'
            : frame.kind === 'bridge'
              ? '过桥啦。看看桥下的水光。'
              : free
                ? '下一站，' + frame.route.name + '。小猫好像听见了什么。'
                : '想遇见云鲸？先去网页背面，借它一颗星。',
        )
      }
      if (
        !best &&
        frame.seen &&
        (quietMode || frame.since >= 1.91) &&
        (frame.kind !== 'tunnel' || frame.since >= 3.4)
      ) {
        best = { photo: view.capture(), sun: world.sun, angle: frame.angle }
        el('ticket').dataset.ready = ''
        el('ticket-text').textContent = '取车票'
        el('ticket').title = '下载重逢时刻的纪念车票'
      }
      lastKind = frame.kind
      lastSeen = frame.seen
    }
    if (performance.now() - before > 32 && ++slow >= 5) {
      view.reduce()
      slow = 0
    }
  }
  function tick(now) {
    animation = 0
    if (document.hidden) return
    const delta = now - prev
    if (delta < 31) return wake()
    prev = now
    update(!ride && quietMode ? 0 : Math.min(0.12, delta / 1000))
    if (frame.moving || (ride && !hold) || (!ride && !quietMode)) wake()
  }
  let quietMode = quiet()
  function wake() {
    // Edits and the moving train share one render per frame.
    if (!animation && !document.hidden) animation = requestAnimationFrame(tick)
  }
  function sun() {
    document.body.dataset.time = world.sun
    el('day').querySelector('span').textContent = ['白昼', '晚霞', '月夜'][world.sun]
    view.updateLight()
  }
  function select(t) {
    tool = t
    for (const node of tools) node.setAttribute('aria-pressed', node.dataset.tool === t)
    canvas.style.cursor = tool === 'rotate' ? 'grab' : 'crosshair'
    hint(cues[t])
  }
  function apply(edit) {
    if (world.edits.length >= 160) {
      view.refresh()
      hint('星球已经满了。撤回几笔就能继续。')
      wake()
      return
    }
    world.steps.push(world.edits.length)
    world.edits.push(edit)
    view.land.apply(edit)
    store()
  }
  function complete() {
    view.refresh(false)
    wake()
  }
  function stamp(point, action, amplitude) {
    if (action === 'rain') return [...point, 0, 2]
    const type = action === 'plant'
    return [...point, type ? 0.13 : (amplitude ?? (action === 'sink' ? -0.68 : 0.74)), type ? 1 : 0]
  }
  function plantable(point) {
    const height = view.land.height(Math.atan2(point[0], point[2]), Math.asin(clamp(point[1], -1, 1)))
    return Math.abs(point[1]) > 0.16 && height > 0.02 && height <= 0.89
  }
  function place(point, action, amount) {
    if (!point) return
    if (action === 'rain') {
      const h = view.land.height(Math.atan2(point[0], point[2]), Math.asin(point[1]))
      if (h <= 0 || Math.abs(point[1]) < 0.24) {
        hint('把云朵放到高一点的山坡上，避开铁轨。')
        return
      }
      if (world.edits.filter((e) => e[4] === 2).length >= 8) {
        hint('天上已经有八朵云啦。撤回一朵再试试。')
        return
      }
    }
    if (action === 'plant' && !plantable(point)) {
      hint('选远离铁轨的草坡，树苗怕水也怕雪。')
      return
    }
    apply(stamp(point, action, amount))
    complete()
  }
  function ready() {
    return !ride && !frame.moving
  }
  function finishGesture(cancel = false) {
    if (!drag) return
    clearTimeout(drag.timer)
    const d = drag
    drag = null
    if (d.stream) {
      complete()
      return
    }
    if (cancel) {
      view.refresh()
      wake()
      return
    }
    if (d.moved && tool === 'rain') {
      place(view.focus(d.lastX, d.lastY), 'rain')
      return
    }
    if (d.edit) {
      view.land.reset(world.edits)
      apply(d.edit)
      view.refresh(false)
      wake()
    } else if (!d.moved && d.train) {
      setRide(true)
    } else if (!d.moved && tool !== 'rotate' && d.point) place(d.point, tool)
    else if (!d.moved) hint('拖动能旋转，选下方的工具可以直接捏山或挖湖。')
  }
  canvas.onpointerdown = (e) => {
    if (!ready() || e.button !== 0 || drag) return
    const x = e.clientX,
      y = e.clientY,
      point = view.focus(x, y)
    canvas.setPointerCapture(e.pointerId)
    view.beginStroke()
    drag = { id: e.pointerId, x, y, lastX: x, lastY: y, point, train: tool === 'rotate' && view.trainAt(x, y) }
    if (point && tool === 'rotate' && !drag.train) {
      drag.timer = setTimeout(() => {
        if (!drag) return
        drag.sculpt = true
        hint('捏住了！向上拔起山峰，向下压出湖水。')
      }, 300)
    }
  }
  canvas.onpointermove = (e) => {
    const d = drag
    if (!d || d.id !== e.pointerId) return
    const x = e.clientX,
      y = e.clientY,
      dx = x - d.lastX,
      dy = y - d.lastY
    if (!d.moved && Math.hypot(x - d.x, y - d.y) < 5) return
    clearTimeout(d.timer)
    d.moved = true
    d.lastX = x
    d.lastY = y
    if (tool === 'rain') return
    if (!d.point || (tool === 'rotate' && !d.sculpt)) {
      view.rotate((-dx * 4) / Math.min(canvas.clientWidth, canvas.clientHeight), dy * 0.006)
    } else if (tool === 'sink' || tool === 'plant') {
      const point = view.focus(x, y)
      if (!point || (tool === 'plant' && !plantable(point))) return
      if (!d.last || Math.hypot(...point.map((a, i) => a - d.last[i])) > 0.11) {
        if (world.edits.length >= 160) {
          hint('星球已经满了。撤回几笔就能继续。')
          return
        }
        if (!d.stream) world.steps.push(world.edits.length)
        d.last = point
        d.stream = true
        const edit = stamp(point, tool, -0.52)
        world.edits.push(edit)
        view.land.apply(edit)
        d.dirty = true
      }
    } else {
      const amount = clamp((d.y - y) * 0.017 + (tool === 'raise' ? 0.38 : 0), -1.65, 1.85)
      d.edit = stamp(d.point, 'raise', amount)
      d.dirty = true
    }
    wake()
  }
  function endStroke(e, cancelled) {
    if (drag?.id !== e.pointerId) return
    const stream = drag.stream
    finishGesture(cancelled)
    if (stream) store()
    else syncWorld()
  }
  canvas.onpointerup = (e) => endStroke(e, false)
  canvas.onlostpointercapture = (e) => endStroke(e, true)
  canvas.onwheel = (e) => {
    if (ready()) {
      e.preventDefault()
      view.zoom(e.deltaY * 0.0006)
      wake()
    }
  }
  canvas.onkeydown = (e) => {
    if (!ready()) return
    const dir = { ArrowRight: [0.15, 0], ArrowLeft: [-0.15, 0], ArrowUp: [0, 0.13], ArrowDown: [0, -0.13] }[e.key]
    if (dir) {
      e.preventDefault()
      view.rotate(...dir)
      wake()
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      const b = canvas.getBoundingClientRect()
      place(view.focus(b.left + b.width / 2, b.top + b.height / 2), tool === 'rotate' ? 'raise' : tool)
    }
  }
  for (const button of tools) button.onclick = () => select(button.dataset.tool)
  el('undo').onclick = () => {
    if (!ready()) return
    const before = JSON.stringify(world.edits)
    world.edits.length = world.steps.pop() ?? 0
    view.refresh()
    store({ before })
    wake()
    hint('退回上一步。')
  }
  el('day').onclick = () => {
    world.sun = (world.sun + 1) % 3
    sun()
    store({ sun: world.sun })
    wake()
    hint(
      ['阳光从山脊上越过来。', '晚风带着橘子味。', color ? '你钓回来的月亮，今晚跟着火车。' : '今晚的星星都亮了。'][
        world.sun
      ],
    )
  }
  function pin() {
    if (ride) return
    const pic = view.snapshot(true)
    const image = pic.toDataURL('image/webp', 0.85)
    if (image.length > 600000) {
      hint('星球照片太大了，请再试一次。')
      return
    }
    if (save(portrait, image)) {
      recordPlay()
      hint('已把这一面留在首页「我的小宇宙」。')
    }
  }
  el('save').onclick = el('keep').onclick = pin
  el('restore').onclick = () => {
    try {
      localStorage.removeItem(portrait)
      hint('首页已恢复原貌，这里的山和湖还在。')
    } catch {
      el('local').hidden = false
    }
  }
  el('reset').onclick = () => {
    if (ready() && confirm('重新生成地形？首页照片、星球名和来信都会保留。')) {
      const before = JSON.stringify(world.edits)
      world.edits = []
      world.steps = []
      view.refresh()
      store({ before, reset: true })
      wake()
      hint('回到了最初的山谷。')
    }
  }
  function menu(open) {
    el('sheet').hidden = !open
    el('menu').setAttribute('aria-expanded', open)
  }
  document.addEventListener('click', (e) => menu(!!e.target.closest('#menu') && el('sheet').hidden))
  function setRide(next) {
    if (drag || ride === next) return
    if (next) recordPlay()
    ride = next
    hold = false
    speed = 1
    beats = []
    answered = []
    warned = false
    arrived = false
    best = null
    el('ticket-text').textContent = '留车票'
    delete el('ticket').dataset.ready
    el('ticket').title = '保存纪念车票'
    lastKind = ''
    lastSeen = false
    clearTimeout(echo)
    clearTimeout(clearSignal)
    el('echo').className = ''
    el('pause').querySelector('span').textContent = '停车'
    el('faster').textContent = '1 ×'
    document.body.dataset.mode = ride ? 'ride' : 'edit'
    title.textContent = ride ? '环星列车' : '捏一个星球'
    for (const id of ['reset', 'keep', 'restore']) el(id).hidden = ride
    view.pause(false)
    view.setSpeed(1)
    const route = view.start(ride, quietMode)
    if (ride && free && !quietMode && !muted) unlock()
    el('route-label').textContent = ride ? '开往 · ' + route.name : '云鲸出逃记'
    hint(ride ? '下一站，' + route.name + '。' : cues[tool])
    wake()
  }
  el('board').onclick = () => setRide(true)
  el('exit').onclick = () => setRide(false)
  el('pause').onclick = () => {
    hold = !hold
    view.pause(hold)
    el('pause').querySelector('span').textContent = hold ? '继续' : '停车'
    hint(hold ? '停在这里，拍下窗外的风景。' : '列车继续向前。')
    wake()
  }
  el('faster').onclick = () => {
    speed = speed === 1 ? 1.7 : speed === 1.7 ? 0.55 : 1
    el('faster').textContent = speed + ' ×'
    view.setSpeed(speed)
  }
  let sound,
    muted = read('bubu:whale:mute') === '1'
  function soundButton() {
    const btn = el('volume')
    btn.setAttribute('aria-pressed', String(!muted))
    btn.title = muted ? '打开音效' : '关闭音效'
    btn.setAttribute('aria-label', btn.title)
  }
  function unlock() {
    try {
      sound ??= new AudioContext()
      if (sound.state === 'suspended') sound.resume().catch(() => {})
    } catch {}
  }
  el('volume').onclick = () => {
    muted = !muted
    if (muted) sound?.suspend().catch(() => {})
    else unlock()
    try {
      localStorage.setItem('bubu:whale:mute', muted ? '1' : '0')
    } catch {}
    soundButton()
  }
  soundButton()
  function call(reply = false, distant = false) {
    if (muted || document.hidden) return
    unlock()
    if (!sound) return
    try {
      const t = sound.currentTime,
        gain = sound.createGain(),
        wave = sound.createOscillator()
      if (distant) {
        wave.frequency.setValueAtTime(190, t)
        wave.frequency.exponentialRampToValueAtTime(350, t + 0.51)
        wave.frequency.exponentialRampToValueAtTime(142, t + 1.36)
        gain.gain.setValueAtTime(0.00001, t)
        gain.gain.exponentialRampToValueAtTime(0.038, t + 0.32)
        gain.gain.exponentialRampToValueAtTime(0.00001, t + 1.38)
        wave.connect(gain).connect(sound.destination)
        wave.start(t)
        wave.stop(t + 1.4)
        return
      }
      wave.frequency.value = reply ? 243 : 502
      wave.frequency.exponentialRampToValueAtTime(reply ? 397 : 455, t + 0.34)
      gain.gain.setValueAtTime(0.00001, t)
      gain.gain.exponentialRampToValueAtTime(0.055, t + 0.07)
      gain.gain.exponentialRampToValueAtTime(0.00001, t + 0.42)
      wave.connect(gain)
      gain.connect(sound.destination)
      wave.start()
      wave.stop(t + 0.44)
    } catch {}
  }
  let beats = []
  const cord = el('cord')
  let startY
  cord.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return
    startY = e.clientY
    cord.setPointerCapture(e.pointerId)
  }
  cord.onpointermove = (e) => {
    if (startY !== undefined && cord.hasPointerCapture(e.pointerId)) {
      cord.style.translate = '0 ' + clamp(e.clientY - startY, 0, 46) + 'px'
    }
  }
  cord.onlostpointercapture = () => {
    startY = undefined
    cord.style.translate = ''
  }
  cord.onclick = () => {
    call()
    if (!free) {
      hint('汽笛惊动了纸角后的小猫。点右上角菜单，去网页背面。')
      return
    }
    if (!frame.seen) {
      hint('远处传来了回应。开到下一片开阔地，就能看见它。')
      return
    }
    clearTimeout(echo)
    beats.push(performance.now())
    beats = beats.slice(-8)
    hint('鸣笛 ' + beats.length + ' 下，等它回应。')
    echo = setTimeout(() => {
      const times = beats
      beats = []
      function answer(i) {
        if (!ride || !free || document.hidden) return
        call(true)
        el('echo').className = 'on'
        clearTimeout(clearSignal)
        clearSignal = setTimeout(() => (el('echo').className = ''), 175)
        if (i + 1 < times.length) echo = setTimeout(() => answer(i + 1), times[i + 1] - times[i])
        else {
          answered = times
          if (times.length >= 3) view.answer()
          hint(
            '云鲸跟着你唱了 ' +
              times.length +
              ' 声。' +
              (times.length >= 3 && !quietMode
                ? hold
                  ? '继续行驶，看它跃过车顶。'
                  : '快看车顶！'
                : '把重逢印在车票上吧。'),
          )
        }
      }
      answer(0)
    }, 860)
  }
  function postcard(useBest) {
    const shot = useBest && best
    const card = printCard({
      photo: shot ? shot.photo : view.snapshot(false),
      sky,
      sun: shot ? shot.sun : world.sun,
      name: islandName,
      route: useBest ? frame.route : null,
      met: !!shot || (ride && frame.seen),
      angle: shot ? shot.angle : frame.angle,
      beats: answered,
    })
    const a = document.createElement('a')
    a.download = islandName + (useBest ? '·环星车票' : '·星球明信片') + '.png'
    a.href = card.toDataURL()
    a.click()
    hint(shot ? '已把重逢的那一刻印在车票上。' : '已把眼前的风景留下来了。')
  }
  el('camera').onclick = () => postcard(false)
  el('ticket').onclick = () => postcard(true)
  syncRelease()
  addEventListener('resize', () => {
    view.resize()
    wake()
  })
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!el('sheet').hidden) menu(false)
      else if (ride) setRide(false)
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      syncRelease()
      syncWorld()
      wake()
    } else {
      clearTimeout(echo)
      beats = []
      sound?.suspend()
    }
  })
  function syncMotion() {
    quietMode = quiet()
    view.setQuiet(quietMode)
    wake()
  }
  motion.onchange = syncMotion
  canvas.addEventListener('webglcontextlost', () => (el('error').hidden = false))
  sun()
  select(tool)
  platform()
  el('undo').disabled = !world.edits.length
  update()
  prev = performance.now()
  if (!quietMode) wake()
  el('loading').hidden = true
}
try {
  play()
} catch (e) {
  console.error(e)
  el('loading').hidden = true
  el('error').hidden = false
}
