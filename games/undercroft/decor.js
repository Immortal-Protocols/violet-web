import { Form, PI, tau, cos, sin, clamp, mix, smooth, abs, min, max, group, rng } from './shapes.js'
import { material } from './render.js'
const horn = 0xb09873,
  soot = 0x4c3930,
  rust = 0x654233,
  pewter = 0x7c7063,
  sand = 0x887367
function bones(f, x, y, z, q) {
  f.at(x, y, z, q)
  f.ball(0, 0.112, 0, 0.102, 0.109, 0.102, horn)
  f.ball(0, 0.071, 0.044, 0.083, 0.047, 0.076, horn)
  f.block(0, 0.033, 0.082, 0.092, 0.049, 0.084, horn, 0.015)
  for (let s of [-1, 1]) {
    f.ball(s * 0.041, 0.094, 0.089, 0.028, 0.031, 0.022, 0x2b201a)
    f.rod([s * 0.076, 0.017, -0.126], [s * 0.171, 0.017, -0.486], 0.018, horn)
    f.ball(s * 0.174, 0.026, -0.478, 0.034, 0.021, 0.042, horn)
  }
  f.ball(0, 0.058, 0.115, 0.012, 0.016, 0.008, soot)
  for (let i = 0; i < 5; i++) f.block((i - 2) * 0.016, 0.04, 0.127, 0.011, 0.024, 0.013, horn)
  f.at(0, 0, 0)
}
function drape(f, x, y, z, len, w, clr) {
  const col = (c, k) => [(k * (c >> 16)) / 255, (k * ((c >> 8) & 255)) / 255, (k * (c & 255)) / 255]
  let prev
  for (let i = 0; i <= 22; i++) {
    let u = i / 22 - 0.5,
      b = sin(i * 1.36) * 0.036 + 0.039 * sin(i * 0.62)
    let end = len - 0.102 * abs(u) - 0.16 * (i % 4 === 1 ? 1 : 0) - 0.27 * (i === 3 || i === 16 ? 1 : 0)
    let rows = [0, 0.12, 0.16, 0.89, 0.926, 1].map((v, j) =>
      f.point([
        x + u * w * (1 + v * 0.16) + 0.047 * v * v,
        y - v * end,
        z + b * (1 + v * 0.69) + 0.072 * v * v,
      ]),
    )
    if (prev)
      for (let j = 0; j < 5; j++)
        f.quad(
          prev[j],
          prev[j + 1],
          rows[j + 1],
          rows[j],
          col(j === 1 || j === 3 || i === 2 || i === 21 ? 0xb78942 : clr, 0.74 + 0.25 * cos(i * 1.32)),
          3,
        )
    prev = rows
  }
  f.rod([x - w * 0.72, y, z], [x + w * 0.72, y, z], 0.03, pewter, 7, 2)
  for (let s of [-1, 1]) f.ball(x + s * w * 0.72, y, z, 0.052, 0.061, 0.052, horn, 2)
}
function cask(f, x, z, rad, h) {
  let a = new Form()
  a.loft(
    [
      [0, rad * 0.85],
      [0.11 * h, rad * 0.94],
      [0.48 * h, rad],
      [0.9 * h, rad * 0.935],
      [h, rad * 0.85],
    ],
    14,
    0x7a5033,
    1,
  )
  for (let i = 0; i < 14; i++) {
    let k = (i * tau) / 14
    for (let j of [0, 1])
      a.rod(
        [sin(k) * rad * 0.86, j * h, cos(k) * rad * 0.86],
        [sin(k) * rad, h * 0.5, cos(k) * rad],
        0.01,
        0x3e261b,
        5,
        1,
      )
  }
  for (let i of [0.113, 0.32, 0.71, 0.89]) {
    let r = rad * (i === 0.113 || i === 0.89 ? 0.969 : 1.015)
    a.rod([0, i * h - 0.032, 0], [0, i * h + 0.032, 0], r, 0x4d4642, 14, 2)
  }
  for (let j = -2; j < 3; j++)
    a.block(j * rad * 0.276, h, 0, 0.25 * rad, 0.014, rad * (1.51 - 0.13 * j * j), 0x90684a, 0.003, 1)
  for (let i = 0; i < a.p.length; i += 3) {
    f.p.push(x + a.p[i], a.p[i + 1], z + a.p[i + 2])
    f.c.push(a.c[i], a.c[i + 1], a.c[i + 2])
    f.m.push(a.m[i / 3])
  }
}
function gibbet(room, x, z) {
  const a = new Form(),
    root = group(room.root, x, 4.83, z)
  for (let i = 0; i < 15; i++) a.ring(0, -i * 0.117, 0, 0.054, 0.079, 0.012, pewter, 2, (i % 2) * 1.52, 7)
  for (let i = 0; i < 13; i++) {
    let k = (i * tau) / 13,
      u = 0.464 * sin(k),
      v = 0.464 * cos(k)
    a.rod([u, -3.62, v], [u, -2.16, v], 0.026, pewter, 5, 2)
    a.rod([u, -2.16, v], [0, -1.73, 0], 0.02, pewter, 5, 2)
  }
  for (let y of [-2.16, -2.68, -3.58]) {
    for (let i = 0; i < 13; i++) {
      let k = (tau * i) / 13,
        j = (tau * (i + 1)) / 13
      a.rod([0.47 * sin(k), y, 0.47 * cos(k)], [0.47 * sin(j), y, 0.47 * cos(j)], 0.052, soot, 6, 2)
    }
  }
  a.rod([0, -3.71, 0], [0, -3.61, 0], 0.519, rust, 13, 1)
  bones(a, 0.1, -3.61, 0.11, 0.91)
  a.mesh(root, material)
  room.hanging.push({ root, x, z, v: 0, tilt: 0 })
}
export function decorate(room, info, add) {
  let { w, h, seed, root } = room,
    { style, links, final } = info,
    r = rng(seed * 759 + 1649),
    f = new Form()
  room.hanging = []
  // Header masonry with a stepped cornice, stone ribs, iron drops and banners.
  for (let i of [0, 1, 3]) {
    let length = i ? h : w
    f.at(i === 1 ? w : i === 3 ? -w : 0, 0, i ? 0 : -h, (-i * PI) / 2)
    for (let y of [3.31, 3.46])
      f.block(0, y, 0.08, length * 2, 0.112, y === 3.31 ? 0.335 : 0.425, sand, 0.019)
    for (let side of [-1, 1]) {
      let x = (length - 1.43) * side
      if (seed % 3 === 0 || style === 5 || final)
        drape(f, x, 3.46, 0.262, 1.61 + r() * 0.87, 1.08, seed % 4 ? 0x792728 : 0x37313a)
      if (i === 0 || style === 1) {
        f.block(x, 2.74, 0.172, 0.38, 0.97, 0.38, 0x826e5f, 0.047)
        for (let j = 0; j < 3; j++)
          f.block(
            x,
            3.11 + j * 0.116,
            0.26 + j * 0.05,
            0.41 + j * 0.067,
            0.153,
            0.48 + j * 0.09,
            sand,
            0.017,
          )
        for (let j = 0; j < 6; j++) {
          let k = 0.122 + 0.23 * j
          f.block(
            x,
            3.45 + sin(k) * 1.68,
            1.89 - 1.61 * cos(k),
            0.351,
            0.416,
            0.334,
            0x977869,
            0.03,
            0,
            0.013,
            0,
            k,
          )
        }
      }
    }
  }
  f.at(0, 0, 0)
  if (style === 1 || style === 4 || style === 6) {
    for (let o of room.props) if (o.type === 'coffin') bones(f, o.x + 0.29, 0.985, o.z + 0.49, 0.32 + r())
  }
  if (!final && style === 3) {
    for (let s of [-1, 1])
      for (let j = 0; j < 2; j++) {
        let x = (w - 0.678) * s,
          z = 1.46 + j * 0.91
        cask(f, x, z, 0.413, 1.107)
        room.obstacles.push({ x, z, rx: 0.39, rz: 0.39, type: 'barrel' })
      }
  }
  if (((style === 0 && seed !== 6) || style === 4 || style === 6) && !final) {
    for (let s of [-1, 1]) {
      let x = (w - 0.88) * s,
        z = -h + 2.38
      gibbet(room, x, z)
      room.obstacles.push({ x, z, rx: 0.43, rz: 0.43, type: 'cage', high: true })
    }
  }
  // Sweep uneven blades of straw into the edges of storerooms.
  if (style === 0 || style === 3 || style === 5) {
    for (let i = 0; i < 160; i++) {
      let a = r() * PI,
        x = (w - 0.32 - r() ** 2 * 1.72) * (i % 2 ? 1 : -1),
        z = h - 1.65 + (r() - 0.5) * 2.61
      f.rod(
        [x, 0.022, z],
        [x + 0.39 * sin(a), 0.011, z + 0.38 * cos(a)],
        0.007,
        i % 2 ? 0xa77847 : 0x73563e,
        3,
        1,
      )
    }
  }
  if (style === 2 || style === 6) {
    for (let x of [-1.69, 1.69]) {
      for (let j = 0; j < 21; j++)
        f.block(
          x,
          0.006,
          -h + (j + 0.5) * ((h * 2) / 21),
          0.61,
          0.016,
          (h * 2) / 21 - 0.02,
          0x424651,
          0.007,
          7,
        )
      for (let s of [-1, 1]) f.block(x + s * 0.334, 0.018, 0, 0.064, 0.06, h * 2, 0x5f5043, 0.013, 2)
      for (let k = -1; k <= 1; k++)
        for (let j = -3; j < 4; j++)
          f.block(x, 0.043, h * 0.62 * k + j * 0.113, 0.648, 0.053, 0.049, soot, 0.009, 2)
    }
  }
  if (style === 5 || final) {
    for (let j = 0; j < 20; j++) {
      let k = r() * 0.9 + 0.08
      let x = (0.95 + r() * 0.38) * (j % 2 ? 1 : -1),
        z = r() * h * 1.86 - h * 0.93
      f.rod([x, 0.027, z], [x + 0.096, 0.063, z - 0.147], 0.016, 0x8b4b33, 6)
    }
  }
  if (seed % 2 === 1 && style !== 6) bones(f, -w + 0.48, 0.021, h - 1.16, -0.56)
  f.mesh(root, material)
}
