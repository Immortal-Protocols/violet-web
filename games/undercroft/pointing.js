import { T, V, max, min, hypot, abs, clamp, smooth } from './shapes.js'
import { camera, material } from './render.js'
import { nearest, clear } from './nav.js'
import { selectable } from './stealth.js'

// Use the canvas in the iframe's own CSS pixels. A scaled handset, Retina
// pixels and the internal low-resolution pass all share this projection.
function screen(v, rect) {
  v.project(camera)
  return { x: rect.left + (rect.width * (1 + v.x)) / 2, y: rect.top + (rect.height * (1 - v.y)) / 2 }
}
// Project a soft capsule around each animated limb, including the light
// swinging off the hand. Keep the nearer target when two margins overlap.
function hit(room, a, x, y, rect) {
  const position = (b) => b.getWorldPosition(V())
  const crown = position(a.model.head)
  if (!clear(room, camera.position, crown, 0.01, true)) return Infinity
  const top = screen(crown, rect)
  const sole = screen(V(a.x, (a.y || 0) + 0.09, a.z), rect)
  const size = hypot(sole.x - top.x, sole.y - top.y)
  const radius = a.knight ? clamp(size * 0.24 + 16, 29, 51) : clamp(size * 0.225 + 6, 19, 40)
  function capsule(start, end, r) {
    const dx = end.x - start.x,
      dy = end.y - start.y
    const u = clamp(((x - start.x) * dx + (y - start.y) * dy) / max(1, dx * dx + dy * dy))
    return hypot(x - start.x - dx * u, y - start.y - dy * u) / r
  }
  let best = capsule(top, sole, radius)
  if (!a.knight) return best
  for (const l of a.model.limbs) {
    const hand = screen(position(l.hand), rect)
    const feet = screen(position(l.foot), rect)
    best = min(
      best,
      capsule(screen(position(l.elbow), rect), hand, max(21, radius * 0.71)),
      capsule(sole, feet, max(20, radius * 0.68)),
    )
    if (l.s < 0 && a.lantern && a.light) {
      const lantern = screen(V(a.light.x, a.light.y - 0.06, a.light.z), rect)
      best = min(best, capsule(hand, lantern, max(26, radius * 0.88)))
    }
  }
  return best
}
export function inFrame(room) {
  return room.guards.some((g) => {
    if (!selectable(g)) return false
    const v = V(g.x, 1.19, g.z).project(camera)
    return abs(v.x) < 0.88 && abs(v.y) < 0.84 && v.z < 1 && clear(room, camera.position, g, 0.04, true)
  })
}
const elevation = (room, z) => (room.links[0] === -2 ? clamp((-z - room.h + 2.6) * 0.303, 0, 0.87) : 0)
function doorway(room, d) {
  const dx = d === 1 ? 1 : d === 3 ? -1 : 0,
    dz = d === 2 ? 1 : d === 0 ? -1 : 0
  return {
    room,
    door: d,
    goal: { x: dx * (room.w - 0.46), z: dz * (room.h - 0.46) },
    exit: { x: dx * (room.w + 0.62), z: dz * (room.h + 0.62) },
  }
}
export function pick(room, p, x, y, rect) {
  const u = (x - rect.left) / rect.width,
    v = (y - rect.top) / rect.height
  if (u < 0 || v < 0 || u > 1 || v > 1) return
  camera.updateMatrixWorld()
  let best = 1,
    guard
  for (const g of room.guards) {
    if (!selectable(g)) continue
    const score = hit(room, g, x, y, rect)
    if (score < best) {
      guard = g
      best = score
    }
  }
  const self = hit(room, p, x, y, rect)
  if (guard && (best < 0.58 || self > 0.62 || best < self)) return { room, guard }
  if (self < 0.83) return { room, stop: true }

  const ray = new T.Raycaster()
  ray.setFromCamera({ x: 2 * u - 1, y: 1 - 2 * v }, camera)
  const { origin: o, direction: r } = ray.ray
  if (r.y >= -0.001) return
  const point = ray.ray.at(-o.y / r.y, V())
  // The final stairway rises towards the north arch.
  if (elevation(room, point.z)) {
    for (let i = 0; i < 5; i++) ray.ray.at((elevation(room, point.z) - o.y) / r.y, point)
  }
  // Test the upright opening too. Tapping the dark space beneath an arch
  // should take her through it even if the floor behind is out of sight.
  for (let d = 0; d < 4; d++) {
    if (!room.links[d]) continue
    const horizontal = d % 2,
      axis = horizontal ? 'x' : 'z',
      cross = horizontal ? 'z' : 'x'
    const half = horizontal ? room.w : room.h,
      sign = d === 0 || d === 3 ? -1 : 1
    const edge = sign * half,
      travel = (edge - o[axis]) / r[axis]
    if (travel > 0 && Number.isFinite(travel)) {
      const q = ray.ray.at(travel, V()),
        height = q.y - elevation(room, q.z)
      if (height >= 0 && height < 2.68 && abs(q[cross]) < 1.02 && r[axis] * sign > 0) return doorway(room, d)
    }
    if (sign * point[axis] > half - 0.46) {
      const offset = abs(point[cross])
      if (offset < 1.08 || (offset < 1.42 && sign * point[axis] > half + 0.22)) return doorway(room, d)
    }
  }
  // Presses in the near foreground can land just beyond a cut-away wall.
  const goal = nearest(room, {
    x: clamp(point.x, 0.33 - room.w, room.w - 0.33),
    z: clamp(point.z, 0.33 - room.h, room.h - 0.33),
  })
  return { room, goal }
}

// A second material shares all the scene lighting and the animated mesh.
// Only the selected character receives edge light, including through turns.
let selected
export function illuminate(g, on) {
  if (!selected) {
    selected = new T.ShaderMaterial({
      side: material.side,
      uniforms: { ...material.uniforms, picked: { value: 1 } },
      vertexShader: material.vertexShader,
      fragmentShader: material.fragmentShader,
    })
  }
  g.model.root.traverse((n) => {
    if (n.material === (on ? material : selected)) n.material = on ? selected : material
  })
}
function ripple(room) {
  const m = new T.MeshBasicMaterial({
    color: new T.Color(1, 1, 1),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const ring = new T.Mesh(new T.TorusGeometry(0.19, 0.013, 6, 36), m)
  ring.rotation.x = -Math.PI / 2
  ring.layers.set(1)
  room.root.add(ring)
  return ring
}
export function feedback(room) {
  const order = room.order
  if (room.ring) room.ring.visible = !!order?.goal && !order.guard
  const pulse = material.uniforms.selection
  if (pulse) pulse.value = order?.guard ? 0.58 + 0.42 * (1 - smooth(order.time / 0.38)) : 0
  if (!order) return
  const t = order.time
  if (order.guard) return
  const ring = (room.ring ??= ripple(room)),
    a = order.goal
  ring.position.set(a.x, elevation(room, a.z) + 0.044, a.z)
  ring.scale.setScalar(0.52 + 0.79 * smooth(t / 0.29) - 0.35 * smooth((t - 0.22) / 0.49))
  ring.material.opacity = 0.91 - 0.41 * smooth((t - 0.12) / 0.58)
}
