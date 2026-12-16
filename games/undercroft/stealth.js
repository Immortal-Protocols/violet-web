import { turn, clamp, dist, atan2, abs, PI, tau, sin, cos, hypot, min, max, mix, smooth } from './shapes.js'
import { nearest, move, path, clear, graph } from './nav.js'
import { makeActor } from './actors.js'
import { visibility, bodyRange } from './cover.js'
import { sound } from './sound.js'
import { candleLight, incident } from './candle.js'
import { stride } from './motion.js'
export { stride }
export function spawn(room, routes, saved, p) {
  graph(room)
  room.guards = routes.map((route, id) => {
    let heavy = room.seed === 11 ? id === 0 : (room.seed * 3 + id * 2) % 7 === 0
    // Keep lanterns tied to patrols across saves. A pair can share
    // one moving pool of light, leaving space to slip around it.
    const variant = (room.seed + id) % 3
    const duty = (room.seed * 19 + 7) % 31
    const carrier = routes.length > 1 && duty % 2 ? 1 : 0
    const lantern = !heavy && duty >= 12 && id === carrier
    let a = {
      id,
      knight: true,
      heavy,
      lantern,
      variant,
      model: makeActor(room.root, true, heavy, variant, lantern),
      stride: 0,
      gait: 0,
      mode: 'patrol',
      look: 0,
      wait: 0,
      alert: 0,
      repath: 0,
      seen: new Set(),
      next: 1,
      fall: 0,
      timer: 0,
      cooldown: 0,
      grip: 0,
    }
    a.route = route.map((q) => nearest(room, q, 0.38))
    let first = a.route.reduce((m, q, i) => (dist(q, p) > 2.31 && m < 0 ? i : m), -1)
    if (first < 0) first = 0
    a.next = (first + 1) % route.length
    Object.assign(a, a.route[first])
    a.yaw = atan2(a.route[a.next].x - a.x, a.route[a.next].z - a.z)
    let dead = saved?.bodies?.[id]
    if (dead)
      Object.assign(a, { x: dead[0], z: dead[1], yaw: dead[2], roll: dead[3] || 0, mode: 'down', fall: 1 })
    return a
  })
}
// A guard remembers a location, a direction and a reason, never a
// reference to a moving source. Strong evidence survives minor noises.
const priority = {
  foot: 1,
  glow: 4,
  stone: 2,
  chains: 3,
  shards: 3,
  collapse: 3,
  fire: 4,
  fall: 5,
  alarm: 6,
  body: 6,
  glimpse: 7,
  lost: 8,
}
const bearing = (a, b) => atan2(b.x - a.x, b.z - a.z)
function seek(g, pos, reason, room, facing = bearing(g, pos)) {
  g.mode = 'investigate'
  g.timer = 7.5
  g.path = null
  g.goal = nearest(room, pos)
  g.clue = { ...g.goal, facing, visits: 0 }
  g.repath = 0
  g.wait = reason === 'lost' ? 0 : reason === 'glimpse' ? 0.092 : 0.255
  g.reason = reason
  if (g.cooldown <= 0 && reason !== 'lost' && reason !== 'body') {
    sound('listen', g, 0.8)
    g.cooldown = 1.3
  }
}

// Choose a nearby vantage point from known cover corners and a fan in
// the last direction of travel. A second guard checks the opposite flank.
function sweep(room, g, flank = false) {
  const c = g.clue
  const first = c.visits === 0
  const yaw = c.facing + (flank ? (g.id ? 1 : -1) * 1.27 : first ? 0 : (g.id ? -1 : 1) * 1.64)
  let best = -Infinity,
    point = null
  const consider = (p) => {
    const d = dist(c, p)
    if (d < 1.32 || d > 3.84 || dist(p, g) < 0.83) return
    if (
      room.guards.some((other) => other !== g && other.mode !== 'down' && dist(p, other.goal || other) < 1.23)
    )
      return
    let score = 1.62 * cos(bearing(c, p) - yaw) - 0.56 * abs(d - 2.57)
    if (!clear(room, c, p, 0, true)) score += 1.05
    if (score <= best) return
    let length = 0,
      prev = g
    for (let q of path(room, g, p)) {
      if (!clear(room, prev, q, 0.277)) return
      length += dist(prev, q)
      prev = q
    }
    if (length > (flank ? 12 : 5.41)) return
    score -= 0.139 * length
    if (score > best) {
      best = score
      point = { x: p.x, z: p.z }
    }
  }
  for (const n of room.nodes) consider(n)
  for (const offset of [0, 0.63, -0.63, 1.25, -1.25, 2.2, -2.2]) {
    const a = yaw + offset
    consider(nearest(room, { x: c.x + sin(a) * 2.57, z: c.z + cos(a) * 2.57 }, 0.394))
  }
  return point
}
export function noise(room, pos, r, reason) {
  let heard = []
  for (let g of room.guards) {
    if (['down', 'held', 'chase'].includes(g.mode) || g.tracking) continue
    if (g.mode !== 'patrol' && (priority[g.reason] > priority[reason] || reason === 'foot')) continue
    if (g.clue && reason === g.reason && dist(g.clue, pos) < 0.68) continue
    const distance = dist(g, pos) * (clear(room, pos, g, 0, true) ? 1 : 1 / 0.72)
    if (distance < r) heard.push({ g, distance })
  }
  heard.sort((a, b) => a.distance - b.distance)
  heard.forEach(({ g }, i) => {
    seek(g, pos, reason, room)
    if (i || reason === 'alarm') {
      const post = sweep(room, g, true)
      if (post) {
        g.goal = post
        g.clue.visits = 1
      }
    }
  })
}
function scan(g) {
  g.mode = 'search'
  g.timer = 0.94 + 0.21 * g.id + (priority[g.reason] >= 5 ? 0.43 : 0)
  g.scanTime = g.timer
  g.scanYaw = g.yaw
  g.alert = max(g.alert, 0.29)
  g.path = null
}
function faces(a, b, cone) {
  let dx = b.x - a.x,
    dz = b.z - a.z,
    yaw = a.yaw + (a.look || 0) * 0.72
  return sin(yaw) * dx + cos(yaw) * dz > cone * hypot(dx, dz)
}
export function selectable(g) {
  return g.mode !== 'held' && g.mode !== 'down' && g.mode !== 'chase'
}
export function canSilence(room, p, a) {
  return selectable(a) && dist(a, p) < 1.42 && !faces(a, p, -0.33) && clear(room, a, p, 0.061)
}
export function target(room, p) {
  return room.guards.filter((a) => canSilence(room, p, a)).sort((a, b) => dist(a, p) - dist(b, p))[0]
}
import { take } from './encounters.js'
import { perform, reaction } from './repertoire.js'
export function subdue(room, p, g) {
  if (!p.act) take(room, p, g)
}
export function think(room, p, g, dt, t, capture) {
  if (g.mode === 'held') {
    reaction(room, g, dt, noise)
    // Advance both roots at the same sample, including the first frame
    // of a tap order or buffered keyboard action.
    if (p.act?.g === g && p.act.kind === 'sweep') {
      p.act.age = g.event.age
      perform(room, p, g, g.event.age)
    }
    return
  }
  if (g.mode === 'down') return
  let range = dist(p, g),
    visible = clear(room, g, p, 0, true)
  let exposure = visibility(room, p)
  const chasing = g.mode === 'chase'
  const sight = exposure.range + (chasing ? 0.78 + 1.11 * exposure.light : 0)
  // A lit figure brushing past a shoulder is conspicuous. The blind side
  // behind a patrol stays useful. Close contact is perceptible in the dark.
  const close = smooth((2.36 - range) / 1.42)
  const cone = mix(chasing ? 0.135 : 0.51, 0.021 - 0.298 * exposure.light, close)
  let seen = visible && range < sight && (faces(g, p, cone) || range < 0.51)
  if (room.grace > 0) seen = false
  // A sustained patch of candlelight at a patrol's feet prompts a
  // glance back. He still needs a clear view to identify her.
  if (g.mode === 'patrol' && !seen && visible && room.grace <= 0 && p.glow > 0 && range < 2.1) {
    const source = candleLight(p)
    const spill = clear(room, source, g, 0, true) ? incident(source, g, 0) : 0
    g.spill = (g.spill || 0) + dt * smooth((spill - 0.179) / 0.268)
    if (g.spill > 0.88) {
      seek(g, p, 'glow', room)
      g.spill = 0
    }
  } else g.spill = max(0, (g.spill || 0) - dt * 1.54)
  g.cooldown -= dt
  g.repath -= dt
  g.timer -= dt
  g.wait -= dt
  if (seen) {
    const old = g.tracking
    const dx = p.x - (old?.x ?? p.x),
      dz = p.z - (old?.z ?? p.z)
    const blend = 1 - Math.exp(-dt * 9)
    g.tracking = {
      x: p.x,
      z: p.z,
      vx: mix(old?.vx || 0, dx / dt, blend),
      vz: mix(old?.vz || 0, dz / dt, blend),
      time: (old?.time || 0) + dt,
    }
    let was = g.alert
    g.alert = min(
      1,
      g.alert +
        dt *
          mix(
            (1.31 + 1.05 * (1 - range / sight)) * exposure.rate,
            3.77 + 1.47 * exposure.light,
            smooth((1.61 - range) / 0.73),
          ),
    )
    if (was < 0.075 && g.alert >= 0.075 && g.cooldown <= 0) {
      sound('listen', g, 1.21)
      g.cooldown = 1.12
    }
    if (g.alert >= 1 && g.mode !== 'chase') {
      g.mode = 'chase'
      g.reason = 'sight'
      g.repath = 0
      g.wait = 0.12
      sound('alarm', g)
      noise(room, g, 6.8, 'alarm')
    }
    if (g.mode === 'chase') g.goal = { x: p.x, z: p.z }
    g.timer = 2.86
  } else {
    const last = g.tracking
    if (last) {
      const moving = hypot(last.vx, last.vz) > 0.39
      const facing = moving ? atan2(last.vx, last.vz) : g.yaw
      if (g.mode === 'chase') {
        // Run to the last sighting first, continuing the observed line
        // only as far as a clear stretch of floor allows.
        const step = moving ? min(0.92, hypot(last.vx, last.vz) * 0.48) : 0
        const predicted = nearest(room, { x: last.x + step * sin(facing), z: last.z + step * cos(facing) })
        g.goal = clear(room, last, predicted, 0.28) ? predicted : { x: last.x, z: last.z }
        g.clue = { x: last.x, z: last.z, facing, visits: 0 }
        g.reason = 'lost'
        g.repath = 0
      } else if (last.time > 0.092 || g.alert > 0.21) seek(g, last, 'glimpse', room, facing)
      g.tracking = null
    }
    if (g.mode !== 'chase') g.alert = max(0, g.alert - dt * (g.mode === 'patrol' ? 0.76 : 0.216))
    else if (g.timer <= 0) {
      g.alert = 0.58
      seek(g, g.goal, 'lost', room, g.clue?.facing)
    }
  }
  if (g.mode === 'chase' && range < 0.841 && visible && room.grace <= 0) {
    capture(g)
    return
  }
  if (g.mode !== 'chase' && !seen) {
    for (let a of room.guards) {
      if (
        a.mode === 'down' &&
        !g.seen.has(a.id) &&
        dist(g, a) < bodyRange(room, a, p) &&
        faces(g, a, 0.24) &&
        clear(room, g, a, 0, true)
      ) {
        g.seen.add(a.id)
        seek(g, a, 'body', room)
        sound('alarm', g, 0.6)
        g.alert = 0.52
        break
      }
    }
  }
  let x = g.x,
    z = g.z,
    yaw = g.yaw,
    walking = false
  // Lead a change of direction with the shoulders, followed by the
  // supporting foot. Look toward an approaching turn while slowing down.
  let lead = 0
  if (g.wait > 0.0 && g.mode === 'patrol') {
    let route = g.route[g.next],
      angle = atan2(route.x - g.x, route.z - g.z)
    lead = clamp(turn(g.yaw, angle, 1) - g.yaw, -1, 1) * (1 - smooth((g.wait - 0.068) / 0.515))
  }
  g.lead = mix(g.lead || 0, lead, 1 - Math.exp(-9.3 * dt))
  let watch = seen && g.mode !== 'chase'
  if (watch) {
    let aim = atan2(p.x - g.x, p.z - g.z),
      delta = turn(g.yaw, aim, 1) - g.yaw
    g.look = mix(g.look, clamp(delta, -0.54, 0.54), 1 - Math.exp(-9 * dt))
    g.yaw += clamp(delta * (1 - Math.exp(-5.3 * dt)), -dt * 4, dt * 4)
  } else if (g.mode === 'search') {
    const phase = clamp(1 - g.timer / g.scanTime)
    const sweepAngle = (g.id ? -1 : 1) * (0.91 * smooth(phase / 0.34) - 1.96 * smooth((phase - 0.39) / 0.51))
    const delta = g.scanYaw + sweepAngle - g.yaw
    g.look = mix(g.look, clamp(delta, -0.69, 0.69), 1 - Math.exp(-9 * dt))
    g.yaw += delta * (1 - Math.exp(-3.62 * dt))
    if (g.timer <= 0) {
      const count = priority[g.reason] >= 5 ? 2 : 1
      const next = g.clue && g.clue.visits < count && sweep(room, g)
      g.repath = 0
      if (next) {
        g.clue.visits++
        g.goal = next
        g.mode = 'investigate'
        g.timer = 4.11
      } else {
        g.mode = 'patrol'
        g.goal = null
        g.reason = null
        g.clue = null
        g.next = g.route.reduce((index, v, i) => (dist(g, v) < dist(g, g.route[index]) ? i : index), g.next)
      }
    }
  } else if (g.wait > 0) {
    const turnTo =
      g.mode === 'patrol'
        ? g.lead * 0.63 + 0.23 * sin(t * 1.7 + g.id)
        : clamp(turn(g.yaw, bearing(g, g.goal), 1) - g.yaw, -0.77, 0.77)
    g.look = mix(g.look, turnTo, 1 - Math.exp(-7 * dt))
  } else {
    let goal = g.mode === 'patrol' ? g.route[g.next] : g.goal
    if (g.repath <= 0 || !g.path?.length) {
      g.path = path(room, g, goal)
      g.repath = g.mode === 'chase' ? 0.145 : 0.65
    }
    while (g.path.length > 1 && dist(g, g.path[0]) < 0.112) g.path.shift()
    let aim = g.path[0],
      r = dist(g, aim)
    if (r < 0.129 || (g.mode === 'investigate' && g.timer < 0)) {
      if (g.mode === 'investigate' || (g.mode === 'chase' && !seen)) {
        scan(g)
      } else if (g.mode === 'patrol') {
        g.wait = 0.87 + 0.65 * room.r()
        g.next = (g.next + 1) % g.route.length
        g.repath = 0
      }
    } else {
      let target = atan2(aim.x - g.x, aim.z - g.z),
        delta = turn(g.yaw, target, 1) - g.yaw
      let chasing = g.mode === 'chase',
        rate = g.mode === 'patrol' ? 2.77 : chasing ? 6.7 : 4.48
      const velocity = clamp(delta * 7.2, -rate, rate)
      g.turnRate = mix(g.turnRate || 0, velocity, 1 - Math.exp(-(chasing ? 21 : 14) * dt))
      g.yaw += g.turnRate * dt
      g.look = mix(
        g.look,
        clamp(
          0.89 * delta + (g.mode === 'patrol' ? 0.196 * sin(1.62 * t + 0.69 * g.variant) : 0),
          -0.661,
          0.661,
        ),
        1 - Math.exp(-9 * dt),
      )
      let face = 1 - smooth((abs(delta) - 0.11) / 1.01)
      let cruise = chasing
        ? 2.95
        : g.mode === 'patrol'
          ? (1.013 + g.id * 0.057 + 0.033 * sin(0.86 * t + g.variant)) *
            (1 - 0.039 * cos(2 * g.stride - 0.58) + 0.013 * sin(g.stride + 0.34))
          : 1.72
      let speed =
        cruise * face * (g.path.length > 1 || chasing ? 1 : 0.27 + 0.73 * smooth((r - 0.073) / 0.737))
      g.speed = mix(g.speed || 0, speed, 1 - Math.exp(-dt * (speed > (g.speed || 0) ? 7.65 : 12.6)))
      let d = min(r, g.speed * dt) * (0.14 + 0.86 * face),
        heading = turn(g.yaw, target, 0.74)
      move(room, g, sin(heading) * d, cos(heading) * d, 0.28)
      walking = true
    }
  }
  if (!walking) {
    g.turnRate = 0
    g.speed = (g.speed || 0) * Math.exp(-12 * dt)
    if (g.speed > 0.038 && !watch && g.mode !== 'search')
      move(room, g, sin(g.yaw) * dt * g.speed, cos(g.yaw) * dt * g.speed, 0.28)
  }
  g.twist = mix(g.twist || 0, clamp(((g.yaw - yaw) / dt) * 0.15, -1, 1), 1 - Math.exp(-8 * dt))
  for (let b of room.guards) {
    if (b === g || b.mode === 'down') continue
    let d = dist(g, b)
    if (d < 0.54 && d > 0.005)
      move(room, g, ((g.x - b.x) / d) * dt * 0.49, ((g.z - b.z) / d) * dt * 0.49, 0.28)
  }
  stride(g, hypot(g.x - x, g.z - z), dt)
}
