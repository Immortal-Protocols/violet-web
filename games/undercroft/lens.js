import { smooth } from './shapes.js'

// Carry the usual follow camera through contact and release. A matching
// translation of eye and focus leaves the lens and view direction alone.
export function framing(room, p, a, b) {
  const e = room.performance
  if (!e) return
  if (e.g.mode === 'down' || e.age >= e.end) {
    room.performance = null
    return
  }
  const w = 0.32 * smooth(e.age / (e.entry + 0.32)) * smooth((e.end - e.age) / 0.88)
  const x = (e.g.x - p.x) * w
  const z = (e.g.z - p.z) * w
  a.x += x
  b.x += x
  a.z += z
  b.z += z
}
