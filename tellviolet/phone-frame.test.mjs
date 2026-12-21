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

test('the scaled top phone routes a real tap to the visible Ride Out coordinates', () => {
  const listeners = {}
  const events = []
  const frame = {
    contentWindow: { postMessage(data) { events.push(data.westPointer) } },
    parentElement: { getBoundingClientRect: () => ({left: 44, top: 98, width: 306, height: 672}) },
    clientWidth: 360, clientHeight: 800, style: {}, dataset: {},
    addEventListener(type, handle) { listeners[type] = handle }
  }
  const document = {
    documentElement: { hasAttribute: () => false }, currentScript: null,
    querySelectorAll: () => [{ shadowRoot: { querySelector: () => frame } }]
  }
  runInNewContext(script, { document, addEventListener(type, fn) { listeners[type] = fn } })
  listeners.message({source: frame.contentWindow, data: {violetViewport: [240, 533]}})
  const tap = {currentTarget: frame, pointerId: 3, type: 'pointerdown', isPrimary: true,
    clientX: 197, clientY: 665, preventDefault() {}}
  listeners.pointerdown(tap)
  listeners.pointerdown({...tap, isTrusted: true})
  assert.equal(events.length, 1)
  assert.equal(events[0].clientX, 180)
  assert.equal(events[0].clientY, 675)
})
