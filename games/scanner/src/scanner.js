import { app, $, sheet, buzz, tone, clamp, reduced, spring, friction } from './common.js'
import { mark, register } from './marks.js'
import { sight, locate } from './sight.js'
import { lookup, productHTML, serve, credits } from './foods.js'
import film from './cereal.mp4'
import poster from './preview.jpg'

export function scanner(open) {
  app.innerHTML =
    '<div class=studioPage><div class=scanner><header><button class=scanApps aria-label="Apps">' +
    mark('apps') +
    '</button>Scanner<button class=scanInfo aria-label="About Scanner">i</button></header>' +
    '<div class=scanDeck><div class=lens><div class=viewfinder><video playsinline muted preload=auto></video><canvas class=freeze hidden></canvas><canvas class=target aria-hidden=true></canvas></div><div class=scanMsg role=status></div></div>' +
    '<div class=report hidden><button class=handle aria-label="Expand nutrition"></button><button class=dismiss aria-label="Close result">' +
    mark('cross') +
    '</button><div class=nutrition tabindex=0 role=region aria-label="Scan result" aria-live=polite></div></div></div>' +
    '<div class=scanBar><button data-mode=camera>' +
    mark('camera') +
    'Camera</button></div><div class=footOS><button class=homeLine aria-label="Apps"></button></div></div></div>'
  const root = $('.scanner'),
    video = $('video'),
    camera = $('[data-mode=camera]'),
    lens = $('.lens'),
    freeze = $('.freeze'),
    target = $('.target'),
    report = $('.report'),
    paper = $('.nutrition'),
    msg = $('.scanMsg'),
    grip = $('.handle')
  const ink = register(root),
    reticle = sight(target)
  const sample = document.createElement('canvas'),
    g = sample.getContext('2d', { willReadFrequently: true })
  const workerURL = URL.createObjectURL(new Blob([VIOLET_DECODER], { type: 'text/javascript' }))
  let worker,
    track,
    mode,
    raf,
    timer,
    playing,
    locked,
    disposed = false,
    controller,
    session = 0,
    focusBox,
    selected,
    progress = 0,
    anim,
    drag
  const valid = (id) => !disposed && id === session
  function release() {
    track?.getTracks().forEach((t) => t.stop())
    track = null
    video.pause()
    video.srcObject = null
    video.removeAttribute('src')
    video.removeAttribute('poster')
    camera.setAttribute('aria-pressed', 'false')
  }
  function cancel() {
    ++session
    clearTimeout(timer)

    controller?.abort()
    cancelAnimationFrame(raf)
    worker?.terminate()
    worker = null
    playing = false
    release()
  }
  const say = (text = '', retry) => {
    msg.replaceChildren()
    msg.hidden = !text
    if (!text) return
    const item = document.createElement(retry ? 'button' : 'span')
    item.textContent = text
    if (retry) item.onclick = retry
    msg.append(item)
  }
  function setPosition(value) {
    progress = value
    root.classList.toggle('expanded', value >= 0.997)
    const h = lens.clientHeight,
      w = lens.clientWidth,
      portion = Math.min(h * 0.285, w * 0.465)
    const gap = Math.max(0, portion * (1 - progress))
    report.style.transform = 'translate3d(0,' + gap + 'px,0)'
    report.style.setProperty('--opening', gap + 'px')
    if (focusBox) {
      const b = focusBox

      const offset = clamp((h - gap) / Math.max(1, h - portion))
      const y = clamp(gap * 0.5 - h * 0.5 + (0.5 - b.y) * h * offset, gap - h, 0)
      $('.viewfinder').style.transform = 'translate3d(0,' + y + 'px,0)'
    }
  }
  function settle(to, instant = false) {
    cancelAnimationFrame(anim)
    selected = to
    const start = progress,
      t0 = performance.now()
    grip.setAttribute('aria-label', to ? 'Collapse nutrition' : 'Expand nutrition')
    function step(now) {
      const t = (now - t0) / 1000
      if (instant || t > 0.625 || reduced.matches) {
        setPosition(to)
        return
      }
      setPosition(start + (to - start) * spring(t, 13.3, 10.9))
      anim = requestAnimationFrame(step)
    }
    step(t0)
  }
  grip.onpointerdown = (e) => {
    if (drag) return
    cancelAnimationFrame(anim)
    grip.setPointerCapture(e.pointerId)
    drag = { start: progress, y: e.clientY, id: e.pointerId }
  }
  grip.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const d = (drag.y - e.clientY) / Math.min(lens.clientHeight * 0.285, lens.clientWidth * 0.465)
    const next = drag.start + d
    setPosition(next < 0 ? next * 0.63 : next > 1 ? 1 + (next - 1) * 0.14 : next)
  }
  grip.onlostpointercapture = (e) => {
    if (drag?.id !== e.pointerId) return
    const tap = Math.abs(progress - drag.start) < 0.04
    drag = null
    if (progress >= -0.5) buzz(5)
    if (progress < -0.5) close()
    else settle(tap ? 1 - selected : progress > 0.5 ? 1 : 0)
  }
  grip.onclick = (e) => {
    if (!e.detail) settle(1 - selected)
  }
  function resetPanel() {
    cancelAnimationFrame(anim)
    drag = null
    locked = false
    focusBox = null
    report.hidden = true
    root.classList.remove('expanded')
    paper.innerHTML = ''
    reticle.focus(null)
    target.hidden = false
    freeze.hidden = true
    $('.viewfinder').style.transform = ''
    root.classList.remove('matched')
    ink.refresh()
  }
  function close() {
    if (!locked) return
    buzz(5)
    const active = mode
    const finish = () => {
      if (!disposed && locked) start(active, true)
    }
    if (reduced.matches) {
      finish()
      return
    }
    cancelAnimationFrame(anim)
    const t0 = performance.now(),
      startPos = progress
    const end = 1 - lens.clientHeight / Math.min(lens.clientHeight * 0.285, lens.clientWidth * 0.465)
    function hide(t) {
      const p = clamp((t - t0) / 245)
      setPosition(startPos + (end - startPos) * p * p * (2 - p))
      if (p < 1) anim = requestAnimationFrame(hide)
      else finish()
    }
    anim = requestAnimationFrame(hide)
  }
  $('.dismiss').onclick = close
  $('.scanApps').onclick = $('.homeLine').onclick = open
  $('.scanInfo').onclick = () => {
    sheet.innerHTML =
      '<section><header>Scanner<button data-close aria-label="Close">×</button></header><div class=aboutScan><p>Tap Camera to scan a food barcode. Center the barcode inside the corners. Tap Camera again to stop. The camera also stops when a code is found.</p><p>Frames stay on your device. Product lookups send the barcode to <a href="https://world.openfoodfacts.org/" target="_blank" rel="noreferrer">Open Food Facts</a>. Product data is community-maintained. Check the package for allergens.</p><p>Light green means low in sugars under <a href="https://food.ec.europa.eu/food-safety/labelling-and-nutrition/nutrition-and-health-claims/nutrition-claims_en" target="_blank" rel="noreferrer">EU guidelines</a>. The limit is 5 g per 100 g of food or 2.5 g per 100 ml of drink. Changing the serving size keeps the same color.</p><p>The 3D demo uses a photographed box of Berry Crisp Pillows and its nutrition label. ' +
      credits +
      '</p></div></section>'
    sheet.showModal()
  }
  function fail(text, retry) {
    cancel()
    target.hidden = true
    say(text, retry)
  }
  async function display(text, id) {
    controller?.abort()
    const con = (controller = new AbortController())
    const timeout = setTimeout(() => con.abort(), 8000)
    let p, error
    try {
      p = await lookup(text, con.signal)
    } catch {
      error = true
    }
    clearTimeout(timeout)
    if (!valid(id) || controller !== con) return
    if (p) {
      paper.innerHTML = productHTML(p)
      const img = paper.querySelector('img')
      if (img) {
        img.onerror = () => img.remove()
        if (img.complete && !img.naturalWidth) img.remove()
      }
      serve(paper, p, ink.refresh)
      ink.refresh()
    } else {
      paper.innerHTML =
        '<div class=nothing>' +
        mark('scan') +
        '<h2>' +
        (error ? 'Lookup unavailable' : 'Product not listed') +
        '</h2><p>' +
        text +
        '</p><button>' +
        (error ? 'Retry lookup' : 'Scan again') +
        '</button></div>'
      paper.querySelector('button').onclick = error
        ? () => {
            paper.querySelector('button').textContent = 'Looking up…'
            display(text, id)
          }
        : close
      ink.refresh()
    }
  }
  function found(b, id) {
    locked = true
    playing = false
    video.pause()
    freeze.width = sample.width
    freeze.height = sample.height
    freeze.getContext('2d').drawImage(sample, 0, 0)
    freeze.hidden = false
    video.hidden = true
    release()
    focusBox = b
    reticle.focus(b)
    say()
    root.classList.add('matched')
    kick(0.65, 260)
    buzz([9, 42, 12])
    tone(800, 0.064, 0.105, 980)
    tone(1318, 0.048, 0.245, 1350, 0.067)
    tone(180, 0.045, 0.13, 70, 0.036)
    timer = setTimeout(
      () => {
        if (!valid(id)) return
        report.hidden = false
        paper.scrollTop = 0
        paper.innerHTML = '<p class=looking>Looking up ' + b.text + '…</p>'

        progress = 1 - lens.clientHeight / Math.min(lens.clientHeight * 0.285, lens.clientWidth * 0.465)
        settle(0)
        display(b.text, id)
        friction(920, 0.024, 0.26)
      },
      reduced.matches ? 0 : 292,
    )
  }
  function decode(id) {
    let last = -100,
      stamp = -1,
      sw,
      sh,
      decoding = false,
      ended = false
    const finish = () =>
      mode === 'demo'
        ? fail('Replay demo', () => start('demo', false, true))
        : fail('Restart camera', () => start('camera'))
    function loop(t) {
      if (!valid(id) || locked) return
      if (video.ended) {
        ended = true
        if (!decoding) finish()
        return
      }
      raf = requestAnimationFrame(loop)
      if (
        decoding ||
        document.hidden ||
        video.readyState < 2 ||
        stamp === video.currentTime ||
        t - last < 86
      )
        return
      if (mode === 'demo' && video.currentTime < 0.04) return
      last = t
      stamp = video.currentTime
      const w = video.videoWidth,
        h = video.videoHeight
      if (!w || !h) return
      const ratio = lens.clientWidth / lens.clientHeight
      const scale = Math.max(ratio / w, 1 / h)
      const height = Math.min(1320, Math.max(500, 1 / scale), 1900 / ratio)
      sw = Math.round(height * ratio)
      sh = Math.round(height)
      if (sample.width !== sw || sample.height !== sh) {
        sample.width = sw
        sample.height = sh
      }
      const width = w * height * scale,
        drawHeight = h * height * scale
      g.fillStyle = '#242424'
      g.fillRect(0, 0, sw, sh)
      g.drawImage(video, (sw - width) / 2, (sh - drawHeight) / 2, width, drawHeight)
      const pixels = g.getImageData(0, 0, sw, sh)
      decoding = true
      worker.postMessage(pixels, [pixels.data.buffer])
    }
    const decoderError = () => {
      if (valid(id)) fail('Barcode reader unavailable · Retry', () => start(mode, false, true))
    }
    try {
      worker = new Worker(workerURL)
    } catch {
      decoderError()
      return
    }
    worker.onerror = decoderError
    worker.onmessage = ({ data }) => {
      decoding = false
      if (!valid(id) || locked) return
      if (!data) {
        decoderError()
        return
      }
      const distance = (a) => Math.hypot(a.x - 0.5, a.y - 0.5)
      const best = data.map((r) => locate(r, sw, sh)).sort((a, b) => distance(a) - distance(b))[0]
      if (best && (mode !== 'demo' || (best.w > 0.455 && distance(best) < 0.125))) {
        found(best, id)
        worker.terminate()
        worker = null
      } else if (ended) finish()
    }
    loop(performance.now())
  }
  async function start(next, hold = false, explicit = false) {
    cancel()
    resetPanel()
    const id = session
    mode = next
    camera.setAttribute('aria-pressed', String(mode === 'camera'))
    video.hidden = false
    say()
    try {
      if (mode === 'camera') {
        say('Waiting for camera…')
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        })
        if (!valid(id)) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        track = stream
        if (document.hidden) {
          fail('Resume camera', () => start('camera'))
          return
        }
        stream.getVideoTracks()[0].onended = () => {
          if (valid(id) && !locked) fail('Restart camera', () => start('camera'))
        }
        video.srcObject = stream
        say()
      } else {
        video.poster = poster
        video.src = film
        if (hold || (reduced.matches && !explicit)) {
          target.hidden = true
          say('Play 3D demo', () => start('demo', false, true))
          return
        }
      }
      async function play() {
        if (!valid(id)) return
        try {
          await video.play()
          if (!valid(id)) return
          playing = true
          say()
          decode(id)
        } catch (e) {
          if (!valid(id)) return
          if (e.name === 'NotAllowedError') say('Tap to play', play)
          else fail('Couldn’t play video · Try again', () => start(mode, false, true))
        }
      }
      await play()
    } catch {
      if (valid(id)) fail('Camera unavailable · Retry', () => start('camera'))
    }
  }

  // The printed camera springs independently of its button. Begin a new
  // impulse at its current pose, even if the previous landing is unfinished.
  const icon = camera.querySelector('.scribble')
  let bounce,
    pressing = false
  function animateIcon(frames, duration, delay = 0) {
    if (reduced.matches || disposed) {
      bounce?.cancel()
      return
    }
    const from = getComputedStyle(icon).transform
    bounce?.cancel()
    bounce = icon.animate([{ transform: from, offset: 0 }, ...frames], { duration, delay, fill: 'both' })
  }
  function kick(lift = 1, delay = 0) {
    pressing = false
    const pose = (offset, y, turn, w, h, easing = 'ease-out') => ({
      offset,
      easing,
      transform:
        'translateY(' +
        y * lift +
        '%) rotate(' +
        turn * lift +
        'deg) scale(' +
        (1 + (w - 1) * lift) +
        ',' +
        (1 + (h - 1) * lift) +
        ')',
    })
    animateIcon(
      [
        pose(0.095, 4, -4, 1.16, 0.76, 'cubic-bezier(.16,.68,.3,1)'),
        pose(0.32, -30, 9, 0.92, 1.13, 'cubic-bezier(.46,0,.74,.49)'),
        pose(0.535, 1, -3, 1.12, 0.85),
        pose(0.708, -9, 3, 0.97, 1.055, 'ease-in'),
        pose(0.855, 0, -1, 1.034, 0.96),
        pose(1, 0, 0, 1, 1),
      ],
      545,
      delay,
    )
  }
  camera.onpointerenter = (e) => {
    if (e.pointerType === 'mouse' && !e.buttons && bounce?.playState !== 'running') kick(0.48)
  }
  camera.onpointerdown = (e) => {
    if (e.button !== 0) return
    pressing = true
    animateIcon([{ transform: 'translateY(4%) rotate(-5deg) scale(1.13,.79)' }], 75)
  }
  camera.onpointercancel = camera.onpointerleave = () => {
    if (pressing) kick(0.48)
  }
  camera.onclick = () => {
    kick()
    buzz(7)
    if (camera.getAttribute('aria-pressed') === 'true') start('demo', true)
    else start('camera')
  }
  kick(0.78, 190)
  function onkey(e) {
    if (e.key === 'Escape' && !sheet.open) {
      if (locked) close()
      else open()
    }
  }
  function releaseHiddenCamera() {
    if (!disposed && !locked && mode === 'camera') fail('Resume camera', () => start('camera'))
  }
  document.addEventListener('pocket-sleep', releaseHiddenCamera)
  window.addEventListener('pagehide', releaseHiddenCamera)
  function suspend() {
    if (disposed || locked) return
    if (document.hidden) {
      if (mode === 'camera') fail('Resume camera', () => start('camera'))
      else if (playing) video.pause()
    } else if (playing) video.play().catch(() => say('Resume', () => video.play().then(() => say())))
  }
  function layout() {
    if (!report.hidden) setPosition(progress)
  }
  document.addEventListener('visibilitychange', suspend)
  addEventListener('keydown', onkey)
  addEventListener('resize', layout)
  start('demo')
  return () => {
    disposed = true
    cancel()
    cancelAnimationFrame(anim)
    bounce?.cancel()
    ink.stop()
    reticle.stop()
    URL.revokeObjectURL(workerURL)
    removeEventListener('keydown', onkey)
    removeEventListener('resize', layout)
    document.removeEventListener('visibilitychange', suspend)
    document.removeEventListener('pocket-sleep', releaseHiddenCamera)
    window.removeEventListener('pagehide', releaseHiddenCamera)
  }
}
