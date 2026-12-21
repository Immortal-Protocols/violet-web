// A local, bounded prompt interpreter. No model calls or visitor-supplied code.
// The preview and the exported file are made from the same document.
const studio = (() => {
  const apps = {focus:focusApp, notes:notesApp, calculator:calculatorApp}
  const colors = {
    orange:'#ff5b12', black:'#101010', red:'#bf382d', blue:'#265ac7',
    purple:'#7548bb', green:'#19654c', pink:'#b83a75', teal:'#106b74'
  }
  const supports = id => Object.hasOwn(apps,id)
  const identify = text => {
    if (/\b(timer|pomodoro|focus|countdown)\b/i.test(text)) return 'focus'
    if (/\b(calculator|calc|calculations)\b/i.test(text)) return 'calculator'
    if (/\b(notes?|notepad|notebook|journal)\b/i.test(text)) return 'notes'
  }
  const suggestions = (id,o) => [
    ...({
      focus:[o.minutes === 45 ? '25 minutes with a 5 minute break' : '45 minutes with a 10 minute break', 'Make the timer blue'],
      notes:[o.size >= 20 ? 'Use smaller text' : 'Use larger text', 'Make the button green'],
      calculator:[o.decimals === 2 ? 'Use 6 decimals' : 'Round to 2 decimals', 'Make equals orange']
    })[id],
    o.dark ? 'Use light mode' : 'Use dark mode'
  ].filter(s => edit(id,s,o)).slice(0,2)
  function edit(id, text, previous) {
    const o = {...(previous || apps[id].defaults)}
    const q = text.toLowerCase().replace(/\bviolet (?:button|color|accent)/g,'purple')
    const color = Object.keys(colors).find(c => new RegExp('\\b'+c+'\\b').test(q))
    if (color) o.color = color
    if (/\b(dark|night|darker)\b/.test(q)) o.dark = true
    if (/\b(light|day|lighter)\b/.test(q)) o.dark = false
    if (id === 'focus') {
      const pair = q.match(/(\d+)\s*\/\s*(\d+)/)
      const rest = q.match(/(\d+)[ -]*(?:minutes?|mins?|m)?\s*(?:rest|break)/) ||
        q.match(/(?:rest|break)(?: for| to| of| time)?\s*(\d+)/)
      const work = q.replace(rest?.[0] || '', '').match(/(\d+)[ -]*(?:minutes?|mins?|m)\b/) ||
        q.replace(rest?.[0] || '', '').match(/(?:to|for|^|make it)\s*(\d+)\s*[.!]?$/)
      const minutes = Number(pair?.[1] ?? work?.[1])
      const pause = Number(pair?.[2] ?? rest?.[1])
      if (minutes <= 120 && minutes >= 1) o.minutes = minutes
      if (pause >= 0 && pause <= 120) o.rest = pause
      if (/\b(no|without|remove|skip)\b.{0,10}\b(break|rest)/.test(q)) o.rest = 0
      if ((minutes && minutes > 120) || minutes === 0 || pause > 120) return null
    }
    if (id === 'calculator') {
      const places = q.match(/(\d+)\s*(?:decimals?|places?)/)
      if (places && Number(places[1]) <= 10) o.decimals = Number(places[1])
      if (/\bwhole numbers?\b/.test(q)) o.decimals = 0
    }
    if (id === 'notes') {
      if (/larger|bigger|large\b|big\b/.test(q)) o.size = Math.min(28,o.size + 4)
      if (/smaller|small\b/.test(q)) o.size = Math.max(12,o.size - 4)
      const size = q.match(/\b(\d+)\s*(px|pt|points?)\b/)
      if (size) o.size = Math.max(12,Math.min(28,Number(size[1])))
      const seed = text.match(/(?:note (?:about|called|titled|saying)|note:)\s*["“]?(.+?)["”]?$/i)
      if (seed) o.seed = seed[1]
    }
    return !previous || Object.keys(o).some(k => o[k] !== previous[k]) ? o : null
  }
  function describe(id,o) {
    const theme = o.dark ? 'Dark' : 'Light'
    const details = {
      focus:o.minutes+' min focus'+(o.rest ? ', '+o.rest+' min rest' : ', no rest'),
      notes:o.size+' px text',
      calculator:o.decimals === 0 ? 'Whole numbers' : 'Up to '+o.decimals+' decimal places'
    }
    return details[id]+' · '+theme+' · '+o.color
  }
  const baseStyles = `
    * {box-sizing:border-box}
    [hidden] {display:none!important}
    body {margin:auto; max-width:440px; background:var(--paper); color:var(--ink);
      font:400 16px -apple-system,BlinkMacSystemFont,Inter,Arial,sans-serif}
    #phone {height:100dvh; max-height:900px; container-type:size; display:grid; grid-template-rows:36px 1fr 12px; overflow:hidden}
    #status {display:flex; justify-content:space-between; align-items:center; padding:0 21px; font-size:12px; font-weight:500}
    #status svg {width:52px; height:15px; fill:currentColor}
    main {min-height:0; overflow:auto; scrollbar-width:none}
    footer {width:51px; height:2px; border-radius:4px; align-self:center; margin:auto; background:currentColor; opacity:.35}
    button {border:none; font:inherit; background:var(--tile); color:inherit; cursor:pointer; touch-action:manipulation}
    button:active {transform:scale(.96); filter:brightness(.9)}
    :focus-visible {outline:2px solid var(--accent); outline-offset:-2px}
  `
  function mount(run, options, saved) {
    if (location.href === 'about:srcdoc') {
      const phone = document.querySelector('#phone')
      phone.style.width = '360px'
      phone.style.height = '800px'
      function fit() { phone.style.zoom = Math.min(innerWidth / 360, innerHeight / 800) || 1 }
      fit()
      window.addEventListener('resize', fit)
    }
    const clock = document.querySelector('time')
    function update() {
      clock.textContent = new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).replace(/ [AP]M/,'')
    }
    update()
    setInterval(update,10000)
    run(options, saved, data => {
      if (parent !== window && location.href === 'about:srcdoc') parent.postMessage({type:'studio-save', data}, '*')
    })
  }
  function source(app, options, saved=null) {
    const template = apps[app.id]
    const o = options || template.defaults
    const accent = colors[o.color] || colors.black
    const lightInk = o.color==='orange' || (o.color==='black' && o.dark)
    const theme = o.dark ?
      '--paper:#222220; --page:#111; --ink:#f2f1ec; --shade:#393937; --tile:#30302e' :
      '--paper:#e1e0d9; --page:#fff; --ink:#201f1d; --shade:'+(app.id==='calculator'?'#c9c9c9':'#00000014')+'; --tile:#f2f1ee'
    // A note can contain literal HTML, including closing tags.
    const literal = value => JSON.stringify(value).replaceAll('<','\\u003c')
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${app.title}</title>
<style>
    :root {${theme};
      --accent:${o.dark && o.color==='black' ? '#fff' : accent}; --contrast:${lightInk?'#181818':'#fff'}}
${baseStyles}${template.styles}
</style>
</head>
<body>
<div id="phone">
  <div id="status"><time></time>
    <svg viewBox="0 0 52 15" aria-hidden="true">
      <path d="M0 5Q8 -2 16 5L14 7Q8 2 2 7ZM3 8Q8 4 13 8L11 10Q8 8 5 10ZM6 11Q8 9 10 11L8 13Z"/>
      <rect x="22" y="2" width="26" height="11" rx="4" fill="none" stroke="currentColor"/>
      <rect x="23" y="3" width="21" height="9" rx="3"/><path d="M50 5h2v5h-2z"/>
    </svg>
  </div>
  <main>${template.html}</main>
  <footer></footer>
</div>
<script>
const options = ${literal(o)}
${template.run.toString()}
${mount.toString()}
mount(${template.run.name}, options, ${literal(saved)})
</script>
</body>
</html>`
  }
  return {supports, identify, edit, describe, suggestions, source, defaults:id=>apps[id].defaults}
})()
