import {
  T,
  Build,
  group,
  mesh,
  scene,
  uni,
  sin,
  cos,
  PI,
  TAU,
  clamp,
  mix,
  max,
  min,
  floor,
  hypot,
  rng,
  tone,
  pick,
  coverage,
  damp,
} from './core.js'

import { works, derrick, smog, ruin, barrel } from './scrap.js'
// Weathered rock strata. Shared rings give a rock a continuous outline even
// where one plane has slipped sideways above another.
const sunClay = [0xb85627, 0xd7733e, 0xcf7239, 0xe08446, 0xb76835]
const coldClay = [0xb86440, 0x934e3b, 0xb4724c, 0x9c5540, 0xd18554]
function rock(b, random, x, y, z, w, h, deep, kind = 60, stone = null) {
  const pillar = kind === 61 || (kind === 64 && h / w > 2.88),
    distant = kind === 64
  const ringCount = distant ? 6 : pillar ? 8 : w > 0.74 ? 8 : 6
  const outline = []
  const spin = random() * 5
  for (let i = 0; i < ringCount; i++) {
    const phase = spin + (TAU * (i + random() * 0.32)) / ringCount
    outline.push([cos(phase) * (0.82 + random() * 0.29), sin(phase) * (0.83 + random() * 0.27)])
  }
  const tilt = (random() - 0.5) * (pillar ? 0.73 : 0.28)
  const bands = pillar
    ? [
        [0, 1.38],
        [0.09, 1],
        [0.37, 0.86],
        [0.39, 0.8],
        [0.57, 0.89],
        [0.62, 0.77],
        [0.91, 0.76],
        [1, 0.59],
      ]
    : w > 0.44
      ? [
          [0, 0.81],
          [0.25, 1],
          [0.68, 0.89],
          [0.91, 0.67],
          [1, 0.38],
        ]
      : [
          [0, 0.94],
          [0.53, 1],
          [1, 0.53],
        ]
  const color = stone ?? pick(random, pillar || distant ? coldClay : sunClay)
  let last
  const face = outline.map(() => 0.94 + random() * 0.11)
  for (const [t, r] of bands) {
    const ring = outline.map(([a, c], i) => [
      x + w * (a * r + tilt * t + (random() - 0.5) * 0.14),
      y + h * (t + (0.042 + random() * 0.025) * a + 0.026 * c + 0.036 * random()),
      z + deep * (c * r + (random() - 0.5) * 0.15),
    ])
    if (last)
      for (let j = 0; j < ring.length; j++) {
        let k = (j + 1) % ring.length
        let c = tone(color, face[j] * (t === 0.39 || t === 0.62 ? 0.82 : 1))
        b.q(last[j], ring[j], ring[k], last[k], c, kind)
        if (!distant && (pillar || w > 1.1) && random() < 0.34) {
          // A chipped line cut into a single facet.
          const point = (u, v) =>
            [0, 1, 2].map((l) => mix(mix(last[j][l], ring[j][l], v), mix(last[k][l], ring[k][l], v), u))
          let from = point(0.1, 0.24),
            to = point(0.51, 0.43)
          let center = [x, y + h * t, z]
          for (let i = 0; i < 2; i++) {
            from[i * 2] = mix(center[i * 2], from[i * 2], 1.013)
            to[i * 2] = mix(center[i * 2], to[i * 2], 1.013)
          }
          b.tube(from, to, pillar ? 0.016 : 0.009, 0.002, 0x483237, 67, 3)
        }
      }
    last = ring
  }
  for (let j = 2; j < last.length; j++) b.tri(last[0], last[j - 1], last[j], tone(color, 1.09), kind)
}
function spire(b, r, x, z, k = 61, y = -0.45) {
  const h = 7 + r() * 15,
    w = 1.65 + r() * 2.13
  rock(b, r, x, y, z, w, h, w * 0.84, k)
  for (let j = 0; j < 4; j++) {
    const t = r() * TAU
    rock(
      b,
      r,
      x + w * cos(t),
      y,
      z + w * sin(t),
      w * 0.86,
      0.13 * h + r() * h * 0.11,
      w * 0.79,
      k === 64 ? 64 : 60,
    )
  }
}
function table(b, r, x, z, y, k) {
  const w = 3 + r() * 3,
    h = 5 + r() * 7
  const clay = pick(r, coldClay)
  for (let j = 0; j < 4; j++) {
    const u = x + (j - 1.57) * w * 0.78
    const height = h * (0.5 + r() * 0.51)
    rock(b, r, u, y, z + r() * 1.2, w * 0.92, height, w * 0.94, k, clay)
    rock(b, r, u, y + height * 0.71, z, w * 0.74, height * 0.36, w * 0.81, k, tone(clay, 1.06))
  }
}

export function road(e, o) {
  const b = new Build().origin(e.x, 0, e.z, e.ux, e.uz)
  const W = e.w + 0.38,
    seed = rng(e.id * 13839 + 9)
  const n = Math.max(2, Math.ceil(e.len / 6))
  const y = 0.012 + (e.id % 29) * 0.00029
  const P = (i, s) => [(e.len * i) / n, y, s * (W + seed() * 0.16), (e.len * i) / n, s]
  let last = [P(0, -1), P(0, 1)]
  for (let i = 1; i <= n; i++) {
    const pair = [P(i, -1), P(i, 1)]
    b.q(last[0], pair[0], pair[1], last[1], 0xedb986, 59)
    last = pair
  }
  b.done(o.root)
}
function brush(b, r, x, z, height) {
  const C = pick(r, [0x67504b, 0x6d5c43, 0x8c6d45, 0x936846])
  for (let j = 0; j < 9; j++) {
    let a = r() * TAU,
      w = 0.16 + r() * 0.31,
      h = height * (0.32 + r() * 0.74)
    b.tube([x, 0.01, z], [x + w * cos(a), h, z + w * sin(a)], 0.028, 0.001, C, 67, 4)
  }
}
export function side(e, t, o, smashed) {
  const { x, z, ux, uz, len, left, right, wide } = e
  const n = Math.ceil(len / 15.8),
    h = wide ? 4.47 : 1.17
  const r = rng((e.id * 3913 + t * 73199) ^ 123456)
  const s0 = mix(left * h, len + right * h, t / n),
    s1 = mix(left * h, len + right * h, (t + 1) / n)
  const mid = (s0 + s1) * 0.5,
    w = s1 - s0
  if (w < 0.36) return
  const X = x + ux * mid + uz * h,
    Z = z + uz * mid - ux * h
  const b = new Build().origin(X, 0, Z, ux, uz)
  // A broad sand shoulder with a broken raised lip at the existing boundary.
  if (wide) {
    o.walls.push({ x: X - ux * w * 0.5, z: Z - uz * w * 0.5, ux, uz, len: w, dx: ux * w, dz: uz * w })
    const profile = []
    for (let j = 0; j <= 7; j++) {
      let x = w * (j / 7 - 0.5),
        high = 0.31 + 0.43 * r()
      if (j === 0 || j === 7) high = 0.36
      let edge = 1.25 * r()
      profile.push([
        [x, -0.08, edge],
        [x, high * 0.45, -0.21],
        [x, high, -1.21 - r()],
        [x, high * 1.14, -4 - r() * 2],
        [x, -0.01, -9.6],
      ])
    }
    for (let j = 0; j < 7; j++)
      for (let k = 0; k < 4; k++) {
        b.q(profile[j][k], profile[j + 1][k], profile[j + 1][k + 1], profile[j][k + 1], 0xdfb778, 62)
      }
  }
  const region = 0.5 + 0.25 * sin(X * 0.024 + Z * 0.026) + 0.25 * cos(X * 0.041 - Z * 0.027)
  const pile = r()
  if (wide && w > 5) {
    const size = 0.7 + r() * 1.48
    let px = (r() - 0.5) * (w - 3),
      pz = -size - 0.3
    if (pile < 0.47) {
      for (let i = 0; i < 6; i++) {
        const s = (size * (0.54 + r() * 0.69)) / (1 + i * 0.24)
        rock(
          b,
          r,
          px + (r() - 0.5) * 2.83 * size,
          0.09,
          pz + (r() - 0.5) * 1.27,
          s,
          s * (0.63 + 0.44 * r()),
          s * 0.87,
        )
      }
    }
    if (pile < 0.38 && w > 7) {
      const g = new Build().origin(X, 0, Z, ux, uz)
      if (pile >= 0.124) ruin(g, rng(78391 + o.id * 119), (pile - 0.124) / 0.256, px)
      else if (region < 0.51) spire(g, r, px, -5.22)
      else table(g, r, 0.2, -8.6, -0.4, 61)
      const model = g.done(o.root)
      o.lots.push({ model, x: X + uz * 5, z: Z - ux * 5, w, H: 16 })
    }
  }
  // The spacing of dark flecks varies from grouped gravel to bare sand.
  for (let i = 0; i < 3 + floor(r() * 5); i++) {
    const pos = (r() - 0.5) * w,
      d = wide ? r() * 4 : 0.3
    let size = 0.064 + Math.pow(r(), 3) * 0.28
    if (r() < 0.143 && wide) brush(b, r, pos, d, 0.21 + r() * 0.46)
    else rock(b, r, pos, -0.022, d, size, size * 0.49, size * 0.61, 60)
  }
  if (wide && w > 6 && r() < 0.155) {
    const id = o.id * 100 + 51
    if (!smashed.has(id)) {
      const model = new Build()
      const height = 1.2 + r() * 0.71
      model.tube([0, -0.02, 0], [0.06, height, 0], 0.071, 0.063, 0x523336, 67, 6)
      model.tube([0.05, height - 0.48, 0], [0.064, height + 0.02, 0], 0.076, 0.074, 0xdf4930, 70, 6)
      model.tube([0.058, height - 0.26, 0], [0.059, height - 0.166, 0], 0.077, 0.078, 0xffe1a8, 70, 6)
      if (o.id % 4 === 2) barrel(model, 0, 0.012, 0, 0.371)
      const post = model.done(o.root)
      post.position.set(X - uz * 2.78, 0, Z + ux * 2.78)
      o.props.push({ x: post.position.x, z: post.position.z, type: 'light', model: post, base: 0, id })
    }
  }
  if (wide && w > 8 && r() < 0.135)
    o.anchors.push({ x: X - uz * 1.52, z: Z + ux * 1.52, u: ux, v: uz, id: o.id * 12 + 1, dist: w * 0.62 })
  b.done(o.root)
}
export function maskLots(lots, cx, cz, h, px, pz, dt) {
  const dx = cx - px,
    dz = cz - pz,
    len = hypot(dx, dz),
    a = dx / len,
    c = dz / len
  for (const lot of lots) {
    const x = lot.x - px,
      z = lot.z - pz,
      t = x * a + z * c
    const off = Math.abs(x * c - z * a)
    let occ = clamp((t + 3) / 4) * clamp((len + 6 - t) / 5) * clamp((9.78 - off) / 4)
    lot.opacity = damp(lot.opacity ?? 1, 1 - occ, 9, dt)
    coverage(lot.model, lot.opacity)
  }
}
export function horizon() {
  // Distant scenery is built in several rings. Parallax is reduced at distance.
  const r = rng(43816),
    sky = new Build(),
    mounts = new Build()
  const sphere = new T.SphereGeometry(540, 32, 20)
  const v = sphere.getAttribute('position')
  const constant = new Float32Array(v.count)
  constant.fill(69)
  sphere.setAttribute('kind', new T.BufferAttribute(constant, 1))
  sphere.setAttribute('tint', new T.BufferAttribute(new Float32Array(v.count * 3), 3))
  const dome = mesh(sphere, scene)
  dome.layers.set(3)
  let last
  const bands = [
    [51, -4],
    [72, -2],
    [90, 2],
    [123, 6],
    [154, 3],
    [187, 8],
    [217, 6],
    [265, 15],
    [310, 17],
    [352, 26],
    [431, 28],
    [470, 9],
  ]
  for (const [radius, y] of bands) {
    const next = []
    for (let j = 0; j < 128; j++) {
      const a = (j * TAU) / 128,
        t = radius * (1 + 0.043 * sin(a * 9 + radius * 0.02))
      next.push([t * cos(a), y + r() * 1.1, t * sin(a)])
    }
    if (last)
      for (let j = 0; j < 128; j++) {
        const k = (j + 1) % 128
        sky.q(last[j], next[j], next[k], last[k], y < 4 ? 0x7e6343 : 0xddb078, 63)
      }
    last = next
  }
  // Towers seen at the skyline, in groups separated by open country.
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16 + r() * 0.114,
      d = 110 + r() * 70
    const x = cos(a) * d,
      z = sin(a) * d
    if (i % 3 === 0) for (let j = 0; j < 3; j++) spire(mounts, r, x + j * 8, z + j * 4, 64, j * 0.98)
    else table(mounts, r, x, z, 1, 64)
  }
  const ridges = sky.done(scene),
    mesas = mounts.done(scene)
  const columns = new Build()
  spire(columns, r, -9, -71, 64, 0)
  table(columns, r, 29, -83, 0, 64)
  works(columns, 11, -0.19, -94, 0.716)
  smog(columns, 11, 13.98, -94, 0.793, 1)
  smog(columns, 15.31, 10.61, -94, 0.624, 2)
  for (let j = 0; j < 6; j++) {
    let theta = (TAU * (j + 0.436)) / 6,
      x = 140 * sin(theta),
      z = -140 * cos(theta)
    works(mounts, x, 1, z, 1.1)
    smog(mounts, x, 22.56, z, 1, j + 4)
    derrick(mounts, x + 21, 1, z + 6, 15 + r() * 11)
  }
  let startX, startZ, startAz
  const stones = columns.done(scene)
  stones.layers.set(3)
  ridges.layers.set(3)
  mesas.layers.set(3)
  return (h, cam, t) => {
    dome.position.copy(cam.position)
    if (startX == null || (h.v === 0 && Math.hypot(startX - h.x, startZ - h.z) > 19)) {
      startX = h.x
      startZ = h.z
      startAz = Math.atan2(uni.sun.value.x, -uni.sun.value.z)
    }
    stones.position.set(startX, -0.75, startZ)
    stones.rotation.y = -startAz
    ridges.position.set(h.x, 0, h.z)
    mesas.position.set(h.x, -4, h.z)
    uni.centre.value.set(h.x, 0, h.z)
  }
}
