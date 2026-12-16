import { Ink, R, W, type Point } from './pixels'
import type { Square } from '../lib/chess.js'
import { label } from '../art/font'
import { landscape } from '../art/landscape'
export const files = 'abcdefgh'
export const depth = [64, 87, 111, 137, 165, 195, 227, 261, 298]
export const square = (file: number, row: number) => (files[file] + (8 - row)) as Square
export const row = (s: Square) => 8 - Number(s[1])
export const file = (s: Square) => files.indexOf(s[0])
export const step = (y: number) => 45 + ((y - depth[0]) * 16) / 234
export const xAt = (f: number, y: number) => R(W / 2 + (f - 4) * step(y))
export function foot(s: Square): Point {
  let i = row(s),
    y = R(0.28 * depth[i] + 0.72 * depth[i + 1])
  return { x: xAt(file(s) + 0.5, y), y }
}
export function tileAt(x: number, y: number): Square | null {
  const f = Math.floor((x - W / 2) / step(y) + 4)
  const r = depth.findIndex((d) => y < d) - 1
  return f < 0 || f > 7 || r < 0 || r > 7 ? null : square(f, r)
}
export function board() {
  const p = new Ink()
  landscape(p)
  // Plinth, recessed lip and inlaid file and rank markers.
  p.poly([98, 59, 478, 59, 547, 302, 547, 315, 542, 320, 33, 320, 28, 315, 28, 302], 1)
  p.poly([98, 59, 478, 59, 547, 302, 28, 302], 0)
  p.path([31, 301, 100, 61, 476, 61, 545, 301])
  p.line(31, 303, 544, 303, 0)
  p.line(34, 317, 541, 317, 0)
  for (let k = 0; k <= 8; k++) {
    let x = xAt(k, 298)
    p.stamp(x - 1, 309, [' x ', 'xxx', ' x '], 0)
    if (k < 8) label(p, xAt(k + 0.5, 298), 307, files[k].toUpperCase(), 0, 1, 'center')
  }
  for (let r = 0; r < 8; r++) {
    const y0 = depth[r],
      y1 = depth[r + 1]
    for (let y = y0; y < y1; y++) {
      for (let f = 0; f < 8; f++) {
        const a = xAt(f, y),
          b = xAt(f + 1, y)
        for (let x = a; x < b; x++) {
          const dark = (f + r) % 2 === 1
          p.put(x, y, x === a || y === y0 ? 1 : dark ? +((x + y) % 4 !== 0) : 0)
        }
      }
      p.put(xAt(8, y), y)
    }
    const ym = R((y0 + y1) / 2)
    for (const f of [0, 8])
      label(p, xAt(f, ym) + (f ? 1 : -1) * (7 + R(r * 0.24)), ym - 3, String(8 - r), 1, 0, 'center')
  }
  p.line(44, 298, 532, 298)
  return p
}
export function mark(p: Ink, s: Square, kind: 'move' | 'source' | 'last' | 'hover' | 'take' | 'check') {
  const r = row(s),
    f = file(s),
    a = depth[r],
    b = depth[r + 1],
    y = R((a + b) / 2),
    x = xAt(f + 0.5, y)
  if (kind === 'move') return
  for (let j of [-1, 1])
    for (let i of [-1, 1]) {
      const v = j < 0 ? a + 3 : b - 3,
        u = xAt(f + (i > 0 ? 1 : 0), v) - 3 * i
      const n = kind === 'last' ? 4 : kind === 'hover' ? 6 : 9
      const dy = kind === 'last' ? 2 : kind === 'hover' ? 3 : 6
      for (let c = 0; c <= 1; c++) {
        const size = kind === 'hover' || kind === 'last' ? 1 : 2
        for (let t = 0; t < n; t++)
          p.box(u - t * i - (1 - c), v - (1 - c), size + 2 * (1 - c), size + 2 * (1 - c), c)
        for (let t = 0; t < dy; t++)
          p.box(u - (1 - c), v - t * j - (1 - c), size + 2 * (1 - c), size + 2 * (1 - c), c)
      }
    }
  if (kind === 'take' || kind === 'check') {
    const m = xAt(f + 1, y) - 8
    p.oval(m, y, 6, 6, 1, 0)
    label(p, m, y - 3, kind === 'take' ? 'x' : '!', 0, 1, 'center')
  }
}
