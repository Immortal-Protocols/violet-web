import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const adapter = readFileSync(new URL('./game-audio.js', import.meta.url), 'utf8')

test('only active gameplay reaches the browser output', () => {
  const speakers = {}
  class Context {
    state = 'suspended'
    get destination() { return speakers }
    createGain() {
      return { context: this, gain: {}, connect(node) { assert.equal(node, speakers) } }
    }
    async resume() { this.state = 'running' }
  }
  const handlers = {}
  const addEventListener = (type, fn) => { handlers[type] = fn }
  const frame = {
    window: { AudioContext: Context }, document: { hidden: false, addEventListener },
    parent: {}, manual: false, visible: true, addEventListener
  }
  runInNewContext(adapter, frame)
  const audio = new frame.window.AudioContext()
  const output = audio.destination.gain
  handlers.pointerdown({ isTrusted: false })
  assert.equal(output.value, 0)
  assert.equal(audio.state, 'suspended')
  frame.manual = true
  handlers.pointerdown({ isTrusted: true })
  assert.equal(audio.state, 'running')
  assert.equal(output.value, 1)
  frame.visible = false
  handlers.message({ source: frame.parent, data: { show: false } })
  assert.equal(output.value, 0)
  frame.document.hidden = true
  frame.visible = true
  handlers.message({ source: frame.parent, data: { show: true } })
  assert.equal(output.value, 0)
  frame.document.hidden = false
  handlers.visibilitychange()
  assert.equal(output.value, 1)
  assert.equal(new frame.window.AudioContext().destination.gain.value, 1)
})
