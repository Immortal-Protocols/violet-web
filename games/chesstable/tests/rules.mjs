// Dependency checks. Run with node --test tests/rules.mjs, offline.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from '../lib/chess.js'

const snapshot = (c) => [c.fen(), c.turn(), c.history(), c.isCheck(), c.isGameOver()]

// Check the full line forward and then undo every ply, including FEN flags,
// move counters, repetition-dependent game state and the notation history.
function exercise(line, verify, fen) {
  const c = new Chess(fen)
  const saved = []
  const moves = line.map((input) => {
    assert.equal(c.isGameOver(), false)
    saved.push(snapshot(c))
    const move = c.move(input, { strict: true })
    if (typeof input === 'string') assert.equal(move.san, input)
    assert.equal(c.fen(), move.after)
    return move
  })
  assert.deepEqual(
    c.history(),
    moves.map((m) => m.san),
  )
  verify(c, moves)
  while (saved.length) {
    assert.equal(c.undo().lan, moves.pop().lan)
    assert.deepEqual(snapshot(c), saved.pop())
  }
  assert.equal(c.undo(), null)
}

test('Scandinavian opening and both captures on d5', () => {
  exercise(['e4', 'd5', 'exd5', 'Qxd5'], (c, moves) => {
    assert.deepEqual(
      moves.map((m) => m.captured),
      [undefined, undefined, 'p', 'p'],
    )
    assert.deepEqual(
      moves.map((m) => m.lan),
      ['e2e4', 'd7d5', 'e4d5', 'd8d5'],
    )
    assert.equal(c.fen(), 'rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3')
  })
})

test('Knight encounter in traffic', () => {
  exercise(['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Nd5', 'Nxd5'], (c, moves) => {
    assert.equal(moves.at(-1).lan, 'f6d5')
    assert.equal(moves.at(-1).captured, 'n')
    assert.equal(c.fen(), 'r1bqkb1r/pppp1ppp/2n5/3np3/4P3/5N2/PPPP1PPP/R1BQKB1R w KQkq - 0 5')
  })
})

test('Castling on either wing for either side, including a forbidden crossing', () => {
  for (const [side, rank] of [
    ['w', 1],
    ['b', 8],
  ]) {
    for (const [san, king, rook, origin] of [
      ['O-O', 'g', 'f', 'h'],
      ['O-O-O', 'c', 'd', 'a'],
    ]) {
      exercise(
        [san],
        (c) => {
          assert.deepEqual(c.get(king + rank), { type: 'k', color: side })
          assert.deepEqual(c.get(rook + rank), { type: 'r', color: side })
          assert.equal(c.get('e' + rank), undefined)
          assert.equal(c.get(origin + rank), undefined)
        },
        'r3k2r/8/8/8/8/8/8/R3K2R ' + side + ' KQkq - 0 1',
      )
    }
  }
  const c = new Chess('4k3/8/8/8/8/8/5r2/4K2R w K - 0 1')
  assert.ok(!c.moves().includes('O-O'))
  assert.throws(() => c.move({ from: 'e1', to: 'g1' }))
})

test('En passant removes the bypassed pawn and expires if deferred', () => {
  const start = ['e4', 'a6', 'e5', 'd5']
  exercise([...start, 'exd6'], (c, moves) => {
    const ep = moves.at(-1)
    assert.ok(ep.isEnPassant())
    assert.equal(ep.captured, 'p')
    assert.equal(c.get('d5'), undefined)
    assert.deepEqual(c.get('d6'), { type: 'p', color: 'w' })
  })
  exercise([...start, 'h3', 'h6'], (c) => assert.ok(!c.moves().includes('exd6')))
})

test('All four promotion choices, with and without a capture', () => {
  for (const promotion of ['q', 'r', 'b', 'n']) {
    for (const to of ['a8', 'b8']) {
      exercise(
        [{ from: 'a7', to, promotion }],
        (c, [m]) => {
          assert.equal(m.captured, to === 'b8' ? 'r' : undefined)
          assert.ok(m.isPromotion())
          assert.deepEqual(c.get(to), { type: promotion, color: 'w' })
        },
        '1r5k/P7/8/8/8/8/8/K7 w - - 0 1',
      )
    }
  }
})

test('Check restricts replies. Mate leaves both kings in place', () => {
  exercise(['e4', 'd5', 'Bb5+'], (c) => {
    assert.ok(c.isCheck() && !c.isGameOver())
    assert.throws(() => c.move('h6'))
  })
  exercise(['f3', 'e5', 'g4', 'Qh4#'], (c) => {
    assert.ok(c.isCheckmate() && c.isGameOver() && !c.isDraw())
    assert.equal(c.get('e1').type, 'k')
    assert.equal(c.get('e8').type, 'k')
    assert.deepEqual(c.moves(), [])
  })
})

test('Stalemate, insufficient material, fifty moves and repetition', () => {
  const draw = (method) => (c) => assert.ok(c[method]() && c.isDraw() && c.isGameOver() && !c.isCheckmate())
  exercise(['Qg6'], draw('isStalemate'), '7k/5K2/8/6Q1/8/8/8/8 w - - 0 1')
  exercise(['Kxb1'], draw('isInsufficientMaterial'), '7k/8/8/8/8/8/8/Kr6 w - - 0 1')
  exercise(['Rc3'], draw('isDrawByFiftyMoves'), '7k/8/8/8/8/8/2R5/K7 w - - 99 50')
  const repeat = ['Nf3', 'Nf6', 'Ng1', 'Ng8']
  exercise([...repeat, ...repeat], draw('isThreefoldRepetition'))
})
