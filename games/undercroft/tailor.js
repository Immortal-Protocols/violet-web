import { T, abs, max, smooth, sin } from './shapes.js'
import { names } from './anatomy.js'
import { material } from './render.js'
const cache = new Map()
// Quantized positions, weights and quad triangulation are compiled from the
// fitted pattern. Keep a shared bind geometry per costume, never per pose.
export function dress(model, pattern, lookup) {
  const { root, skeleton, guard, variant } = model
  const key = guard ? 1 + (variant % 3) : 0
  let g = cache.get(key)
  if (!g) {
    g = new T.BufferGeometry()
    const buf = Uint8Array.from(atob(pattern.data), (c) => c.charCodeAt(0))
    const raw = new DataView(buf.buffer),
      count = pattern.size
    const pos = [],
      tint = [],
      kind = [],
      sk = [],
      wt = []
    const palette = guard
      ? [
          [0.752, 0.521, 0.383],
          [
            [0.498, 0.296, 0.192],
            [0.42, 0.211, 0.177],
            [0.479, 0.357, 0.257],
          ][key - 1],
          [0.756, 0.506, 0.361],
          [0.146, 0.126, 0.122],
        ]
      : [
          [0.838, 0.588, 0.47],
          [0.965, 0.949, 0.92],
          [0, 0, 0],
          [0.236, 0.193, 0.175],
        ]
    const slots = names.map((k) => skeleton.bones.indexOf(lookup[k]))
    for (let i = 0; i < count; i++) {
      const o = i * 16,
        surface = buf[o + 14],
        shade = buf[o + 15] / 188
      const x = raw.getInt16(o, true) / 24000,
        y = raw.getInt16(o + 2, true) / 24000,
        z = raw.getInt16(o + 4, true) / 24000
      pos.push(x, y, z)
      const colour = palette[surface - 1]
      let darken = 1
      if (surface === 3) {
        const chin = 0.598 + 0.047 * smooth((abs(x) - 0.024) / 0.043) + 0.006 * sin(x * 167)
        const beard = smooth((chin - y) * 164) * smooth((y - 0.527) * 45) * smooth((z + 0.005) * 31)
        const upper =
          smooth((0.015 - abs(y - 0.611 + abs(x) * 0.22)) * 126) *
          smooth((0.032 - abs(x)) * 138) *
          smooth((z - 0.059) * 52)
        darken = 1 - max(beard * 0.76, upper * 0.49) * (0.89 + 0.098 * sin(i * 13))
      }
      tint.push(colour[0] * shade * darken, colour[1] * shade * darken, colour[2] * shade * darken)
      // Same skin and cloth response on both rigs, including the
      // quantised falloff and grazing light on a turning sleeve.
      kind.push(
        guard ? (surface === 2 || surface === 4 ? 21 : 20) : surface === 2 ? 14 : surface === 4 ? 4 : 12,
      )
      let total = 0
      const influences = []
      for (let j = 0; j < 4; j++) {
        const k = buf[o + 6 + j],
          w = buf[o + 10 + j]
        if (!w) continue
        const l = model.limbs[x > 0 ? 1 : 0]
        if (names[k].startsWith('lowerarm')) {
          // Split the skin at the elbow across the inner fold and radius.
          const depth = (l.shoulderY - y - l.upper) / l.lower
          const t = smooth((depth - 0.23) / 0.647) * 0.83
          const f = 0.58 * smooth(1 - abs(depth) * 5)
          if (t > 0.01) influences.push([skeleton.bones.indexOf(l.twist), w * t])
          if (f > 0.01) influences.push([skeleton.bones.indexOf(l.crease), w * f])
          influences.push([slots[k], w * (1 - t - f)])
        } else influences.push([slots[k], w])
      }
      influences.sort((a, b) => b[1] - a[1])
      for (let k = 0; k < 4; k++) total += influences[k]?.[1] || 0
      for (let k = 0; k < 4; k++) {
        sk.push(influences[k]?.[0] ?? 0)
        wt.push((influences[k]?.[1] || 0) / total)
      }
    }
    for (const [k, array, n] of [
      ['position', pos, 3],
      ['kind', kind, 1],
      ['tint', tint, 3],
      ['skinWeight', wt, 4],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(array, n))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(sk, 4))
    g.setIndex(new T.BufferAttribute(new Uint16Array(buf.buffer, count * 16), 1))
    g.computeVertexNormals()
    g.userData.shared = true
    cache.set(key, g)
  }
  const skin = new T.SkinnedMesh(g, material)
  skin.frustumCulled = false
  skin.name = guard ? 'Watch_Gambeson' : 'Violet_Linen'
  root.add(skin)
  skin.bind(skeleton, new T.Matrix4())
  return skin
}
