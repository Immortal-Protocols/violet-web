// The standalone web cover has blank scan sheets. Use the title drawn by
// the bundled engine, with the same 360 x 800 coordinates as api.point.
function deadWestTitle() {
  const sheet = document.createElement('canvas')
  sheet.width = 720
  sheet.height = 1600
  const ctx = sheet.getContext('2d')
  let lastFrame, lastState
  return (screen, width, seconds, pressed, best, sound, game, reduced) => {
    const tick = reduced ? 0 : Math.floor(seconds * 16)
    const state = [pressed, best, sound, game.night, game.nightmare].join('/')
    if (tick !== lastFrame || state !== lastState) {
      const api = game.cast.api
      const ptr = api.panel(pressed, tick / 16, best, sound)
      const rgba = new Uint8ClampedArray(api.memory.buffer, ptr, 720 * 1600 * 4)
      ctx.putImageData(new ImageData(rgba, 720, 1600), 0, 0)
      lastFrame = tick
      lastState = state
    }
    const span = Math.min(width, 390)
    screen.fillStyle = '#0b0b0d'
    screen.fillRect(0, 0, width, 800)
    screen.drawImage(sheet, (width - span) / 2, 0, span, 800)
  }
}
