// Pockets of scrap buried in fixed dune coordinates. Only a tyre crossing
// an intact segment can catch it. A broken segment tumbles out of play.
import { T, Build, scene, mat, sin, cos, rng, clamp, abs, hypot } from './core.js'
import { bar, tip, steel, salt, coal, rust, red, brass } from './hardware.js'
import { roadless, level } from './sand.js'
import { burst, smoke } from './effects.js'

function section() {
  const b = new Build()
  // The crown is mostly covered. Only a handful of chipped tips show above the drift.
  for (let i = 0; i < 5; i++) {
    const a = i * 2.39,
      x = Math.sin(a) * 0.51,
      z = Math.cos(a) * 0.42
    const p = [x, -0.21, z]
    bar(b, p, [x, 0.155, z], 0.177, coal)
    tip(b, [x, 0.106, z], [x * 1.24, 0.44 + 0.24 * Math.sin(i * 5.04), z + 0.095], 0.166, i % 2 ? salt : rust)
  }
  tip(b, [0, -0.13, 0.01], [0.07, 0.73, 0.19], 0.194, steel)
  bar(b, [0.01, 0.11, 0], [0, 0.22, 0.05], 0.154, red)
  return b.geo()
}
export function snags() {
  const batch = new T.InstancedMesh(section(), mat, 16)
  batch.frustumCulled = false
  batch.count = 0
  batch.name = 'Scrap crossing'
  scene.add(batch)
  const o = new T.Object3D()
  let parts = [],
    next,
    random,
    ordinal,
    age,
    consumed
  function reset() {
    batch.count = 0
    parts = []
    age = 0
    ordinal = 0
    random = rng(572)
    next = 74
    consumed = new Set()
  }
  function lay(h, heading, distance) {
    const cs = cos(heading),
      sn = sin(heading)
    const side = ordinal++ % 2 === 0 ? 1 : -1
    age = 0
    consumed.clear()
    const advance = 102 + random() * 17
    // Disconnected pockets, with a full truck width and steering room between.
    for (const i of [-7, -6, 0, 1, 5, 6]) {
      const u = side * (i * 1.48 + 0.09),
        v = advance + (i < 0 ? -5.1 : i > 3 ? 3.6 : 0) + 1.32 * random()
      parts.push({
        x: h.x + sn * v + cs * u,
        z: h.z - cs * v + sn * u,
        a: heading + 0.13 * (random() - 0.5),
        tilt: 0.29 * (random() - 0.5),
        loose: false,
      })
    }
    next = distance + 403 + 128 * random()
  }
  function scatter(p, c) {
    p.loose = true
    p.y = level(p.x, p.z) + 0.17
    p.vx = c.dx * 0.54 + (random() - 0.5) * 7
    p.vz = c.dz * 0.54 + (random() - 0.5) * 7
    p.vy = 2.4 + random() * 4.1
    p.roll = 0
    p.spin = (random() - 0.5) * 24
    p.life = 2.1
    burst(p.x, p.y, p.z, 7, p.vx, p.vz)
    smoke(p.x, p.y, p.z, c.dx, c.dz)
  }
  function contact(p, c, h, combat, stats) {
    if (c.dead || c.pin || c.clearance > 0.46 || abs(c.x - p.x) > c.L + 2 || abs(c.z - p.z) > c.L + 2) return
    const cs = cos(c.a),
      sn = sin(c.a)
    const dx = p.x - c.x,
      dz = p.z - c.z
    const x = dx * cs + dz * sn,
      z = dz * cs - dx * sn
    const side = x < 0 ? -1 : 1
    if (abs(x) > c.W + 0.7 || abs(z) > c.L + 0.52) return
    const hit =
      c.track ||
      c.wheels.some(
        (w) =>
          w.m.parent === c.root &&
          w.m.visible &&
          abs(w.m.position.x - x) < 0.92 &&
          abs(w.m.position.z - z) < w.r + 0.38,
      )
    if (!hit) return
    scatter(p, c)
    const key = c === h ? -1 : c.rank
    if (consumed.has(key)) return
    consumed.add(key)
    if (c === h) {
      stats.snags++
      combat.snag(c, h, side, x, z)
      c.pin = { age: 0, side }
    } else {
      stats.caught++
      combat.snag(c, h, side, x, z)
      if (!c.dead) combat.hazard(c, h, side, 1, true)
    }
  }
  function step(dt, h, heading, distance, cars, combat, stats, open) {
    if (!parts.length && distance >= next && open) {
      lay(h, heading, distance)
      stats.rows++
    }
    age += dt
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]
      const d = hypot(p.x - h.x, p.z - h.z)
      if (p.loose) {
        p.life -= dt
        p.x += p.vx * dt
        p.z += p.vz * dt
        p.vy -= 21 * dt
        p.y += p.vy * dt
        p.roll += dt * p.spin
        p.a += dt * p.spin * 0.56
        const ground = level(p.x, p.z) + 0.14
        if (p.y < ground) {
          p.y = ground
          p.vy *= -0.36
          p.vx *= 0.8
          p.vz *= 0.8
          p.spin *= 0.73
        }
        if (p.life <= 0) parts.splice(i, 1)
      } else if (
        d > 170 ||
        age > 19 ||
        (age > 3 && d > 65 && (p.x - h.x) * sin(heading) - (p.z - h.z) * cos(heading) < 0)
      )
        parts.splice(i, 1)
      else if (d < 52 && age <= 18 && age > 0.6) {
        contact(p, h, h, combat, stats)
        for (const c of cars) {
          if (p.loose) break
          contact(p, c, h, combat, stats)
        }
      }
    }
  }
  function draw() {
    batch.count = 0
    for (const p of parts) {
      const y = p.loose ? p.y : roadless(p.x, p.z) - 0.075
      const size = p.loose ? clamp(p.life * 3) : clamp(age * 1.5) * clamp(19 - age)
      o.position.set(p.x, y, p.z)
      o.rotation.set(p.roll || 0, -p.a, p.tilt, 'YXZ')
      o.scale.setScalar(size)
      o.updateMatrix()
      batch.setMatrixAt(batch.count++, o.matrix)
    }
    if (batch.count) batch.instanceMatrix.needsUpdate = true
  }
  return {
    reset,
    step,
    draw,
    get parts() {
      return parts
    },
  }
}
