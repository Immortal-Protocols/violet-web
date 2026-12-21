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

// The homepage ships the engine used by both phones. Exercise its actual
// title and rack hit map when reviewing against the static site snapshot.
if (process.env.SITE) {
  test('Dead West keeps the homepage engine and its eight-gun menu', () => {
    assert.equal(games.highmoon, undefined)
    const base = process.env.SITE + '/violet-site/three-ph/hero2/'
    const data = readFileSync(base + 'dead-west-fbb8f921c76dea2a.wasm')
    const game = new WebAssembly.Instance(new WebAssembly.Module(data)).exports
    game.begin(17)
    assert.equal(game.point(180, 675), 1, 'Ride Out')
    game.command(1, 17)
    assert.equal(game.point(180, 45), 4, 'Change')
    game.command(4, 17)
    for (let slot = 0; slot < 8; slot++) {
      const x = slot % 2 ? 270 : 90
      const y = 230 + 114 * Math.floor(slot / 2)
      assert.equal(game.point(x, y), 20 + slot)
    }
    game.command(21, 17)
    assert.equal(game.point(325, 45), 2, 'selecting a gun returns to play')
  })
}
