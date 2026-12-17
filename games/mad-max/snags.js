// A single excavated volume in dune coordinates. The sand shader cuts the same
// ellipse used for contact. The collar overlaps the cut on both sides.
import { Build, scene, uni, sin, cos, rng, clamp, abs, hypot, TAU, exp, mix } from './core.js'
import { level, pitRadius as radius, bowlWidth as wide, bowlLength as long } from './sand.js'
import { burst, smoke } from './effects.js'
import { bodyHit } from './audio.js'
import { trailer } from './fleet.js'

const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
function bowl() {
  const b = new Build(),
    random = rng(417),
    N = 68
  const rim = Array.from({ length: N }, (_, i) => 0.032 * sin(i * 0.649) + 0.05 * (random() - 0.5))
  const at = (a, r, y) => [wide * r * cos(a), y, long * r * sin(a)]
  let prev
  // Undercut lip, fractured shelves and the shaded floor, all true depth.
  for (const [r, y, jitter, color] of [
    [1.28, -0.54, 0.085, 0xc08349],
    [1.105, 0.12, 0.18, 0xe6a156],
    [1.021, 0.26, 0.28, 0xffc77e],
    [0.963, 0.09, 0.22, 0xc6894a],
    [0.956, -0.44, 0.32, 0x9c5d3a],
    [0.905, -0.61, 0.31, 0xeaa45c],
    [0.896, -1.47, 0.51, 0x854636],
    [0.857, -1.67, 0.38, 0xbb7646],
    [0.871, -3.02, 0.73, 0x703833],
    [0.799, -3.38, 0.53, 0x985740],
    [0.747, -5.79, 0.61, 0x582c29],
    [0.61, -7.86, 0.53, 0x482421],
    [0.32, -8.32, 0.28, 0x361d21],
    [0, -8.5, 0, 0x241923],
  ]) {
    const ring = rim.map((v, i) =>
      at((i * TAU) / N, r * (1 + v + 0.017 * (random() - 0.5)), y + jitter * (random() - 0.5)),
    )
    if (prev)
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N
        b.q(prev[i], ring[i], ring[j], prev[j], color, 82, 0.84 + random() * 0.16, 0.82 + random() * 0.18)
      }
    prev = ring
  }
  // Dense dark silhouette in the hollow, with irregular pale tips.
  for (let i = 0; i < 54; i++) {
    const a = i * 2.39996,
      r = 0.756 * Math.sqrt((i + 0.32) / 54)
    const q = at(a, r, -8.7)
    const p = at(a + 0.143 * (random() - 0.5), r * 0.83, -4.19 + random() * 2.66 + 1.32 * r)
    const f = (u) => q.map((v, i) => mix(v, p[i], u))
    const R = 0.215 + random() * 0.217
    b.tube(q, f(0.72), R * 1.37, R * 0.77, i % 3 ? 0x713b2d : 0x54403b, 83, 6)
    b.tube(f(0.69), f(0.76), R * 0.89, R * 0.79, 0x312328, 83, 6)
    b.tube(f(0.76), p, R * 0.79, 0.011, i % 4 ? 0xe5c189 : 0xffe4bb, 83, 6)
  }
  for (let i = 0; i < 84; i++) {
    const a = random() * TAU,
      r = 0.98 + 0.25 * random(),
      p = at(a, r, r < 1.09 ? 0.17 : -0.06)
    const d = 0.055 + random() ** 3 * 0.336
    b.tube(
      [p[0], p[1] - 0.16, p[2]],
      [p[0] + d * 0.26, p[1] + d * 0.62, p[2]],
      d * 1.23,
      d * 0.78,
      i % 3 ? 0xd99550 : 0x99503a,
      82,
      5,
    )
  }
  const shell = b.done(scene)
  shell.name = 'Sunken basin'
  shell.frustumCulled = false
  shell.layers.set(3)
  return shell
}
export function snags() {
  const shell = bowl(),
    cut = uni.basin.value
  let pit, next, ordinal, random
  function reset() {
    pit = null
    next = 74
    ordinal = 0
    random = rng(572)
    cut.set(0, 0, 0, 0)
    shell.visible = false
  }
  reset()
  function lay(h, heading, distance) {
    const cs = cos(heading),
      sn = sin(heading),
      side = ordinal++ % 2 ? -1 : 1
    const u = side * (8.7 + random() * 1.5),
      v = 105 + random() * 11
    pit = { x: h.x + sn * v + cs * u, z: h.z - cs * v + sn * u, cs, sn, age: 0 }
    shell.position.set(pit.x, 0, pit.z)
    shell.rotation.y = -heading
    shell.visible = true
    cut.set(pit.x, pit.z, cs, sn)
    next = distance + 415 + 135 * random()
  }
  function catchEdge(c, h, stats) {
    if (c.pin || c.flight || c.clearance > 0.21 || radius(c.x, c.z) > 1.4) return
    const cs = cos(c.a),
      sn = sin(c.a),
      nose = c.L * 0.69
    const front = radius(c.x + sn * nose, c.z - cs * nose)
    if (radius(c.x, c.z) > 0.935 && front > 0.82) return
    const x = pit.x - c.x,
      z = pit.z - c.z
    const side = x * cs + z * sn > 0 ? 1 : -1
    const y = level(c.x, c.z)
    c.pin = {
      wrecked: !!c.dead,
      age: 0,
      side,
      drop: 0,
      vy: 0,
      start: y,
      roll: c.bank || 0,
      pitch: c.slope || 0,
      ground: level(pit.x, pit.z),
      yaw: side * (0.51 + abs(c.dx * cs + c.dz * sn) * 0.045),
      rearY: c.rear?.y,
    }
    c.spent = true
    c.boost = 0
    if (c === h) stats.snags++
    else {
      if (!c.dead) stats.caught++
      c.dead = 3.6
      c.rise = 0
      c.boom = 0
      c.attack = 0
      c.blowout = null
    }
    bodyHit(0.52 * side)
    for (let i = -2; i <= 2; i++)
      smoke(c.x + sn * nose + cs * i * 0.51, y, c.z - cs * nose + sn * i * 0.51, c.dx * 0.37, c.dz * 0.37)
    burst(c.x + sn * nose, y, c.z - cs * nose, 14, c.dx * 0.21, c.dz * 0.21, false)
  }
  function plunge(dt, c, h, stats, combat) {
    const p = c.pin
    if (p.hit) {
      p.after += dt
      return
    }
    p.age += dt
    const t = p.age
    const drag = exp(-dt * 3.78)
    const bias = c.rear ? ease(t / 0.88) * 3.75 : 0
    // Carry entry velocity down the slope. The far bank brakes the nose.
    c.dx = c.dx * drag + (pit.x - c.x + sin(c.a) * bias) * dt * 9.8
    c.dz = c.dz * drag + (pit.z - c.z - cos(c.a) * bias) * dt * 9.8
    c.x += c.dx * dt
    c.z += c.dz * dt
    c.v = hypot(c.dx, c.dz)
    c.traveled += c.v * dt
    c.a += p.yaw * dt * exp(-2.7 * t)
    const sag = ease(t / 0.32)
    p.vy += dt * (t < 0.135 ? 5 : 19.4)
    p.drop += dt * p.vy
    c.y = mix(p.start, p.ground, sag) - p.drop
    c.bank = p.roll * (1 - sag) - p.side * (0.36 + 0.22 * sin(5 * t)) * sag
    c.slope = p.pitch * (1 - sag) - (0.71 + 0.12 * cos(6 * t)) * sag
    c.cross *= 1 - sag
    if (c.rear) {
      trailer(c, dt)
      const delay = Math.max(0, t - 0.245)
      c.rear.y = p.rearY - 9.65 * delay * delay
      c.rear.slope = -0.71 * ease(delay / 0.41)
      c.rear.cross = -p.side * 0.28 * ease(delay / 0.69)
    }
    if (p.drop < 6.68) return
    p.hit = true
    p.after = 0
    c.dx = c.dz = c.v = 0
    if (c === h) stats.impaled++
    else combat.pitBlast(c, p.ground)
  }
  function step(dt, h, heading, distance, cars, combat, stats, open) {
    if (!pit && distance >= next && open) {
      lay(h, heading, distance)
      stats.rows++
    }
    if (!pit) return
    pit.age += dt
    for (const c of [h, ...cars]) {
      catchEdge(c, h, stats)
      if (c.pin) plunge(dt, c, h, stats, combat)
    }
    const d = hypot(pit.x - h.x, pit.z - h.z)
    if (
      !h.pin &&
      !cars.some((c) => c.pin) &&
      (d > 176 || (d > 70 && pit.age > 4 && (pit.x - h.x) * sin(heading) - (pit.z - h.z) * cos(heading) < 0))
    ) {
      shell.visible = false
      cut.set(0, 0, 0, 0)
      pit = null
    }
  }
  return {
    step,
    reset,
    radius,
    get pit() {
      return pit
    },
  }
}
