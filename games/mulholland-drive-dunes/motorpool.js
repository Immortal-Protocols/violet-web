import { PI, TAU, sin, cos } from './core.js'
const rust=0xa04222

const soot = 0x211c20,
  iron = 0x52423b,
  bone = 0xecd1a0,
  red = 0xc22a16,
  nick = 0xaf9782
const signs = [-1, 1]

// Chevron tread, lugs, bead-lock hoops and chipped hub caps. The tyre itself
// remains inside the original steering and collision frame.
export function tread(b, r, paint, war) {
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16
    for (const s of signs) {
      const p = (u, t, d) => [u * s, cos(a + t) * d, sin(a + t) * d]
      const q = p(0.139, 0.119, r * 1.046),
        v = p(0.018, -0.009, r * 1.055)
      b.tube(v, q, 0.037, 0.04, i % 3 ? 0x352b26 : 0x42332c, 0, 4)
      if (i % 2 === 0) b.tube(p(0.164, 0.12, r * 0.69), p(0.18, 0.12, r * 0.69), 0.018, 0.015, nick, 8, 4)
    }
  }
  for (const s of signs) {
    b.tube([s * 0.17, 0, 0], [s * 0.19, 0, 0], r * 0.26, r * 0.23, paint, 3, 8)
    if (war) b.tube([s * 0.19, 0, 0], [s * 0.298, 0, 0], 0.088, 0.009, nick, 8, 6)
  }
}
function blower(b, H, z) {
  b.box(0, H + 0.093, z, 0.86, 0.18, 0.72, soot)
  b.box(0, H + 0.206, z, 0.65, 0.26, 0.52, iron, 8)
  for (let j = 0; j < 5; j++) b.box(0, H + 0.195, z - 0.218 + j * 0.109, 0.716, 0.203, 0.045, nick, 8)
  b.box(0, H + 0.361, z, 0.68, 0.13, 0.418, soot)
  b.box(0, H + 0.482, z - 0.102, 0.83, 0.218, 0.57, nick, 8)
  for (let i = -1; i <= 1; i++) {
    let x = i * 0.249
    b.tube([x, H + 0.493, z - 0.36], [x, H + 0.493, z - 0.43], 0.107, 0.113, iron, 8, 9)
    b.tube([x, H + 0.493, z - 0.42], [x, H + 0.493, z - 0.441], 0.093, 0.092, soot, 0, 9)
  }
  for (const s of signs)
    for (let j = 0; j < 3; j++) {
      const d = z + j * 0.168 - 0.16
      b.tube(
        [s * 0.32, H + 0.191, d],
        [s * (0.56 + 0.05 * j), H + 0.002, d + 0.075],
        0.067,
        0.049,
        j === 1 ? nick : iron,
        8,
        6,
      )
    }
}
function spare(b, x, y, z, r) {
  b.tube([x, y, z], [x, y + 0.225, z], r, r, soot, 0, 16)
  b.tube([x, y + 0.225, z], [x, y + 0.247, z], r * 0.6, r * 0.53, iron, 8, 12)
  b.tube([x, y + 0.246, z], [x, y + 0.256, z], r * 0.38, r * 0.37, soot, 0, 10)
  for (let i = 0; i < 14; i++) {
    let a = (TAU * i) / 14
    b.tube(
      [x + r * cos(a), y + 0.02, z + r * sin(a)],
      [x + r * cos(a + 0.111), y + 0.213, z + r * sin(a + 0.111)],
      0.032,
      0.024,
      0x52423b,
      0,
      4,
    )
  }
  for (let s of signs)
    b.tube(
      [x - r * 0.89, y + 0.27, z - s * 0.61 * r],
      [x + 0.9 * r, y + 0.27, z + s * 0.61 * r],
      0.031,
      0.032,
      0xa6774a,
      0,
      4,
    )
}
function carry(b, x, y, z, c) {
  b.box(x, y + 0.161, z, 0.362, 0.328, 0.65, c, 3)
  for (const s of signs) {
    b.box(x + s * 0.145, y + 0.327, z, 0.036, 0.023, 0.642, iron, 3)
    b.box(x, y + 0.17, z + s * 0.21, 0.378, 0.35, 0.051, soot, 0)
    b.tube(
      [x - 0.123, y + 0.339, z + s * 0.155],
      [x + 0.123, y + 0.339, z - s * 0.155],
      0.021,
      0.021,
      nick,
      8,
      5,
    )
  }
  b.tube([x, y + 0.17, z + 0.31], [x, y + 0.17, z + 0.366], 0.082, 0.08, soot, 0, 7)
}
export function salvage(b, type, W, L, H, top, paint) {
  const main = type === 'hero',
    truck = type === 'armor',
    hound = type === 'interceptor'
  const raider = type === 'police' || truck || hound

  const bar = (p, q, r = 0.045, c = iron, k = 8) => b.tube(p, q, r, r, c, k, 6)

  if (main || type === 'police' || hound || truck) blower(b, H, -1.783)
  for (let s of signs) {
    const x = W * s
    // Steel sill and patched door, folded top rail, four protruding bolts.
    bar([x, 0.325, -0.978], [x, 0.325, 0.95], 0.08, soot)
    b.box(x * 1.014, 0.562, 0, 0.067, 0.374, 1.59, main ? 0x413633 : iron, 3)
    for (const k of signs) {
      bar([x * 1.055, 0.376, -k * 0.71], [x * 1.055, 0.736, k * 0.71], 0.037, main ? 0x93612e : nick)
      for (const u of signs)
        bar([x * 1.027, 0.56 + 0.143 * u, k * 0.738], [x * 1.075, 0.56 + 0.143 * u, k * 0.738], 0.027, bone)
    }
    for (let j = 0; j < 2; j++) {
      const depth = j ? 1.64 : -1.54
      bar([x * 1.018, H - 0.08, depth - 0.47], [x * 1.104, H + 0.04, depth - 0.328], 0.056)
      bar([x * 1.104, H + 0.04, depth - 0.328], [x * 1.104, H + 0.04, depth + 0.33], 0.055, soot)
      bar([x * 1.104, H + 0.04, depth + 0.33], [x * 1.018, H - 0.08, depth + 0.51], 0.052)
    }
    // Staggered bundle of swept stacks, with a dark throat in each lip.
    if (main || raider)
      for (let j = 0; j < (main ? 3 : 2); j++) {
        const X = x * 1.078,
          z = (main ? 0.364 : 0.59) + j * 0.174
        const y = H + (main ? 0.14 : 0.49) + 0.19 * j + (truck ? 0.71 : 0)
        bar([x * 0.97, 0.36, z - 0.18], [X, 0.61, z], 0.078, iron)
        bar([X, 0.61, z], [X, y - 0.16, z + 0.16], 0.076, j === 0 ? iron : nick)
        bar([X, y - 0.16, z + 0.16], [X * 1.077, y, z + 0.34], 0.079, nick)
        bar([X * 1.077, y, z + 0.34], [X * 1.079, y + 0.007, z + 0.351], 0.059, soot, 0)
        bar([X, y - 0.32, z + 0.135], [X, y - 0.255, z + 0.149], 0.091, soot, 0)
      }
    if (!main) {
      // Louvered glass and a roof skid.
      bar([s * 0.753, top + 0.08, -0.55], [s * 0.753, top + 0.08, truck || hound ? 2 : 0.756], 0.049, soot)
      bar([s * 0.741, top + 0.083, -0.55], [s * 0.921, H, -1.07], 0.058, iron)
    }
    // Low tubular bumper in front, a slanted pair of braces at the tail.
    bar([x * 0.8, 0.271, -L - 0.18], [x * 0.72, H * 0.82, -L - 0.17], 0.081, iron)
    bar([x * 0.8, 0.27, L + 0.14], [x * 0.99, H - 0.077, L - 0.057], 0.057, iron)
    if (raider) {
      const h = truck ? 0.8 : hound ? 0.59 : 0.43
      b.tube([x * 0.874, 0.62, -L - 0.23], [x * 1.119, 0.62 + h, -L - 0.474], 0.138, 0.008, bone, 8, 7)
      for (let i = 0; i < 4; i++) {
        let z = -0.537 + i * 0.317
        b.tube(
          [x * 0.784, top + 0.067, z],
          [x * (0.936 + 0.049 * i), top + 0.338 + (i % 2) * 0.231, z + 0.147],
          0.081,
          0.004,
          i % 2 ? bone : nick,
          8,
          5,
        )
      }
    }
  }
  bar([-W, 0.221, L + 0.116], [W, 0.221, L + 0.116], 0.072, soot)
  bar([-W, 0.474, -L - 0.218], [W, 0.474, -L - 0.218], 0.111, soot)
  if (main) {
    for (let s of signs) {
      b.box(s * 0.885, 1.052, 1.838, 0.207, 0.079, 1.19, 0xffb70c, 3)
      b.box(s * 0.707, 1.028, -1.65, 0.393, 0.098, 1.19, 0xffb70c, 3)
      bar([s * 0.845, 1.04, 0.516], [s * 0.771, 1.704, 0.635], 0.049, iron)
      bar([s * 0.771, 1.704, 0.635], [s * 0.84, 0.955, 1.773], 0.052, iron)
      bar([s * 0.812, 0.939, 1.209], [s * 0.804, 1.162, 1.389], 0.036)
      bar([s * 0.804, 1.162, 1.389], [s * 0.804, 1.124, 2.216], 0.036)
      b.box(s * 0.536, 0.957, 2.25, 0.377, 0.133, 0.09, soot)
      for (let k = 0; k < 3; k++)
        b.box(s * (0.536 + (k - 1) * 0.113), 0.966, 2.306, 0.071, 0.064, 0.015, red, 12)
    }
    bar([-0.77, 1.704, 0.635], [0.77, 1.704, 0.635], 0.041, iron)
    // Separate cargo shapes leave the seat backs and scarf visible.
    b.box(0, 0.98, 1.731, 1.636, 0.082, 1.099, 0x332924)
    spare(b, -0.255, 1.032, 1.753, 0.494)
    carry(b, 0.487, 1.022, 1.664, red)
    bar([-0.783, 0.397, 2.683], [0.783, 0.397, 2.683], 0.052, iron)
    for (let s of signs) {
      bar([s * 0.414, 0.18, 2.699], [s * 0.414, 0.526, 2.694], 0.046, nick)
      bar([s * 0.44, 0.31, 2.68], [s * 0.704, 0.22, 2.68], 0.041, iron)
      const x = s * 0.91
      bar([x, 0.41, 2.45], [x, 0.401, 2.806], 0.102, nick)
      bar([x, 0.401, 2.804], [x, 0.401, 2.822], 0.081, soot, 0)
    }
  } else {
    for (let j = 1; j <= 3; j++) {
      let d = j / 4
      const height = H + (top - H) * d
      const f = -1.093 + d * (hound || truck || type === 'wagon' ? 0.362 : 0.519)
      bar([-0.831, height, f], [0.831, height, f], 0.034, j === 2 ? nick : iron)
    }
    if (raider) {
      const face = truck ? 0x803c25 : hound ? 0x974023 : 0x2e2727
      for (let j = -4; j <= 4; j++) {
        let x = j * 0.199,
          tip = 0.207 + 0.105 * Math.abs(j)
        b.tube(
          [x, 0.49, -L - 0.216],
          [x, 0.49 - tip * 0.41, -L - 0.495 + 0.037 * Math.abs(j)],
          0.086,
          0.012,
          bone,
          8,
          4,
        )
        b.box(x, 0.736, -L - 0.134, 0.104, 0.435, 0.104, face, 3)
      }
      bar([-0.807, 0.863, -L - 0.202], [0.807, 0.863, -L - 0.202], 0.061, nick)
      for (let s of signs)
        for (let j = 0; j < 2; j++) {
          let x = s * (0.24 + j * 0.334)
          bar([x, top + 0.159, -0.465], [x, top + 0.159, -0.679], 0.152, soot, 0)
          bar([x, top + 0.159, -0.68], [x, top + 0.159, -0.685], 0.109, j ? red : bone, j ? 10 : 28)
        }
      if (hound) spare(b, 0.123, top + 0.214, 1.521, 0.49)
      else if (!truck)
        for (let j = 0; j < 5; j++)
          bar(
            [-0.651, top - 0.405 + j * 0.099, 1.234 - j * 0.102],
            [0.651, top - 0.405 + j * 0.099, 1.234 - j * 0.102],
            0.043,
            iron,
          )
      if (truck) {
        // The heavy rig carries a banded cistern high on the rear bed.
        b.tube([0, top + 0.579, 0.73], [0, top + 0.579, 2.561], 0.665, 0.664, 0xb7602d, 3, 12)
        for (const z of [0.786, 1.104, 2.145, 2.486])
          b.tube([0, top + 0.579, z], [0, top + 0.579, z + 0.077], 0.736, 0.736, soot, 0, 12)
        for (let s of signs) {
          bar([s * 0.782, top - 0.18, 1.198], [s * 0.782, top + 1.21, 1.21], 0.124, iron)
          bar([s * 0.782, top + 1.21, 1.21], [s * 0.836, top + 1.481, 1.38], 0.123, nick)
          bar([s * 0.836, top + 1.481, 1.38], [s * 0.841, top + 1.492, 1.386], 0.101, soot, 0)
          bar([s * 0.72, top + 0.018, 2.423], [s * 0.75, top + 0.058, 0.487], 0.082, iron)
          b.tube([s * 0.474, top + 0.37, 0.737], [s * 0.474, top + 0.612, 0.107], 0.118, 0.28, iron, 8, 9)
          b.tube([s * 0.474, top + 0.612, 0.099], [s * 0.474, top + 0.619, 0.09], 0.235, 0.236, soot, 0, 9)
          bar([s * 0.474, top, 0.56], [s * 0.474, top + 0.482, 0.641], 0.067)
        }
      }
    } else {
      spare(b, 0.123, top + 0.085, 0.127, 0.394)
      if (type === 'wagon') carry(b, -0.361, top + 0.077, 1.254, rust)
    }
  }
  if (main || raider) {
    let x = main ? -0.72 : -0.679,
      z = main ? 2.11 : 1.63,
      h = main ? 2.878 : top + (truck ? 1.57 : 1.27)
    bar([x, 0.81, z - 0.244], [x, h, z], 0.023, soot, 0)
    for (let i = 0; i < 2; i++) bar([x, h - 0.36 * i - 0.07, z], [x, h - 0.36 * i, z], 0.042, nick)
    pennant(
      b,
      x,
      h,
      z,
      main ? red : hound ? bone : 0x262022,
      main ? 0.929 : truck ? 1.75 : 1.38,
      main ? 0.454 : 0.516,
      72,
      main ? -1 : 1,
    )
  }
}
// Folded, torn cloth with a bright central chevron. The vertex program carries
// each fold with the car and holds the hoist edge on the pole.
export function pennant(b, x, y, z, color, length, height, kind, dir = 1) {
  const p = (i, f) => {
    const d = i / 10,
      tail = 1 - Math.max(0, d - 0.62) * Math.sin(PI * f) * 0.68
    return [
      x + dir * ((kind === 72 && dir < 0 ? 0.258 : 0.553) * d + 0.083 * Math.sin(d * 8.1)),
      y - height * f - 0.138 * d * d,
      z + length * d * tail,
      d,
      f,
    ]
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 10; i++) {
      const c = i == 1 || (i === 3 && j > 0 && j < 3) ? (color === bone ? red : bone) : color
      b.q(p(i, j * 0.25), p(i + 1, j * 0.25), p(i + 1, j * 0.25 + 0.25), p(i, j * 0.25 + 0.25), c, kind)
    }
}
