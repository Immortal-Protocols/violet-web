import { sin, cos, TAU, PI } from './core.js'
import { pennant } from './motorpool.js'
const oxide = 0x9c4223,
  grit = 0x61312a,
  iron = 0x47302d,
  coal = 0x281e23,
  cream = 0xe3be81
const sides = [1, -1]
// Skeletal iron towers, collapsed pipe runs and waste gas stacks.
export function derrick(b, x, y, z, h, k = 64) {
  const span = h * 0.157
  const at = (s, r, v) => [x + s * span * (1 - 0.8 * v), y + h * v, z + r * span * (1 - 0.81 * v)]
  for (let s of sides)
    for (let r of sides) {
      b.tube(at(s, r, 0), at(s, r, 1), 0.177, 0.101, coal, k, 4)
      for (let j = 0; j < 5; j++) {
        const t = j * 0.2
        b.tube(at(s, r, t), at(s, r, t + 0.2), 0.113, 0.112, iron, k, 4)
        if (s === 1) {
          b.tube(at(s, r, t), at(-s, r, t), 0.085, 0.085, iron, k, 4)
          b.tube(at(j % 2 ? s : -s, r, t), at(j % 2 ? -s : s, r, t + 0.2), 0.074, 0.074, coal, k, 4)
        }
        if (r === 1)
          b.tube(at(s, j % 2 ? r : -r, t), at(s, j % 2 ? -r : r, t + 0.2), 0.069, 0.076, iron, k, 4)
      }
    }
  b.box(x, y + h * 0.788, z, span * 1.36, 0.52, span * 1.22, grit, k)
  b.box(x, y + h, z, span * 0.76, 0.42, span * 0.64, coal, k)
  b.tube([x, y, z], [x, y + h, z], span * 0.16, span * 0.07, oxide, k, 6)
  b.tube([x, y + h, z], [x + 0.018, y + h + 2.4, z], 0.082, 0.061, iron, k, 5)
  pennant(b, x, y + h + 2.35, z, 0xe43717, 3.51, 1.1, k === 64 ? 73 : 74, -1)
}
function vat(b, x, y, z, r, h, k) {
  b.tube([x, y, z], [x, y + h, z], r, r * 0.988, grit, k, 13)
  b.tube([x, y + h, z], [x, y + h + 0.625, z], r * 0.99, r * 0.32, iron, k, 13)
  for (let j = 0; j < 3; j++) {
    const a = y + h * (0.13 + j * 0.397)
    b.tube([x, a, z], [x, a + 0.21, z], r * 1.03, r * 1.03, coal, k, 13)
  }
  b.tube([x, y + h, z], [x, y + h + 1.24, z], 0.361, 0.36, oxide, k, 7)
  for (let j of sides)
    b.tube([x + j * 0.31, y, z + r], [x + j * 0.31, y + h + 0.74, z + r], 0.056, 0.053, coal, k, 4)
  for (let i = 0; i < h / 0.43 + 2; i++) b.box(x, y + i * 0.43, z + r, 0.701, 0.069, 0.075, iron, k)
}
function chimney(b, x, y, z, h) {
  b.tube([x, y, z], [x, y + h, z], 0.959, 0.68, iron, 64, 9)
  for (let j = 0; j < 4; j++) {
    const ht = y + h - 1.37 * j
    b.tube([x, ht - 0.68, z], [x, ht, z], 0.777, 0.777, j % 2 ? oxide : coal, 64, 9)
  }
}
export function works(b, x, y, z, scale = 1) {
  const s = scale
  vat(b, x - 5 * s, y, z, 4.36 * s, 6.1 * s, 64)
  vat(b, x - 10 * s, y, z + 2, 2.18 * s, 4 * s, 64)
  for (let i = 0; i < 3; i++) {
    const px = x + s * (1.6 + i * 3.92)
    b.box(px, y + 4 * s, z, 4.62 * s, 8 * s, 5 * s, i === 1 ? oxide : iron, 64)
    b.tube([px, y, z + 2.52 * s], [px, y + 9.716 * s, z + 2.52 * s], 0.254, 0.221, coal, 64)
    b.tube([px, y + 9.71 * s, z + 2.52 * s], [px, y + 9.7 * s, z], 0.21, 0.21, iron, 64)
  }
  for (let i = 0; i < 2; i++) chimney(b, x + i * 6 * s, y, z, (19.8 - i * 4.82) * s)
  derrick(b, x + 17 * s, y, z - 4, 22 * s)
  for (let i = 0; i < 2; i++) {
    b.tube(
      [x - 13 * s, y + (i + 3) * s, z + 3 * s],
      [x + 16 * s, y + (i + 3) * s, z + 3 * s],
      0.34,
      0.34,
      iron,
      64,
    )
    b.tube([x - 13 * s, y + (i + 3) * s, z + 3 * s], [x - 13 * s, y, z + 3 * s], 0.34, 0.34, iron, 64)
  }
  for (let i = 0; i < 5; i++)
    b.box(x - 11 * s + i * 6 * s, y + 1.92 * s, z + 3 * s, 0.28, 4 * s, 0.27, coal, 64)
}
// Mesh billows rise and open out as they blow downwind. The vertex shader
// samples staggered lifetimes for the inner and outer carbon columns.
export function smog(b, x, y, z, scale, seed) {
  for (let i = 0; i < 21; i++) {
    const v = i / 21,
      r = (i % 3 === 0 ? 0.66 : 1) * scale
    let row
    for (let j = 0; j <= 5; j++) {
      const next = []
      const a = (j * PI) / 5
      for (let l = 0; l < 8; l++) {
        const u = (l * TAU) / 8
        next.push([
          x + r * (sin(a) * cos(u) + ((i % 3) - 1) * 0.61),
          y + r * cos(a),
          z + r * (sin(a) * sin(u) + 0.74 * sin(i * 17.51)),
          v,
          seed * 100 + j * 10 + l,
        ])
      }
      if (row)
        for (let l = 0; l < 8; l++) {
          const m = (l + 1) % 8
          b.q(row[l], row[m], next[m], next[l], i % 4 ? 0x573832 : 0x372a2b, 75)
        }
      row = next
    }
  }
}
function carcass(b, x, z, r, k) {
  const paint = r() > 0.55 ? 0x984420 : 0x73604b
  const a = (r() - 0.5) * 0.48
  function p(u, y, v) {
    return [x + u, y + u * a - 0.03, z + v + y * 0.38]
  }
  function rail(d, e, w, c = iron) {
    b.tube(d, e, w, w, c, k, 5)
  }
  for (let t of sides) {
    const q = t * 0.859
    b.q(p(-2.31, 0, q), p(-2.21, 0.73, q), p(2.27, 0.68, q), p(2.31, 0, q), paint, k)
    rail(p(-2.23, 0.65, q), p(2.23, 0.66, q), 0.069)
    rail(p(-1.226, 0.66, q), p(-0.648, 1.3, q * 0.91), 0.08, paint)
    rail(p(0.93, 0.683, q), p(0.739, 1.29, q * 0.91), 0.073)
    rail(p(-0.707, 1.288, q * 0.91), p(0.868, 1.291, q * 0.91), 0.086)
    for (let j of sides) {
      b.tube(p(j * 1.46, 0.232, q * 0.89), p(j * 1.46, 0.232, q * 1.19), 0.423, 0.41, coal, k, 10)
      b.tube(p(j * 1.46, 0.232, q * 1.19), p(j * 1.46, 0.232, q * 1.22), 0.238, 0.226, oxide, k, 8)
    }
    rail(p(t * 2.23, 0.493, 0.812), p(t * 2.23, 0.492, -0.813), 0.14, iron)
  }
  b.q(p(-2.22, 0.69, -0.89), p(-2.22, 0.69, 0.89), p(2.245, 0.676, 0.89), p(2.245, 0.676, -0.89), paint, k)
  b.q(p(-0.706, 1.3, -0.78), p(-0.706, 1.3, 0.78), p(0.856, 1.29, 0.78), p(0.856, 1.29, -0.78), iron, k)
}
export function barrel(b, x, y, z, r = 0.382, k = 3) {
  const h = 2.68 * r
  b.tube([x, y, z], [x, y + h, z], r, r, oxide, k, 10)
  for (let t of [0.06, 0.27, 0.72, 0.94])
    b.tube([x, y + t * h, z], [x, y + (t + 0.051) * h, z], r * 1.049, r * 1.049, iron, k, 10)
  b.tube([x, y + 0.472 * h, z], [x, y + 0.646 * h, z], r * 1.023, r * 1.023, cream, k, 10)
}
function pylon(b, x, z, h, r) {
  const p = (t, u) => [x + u + t * 1.97, h * t - 0.22, z]
  b.tube(p(0, 0), p(1, 0), 0.201, 0.13, iron, 67, 6)
  for (let j of [1, 0.81]) {
    b.tube(p(j, -1.9), p(j, 1.84), 0.092, 0.092, coal, 67, 5)
    for (let side of sides) {
      const u = 1.626 * side
      b.tube(p(j, u), p(j + 0.046, u), 0.149, 0.111, grit, 67, 5)
      b.tube(p(j - 0.145, 0), p(j, u), 0.057, 0.057, iron, 67, 4)
      let old = p(j, u)
      if (r() > 0.34)
        for (let i = 1; i <= 6; i++) {
          let v = i / 6
          const next = p(j - v * v * 0.61, u + v * side * 0.418)
          b.tube(old, next, 0.039, 0.026, coal, 67, 4)
          old = next
        }
    }
  }
}
export function ruin(b, r, index, px) {
  if (index < 0.22) derrick(b, 0, -0.71, -5, 9 + r() * 7, 61)
  else if (index < 0.36) {
    vat(b, 0.2, -0.27, -4, 2.413, 3.982, 61)
    pylon(b, -2, -3, 7, r)
  } else if (index < 0.73) {
    carcass(b, px * 0.3, -2.48, r, 60)
    for (let j = 0; j < 3; j++) barrel(b, px * 0.22 + 2.63 + 0.71 * j, 0.126, -1 - r() * 0.4, 0.34, 60)
  } else {
    pylon(b, px, -3, 7 + r() * 4, r)
    barrel(b, px - 1, 0.264, -1.27, 0.41, 60)
  }
}
