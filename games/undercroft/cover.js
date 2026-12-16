import { abs, min, max, atan2, sin, cos, mix, clamp, smooth, turn, dist } from './shapes.js'
import { clear } from './nav.js'
import { incident, patrolLamp, wickPower, candleLight } from './candle.js'

// A narrow capture band and a wider release band prevent oscillation where
// the player skims a wall at an oblique angle. The input normal is never locked.
export function wallStep(room, p, x, z, dt) {
  // A thumb pushed straight into the bevel should slide through the arch.
  // Only assist inside the opening and never override lateral intent.
  if (!p.hug || p.hug < 0.2) {
    function bevel(d, gap, along, forward, across) {
      if (!room.links[d] || forward <= 0.18 || abs(across) > 0.103 || abs(along) > 1.177 || gap < 0) return 0
      const weight = smooth((1.273 - gap) / 0.737) * smooth((abs(along) - 0.601) / 0.262)
      return -Math.sign(along) * weight * min(0.623, forward * 0.693)
    }
    const dx = bevel(z > 0 ? 2 : 0, room.h - abs(p.z), p.x, z * Math.sign(p.z), x)
    const dz = bevel(x > 0 ? 1 : 3, room.w - abs(p.x), p.z, x * Math.sign(p.x), z)
    x += dx
    z += dz
  }
  let best = null,
    margin = 0.6
  const wall = (gap, nx, nz, door, along) => {
    if (gap < 0.12 || gap > margin || (door && abs(along) < 1.18)) return
    let outward = x * nx + z * nz
    if (outward > 0.26) return
    let same = nx === p.nx && nz === p.nz
    if (!same && gap > 0.473) return
    let rank = gap - (same ? 0.077 : 0)
    if (!best || rank < best.rank) best = { nx, nz, rank, gap }
  }
  let { links, w, h } = room
  wall(w - p.x, -1, 0, links[1], p.z)
  wall(w + p.x, 1, 0, links[3], p.z)
  wall(h - p.z, 0, -1, links[2], p.x)
  wall(h + p.z, 0, 1, links[0], p.x)
  let weight = 0
  if (best && !p.act) {
    p.nx = best.nx
    p.nz = best.nz
    let along = best.nx ? p.z : p.x,
      k = best.nx > 0 ? 3 : best.nx < 0 ? 1 : best.nz > 0 ? 0 : 2
    let arch = !room.links[k] && k !== 2 && (room.intro ? k === 3 : (k + room.seed) % 3 !== 0)
    let gap = arch ? abs(along + (room.intro ? 0.91 : 0)) : 4
    p.gapPad = mix(p.gapPad || 0, 0.027 + 0.194 * (1 - smooth((gap - 1.03) / 0.61)), 1 - Math.exp(-15 * dt))
    weight = smooth((0.575 - best.gap) / 0.245)
  }
  p.hug = mix(p.hug || 0, weight, 1 - Math.exp(-(weight > p.hug ? 8 : 12) * dt))
  if (p.hug < 0.003) p.hug = 0
  let tangent = x * p.nz - z * p.nx
  if (abs(tangent) > 0.16) p.lastSide = Math.sign(tangent)
  p.side = mix(p.side, p.lastSide, 1 - Math.exp(-9 * dt))
  // A sidelong glance follows the nearest visible patrol as it goes past.
  let glance = 0,
    nearest = 3.98
  if (p.hug > 0.05)
    for (let g of room.guards) {
      if (g.mode === 'down' || g.mode === 'held') continue
      let d = dist(p, g)
      if (d >= nearest || !clear(room, p, g, 0, true)) continue
      nearest = d
      let vx = g.x - p.x,
        vz = g.z - p.z
      let theta = atan2(vx * p.nz - vz * p.nx, vx * p.nx + vz * p.nz)
      glance = clamp(clamp(theta, -1.04, 1.04) - p.side * 1.08, -1.51, 1.51) * smooth((3.98 - d) / 1.63)
    }
  p.look = mix(p.look || 0, glance * p.hug, 1 - Math.exp(-6 * dt))
  let target = x || z ? atan2(x, z) : p.yaw
  if (best) {
    let flat = atan2(best.nx, best.nz)
    target = turn(flat, flat + 0.254 * p.side, p.hug)
    if (abs(tangent) > 0.16) p.throwYaw = flat + Math.sign(tangent) * Math.PI * 0.5
    else if (p.throwYaw == null) p.throwYaw = flat
  } else if (p.hug < 0.18) p.throwYaw = null
  let delta = turn(p.yaw, target, 1) - p.yaw
  p.turnLead = mix(p.turnLead || 0, clamp(delta * 0.764, -1, 1), 1 - Math.exp(-16 * dt))
  // Allow the body to finish turning after a stick reversal, even
  // when the stick passes through neutral on a diagonal.
  const targetRate = clamp(delta * (best ? 10.7 : 12.28), best ? -8.46 : -9.74, best ? 8.46 : 9.74)
  const rate = (p.yawRate = mix(p.yawRate || 0, targetRate, 1 - Math.exp(-dt * (best ? 25 : 23))))
  p.yaw += rate * dt
  if (!best && p.hug < 0.3) {
    let m = 0.41 + 0.59 * (1 - smooth((abs(delta) - 0.8) / 1.98))
    x *= m
    z *= m
  }
  // Drift the last few centimetres to rest, leaving free movement along the stone.
  if (best && weight > 0.01) {
    let settle = min(0.67, max(0, best.gap - 0.264) * 5) * weight
    x -= best.nx * settle
    z -= best.nz * settle
  }
  return [x, z]
}

// A lantern can reveal a figure to a second patrol, but cannot
// shine through a pier. Check the observer's sightline independently.
function exposure(room, p, height, extra) {
  let energy = 0
  const sample = (l) => {
    if (!l || l.power <= 0 || !clear(room, l, p, 0, true)) return
    energy += incident(l, p, height)
  }
  for (const l of room.lights) sample(l)
  for (const man of room.guards) sample(patrolLamp(man))
  if (extra) sample(extra)
  return smooth((energy - 0.019) / 0.379)
}
export function bodyRange(room, fallen, p) {
  return mix(1.44, 5.76, exposure(room, fallen, 0.27, p.glow > 0 ? candleLight(p) : null))
}
export function visibility(room, p) {
  const height = 1.11 - 0.235 * p.duck - 0.079 * p.hug + (p.y || 0)
  const flame = clamp(wickPower(p) / 1.42)
  const light = 1 - (1 - exposure(room, p, height)) * (1 - Math.sqrt(flame))
  const hide = clamp(0.64 * p.duck + 0.36 * p.hug)
  const motion = clamp(p.gait)
  const shadeRange = 1.36 + 0.87 * motion - 0.63 * hide
  const brightRange = 5.26 + 1.18 * flame - 1.29 * hide + 0.45 * motion
  const range = mix(shadeRange, brightRange, light)
  const rate = mix(0.37 + 0.21 * motion, 1.14, light) * (1 - 0.35 * hide)
  return { range: max(0.91, range), rate, dark: 1 - light, light }
}
