import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const script = readFileSync(new URL('./phone-frame.js', import.meta.url), 'utf8')

test('fit only the reporting phone when its internal viewport is scaled', () => {
  const frame = { contentWindow: {}, clientWidth: 360, clientHeight: 800, style: {}, dataset: {} }
  const document = {
    documentElement: { hasAttribute: () => false },
    currentScript: null,
    querySelectorAll: () => [{ shadowRoot: { querySelector: () => frame } }]
  }
  let receive
  runInNewContext(script, { document, addEventListener(type, fn) { if (type === 'message') receive = fn } })
  const report = (width, height, source = frame.contentWindow) =>
    receive({ source, data: { violetViewport: [width, height] } })
  report(360, 800)
  report(240, 533, {})
  report(240, 800)
  assert.deepEqual(frame.style, {})
  report(240, 533)
  assert.deepEqual(frame.style, { width: '540px', height: '1200px' })
  frame.clientWidth = 540
  frame.clientHeight = 1200
  report(360, 800)
  assert.equal(frame.style.width, '540px')
  report(540, 1200)
  assert.equal(frame.style.width, '360px')
})
