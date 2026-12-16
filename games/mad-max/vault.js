// A single articulated stunt double. The contours are drawn in horizontal
// sections, then joined into shells so the pen line follows every camera.
import { T, Build, scene, group, clamp, cos, sin, mix, hypot, wrap, atan2 } from './core.js'
import { rush } from './audio.js'
import { smoke } from './effects.js'
import { level } from './sand.js'
const ink = 0x271c24,
  leather = 0x61352b,
  red = 0xf13413,
  ivory = 0xffedc1,
  skin = 0xe9bd89,
  ash = 0x928379
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
function contour(b, sections, c) {
  let prev
  for (const [y, w, d, z = 0, paint = c] of sections) {
    const ring = []
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) * Math.PI) / 5
      ring.push([w * sin(a), y, z + d * cos(a)])
    }
    if (prev)
      for (let i = 0; i < 10; i++) {
        let j = (i + 1) % 10
        b.q(prev[i], prev[j], ring[j], ring[i], paint, 77, i > 5 ? 0.81 : 1, i > 6 ? 0.86 : 1)
      }
    prev = ring
  }
  return b
}
function stroke(b, a, d, r, c = ink) {
  b.tube(a, d, r, r * 0.77, c, 77, 5)
}
function figure() {
  const root = group(scene),
    torso = group(root)
  root.name = 'Twin pennants'
  root.visible = false
  const ribs = contour(
    new Build(),
    [
      [0, 0.03, 0.04],
      [0.07, 0.196, 0.122],
      [0.21, 0.147, 0.114],
      [0.35, 0.171, 0.138, -0.01, skin],
      [0.49, 0.245, 0.159, -0.026],
      [0.588, 0.263, 0.14, -0.018],
      [0.666, 0.165, 0.108],
      [0.71, 0.085, 0.079],
      [0.79, 0.076, 0.076],
    ],
    ivory,
  )
  for (let side of [-1, 1]) {
    stroke(ribs, [0.186 * side, 0.63, 0.074], [-0.13 * side, 0.235, 0.093], 0.045, leather)
    stroke(ribs, [0.177 * side, 0.644, -0.096], [-0.129 * side, 0.24, -0.114], 0.039)
    stroke(ribs, [0.197 * side, 0.61, 0.02], [0.238 * side, 0.494, -0.022], 0.092, ivory)
    for (let j = 0; j < 3; j++)
      stroke(
        ribs,
        [0.068 * side, 0.52 - j * 0.052, 0.132],
        [0.151 * side, 0.485 - j * 0.05, 0.09],
        0.011,
        ash,
      )
  }
  ribs.tube([0, 0.108, 0], [0, 0.216, 0], 0.204, 0.185, ink, 77, 10, 0.78)
  ribs.tube([0, 0.63, 0], [0, 0.724, 0], 0.172, 0.113, red, 77, 11, 0.95)
  for (let i = -2; i <= 2; i++)
    stroke(ribs, [i * 0.049, 0.165, 0.147], [i * 0.049, 0.201, 0.147], 0.014, ivory)
  ribs.done(torso)
  const face = contour(
    new Build(),
    [
      [-0.019, 0.054, 0.063, -0.046],
      [0.03, 0.115, 0.119, -0.034],
      [0.117, 0.137, 0.164, -0.022],
      [0.166, 0.152, 0.169, -0.011, ink],
      [0.192, 0.157, 0.155, 0, ink],
      [0.239, 0.146, 0.148],
      [0.304, 0.103, 0.115, 0.011],
      [0.326, 0.014, 0.012, 0.019],
    ],
    ivory,
  )
  for (let s of [-1, 1]) {
    stroke(face, [0.148 * s, 0.169, 0.022], [0.151 * s, 0.073, 0.004], 0.03, skin)
    stroke(face, [0.124 * s, 0.109, -0.1], [0.058 * s, 0.045, -0.165], 0.022, ink)
    stroke(face, [0.025 * s, 0.158, -0.188], [0.1 * s, 0.182, -0.155], 0.013, 0xff8c26)
    stroke(face, [0.05 * s, 0.27, 0.118], [0.079 * s, 0.215, 0.139], 0.012)
  }
  for (let i = 0; i < 6; i++)
    stroke(face, [0, 0.298, 0.04 * i - 0.102], [0.008, 0.405 - 0.013 * i, 0.066 * i - 0.051], 0.033, leather)
  for (let j = -2; j <= 2; j++) stroke(face, [j * 0.022, 0.033, -0.159], [j * 0.025, 0.092, -0.184], 0.009)
  const head = face.done(torso)
  head.position.set(0, 0.718, -0.054)
  const pennant = new Build()
  for (let i = 0; i < 10; i++) {
    const edge = (j, k) => [
      0.08 * sin(j * 1.2),
      -0.029 * j + k * (0.213 - 0.014 * j),
      0.048 + j * 0.21,
      j / 10,
      k,
    ]
    pennant.q(edge(i, 0), edge(i, 1), edge(i + 1, 1), edge(i + 1, 0), i === 3 ? ivory : red, 72)
  }
  const scarf = pennant.done(torso)
  scarf.position.y = 0.657
  const limbs = []
  for (const s of [-1, 1]) {
    const arm = contour(
      new Build(),
      [
        [0, 0.085, 0.095],
        [0.19, 0.112, 0.123],
        [0.41, 0.099, 0.102],
        [0.79, 0.087, 0.097, 0, skin],
        [1, 0.068, 0.076],
      ],
      ivory,
    )
    arm.tube([0, 0.34, 0], [0, 0.48, 0], 0.108, 0.103, leather, 77, 8)
    const wrist = contour(
      new Build(),
      [
        [0, 0.072, 0.073],
        [0.29, 0.09, 0.085],
        [0.76, 0.064, 0.068, 0, ash],
        [0.8, 0.075, 0.071, 0, ink],
        [1, 0.071, 0.086, 0, leather],
        [1.14, 0.04, 0.038, 0, ink],
      ],
      ivory,
    )
    for (let j = 0; j < 3; j++)
      stroke(wrist, [s * 0.072, 0.42 + j * 0.12, -0.058], [s * 0.072, 0.53 + j * 0.12, 0.034], 0.013)
    const thigh = contour(
      new Build(),
      [
        [0, 0.133, 0.113],
        [0.22, 0.133, 0.142],
        [0.56, 0.127, 0.126],
        [0.69, 0.111, 0.12, 0, ink],
        [1, 0.087, 0.097],
      ],
      leather,
    )
    const boot = contour(
      new Build(),
      [
        [0, 0.1, 0.114],
        [0.17, 0.112, 0.125, 0, ash],
        [0.41, 0.099, 0.111],
        [0.78, 0.074, 0.084],
        [0.92, 0.088, 0.112, -0.026],
        [1, 0.08, 0.162, -0.062],
        [1.06, 0.002, 0.01, 0, ink],
      ],
      ink,
    )
    stroke(boot, [s * 0.085, 0.24, -0.04], [s * 0.061, 0.71, -0.046], 0.024, leather)
    const p = new Build()
    p.tube([0, -1.31, 0], [0, 1.86, 0], 0.045, 0.055, ink, 77, 7)
    p.tube([0, 0.21, 0], [0, 1.8, 0], 0.056, 0.062, ivory, 77, 7)
    p.tube([0, -1.34, 0], [0, -0.53, 0], 0.045, 0.043, ivory, 77, 7)
    p.tube([0, 1.52, 0], [0, 1.88, 0], 0.116, 0.117, red, 77, 7)
    p.tube([0, 1.85, 0], [0, 2.27, 0], 0.119, 0.001, ivory, 77, 5)
    p.tri([0, 1.83, 0], [0.37 * s, 1.29, 0], [0, 1.51, 0], red, 77)
    p.tri([0, 1.79, 0], [0.46 * s, 1.62, 0], [0, 1.67, 0], 0xff7d27, 77)
    limbs.push({
      s,
      arm: arm.done(root),
      wrist: wrist.done(root),
      thigh: thigh.done(root),
      boot: boot.done(root),
      staff: p.done(root),
    })
  }
  const up = new T.Vector3(0, 1, 0),
    v = new T.Vector3()
  function line(m, a, b) {
    m.position.set(...a)
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    m.scale.y = v.length()
    m.quaternion.setFromUnitVectors(up, v.normalize())
  }
  // Keys run from the planted crouch, through extension and a split-knee
  // hold, to the downward sweep. Pose on twos, trajectory on every tick.
  function pose(t, phase) {
    const u = Math.floor(phase * 20) / 20
    const coil = smooth((u + 0.41) / 0.28) * (1 - smooth((u + 0.13) / 0.19))
    const fly = smooth(u / 0.26),
      tuck = smooth((u - 0.09) / 0.32),
      dive = smooth((u - 0.52) / 0.41)
    const arch = 0.18 + 0.47 * coil + 0.28 * fly + 0.68 * dive
    const hip = 0.94 - 0.39 * coil + 0.027 * sin(t * 15) * (1 - fly)
    torso.position.y = hip
    torso.rotation.set(-arch, 0.21 * sin(u * 6), 0.18 * fly - 0.1 * coil)
    head.rotation.x = arch * 0.62 - 0.45 * dive
    scarf.rotation.x = -0.35 + 0.79 * fly + 0.11 * sin(16 * t)
    scarf.rotation.y = 0.2 * sin(t * 11) + 0.19 * fly
    for (const { s, arm, wrist, thigh, boot, staff } of limbs) {
      const kneeUp = (s > 0 ? 0.53 : 0.16) * tuck
      const knee = [
        s * (0.185 + 0.14 * coil + 0.095 * fly),
        hip - 0.459 + 0.211 * coil + kneeUp,
        -0.17 - 0.277 * coil - 0.78 * kneeUp + 0.282 * fly * (s < 0 ? 1 : 0),
      ]
      const ankle = [
        s * (0.27 + 0.12 * fly),
        0.042 + fly * (0.29 + 0.66 * kneeUp + 0.21 * dive),
        0.16 * s + 0.113 + fly * (s < 0 ? 0.71 : -0.43),
      ]
      line(thigh, [s * 0.112, hip, 0], knee)
      line(boot, knee, ankle)
      const y = hip + cos(arch) * 0.55,
        z = -sin(arch) * 0.55
      const lift = 0.47 * fly - 0.26 * coil - 0.55 * dive
      const elbow = [
        s * (0.528 + 0.095 * fly),
        y - 0.168 + lift * 0.6,
        z + 0.063 + 0.148 * fly - 0.242 * dive,
      ]
      const fist = [
        s * (0.56 + 0.253 * fly),
        y + 0.083 + lift + 0.093 * s * fly,
        z - 0.233 + 0.31 * fly - 0.39 * dive + 0.22 * fly * s,
      ]
      line(arm, [s * 0.211, y, z], elbow)
      line(wrist, elbow, fist)
      staff.position.set(...fist)
      staff.rotation.set(
        -0.23 +
          0.49 * coil -
          0.51 * fly -
          1.8 * dive +
          s * (0.119 + 0.46 * fly - 0.31 * dive) +
          0.037 * sin(17 * t),
        0,
        -s * (0.32 + 0.24 * fly - 0.48 * dive),
      )
    }
  }

  return { root, pose }
}
const decks = { rig: 3.91, eater: 3.56, carrier: 4.07, mack: 3.12, giga: 4.11, doof: 5.03, rhino: 2.58 }
function deck(c, side) {
  const base = c.rear || c,
    z = c.rear ? -0.91 : c.id === 'giga' ? 1.31 : c.id === 'doof' ? 2.79 : c.seat[2] + 0.57
  const x = side * (c.rear ? 0.57 : c.W * 0.55)
  return [
    base.x + x * cos(base.a) - z * sin(base.a),
    base.y + decks[c.id] + base.cross * x - base.slope * z,
    base.z + x * sin(base.a) + z * cos(base.a),
  ]
}
export function vault() {
  const { root, pose } = figure()
  let active, ready
  function reset() {
    root.visible = false
    active = null
    ready = 3.7
  }
  function cancel(t) {
    reset()
    ready = t + 0.43
  }
  function choose(h, cars, angle, t) {
    const sn = sin(angle),
      cs = cos(angle),
      tail = h.rear ? 11 : 0
    const visible = (c) => {
      const x = c.x - h.x,
        z = c.z - h.z,
        rear = z * cs - x * sn
      return !c.dead && !c.left && rear < tail + 5.9 && rear > -11 && Math.abs(x * cs + z * sn) < 8.6
    }
    let best = 1e6,
      pair
    for (const a of [h, ...cars]) {
      if (!decks[a.id] || !visible(a) || (a !== h && a.riderOut)) continue
      for (const b of cars) {
        if (a === b || !visible(b) || b.bike || b.rear || b.id === 'doof') continue
        const src = a.rear || a,
          x = b.x - src.x,
          z = b.z - src.z
        const side = x * cs + z * sn
        const r = hypot(x, z)
        if (r < 3.1 || r > 14 || Math.abs(side) < 2.69 || Math.abs(src.y - b.y) > 4.1) continue
        const score = Math.abs(7 - r) + 0.66 * Math.abs(x * sn - z * cs) + (a === h ? 0 : 9) + b.stage * 1.5
        if (score >= best) continue
        best = score
        pair = {
          a,
          b,
          origin: a.rank,
          id: b.rank,
          side: Math.sign(side),
          start: t,
          angle: atan2(x, -z),
          phase: -1,
        }
      }
    }
    return pair
  }
  function step(dt, t, h, cars, angle, combat, stats) {
    if (t < ready) return
    if (!active) active = choose(h, cars, angle, t)
    const q = active
    if (!q) return
    const { a, b, side } = q
    const elapsed = t - q.start,
      u = (elapsed - 0.74) / 0.99
    q.phase = u
    const valid = !b.dead && cars.includes(b) && q.id === b.rank
    if (!q.startPoint) {
      if (!valid || a.dead || (a !== h && (!cars.includes(a) || a.rank !== q.origin))) return cancel(t)
      const p = deck(a, side)
      let r = hypot(b.x - p[0], b.z - p[2])
      if (r > 18 || r < 1.3) return cancel(t)
      q.angle += clamp(wrap(atan2(b.x - p[0], p[2] - b.z) - q.angle), -dt * 6, dt * 6)
      root.position.set(p[0], p[1] - 2.38 * (1 - smooth(elapsed / 0.35)), p[2])
      if (u >= 0) {
        q.startPoint = p
        q.dx = a.dx
        q.dz = a.dz
        q.end = [b.x, b.y + Math.min(b.height, 3.4), b.z]
        smoke(...p, a.dx, a.dz)
        q.peak = clamp(3.93 + r * 0.13, 4, 5.43)
        rush(side)
        stats.vaults++
      }
    }
    if (q.startPoint) {
      const p = q.startPoint,
        end = q.end
      if (valid) {
        end[0] = b.x
        end[1] = b.y + Math.min(b.height, 3.4)
        end[2] = b.z
        q.vx = b.dx
        q.vz = b.dz
      } else {
        end[0] += (q.vx || 0) * dt
        end[2] += (q.vz || 0) * dt
        end[1] = level(end[0], end[2])
      }
      const v = clamp(u),
        hang = 4 * v * (1 - v)
      root.position.set(
        mix(p[0] + q.dx * v * 0.99, end[0], v),
        mix(p[1], end[1], v) + q.peak * hang,
        mix(p[2] + q.dz * v * 0.99, end[2], v),
      )
      if (v === 1) {
        combat.landing(valid ? b : null, ...end, side)
        if (valid) stats.landings++
        reset()
        ready = t + 8.3
        return
      }
    }
    root.visible = true
    root.rotation.y = -q.angle - 0.38 * side * smooth(u / 0.3) * (1 - smooth((u - 0.64) / 0.36))
    root.scale.setScalar(1.27 + 0.22 * smooth(u / 0.31))
  }
  function draw(t) {
    if (active && root.visible) pose(t, active.phase)
  }
  return {
    step,
    draw,
    reset,
    root,
    get active() {
      return active
    },
  }
}
