// Check the two new trucks, a hit and a clean dodge using only the regular controls and fixed simulation clock.
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const { chromium, webkit } = require('playwright')
async function check(engine) {
  const browser = await engine.launch(
    engine === chromium ? { channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] } : {},
  )
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 380))
    })
    await page.goto(pathToFileURL(resolve('crossfire-test.html')).href + '#capture')
    await page.waitForFunction(() => !!window.md)
    await page.evaluate(() => document.fonts.ready)

    const selected = []
    for (let i = 0; i < 9; i++) {
      selected.push((await page.locator('#vehicle').innerText()).toLowerCase())
      await page.locator('#next').tap()
    }
    assert.deepEqual(selected, [
      'war rig',
      'jawbreaker',
      'bristleback',
      'doof wagon',
      'gigahorse',
      'plymouth rock',
      'nux car',
      'bigfoot',
      'polecat',
    ])
    const results = await page.evaluate(() => {
      const jaw = md.lineup.findIndex(([id]) => id === 'jaw')
      md.select(jaw)
      md.begin()
      let pinned = 100,
        peak = 0,
        airborne = false,
        spin = 0,
        struck = false,
        released = false,
        seen = false,
        tumbled = false
      for (let i = 0; i < 5900 && md.state.mode === 'play'; i++) {
        md.advance()
        const h = md.hero
        if (h.pin) pinned = Math.min(pinned, h.v)
        if (h.strike?.cause === 'trap') struck = true
        if (struck && h.v > 14 && !h.pin) released = true
        if (h.flight) {
          peak = Math.max(peak, h.clearance)
          spin = Math.max(spin, Math.abs(h.rollAir))
          airborne = true
        }
        if (md.traps.parts.some((p) => p.loose && Math.abs(p.roll) > 0.1 && p.vy > 0)) tumbled = true
        if (i % 14 === 0) {
          md.view(14 / 120)
          if (md.scene.getObjectByName('Ridge rider')) throw Error('Unexpected canyon flyover')
          if (md.ravine.walls.length) seen = true
        }
      }
      const { impaled, caught, chrome, refills, salutes } = md.state.stats
      const grounded = airborne && !md.hero.flight && md.hero.clearance === 0
      md.select(jaw)
      md.begin()
      const fresh =
        !md.traps.parts.length &&
        md.hero.fuel === 1 &&
        !md.hero.pin &&
        !md.hero.flight &&
        !md.petrol.pieces.some((p) => p.m.visible)
      for (let i = 0; i < 1100; i++) {
        if (i === 750) md.press(-1)
        if (i === 762) md.lift()
        md.advance()
      }
      return {
        impaled,
        caught,
        chrome,
        refills,
        salutes,
        pinned,
        peak,
        spin,
        grounded,
        struck,
        released,
        tumbled,
        seen,
        fresh,
        dodge: md.state.stats.snags,
        others: md.state.stats.caught,
      }
    })
    console.log(engine.name(), results)
    assert(results.impaled && results.caught && results.chrome && results.refills && results.salutes === 1)
    assert(results.pinned < 2 && results.struck && results.released && results.tumbled)
    assert(results.peak > 1.8 && results.spin > 0.42 && results.grounded && results.seen)
    assert(results.fresh && results.dodge === 0 && results.others > 0)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
;(async () => {
  for (const engine of [chromium, webkit]) await check(engine)
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
