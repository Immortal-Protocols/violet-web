// With playwright-core available, run against npm run preview:
// node tools/mac-explorer.cjs http://127.0.0.1:4420/download/
// Set WEBKIT=1 to use an installed Playwright WebKit browser instead of Chrome.
const { chromium, webkit } = require('playwright-core')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')

// MacGames, Violet Agent 1.4.12 (31), source 0b23070dde723306ecc7a61859d184f710fab2d7
const games = {
  madmax: ['madmax', '9bb6bfebbbaa90269aad28dfc2db2c02781328185142892188698bb425c41adb'],
  mulholland: ['drive-mac', 'e4c143c1ded42c6ceaae6941561121e24e8cc5823329e581ec93ab8c564be12f'],
  roadkill: ['hop', '7ff77f956e53f1e94477a311cbc0a262f4e6b131db6198a75994b6a9bafeef86']
}

async function exercise(browser, width) {
  const page = await browser.newPage({
    viewport: {width, height: 900}, reducedMotion: 'reduce',
    isMobile: width < 600, hasTouch: width < 600
  })
  page.setDefaultTimeout(10000)
  const failures = []
  page.on('pageerror', error => failures.push(error.message))
  page.on('response', r => {
    if (r.status() >= 400 && r.url().startsWith(page.url())) failures.push(r.url())
  })
  await page.goto(process.argv[2] || 'http://127.0.0.1:4420/download/')
  const mac = page.frameLocator('#explore iframe')
  const click = action => mac.locator('[data-action="' + action + '"]:visible').first().click()
  const navigate = async action => {
    if (await mac.locator('nav').isHidden()) await click('sidebar')
    await click(action)
  }
  const send = () => mac.locator('.send').click()
  await page.locator('.zoom').click()
  await click('samples')
  await click('fill:sketch')
  await send()
  await click('mod:sketch')
  await click('use:sketch')
  await send()
  await click('view')
  const phone = mac.frameLocator('#screen iframe:not([hidden])')
  await phone.locator('.os-app[data-app=sketch]').waitFor()
  await click('toggle')
  await phone.locator('.vs-paper canvas').waitFor()
  await click(width < 600 ? 'close' : 'size')
  await click('your')
  assert.equal(await mac.locator('.card').count(), 2)
  assert.equal(await mac.locator('.card img').first().getAttribute('src'), 'art/sketch-mod.webp')
  await navigate('games')
  for (const [id, [filename, hash]] of Object.entries(games)) {
    const url = new URL('demos/' + filename + '.html', page.url()).href
    const response = page.waitForResponse(url)
    await click('play:' + id)
    assert.equal(createHash('sha256').update(await (await response).body()).digest('hex'), hash)
    await mac.frameLocator('#player-body iframe').locator('canvas').first().waitFor({state: 'attached'})
    await click('stop-game')
  }
  await navigate('settings')
  await click('appearance:Light')
  await click('ground:mist')
  assert.equal(await mac.locator('html').evaluate(el => el.style.getPropertyValue('--bg')), '#dde9ec')
  await click('reset')
  await click('clear')
  const ask = async text => {
    await mac.locator('textarea').fill(text)
    await send()
    await mac.locator('[data-action=view]').waitFor()
  }
  const show = async () => {
    if (await mac.locator('aside').isHidden()) await click('view')
  }
  const back = async () => {
    if (width < 600) await click('close')
  }
  await ask('Build a 20 minute focus timer with 5 minute breaks')
  await show()
  assert.equal(await phone.locator('#time').innerText(), '20:00')
  await phone.locator('#play').click()
  assert.equal(await phone.locator('#play').innerText(), 'PAUSE')
  await phone.locator('#play').click()
  await back()
  await ask('Make it 40 minutes with a 10 minute break')
  await show()
  assert.equal(await phone.locator('#time').innerText(), '40:00')
  assert.match(await phone.locator('#details').innerText(), /10 REST/)
  await back()
  await click('versions')
  await click('revision:0')
  await show()
  await click('home')
  await mac.locator('.launcher [data-action="reopen:1"]').click()
  assert.match(await phone.locator('#time').innerText(), /^(19:|20:00)/)
  await click(width < 600 ? 'close' : 'size')
  await mac.locator('.source summary').click()
  assert.match(await mac.locator('.source code').innerText(), /"minutes":20/)
  await navigate('new')
  await ask('Make a notes app with a note called Hello')
  await show()
  await phone.locator('.entry').click()
  await phone.locator('textarea').fill('My note\nRemember me')
  await phone.locator('#back').click()
  await back()
  await ask('Use larger text')
  await show()
  assert.match(await phone.locator('.entry').innerText(), /Remember me/)
  await back()
  await navigate('new')
  await ask('Make a calculator with 2 decimal places')
  await show()
  for (const name of ['1','÷','3','=']) await phone.getByRole('button',{name,exact:true}).click()
  assert.equal(await phone.locator('output').innerText(), '0.33')
  await back()
  await page.reload()
  await page.locator('.zoom').click()
  await navigate('apps')
  await click('your')
  assert.equal(await mac.locator('.card').count(), 3)
  await click('reopen:2')
  assert.match(await phone.locator('.entry').innerText(), /Remember me/)
  await click(width < 600 ? 'close' : 'size')
  await navigate('settings')
  await click('reset')
  await click('clear')

  await mac.locator('textarea').waitFor()
  await page.locator('.zoom').click()
  await page.locator('[data-mode=watch]').click()
  await page.locator('.deck video').waitFor()
  const slide = page.frameLocator('.walkthrough iframe')
  const inDemo = slide.frameLocator('#screen iframe:not([hidden])')
  const showDemo = async id => {
    await page.locator('.dots button').nth(id).click()
    await slide.locator('#content > *').first().waitFor()
    assert.equal(await page.locator('.walkthrough iframe').count(), 1)
  }
  // Chrome's automation reports unscaled offsets for nested frames. Hit the
  // visible centres through the same transforms a visitor sees.
  async function press(control, phone = false) {
    const windowFrame = page.locator('.walkthrough iframe')
    await windowFrame.evaluate(f => f.scrollIntoView({block:'center',behavior:'instant'}))
    const point = await control.evaluate(el => {
      const r = el.getBoundingClientRect()
      return {x:r.left+r.width/2,y:r.top+r.height/2}
    })
    const frames = phone ? [slide.locator('#screen iframe:visible'),windowFrame] : [windowFrame]
    for (const frame of frames) {
      const rect = await frame.evaluate(el => {
        const r = el.getBoundingClientRect()
        return {left:r.left,top:r.top,sx:r.width/el.offsetWidth,sy:r.height/el.offsetHeight}
      })
      point.x = rect.left + point.x * rect.sx
      point.y = rect.top + point.y * rect.sy
    }
    if (width < 600) await page.touchscreen.tap(point.x,point.y)
    else await page.mouse.click(point.x,point.y)
  }
  const tap = action => press(slide.locator('[data-action="' + action + '"]:visible').first())
  await showDemo(1)
  const paper = inDemo.locator('.vs-paper canvas')
  await paper.waitFor()
  const strokes = async () => createHash('sha256').update(await paper.evaluate(c => c.toDataURL())).digest('hex')
  const smile = await strokes()
  await press(inDemo.locator('[data-undo]'), true)
  assert.notEqual(await strokes(), smile)
  await press(inDemo.locator('[data-redo]'), true)
  assert.equal(await strokes(), smile)
  await tap('view')
  await slide.locator('#window.max').waitFor()
  await tap('size')
  await showDemo(2)
  await inDemo.locator('.os-app[data-app=synth]').waitFor()
  await tap('toggle')
  await inDemo.locator('.vsyn').waitFor()
  assert.match(await slide.locator('#screen iframe:visible').getAttribute('src'), /synth\.html/)
  await tap('toggle')
  await inDemo.locator('.os-app[data-app=synth]').waitFor()
  await page.locator('.replay-flow').click()
  await inDemo.locator('.os-app[data-app=synth]').waitFor()
  await showDemo(3)
  await slide.locator('.featured').waitFor()
  assert.equal(await slide.locator('.featured .art img').count(), 1)
  const fits = await slide.locator('.grid').evaluate(grid => {
    const first = grid.firstElementChild.getBoundingClientRect()
    const row = [...grid.children].map(card => card.getBoundingClientRect()).filter(r => r.y === first.y)
    return row.length >= 3 && row.every((r,i) => r.bottom <= innerHeight && (!i || r.left - row[i-1].right >= 10))
  })
  assert(fits, 'The first row should fit inside the demo window')
  await tap('detail:pluck')
  await slide.locator('#sheet .detail-art').waitFor()
  await tap('dismiss')
  await tap('open:pluck')
  await inDemo.locator('[data-native-ready]').waitFor()
  await page.locator('[data-mode=explore]').click()
  assert.equal(await page.locator('.walkthrough iframe').count(), 0)
  await navigate('apps')
  await click('your')
  assert.equal(await mac.locator('.card').count(), 0, 'Watching a demo must not add Explore projects')
  assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth))
  assert.deepEqual(failures, [])
  await page.close()
  console.log('Mac explorer passed at ' + width + 'px')
}

async function main() {
  const browser = await (process.env.WEBKIT ? webkit.launch() : chromium.launch({channel: 'chrome'}))
  try {
    for (const width of [1440, 390]) await exercise(browser, width)
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
