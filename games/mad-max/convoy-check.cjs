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

    const results = await page.evaluate(() => {
      md.select(30)
      const heavy = md.hero.id
      md.select(31)
      md.begin()
      const onScreen = new Set()
      let snared = false,
        free = false,
        tumble = false,
        vision = 0
      for (let i = 0; i < 4400 && md.state.mode === 'play'; i++) {
        md.advance()
        if (md.hero.snared > 0) snared = true
        if (snared && md.hero.snared <= 0) free = true
        if (md.traps.parts.some((p) => p.loose && p.vy > 0 && Math.abs(p.roll) > 0.12)) tumble = true
        if (i % 8 !== 0) continue
        md.view(8 / 120)
        const rider = md.scene.getObjectByName('Ridge rider')
        if (rider && rider.position.y > 7) {
          const q = rider.position.clone().project(md.camera)
          if (Math.abs(q.x) < 0.87 && Math.abs(q.y) < 0.94 && Math.abs(q.z) < 1) {
            onScreen.add(md.state.stats.crossings)
            vision = Math.max(vision, md.uni.gale.value)
          }
        }
      }
      const { snags, caught, chrome, crossings } = md.state.stats
      const light = md.hero.id
      md.select(31)
      md.begin()
      const clear = md.traps.parts.length === 0 && !md.hero.snared
      for (let i = 0; i < 1100; i++) {
        if (i === 750) md.press(-1)
        if (i === 762) md.lift()
        md.advance()
      }
      return {
        heavy,
        light,
        snags,
        caught,
        chrome,
        crossings,
        visible: onScreen.size,
        vision,
        snared,
        free,
        tumble,
        clear,
        dodge: md.state.stats.snags,
        others: md.state.stats.caught,
      }
    })
    console.log(engine.name(), results)
    assert.equal(results.heavy, 'bristle')
    assert.equal(results.light, 'jaw')
    assert(results.snags > 0 && results.caught > 0 && results.chrome > 0)
    assert(results.snared && results.free && results.tumble && results.clear)
    assert(results.crossings === 2 && results.visible === 2 && results.vision < 0.36)
    assert(results.dodge === 0 && results.others > 0)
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
