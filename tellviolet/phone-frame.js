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
  if (!page && !gallery) return

  function fit(frame, width, height) {
    if (!Number.isFinite(width) || !Number.isFinite(height) || !frame.clientWidth) return
    if (Math.abs(width - 360) <= 1 && Math.abs(height - 800) <= 1) return
    const scale = frame.clientWidth / width
    if (scale < 0.5 || scale > 5 || Math.abs(frame.clientHeight / scale - height) > 3) return
    frame.style.width = Math.round(360 * scale) + 'px'
    frame.style.height = Math.round(800 * scale) + 'px'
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
