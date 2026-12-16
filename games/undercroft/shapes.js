import * as T from 'three'
export { T }
export const { sin, cos, sqrt, PI, abs, max, min, floor, atan2, hypot } = Math,
  tau = PI * 2
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  mix = (x, y, t) => x + (y - x) * t,
  turn = (a, b, t) => a + atan2(sin(b - a), cos(b - a)) * t,
  dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const V = (...args) => new T.Vector3(...args)
export function rng(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function rgb(c, k = 1) {
  return [((c >> 16) * k) / 255, (((c >> 8) & 255) * k) / 255, ((c & 255) * k) / 255]
}
export function group(parent, x = 0, y = 0, z = 0, ry = 0) {
  let g = new T.Group()
  g.position.set(x, y, z)
  g.rotation.y = ry
  if (parent) parent.add(g)
  return g
}
// Batch each rigid body into a single draw. Colour and surface category belong to the stone, never to a projected image.
export class Form {
  constructor() {
    this.p = []
    this.c = []
    this.m = []
    this.mat = 0
    this.rng = rng(912)
    this.at(0, 0, 0)
  }
  at(x, y, z, a = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.ca = cos(a)
    this.sa = sin(a)
    return this
  }
  point(p) {
    return [
      this.x + this.ca * p[0] + this.sa * p[2],
      this.y + p[1],
      this.z + this.ca * p[2] - this.sa * p[0],
    ]
  }
  face(a, b, c, col, m = this.mat) {
    this.p.push(...a, ...b, ...c)
    this.c.push(...col, ...col, ...col)
    this.m.push(m, m, m)
  }
  quad(a, b, c, d, col, m = this.mat) {
    this.face(a, b, d, col, m)
    this.face(b, c, d, col, m)
  }
  // Sweep shaped rings upward. Each contour may shift, pleat or change depth independently.
  loft(rows, n, c, m = this.mat, warp = null, phase = 0) {
    let prev,
      col = rgb(c)
    for (let j = 0; j < rows.length; j++) {
      let [y, w, d = w, x = 0, z = 0] = rows[j],
        r = []
      for (let i = 0; i < n; i++) {
        let a = phase + (tau * i) / n,
          p = [x + w * sin(a), y, z + d * cos(a)]
        if (warp) warp(p, a, j, i)
        r.push(this.point(p))
      }
      for (let i = 0; i < n; i++) {
        let k = (i + 1) % n
        if (prev) this.quad(prev[i], prev[k], r[k], r[i], col, m)
        if (i > 0 && k && j === 0) this.face(r[0], r[k], r[i], col, m)
        if (i > 0 && k && j === rows.length - 1) this.face(r[0], r[i], r[k], col, m)
      }
      prev = r
    }
    return this
  }
  block(x, y, z, w, h, d, c, b = 0, m = this.mat, rough = 0, rot = 0, tilt = 0, roll = 0) {
    let W = w * 0.5,
      D = d * 0.5,
      H = h * 0.5,
      col = rgb(c)
    b = min(W * 0.75, D * 0.75, H * 0.75, b)
    let pts = b
      ? [
          [W - b, D],
          [W, D - b],
          [W, -D + b],
          [W - b, -D],
          [-W + b, -D],
          [-W, -D + b],
          [-W, D - b],
          [-W + b, D],
        ]
      : [
          [W, D],
          [W, -D],
          [-W, -D],
          [-W, D],
        ]
    let rings = b
      ? [
          [-H, b],
          [-H + b, 0],
          [H - b, 0],
          [H, b],
        ]
      : [
          [-H, 0],
          [H, 0],
        ]
    let off = pts.map(() => [this.rng() - 0.5, this.rng() - 0.5, this.rng() - 0.5])
    let q =
      rot || tilt || roll ? new T.Quaternion().setFromEuler(new T.Euler(tilt, rot, roll, 'YXZ')) : null
    let prev
    for (let [u, e] of rings) {
      let r = pts.map(([px, pz], i) => {
        let a = off[i],
          p = V(px * (1 - e / W) + rough * a[0], u + rough * a[1], pz * (1 - e / D) + rough * a[2])
        if (q) p.applyQuaternion(q)
        return this.point([x + p.x, y + p.y, z + p.z])
      })
      for (let i = 0; i < r.length; i++) {
        let k = (i + 1) % r.length
        if (prev) this.quad(prev[i], prev[k], r[k], r[i], col, m)
        if (i && k && u === -H) this.face(r[0], r[k], r[i], col, m)
        if (i && k && u === H) this.face(r[0], r[i], r[k], col, m)
      }
      prev = r
    }
    return this
  }
  rod(a, b, r, c, n = 7, m = this.mat, r2 = r) {
    let v = V(...a),
      w = V(...b),
      q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), w.clone().sub(v).normalize()),
      col = rgb(c)
    let ring = (pt, width) =>
      Array.from({ length: n }, (_, i) =>
        this.point(
          V(sin((tau * i) / n) * width, 0, cos((tau * i) / n) * width)
            .applyQuaternion(q)
            .add(pt)
            .toArray(),
        ),
      )
    let f = ring(v, r),
      s = ring(w, r2)
    for (let i = 0; i < n; i++) {
      let k = (i + 1) % n
      this.quad(f[i], f[k], s[k], s[i], col, m)
      if (i && k) {
        this.face(f[0], f[k], f[i], col, m)
        this.face(s[0], s[i], s[k], col, m)
      }
    }
    return this
  }
  ball(x, y, z, w, h, d, c, m = this.mat, n = 8) {
    return this.loft(
      [
        [-1, 0.22],
        [-0.68, 0.76],
        [-0.12, 1],
        [0.58, 0.84],
        [0.96, 0.35],
      ].map(([j, k]) => [y + h * j, w * k, d * k, x, z]),
      n,
      c,
      m,
    )
  }
  ring(x, y, z, w, h, r, c, m = 2, rot = 0, n = 12) {
    let p = (a) => [x + sin(a) * w * cos(rot), y + cos(a) * h, z + sin(a) * w * sin(rot)]
    for (let i = 0; i < n; i++) this.rod(p((i * tau) / n), p(((i + 1) * tau) / n), r, c, 5, m)
    return this
  }
  mesh(parent, material) {
    let g = new T.BufferGeometry()
    for (let [name, a, k] of [
      ['position', this.p, 3],
      ['tint', this.c, 3],
      ['kind', this.m, 1],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(a, k))
    g.computeVertexNormals()
    let mesh = new T.Mesh(g, material)
    parent.add(mesh)
    return mesh
  }
}
