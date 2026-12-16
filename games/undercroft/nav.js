import { clamp, min, max, abs, hypot, dist } from './shapes.js'
export function valid(room, x, z, r = 0.29, ignore = null) {
  if (abs(x) > room.w - r || abs(z) > room.h - r) return false
  for (let o of room.obstacles)
    if (o !== ignore && !o.gone && abs(o.x - x) < o.rx + r && abs(o.z - z) < o.rz + r) return false
  return true
}
export function move(room, a, dx, dz, r = 0.28, player = false) {
  let { w, h, links } = room
  let x = a.x + dx,
    z = a.z + dz
  for (let o of room.obstacles) {
    if (o.gone) continue
    if (abs(x - o.x) < o.rx + r && abs(a.z - o.z) < o.rz + r)
      x = o.x + Math.sign(a.x - o.x || 1) * (o.rx + r + 0.0001)
    if (abs(x - o.x) < o.rx + r && abs(z - o.z) < o.rz + r)
      z = o.z + Math.sign(a.z - o.z || 1) * (o.rz + r + 0.0001)
  }
  let hx = w - r,
    hz = h - r
  if (player) {
    if (links[x > 0 ? 1 : 3] && abs(z) < 0.794) hx = w + 1
    if (links[z > 0 ? 2 : 0] && abs(x) < 0.794) hz = h + 1
    if (abs(a.x) > w - r + 0.01 && abs(x) > w - r) {
      z = clamp(z, -0.793, 0.793)
      hx = w + 1
    }
    if (abs(a.z) > h - r + 0.01 && abs(z) > h - r) {
      x = clamp(x, -0.793, 0.793)
      hz = h + 1
    }
  }
  a.x = clamp(x, -hx, hx)
  a.z = clamp(z, -hz, hz)
}
export function clear(room, a, b, r = 0, eyes = false) {
  const vx = b.x - a.x || 0.000001,
    vz = b.z - a.z || 0.000001
  for (let o of room.obstacles) {
    if (o.gone || (eyes && !o.high && !(b.duck > 0.62 && ['coffin', 'crate', 'barrel'].includes(o.type))))
      continue
    let x = (o.x - a.x) / vx,
      h = (o.rx + r) / abs(vx),
      z = (o.z - a.z) / vz,
      d = (o.rz + r) / abs(vz)
    if (max(0, x - h, z - d) < min(1, x + h, z + d)) return false
  }
  return true
}
export function nearest(room, a, r = 0.33) {
  if (valid(room, a.x, a.z, r)) return { x: a.x, z: a.z }
  for (let d = 0.165; d < 5; d += 0.18)
    for (let j = 0; j < 18; j++) {
      let x = a.x + d * Math.sin(j * 0.3491),
        z = a.z + d * Math.cos(j * 0.3491)
      if (valid(room, x, z, r)) return { x, z }
    }
  return { x: 0, z: 0 }
}
// Visibility graph around inflated cover. Actor radius is included in every segment test.
export function graph(room) {
  let nodes = []
  for (let o of room.obstacles)
    if (!o.gone)
      for (let sx of [-1, 1])
        for (let sz of [-1, 1]) {
          let x = o.x + sx * (o.rx + 0.367),
            z = o.z + sz * (o.rz + 0.367)
          if (valid(room, x, z, 0.31)) nodes.push({ x, z, edges: [] })
        }
  for (let a of nodes)
    for (let b of nodes) if (a !== b && clear(room, a, b, 0.298)) a.edges.push([b, dist(a, b)])
  room.nodes = nodes
}
export function path(room, a, goal, startRadius = 0.288) {
  let b = nearest(room, goal)
  if (clear(room, a, b, startRadius + 0.004)) return [b]
  for (let n of room.nodes) {
    n.prev = null
    n.used = false
    n.cost = clear(room, a, n, startRadius) ? dist(a, n) : Infinity
  }
  let best = Infinity,
    end = null
  for (;;) {
    let u = null,
      k = best
    for (let n of room.nodes)
      if (!n.used && n.cost < k) {
        u = n
        k = n.cost
      }
    if (!u) break
    u.used = true
    if (dist(u, b) + k < best && clear(room, u, b, 0.297)) {
      end = u
      best = dist(u, b) + k
    }
    for (let [v, d] of u.edges)
      if (k + d < v.cost) {
        v.cost = k + d
        v.prev = u
      }
  }
  let result = [b]
  while (end) {
    result.unshift(end)
    end = end.prev
  }
  return result
}
