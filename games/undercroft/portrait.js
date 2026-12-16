import {
  T,
  V,
  rng,
  group,
  sin,
  cos,
  smooth,
  mix,
  PI,
  tau,
  rgb,
  clamp,
  min,
  max,
  abs,
  sqrt,
} from './shapes.js'
import { material } from './render.js'
import { complexion } from './pigment.js'

// Coordinates in the head sculpt are measured from the glabella, positive depth toward the viewer.
const unit = 0.000458
const p3 = (x, y, z) => [
  x * unit * 1.006,
  (240 - y) * unit * 0.994 * (1 + 0.042 * smooth((y - 282) / 115)),
  z * unit,
]
const G = (x, w) => Math.exp(-(x * x) / (w * w))
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
const gain = (c, f) => c.map((x) => x * f)
export class Surface {
  p = []
  c = []
  k = []
  i = []
  pt(p, c, k) {
    this.p.push(...p)
    this.c.push(...c)
    this.k.push(k)
    return this.k.length - 1
  }
  grid(u, v, fn, wrap = false) {
    let stride = u + (wrap ? 0 : 1),
      start = this.k.length
    for (let j = 0; j <= v; j++)
      for (let i = 0; i < stride; i++) {
        let a = start + j * stride + i
        fn(i / u, j / v, i, j)
        if (j && i < u) {
          let b = i + 1 === stride ? a + 1 - stride : a + 1
          this.i.push(a - stride, a, b, b, b - stride, a - stride)
        }
      }
  }
  finish(parent, name, shared = true) {
    let geo = new T.BufferGeometry()
    for (let [key, field, size] of [
      ['position', this.p, 3],
      ['tint', this.c, 3],
      ['kind', this.k, 1],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(field, size))
    geo.setIndex(this.i)
    geo.computeVertexNormals()
    geo.userData.shared = shared
    const m = new T.Mesh(geo, material)
    m.name = name
    parent.add(m)
    return m
  }
}
// Cubic loft, from the crown through the mandible. Front and back have distinct curves.
const sections = [
  [-27, 0.4, 14, 13, 12],
  [-13, 71, 99, -18, -88],
  [29, 125, 153, -21, -159],
  [86, 153, 183, -15, -195],
  [148, 163, 194, -5, -200],
  [195, 159, 194, 2, -191],
  [228, 154, 190, 10, -177],
  [258, 151, 185, 17, -164],
  [288, 147, 187, 25, -143],
  [320, 140, 185, 34, -116],
  [351, 129, 183, 41, -84],
  [383, 114, 180, 48, -40],
  [408, 100, 175, 58, 2],
  [426, 88, 173, 73, 39],
  [445, 67, 169, 92, 67],
  [460, 50, 166, 106, 88],
  [469, 36, 156, 122, 108],
  [474, 20, 147, 130, 123],
  [475, 0.1, 136, 135, 134],
]
function silhouette(y) {
  let k = 1
  while (y > sections[k][0] && k < sections.length - 1) k++
  let a = sections[k - 1],
    b = sections[k],
    prev = sections[max(0, k - 2)],
    next = sections[min(sections.length - 1, k + 1)],
    span = b[0] - a[0],
    f = clamp((y - a[0]) / span)
  return [1, 2, 3, 4].map(
    (i) =>
      mix(a[i], b[i], smooth(f)) +
      f *
        (1 - f) *
        span *
        (((1 - f) * (b[i] - prev[i])) / (b[0] - prev[0]) - (f * (next[i] - a[i])) / (next[0] - a[0])),
  )
}
// Separate the nasal bones, alar rims, mouth cushions and cheek pads so
// the light travels across their planes when the head turns.
function relief(x, y) {
  let X = x - 0.85 * G(y - 350, 44),
    a = abs(X),
    s = X > 0 ? 1 : -1
  let socket = G(a - 73, 38),
    lip = G(a, 35)
  let brow = G(y - 234 + 0.156 * (a - 60), 16),
    cheek = G(y - 303 + 0.141 * (a - 65), 28)
  const ridge = 21 * G(X, 25) * G(y - 313, 61) + 7.1 * G(X, 18) * G(y - 331, 42)
  const ball = 15.72 * G(X, 18.39) * G(y - 348, 15) + 3 * G(a - 8, 8) * G(y - 350, 10)
  const wing = 13.2 * G(a - 24, 11.2) * G(y - 352 + 0.19 * (a - 23) - s, 12)
  const inlet = -4.3 * G(a - 18.5, 4.27) * G(y - 359 + 0.44 * (a - 18.5) - s, 1.63)
  const septum = 6.5 * G(X, 7.9) * G(y - 361, 9)
  const philtrum = 1.73 * G(a - 7, 4.5) * G(y - 382, 11) - 1.5 * G(X, 5) * G(y - 378, 11)
  let seam = y - 407.3 - 0.00349 * a * a - 0.6 * G(X, 4) + 0.012 * X
  return (
    -15 * socket * G(y - 263, 29) -
    7.3 * G(a - 42, 16) * G(y - 258, 24) -
    5.4 * G(a - 26, 9) * G(y - 273, 17) +
    4.2 * G(a - 65, 47) * brow +
    6.7 * G(a - 88, 41) * cheek +
    2.9 * G(a - 81, 36) * G(y - 277 + 0.17 * (a - 78), 8) -
    1.17 * G(a - 53, 23) * G(y - 283 - 0.49 * (a - 57), 6) -
    3.8 * G(a - 109, 25) * G(y - 351, 32) +
    1.9 * G(a - 92, 28) * G(y - 389, 23) +
    ridge +
    ball +
    wing +
    inlet +
    septum -
    2.83 * G(a - 33, 6) * G(y - 351, 12) +
    philtrum +
    6 * G(a, 43) * G(y - 400, 33) -
    3.7 * G(a - 41, 9) * G(y - 411, 6) +
    lip * (6.7 * G(seam + 6 + 1.9 * G(a - 11, 8), 8) + 8.3 * G(seam - 10, 10) - 1.7 * G(seam, 2.6)) -
    2 * G(y - 435, 6) * G(a, 29) +
    5 * G(y - 455, 15) * G(a, 34)
  )
}
function depth(x, y, row = silhouette(y)) {
  let [w, front, edge] = row,
    t = clamp(1 - (x / w) ** 2)
  return edge + (front - edge) * t ** (0.464 - 0.114 * G(y - 265, 130)) + relief(x, y) * smooth(t * 3.4)
}
function pigment(x, y) {
  let a = abs(x),
    u = clamp((x + 154) / 2, 0, 153.99),
    v = clamp((y - 56) / 2, 0, 209.99),
    i = (Math.floor(v) * 155 + Math.floor(u)) * 3
  u %= 1
  v %= 1
  let c = [0, 1, 2].map(
    (j) =>
      mix(
        mix(complexion[i + j], complexion[i + j + 3], u),
        mix(complexion[i + j + 465], complexion[i + j + 468], u),
        v,
      ) / 255,
  )
  // Colour stays with the mesh. Pigment is separate from the moving key light.
  let m = y - 407.3 - 0.00349 * a * a - 0.6 * G(x, 4) + 0.012 * x
  if (y > 381 && y < 442) {
    const h = sqrt(clamp(1 - (a / 43.2) ** 2)),
      crack = h * (0.945 + 1.947 * G(a - 9, 6))
    const bow = 14.75 + 3.75 * G(a - 10, 7) - 0.063 * a
    const fat = m < 0 ? bow : 23.95 - 0.197 * a
    const lips = smooth(0.52 + (fat * h - abs(m)) / 5.2) * smooth((45 - a) / 6)
    let flesh = blend(
      [0.936, 0.573, 0.557],
      [0.712, 0.334, 0.327],
      0.5 + 0.34 * G(m, 5) + 0.14 * G(a - 33, 9),
    )
    if (m > 0) flesh = blend(flesh, [0.891, 0.485, 0.465], 0.63 * G(m - 13, 12))
    c = blend(c, flesh, 0.331 * lips)
    c = blend(c, [0.9, 0.372, 0.36], lips * 0.252)
    c = blend(c, [0.169, 0.048, 0.078], smooth(0.57 + (crack - abs(m)) * 0.72) * smooth((45 - a) / 9))
    c = blend(c, [0.986, 0.875, 0.769], G(m + 0.96, 1.5) * (0.97 * G(x - 7, 3.16) + 0.45 * G(x + 6, 4)))
    c = blend(c, [0.989, 0.722, 0.685], 0.79 * G(m - 13, 2.95) * (G(x + 7, 5) + 0.51 * G(x - 3, 3.56)))
  }
  const s = x > 0 ? 1 : -1
  const ala = G(a - 18.5, 4.073) * G(y - 359 + 0.44 * (a - 18.5) - s, 1.107)
  c = blend(c, [0.925, 0.475, 0.39], 0.58 * G(a - 20, 13) * G(y - 358, 9))
  c = blend(c, [0.28, 0.101, 0.107], 0.986 * ala)
  // Local occlusion follows the inset at the bridge and the cheek pad.
  let groove = G(a - 31, 19) * G(y - 283, 17)
  let nasal = G(a - 22, 16) * G(y - 327, 24)
  let orbit = G(a - 71, 42) * G(y - 279 + 0.13 * (a - 72), 11)
  let bridge = G(a, 23) * G(y - 307, 24)
  let aged = G(a - 117, 24) * G(y - 299, 36)
  let temple = G(x + 74, 68) * G(y - 210, 83)
  let mottle = G(x + 24, 59) * G(y - 155, 38)
  c = gain(
    c,
    1 - 0.132 * groove - 0.123 * nasal - 0.147 * orbit - 0.02 * bridge - 0.106 * aged - 0.062 * temple,
  )
  c = blend(c, [0.74, 0.431, 0.358], 0.193 * mottle)
  c = blend(c, [0.862, 0.419, 0.391], 0.135 * G(x + 79, 23) * G(y - 177, 28))
  c = blend(c, [0.757, 0.422, 0.344], 0.194 * G(x - 38, 17) * G(y - 154, 28))
  let socket = G(a - 69, 51) * G(y - 255 + 0.22 * (a - 70), 32)
  let tear = G(a - 36, 17) * G(y - 272, 17)
  let smoothbrow = G(a - 71, 48) * G(y - 230 + 0.14 * (a - 65), 7)
  c = blend(c, [0.724, 0.566, 0.42], 0.36 * smoothbrow)
  c = blend(c, [0.889, 0.533, 0.47], 0.46 * G(a - 83, 42) * G(y - 309, 27))
  c = blend(c, [0.923, 0.732, 0.56], 0.183 * G(a - 41, 17) * G(y - 353, 21))
  c = blend(c, [0.91, 0.79, 0.65], 0.196 * G(a - 53, 24) * G(y - 396, 33))
  c = gain(c, 1 - 0.206 * G(x + 17, 39) * G(y - 91, 30) - 0.171 * G(a - 119, 21) * G(y - 195, 56))
  return gain(
    c,
    1 -
      0.178 * socket -
      0.199 * tear -
      0.097 * G(a - 105, 28) * G(y - 210, 62) -
      0.11 * smooth((y - 458) / 27) -
      0.049 * G(a - 15, 22) * G(y - 366, 4),
  )
}
function anatomy(f, high) {
  // Most of the head is under the kerchief. Keep the original spacing
  // across the face and drop hidden rings and meridians under the cloth.
  let row
  const frontSteps = high ? 106 : 30,
    backSteps = high ? 21 : 11
  const sides = frontSteps + backSteps
  const capRings = high ? 37 : 13,
    faceRings = high ? 267 : 78
  f.grid(
    sides * 2,
    capRings + faceRings,
    (u, v, i, j) => {
      const y = j < capRings ? mix(-27, 79, j / capRings) : mix(79, 475, (j - capRings) / faceRings)
      if (i === 0) row = silhouette(y)
      const [w, front, edge, back] = row
      const index = i - sides,
        frontSide = abs(index) <= frontSteps
      const arc = frontSide
        ? index / frontSteps
        : Math.sign(index) * (1 + (abs(index) - frontSteps) / backSteps)
      const x = w * sin(arc * PI * 0.5),
        co = cos(arc * PI * 0.5)
      let z = frontSide ? depth(x, y, row) : edge + co * (edge - back)
      let c = frontSide ? pigment(x, y) : rgb(0xc9866a, 0.89)
      // The scalp sits in a shallow recess under the parting.
      let scalp = smooth((105 - y + smooth((abs(x) - 60) / 60) * 47) / 37)
      c = blend(c, rgb(0x4f392d), scalp)
      if (frontSide) z -= scalp * 13
      let fy = y - 40 * G(y - 425, 56) * smooth((0.4 - co) * 1.15)
      f.pt(p3(x, fy, z), gain(c, 0.78 + 0.22 * smooth(co * 2)), 12)
    },
    true,
  )
  for (let s of [-1, 1]) {
    f.grid(
      high ? 45 : 19,
      high ? 48 : 19,
      (u, v) => {
        let a = u * tau,
          b = (v - 0.5) * PI,
          h = sin(b),
          k = sin(a) * cos(b),
          rim = sqrt(h * h + k * k)
        let c = cos(a) * cos(b),
          fold = G(rim - 0.786, 0.142) * 9 - 8 * G(rim - 0.54, 0.167)
        let bowl = G(k + 0.14, 0.4) * G(h - 0.12, 0.32)
        let z = 31 * c + fold - 12 * bowl + 6 * G(k - 0.22, 0.18) * G(h + 0.21, 0.42)
        f.pt(
          p3(s * (155 + 29 * k - 7 * h), 268 + 61 * h, z + 58),
          rgb(0xd79176, 0.88 + 0.145 * c + 0.007 * fold - 0.35 * bowl),
          12,
        )
      },
      true,
    )
  }
}
// Tapered swept fibres with parallel transport to avoid twisting the cross section.
function strand(f, points, radius, col, id = 13, n = 12, res = 5, flat = 1) {
  let curve = new T.CatmullRomCurve3(points.map((a) => V(...a))),
    tangent,
    right = V(0, 0, 1),
    axis,
    pos,
    size,
    tint
  f.grid(
    res,
    n,
    (a, t, i) => {
      if (i === 0) {
        tangent = curve.getTangent(t)
        pos = curve.getPoint(t)
        if (abs(tangent.dot(right)) > 0.98) right.set(1, 0, 0)
        axis = V().crossVectors(tangent, right).normalize()
        right = V().crossVectors(axis, tangent)
        size = typeof radius === 'function' ? radius(t) : radius * (1 - 0.95 * t * t)
        tint = typeof col === 'function' ? col(t) : col
      }
      let b = pos
        .clone()
        .addScaledVector(axis, size * cos(a * tau))
        .addScaledVector(right, size * flat * sin(a * tau))
      f.pt(p3(b.x, b.y, b.z), tint, id)
    },
    true,
  )
}

function eyes(high, closed) {
  const f = new Surface(),
    r = rng(555)
  for (const s of [-1, 1]) {
    // The inner canthus sits back in the socket. The outer corner turns
    // around the cheek. Both lid edges follow the same convex surface.
    function point(t, v) {
      const x = 39.7 + 65.7 * t
      const h = sin(PI * t) ** 0.79
      const base = 272.1 - 12.32 * t - 0.55 * s
      const upper = (13.47 + s * 0.37) * h * (1.125 - 0.28 * t) - 1.8 * G(t - 0.05, 0.035) * h
      const lower = (8.09 - 0.26 * s) * h * (0.72 + 0.56 * t)
      const fold = closed ? lower * 0.84 : -upper
      const y = base + mix(fold, closed ? fold : lower, v)
      const z = depth(s * x, y) + 1.21 + h * (12.67 - 1.47 * ((y - 261) / 12) ** 2) + 2.66 * t
      return [s * x, y, z]
    }
    const steps = high ? 68 : 18
    f.grid(steps, high ? 25 : 6, (t, v) => {
      const [x, y, z] = point(t, v)
      f.pt(p3(x, y, z), [x - s * 71.61, y - 261.45, v], 16)
    })
    for (const upper of [true, false]) {
      const dir = upper ? -1 : 1
      f.grid(steps, high ? 24 : 7, (t, v) => {
        const [x0, y0, z0] = point(t, upper ? 0 : 1),
          h = sin(t * PI) ** 0.57
        let y = y0 + dir * ((upper ? 23 + closed * 19 : 17) * h + 3.4) * v
        let x = x0 + s * (t - 0.5) * 12 * v
        const edge = G(v - 0.045, 0.07)
        const padding = upper ? 1.75 : 2.13
        const arch = upper ? 0.46 + 0.22 * closed : 0.33
        let z =
          mix(z0 + 1.15, depth(x, y) - 0.66, smooth(v * 0.954)) +
          h * (padding * G(v - 0.219, 0.194) - 1.36 * G(v - arch, 0.078) + 0.48 * edge)
        const red = upper ? [0.817, 0.491, 0.399] : [0.909, 0.632, 0.587]
        let tone = blend(red, pigment(x, y), smooth((v - 0.082) * 1.74))
        if (!upper) tone = blend(tone, [0.648, 0.479, 0.412], 0.35 * G(v - 0.22, 0.41))
        let crease = (upper ? 0.194 : 0.038) * G(v - arch, 0.082)
        tone = gain(
          tone,
          1 - h * crease - 0.11 * G(t - 0.06, 0.13) - 0.139 * G(t - 0.92, 0.16) - 0.07 * G(v, 0.077),
        )
        f.pt(p3(x, y, z), tone, 12)
      })
      const line = Array.from({ length: 18 }, (_, i) => {
        let [x, y, z] = point(i / 17, upper ? 0 : 1)
        return [x, y, z + 1.89]
      })
      if (upper) line.push([s * 117, 254.8 + 0.6 * s, depth(s * 112, 254) + 4])
      strand(
        f,
        line,
        (t) => (upper ? 1.31 : 0.46) * (0.058 + sin(PI * t) ** 0.74),
        rgb(upper ? 0x311923 : 0x824637),
        17,
        steps,
        5,
        0.66,
      )
      if (!upper) {
        const rim = line.map(([x, y, z]) => [x, y + 0.84, z + 0.83])
        strand(f, rim, (t) => 0.267 * sin(t * PI) ** 0.7, rgb(0xf8bb93, 0.743), 17, steps, 4, 0.79)
      }
      if (high) {
        const count = upper ? 26 : 16
        for (let i = 0; i < count; i++) {
          const u = 0.093 + (0.897 * (i + r() * 0.828)) / count
          let size = (0.45 + u * 0.73) * (0.72 + 0.42 * r()) * (upper ? 9.43 : 9.71)
          for (let j = 0; j < (upper ? 3 : 2); j++) {
            const t = u + 0.011 * (j - 1)
            const [x, y, z] = point(t, upper ? 0 : 1)
            const l = size * (0.7 + 0.28 * r() + 0.1 * (j === 0)),
              dx = s * (t - 0.32 + (j - 1) * 0.14)
            let d = dir * (upper ? 0.809 - 1.318 * closed : 0.898)
            let a = [
              [x, y, z + 1.16],
              [x + l * dx * 0.48, y + d * l * 0.19, z + 2 + l * 0.57],
              [x + dx * l * 1.905, y + d * l * (0.67 + 0.22 * r()), z + 2 + l * 0.916],
            ]
            strand(
              f,
              a,
              (upper ? 0.33 : 0.253) + 0.223 * r(),
              rgb(upper ? 0x341c21 : 0x523334, 0.698 + r() * 0.45),
              17,
              5,
              3,
            )
          }
        }
      }
    }
    const tear = point(0.058, 0.54)
    f.grid(
      high ? 15 : 6,
      high ? 8 : 4,
      (t, v) => {
        const a = t * tau,
          b = (v - 0.5) * PI
        f.pt(
          p3(
            tear[0] + s * 3.38 * cos(a) * cos(b),
            tear[1] + (closed ? 0 : 2.03) * sin(b),
            tear[2] + 0.85 + 1.36 * sin(a) * cos(b),
          ),
          rgb(0xba6551, 0.78 + 0.15 * sin(a)),
          12,
        )
      },
      true,
    )
  }
  return f
}
function brows(f, high) {
  const r = rng(98)
  for (const s of [-1, 1]) {
    const pt = (t, dy) => {
      const a = 37 + 84 * t
      const y = 238.25 - 9.14 * sin(2.71 * t) - 6 * t + dy - 0.78 * s
      return [s * a, y, depth(s * a, y) + 1.09]
    }
    for (let j = 0; j < (high ? 106 : 21); j++) {
      const t = r() * 0.902,
        l = 0.098 + 0.1 * r(),
        dy = (r() - 0.5) * 10.4 * (1 - t * 0.47)
      strand(
        f,
        [pt(t, dy + 3 * (1 - t)), pt(t + l * 0.36, dy), pt(t + l, dy - 2.6 + 3.5 * t)],
        high ? 0.27 + r() * 0.34 : 1.2,
        rgb(0x573a2d, 0.83 + 0.36 * r()),
        13,
        high ? 4 : 2,
        3,
      )
    }
  }
}
// Volumes radiate from a short part, turn down at the temples, then
// pass behind the ear. Variable width along a lock softens the comb lines.
function hairline(f, high) {
  const r = rng(4103)
  f.grid(
    high ? 88 : 45,
    high ? 44 : 24,
    (u, v) => {
      const a = (u - 0.5) * tau,
        c = cos(a),
        s = sin(a)
      const angle = v * (1.058 + 0.989 * smooth((1 - c) * 0.79) + 0.84 * smooth(-c) + 0.025 * cos(9 * a))
      f.pt(
        p3(166 * sin(angle) * s - 4 * G(a, 0.39), 186 - 216 * cos(angle), 221 * sin(angle) * c - 6),
        rgb(0x36221e, 0.91 + 0.096 * sin(14 * a + angle) + 0.23 * r()),
        13,
      )
    },
    true,
  )
  for (const s of [-1, 1]) {
    const R = s === 1
    // The left sweep folds sharply. The other falls obliquely over the brow.
    function tracks(u) {
      const bend = sin(u * PI)
      let path = [
        [-17 + s * (-2 + 0.35 * u) - 6 * u + 2.4 * sin(u * 8), 90 - 118 * u, 212 - 117 * u + 23 * bend],
        [s * (11 + 25 * u) - 17, 96 - 120 * u, 214 - 102 * u + 22 * bend],
        [s * (35 + 38 * u) - 17, R ? 116 - 124 * u : 108 - 109 * u, 213 - 80 * u + 21 * bend],
        [s * (78 + 29 * u) - 15, R ? 136 - 113 * u : 121 - 99 * u, 202 - 73 * u + 14 * bend],
        [s * (119 + 10 * u) - 10, 166 - 111 * u - (R ? 0 : 21), 172 - 66 * u + 12 * bend],
        [s * (135 + 12 * u), 198 - 100 * u - (R ? 0 : 10), 127 - 52 * u + 11 * bend],
        [s * (151 + 10 * u), 208 - 87 * u, 83 - 63 * u + 8 * bend],
        [s * (159 + 7 * u), 204 - 52 * u, 37 - 73 * u],
        [s * (164 - u * 5), 207 - 27 * u, -31 - 93 * u],
        [s * (144 - 47 * u), 261 - 39 * u, -93 - 68 * u],
        [s * (119 - 65 * u), 288 - 35 * u, -136 - 20 * u],
      ]
      return new T.CatmullRomCurve3(
        path.map((p) => V(...p)),
        false,
        'catmullrom',
        0.52,
      )
    }
    function place(curve, t, w, h) {
      const a = curve.getPoint(t)
      a.x += s * (h * sin(3.22 * t) + w * cos(4 * t) * 0.33)
      a.y += w * (1 - t * 0.54) - h * 0.42
      a.z += h * cos(t * 3.22) - 0.16 * w
      a.x -= s * 8 * smooth((129 - a.y) / 95) * smooth((Math.abs(a.x) - 78) / 37)
      a.z -= 19 * smooth((104 - a.y) / 78)
      return a.toArray()
    }
    const count = high ? 95 : 26
    const locks = Array.from({ length: count + 1 }, (_, j) => tracks(j / count))
    f.grid(high ? 87 : 24, count, (t, u, i, j) => {
      let root = G(t, 0.134),
        baby = G(u, 0.17)
      let light =
        0.869 - 0.256 * root + 0.115 * cos(11 * t + 5 * u) + 0.057 * cos(t * 27 - u * 13) + 0.096 * r()
      let part = 27 * u + 3 * sin(t * 8 + u * 8) + 0.97 * cos(57 * u)
      let h = 2.7 * sin(part) + 1.24 * cos(77 * u + sin(t * 14)) - 0.76 * root
      let c = blend(rgb(0x34201b), rgb(0x80533b), 0.44 + 0.23 * sin(part) + 0.21 * baby)
      f.pt(p3(...place(locks[j], t, 2 * sin(17 * t + 12 * u), h)), gain(c, light), 13)
    })
    // Broad ridges of different widths share the underlying swept volume.
    let waves = R
      ? [
          [0.024, 0.122, 8, 1.08],
          [0.125, 0.161, 4, 1.1],
          [0.25, 0.175, 11, 0.76],
          [0.38, 0.116, 5, 0.89],
          [0.466, 0.179, 13, 0.87],
          [0.66, 0.22, 8, 0.83],
          [0.82, 0.157, 10, 0.75],
          [0.966, 0.14, 5, 0.73],
        ]
      : [
          [0.04, 0.111, 3, 0.604],
          [0.104, 0.15, 7, 0.824],
          [0.26, 0.221, 5, 0.69],
          [0.41, 0.18, 15, 1.02],
          [0.54, 0.102, 16, 0.78],
          [0.648, 0.175, 9, 0.74],
          [0.786, 0.183, 11, 0.95],
          [0.941, 0.153, 9, 0.88],
        ]
    for (let [start, width, height, tone] of waves) {
      const seed = r() * tau,
        amp = 4 + 8 * r(),
        base = tracks(start),
        roll = r()
      function comb(t, v) {
        let wav = sin(PI * t),
          section = wav * (0.69 + 0.41 * sin(8 * t + seed))
        let x = 2 * v - 1
        let w =
          x * width * (32 + 36 * section) + amp * sin(t * 9 + seed) * wav + 5 * x * sin(6 * t + 4 * v) * wav
        let h = height * (0.24 + wav ** 0.6) + 3.8 * cos(PI * x * 0.71) + 2.7 * sin(14 * t + seed) - 2.9
        return place(base, t, w, h)
      }
      const gold = blend(rgb(0x4c2d21), rgb(0x905838), roll)
      function lockTone(t, v) {
        let shade =
          0.908 -
          0.355 * G(t, 0.16) +
          0.14 * sin(t * 17 + seed + 1.9 * v) +
          0.155 * G(t - 0.32, 0.112) +
          0.11 * sin(3.1 * v) -
          0.15 * v +
          0.041 * sin(24 * v + t * 11)
        return gain(gold, tone * shade)
      }
      f.grid(high ? 51 : 16, high ? 11 : 5, (t, v) => {
        let q = comb(t, v)
        let low = 5.3 * G(abs(v - 0.5) - 0.5, 0.134)
        q[2] -= low * cos(t * PI)
        q[0] -= s * low * sin(t * PI)
        f.pt(p3(...q), lockTone(t, v), 13)
      })
      for (let j = 0; j < (high ? 27 : 4); j++) {
        const v = r(),
          lift = 1.9 * r(),
          gloss = 0.72 + 0.5 * r(),
          width = 0.35 + r() ** 3 * 1.35
        const track = Array.from({ length: 13 }, (_, i) => {
          let t = i / 12,
            q = comb(t, v + 0.088 * sin(12 * t + v * 9))
          q[2] += (lift + 0.67 * r()) * cos(PI * t)
          q[0] += s * lift * sin(PI * t)
          return q
        })
        strand(
          f,
          track,
          (t) => width * (0.46 + 0.54 * sin(t * PI)),
          (t) => gain(lockTone(t, v), gloss),
          13,
          high ? 23 : 11,
          3,
          0.61,
        )
      }
    }
    // Loose hairs over the root grow irregularly either side of the part.
    for (let i = 0; i < (high ? 126 : 21); i++) {
      const u = r(),
        v = r(),
        w = r(),
        lift = 14 * w
      const path = R
        ? [
            [-19 + 8 * u, 18 + u * 22, 143],
            [-16 + 12 * u, 52 + u * 19, 183 + lift],
            [-3 + 16 * u, 86 + 26 * v, 211 + lift],
            [48 + 17 * u, 112 + 21 * v, 215 + lift],
            [84 + 8 * u, 143 + 21 * v, 197 + lift],
            [111 + 9 * u, 169 + 11 * v, 164 + lift],
            [136, 209, 127],
          ]
        : [
            [-21 - 15 * u, 17 + 19 * v, 144],
            [-22 - 22 * u, 56 + 32 * v, 198 + lift],
            [-34 - 35 * u, 85 + 21 * v, 210 + lift],
            [-48 - 38 * u, 103 + 35 * v, 207 + lift],
            [-80 - 24 * u, 125 + 41 * v, 182 + lift],
            [-101, 145 + 47 * v, 152],
          ]
      const width = i < 12 ? 1.77 : 0.3 + 0.72 * r()
      const tint = rgb(R ? 0xa26b45 : 0x69412f, 0.66 + 0.47 * r())
      strand(
        f,
        path,
        (t) => width * (0.44 + 0.66 * sin(PI * t)) * (1 - t ** 2),
        (t) => gain(tint, 0.39 + 0.61 * smooth((t - 0.13) * 3.64) + 0.11 * sin(12 * t + u * 4)),
        13,
        high ? 18 : 9,
        3,
        0.76,
      )
    }
    for (let i = 0; i < (high ? 50 : 11); i++) {
      const u = r(),
        v = r(),
        a = -20 + s * u * 18
      let z = 5 * r()
      strand(
        f,
        [
          [a - 9, 28, 143],
          [a + 2 * v, 67, 200 + z],
          [a + 5 * s, 78 + 12 * v, 206 + z],
          [a + s * (11 - 13 * v), 95 + 17 * v, 205 + z],
          [a + s * (8 - 16 * v), 98 + 11 * v, 177],
        ],
        0.246 + 0.741 * r(),
        rgb(0x6d3e28, 0.55 + 0.29 * u),
        13,
        high ? 10 : 6,
        4,
      )
    }
    for (let j = 0; j < (high ? 51 : 10); j++) {
      let w = 15 * r(),
        k = 10 * r(),
        v = r()
      let path = R
        ? [
            [9 + w, 32, 156],
            [30 + w, 61 + k, 199],
            [63 + w, 94 + k, 202 + v * 11],
            [105 + w * 0.6, 127 + k, 179 + v * 8],
            [124 + w * 0.9, 182 + k, 151 + v * 8],
            [134 + w, 219, 131],
            [135 + w, 246, 127],
          ]
        : [
            [-35 - w, 9, 112],
            [-59 - w, 41, 174],
            [-74 - w, 78 + k, 208 + 14 * v],
            [-95 - w, 111 + k, 192 + 16 * v],
            [-121 - w, 167 + k, 151 + 11 * v],
            [-132 - w, 221, 126],
          ]
      strand(
        f,
        path,
        (t) => (j < 6 ? 1.41 : 0.51) * (0.31 + sin(PI * t)) * (1 - t ** 4),
        (t) => gain(rgb(0x965738, 0.558 + 0.402 * v), 0.53 + 0.42 * sin(t * 3.42)),
        13,
        high ? 21 : 11,
        3,
        0.64,
      )
    }
    // Break up the sweep with a few wisps that grow across the part.
    for (let k = 0; k < (high ? 57 : 9); k++) {
      let u = r(),
        b = r(),
        j = 8 * b
      let wisps = R
        ? [
            [-20 + 6 * u, 24, 163],
            [-20 + 12 * u, 51 + 18 * u, 189 + j],
            [-16 + 14 * u, 87 + 4 * b, 217 + j],
            [2 + 42 * u, 103 + 7 * b + 19 * u, 217 - j],
            [19 + 45 * u, 119 + 27 * u + 7 * b, 168],
          ]
        : [
            [-19 - 4 * b, 32, 164],
            [-18 - 8 * u, 64 + 6 * b, 211 + j],
            [-36 - 17 * u, 84 + j, 222 + j],
            [-58 - 24 * u, 109 + 19 * b, 209 + j],
            [-80 - 26 * u, 137 + 19 * b, 158],
          ]
      strand(
        f,
        wisps,
        (t) => (0.61 + 0.53 * b) * sin(t * PI) ** 0.42,
        (t) => gain(rgb(R ? 0x946644 : 0x744931, 0.595 + 0.329 * u), 0.64 + 0.451 * t),
        13,
        high ? 18 : 7,
        3,
      )
    }
    // Light picks up the side of the hair where it turns over the ear.
    for (let i = 0; i < (high ? 74 : 15); i++) {
      const k = r(),
        b = r(),
        w = k * 19
      const path = [
        [s * (56 + 22 * k), 20 + 55 * b, 138],
        [s * (111 + 13 * k), 54 + 82 * b, 153],
        [s * (143 + 5 * k), 108 + 55 * b, 119],
        [s * (153 + w * 0.72), 151 + 27 * b, 76],
        [s * (160 + w * 0.41), 185 + 3 * b, 24],
        [s * (151 + w * 0.5), 209, -61],
        [s * 131, 275, -97],
      ]
      strand(
        f,
        path,
        (t) => (i < 6 ? 5 : 0.26 + 0.74 * k) * (0.09 + sin(PI * t)),
        rgb(0x8a5536, 0.47 + 0.53 * r()),
        13,
        high ? 18 : 10,
        4,
      )
    }
  }
  // Layers of swept hair carry the parting over the crown. Each lock
  // narrows under the occiput and joins the loose plait on its own side.
  for (const s of [-1, 1]) {
    function ribbon(u, t) {
      const points = [
        [-13 + s * (9 + u * 21), -25 + u * 13, 93 - 128 * u],
        [s * (52 + u * 3) - 9, -36 + u * 15, 68 - 161 * u],
        [s * (106 - 25 * u), -6 + u * 5, 41 - 196 * u],
        [s * (149 - 70 * u), 45 - 7 * u, 14 - 201 * u],
        [s * (168 - 106 * u), 112 - 26 * u, -15 - 207 * u],
        [s * (179 - 153 * u), 176 - 21 * u, -44 - 196 * u],
        [s * (158 - 147 * u), 241 - 6 * u, -76 - 142 * u],
        [s * (124 - 66 * u), 299 + 5 * u, -103 - 63 * u],
        [s * (103 - 22 * u), 329, -114 - 25 * u],
      ]
      let x = t * (points.length - 1),
        i = Math.min(points.length - 2, Math.floor(x)),
        k = x - i
      return points[i].map((b, j) => {
        let a = points[Math.max(0, i - 1)][j],
          c = points[i + 1][j],
          d = points[Math.min(points.length - 1, i + 2)][j]
        return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)))
      })
    }
    function crest(u, t, bias) {
      const p = ribbon(u, t)
      const ridge = 4.3 * Math.sin(39 * u + 4 * t + s) + 3.9 * Math.cos(68 * u - 5 * t) + bias
      p[0] += s * ridge * Math.sin(PI * t) * (1 - u * 0.83)
      p[1] -= ridge * Math.cos(t * PI) * 0.76
      p[2] -= ridge * (0.31 + 0.69 * u)
      return p
    }
    f.grid(high ? 85 : 38, high ? 57 : 22, (u, t) => {
      const shade =
        0.676 + 0.134 * Math.cos(39 * u + 4 * t + s) + 0.084 * Math.sin(19 * t - u * 37) + 0.134 * r()
      f.pt(p3(...crest(u, t, 0)), rgb(0x59352a, shade), 13)
    })
    const count = high ? 215 : 53
    for (let n = 0; n < count; n++) {
      const u = (n + r()) / count,
        seed = r() * tau,
        thick = n % 5 === 0
      const path = Array.from({ length: 14 }, (_, i) => {
        let t = i / 13,
          v = u + 0.027 * sin(seed + 6 * t) * sin(t * PI)
        return crest(v, t, thick ? 1.6 : 4.3 + 3.1 * sin(7 * t + seed))
      })
      const colour = blend(rgb(0x48271e), rgb(0x996344), r() ** 1.74)
      strand(
        f,
        path,
        (t) => (thick ? 6.9 : high ? 0.89 : 1.86) * (0.1 + 0.92 * sin(PI * t) ** 0.49),
        (t) => gain(colour, 0.739 + 0.165 * cos(9 * t + seed) + 0.179 * G(t - 0.32, 0.18)),
        13,
        high ? 27 : 13,
        thick ? 6 : 3,
        0.8,
      )
    }
  }
}

function tresses(parent, s, high) {
  const r = rng(114 + s),
    f = new Surface()
  const pts =
    s > 0
      ? [
          [55, 84, 129],
          [100, 148, 168],
          [114, 194, 166],
          [119, 228, 158],
          [110, 261, 166],
          [111, 310, 166],
          [106, 367, 163],
          [97, 416, 145],
        ]
      : [
          [-74, 63, 145],
          [-107, 119, 175],
          [-128, 173, 149],
          [-133, 223, 137],
          [-134, 275, 134],
          [-131, 315, 139],
          [-143, 358, 125],
          [-154, 384, 113],
        ]
  let a = group(parent, ...p3(...pts[1]))
  a.name = 'Temple ' + s
  for (let i = 0; i < (high ? 19 : 7); i++) {
    const offset = r() - 0.5,
      w = i < 2 ? 2.19 : 0.31 + r() * 0.59
    const tint = rgb(s > 0 ? 0x502c23 : 0x482c20, 0.63 + 0.55 * r())
    const path = pts.map(([x, y, z], j) => [
      x + offset * (6.1 - 0.615 * j) + 0.6 * r(),
      y + 1.4 * r() + (j === 7 ? 12 * offset : 0),
      z + 2 * r() + offset,
    ])
    strand(
      f,
      path,
      (t) => w * (0.89 + 0.2 * sin(PI * t)) * (1 - t ** 2.4),
      (t) => gain(tint, 0.92 + 0.18 * cos(t * 5.42)),
      13,
      high ? 33 : 14,
      5,
    )
  }
  for (let j = 0; j < (high ? 29 : 7); j++) {
    let d = (r() - 0.5) * 11,
      w = j < 3 ? 3.7 : 0.29 + 0.51 * r()
    let path = [
      [51 * s, 39, 154],
      [s * (97 + d), 69, 176],
      [s * (125 + d), 120, 158],
      [s * (139 + d * 0.62), 178, 139],
      [s * (138 + d * 0.6), 224, 134],
      [s * (146 + d * 0.38), 284, 128],
      [s * (153 + d * 0.53), 373, 111],
      [s * (157 + d), 462 + 7 * d, 113],
      [s * (161 + d * 2), 507 + 10 * d, 118],
    ]
    strand(
      f,
      path,
      (t) => w * (0.82 + 0.17 * sin(PI * t)) * (1 - t ** 1.57),
      rgb(0x79412b, 0.67 + 0.49 * r()),
      13,
      high ? 31 : 13,
      4,
    )
  }
  let m = f.finish(a, 'Wisps')
  m.position.copy(a.position).negate()
  let plait = new Surface(),
    b = group(parent, ...p3(108 * s, 297, -127))
  b.name = 'Braid ' + s
  for (let j = 0; j < (high ? 68 : 19); j++) {
    const angle = (tau * j) / 3,
      extra = j < 3 ? 0 : 1,
      offset = extra * (r() - 0.5) * 31
    const path = Array.from({ length: 48 }, (_, i) => {
      const t = i / 47,
        w = 23 * (1 - 0.54 * t)
      const x = 104 + 30 * sin(3.2 * t) - 28 * t + sin(t * 21 + angle) * w
      const z = -128 - 123 * smooth(t * 1.67) + 16 * sin(7 * t) + sin(t * 42 + 2 * angle) * w * 0.64
      return [s * (x + offset), 287 + 539 * t, z + extra * ((j % 8) * 3.7 - 11 + 2 * r())]
    })
    let tint = blend(rgb(0x492820), rgb(0x825339), r())
    strand(
      plait,
      path,
      (t) => (extra ? 1.52 : 20.6) * (1 - 0.54 * t) * smooth(11 * (1 - t)),
      (t) => gain(tint, 0.87 + 0.125 * sin(t * 35 + angle)),
      13,
      high ? 58 : 31,
      extra ? 3 : 8,
    )
  }
  let braid = plait.finish(b, 'Plait')
  braid.position.copy(b.position).negate()
}
let cache = []
export function sculpt(parent, high = false) {
  let key = +high
  if (!cache[key]) {
    let head = group(null),
      f = new Surface()
    anatomy(f, high)
    brows(f, high)
    hairline(f, high)
    f.finish(head, 'Violet')
    tresses(head, -1, high)
    tresses(head, 1, high)
    let opened = eyes(high, 0),
      closed = eyes(high, 1),
      lids = opened.finish(head, 'Lids')
    let geo = lids.geometry
    // Each clip is built against the same crease, lashes and corneal cap.
    cache[key] = { head, opened: new Float32Array(opened.p), closed: new Float32Array(closed.p) }
  }
  const { head, opened, closed } = cache[key]
  const bust = head.clone()
  parent.add(bust)
  if (high) {
    cache[key] = null
    bust.traverse((o) => {
      if (o.geometry) o.geometry.userData.shared = false
    })
  }
  let lids = bust.getObjectByName('Lids')
  lids.geometry = lids.geometry.clone()
  lids.geometry.userData.shared = false
  let parts = [-1, 1].map((s) => ({
    s,
    temple: bust.getObjectByName('Temple ' + s),
    braid: bust.getObjectByName('Braid ' + s),
  }))
  let lastT,
    lastYaw,
    drag = 0,
    vel = 0,
    dip = 0
  return function animate(t, k = 0, v = 0, twist = 0, tilt = 0, squeeze = 0) {
    let cycle = (t + 1.23) % 11.84,
      shut = 0
    for (let time of [3.79, 7.84, 8.23, 11.57]) {
      let u = cycle - time
      shut = max(shut, smooth(1 - abs(u) / (u < 0 ? 0.081 : 0.135)))
    }
    shut = max(shut, clamp(squeeze))
    let geo = lids.geometry,
      attr = geo.attributes.position
    if (shut !== lids.userData.closed) {
      let arr = attr.array
      for (let i = 0; i < arr.length; i++) arr[i] = mix(opened[i], closed[i], shut)
      attr.needsUpdate = true
      geo.computeVertexNormals()
      lids.userData.closed = shut
    }
    const yaw = parent.rotation.y + twist * 0.637
    const dt = clamp(t - (lastT ?? t), 0, 0.074)
    if (dt > 0) {
      const force = clamp((lastYaw - yaw) / dt, -6, 6)
      vel += (-89 * drag - 12.6 * vel + 5.7 * force) * dt
      drag = clamp(drag + vel * dt, -0.46, 0.46)
      dip = mix(dip, tilt + parent.rotation.x, 1 - Math.exp(-7.65 * dt))
    }
    lastYaw = yaw
    lastT = t
    for (let { s, temple, braid } of parts) {
      temple.rotation.z =
        0.072 * sin(k - 1.1) * v -
        0.208 * twist +
        0.024 * sin(t * 1.95 + s) +
        0.016 * sin(t * 3.81) +
        0.3 * parent.rotation.z -
        0.18 * drag
      temple.rotation.x = 0.094 * v * cos(k * 2 - 1.07) + 0.02 * sin(t * 2.21) + 0.83 * tilt
      braid.rotation.x =
        0.138 * v * cos(k - 0.62 * s) + 0.021 * sin(t * 2.37 + s) + 0.15 * twist + 0.4 * tilt - 0.6 * dip
      braid.rotation.z =
        0.062 * sin(k - 0.81) * v -
        0.177 * twist -
        0.66 * parent.rotation.z +
        0.593 * drag +
        0.022 * sin(t * 1.53 + s)
    }
  }
}
