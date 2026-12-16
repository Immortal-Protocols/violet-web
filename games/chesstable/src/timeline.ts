import type { Move, Square, PieceSymbol as Role, Color } from '../lib/chess.js'
import { cast, idle, type Pose, type Gesture } from '../art/cast'
import { scripts } from '../art/scenes'
import { foot } from './board'
import { R, type Point } from './pixels'
import { standing, type Man, type Actor } from './render'
import type { Cue } from './sound'
export const fps = 24
export const timing = {
  plant: 5,
  rest: 8,
  notice: 18,
  prepare: 11,
  exit: 26,
  recover: 9,
  return: 17,
  promote: 17,
}
export type Frame = { actors: Actor[]; sounds: Cue[]; phase: string }
export type Scene = { frames: Frame[]; title: string }
type Spec = {
  from: Square
  to: Square
  piece: Role
  color: Color
  captured?: Role
  promotion?: Role
  ep?: boolean
  castle?: boolean
}
const clip = (x: number) => Math.max(0, Math.min(1, x))
const ease = (x: number) => clip(x) ** 2 * (3 - 2 * clip(x))
const lerp = (a: number, b: number, t: number) => R(a + (b - a) * t)
const between = (u: Point, v: Point, t: number) => ({ x: lerp(u.x, v.x, t), y: lerp(u.y, v.y, t) })
const plus = (u: Point, x: number, y = 0) => ({ x: u.x + x, y: u.y + y })
const other = (c: Color) => (c === 'w' ? 'b' : 'w')
function act(m: Actor, g: Gesture, action = 1) {
  m.pose.gesture = g
  m.pose.action = action
  return m
}
// A planted toe remains at its last contact in world space while its partner swings.
function walk(
  type: Role,
  color: Color,
  start: Point,
  end: Point,
  face: number,
  back: boolean,
  count?: number,
  arc = 0,
) {
  const c = cast[type],
    dx = end.x - start.x,
    dy = end.y - start.y
  const n = Math.max(2, Math.ceil(Math.hypot(dx, dy) / c.span) + 1)
  const last = count ?? n * c.step
  return (frame: number): { man: Actor; sound?: Cue } => {
    const u = clip(frame / last) * n,
      i = Math.min(n - 1, Math.floor(u)),
      f = u - i
    const pos = (t: number) => {
      const u = clip((t - 0.5) / (n - 1)),
        point = between(start, end, u)
      // Curve the contact points themselves, so a detour never drags a planted toe.
      point.y += R(arc * Math.sin(Math.PI * u))
      return point
    }
    const mid = pos(u),
      planted = pos(i + 0.5),
      up = between(pos(i - 0.5), pos(i + 1.5), ease(f))
    const h = Math.sin(Math.PI * f),
      offset = type === 'n' ? 5 : type === 'r' ? 2 : 3
    const stance = [planted.x - mid.x, planted.y - mid.y],
      swing = [up.x - mid.x, up.y - mid.y - R(h * offset)]
    let a = idle(back, face)
    a.feet = (i % 2 ? [...swing, ...stance] : [...stance, ...swing]) as Pose['feet']
    a.walk = (i % 2 ? 1 : -1) * Math.cos(f * Math.PI) * Math.min(1, u, n - u)
    a.lift = R(-h * { p: 2, r: 1, b: 1, n: 3, q: 1, k: 2 }[type])
    if (type === 'n' || type === 'r') a.lift += R((1 - h) * Math.min(1, u, n - u))
    const strike = frame > 0 && Math.floor(clip((frame - 1) / last) * n) < Math.floor(u)
    return {
      man: { type, color, ...mid, pose: a, active: true },
      sound: strike ? (type === 'r' ? 'thud' : type === 'n' ? 'knock' : 'step') : undefined,
    }
  }
}
export function fromMove(m: Move, men: Man[]): Scene {
  return compose(
    {
      from: m.from,
      to: m.to,
      piece: m.piece,
      color: m.color,
      captured: m.captured,
      ep: m.isEnPassant(),
      castle: m.isKingsideCastle() || m.isQueensideCastle(),
      promotion: m.promotion,
    },
    men,
  )
}
export function preview(piece: Role, captured: Role, color: Color): Scene {
  const from = ({ p: 'e4', b: 'f3', n: 'f4', r: 'd3', q: 'd2', k: 'e4' } as const)[piece]
  const sq = (s: Square) => (color === 'w' ? s : ((s[0] + (9 - Number(s[1]))) as Square))
  return compose({ piece, captured, color, from: sq(from), to: sq('d5') }, [])
}
export function compose(m: Spec, men: Man[]): Scene {
  const { piece, color, captured, from, to } = m
  const vic = m.ep ? ((to[0] + from[1]) as Square) : to
  const f = foot(from),
    v = foot(vic),
    z = foot(to)
  const side = other(color),
    script = scripts[piece + captured!]
  const dir = f.x < v.x - 10 ? 1 : f.x > v.x + 10 ? -1 : v.x < 288 ? 1 : -1
  const pose = (p: Role, c: Color, d: number, at: Point, back = false): Actor => ({
    type: p,
    color: c,
    pose: idle(back, d),
    ...at,
    active: true,
  })
  const wing = to[0] === 'g',
    rook = ((wing ? 'h' : 'a') + to[1]) as Square
  const still = men
    .filter((x) => x.square !== from && x.square !== vic && (!m.castle || x.square !== rook))
    .map(standing)
  const frames: Frame[] = []
  const add = (phase: string, actors: Actor[], ...sound: (Cue | undefined)[]) => {
    frames.push({ actors: [...still, ...actors], phase, sounds: sound.filter(Boolean) as Cue[] })
  }
  const adj = (at: Point, step: number) => plus(at, step * dir)
  const left = plus(v, -dir * 16, 2),
    right = plus(v, dir * 14, -1)
  const stop = captured ? left : z
  const approach =
    (Math.ceil(Math.hypot(f.x - stop.x, f.y - stop.y) / cast[piece].span) + 1) * cast[piece].step
  const lane = still.some(
    (a) => Math.abs(a.x - (f.x + stop.x) / 2) < 30 && Math.abs(a.y - (f.y + stop.y) / 2) < 23,
  )
  const arc = piece === 'n' && lane && Math.abs(stop.x - f.x) > 68 ? 18 : 0
  const steps = walk(piece, color, f, stop, dir, stop.y < f.y - 8, approach, arc)
  const advance = Math.min(approach, timing.notice + 12)
  const moveAside = captured ? walk(captured, side, v, right, -dir, false, 15) : null
  const tower = m.castle ? standing({ square: rook, type: 'r', color }) : null
  const rest = (at: Point = z): Actor => pose(piece, color, to[0] < 'e' ? 1 : -1, at, color === 'w')
  const target = () => pose(captured!, side, -dir, right)
  for (let t = -timing.plant; t <= approach; t++) {
    const { man, sound } = steps(Math.max(0, t))
    if (t < 0) {
      man.pose.back = color === 'w'
      man.pose.face = from[0] < 'e' ? 1 : -1
      act(man, 'look', ease(1 + t / timing.plant))
    }
    let others: Actor[] = tower ? [tower] : [],
      notice: Cue | undefined
    if (captured) {
      const r = t - approach + advance
      const defender = moveAside!(R(clip((r - 7) / Math.min(15, advance - 7)) * 15)).man
      if (r < 0) {
        defender.pose.back = side === 'w'
        defender.pose.face = vic[0] < 'e' ? 1 : -1
      } else if (r < 10) {
        act(defender, 'look', ease(r / 5))
        if (r === 3) notice = 'ask'
      } else act(defender, 'brace', ease((r - 10) / 8))
      others = [defender]
    }
    add(
      t < 0 ? 'Turn' : captured && t >= approach - advance ? 'Recognition' : 'Approach',
      [man, ...others],
      sound,
      notice,
    )
  }
  if (m.castle) {
    const p = foot(rook),
      q = foot(((wing ? 'f' : 'd') + to[1]) as Square)
    const n = (Math.ceil(Math.abs(p.x - q.x) / cast.r.span) + 1) * cast.r.step
    const transfer = walk('r', color, p, q, wing ? -1 : 1, color === 'w', n, color === 'w' ? -13 : 12)
    for (let i = 1; i <= n; i++) {
      let { man, sound } = transfer(i)
      add('Castle', [act(rest(), 'bow', Math.sin((i * Math.PI) / n)), man], sound)
    }
  }
  if (captured) {
    const lead = () => pose(piece, color, dir, left)
    for (let i = 0; i < timing.prepare; i++) {
      let a = lead(),
        b = target()
      add('Anticipation', [act(a, 'look', ease(i / 5)), act(b, 'brace', 1 - ease(i / 8))])
    }
    let ga: Gesture = 'look',
      gb: Gesture = 'idle',
      x = 0,
      y = 0
    for (const [n, g, h, da = 0, db = 0, cue, ramp = 6] of script.beats) {
      const wa = walk(piece, color, adj(left, x), adj(left, da), dir, false, ramp)
      const wb = walk(captured, side, adj(right, y), adj(right, db), -dir, false, ramp)
      for (let i = 1; i <= n; i++) {
        const pair = [
          x === da ? { ...lead(), ...adj(left, x) } : wa(i).man,
          y === db ? { ...target(), ...adj(right, y) } : wb(i).man,
        ]
        const change = (m: Actor, before: Gesture, after: Gesture, delay: number) => {
          if (before === after) return act(m, after)
          let f = clip((i - delay) / ramp)
          return f < 0.33 ? act(m, before, 1 - f * 3) : act(m, after, ease((f - 0.33) / 0.67))
        }
        const contact = Math.min(n, ramp)
        add(
          i <= contact ? 'Action' : 'Reaction',
          [change(pair[0], ga, g, 0), change(pair[1], gb, h, n >= 10 ? 2 : 0)],
          i === contact ? cue : undefined,
        )
      }
      ga = g
      gb = h
      x = da
      y = db
    }
    const ending = script.finish
    const length = timing.exit + (ending === 'curtsy' ? 9 : ending === 'trip' ? 5 : 0)
    const retreat = walk(captured, side, adj(right, y), adj(right, y + 10), dir, false, 16)
    for (let i = 1; i <= length; i++) {
      const t = i / length
      let loser = ending === 'backstep' ? retreat(i).man : { ...target(), ...adj(right, y) }
      let winner = { ...lead(), ...adj(left, x) }
      act(
        winner,
        t < 0.33 ? ga : piece === 'q' ? 'puff' : 'look',
        t < 0.33 ? 1 - ease(t * 3) : ease((t - 0.33) * 4),
      )
      act(loser, gb)
      let cue: Cue | undefined
      switch (ending) {
        case 'trip':
          act(loser, 'fall', ease(t * 3))
          loser.pose.flip = dir * ease(t * 2.2) * 0.56
          loser.pose.sink = ease((t - 0.41) / 0.59)
          cue = i === 6 ? 'cloth' : i === 15 ? 'drop' : undefined
          break
        case 'curtsy':
          act(loser, 'bow', 1)
          loser.pose.sink = 0.34 * ease(t * 4) + 0.66 * ease((t - 0.57) / 0.43)
          cue = i === 4 ? 'cloth' : i === 21 ? 'drop' : undefined
          break
        case 'spin':
          loser.pose.face = dir * (Math.floor(t * 8) % 2 ? 1 : -1)
          loser.pose.back = Math.floor(t * 4) % 2 === 0
          act(loser, 'shrug', ease(t * 5))
          loser.pose.sink = ease((t - 0.48) / 0.52)
          cue = i === 4 || i === 13 ? 'cloth' : undefined
          break
        case 'fold':
          act(loser, 'squat', 1)
          loser.pose.sink = 0.39 * ease(t * 3) + 0.61 * ease((t - 0.46) / 0.54)
          cue = i === 7 || i === 17 ? 'thud' : undefined
          break
        case 'drop':
          act(loser, 'jump', ease(t * 6))
          loser.pose.sink = ease((t - 0.27) / 0.73)
          cue = i === 8 ? 'drop' : undefined
          break
        case 'backstep':
          act(loser, 'wave', 1)
          loser.pose.sink = ease((t - 0.42) / 0.58)
          cue = i === 7 ? 'step' : i === 15 ? 'drop' : undefined
      }
      add('Exit', i === length ? [winner] : [winner, loser], cue)
    }
    const back = adj(left, x)
    const n = m.ep ? 36 : timing.return
    const finish = walk(piece, color, back, z, dir, false, n)
    for (let t = 1; t <= n; t++) {
      const { man, sound } = finish(t)
      if (t < 6) act(man, piece === 'q' ? 'puff' : 'look', 1 - ease(t / 6))
      add('Recovery', [man], sound)
    }
  }
  if (m.promotion) {
    for (let t = 0; t < timing.promote; t++) {
      let man = rest()
      if (t >= 8) man.type = m.promotion
      act(man, t >= 8 ? 'lift' : 'squat', t >= 8 ? 1 - ease((t - 10) / 6) : ease(t / 7))
      add('Promotion', [man], t === 8 ? 'chime' : undefined)
    }
  }
  for (let t = 0; t < timing.rest; t++) {
    const man = rest()
    man.type = m.promotion || piece
    if (t < 3 && !m.promotion && captured) man.pose = idle(false, dir)
    add('Settle', [man])
  }
  return { frames, title: script?.title || 'Move' }
}
