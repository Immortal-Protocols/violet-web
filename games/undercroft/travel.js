import { sin, cos, dist, clamp, min, max } from './shapes.js'
import { path, nearest, clear } from './nav.js'
import { subdue, canSilence, selectable } from './stealth.js'
import { illuminate } from './pointing.js'

export function stop(room) {
  if (!room?.order) return
  if (room.order.guard) illuminate(room.order.guard, false)
  if (room.ring) room.ring.visible = false
  room.order = null
}
export function commit(room, p, request) {
  // A tap as Violet lets go is a real floor destination. Project
  // it immediately while that point is still under the user's finger.
  const releasing = p.act?.kind === 'sweep' && p.act.age >= p.act.g.event.end - 0.425
  if (!request || request.room !== room || (p.act && p.act.kind !== 'gate' && !releasing)) return false
  const g = request.guard,
    old = room.order
  stop(room)
  p.buffer = 0
  if (request.stop || (g && (!selectable(g) || old?.guard === g))) return true
  const { guard, goal, door, exit } = request
  room.order = { guard, goal, door, exit, time: 0, repath: 0, stuck: 0 }
  if (g) illuminate(g, true)
  return true
}
function follow(room, p, order) {
  const g = order.guard,
    x = sin(g.yaw),
    z = cos(g.yaw)
  const side = (p.x - g.x) * z - (p.z - g.z) * x
  const forward = (p.x - g.x) * x + (p.z - g.z) * z
  const point = (along, across) =>
    nearest(room, { x: g.x + x * along + z * across, z: g.z + z * along - x * across })
  // Re-evaluate the moving goal, keeping the same side through a turn.
  // Avoid plotting a path through the centre of the other actor.
  if (!order.side || Math.abs(side) > 1.08) order.side = side < 0 ? -1 : 1
  if (forward > -0.12 && Math.abs(side) < 1.15) {
    const flank = point(-0.44, 1.64 * order.side)
    if (dist(flank, g) > 1.08) return flank
  }
  return point(-0.97, clamp(side * 0.24, -0.43, 0.43))
}

// Feed the same acceleration, wall, cloth and footstep simulation as a
// keyboard direction. A route never directly advances the character or her gait.
export function steer(room, p, dt) {
  const order = room.order
  if (!order) return
  const g = order.guard
  order.time += dt
  if (g) {
    if (!selectable(g)) {
      stop(room)
      return
    }
    if (canSilence(room, p, g)) {
      if (order.time < 0.24) return { x: 0, z: 0, quiet: true }
      stop(room)
      subdue(room, p, g)
      return
    }
  }
  // A guard order always means a quiet approach, even from across
  // a room. A nearby floor tap is a way to sneak into position too.
  const quiet =
    !!g ||
    room.guards.some(
      (a) => selectable(a) && dist(a, p) < (order.quiet ? 2.98 : 2.54) && clear(room, a, p, 0, true),
    )
  order.quiet = quiet
  order.repath -= dt
  if (!order.route || (g && order.repath <= 0) || order.nodes !== room.nodes) {
    const goal = g ? follow(room, p, order) : order.goal
    order.route = path(room, p, goal, 0.232)
    order.nodes = room.nodes
    if (order.exit) order.route.push(order.exit)
    order.repath = 0.12
  }
  const route = order.route
  while (route.length > 1) {
    const next = route[1]
    if (
      dist(p, route[0]) > 0.12 &&
      !(next === order.exit ? Math.abs(order.door % 2 ? p.z : p.x) < 0.46 : clear(room, p, next, 0.29))
    )
      break
    route.shift()
  }
  const goal = route[0],
    d = dist(p, goal),
    last = route.length === 1
  // Brake over the remaining glide. Stop steering before the target is
  // underfoot so a little momentum cannot turn into a 180-degree pivot.
  const vx = goal.x - p.x,
    vz = goal.z - p.z
  const glide = max(0, (vx * p.vx + vz * p.vz) / max(0.001, d)) * 0.062
  if (!order.exit && last && d < max(0.055, glide + 0.016)) {
    if (!g || (order.time > 1 && order.stuck > 1.15)) stop(room)
    else order.stuck += dt
    return { x: 0, z: 0, quiet }
  }
  if (!order.origin || dist(p, order.origin) > 0.078) {
    order.origin = { x: p.x, z: p.z }
    order.stuck = 0
  } else if ((order.stuck += dt) > 0.39) {
    order.route = null
    if (order.stuck > 1.15) {
      stop(room)
      return
    }
  }
  const pace = min(1, d / (last && !order.exit ? (quiet ? 0.257 : 0.406) : 0.23))
  const scale = pace / max(d, 0.001)
  return { x: vx * scale, z: vz * scale, quiet }
}
