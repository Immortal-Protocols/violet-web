// Browser implementation of the Focus timer shown in Violet Agent's directory.
// Each app function is self-contained so the same code runs in Preview and in the exported HTML.
const focusApp = {
  defaults: {minutes: 25, rest: 5, color: 'orange', dark: false},
  styles: `
    main {display:flex; flex-direction:column; padding:12px; height:100%}
    h1 {font-weight:300; font-size:33px; margin:0 0 15px 2px; letter-spacing:-1px}
    .row {display:flex; gap:5px; align-items:center; justify-content:center}
    .row button {flex:1; height:45px; border-radius:15px; font-size:14px}
    button[aria-pressed=true] {background:var(--ink); color:var(--paper)}
    #custom {margin:18px 0 0}
    #custom button {max-width:44px; background:var(--shade); font-size:21px}
    #duration {min-width:100px; text-align:center; font-size:14px}
    #details {margin-top:33px; font-size:11px; text-align:center}
    #dial {position:relative; display:grid; place-content:center; text-align:center;
      width:min(65cqw,34cqh,224px); aspect-ratio:1; margin:auto; font-size:11px}
    #dial i {position:absolute; width:4px; height:4px; border-radius:50%; background:var(--accent);
      transform:translate(-50%,-50%)}
    #time {display:block; font-size:43px; font-weight:300; margin-top:5px; letter-spacing:-1.6px; font-variant-numeric:tabular-nums}
    .row.controls {gap:11px; margin-inline:4px}
    .row.controls button {height:55px; font-size:15px}
    #play {background:var(--accent); color:var(--contrast)}
    #reset {max-width:96px; background:var(--shade)}
    .stats {display:flex; justify-content:space-around; padding:7cqh 0 9cqh; font-size:12px}
    @media(max-height:680px){.stats{padding:4cqh 0} #details{margin-top:16px}}
  `,
  html: `
    <h1>Focus</h1>
    <div class="row" id="modes">
      <button>25 / 5</button><button>50 / 10</button><button>15 min</button><button>Custom</button>
    </div>
    <div class="row" id="custom" hidden>
      <button aria-label="One minute less">−</button><span id="duration"></span><button aria-label="One minute more">+</button>
    </div>
    <div id="details"></div>
    <div id="dial"><span id="phase"></span><output id="time"></output></div>
    <div class="row controls"><button id="play">START</button><button id="reset">RESET</button></div>
    <div class="stats"><span id="count"></span><span id="streak"></span></div>
  `,
  run: function focus(options, saved, save) {
    const $ = selector => document.querySelector(selector)
    const modes = [[25, 5], [50, 10], [15, 0], [options.minutes, options.rest]]
    const mode = modes.findIndex(([minutes, rest]) => minutes === options.minutes && rest === options.rest)
    const timer = saved || {mode, minutes: options.minutes, rest: options.rest, sessions: 0,
      left: options.minutes * 60, end: 0, onBreak: false, streak: 0, day: null}
    const total = () => (timer.onBreak ? timer.rest : timer.minutes) * 60
    const dots = Array.from({length: 60}, (_, i) => {
      const dot = document.createElement('i')
      const angle = i * Math.PI / 30
      dot.style.left = 50 + Math.sin(angle) * 48 + '%'
      dot.style.top = 50 - Math.cos(angle) * 48 + '%'
      $('#dial').append(dot)
      return dot
    })
    function render() {
      const seconds = timer.end ? Math.max(0, Math.ceil((timer.end - Date.now()) / 1000)) : timer.left
      if (!seconds) {
        if (!timer.onBreak) {
          const now = new Date()
          const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000
          if (timer.day !== today) timer.streak = timer.day === today - 1 ? timer.streak + 1 : 1
          timer.day = today
          timer.sessions++
        }
        timer.onBreak = !timer.onBreak && timer.rest > 0
        timer.left = total()
        timer.end = 0
        save(timer)
        render()
        return
      }
      $('#time').textContent = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
      $('#phase').textContent = timer.onBreak ? 'REST' : 'FOCUS'
      $('#play').textContent = timer.end ? 'PAUSE' : seconds < total() ? 'RESUME' : 'START'
      $('#details').textContent = timer.minutes + ' FOCUS' + (timer.rest ? '  ·  ' + timer.rest + ' REST' : '')
      $('#count').textContent = timer.sessions + (timer.sessions === 1 ? ' session' : ' sessions')
      $('#streak').textContent = timer.streak + ' day streak'
      $('#custom').hidden = timer.mode !== 3
      $('#duration').textContent = timer.minutes + ' MIN'
      $('#modes').querySelectorAll('button').forEach((b,i) => b.setAttribute('aria-pressed', i === timer.mode))
      dots.forEach((d,i) => { d.style.opacity = i < (1 - seconds / total()) * 60 ? .18 : 1 })
    }
    function reset() {
      timer.onBreak = false
      timer.left = total()
      timer.end = 0
      render()
      save(timer)
    }
    $('#modes').querySelectorAll('button').forEach((b,i) => b.onclick = () => {
      timer.mode = i
      timer.minutes = modes[i][0]
      timer.rest = modes[i][1]
      reset()
    })
    $('#custom').querySelectorAll('button').forEach((b,i) => b.onclick = () => {
      timer.minutes = Math.max(1, Math.min(120, timer.minutes + (i ? 1 : -1)))
      modes[3][0] = timer.minutes
      reset()
    })
    $('#play').onclick = () => {
      if (timer.end) {
        timer.left = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000))
        timer.end = 0
      } else timer.end = Date.now() + timer.left * 1000
      render()
      save(timer)
    }
    $('#reset').onclick = reset
    render()
    setInterval(() => { if (timer.end) render() }, 250)
  }
}
