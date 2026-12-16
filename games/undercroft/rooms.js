import { ashlar, vault, relief, stringCourse } from './masonry.js'
import {
  T,
  V,
  Form,
  group,
  PI,
  tau,
  sin,
  cos,
  rng,
  clamp,
  smooth,
  mix,
  hypot,
  min,
  max,
  abs,
  floor,
  dist,
} from './shapes.js'
import { cell } from './cell.js'
import { outlook } from './outlook.js'
import { decorate } from './decor.js'
import { scene, fire, material } from './render.js'
const iron = 0x443937,
  gold = 0xb58a48,
  oak = 0x6a412a,
  slate = 0x79655a,
  limestone = 0x9d8975
const shade = (a, k) =>
  (min(255, floor((a >> 16) * k)) << 16) +
  (min(255, floor(((a >> 8) & 255) * k)) << 8) +
  min(255, floor((a & 255) * k))
export const dirs = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
function arch(f, R, H, c, depth = 0.36) {
  for (let s of [-1, 1]) {
    for (let j = 0; j < 6; j++)
      f.block(
        s * (R + 0.15),
        (H * (j + 0.5)) / 6,
        0.065,
        0.32,
        H / 6 - 0.012,
        depth,
        shade(c, 1 - 0.05 * (j % 2)),
        0.023,
        0,
        0.014,
      )
    f.block(s * (R + 0.15), 0.11, 0.08, 0.44, 0.22, depth + 0.1, c, 0.033)
    f.block(s * (R + 0.15), H, 0.072, 0.46, 0.16, depth + 0.12, c, 0.023)
  }
  vault(f, R, H, c, depth)
  for (const s of [-1, 1]) {
    const x = s * (R + 0.151)
    f.rod([x, 0.253, depth * 0.5 + 0.039], [x, H - 0.071, depth * 0.5 + 0.039], 0.061, c, 8)
    for (const j of [0.295, 0.411, H - 0.177]) {
      f.block(x, j, 0.14, 0.363, 0.068, depth + 0.026, slate, 0.011)
    }
  }
}
function door(f, R, H, bars = false) {
  f.block(0, H * 0.5, 0, R * 2, H, 0.126, 0x180f0e)
  for (let i = -5; i <= 5; i++) {
    let x = i * R * 0.181,
      h = H + Math.sqrt(R * R - x * x)
    if (bars) {
      f.block(x, h * 0.5, 0.109, 0.041, h, 0.05, iron, 0.007, 2)
      continue
    }
    f.block(x, h * 0.5, 0.085, R * 0.176, h, 0.145, shade(oak, 0.8 + cos(i * 4) * 0.13), 0.014, 1, 0.007)
  }
  for (let i = 0; i < 3; i++) {
    let y = 0.36 + i * 0.81
    f.block(0, y, 0.179, R * 1.96, 0.095, 0.057, iron, 0.009, 2)
    for (let j = -4; j <= 4; j++) f.ball(j * R * 0.213, y, 0.217, 0.017, 0.016, 0.014, 0x8a7155, 2, 5)
  }
  if (!bars) {
    f.block(R * 0.56, 1.12, 0.181, 0.18, 0.26, 0.046, iron, 0.02, 2)
    f.ring(R * 0.56, 1.045, 0.28, 0.079, 0.1, 0.017, 0x8c7144)
    f.rod([R * 0.56, 1.15, 0.18], [R * 0.56, 1.15, 0.292], 0.033, gold, 6, 2)
  }
}
function chain(f, x, y, z, len) {
  let count = floor(len / 0.118)
  for (let i = 0; i < count; i++) {
    f.ring(x + 0.018 * sin(i * 0.21), y - i * 0.118, z, 0.04, 0.079, 0.012, 0x54453b, 2, (i % 2) * 1.35, 7)
  }
  f.ring(x, y - count * 0.118 - 0.062, z, 0.123, 0.12, 0.024, iron, 2, 0.29)
}
function column(f, x, z, h, r = 0.36, c = slate) {
  f.loft(
    [
      [0, r * 1.52],
      [0.17, r * 1.52],
      [0.23, r * 1.34],
      [0.36, r * 1.34],
      [0.493, r],
      [h - 0.58, r * 0.89],
      [h - 0.36, r * 1.39],
      [h - 0.18, r * 1.39],
      [h, r * 1.65],
    ],
    10,
    c,
    0,
    (p) => {
      p[0] += x
      p[2] += z
    },
  )
  for (let j = 0; j < 6; j++) f.rod([x, 0.53 + j * 0.58, z], [x, 0.563 + j * 0.58, z], r * 1.021, c, 10)
}
function sconce(f, x, y, z) {
  f.block(x, y - 0.22, z, 0.134, 0.52, 0.091, iron, 0.014, 2)
  f.rod([x, y - 0.36, z], [x, y, z + 0.26], 0.05, iron, 7, 2)
  f.rod([x, y - 0.12, z + 0.26], [x, y + 0.04, z + 0.26], 0.072, iron, 9, 2, 0.155)
  f.rod([x, y + 0.04, z + 0.26], [x, y + 0.066, z + 0.26], 0.166, 0x88725b, 10, 2)
}
function lamp(room, x, y, z, power, size = 1, alt = false) {
  let flame = fire(room.root, x, y, z, 0.613 * size, 1.031 * size, 0.573 * size, x * 28 + z)
  let light = {
    x,
    y: y + 0.219 * size,
    z,
    power,
    radius: size > 2 ? 5.15 : 4.72,
    color: alt ? [1, 0.679, 0.39] : [1, 0.497, 0.212],
    flame,
    size,
  }
  room.lights.push(light)
  return light
}
export function occupation(seed, links) {
  if (seed >= 122) return { staffed: false, quiet: seed === 122 || seed % 5 < 3 }
  let quiet =
    seed > 0 &&
    seed !== 6 &&
    seed !== 11 &&
    seed !== 17 &&
    (seed % 5 === 3 || seed % 9 === 5) &&
    links.filter(Boolean).length <= 2
  let staffed = !quiet && seed > 0 && (seed === 11 || seed === 6 || seed % 6 === 2 || seed % 8 === 4)
  return { quiet, staffed }
}
export function roomBase(seed, w, h, links, intro = false) {
  let root = group(scene),
    r = rng(628 + seed * 371),
    f = new Form()
  let { quiet, staffed } = occupation(seed, links)
  let room = {
    root,
    r,
    w,
    h,
    links,
    seed,
    intro,
    quiet,
    staffed,
    hall: seed >= 122,
    lights: [],
    walls: [],
    props: [],
    obstacles: [],
    spots: [],
    actors: [],
    fx: [],
  }
  let stone = seed % 3 === 2 ? 0x8a7564 : 0x9c795c
  let ground = 0x9d8169
  f.block(0, -0.19, 0, 2 * w, 0.311, 2 * h, 0x45382f)
  for (let j = 0; j < Math.ceil((h * 2) / 0.343); j++) {
    let z = -h + 0.343 * j + 0.171
    for (let x = -w - 0.22 * (j % 2); x < w;) {
      let width = 0.35 + 0.18 * r()
      ashlar(
        f,
        x + width * 0.5,
        -0.004 + r() * 0.009,
        z,
        width - 0.008,
        0.336,
        shade(ground, 0.84 + 0.235 * r()),
        0.019 + r() * 0.009,
        true,
      )
      r() // preserve the seeded stream used for room dressing
      x += width
    }
  }
  f.mesh(root, material)
  for (let i = 0; i < 4; i++) {
    let len = i % 2 ? h : w,
      rot = (-i * PI) / 2,
      dx = dirs[i][0] * (i % 2 ? w : h),
      dz = dirs[i][1] * (i % 2 ? w : h)
    let wall = group(root, dx, 0, dz, rot),
      gate = links[i],
      a = new Form()
    room.walls.push(wall)
    const R = 1.06,
      H = 1.93
    for (let side of [-1, 1]) {
      let half = gate ? R : 0
      a.block((side * (half + len)) / 2, 2.46, -0.276, len - half, 5, 0.3, 0x463126)
      a.block((side * (half + len)) / 2, 0.098, 0.014, len - half, 0.205, 0.21, shade(stone, 0.7), 0.015)
    }
    for (let j = 0; j < 14; j++) {
      let y = j * 0.371 + 0.183,
        cut = gate ? (y < H ? R : y > H + R ? 0 : Math.sqrt(R * R - (y - H) ** 2)) : 0
      let parts = cut
        ? [
            [-len, -cut],
            [cut, len],
          ]
        : [[-len, len]]
      for (let [left, right] of parts) {
        for (let x = left; x < right - 0.002;) {
          let b = 0.51 + r() * 0.59
          if (right - x < b + 0.24) b = right - x
          ashlar(
            a,
            x + b / 2,
            y,
            0.007 + r() * 0.048,
            b - 0.009,
            0.361,
            shade(stone, 0.765 + r() * 0.37),
            0.024 + r() * 0.021,
          )
          x += b
        }
      }
    }
    // Masonry details are cut into the wall band outside the walkable
    // floor. Leave space for windows, blocked doors and the cell bars.
    if (i !== 2) {
      for (let sign of [-1, 1]) {
        const stop = gate ? 1.39 : 1.21
        if (len > stop + 0.24) {
          const left = sign < 0 ? -len : stop,
            right = sign < 0 ? -stop : len
          stringCourse(a, left, right, 0.672, shade(stone, 0.87))
          stringCourse(a, left, right, 3.31, stone)
        }
        if (len > 3.62 && (i === 0 || i === 3) && !(intro && i === 3) && (i + seed + sign) % 3 === 0) {
          relief(a, sign * (len - 1.47))
        }
      }
    }
    if (gate) {
      arch(a, R, H, limestone)
      a.block(0, 4, -0.215, 2.4, 2.21, 0.22, 0x51433a)
      for (let s of [-1, 1]) {
        a.block(s * 1.134, 1.8, -1.7, 0.21, 3.62, 3.6, 0x52473e)
        for (let j = 0; j < 10; j++)
          for (let k = 0; k < 5; k++)
            a.block(s * 1.147, j * 0.36 + 0.18, -0.35 - 0.7 * k, 0.295, 0.353, 0.69, slate, 0.022, 0, 0.022)
      }
      for (let j = 0; j < 9; j++) a.block(0, -0.091, -0.18 - j * 0.405, 2.1, 0.17, 0.389, slate, 0.021)
      if (gate !== -2) a.block(0, 1.51, -3.51, 2.5, 3.27, 0.12, 0x141012)
    } else if ((intro && i === 3) || (!intro && (i + seed) % 3 !== 0)) {
      if (intro) a.at(0.91, 0, 0)
      door(a, 0.77, 1.83, !intro && (i + seed) % 2 === 0)
      arch(a, 0.78, 1.83, shade(stone, 1.16))
      a.at(0, 0, 0)
    }
    if (i !== 2) {
      for (let s of [-1, 1]) {
        if (len > 3.7) column(a, (len - 0.46) * s, 0.065, 4.74, 0.28, stone)
      }
      if (staffed && seed !== 6 && i === (seed % 2 === 0 ? 3 : 1)) {
        let sx = -1.82
        sconce(a, sx, 1.88, 0.061)
      }
      if (i === 0 || i === 3)
        for (let j = 0; j < 3; j++)
          chain(a, (len - 0.57 - j * 0.24) * (i === 0 ? -1 : 1), 4.51, 0.29, 2 + r() * 1.9)
    }
    a.mesh(wall, material)
  }
  if (intro) {
    let b = new Form()

    for (let j = 0; j < 4; j++) {
      let x = -w + 0.49 + j * 0.226,
        y = 1.31 - 0.078 * j
      b.block(x, y, -1.886 - 0.176 * j, 0.273, 2 * y, 0.164, 0x442819, 0.011, 1, 0.031, 0.64, 0.24, 0.07)
    }
    b.block(-w + 0.848, 0.49, -1.939, 1.28, 0.106, 0.208, iron, 0.01, 2, 0, 0.64, 0.24)
    b.block(-w + 0.848, 1.401, -2.211, 1.23, 0.106, 0.211, iron, 0.01, 2, 0, 0.64, 0.24)
    room.obstacles.push({ x: -w + 0.712, z: -1.96, rx: 0.711, rz: 0.39, high: true })
    b.block(-w + 0.29, 1.29, -2.98, 0.39, 2.54, 0.29, 0x2a1d18, 0.01, 1, 0, -0.27, -0.22)
    b.mesh(root, material)
    cell(room)
  }
  return room
}
export { lamp, chain, column, arch, sconce, shade, iron, gold, oak, slate, limestone }

import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import face from 'three/examples/fonts/droid/droid_serif_regular.typeface.json'
const font = new FontLoader().parse(face)
function inscription(parent, lines) {
  let plinth = group(parent, 0, 1.04, 0)
  plinth.rotation.x = -0.98
  let s = new Form()
  s.block(0, 0, -0.06, 1.31, 0.78, 0.142, 0x4c4641, 0.04)
  s.block(0, 0, 0.012, 1.23, 0.702, 0.039, 0x322d2c, 0.015)
  for (let j of [-1, 1])
    for (let k of [-1, 1]) s.ball(k * 0.553, j * 0.286, 0.034, 0.018, 0.018, 0.011, gold, 2)
  lines.forEach((line, i) => {
    let g = new TextGeometry(line, {
      font,
      size: 0.058,
      depth: 0.005,
      curveSegments: 3,
      bevelEnabled: false,
    })
    g.computeBoundingBox()
    let w = g.boundingBox.max.x,
      k = min(1, 1.05 / w),
      b = g.attributes.position
    for (let j = 0; j < b.count; j++) {
      s.p.push(
        (b.getX(j) - w * 0.5) * k,
        0.106 * (0.5 * (lines.length - 1) - i) - 0.029 + b.getY(j) * k,
        0.034 + b.getZ(j),
      )
      s.c.push(0.9, 0.77, 0.56)
      s.m.push(6)
    }
    g.dispose()
  })
  s.mesh(plinth, material)
  return plinth
}
export function burn(room, prop) {
  if (prop.lit) return
  prop.lit = true
  prop.age = 0
  let l = lamp(
    room,
    prop.x,
    prop.type === 'brazier' ? 0.93 : 0.52,
    prop.z,
    prop.type === 'brazier' ? 3.5 : 5.28,
    prop.type === 'brazier' ? 1.9 : 2.95,
  )
  prop.light = l
}
export function furnish(room, info, saved = {}) {
  let { seed, root, r, w, h, links } = room,
    { style, final, way } = info,
    stone = style === 2 || style === 4 ? 0x736968 : slate
  let f = new Form(),
    watch = []
  room.walls[2].visible = false
  // Southern threshold is kept below the lens.
  for (let s of [-1, 1]) {
    let split = links[2] ? 1.08 : 0
    f.block(s * (w + split) * 0.5, 0.14, h + 0.173, w - split, 0.3, 0.5, 0x463933, 0.034)
    for (let i = 0; i < w - split; i += 0.81)
      f.block(s * (split + i + 0.4), 0.32, h + 0.173, min(0.793, w - split - i), 0.142, 0.56, slate, 0.025)
    if (links[2]) {
      f.block(s * 1.23, 0.243, h, 0.395, 0.51, 0.54, limestone, 0.04)
      f.block(s * 1.23, 0.53, h, 0.46, 0.096, 0.59, limestone, 0.014)
      f.rod([s * 1.23, 0.57, h], [s * 1.23, 0.82, h], 0.073, iron, 8, 2, 0.115)
      f.rod([s * 1.23, 0.82, h], [s * 1.23, 0.837, h], 0.138, gold, 8, 2)
    }
  }
  if (links[2])
    for (let j = 0; j < 7; j++)
      f.block(0, -0.126 - j * 0.079, h + j * 0.348, 2.17, 0.232, 0.353, shade(slate, 1 - j * 0.14), 0.015)
  function add(type, x, z, rx, rz, high = false) {
    let o = { type, x, z, rx, rz, high, id: room.props.length, age: 0 }
    room.props.push(o)
    let state = saved.props?.[o.id]
    let g = group(root, x, 0, z),
      a = new Form()
    o.g = g
    if (type === 'pillar') {
      let index = f.m.length
      column(f, x, z, 4.94, rx * 0.72, stone)
      for (let j = index; j < f.m.length; j++) f.m[j] = 10
    }
    if (type === 'coffin') {
      a.block(0, 0.17, 0, rx * 2, 0.34, rz * 2, stone, 0.05)
      a.block(0, 0.57, 0, rx * 1.73, 0.612, rz * 1.84, shade(stone, 0.86), 0.06)
      a.block(0, 0.899, 0, rx * 2, 0.146, rz * 2, limestone, 0.044)
      a.block(0, 1, 0, 0.106, 0.073, 1.39, slate, 0.014)
      a.block(0, 1, rz * 0.27, 0.67, 0.071, 0.105, slate, 0.013)
      for (let j of [-1, 1])
        for (let k of [-1, 1]) a.ball(j * rx * 0.81, 0.954, k * rz * 0.86, 0.047, 0.096, 0.05, gold, 2)
    }
    if (type === 'crate') {
      let W = rx * 1.92
      for (let i = 0; i < 6; i++)
        a.block(
          ((i - 2.5) * W) / 6,
          rx,
          0,
          W / 6 - 0.009,
          W,
          W * 0.918,
          shade(oak, 1 + 0.1 * sin(i * 4)),
          0.01,
          1,
        )
      for (let s of [-1, 1]) {
        a.block(0, rx + s * 0.392 * W, 0, W * 1.03, 0.104, W, 0x815633, 0.013, 1)
        for (let k of [-1, 1]) a.block(s * 0.418 * W, rx, k * 0.472 * W, 0.093, W, 0.068, 0x795134, 0.006, 1)
        a.block(0, rx, s * 0.483 * W, 0.096, W * 1.13, 0.048, 0x805431, 0.01, 1, 0, 0, 0, 0.74)
      }
    }
    if (type === 'pot') {
      a.loft(
        [
          [0, 0.128],
          [0.08, 0.182],
          [0.29, 0.247],
          [0.421, 0.213],
          [0.527, 0.103],
          [0.562, 0.1],
          [0.579, 0.123],
          [0.61, 0.124],
        ],
        11,
        0xbd7147,
      )
      a.rod([0, 0.609, 0], [0, 0.613, 0], 0.091, 0x1f1413, 11)
      for (let s of [-1, 1]) a.ring(0.193 * s, 0.417, 0, 0.081, 0.112, 0.022, 0x9a613c, 0)
      a.rod([0, 0.303, 0], [0, 0.34, 0], 0.245, 0x694033, 11, 0, 0.24)
    }
    if (type === 'brazier') {
      a.loft(
        [
          [0, 0.34],
          [0.072, 0.344],
          [0.188, 0.219],
          [0.238, 0.15],
          [0.69, 0.103],
          [0.787, 0.277],
          [0.929, 0.363],
          [0.975, 0.368],
        ],
        9,
        iron,
        2,
      )
      for (let i = 0; i < 9; i++) {
        let b = (i * tau) / 9
        a.rod(
          [sin(b) * 0.308, 0.869, cos(b) * 0.308],
          [sin(b) * 0.413, 1.096, cos(b) * 0.413],
          0.032,
          0x726456,
          6,
          2,
          0.012,
        )
      }
      a.rod([0, 0.975, 0], [0, 0.98, 0], 0.334, 0x261913, 9)
      for (let i = 0; i < 6; i++)
        a.block(0.12 * sin(i), 0.998, 0.12 * cos(i), 0.081, 0.072, 0.371, oak, 0.012, 1, 0, i)
    }
    if (type === 'note') {
      a.loft(
        [
          [0, 0.43],
          [0.12, 0.411],
          [0.245, 0.262],
          [0.696, 0.213],
          [0.86, 0.34],
        ],
        8,
        stone,
      )
      let wind = ['north', 'east', 'south', 'west'][way]
      let lines =
        seed === 6
          ? ['I left wax at the doors', 'where I felt a draught.', 'Listen for the bell.']
          : final
            ? ['Above the iron teeth', 'the sky is still there.']
            : [
                ['Press into the stone.', 'When the watch passes,', 'let the wick go dark.'],
                ['One stone on the flags', 'will draw them away.'],
                ['They will come', 'for a fallen brother.'],
                ['I heard the bell', 'from the ' + wind + '.'],
                ['I fed the coals.', 'They all came running.'],
                ['Step behind his cloak', 'when the iron goes still.'],
                ['The wind comes', 'from the ' + wind + '.'],
              ][seed % 7]
      o.lines = lines
      o.book = inscription(g, lines)
    }
    if (a.p.length) a.mesh(g, material)
    if (state === 2) {
      o.gone = true
      g.visible = false
    } else {
      room.obstacles.push(o)
      if (state === 1) burn(room, o)
    }
    return o
  }
  function candle(x, z, hgt = 0, num = 3) {
    for (let i = 0; i < num; i++) {
      let u = x + 0.111 * i,
        v = z + 0.076 * cos(i * 3),
        height = [0.25, 0.14, 0.092, 0.32][i % 4]
      f.rod([u, hgt, v], [u, hgt + height, v], 0.032, 0xd9c7ab, 7, 6)
      f.rod([u, hgt + height, v], [u + 0.003, hgt + height + 0.018, v], 0.006, 0x322217, 5, 1)
      for (let j = 0; j < 3; j++)
        f.ball(u + 0.039 * sin(j), hgt + 0.011, v + 0.021 * j, 0.079, 0.014, 0.071, 0xe6ceb4, 6)
    }
  }
  if (seed === 0) {
    chain(f, -w + 0.26, 4.4, 1.69, 3.56)
    add('pot', -w + 0.39, 2.38, 0.26, 0.26)
    candle(0.91, h - 0.27)
    f.mesh(root, material)
    return []
  }
  // A trail of wax, visible from either approach.
  let xx = dirs[way][0] * (w - 0.34),
    zz = dirs[way][1] * (h - 0.38)
  if (way % 2) zz = -1.54
  else xx = -1.89
  candle(xx, zz, 0, 4)
  room.wind = { x: xx, z: zz }
  const post = (x, z) => add('pillar', x, z, 0.472, 0.472, true),
    tomb = (x, z) => add('coffin', x, z, 0.61, 1.17),
    box = (x, z) => add('crate', x, z, 0.49, 0.49),
    jar = (x, z) => add('pot', x, z, 0.27, 0.27),
    bowl = (x, z) => add('brazier', x, z, 0.38, 0.38)
  let X = w * 0.49,
    Z = h * 0.47
  if (info.hall) return passage(room, f, add, stone)
  if (final) {
    for (let x of [-2.49, 2.49]) for (let z of [-3.56, 0, 3.56]) post(x, z)
    for (let j of [-1, 1]) bowl(1.75 * j, -h + 1.29)
    for (let i = 0; i < 9; i++)
      f.block(0, 0.051 + i * 0.096, -h + 2.387 - i * 0.317, 2.062, 0.149, 0.334, 0x9c9087, 0.021)
    for (let j = 0; j < 13; j++)
      f.rod(
        [-0.96 + j * 0.16, 3.05, -h],
        [-0.96 + j * 0.16, 2.71 - abs(j - 6) * 0.06, -h],
        0.039,
        iron,
        5,
        2,
        0.002,
      )
    outlook(room)
    room.lights.unshift({ x: 0, y: 2.14, z: -h - 1.68, power: 6.7, radius: 5.9, color: [1, 0.816, 0.582] })
  } else if (style === 0) {
    post(-X, -Z * 0.45)
    post(X, -Z * 0.45)
    box(-X, Z)
    jar(-X + 0.82, Z)
    bowl(X, Z)
    if (seed !== 6) {
      box(X + 0.31, Z + 1.1)
      post(0.3, 0)
    }
  } else if (style === 1) {
    for (let s of [-1, 1]) {
      post(s * X, -Z)
      post(s * X, Z)
      tomb(s * X, 0)
      candle(s * X - 0.13, 0, 0.989)
    }
  } else if (style === 2) {
    for (let s of [-1, 1]) {
      post(-X, s * Z)
      post(X, s * Z)
      chain(f, s * X + 0.32, 4.67, s * Z, 3.1)
    }
    bowl(0.12, 0.16)
    box(X + 0.21, 0.5)
    jar(X + 0.26, -0.34)
  } else if (style === 3) {
    for (let x of [-X, X]) {
      box(x, 0.63)
      box(x, -0.448)
      box(x + 0.98, -0.448)
      jar(x + 0.48, 1.57)
      post(x, -Z)
    }
    bowl(-1.25, Z)
  } else if (style === 4) {
    for (let z of [-Z, Z]) {
      post(0, z)
      jar(-0.742, z)
    }
    tomb(-X, 0.07)
    tomb(X, -0.1)
    bowl(X, Z)
  } else if (style === 5) {
    for (let s of [-1, 1]) {
      tomb(X * s, Z * s)
      post(X * s, -Z * s)
      bowl(s * X, 0)
    }
    post(0, 0)
  } else {
    for (let s of [-1, 1]) {
      post(-X, s * Z)
      post(X, s * Z)
      post(s * X, 0)
    }
    for (let i = -2; i <= 2; i++) chain(f, 3.42 * sin(0.51 * i), 4.58, -h + 0.41, 3.62 - 0.87 * cos(i * 5))
  }
  if (!final && seed % 3 !== 2) {
    let sign = way === 0 ? 1 : -1
    add('note', sign * 2.15, -h + 0.98, 0.66, 0.41)
  }
  decorate(room, info, add)
  // Spent sconces, shuttered openings and cold braziers.
  let sx = links[0] ? -1.62 : 0.3
  if (way === 0) sx = 1.45
  if (!final) {
    if (room.staffed) {
      sconce(f, sx, 2.14, -h + 0.07)
    }
    if (!links[1] || !links[3] || style === 1 || style === 4) {
      let side = links[1] ? -1 : 1
      for (let j = -2; j <= 2; j++) {
        f.block(side * (w - 0.094), 2.98, 2.58 + j * 0.196, 0.12, 1.64, 0.166, 0x291e1a, 0.021, 1)
        f.block(side * (w - 0.16), 2.98, 2.58 + j * 0.196, 0.062, 1.63, 0.034, iron, 0.007, 2)
      }
      for (let i of [-1, 1])
        f.block(side * (w - 0.154), 2.98 + i * 0.79, 2.58, 0.33, 0.136, 1.34, limestone, 0.019)
    }
    if (seed % 4 === 2 || seed === 6) bowl(w - 0.85, -h + 1.25)
    else bowl(-w + 0.86, h - 1.26)
  }
  for (let i = 0; i < 83; i++) {
    let x = (r() - 0.5) * (w * 2 - 0.26),
      z = (r() - 0.5) * (h * 2 - 0.26)
    if (i % 2) x = (w - 0.22 - r() * 0.45) * (i % 4 === 1 ? 1 : -1)
    let rad = r() ** 3 * 0.106 + 0.012
    f.block(
      x,
      0.009,
      z,
      rad * 1.54,
      rad * 0.61,
      rad * 0.94,
      shade(stone, 0.55 + r() * 0.49),
      0.008,
      0,
      0.013,
      r() * 5,
      0.23,
    )
  }
  if (seed % 2 === 1) {
    let x = w - 0.75,
      z = h - 1.95
    for (let i = 0; i < 5; i++)
      f.block(
        x - 0.19 * i,
        0.13 + r() * 0.129,
        z,
        0.13,
        0.106,
        1.27 + r() * 0.78,
        shade(oak, 0.6 + r() * 0.48),
        0.01,
        1,
        0.01,
        r() * 1.23,
        0.13,
        0.36,
      )
  }
  f.mesh(root, material)
  if (room.quiet) return watch
  let zLine = style === 0 ? 0.51 : style === 4 ? 1.66 : -1.56
  const patrol = (...pts) => watch.push(pts.map(([x, z]) => ({ x, z })))
  if (info.id === 6) patrol([-2.15, 0.55], [3.24, 0.55], [3.24, 2.11], [-0.8, 1.62])
  else if (final) {
    patrol([-3.67, -2.01], [3.67, -2.01], [3.67, 1.77], [-3.67, 1.77])
    patrol([1.27, 2.61], [-1.29, 2.45])
  } else {
    patrol([w - 1.13, zLine], [-w + 1.12, zLine], [-w + 1.14, 1.54], [w - 1.14, 1.54])
    // Keep route IDs stable for older checkpoints. Reserve a second
    // watch for staffed chambers and the central junction.
    if ((room.staffed || seed === 17) && seed % 3 !== 1)
      patrol([-0.95, h - 1.34], [-1.04, 1.15], [0.91, -h + 1.51], [1.18, 1.86])
  }
  return watch
}

// The narrow passages share the exact thresholds and collision scale of
// the chambers. Build in longitudinal coordinates so either orientation
// keeps the same rhythm of bays and side recesses.
function passage(room, f, add, stone) {
  const { w, h, r, root, seed } = room,
    long = w > h,
    span = max(w, h),
    half = min(w, h)
  let point = (across, along) => (long ? [along, across] : [across, along])
  function block(x, y, z, sx, sy, sz, color, mat = 0, bevel = 0.012) {
    let [u, v] = point(x, z)
    f.block(u, y, v, long ? sz : sx, sy, long ? sx : sz, color, bevel, mat, 0.004)
  }
  const pattern = seed % 4
  const side = long ? -1 : seed % 2 ? 1 : -1
  let n = span > 8.2 ? 4 : 3
  for (let i = 0; i < n; i++) {
    let offset = ((i - (n - 1) * 0.5) * (span * 2 - 4.13)) / (n - 1)
    for (let sign of [-1, 1]) {
      if (!room.quiet && sign === side) {
        // Corbels leave the path along this stretch of wall unobstructed.
        for (let j = 0; j < 5; j++) {
          let depth = 0.16 + j * 0.122
          block(
            sign * (half - depth * 0.5),
            2.24 + j * 0.181,
            offset,
            depth,
            0.179,
            0.45 + 0.079 * j,
            shade(stone, 0.87 + j * 0.039),
            10,
          )
        }
        block(sign * (half - 0.371), 3.12, offset, 0.811, 0.142, 0.833, limestone, 10)
        continue
      }
      if (long && sign === 1) {
        block(half - 0.052, 0.285, offset, 0.37, 0.572, 0.48, slate)
        block(half - 0.052, 0.564, offset, 0.41, 0.088, 0.536, stone)
        continue
      }
      let x = sign * (half - 0.092)
      let [px, pz] = point(x, offset)
      add('pillar', px, pz, 0.297, 0.297, true)
      block(x, 0.174, offset, 0.494, 0.35, 0.656, slate)
      block(x, 2.695, offset, 0.663, 0.143, 0.722, limestone)
      for (let j = 0; j < 5; j++)
        block(
          x - sign * (0.091 + j * j * 0.015),
          2.871 + j * 0.167,
          offset,
          0.52,
          0.164,
          0.544,
          shade(stone, 1.13 - 0.048 * j),
          10,
        )
      if (i === (sign > 0 ? n - 1 : 0) || (pattern === 2 && i === 1)) {
        let [u, v] = point(x - sign * 0.21, offset - 0.488)
        chain(f, u, 3.48, v, 2.28 + 0.68 * r())
      }
    }
  }
  // Cross-set flags and a recessed runnel along one wall.
  for (let s of [-1, 1]) {
    let side = s * (half - 0.611)
    for (let j = -span + 0.185; j < span; j += 0.395)
      block(side, 0.004, j, 0.161, 0.019, 0.386, 0x342e29, 0, 0.004)
    if (pattern !== 3) block(side, 0.012, 0, 0.078, 0.012, span * 1.99, 0x29262a, 7, 0.002)
  }
  let off = (half - 0.067) * side
  let z = n === 4 ? 0 : -1.983
  block(off, 2.414, z, 0.116, 1.334, 0.842, 0x30201a, 1)
  for (let y of [1.69, 3.135]) block(off - side * 0.059, y, z, 0.251, 0.174, 1.146, slate)
  for (let i = -2; i <= 2; i++) block(off - side * 0.091, 2.42, z + i * 0.179, 0.06, 1.35, 0.036, iron, 2)
  if (seed % 3 !== 2) {
    let [a, b] = point(-side * (half - 0.425), span * 0.343)
    add('pot', a, b, 0.253, 0.259)
  }
  if (!room.quiet) {
    // A patrol needs space to go by. Leave a continuous recess behind
    // the piers so she can slip along the wall from either entrance.
    for (let end of [-1, 1]) {
      const along = end * span * 0.396,
        across = side * (half - 1.29)
      let [a, b] = point(across, along)
      add('pillar', a, b, 0.396, 0.396, true)
      block(across, 0.194, along, 0.767, 0.386, 0.767, slate, 10, 0.052)
      block(across, 0.409, along, 0.793, 0.097, 0.793, stone, 10, 0.034)
      block(across, 2.57, along, 0.801, 0.173, 0.801, limestone, 10, 0.028)
      for (let j = 0; j < 4; j++)
        block(across + side * j * 0.247, 2.746 + 0.145 * j, along, 0.724, 0.191, 0.682, stone, 10)
    }
  } else if (seed % 3 === 1) {
    let [a, b] = point(side * (half - 0.552), -span * 0.41)
    add('crate', a, b, 0.45, 0.45)
  }
  for (let j = 0; j < 56; j++) {
    let size = 0.018 + r() ** 3 * 0.073
    block(
      (j % 2 ? 1 : -1) * (half - 0.191 - r() * 0.58),
      0.014,
      (r() - 0.5) * span * 1.81,
      size,
      size * 0.61,
      size * 1.586,
      shade(stone, 0.49 + r() * 0.37),
    )
  }
  f.mesh(root, material)
  if (room.quiet) return []
  return [
    [0.08, -0.68, -0.19, -0.37].map((p, i) => {
      let [x, z] = point(side * p, [0.635, 0.08, -0.672, -0.04][i] * span)
      return { x, z }
    }),
  ]
}
