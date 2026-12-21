const calculatorApp = {
  defaults: {decimals: 8, color: 'black', dark: false},
  styles: `
    main {height:100%; padding:0 12px; display:flex; flex-direction:column; justify-content:flex-end}
    #display {text-align:right; padding:0 14px 24px; font-weight:300; font-variant-numeric:tabular-nums}
    #sum {opacity:.75; font-size:clamp(17px,9cqw,34px); white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
    output {line-height:1.06; letter-spacing:-.045em}
    #keys {display:grid; grid-template-columns:repeat(4,1fr); grid-template-rows:repeat(5,1fr); width:100%; height:min(53cqh,118cqw); gap:2px; background:var(--page)}
    #keys button {background:var(--tile); border-radius:999px; font-size:18px; min-height:0}
    #keys button:nth-child(-n+3) {background:var(--shade)}
    #keys button.operation {background:var(--ink); color:var(--page); font-size:22px}
    #keys button.equals {background:var(--accent); color:var(--contrast)}
    #keys button.zero {grid-column:span 2}
  `,
  html: '<div id="display"><div id="sum"></div><output>0</output></div><div id="keys"></div>',
  run: function calculator(options, saved, save) {
    const screen = document.querySelector('output')
    const formula = document.querySelector('#sum')
    const initial = {value:'0', total:null, op:'', fresh:false, expression:''}
    const calc = saved || {...initial}
    const ops = {'+':(a,b)=>a+b, '−':(a,b)=>a-b, '×':(a,b)=>a*b, '÷':(a,b)=>a/b}
    function display() {
      screen.textContent = calc.value
      screen.style.fontSize = Math.min(96, 460 / Math.max(1, calc.value.length)) + 'px'
      formula.textContent = calc.expression
    }
    function press(key) {
      if (key === 'AC' || calc.value === 'Error') Object.assign(calc, initial)
      if (/^[0-9.]$/.test(key)) {
        if (calc.fresh) { calc.value = '0'; calc.fresh = false; if (!calc.op) calc.expression = '' }
        if (key === '.' && calc.value.includes('.')) return
        if (calc.value.length < 13) calc.value = calc.value === '0' && key !== '.' ? key : calc.value + key
      } else if (key === '±') calc.value = String(-Number(calc.value))
      else if (key === '%') calc.value = String(Number(calc.value) / 100)
      else if (Object.hasOwn(ops, key) || key === '=') {
        if (calc.op && (!calc.fresh || key === '=')) {
          const result = ops[calc.op](calc.total, Number(calc.value))
          calc.expression = calc.total + ' ' + calc.op + ' ' + calc.value + ' ='
          calc.value = Number.isFinite(result) ? String(Number(result.toFixed(options.decimals))) : 'Error'
        }
        calc.op = key === '=' || calc.value === 'Error' ? '' : key
        calc.total = calc.op ? Number(calc.value) : null
        if (calc.op) calc.expression = calc.value + ' ' + key
        calc.fresh = true
      }
      display()
      save(calc)
    }
    const keys = ['AC','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','=']
    for (const key of keys) {
      const button = document.createElement('button')
      button.className = Object.hasOwn(ops, key) ? 'operation' : key === '0' ? 'zero' : key === '=' ? 'equals' : ''
      button.textContent = key
      button.onclick = () => press(key)
      document.querySelector('#keys').append(button)
    }
    document.addEventListener('keydown', e => {
      const key = ({'/':'÷', '*':'×', '-':'−', Enter:'=', Escape:'AC'})[e.key] || e.key
      if (keys.includes(key)) { e.preventDefault(); press(key) }
    })
    display()
  }
}
