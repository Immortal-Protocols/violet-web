import test from 'node:test'
import assert from 'node:assert/strict'
import { bundle } from '../build.mjs'
import { readFileSync } from 'node:fs'
import { Chess } from '../lib/chess.js'
const { Game } = eval(bundle('src/game.ts'))
const { foot, square, depth, xAt } = eval(bundle('src/board.ts'))
const { roles } = eval(bundle('art/cast.ts'))
const { scripts } = eval(bundle('art/scenes.ts'))
const { fps } = eval(bundle('src/timeline.ts'))
const read = (g) => [
  g.match.board.fen(),
  g.match.board.turn(),
  g.match.board.history(),
  g.match.history.map((m) => m.san),
  g.match.state,
]
const click = (g, id) => {
  g.draw()
  const b = g.buttons.find((b) => b.id === id && !b.off)
  assert.ok(b, 'Expected live control ' + id)
  g.pointer(b.x + Math.floor(b.w / 2), b.y + Math.floor(b.h / 2), true)
}
function finish(g, how) {
  assert.ok(g.live)
  if (how === 'skip') {
    g.tick(100)
    g.skip()
  } else {
    const len = g.live.scene.frames.length
    if (how === 'fast') g.key('f')
    let count = 0
    while (g.live) {
      g.tick(1000 / fps)
      assert.ok(++count <= len)
    }
    assert.equal(count, Math.ceil(len / (how === 'fast' ? 5 : 1)))
    if (how === 'fast') g.key('f')
  }
}
function play(g, san, how) {
  const m = g.match.board.moves({ verbose: true }).find((m) => m.san === san)
  assert.ok(m, 'Expected legal move ' + san)
  g.select(m.from)
  g.select(m.to)
  if (m.promotion) click(g, 'promote' + m.promotion)
  assert.equal(g.live?.move.san, san)
  finish(g, how)
}
const opening = ['e4', 'd5', 'exd5', 'Qxd5']
const line = ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Nd5', 'Nxd5']
test('Both full lines at 1x, 5x and skip agree after every ply and undo', () => {
  for (const moves of [opening, line]) {
    let baseline
    for (const how of ['normal', 'fast', 'skip']) {
      const g = new Game(),
        saved = [read(g)]
      for (const san of moves) {
        play(g, san, how)
        saved.push(read(g))
      }
      if (baseline) assert.deepEqual(saved, baseline)
      else baseline = saved.slice()
      saved.pop()
      while (saved.length) {
        g.undo()
        assert.deepEqual(read(g), saved.pop())
      }
    }
  }
})
test('En passant, castling, promotion, check, mate and draws through the game controller', () => {
  for (const [fen, line, end] of [
    [undefined, ['e4', 'a6', 'e5', 'd5', 'exd6']],
    ['r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', ['O-O', 'O-O-O']],
    ...['Q', 'R', 'N', 'B'].map((r) => [
      '1r5k/P7/8/8/8/8/8/K7 w - - 0 1',
      ['axb8=' + r + ('QR'.includes(r) ? '+' : '')],
    ]),
    [undefined, ['e4', 'd5', 'Bb5+'], 'Black in check'],
    [undefined, ['f3', 'e5', 'g4', 'Qh4#'], 'Checkmate · Black wins'],
    ['7k/5K2/8/6Q1/8/8/8/8 w - - 0 1', ['Qg6'], 'Draw · Stalemate'],
    ['7k/8/8/8/8/8/8/Kr6 w - - 0 1', ['Kxb1'], 'Draw · Insufficient material'],
    ['7k/8/8/8/8/8/2R5/K7 w - - 99 50', ['Rc3'], 'Draw · Fifty moves'],
    [undefined, ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8'], 'Draw · Repetition'],
  ]) {
    const g = new Game(),
      c = new Chess(fen)
    g.reset(null, fen)
    const start = read(g)
    for (const san of line) {
      c.move(san)
      play(g, san, 'normal')
      assert.equal(c.fen(), g.match.board.fen())
      assert.deepEqual(c.history(), g.match.board.history())
      g.draw()
    }
    if (end) assert.equal(g.match.state, end)
    if (c.isGameOver()) {
      assert.ok(g.blocked)
      assert.equal(g.match.legal('e2').length, 0)
    }
    line.forEach(() => g.undo())
    assert.deepEqual(read(g), start)
  }
})
test('Every opening piece has a body and an exposed square target', () => {
  const g = new Game()
  g.draw()
  for (const m of g.match.roster) {
    const { x, y } = foot(m.square)
    assert.equal(g.resolve(x, y - 19), m.square)
    const dx = x < 288 ? 18 : -18
    assert.equal(g.resolve(x + dx, y), m.square)
  }
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const y = Math.round((depth[r] + depth[r + 1]) / 2)
      assert.equal(g.resolve(xAt(f + 0.5, y), y, true), square(f, r))
    }
})
test('30 unique scripts, both colours, single-step, skip, replay and a suspended live game', () => {
  assert.equal(Object.keys(scripts).length, 30)
  assert.equal(new Set(Object.values(scripts).map((s) => s.title)).size, 30)
  const g = new Game()
  play(g, 'e4', 'skip')
  play(g, 'd5', 'skip')
  g.select('e4')
  g.select('d5')
  g.tick(550)
  const save = read(g),
    frame = g.live.frame
  for (const attacker of roles)
    for (const defender of roles.slice(0, 5))
      for (const side of ['w', 'b']) {
        Object.assign(g, { attacker, defender, side })
        g.encounter()
        const f = g.demo.scene.frames
        const phases = new Set(f.map((i) => i.phase))
        for (const name of [
          'Approach',
          'Recognition',
          'Anticipation',
          'Action',
          'Reaction',
          'Exit',
          'Recovery',
        ])
          assert.ok(phases.has(name), name)
        assert.equal(f[0].actors.length, 2)
        assert.equal(f.at(-1).actors.length, 1)
        assert.equal(f.at(-1).actors[0].type, attacker)
        assert.equal(f.at(-1).actors[0].color, side)
        g.key(' ')
        g.tick(300)
        assert.equal(g.demo.frame, 0)
        g.key('arrowright')
        assert.equal(g.demo.frame, 1)
        g.scrub(Math.floor(f.length / 2))
        const image = g.draw()
        assert.ok(!image.data.includes(2))
        assert.equal(image.w, 576)
        assert.equal(image.h, 348)
        g.skip()
        assert.equal(g.demo.frame, f.length - 1)
        g.key('r')
        assert.equal(g.demo.frame, 0)
        g.closeDemo()
        assert.deepEqual(read(g), save)
        assert.equal(g.live.frame, frame)
      }
  g.skip()
  assert.deepEqual(g.match.board.history(), opening.slice(0, 3))
})
test('Pawns keep a foot planted during their walks', () => {
  const g = new Game()
  for (const san of opening.slice(0, 2)) {
    const m = g.match.board.moves({ verbose: true }).find((x) => x.san === san)
    g.start(m)
    let last
    for (const f of g.live.scene.frames.filter((x) => x.phase === 'Approach')) {
      const a = f.actors.at(-1),
        p = a.pose.feet
      const feet = [
        [a.x + p[0], a.y + p[1]],
        [a.x + p[2], a.y + p[3]],
      ]
      if (last) assert.ok(feet.some(([x, y], i) => last[i][0] === x && last[i][1] === y))
      last = feet
    }
    g.skip()
  }
})
test('Computer plays either side legally and undo returns to the human decision', () => {
  for (const engine of ['w', 'b']) {
    const g = new Game()
    g.reset(engine)
    if (engine === 'w') {
      g.tick(600)
      g.skip()
    }
    const start = read(g)
    play(g, g.match.board.moves()[0], 'skip')
    g.tick(600)
    assert.ok(g.live)
    assert.equal(g.live.move.color, engine)
    g.skip()
    assert.equal(g.match.cpu, false)
    g.undo()
    assert.deepEqual(read(g), start)
  }
})
test('Packaged offline game matches the editable source', () => {
  const html = readFileSync(new URL('../Play.html', import.meta.url), 'utf8')
  assert.ok(html.includes(bundle('src/main.ts')))
  assert.ok(html.includes("connect-src 'none'"))
  assert.doesNotMatch(html, /<script[^>]+src=/)
})
