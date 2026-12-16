import { Chess, type Square, type PieceSymbol as Role, type Move, type Color } from '../lib/chess.js'
import type { Man } from './render'
export const colour = (c: Color) => (c === 'w' ? 'White' : 'Black')
export const pieces = (chess: Chess) =>
  chess
    .board()
    .flat()
    .filter((m): m is Man => m !== null)
export function status(c: Chess) {
  if (c.isCheckmate()) return 'Checkmate · ' + (c.turn() === 'w' ? 'Black' : 'White') + ' wins'
  if (c.isStalemate()) return 'Draw · Stalemate'
  if (c.isInsufficientMaterial()) return 'Draw · Insufficient material'
  if (c.isThreefoldRepetition()) return 'Draw · Repetition'
  if (c.isDrawByFiftyMoves()) return 'Draw · Fifty moves'
  return colour(c.turn()) + (c.isCheck() ? ' in check' : ' to move')
}
// Small deterministic two-ply opponent. Move.after is a disposable search position.
// Live history is owned exclusively by Match.
const values = { p: 100, n: 315, b: 330, r: 510, q: 935, k: 0 }
function score(m: Move) {
  const center = 7 - Math.abs(+m.to[1] - 4.5) - Math.abs(m.to.charCodeAt(0) - 100.5)
  return (
    (m.captured ? values[m.captured] : 0) +
    (m.promotion ? values[m.promotion] - 100 : 0) +
    (m.isKingsideCastle() || m.isQueensideCastle() ? 55 : 0) +
    (m.san.includes('#') ? 100000 : m.san.includes('+') ? 24 : 0) +
    (m.piece === 'n' || m.piece === 'b'
      ? center * 4
      : m.piece === 'p'
        ? center * 3
        : m.piece === 'k'
          ? -center
          : 0)
  )
}
export function chooseMove(c: Chess) {
  const legal = c.moves({ verbose: true })
  let best = -Infinity,
    choice = legal[0]
  for (const m of legal) {
    const next = new Chess(m.after)
    let value = score(m)
    const answers = next.moves({ verbose: true })
    if (answers.length === 0 && !next.isCheck()) value = 0
    if (answers.length) value -= Math.max(...answers.map(score))
    if (value > best) {
      best = value
      choice = m
    }
  }
  return choice
}
export class Match {
  board: Chess
  roster: Man[] = []
  engine: Color | null = null
  history: Move[] = []
  state = ''
  over = false
  check?: Square
  constructor(fen?: string, engine: Color | null = null) {
    this.board = new Chess(fen)
    this.engine = engine
    this.refresh()
  }
  refresh() {
    this.roster = pieces(this.board)
    this.state = status(this.board)
    this.over = this.board.isGameOver()
    this.check = this.board.isCheck()
      ? this.roster.find((m) => m.color === this.board.turn() && m.type === 'k')?.square
      : undefined
  }
  get cpu() {
    return !this.over && this.board.turn() === this.engine
  }
  legal(s: Square) {
    return this.over ? [] : this.board.moves({ square: s, verbose: true })
  }
  commit(m: Move) {
    if (this.over || this.board.fen() !== m.before) throw Error('Stale move')
    this.history.push(this.board.move({ from: m.from, to: m.to, promotion: m.promotion as Role }))
    this.refresh()
  }
  undo() {
    if (!this.history.length) return
    do {
      this.board.undo()
      this.history.pop()
    } while (this.engine === this.board.turn() && this.history.length)
    this.refresh()
  }
}
