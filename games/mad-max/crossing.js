// Each rider crosses the fixed pass in a single ballistic arc. Both ends
// hide inside the rock faces. Their speed is fixed before takeoff.
import { sin, cos, PI } from './core.js'
import { vehicle, pose, release } from './fleet.js'
import { rush } from './audio.js'

export function crossing() {
  let jumps = []
  function putBack(c) {
    c.rider.mount.visible = true
    c.root.name = ''
    release(c)
  }
  function reset() {
    for (const j of jumps) if (j.c) putBack(j.c)
    jumps = []
  }
  function stage(walls) {
    reset()
    for (let i = 0; i < 2; i++) {
      const w = walls[2 + i * 4]
      const other = walls[3 + i * 4]
      jumps.push({ w, x: (w.x + other.x) / 2, z: (w.z + other.z) / 2, side: i ? -1 : 1, age: 0 })
    }
  }
  function step(dt, h, stats) {
    for (const j of jumps) {
      if (j.done) continue
      const { w, side, x, z } = j
      if (!j.c) {
        const forward = (x - h.x) * w.sn - (z - h.z) * w.cs
        const lateral = (x - h.x) * w.cs + (z - h.z) * w.sn
        const speed = h.dx * w.sn - h.dz * w.cs
        if (forward < 6) {
          j.done = true
          continue
        }
        if (speed < 6 || forward > 13 + speed * 0.72 || Math.abs(lateral) > 12) continue
        j.c = vehicle(side === 1 ? 'scout' : 'jerry')
        j.c.root.name = 'Ridge rider'
        j.c.rider.mount.visible = false
        j.c.rider.g.rotation.y = 0
        j.c.v = 28
        stats.crossings++
      }
      j.age += dt
      const c = j.c,
        u = j.age / 1.44
      if (u >= 1) {
        putBack(c)
        j.c = null
        j.done = true
        continue
      }
      if (!j.heard && u > 0.18) {
        j.heard = true
        rush(side)
      }
      const a = side * (u - 0.5) * 40,
        f = (u - 0.5) * 8
      c.x = x + w.cs * a + w.sn * f
      c.z = z + w.sn * a - w.cs * f
      c.y = 4.1 + 14.2 * u * (1 - u)
      c.a = w.a + side * (1.373 + 0.36 * sin(PI * u))
      c.bank = side * 0.65 * sin(PI * u)
      c.slope = Math.atan(0.35 * (1 - 2 * u)) + 0.23 * cos(PI * u)
      c.traveled += dt * 26.4
      c.bounce = 0.095 * sin(PI * u)
    }
  }
  function draw(t) {
    for (const j of jumps) {
      if (!j.c) continue
      const c = j.c
      pose(c, t, 0.19 * j.side, false)
      c.rider.g.rotation.x = -0.48 + 0.27 * sin((j.age * PI) / 1.44)
    }
  }
  return { reset, stage, step, draw }
}
