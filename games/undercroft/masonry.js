import { PI, sin, cos, abs, rgb, min, max } from './shapes.js'

// Broken arrises, a recessed bed and a weathered face. Only the exposed
// surfaces need geometry. Each block is keyed to the room's local frame.
export function ashlar(f, x, y, z, width, height, colour, bevel, floor = false) {
  const R = f.rng,
    w = width * 0.5,
    h = height * 0.5,
    b = min(bevel, w * 0.36, h * 0.36)
  const place = (u, v, k) => (floor ? f.point([x + u, y + k, z - v]) : f.point([x + u, y + v, z + k]))
  let inner = [],
    outer = [],
    bed = []
  const worn = R() < 0.24
  for (let s = 0; s < 4; s++) {
    const a = s === 0 || s === 3 ? 1 : -1,
      c = s < 2 ? 1 : -1
    const broken = (worn && s === 1) || R() < 0.13
    const u = b * (0.39 + R() * (broken ? 2.49 : 0.73)),
      v = b * (0.37 + R() * (broken ? 1.7 : 0.8))
    const bevel = b * (0.49 + R() * 0.55)
    for (let j = 0; j < 2; j++) {
      let du = j === s % 2 ? 0 : u,
        dv = du === 0 ? v : 0
      const dx = a * (w - du),
        dy = c * (h - dv)
      const riser = (R() - 0.5) * b * 0.52
      bed.push(place(dx, dy, floor ? -0.055 : -0.198))
      outer.push(place(dx, dy, -bevel + riser))
      inner.push(place(dx - a * bevel, dy - c * bevel, riser * 0.33))
    }
  }
  const face = rgb(colour),
    core = place(0, 0, b * 0.09)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    f.quad(bed[i], bed[j], outer[j], outer[i], rgb(colour, 0.44))
    f.quad(outer[i], outer[j], inner[j], inner[i], rgb(colour, i % 2 ? 0.88 : 0.76))
    f.face(inner[i], inner[j], core, face)
  }
}

// Recessed trefoil tablet flanked by engaged shafts. The little relief
// emerges from the wall in three planes so torchlight rakes across it.
export function relief(f, x, y = 1.11, z = 0.057) {
  const ash = 0x92725b,
    rim = 0xbf986b,
    bronze = 0x97714c,
    deep = 0x271816
  f.block(x, y + 0.585, z, 0.653, 1.185, 0.103, deep, 0.043)
  f.ball(x, y + 1.12, z, 0.334, 0.379, 0.072, deep)
  for (let s of [-1, 1]) {
    const dx = x + s * 0.35
    f.rod([dx, y, z + 0.042], [dx, y + 1.16, z + 0.042], 0.064, ash, 6)
    f.block(dx, y + 1.08, z + 0.067, 0.174, 0.078, 0.169, rim, 0.015)
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.5) * PI) / 12
      f.block(
        x + s * 0.35 * cos(a),
        y + 1.126 + 0.417 * sin(a),
        z + 0.048,
        0.118,
        0.11,
        0.154,
        j % 2 ? ash : rim,
        0.018,
        0,
        0.009,
        0,
        0,
        s * a,
      )
    }
    f.rod(
      [x + s * 0.203, y + 0.147, z + 0.102],
      [x + s * 0.122, y + 0.942, z + 0.104],
      0.039,
      bronze,
      5,
      0,
      0.062,
    )
    f.rod(
      [x + s * 0.133, y + 0.696, z + 0.115],
      [x + s * 0.02, y + 0.873, z + 0.181],
      0.053,
      rim,
      6,
      0,
      0.027,
    )
  }
  f.rod([x, y + 0.105, z + 0.083], [x, y + 0.981, z + 0.09], 0.161, bronze, 8, 0, 0.119)
  for (let i = -2; i <= 2; i++)
    f.rod(
      [x + 0.077 * i, y + 0.107, z + 0.189 - 0.026 * abs(i)],
      [x + 0.034 * i, y + 0.735, z + 0.174],
      0.037,
      rim,
      5,
      0,
      0.017,
    )
  f.ball(x, y + 1.09, z + 0.073, 0.192, 0.201, 0.044, rim, 2, 11)
  f.ball(x, y + 1.093, z + 0.114, 0.103, 0.143, 0.092, ash)
  f.ball(x, y + 1.061, z + 0.177, 0.074, 0.096, 0.052, rim)
  f.block(x, y + 0.008, z + 0.066, 0.97, 0.13, 0.251, ash, 0.026)
  f.block(x, y - 0.113, z + 0.035, 0.773, 0.124, 0.159, bronze, 0.015)
  f.block(x, y - 0.178, z + 0.061, 0.873, 0.064, 0.196, ash, 0.017)
  f.block(x, y + 1.534, z + 0.069, 0.116, 0.194, 0.194, rim, 0.028)
}

// Continuous bed joints under a pilaster, with metal pins in the frieze.
export function stringCourse(f, left, right, y, c) {
  const n = Math.ceil((right - left) / 1.23)
  const w = (right - left) / n
  for (let i = 0; i < n; i++) {
    const x = left + w * (i + 0.5)
    f.block(x, y, 0.031, w - 0.006, 0.117, 0.135, c, 0.019, 0, 0.008)
    f.block(x, y - 0.098, 0.01, w - 0.012, 0.058, 0.134, 0x50392c, 0.008)
    f.block(x, y + 0.078, 0.05, w - 0.009, 0.048, 0.144, 0x987358, 0.012)
    f.rod([x, y, 0.086], [x, y, 0.121], 0.037, 0x543929, 6, 2, 0.025)
  }
}

export function vault(f, R, H, stone, depth) {
  // The edges of each tapered voussoir land on the next stone. The
  // keystone and the outer ring project further into the light.
  const count = 13
  for (let i = 0; i < count; i++) {
    const a = PI * (i / count - 0.5) + 0.004,
      b = a + PI / count - 0.008
    const key = i === 6
    function strip(r1, r2, front, back, c) {
      const pt = (q, r, d) => f.point([sin(q) * r, H + cos(q) * r, d])
      const face = [pt(a, r1, front), pt(b, r1, front), pt(b, r2, front), pt(a, r2, front)]
      const inset = [pt(a, r1, back), pt(b, r1, back), pt(b, r2, back), pt(a, r2, back)]
      f.quad(...face, rgb(c, 0.88 + 0.09 * (i % 3)))
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4
        f.quad(face[j], face[k], inset[k], inset[j], rgb(c, j === 0 ? 0.69 : 0.48))
      }
    }
    const face = depth * 0.5 + 0.046 + (key ? 0.092 : 0.015 * cos(i * 7))
    strip(R - (key ? 0.076 : 0), R + 0.32, face, -depth * 0.5, stone)
    strip(R + 0.319, R + 0.416, depth * 0.5 + 0.085, -0.036, 0x745340)
    strip(R + 0.028, R + 0.081, face + 0.041, face - 0.005, 0xcaa67a)
  }
}
