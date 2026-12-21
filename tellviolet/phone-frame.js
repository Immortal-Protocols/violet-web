// Chromium device emulation can give a sandboxed document a different
// viewport from its frame. Measure both sides instead of assuming a DPR.
(() => {
  const gallery = document.documentElement.hasAttribute('data-violet-app-shell-dec17')
  const page = !document.currentScript?.hasAttribute('data-phone-viewport')
  let lastSize
  function report() {
    const size = innerWidth + 'x' + innerHeight
    if (size === lastSize) return
    lastSize = size
    parent.postMessage({violetViewport: [innerWidth, innerHeight]}, '*')
  }
  if (!page) {
    addEventListener('resize', report)
    addEventListener('load', report)
    report()
  }
  const inputs = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']
  if (!page && !gallery) {
    // A scaled phone can receive a tap on its outer iframe instead of the
    // game. Only forward those gestures to the active Dead West canvas.
    let target
    addEventListener('message', event => {
      const data = event.data?.westPointer
      if (event.source !== parent || !data || !inputs.includes(data.type)) return
      if (data.type === 'pointerdown') {
        const hit = document.elementFromPoint(data.clientX, data.clientY)
        target = hit?.matches('.high-moon canvas') ? hit : null
      }
      if (!target) return
      target.dispatchEvent(new PointerEvent(data.type, { ...data, isPrimary: true, bubbles: true, cancelable: true }))
      if (data.type === 'pointerup' || data.type === 'pointercancel') target = null
    })
    return
  }

  function forward(event) {
    if (!event.isTrusted || !event.isPrimary) return
    if (event.type === 'pointerdown') event.preventDefault()
    const frame = event.currentTarget
    const rect = frame.parentElement.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const {type, pointerType, pointerId, button, buttons} = event
    frame.contentWindow?.postMessage({westPointer: {
      type, pointerType, pointerId, button, buttons,
      clientX: (event.clientX - rect.left) * 360 / rect.width,
      clientY: (event.clientY - rect.top) * 800 / rect.height
    }}, '*')
  }

  function fit(frame, width, height) {
    if (!Number.isFinite(width) || !Number.isFinite(height) || !frame.clientWidth) return
    if (Math.abs(width - 360) <= 1 && Math.abs(height - 800) <= 1) return
    const scale = frame.clientWidth / width
    if (scale < 0.5 || scale > 5 || Math.abs(frame.clientHeight / scale - height) > 3) return
    frame.style.width = Math.round(360 * scale) + 'px'
    frame.style.height = Math.round(800 * scale) + 'px'
    if (page && frame.addEventListener) {
      for (const type of inputs) frame.addEventListener(type, forward)
    }
    frame.dataset.viewportAdjusted = ''
  }
  addEventListener('message', event => {
    const size = event.data?.violetViewport
    if (!Array.isArray(size) || !event.source) return
    const frames = gallery ? document.querySelectorAll('iframe') :
      Array.from(document.querySelectorAll('violet-hero'), host =>
        host.shadowRoot?.querySelector('.grip-display iframe'))
    for (const frame of frames) {
      if (frame?.contentWindow === event.source) fit(frame, size[0], size[1])
    }
  })
})()
