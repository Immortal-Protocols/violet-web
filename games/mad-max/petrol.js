// Fuel belongs to the chase, not the HUD. A can keeps the donor's
// velocity, bounces, then drops onto its side on the local dune.
import { Build, mesh, scene, sin, cos, clamp, hypot, rng } from './core.js'
import { bar, coal, salt, brass, signs } from './hardware.js'
import { level, roadless } from './sand.js'
import { reclaim } from './audio.js'
import { smoke } from './effects.js'
const b = new Build()
b.box(0, 0, 0, 0.73, 0.858, 0.422, 0xe02d0f, 3)
b.box(0, 0.413, 0, 0.67, 0.114, 0.398, 0xb62410, 3)
for (const s of signs) {
  const z = s * 0.217
  for (const i of signs) bar(b, [-0.295, i * 0.312, z], [0.295, -i * 0.312, z], 0.034, 0xff7941, 3)
  bar(b, [s * 0.17, 0.427, 0], [s * 0.15, 0.612, 0], 0.051, coal)
  b.box(0, s * 0.368, 0, 0.741, 0.058, 0.443, s < 0 ? coal : salt, 3)
}
bar(b, [-0.15, 0.619, 0], [0.15, 0.619, 0], 0.055, coal)
bar(b, [0.29, 0.429, 0], [0.349, 0.535, 0], 0.087, brass)
const geo = b.geo()
export function salvageFuel() {
  const pieces = Array.from({ length: 4 }, () => {
    const m = mesh(geo, scene)
    m.name = 'Jerry can'
    return { m }
  })
  let next, spare, r
  function reset() {
    next = spare = 0
    r = rng(159)
    for (const p of pieces) p.m.visible = false
  }
  reset()
  function drop(x, y, z, dx, dz, staticCan) {
    const p = pieces.find((p) => !p.m.visible)
    if (!p) return
    p.m.visible = true
    Object.assign(p, { x, y, z, dx, dz, vy: staticCan ? 0 : 4.6, age: 0, turn: r() * 5, staticCan, roll: 0 })
  }
  function step(dt, h, pack, stats, heading, open) {
    next -= dt
    spare -= dt
    h.fuel = Math.max(0, h.fuel - dt * (0.002 + h.v * 0.00084 + h.boost * 0.043))
    h.starved = h.fuel < 0.11
    for (const c of pack) {
      if (!c.dead || c.dead < 3.53 || c.spent || c.whirled || c.bike) continue
      c.spent = true
      if (next > 0 || h.fuel > 0.86 || hypot(c.x - h.x, c.z - h.z) > 24) continue
      const s = c.lane || 1
      drop(c.x, c.y + 1.52, c.z, c.dx * 0.82 + h.dx * 0.26 + 2.4 * s, c.dz * 0.82 + h.dz * 0.26, false)
      next = 5.8
    }
    // An old stash comes into view in open sand if the last wrecks were
    // too far behind to scavenge. Keep reserve power for missed pickups.
    if (h.fuel < 0.32 && spare <= 0 && open) {
      const sn = sin(heading),
        cs = cos(heading),
        side = (r() - 0.5) * 3.7
      for (let i = 0; i < 2; i++)
        drop(
          h.x + sn * (89 + 1.3 * i) + cs * (side + i),
          0,
          h.z - cs * (89 + 1.3 * i) + sn * (side + i),
          0,
          0,
          true,
        )
      spare = 8.2
    }
    for (const p of pieces) {
      if (!p.m.visible) continue
      p.age += dt
      const a = p.x - h.x,
        b = p.z - h.z,
        d = hypot(a, b)
      if (d > 131 || p.age > (p.staticCan ? 11 : 5.2)) {
        p.m.visible = false
        continue
      }
      if (!p.staticCan) {
        p.x += dt * p.dx
        p.z += dt * p.dz
        p.vy -= dt * 19
        p.y += dt * p.vy
        p.roll += dt * 8
        const floor = level(p.x, p.z) + 0.356
        if (p.y <= floor) {
          p.y = floor
          p.vy *= -0.38
          p.dx *= 0.66
          p.dz *= 0.66
          if (p.vy < 1.2) p.staticCan = true
          else smoke(p.x, p.y, p.z, p.dx, p.dz)
        }
      } else {
        p.y = roadless(p.x, p.z) + 0.415
        p.roll %= Math.PI * 2
        if (p.roll > Math.PI) p.roll -= Math.PI * 2
        p.roll *= Math.exp(-dt * 11)
      }
      const side = a * cos(h.a) + b * sin(h.a),
        along = b * cos(h.a) - a * sin(h.a)
      const near = Math.abs(side) < h.W + 1.85 && Math.abs(along) < h.L + 1.34
      if (near && p.age > 0.14 && h.clearance < 1 && h.fuel < 0.96) {
        h.fuel = Math.min(1, h.fuel + 0.48)
        h.starved = false
        reclaim(clamp(side * 0.3, -0.8, 0.8))
        stats.refills++
        p.m.visible = false
        smoke(p.x, p.y, p.z, h.dx, h.dz)
        continue
      }
      p.m.position.set(p.x, p.y, p.z)
      p.m.rotation.set(0.061 + sin(p.turn) * 0.105, p.turn, p.roll, 'YXZ')
      p.m.scale.setScalar(clamp(p.age * 5) * clamp(((p.staticCan ? 11 : 5.2) - p.age) * 2))
    }
  }
  return { reset, step, pieces }
}
