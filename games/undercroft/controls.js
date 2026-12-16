import { min, max, abs, clamp, hypot, dist } from './shapes.js'

// One contact is one order. Resolve the target on the displayed frame,
// before a moving guard, camera follow or finger drift changes the point.
const commands = { pot: 'Break jar', crate: 'Set alight', note: 'Read', brazier: 'Light brazier' }
const css = `
:root{color-scheme:dark;touch-action:none}
*{-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
body{background:#000;overflow:hidden;display:grid;place-items:center;width:100vw;height:100dvh;overscroll-behavior:none;touch-action:none;margin:0;padding:0}
canvas{display:block;image-rendering:pixelated;pointer-events:none}
#captions{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:var(--vw-game);height:var(--vh-game);pointer-events:none;color:#f7e5c1;font:italic clamp(17px,calc(var(--vh-game)*.03),28px)/1.22 Baskerville,'Iowan Old Style','Hoefler Text',Palatino,'Palatino Linotype','Times New Roman',serif;letter-spacing:.024em;text-shadow:0 1px 3px #110b08,0 0 6px #110804,0 1px 1px #140f09}
#captions .echo{position:absolute;left:5.2%;top:max(7%,env(safe-area-inset-top));font-size:.86em;letter-spacing:.038em;pointer-events:none;color:#f4d5a6;white-space:nowrap}
#captions .echo.ambient{top:calc(max(7%,env(safe-area-inset-top)) + 1.43em);color:#e9d3b5}
#captions .echo.urgent{color:#ffb48e}
#captions button{appearance:none;position:absolute;background:none;font:inherit;letter-spacing:inherit;text-shadow:inherit;cursor:pointer;border:0;padding:0 13px;margin:0;min-height:46px;white-space:nowrap;pointer-events:auto;color:inherit;left:50%;bottom:5.4%;transform:translateX(-50%);transition:opacity .145s ease-out;touch-action:none}
#captions button:disabled{opacity:0;pointer-events:none;transition:opacity .22s ease-in}
#captions:not(.touch) button:disabled{display:none;transition:none}
#captions:not(.touch):not(.title){display:flex;justify-content:center;align-items:flex-end;gap:1em}
#captions:not(.touch):not(.title) button{position:relative;left:auto;transform:none}
@media(max-width:540px){#captions:not(.touch):not(.title){gap:0;font-size:clamp(14px,4.1vw,18px)}#captions:not(.touch):not(.title) button{padding:0 5px}}
#captions button:active{color:white}
#captions [data-key]{font-size:.69em;font-style:normal;letter-spacing:.21em;vertical-align:.08em;margin-right:.86em;color:#dfbf89}
#captions .guidance{pointer-events:none;bottom:5.4%}
#captions .aux{font-size:.91em;bottom:5.4%;min-height:46px}
#captions.touch{width:100%;height:100%;font-size:clamp(18px,4.2vmin,25px)}
#captions.touch button{left:auto;right:max(4.7vw,env(safe-area-inset-right));bottom:max(9vh,calc(12px + env(safe-area-inset-bottom)));transform:none;padding:0 10px;min-width:110px;text-align:right}
#captions.touch .aux{font-size:.92em;bottom:calc(max(9vh,12px + env(safe-area-inset-bottom)) + 49px);min-height:46px}
#captions.touch .extra{font-size:.92em;bottom:calc(max(9vh,12px + env(safe-area-inset-bottom)) + 98px)}
#captions.touch .guidance{right:auto;left:max(5%,env(safe-area-inset-left));text-align:left;color:#efdebf;white-space:pre-line}
#captions.title button.main{font-size:.93em;letter-spacing:.066em;left:23.6%;right:auto;bottom:15.8%;transform:translateX(-50%);text-align:center}
#captions.title.touch button.main{left:23.6%}
@media (orientation:portrait){#captions.title button.main,#captions.title.touch button.main{left:50%;bottom:4%}}
@media (orientation:portrait){#captions.touch button{min-height:56px}#captions.touch .aux{bottom:calc(max(9vh,12px + env(safe-area-inset-bottom)) + 60px)}#captions.touch .extra{bottom:calc(max(9vh,12px + env(safe-area-inset-bottom)) + 116px)}}
`
export function install({ wake, perform, state, pick, commit, stop }) {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  const panel = document.createElement('div')
  panel.id = 'captions'
  document.body.append(panel)
  function addCaption(className) {
    const el = document.createElement('span')
    el.className = className
    el.setAttribute('role', 'status')
    panel.append(el)
    return el
  }
  const warning = addCaption('echo')
  const ambient = addCaption('echo ambient')
  function caption({ p, mode, paused, camera }, echo, channel) {
    const cue = mode === 'play' && !paused ? p[channel] : null
    if (!cue) {
      if (echo.textContent) echo.textContent = ''
      return
    }
    if (!cue.label) {
      // Direction relative to the screen at onset. No tracking through walls.
      const basis = camera?.matrixWorld.elements
      const dx = cue.x - p.x,
        dz = cue.z - p.z
      const x = basis ? dx * basis[0] + dz * basis[2] : dx
      const z = basis ? dz * basis[0] - dx * basis[2] : dz
      const side = abs(x) > 0.88 * abs(z) ? (x < 0 ? 'left' : 'right') : z > 0 ? 'below' : 'above'
      cue.label = cue.name + (hypot(x, z) < 0.75 ? '' : ' · ' + side)
    }
    if (echo.textContent !== cue.label) {
      echo.textContent = cue.label
      echo.classList.toggle('urgent', cue.rank === 5)
    }
    echo.style.opacity = String(
      clamp(min((cue.lifetime - cue.life + 0.036) * 8, cue.life * 3.37)) * (cue.rank === 1 ? 0.82 : 1),
    )
  }
  let touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches,
    gamepad = false,
    moved = false,
    seen = false,
    sneaked = false,
    pointed = false,
    shownGuard = false
  const slots = ['main', 'aux', 'extra', 'guidance'].map((label) => {
    let el = document.createElement('button')
    el.className = label
    el.type = 'button'
    el.disabled = true
    panel.append(el)
    el.addEventListener('click', (e) => {
      if (e.detail === 0 && el.cmd) {
        wake()
        perform(el.cmd)
      }
    })
    return el
  })
  function set(i, name = '', key = '', cmd = '') {
    let el = slots[i],
      stamp = name + '|' + key + '|' + cmd
    if (el.stamp === stamp) return
    el.stamp = stamp
    el.cmd = cmd
    el.disabled = !name
    // Disabled prompts finish fading visually, but should immediately
    // disappear from the accessibility tree when their slot changes.
    if (name) el.removeAttribute('aria-hidden')
    else el.setAttribute('aria-hidden', 'true')
    el.style.pointerEvents = cmd && name && cmd !== 'ShiftLeft' ? 'auto' : 'none'
    if (!name) return
    el.replaceChildren()
    if (key && !touch) {
      let k = document.createElement('span')
      k.dataset.key = ''
      k.textContent = key
      el.append(k)
    }
    el.append(document.createTextNode(name))
  }
  function press(e) {
    if (e.isPrimary === false || e.button !== 0) return
    if (e.pointerType === 'touch' || e.pointerType === 'pen') touch = true
    gamepad = false
    const { paused, mode } = state()
    wake()
    if (paused || mode === 'title') return
    const button = e.target.closest?.('button:enabled')
    if (button?.cmd) {
      perform(button.cmd)
      return
    }
    if (mode === 'read') return perform('KeyE')
    if (mode === 'finished') return perform('Enter')
    if (mode !== 'play') return
    const request = pick(e.clientX, e.clientY)
    if (request && commit(request)) {
      pointed = true
      if (request.guard) shownGuard = true
    }
  }
  window.addEventListener('pointerdown', press)
  window.addEventListener('blur', stop)
  window.addEventListener('contextmenu', (e) => e.preventDefault())
  document.addEventListener('visibilitychange', stop)
  window.addEventListener('keydown', (e) => {
    if (!e.metaKey && !e.altKey) {
      touch = false
      gamepad = false
    }
  })
  function update(s) {
    caption(s, warning, 'echo')
    caption(s, ambient, 'environment')
    let { p, mode, room, obj, guard, age, paused } = s
    if (panel.classList.contains('touch') !== touch) panel.classList.toggle('touch', touch)
    panel.classList.toggle('title', mode === 'title')
    if (mode === 'title') {
      set(0, touch ? 'Tap to begin' : gamepad ? 'Press start' : 'Press Enter', '', 'Enter')
      set(1)
      set(2)
      set(3)
      return
    }
    if (p.cast > 0) seen = true
    let main = '',
      extra = '',
      hint = '',
      secondary = '',
      cmd = 'KeyE',
      auxCmd = '',
      other = ''
    if (paused) {
      main = 'Resume'
      cmd = 'resume'
    } else if (mode === 'play' && p.act?.kind === 'gate' && !p.act.age) {
      hint = touch ? 'Tap to walk' : 'Move'
    } else if (mode === 'finished') {
      main = 'Begin again'
      cmd = 'Enter'
    } else if (mode === 'read') {
      main = 'Close'
    } else if (mode === 'play' && !p.act) {
      if (room.cell?.done || (p.gait > 0.4 && age > 0.43) || (!room.intro && p.gait > 0.3)) moved = true
      let nearby = room.guards.some((g) => g.mode !== 'down' && dist(g, p) < 6.8)
      let wick = p.dark && !p.match
      main = guard ? 'Silence' : commands[obj?.type] || ''
      let wickLabel = p.lit ? 'Snuff candle' : 'Light candle'
      let secondaryWick = !!main && wick
      if (!main && wick) main = wickLabel
      if (!main && !moved && !touch) hint = 'Move'
      if (p.duck > 0.5) sneaked = true
      if (touch) {
        if (!pointed && !room.order && room.intro) hint = 'Tap to walk'
        else if (!shownGuard && !room.order?.guard && s.guardInView) hint = 'Tap a guard'
        if (room.order?.guard) {
          main = wick ? wickLabel : ''
          cmd = 'KeyX'
          secondaryWick = false
        }
        const otherCommands = []
        if (secondaryWick) otherCommands.push([wickLabel, 'KeyX'])
        if (!guard && nearby && !room.order?.guard) otherCommands.push(['Throw stone', 'KeyQ'])
        ;[secondary, auxCmd] = otherCommands[0] || ['', '']
        ;[extra, other] = otherCommands[1] || ['', '']
      } else if ((!main || main === wickLabel) && !hint) {
        if (nearby && !sneaked && age < 3.45) {
          secondary = 'Sneak'
          auxCmd = 'ShiftLeft'
        } else if (nearby && !seen && age < 8) {
          secondary = 'Throw stone'
          auxCmd = 'KeyQ'
        }
        if (age > 8 && nearby) seen = true
      }
    }
    let key = gamepad
      ? { KeyX: 'Y', KeyQ: 'B', ShiftLeft: 'LB' }
      : { KeyX: 'X', KeyQ: 'Q', ShiftLeft: 'Shift' }
    set(
      0,
      main,
      cmd === 'resume' ? 'P' : cmd === 'Enter' ? (gamepad ? 'Start' : 'Enter') : gamepad ? 'A' : 'E',
      cmd,
    )
    set(1, secondary, key[auxCmd], auxCmd)
    set(2, extra, '', other)
    set(3, hint, gamepad ? 'L' : 'W A S D')
  }
  return {
    update,
    pad() {
      gamepad = true
      touch = false
    },
  }
}
