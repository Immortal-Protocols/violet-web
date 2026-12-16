import { T, scene, mesh, clamp, cos, sin, min, max, abs, hypot, exp, rng } from './core.js'
import { level } from './sand.js'
import { smoke, burst } from './effects.js'
import { bodyHit } from './audio.js'

// A component is one connected strip of indices in a vehicle's original
// builder. Keep its exact paint, UVs and folds when it leaves the chassis.
const parts = new WeakMap(),
  bits = []
let dice = rng(7816)
function catalogue(geo) {
  if (parts.has(geo)) return parts.get(geo)
  const ids = geo.index.array,
    pos = geo.getAttribute('position'),
    list = []
  for (let i = 0; i < ids.length; ) {
    const start = i,
      first = ids[i]
    let last = first
    do {
      last = max(last, ids[i], ids[i + 1], ids[i + 2])
      i += 3
    } while (i < ids.length && min(ids[i], ids[i + 1], ids[i + 2]) <= last)
    let l = 1e5,
      r = -l,
      b = l,
      t = r,
      k = l,
      e = r
    for (let j = first; j <= last; j++) {
      const x = pos.getX(j),
        y = pos.getY(j),
        z = pos.getZ(j)
      l = min(x, l)
      r = max(r, x)
      b = min(b, y)
      t = max(t, y)
      k = min(k, z)
      e = max(e, z)
    }
    const span = hypot(r - l, t - b, e - k)
    if (span > 0.57 && span < 3.28 && t > 0.31 && last - first >= 3)
      list.push({ start, end: i, first, last, x: (l + r) * 0.5, y: (b + t) * 0.5, z: (k + e) * 0.5, span })
  }
  parts.set(geo, list)
  return list
}
export function restore(c) {
  for (const m of [c.shell, c.tank]) {
    if (m?.userData.source) {
      m.geometry.dispose()
      m.geometry = m.userData.source
      delete m.userData.source
    }
  }
  c.crumple = 0
  c.hubLoss = 0
}
function throwPart(c, geo, x, y, z, r, tyre, strength, stats) {
  if (bits.length >= 46) drop(bits.shift())
  const m = mesh(geo, scene),
    sn = sin(c.a),
    cs = cos(c.a)
  const dir = Math.sign(x) || 1
  m.rotation.set(0, -c.a, 0, 'YXZ')
  const kick = dir * (2.81 + dice() * 5.1) * strength
  const p = {
    m,
    r,
    tyre,
    x: c.x + cs * x - sn * z,
    y: c.y + y,
    z: c.z + sn * x + cs * z,
    vx: c.dx * (0.71 + dice() * 0.35) + cs * kick,
    vy: 2.88 + dice() * 4.27 * strength,
    vz: c.dz * (0.71 + dice() * 0.35) + sn * kick,
    wx: tyre ? -c.v / r : 4 + 8 * dice(),
    wz: dir * (tyre ? 0.46 : 4.15 + dice() * 8),
    wy: (dice() - 0.5) * (tyre ? 1.35 : 12),
    life: tyre ? 4.5 : 3.4,
    bounces: 0,
  }
  m.position.set(p.x, p.y, p.z)
  bits.push(p)
  stats.pieces++
}
function drop(p) {
  p.m.removeFromParent()
  if (!p.tyre) p.m.geometry.dispose()
}
export function stepScrap(dt, h, clear = false) {
  if (clear) dice = rng(7816)
  for (let i = bits.length - 1; i >= 0; i--) {
    const p = bits[i]
    if (clear || (p.life -= dt) <= 0 || hypot(h.x - p.x, h.z - p.z) > 58) {
      drop(p)
      bits.splice(i, 1)
      continue
    }
    p.vy -= 17.6 * dt
    p.x += p.vx * dt
    p.z += p.vz * dt
    p.y += p.vy * dt
    const g = level(p.x, p.z) + p.r
    if (p.y <= g && p.vy < 0) {
      const first = p.bounces === 0,
        power = -p.vy
      if (power > 2.5) {
        if (first && hypot(h.x - p.x, h.z - p.z) < 15 && p.r > 0.19)
          bodyHit(clamp(((p.x - h.x) * cos(h.a) + (p.z - h.z) * sin(h.a)) / 7, -0.88, 0.88))
        if (!p.tyre && first) burst(p.x, g, p.z, 4, p.vx, p.vz)
        smoke(p.x, g, p.z, p.vx, p.vz)
        p.bounces++
      }
      p.y = g
      p.vy = power < 1 ? 0 : power * (p.tyre ? 0.55 : 0.33)
      const f = power > 1 ? (p.tyre ? 0.887 : 0.656) : exp(-dt * (p.tyre ? 0.86 : 4.9))
      p.vx *= f
      p.vz *= f
      p.wz *= f
      p.wy *= f
      p.wx = p.tyre ? -hypot(p.vx, p.vz) / p.r : p.wx * f
    }
    const m = p.m
    m.position.set(p.x, p.y, p.z)
    m.rotation.x += p.wx * dt
    m.rotation.z += p.wz * dt
    m.rotation.y += p.wy * dt
    if (p.life < 0.27) m.scale.setScalar(clamp(p.life / 0.27))
  }
}
export function shearWheel(c, x, z, stats) {
  const wheel = c.wheels
    .filter((w) => w.m.visible && w.m.parent === c.root)
    .sort(
      (a, b) => hypot(a.m.position.x - x, a.m.position.z - z) - hypot(b.m.position.x - x, b.m.position.z - z),
    )[0]
  if (!wheel || c.track || c.hubLoss >= 2) return
  const { m, r } = wheel
  m.visible = false
  c.hubLoss++
  c.grip *= 0.76
  throwPart(c, m.geometry, m.position.x, r + 0.1, m.position.z, r, true, 1, stats)
  c.wobble = wheel.s
}
export function buckle(body, px, py, pz, force, breaks, stats) {
  const c = body.owner || body,
    m = body.owner ? c.tank : c.shell
  if (force < 0.08 || !m || (c.crumple > (c.player ? 6 : 12) && !breaks)) return
  c.crumple++
  if (!m.userData.source) {
    m.userData.source = m.geometry
    m.geometry = m.geometry.clone()
  }
  const geo = m.geometry,
    data = geo.attributes.position.data,
    idx = geo.index
  const sn = sin(body.a),
    cs = cos(body.a)
  const localX = (px - body.x) * cs + (pz - body.z) * sn,
    localZ = (pz - body.z) * cs - (px - body.x) * sn
  let x = clamp(localX, -body.W, body.W),
    y = clamp(py - body.y, 0.55, 1.9),
    z = clamp(localZ, -body.L, body.L)
  if (abs(x) + abs(z) < 0.49) {
    x = body.W * (c.lane || 1)
    z = -body.L * 0.44
  }
  const radius = 1.48 + force * 1.21
  const a = data.array
  for (let i = 0; i < a.length; i += 9) {
    const dx = a[i] - x,
      dy = a[i + 1] - y,
      dz = a[i + 2] - z
    const k = max(0, 1 - (dx * dx + 0.73 * dy * dy + dz * dz) / (radius * radius)) * force
    if (k <= 0) continue
    const fold = sin(a[i + 2] * 5.7 + a[i] * 4.7)
    a[i] += k * ((-0.301 * x) / body.W + 0.081 * fold)
    a[i + 1] += k * (0.185 * fold - 0.197 * dy + 0.035)
    a[i + 2] += k * ((-0.412 * z) / body.L + 0.114 * fold)
    a[i + 3] *= 1 - 0.221 * k
    a[i + 4] *= 1 - 0.308 * k
    a[i + 5] *= 1 - 0.377 * k
  }
  data.needsUpdate = true
  if (!breaks || body.owner) return
  const list = catalogue(m.userData.source)
  for (let n = 0; n < breaks; n++) {
    let best = 6,
      part
    for (let q of list) {
      if (idx.array[q.start] === idx.array[q.start + 1]) continue
      const d = hypot(x - q.x, y - q.y, z - q.z) + dice() * 0.64 - 0.32 * q.span
      if (d < best) {
        best = d
        part = q
      }
    }
    if (!part) break
    const q = part,
      b = new T.BufferGeometry()
    const v = new T.InterleavedBuffer(a.slice(q.first * 9, (q.last + 1) * 9), 9)
    for (let i = 0; i < v.array.length; i += 9) {
      v.array[i] -= q.x
      v.array[i + 1] -= q.y
      v.array[i + 2] -= q.z
    }
    for (let [name, dim, off] of [
      ['position', 3, 0],
      ['tint', 3, 3],
      ['kind', 1, 6],
      ['uv', 2, 7],
    ])
      b.setAttribute(name, new T.InterleavedBufferAttribute(v, dim, off))
    b.setIndex(Array.from(idx.array.subarray(q.start, q.end), (i) => i - q.first))
    idx.array.fill(q.first, q.start, q.end)
    idx.needsUpdate = true
    throwPart(c, b, q.x, q.y, q.z, 0.099 + 0.08 * q.span, false, 0.85 + 0.36 * force, stats)
  }
}
