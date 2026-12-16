import { type Color, type Move, type Square, type PieceSymbol as Role } from '../lib/chess.js'
import { type Scene, fromMove, preview, fps } from './timeline'
import { Match, chooseMove } from './chess'
import { type Cue } from './sound'
import { tileAt, file, row, square } from './board'
import { W } from './pixels'
import { view } from './ui'
export type Menu = 'new' | 'moves' | 'help' | 'promo' | 'attacker' | 'defender' | 'side'
export type Button = {
  id: string
  label: string
  x: number
  y: number
  w: number
  h: number
  fn: () => void
  off: boolean
}
type Playback = { scene: Scene; frame: number; paused: boolean; clock: number; move?: Move }
const play = (scene: Scene, move?: Move): Playback => ({ scene, frame: 0, paused: false, clock: 0, move })
export class Game {
  match = new Match()
  live?: Playback
  demo?: Playback
  attacker: Role = 'p'
  defender: Role = 'p'
  side: Color = 'w'
  menu?: Menu
  page = 0
  hits = new Map<number, Square>()
  selected?: Square
  legal: Move[] = []
  choices: Move[] = []
  hover?: Square
  hot = ''
  buttons: Button[] = []
  fast = false
  muted = false
  cpuTime = 0
  invalid = 0
  keyCursor: Square = 'e2'
  pendingDraw = true
  constructor(public cue: (id: Cue) => void = () => {}) {}
  get playback() {
    return this.demo || this.live
  }
  get blocked() {
    return !!(this.live || this.demo || this.match.over || this.match.cpu)
  }
  sound(id: Cue) {
    if (!this.muted) this.cue(id)
  }
  reset(engine: Color | null, fen?: string) {
    this.match = new Match(fen, engine)
    this.cpuTime = 0
    this.live = this.demo = undefined
    this.clear()
    this.hits.clear()
  }
  clear() {
    this.menu = undefined
    this.selected = this.hover = undefined
    this.legal = []
    this.choices = []
    this.invalid = 0
    this.hot = ''
    this.pendingDraw = true
  }
  toggle(k: Menu) {
    this.menu = this.menu === k ? undefined : k
    this.page = Math.max(0, Math.ceil(this.match.history.length / 24) - 1)
    this.hot = ''
    this.hover = undefined
    this.pendingDraw = true
  }
  undo() {
    if (this.demo) return
    if (!this.live || this.live.move?.color === this.match.engine) this.match.undo()
    this.live = undefined
    this.cpuTime = 0
    this.clear()
  }
  encounter() {
    this.menu = undefined
    this.hot = ''
    this.hover = undefined
    this.demo = play(preview(this.attacker, this.defender, this.side))
    this.pendingDraw = true
  }
  closeDemo() {
    this.demo = undefined
    this.menu = undefined
    this.hot = ''
    this.pendingDraw = true
  }
  start(m: Move) {
    this.clear()
    this.live = play(fromMove(m, this.match.roster), m)
  }
  select(s: Square | null) {
    if (this.blocked || this.menu) return
    if (s === null || s === this.selected) {
      this.clear()
      return
    }
    this.keyCursor = s
    this.pendingDraw = true
    this.invalid = 0
    const targets = this.legal.filter((m) => m.to === s)
    if (targets.length > 1) {
      this.choices = targets
      this.menu = 'promo'
      return
    }
    if (targets.length) {
      this.start(targets[0])
      return
    }
    const piece = this.match.board.get(s)
    if (piece?.color === this.match.board.turn()) {
      this.selected = s
      this.legal = this.match.legal(s)
      if (!this.legal.length) this.invalid = 900
    } else if (this.selected || piece) this.invalid = 800
  }
  resolve(x: number, y: number, ground = false) {
    const sq = tileAt(x, y),
      body = this.hits.get(y * W + x)
    if (ground) return sq
    if (body && this.legal.some((m) => m.to === body)) return body
    if (sq && this.legal.some((m) => m.to === sq) && !body) return sq
    return body || sq
  }
  pointer(x: number, y: number, click = false, ground = false) {
    const b = this.buttons.findLast((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h)
    const id = b && !b.off ? b.id : ''
    let sq: Square | undefined
    if (!b && !this.blocked && !this.menu && y > 21 && y < 323) sq = this.resolve(x, y, ground) ?? undefined
    if (sq !== this.hover || id !== this.hot) {
      this.hover = sq
      this.hot = id
      this.pendingDraw = true
    }
    if (click) {
      this.pendingDraw = true
      if (b) {
        if (!b.off) b.fn()
      } else if (this.menu) {
        this.menu = undefined
        this.choices = []
      } else if (!this.blocked) this.select(sq ?? null)
    }
    return !!id || !!sq
  }
  skip() {
    if (this.demo) {
      this.scrub(Infinity)
      return
    }
    if (this.live) {
      const m = this.live.move!
      this.live = undefined
      this.match.commit(m)
      this.clear()
      if (this.match.over) this.sound('win')
      else if (this.match.check) this.sound('bell')
    }
  }
  scrub(t: number) {
    if (!this.demo) return
    this.demo.frame = Math.min(this.demo.scene.frames.length - 1, Math.max(0, t))
    this.demo.paused = true
    this.demo.clock = 0
    this.pendingDraw = true
  }
  pause() {
    const p = this.demo
    if (!p) return
    if (p.frame === p.scene.frames.length - 1) p.frame = 0
    p.paused = !p.paused
    this.pendingDraw = true
  }
  tick(ms: number) {
    if (this.menu) return
    if (this.invalid > 0) {
      this.invalid -= ms
      if (this.invalid <= 0) this.pendingDraw = true
    }
    const p = this.playback
    if (!p) {
      if (this.match.cpu) {
        this.cpuTime += ms
        if (this.cpuTime >= (this.fast ? 110 : 480)) {
          this.cpuTime = 0
          this.start(chooseMove(this.match.board))
        }
      }
      return
    }
    if (p.paused) return
    p.clock += (ms * fps * (this.fast ? 5 : 1)) / 1000
    const sounds = new Set<Cue>()
    while (p.clock >= 1 - 1e-8) {
      p.clock -= 1
      this.pendingDraw = true
      if (p.frame + 1 >= p.scene.frames.length) {
        this.skip()
        break
      }
      p.frame++
      for (const c of p.scene.frames[p.frame].sounds) sounds.add(c)
      if (this.demo && p.frame === p.scene.frames.length - 1) {
        this.scrub(p.frame)
        break
      }
    }
    for (const s of sounds) this.sound(s)
  }
  key(k: string) {
    this.pendingDraw = true
    if (k === 'Escape') {
      if (this.menu) this.menu = undefined
      else if (this.demo) this.closeDemo()
      else this.clear()
      return
    }
    if (this.menu) {
      if (this.menu === 'promo') {
        const m = this.choices.find((m) => m.promotion === k)
        if (m) this.start(m)
      }
      return
    }
    if (k === 'e') return this.demo ? this.closeDemo() : this.encounter()
    if (k === 'm') {
      this.muted = !this.muted
      return
    }
    if (k === 'f') {
      this.fast = !this.fast
      return
    }
    if (k === 's') return this.skip()
    if (this.demo) {
      if (k === ' ') this.pause()
      if (k === 'r') this.encounter()
      if (k === 'arrowright' || k === '.') this.scrub(this.demo.frame + 1)
      if (k === 'arrowleft' || k === ',') this.scrub(this.demo.frame - 1)
      return
    }
    if (k === 'u') return this.undo()
    if (k === ' ') return this.skip()
    if (this.blocked) return
    if (k === 'enter') return this.select(this.keyCursor)
    if (k.startsWith('arrow')) {
      const bound = (v: number) => Math.max(0, Math.min(7, v))
      this.keyCursor = square(
        bound(file(this.keyCursor) + Number(k === 'arrowright') - Number(k === 'arrowleft')),
        bound(row(this.keyCursor) + Number(k === 'arrowdown') - Number(k === 'arrowup')),
      )
      this.hover = this.keyCursor
    }
  }
  draw() {
    this.pendingDraw = false
    return view(this)
  }
}
