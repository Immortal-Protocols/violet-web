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
