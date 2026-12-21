// Notes uses the first line as the title, saves while typing and discards empty notes.
const notesApp = {
  defaults: {size: 16, dark: false, color: 'black', seed: ''},
  styles: `
    main, #list, #editor {height:100%; display:flex; flex-direction:column}
    #list {background:var(--page); padding:0 12px 12px}
    h1 {font-weight:500; font-size:17px; margin:0 -12px 15px; padding:24px 5px 15px; text-align:center; background:var(--paper)}
    input, textarea {color:inherit; font:inherit; border:0; outline:0; resize:none}
    input {padding:0 18px 0 39px; height:52px; width:100%; border-radius:20px; background:var(--shade); font-size:14px}
    label {position:relative}
    label svg {position:absolute; top:17px; left:16px; opacity:.65}
    #entries {margin:14px 0; overflow:auto; flex:1; scrollbar-width:none}
    .entry {padding:14px 18px; border-radius:22px; width:100%; margin-bottom:6px; text-align:left; background:var(--tile); font-size:var(--size)}
    .entry div {display:flex; gap:10px; justify-content:space-between; align-items:baseline}
    .entry span,.entry p {overflow:hidden; text-overflow:ellipsis; white-space:nowrap}
    .entry p {opacity:.6; font-size:.9em; margin:6px 0 0}
    small {font-size:12px; opacity:.65; white-space:nowrap}
    #add {border-radius:19px; background:var(--accent); color:var(--contrast); padding:19px; font-size:15px}
    #editor {padding:8px 16px; background:var(--paper)}
    #editor header {display:flex; justify-content:space-between; margin:0 -5px 21px}
    header button {border-radius:50%; width:36px; height:36px; display:grid; place-items:center}
    #editor textarea {background:transparent; line-height:1.4; flex:1; font-size:var(--size); margin-top:12px; caret-color:#ff5b15}
    #empty {text-align:center; margin-top:27cqh; opacity:.65}
  `,
  html: `
    <section id="list"><h1>Notes</h1>
      <label><svg viewBox="0 0 20 20" width="17" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="8" cy="8" r="6"/><path d="m12 12 6 6"/></svg>
        <input aria-label="Search notes" placeholder="Search notes" type="search"></label>
      <div id="entries"></div><button id="add">＋　New note</button>
    </section>
    <section id="editor" hidden>
      <header><button id="back" aria-label="Back to notes"><svg width="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M13 3 6 10l7 7"/></svg></button>
      <button id="remove" aria-label="Delete note"><svg width="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 5h14M8 4V2h4v2M5 5l1 12h8l1-12M9 8v6m2-6v6"/></svg></button></header>
      <small id="date"></small><textarea aria-label="Note" maxlength="8000"></textarea>
    </section>
  `,
  run: function notes(options, saved, save) {
    const $ = selector => document.querySelector(selector)
    const entries = saved || []
    if (!saved && options.seed) entries.push({text: options.seed, date: Date.now()})
    const date = n => new Date(n.date).toLocaleString('en-GB', {day:'numeric', month:'short'})
    const field = $('textarea')
    let current
    document.body.style.setProperty('--size', options.size + 'px')
    function store() {
      const index = entries.indexOf(current)
      if (index !== -1) entries.splice(index, 1)
      if (current.text.trim()) entries.unshift(current)
      save(entries)
    }
    function open(entry) {
      current = entry
      $('#list').hidden = true
      $('#editor').hidden = false
      $('#date').textContent = 'made ' + date(entry)
      field.value = entry.text
      field.focus()
    }
    function list() {
      $('#editor').hidden = true
      $('#list').hidden = false
      const query = $('input').value.trim().toLowerCase()
      const matches = entries.filter(n => n.text.toLowerCase().includes(query))
      const box = $('#entries')
      box.replaceChildren()
      for (const n of matches) {
        const btn = document.createElement('button')
        btn.className = 'entry'
        btn.innerHTML = '<div><span></span><small></small></div><p></p>'
        const [title, ...rest] = n.text.trim().split('\n')
        btn.querySelector('span').textContent = title
        btn.querySelector('small').textContent = date(n)
        btn.querySelector('p').textContent = rest.join(' ')
        btn.onclick = () => open(n)
        box.append(btn)
      }
      if (!matches.length) {
        const empty = document.createElement('p')
        empty.id = 'empty'
        empty.textContent = query ? 'No matching notes' : 'No notes yet'
        box.append(empty)
      }
    }
    field.oninput = () => { current.text = field.value; store() }
    $('input').oninput = list
    $('#add').onclick = () => { $('input').value = ''; open({text:'', date:Date.now()}) }
    $('#back').onclick = list
    $('#remove').onclick = () => { current.text = ''; store(); list() }
    list()
  }
}
