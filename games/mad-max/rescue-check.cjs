// Replay the mission using only the regular controls and fixed simulation clock.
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
    assert(await page.locator('#run').isHidden())
    await page.locator('#help').tap()
    await page.waitForFunction(() => getComputedStyle(document.getElementById('objective')).opacity === '1')
    assert.equal((await page.locator('#objective').innerText()).toLowerCase(), 'save the chicks')
    assert(
      await page.evaluate(() => {
        md.view(0)
        const star = md.uni.beacon.value
        const height = star.y
        let low = star.z,
          high = star.z
        for (let i = 0; i < 16; i++) {
          for (let j = 0; j < 16; j++) md.advance()
          md.view(16 / 120)
          if (document.getElementById('bearing').hidden === false || Math.abs(star.y - height) > 0.001)
            throw Error('Beacon lost horizon')
          low = Math.min(low, star.z)
          high = Math.max(high, star.z)
        }
        for (let i = 0; i < 190; i++) md.advance()
        if (document.querySelector('#hud[data-objective]')) throw Error('Distance hidden after launch')
        md.pause()
        return md.rescuing && low > 0.1 && high - low > 0.4
      }),
    )
    await page.locator('#garage').tap()
    await page.touchscreen.tap(60, 729)
    const wrongWay = await page.evaluate(() => {
      md.press(-1)
      for (let i = 0; i < 246; i++) md.advance()
      md.lift()
      md.view(0)
      const d = md.mission.remaining
      for (let i = 0; i < 130; i++) md.advance()
      const result = { away: md.mission.remaining > d + 5, edge: !document.getElementById('bearing').hidden }
      md.pause()
      return result
    })
    assert.deepEqual(wrongWay, { away: true, edge: true })
    await page.locator('#garage').tap()
    const result = await page.evaluate(() => {
      const el = (id) => document.getElementById(id)
      const start = md.mission.remaining
      md.press(1)
      let last = 1,
        phase = '',
        gaps = [],
        clear = 0,
        pack = [],
        late = [],
        shown = false
      for (let i = 0; i < 120 * 85 && md.state.mode === 'play'; i++) {
        const r = md.mission
        if (i % 12 === 0) {
          const offset =
            r.remaining > 210 && i < 48 * 120 && i % 780 >= 420 && i % 780 < 492
              ? Math.floor(i / 780) % 2
                ? -0.88
                : 0.88
              : 0
          const delta = r.bearing - md.state.drive
          const error = Math.atan2(Math.sin(delta), Math.cos(delta)) + offset
          const k = Math.abs(error) > 0.144 ? Math.sign(error) : 0
          if (k !== last) {
            if (k) md.press(k)
            else md.lift()
            last = k
          }
        }
        md.advance()
        if (i === 225) {
          md.view(1 / 30)
          shown = md.uni.beacon.value.z > 0.1 && el('bearing').hidden
        }
        if (i === 960) {
          md.pause()
          md.resume()
        }
        if (r.phase !== phase) {
          phase = r.phase
          if (phase === 'chase') {
            if (clear) gaps.push(md.state.time - clear)
            pack.push(r.wave)
          } else if (phase === 'clear') clear = md.state.time
        }
        if (phase === 'clear' && md.police.some((c) => !c.dead && !c.retreat)) late.push(i)
      }
      const time = md.state.time,
        mode = md.state.mode
      if (mode !== 'safe') return { mode, time, pack }
      md.press(-1)
      for (let i = 0; i < 690; i++) {
        md.advance()
        if (i % 24 === 0) md.view(0.2)
      }
      const outcome = {
        mode,
        time,
        start,
        shown,
        pack,
        gaps,
        late,
        final: md.mission.remaining,
        boosts: md.state.stats.boosts,
        title: el('result').textContent,
        alive: md.state.health > 0,
        people: [1, 2].map((i) => md.scene.getObjectByName('Passenger ' + i).visible),
        score: el('best').textContent,
        light: md.uni.beacon.value.z,
      }
      md.press(1)
      outcome.retry = [md.state.mode, md.mission.wave, md.mission.remaining === start, md.state.health]
      md.pause()
      return outcome
    })
    assert.equal(result.mode, 'safe', JSON.stringify(result))
    assert(result.shown && result.alive && result.boosts > 0)
    assert.deepEqual(result.pack, [1, 2, 3])
    assert.equal(result.gaps.length, 2)
    assert(result.gaps.every((seconds) => seconds > 4.7))
    assert.deepEqual(result.late, [])
    assert.deepEqual(result.people, [true, true])
    assert.equal(result.final, 0)
    assert.equal(result.title, 'Both safe')
    assert.equal(result.light, 0)
    assert.equal(result.score, '')
    assert.deepEqual(result.retry, ['play', 0, true, 1])
    await page.locator('#run').tap()
    const endless = await page.evaluate(() => {
      md.begin()
      for (let i = 0; i < 490; i++) md.advance()
      md.view(0)
      return [
        md.rescuing,
        md.mission.wave,
        md.uni.beacon.value.z,
        document.querySelector('#street').textContent,
        parseInt(document.querySelector('#score').textContent) > 50,
      ]
    })
    assert.deepEqual(endless, [false, 0, 0, 'War Rig', true])
    assert.deepEqual(errors, [])
    console.log(
      engine.name(),
      result.time.toFixed(1) + 's',
      result.pack,
      'breaks',
      result.gaps.map((g) => g.toFixed(1)),
      'safe, retry, Endless OK',
    )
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
