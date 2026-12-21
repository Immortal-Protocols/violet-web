import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const read = path => readFileSync(new URL(path, import.meta.url))
const games = JSON.parse(read('./games.json'))

test('every pinned browser release matches its manifest and includes sound controls', () => {
  for (const [name, {sha256}] of Object.entries(games)) {
    const data = read('./arcade/' + name + '.html')
    assert.equal(createHash('sha256').update(data).digest('hex'), sha256, name)
    assert.ok(data.includes('data-violet-sound='), name)
  }
})

for (const name of ['arrakis', 'arrakis-ink']) {
  test(name + ' starts a vehicle cinematic on the first truck in the phone build', () => {
    const html = read('./arcade/' + name + '.html').toString()
    const binary = Buffer.from(html.match(/AGFzbQ[\w+/]+=*/)[0], 'base64')
    const game = new WebAssembly.Instance(new WebAssembly.Module(binary)).exports
    game.size(360, 800)
    game.boot(1, 0)
    game.advance(.017)
    game.contact(1, 180, 399)
    game.contact(3, 180, 399)
    for (let i = 0; i < 480 && !game.status(27); i++) game.advance(1 / 60)
    assert.equal(game.status(11), 1, 'truck count')
    assert.equal(game.status(27), 2, 'EAT_RIG scene')
    assert.ok(Number.isFinite(game.galleryBearing()))
  })
}

// Exercise the real browser engine with the same data as the phone channel.
import { prepare } from './dead-west/figures.js'
import { session, names } from './dead-west/game.js'

test('Night Prints has both covers, chalk controls and all nine weapons', async t => {
  globalThis.westFile = async kind => {
    assert.equal(kind, 'game')
    return Buffer.from(JSON.stringify({actors:read('./dead-west/actors.wasm').toString('base64')}))
  }
  t.after(() => { delete globalThis.westFile })
  for (const file of ['buttons.webp','ridge.webp','veil.webp']) {
    assert.equal(read('./dead-west/' + file).toString('ascii',8,12),'WEBP')
  }
  assert.notDeepEqual(read('./dead-west/ridge.webp'), read('./dead-west/veil.webp'))
  assert.equal(read('./dead-west/title.png').toString('ascii',1,4),'PNG')
  await prepare()
  const game = session()
  assert.equal(game.mode,'title')
  assert.equal(game.point(180,694,360),1)
  assert.equal(game.point(270,625,360),15)
  game.action(15,17)
  assert.ok(game.nightmare)
  game.action(1,17)
  assert.equal(game.point(180,45,360),4)
  assert.equal(names.length,9)
  for (const slot of names.keys()) {
    game.action(4)
    const x = slot === 8 ? 180 : slot % 2 ? 270 : 90
    const y = slot === 8 ? 675 : 230 + 114 * Math.floor(slot / 2)
    const action = game.point(x,y,360)
    assert.equal(action,20+slot)
    game.action(action)
    assert.equal(game.player.slot,slot)
    assert.equal(game.mode,'play')
  }
  assert.equal(names[8],'ROCKET LAUNCHER')

  await t.test('flamethrower ignites live runners before leaving charred remains', () => {
    const ride = session()
    ride.action(1,17)
    ride.action(27)
    assert.equal(names[ride.player.slot],'FLAMETHROWER')
    let burningFrames = 0
    for (let i = 0; i < 230 && !ride.piles.some(p => p.charred); i++) {
      ride.advance(0,0,360,4)
      if (ride.runners.some(r => !r.dead && r.burn > 0)) burningFrames++
    }
    assert.ok(burningFrames > 5)
    assert.ok(ride.piles.some(p => p.charred))
  })
})
