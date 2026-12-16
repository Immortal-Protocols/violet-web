import { Ink, R, type Point } from './pixels'
import { board, foot, mark, depth, row, file, xAt } from './board'
import type { Color, Square, PieceSymbol as Role } from '../lib/chess.js'
import { sprite } from '../art/sprites'
import { anchor, idle, type Pose } from '../art/cast'
export type Man = { square: Square; type: Role; color: Color }
export type Actor = Point & { type: Role; color: Color; pose: Pose; square?: Square; active?: boolean }
export const standing = (m: Man): Actor => ({
  ...m,
  ...foot(m.square),
  pose: idle(m.color === 'w', m.square[0] < 'e' ? 1 : -1),
})
const base = board(),
  cache = new Map<string, Ink>()
export function paint(p: Ink, m: Actor, hit?: Map<number, Square>) {
  const a = m.pose,
    key = m.type + m.color + JSON.stringify(a)
  let s = cache.get(key)
  if (!s) {
    s = sprite(m.type, m.color, a)
    if (cache.size > 480) cache.clear()
    cache.set(key, s)
  }
  const x = R(m.x),
    y = R(m.y)
  if (a.sink < 0.96) {
    for (let i = -12; i <= 12; i++)
      for (let j = -2; j <= 2; j++)
        if (i * i + 32 * j * j <= 146 && ((i + j) % 2 === 0 || j === 0)) p.put(x + i, y + j)
  }
  // Inverse sample on the logical grid, then surround opaque pixels with one paper pixel.
  const pixels: number[] = []
  const sink = R(a.sink * 56),
    rot = a.flip,
    cos = Math.cos(rot),
    sin = Math.sin(rot)
  for (let j = -61; j < 7; j++)
    for (let i = -39; i <= 39; i++) {
      if (sink && j > 0) continue
      let u = R(((j - sink) * sin + i * cos) * a.face) + anchor.x
      let v = R((j - sink) * cos - i * sin) + anchor.y
      if (u < 0 || u >= anchor.w || v < 0 || v >= anchor.h) continue
      let value = s.data[u + s.w * v]
      if (value === 2) continue
      pixels.push(x + i, y + j, value)
      p.put(x + i - 1, y + j, 0)
      p.put(x + i + 1, y + j, 0)
      p.put(x + i, y + j + 1, 0)
      p.put(x + i, y + j - 1, 0)
    }
  for (let i = 0; i < pixels.length; i += 3) {
    p.put(pixels[i], pixels[i + 1], pixels[i + 2])
    if (hit && m.square) hit.set(pixels[i] + p.w * pixels[i + 1], m.square)
  }
}
export function field(
  actors: Actor[],
  marks: [Square, Parameters<typeof mark>[2]][] = [],
  hit?: Map<number, Square>,
) {
  const p = new Ink()
  p.data.set(base.data)
  hit?.clear()
  for (let [sq, k] of marks) if (k !== 'move') mark(p, sq, k)
  actors.sort((a, b) => a.y - b.y || Number(!!a.active) - Number(!!b.active))
  for (const m of actors) paint(p, m, hit)
  // Keep move dots on bare ground even if a nearer figure overlaps the centre.
  for (const [sq, k] of marks)
    if (k === 'move') {
      const r = row(sq),
        y = R((depth[r] + depth[r + 1]) / 2),
        cx = xAt(file(sq) + 0.5, y)
      let best = Infinity,
        x = cx
      for (const dx of [0, -13, 13, -17, 17]) {
        let covered = 0
        for (let u = -5; u <= 5; u++)
          for (let v = -4; v <= 4; v++) if (hit?.has(cx + dx + u + (y + v) * p.w)) covered++
        if (covered < best) {
          x = cx + dx
          best = covered
        }
        if (!covered) break
      }
      p.oval(x, y, 5, 4, 0, 1)
      p.oval(x, y, 3, 2)
      if (hit)
        for (let u = -5; u <= 5; u++) for (let v = -4; v <= 4; v++) hit.set(x + u + (y + v) * p.w, sq)
    }
  return p
}
