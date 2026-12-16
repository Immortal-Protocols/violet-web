import { Game } from './game'
import { AudioBus } from './sound'
import { W, H } from './pixels'
const canvas = document.querySelector('canvas')!,
  ctx = canvas.getContext('2d', { alpha: false })!
const access = document.getElementById('actions')!,
  status = document.getElementById('status')!
const sound = new AudioBus(),
  game = new Game((c) => sound.play(c))
function fit() {
  const d = window.devicePixelRatio || 1,
    room = Math.min((innerWidth - 16) / W, (innerHeight - 16) / H)
  const scale = room * d >= 1 ? Math.floor(room * d) / d : Math.min(1, room)
  canvas.style.width = W * scale + 'px'
  canvas.style.height = H * scale + 'px'
}
window.addEventListener('resize', fit)
fit()
let last = '',
  lastStatus = ''
function draw() {
  const img = game.draw()
  const data = ctx.createImageData(W, H)
  data.data.set(img.rgba())
  ctx.putImageData(data, 0, 0)
  const buttons = game.buttons.filter((b) => !b.off && b.label && !b.id.startsWith('seek'))
  const key = buttons.map((b) => b.id + '-' + b.label).join('/')
  if (key !== last) {
    last = key
    access.replaceChildren()
    for (const b of buttons) {
      const el = document.createElement('button')
      el.textContent = b.label
      el.onfocus = () => {
        game.hot = b.id
        game.pendingDraw = true
      }
      el.onblur = () => {
        game.hot = ''
        game.pendingDraw = true
      }
      el.onclick = () => {
        sound.init()
        game.buttons.find((t) => t.id === b.id)?.fn()
        game.pendingDraw = true
        sync()
      }
      access.append(el)
    }
  }
  const info = game.demo
    ? game.demo.scene.title
    : game.match.state + ' ' + game.match.history.map((m) => m.san).join(' ')
  if (info !== lastStatus) {
    status.textContent = info
    lastStatus = info
  }
}
const hostAudio = (window as Window & {violetSound?: {bind(read:()=>boolean, flip:()=>void):void}}).violetSound
let previous = performance.now()
hostAudio?.bind(()=>!game.muted,()=>{game.key('m');sync()})
function sync() {
  sound.mute(game.muted)
  previous = performance.now()
  draw()
}
function point(e: PointerEvent, click = false) {
  const r = canvas.getBoundingClientRect()
  const x = Math.floor(((e.clientX - r.left) * W) / r.width),
    y = Math.floor(((e.clientY - r.top) * H) / r.height)
  canvas.style.cursor = game.pointer(x, y, click, e.shiftKey) ? 'pointer' : 'default'
  if (click) sync()
}
canvas.onpointermove = (e) =>
  point(
    e,
    !!(
      game.demo &&
      e.buttons === 1 &&
      e.offsetY / canvas.clientHeight > 327 / H &&
      e.offsetX / canvas.clientWidth > 384 / W &&
      e.offsetX / canvas.clientWidth < 493 / W
    ),
  )
canvas.onpointerleave = () => game.pointer(-1, -1)
canvas.onpointerdown = (e) => {
  if (e.button === 0) {
    sound.init()
    canvas.focus({ preventScroll: true })
    point(e, true)
  }
}
window.onkeydown = (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.key === 'Tab') return
  if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return
  const k = e.key.toLowerCase()
  if (
    !['escape', 'enter', ' ', 'e', 's', 'm', 'f', 'u', 'r', 'q', 'b', 'n', '.', ','].includes(k) &&
    !k.startsWith('arrow')
  )
    return
  e.preventDefault()
  if (e.repeat && !k.startsWith('arrow')) return
  sound.init()
  game.key(k)
  sync()
}
function tick(t: number) {
  const dt = Math.min(Math.max(0, t - previous), 140)
  previous = t
  if (!document.hidden) game.tick(dt)
  if (game.pendingDraw) draw()
  requestAnimationFrame(tick)
}
draw()
requestAnimationFrame(tick)
