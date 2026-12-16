// Paired performance tracks. Times past the entrance are relative to the
// first contact. Preserve a distinct rhythm and a different exit per take.
import { sin, cos, PI, abs, min, max, clamp, smooth, mix, turn, dist, V, atan2, hypot } from './shapes.js'
import { clear, move, valid } from './nav.js'
import { sound } from './sound.js'
const beat = (t, a, b) => smooth((t - a) / (b - a))
const pulse = (t, a, b, c, d) => beat(t, a, b) * (1 - beat(t, c, d))
function take(name, tempo, beats, arc, exit, fall) {
  return { name, tempo, beats, arc, exit, fall }
}
// Seconds between first contact and the accent. The second beat is a
// recovery attempt, not a repeated loop. It can be cut short by the accent.
export const motions = [
  take(
    'Rise',
    1.406,
    [
      [0.25, 1, 0.84],
      [0.759, -1, 0.45],
    ],
    0,
    [0.42, -0.44, -0.61],
    [0.471, 1.156, 0.18, -0.32, 0.039, 0.61, 0.21, 1, 0.395],
  ),
  take(
    'Cross',
    1.445,
    [
      [0.193, -1, 0.7],
      [0.813, 1, 0.94],
    ],
    1,
    [0.06, -0.6, -0.01],
    [0.428, 1.085, -0.211, 0.32, -0.095, 0.41, 0.156, -1, 0.41],
  ),
  take(
    'Turn',
    1.418,
    [
      [0.317, 1, 0.95],
      [0.864, -1, 0.51],
    ],
    2,
    [0.57, -0.265, -0.89],
    [0.504, 1.208, 0.36, -0.54, 0.114, 0.66, 0.094, 1, 0.356],
  ),
  take(
    'Echo',
    1.736,
    [
      [0.137, -1, 0.36],
      [0.486, 1, 0.84],
      [1.071, -1, 0.963],
    ],
    3,
    [0.27, -0.567, -0.152],
    [0.56, 1.292, -0.18, 0.373, 0.05, 0.51, 0.216, 1, 0.36],
  ),
  take(
    'Dip',
    1.408,
    [
      [0.193, 1, 0.62],
      [0.646, -1, 0.96],
    ],
    4,
    [0.468, -0.42, -0.433],
    [0.384, 1.054, 0.23, -0.49, -0.064, 0.43, 0.154, -1, 0.47],
  ),
  take(
    'Pass',
    1.474,
    [
      [0.375, -1, 0.91],
      [0.948, 1, 0.76],
    ],
    5,
    [-0.364, -0.506, 0.33],
    [0.527, 1.167, -0.286, 0.429, -0.103, 0.57, 0.118, -1, 0.335],
  ),
]
// Prefer a variation that suits this entrance, then exhaust the other five
// before reusing it. The used mask is part of the checkpoint.
function choose(p, g, series, x, z) {
  const dx = abs(x)
  const preference = [
    2.5 * p.duck + 0.63 * p.gait - 0.2 * dx,
    1.93 - 0.61 * p.duck - 0.62 * dx,
    0.47 + 1.59 * p.gait + 0.9 * dx,
    1.23 + 1.37 * (1 - clamp(-z)) + 0.76 * (g.heavy ? 1 : 0),
    0.21 + 2.42 * p.hug + dx + 0.65 * p.duck,
    0.49 + 2.13 * dx + 0.34 * p.gait,
  ]
  if (series.mask === 63) series.mask = 0
  let best = -99,
    index = 0
  for (let i = 0; i < 6; i++) {
    if (series.mask & (1 << i)) continue
    let weight = preference[i] - (series.last === i ? 8 : 0)
    if (weight > best) {
      best = weight
      index = i
    }
  }
  series.mask |= 1 << index
  series.last = index
  return motions[index]
}
export function begin(room, p, g) {
  const c = cos(g.yaw),
    s = sin(g.yaw)
  const x = (p.x - g.x) * c - (p.z - g.z) * s,
    z = (p.x - g.x) * s + (p.z - g.z) * c
  const motion = choose(p, g, p.series, x, z)
  const gx = g.x,
    gz = g.z,
    project = (u, v) => ({ x: gx + c * u + s * v, z: gz - s * u + c * v })
  function cost(d) {
    let penalty = 0,
      prev = p
    for (let [u, v] of [[0.151, -0.352], [0.096, -0.281], [0.36, -0.13], [0.512, 0.285], motion.exit]) {
      const spot = project(u * d, v)
      if (!valid(room, spot.x, spot.z, 0.24)) penalty += 3
      if (!clear(room, prev, spot, 0.224)) penalty += 2
      prev = spot
    }
    return penalty + (x * d < 0 ? 0.35 : 0) + (d * s > 0.32 && abs(x) < 0.61 ? 0.465 : 0)
  }
  const sign = cost(-1) < cost(1) ? -1 : 1
  const entry = clamp(0.321 + dist(p, project(sign * 0.142, -0.316)) * 0.311, 0.376, 0.719)
  const hit = entry + motion.tempo,
    end = hit + motion.fall[1] + 0.56
  const duration = [0.241, 0.268, 0.232, 0.289, 0.251, 0.244][motion.arc]
  const stroke = { duration, hit, start: hit - duration * 0.514, voice: motion.arc }
  return {
    motion: { ...motion, strokes: [stroke] },
    entry,
    age: 0,
    g,
    sign,
    hit,
    end,
    project,
    heading: g.yaw,
    startX: x,
    startZ: z,
    initialYaw: p.yaw,
    phase: g.stride,
    duck: p.duck,
    hug: p.hug,
    cues: new Set(),
    opening: p.gait,
    baseSpeed: g.gait,
    advance: min(0.301, (g.speed || 0) * (entry + 0.105) * 0.53),
    velocity: [p.vx, p.vz],
    incoming: { p: [p.twist, p.look, p.bank, p.turnLead], g: [g.twist, g.look, g.bank, g.turnLead] },
    weight: 1,
  }
}
// Contact poses in the shared floor frame. The last two columns are
// independent reaction and eye line. Fractions of the hold, cm, degrees.
const scores = [
  [
    [0, 0, 0, 0, 5, 0, 0, 0],
    [0.109, 1, 0, 3, 14, 4, 0.38, -8],
    [0.232, 2, 2, 6, 13, -7, 0.84, -22],
    [0.405, 4, 1, 10, 8, -13, 1, -31],
    [0.575, 3, -2, 6, 9, -9, 0.39, -19],
    [0.757, -1, -5, -4, 13, 4, -0.48, 17],
    [0.938, -2, -5, -7, 14, 5, -0.31, 23],
    [1.024, -1, -4, -5, 14, 5, -0.27, 25],
  ],
  [
    [0, 0, 0, 0, 6, 0, 0, 0],
    [0.118, -3, 2, -7, 11, -6, -0.55, -11],
    [0.26, -7, 3, -12, 10, -12, -1, -33],
    [0.39, -7, 1, -12, 8, -9, -0.76, -25],
    [0.603, 1, -3, 4, 10, 8, 0.75, 29],
    [0.748, 4, -4, 9, 14, 15, 1, 33],
    [0.924, 3, -6, 6, 15, 6, 0.48, 12],
    [1.046, 2, -6, 4, 15, 3, 0.31, 9],
  ],
  [
    [0, 0, 0, 0, 5, 0, 0, 0],
    [0.111, -1, 2, -3, 11, -6, -0.28, 5],
    [0.312, 1, 5, 9, 10, 7, 0.78, 26],
    [0.531, 7, 4, 24, 8, 14, 0.95, 34],
    [0.734, 10, 2, 32, 14, 8, 0.49, 12],
    [0.906, 11, -2, 30, 16, -8, -0.52, -24],
    [1.049, 10, -3, 27, 15, -12, -0.72, -28],
  ],
  [
    [0, 0, 0, 0, 4, 0, 0, 0],
    [0.106, -2, 1, -7, 10, -9, -0.54, 12],
    [0.233, -1, 3, -4, 7, 4, 0.14, 27],
    [0.356, 4, 4, 9, 12, 12, 0.9, 11],
    [0.513, 5, 1, 11, 11, 9, 0.64, 4],
    [0.677, -4, -1, -8, 8, -14, -1, -28],
    [0.773, -5, -4, -11, 11, -16, -0.99, -25],
    [0.9, -3, -6, -6, 15, -7, -0.36, -6],
    [1.03, -2, -6, -4, 14, -3, -0.16, 7],
  ],
  [
    [0, 0, 0, 0, 6, 0, 0, 0],
    [0.148, 3, 2, 6, 11, 10, 0.48, 11],
    [0.259, 5, 2, 10, 9, 13, 0.81, 28],
    [0.462, 1, 6, 1, 17, 1, 0.07, 6],
    [0.624, -4, 7, -9, 22, -13, -1, -23],
    [0.77, -5, 3, -12, 18, -9, -0.72, -27],
    [0.941, -3, -2, -7, 11, 2, 0.01, -9],
    [1.034, -2, -2, -5, 11, 3, 0.13, -4],
  ],
  [
    [0, 0, 0, 0, 4, 0, 0, 0],
    [0.109, -2, 3, -6, 11, -7, -0.46, -10],
    [0.252, -5, 3, -13, 9, -11, -0.87, -27],
    [0.409, -8, 3, -22, 7, -5, -0.36, -21],
    [0.562, -10, 2, -27, 10, 6, 0.47, 12],
    [0.717, -10, -1, -26, 13, 14, 1, 27],
    [0.912, -8, -5, -21, 15, 8, 0.48, 18],
    [1.033, -7, -5, -19, 15, 5, 0.21, 16],
  ],
]
// Slope-limited Hermite interpolation carries momentum into the next
// pose but prevents an overshoot at an extremum or a held contact.
function track(keys, t) {
  let n = 0
  while (n < keys.length - 2 && keys[n + 1][0] < t) n++
  const A = keys[n - 1],
    B = keys[n],
    C = keys[n + 1],
    D = keys[n + 2]
  const span = C[0] - B[0],
    v = clamp((t - B[0]) / span)
  return B.slice(1).map((value, i) => {
    i++
    const diff = (a, b) => (b[i] - a[i]) / (b[0] - a[0])
    const slope = (a, b) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b))
    const m = diff(B, C)
    const l = A ? slope(diff(A, B), m) : 0,
      r = D ? slope(m, diff(C, D)) : 0
    return mix(value, C[i], smooth(v)) + v * (1 - v) * span * ((1 - v) * l - v * r)
  })
}
const rad = PI / 180
const landing = [
  [0, 0],
  [0.241, 0.146],
  [0.561, 0.529],
  [0.823, 0.862],
  [0.958, 0.988],
  [1, 1],
]
export function timing(a, t) {
  if (a.frame?.t === t) return a.frame
  const u = t - a.entry,
    h = t - a.hit,
    duration = a.motion.tempo,
    [knee, land] = a.motion.fall
  const [x, z, heading, sink, twist, effort, gaze] = track(scores[a.motion.arc], u / duration)
  const swing = track(scores[a.motion.arc], (u - 0.089) / duration)[5]
  const onset = beat(u, -0.082, 0.085),
    hold = onset * (1 - beat(h, 0.087, knee + 0.154))
  const wind = pulse(h, -0.493, -0.176, -0.109, 0.109)
  const follow = pulse(h, -0.082, 0.139, 0.215, 0.663)
  const recoil = pulse(h, 0.016, 0.126, 0.151, knee + 0.094)
  const low = beat(h, 0.14, knee + 0.092)
  // The knees take the load first. Breaking the roll at the elbow keeps
  // the chest from dropping at the same rate as the pelvis.
  const b = clamp((h - knee - 0.015) / (land - knee - 0.015))
  const down = track(landing, b)[0]
  const ready = beat(h, land + 0.015, a.end - a.hit)
  return (a.frame = {
    t,
    u,
    h,
    sway: effort * hold,
    weight: abs(effort) * hold,
    stamp: swing * hold,
    lock: hold,
    wind,
    follow,
    recoil,
    low,
    down,
    ready,
    travel: x * 0.01,
    depth: z * 0.01,
    orbit: heading * rad,
    drop: sink * 0.01 * onset,
    counter: twist * rad,
    look: gaze * rad,
  })
}
export function perform(room, p, g, t) {
  const a = g.event,
    s = a.sign,
    m = a.motion,
    arc = m.arc
  const { u, h, sway, weight, stamp, lock, wind, follow, recoil, low, down, ready, orbit, counter, drop } =
    timing(a, t)
  const dt = max(0.00001, t - (a.playerTime || 0))
  a.playerTime = t
  const [knee, land] = m.fall
  const enter = clamp(t / a.entry),
    entry = smooth(enter)
  // Hermite entrance starts at the actual velocity of the tap or key
  // approach. End at the moving mark at its own velocity, without a stop.
  const inertia = enter * (1 - enter) ** 2 * a.entry
  const [vx, vz] = a.velocity
  const settle = 1 - beat(t, 0, a.entry * 0.84)
  const [twist, glance, bank, lead] = a.incoming.p
  p.bank = (bank || 0) * settle
  p.turnLead = (lead || 0) * settle
  const fold = 0.57 * low + 0.43 * down
  const crouch = fold * (1 - ready)
  const lift = beat(u, -min(a.entry, 0.38), 0.034)
  const intent = beat(h, [0.057, 0.096, 0.032, 0.127, 0.056, 0.087][arc], knee + 0.313)
  // Keep Violet on the same shoulder. Advance the near hip once, then
  // let the spine follow the turn. The far boot trails the weight shift.
  const lane = mix(
    0.132 + 0.042 * stamp + 0.013 * wind + 0.012 * follow,
    [0.548, 0.537, 0.554, 0.549, 0.548, 0.547][arc],
    intent,
  )
  const distance = mix(-0.322 - 0.009 * weight + 0.021 * wind + 0.007 * recoil, -0.127 + 0.331 * down, intent)
  const aim = a.project(a.startX, a.startZ),
    angle = g.yaw
  let gx = g.x + s * lane * cos(angle) + distance * sin(angle)
  let gz = g.z - s * lane * sin(angle) + distance * cos(angle)
  // Leave the kneeling foot in place until the player asks to move.
  const ix = a.inputX || 0,
    iz = a.inputZ || 0,
    force = hypot(ix, iz)
  const pace = p.quietIntent ? 1.268 : 1.532
  const steer = beat(h, land + 0.025, land + 0.317)
  const blend = 1 - Math.exp(-dt * 16.7)
  // Do not integrate the incoming velocity twice on an automatic approach.
  p.vx = mix(p.vx, ix * pace * steer, blend)
  p.vz = mix(p.vz, iz * pace * steer, blend)
  if (steer > 0) {
    a.dx = (a.dx || 0) + p.vx * dt
    a.dz = (a.dz || 0) + p.vz * dt
  }
  const px = p.x,
    pz = p.z
  move(
    room,
    p,
    mix(aim.x, gx, entry) + inertia * vx + (a.dx || 0) - p.x,
    mix(aim.z, gz, entry) + inertia * vz + (a.dz || 0) - p.z,
    0.234,
    true,
  )
  const d = hypot(p.x - px, p.z - pz),
    speed = d / dt
  p.kneel = crouch
  // Stay low after unweighting the hands. Carry input out of the
  // transition, but let the eyes rise before the shoulders do.
  p.duck = a.duck * (1 - lift) + (p.quietIntent ? 1 : 0.74) * ready
  p.hug = a.hug * (1 - entry)
  p.stepLen = mix(0.61, 0.714 - 0.115 * p.duck, ready)
  p.stride += ((PI * d) / p.stepLen) * (1 - 0.96 * lock)
  p.gait = mix(
    p.gait,
    smooth(speed / (1.61 - 0.472 * p.duck - 0.49 * ready)) * (1 - 0.989 * lock) * (1 - 0.88 * crouch),
    1 - Math.exp(-dt * 15.6),
  )
  p.stepBlend = mix(p.stepBlend, p.gait, 1 - Math.exp(-dt * 14))
  const catchYaw = turn(
    a.initialYaw,
    a.heading + s * (-0.207 + orbit * 0.87 - 0.134 * stamp),
    beat(t, 0, a.entry + 0.05),
  )
  const bow = turn(catchYaw, angle - s * (0.714 + 0.445 * down), intent)
  const next = turn(bow, a.heading + s * m.exit[2], ready)
  if (force > 0.04 && ready > 0) {
    const initial = a.steering ?? next
    a.steering = initial + clamp((turn(initial, atan2(ix, iz), 1) - initial) * blend, -9 * dt, 9 * dt)
  }
  p.yaw = turn(next, a.steering ?? next, ready)
  const tension = lift * (1 - beat(h, knee - 0.066, land + 0.051))
  const coil = pulse(u, -min(a.entry, 0.402), -0.219, -0.163, 0.038)
  const leanIn = pulse(u, -0.211, -0.029, 0.019, 0.225)
  const share = 0.71 * max(0, drop - 0.094)
  const pull = pulse(u, 0.002, 0.217, 0.26, 0.522)
  const tense = pulse(u, 0.136, 0.347, 0.408, 0.827)
  const prep = pulse(h, -0.49, -0.211, -0.097, 0.078)
  p.twist = (twist || 0) * settle
  p.sink =
    (0.053 + share + 0.031 * weight + 0.033 * wind - 0.03 * follow + 0.046 * pull) * tension +
    0.045 * coil +
    0.46 * crouch
  p.lean =
    (0.135 + 0.096 * weight + 0.044 * wind - 0.061 * follow - 0.101 * pull + 0.047 * tense) * tension +
    0.119 * leanIn +
    0.061 * coil +
    (0.104 * low + 0.828 * crouch) * (1 - ready)
  p.bend =
    s *
    ((-0.071 + 0.038 * sway - 0.029 * stamp - 0.179 * follow + 0.026 * prep) * tension -
      0.146 * crouch +
      0.077 * recoil)
  p.torque =
    s *
    ((-0.122 + 0.35 * counter - 0.385 * wind + 0.702 * follow - 0.1 * leanIn + 0.118 * pull) * tension +
      0.171 * crouch)
  p.nod =
    -0.057 * (1 - ready) -
    0.24 * p.lean +
    0.41 * crouch -
    0.164 * pulse(h, land - 0.113, land + 0.147, land + 0.194, land + 0.52) +
    0.028 * weight +
    0.046 * stamp +
    0.211 * recoil +
    0.13 * wind -
    0.104 * tense
  p.look =
    (glance || 0) * settle +
    s * (0.145 * lock - 0.097 * sway + 0.152 * wind - 0.354 * follow - 0.171 * crouch) -
    0.51 * p.torque
  p.grip = pulse(t, 0.037, 0.28, a.end - 0.49, a.end - 0.08)
  p.brace = max(lock, crouch)
  p.stance = s
  p.scuffle = -s * stamp * 0.146
  p.pivot = 0
  p.stow = pulse(t, 0, 0.245, a.end - 0.38, a.end)
  p.hidden = p.stow > 0.936
  if (t >= a.end) {
    p.act = null
    p.hidden = false
    p.rollingSpeed = speed
    p.lastFacing = p.yaw
    p.recover = 0.63
    p.kneel =
      p.stow =
      p.sink =
      p.grip =
      p.nod =
      p.torque =
      p.lean =
      p.look =
      p.bend =
      p.pivot =
      p.brace =
      p.scuffle =
        0
  }
}
export function reaction(room, g, dt, noise) {
  const a = g.event,
    s = a.sign
  a.age += dt
  const t = a.age,
    {
      u,
      h,
      sway,
      weight,
      stamp,
      lock,
      wind,
      follow,
      recoil,
      low,
      down,
      orbit,
      travel,
      depth,
      drop,
      counter,
      look,
    } = timing(a, t)
  const [knee, land, spin, turning, slip, strength, lean, side, dy] = a.motion.fall
  const impact = pulse(h, land - 0.091, land, land + 0.007, land + 0.159)
  const sink = pulse(h, knee - 0.096, knee + 0.002, knee + 0.025, knee + 0.215)
  const step = pulse(h, 0.113, knee * 0.644, knee + 0.046, knee + 0.279)
  const resolve = 1 - beat(h, knee + 0.039, land + 0.062)
  const shock = pulse(u, -0.016, 0.107, 0.129, 0.384)
  const yaw = orbit + 0.067 * sway + 0.56 * spin * recoil + turning * beat(h, knee - 0.09, land - 0.097)
  g.yaw = a.heading + s * yaw
  const coast = 1 - (1 - clamp(t / (a.entry + 0.105))) ** 1.92
  const brake = beat(t, 0.037, a.entry + 0.103)
  const [twist, glance, bank] = a.incoming.g
  g.stride = a.phase + PI * ((a.advance / (g.stepLen || 0.59)) * coast + 0.35 * beat(h, 0.119, knee + 0.159))
  g.gait = a.baseSpeed * (1 - brake) + 0.211 * step
  g.twist = (twist || 0) * (1 - brake)
  g.bank = (bank || 0) * (1 - brake)
  g.pivot = 0
  g.grip = max(lock, pulse(h, 0, 0.04, knee * 0.64, knee + 0.278))
  g.brace = lock * (1 - low)
  g.stance = -s
  g.sink =
    mix(drop + 0.018 * weight + 0.013 * recoil, 0.275 + 0.352 * dy + 0.035 * sink, low) * (1 - 0.722 * down)
  g.nod =
    (0.124 * lock +
      0.174 * sway -
      0.363 * shock -
      0.433 * recoil +
      0.433 * low +
      0.158 * wind +
      0.12 * sink) *
      resolve -
    0.047 * impact
  g.look =
    (glance || 0) * (1 - brake) +
    s * (look * lock + 0.195 * wind - 0.257 * recoil + 0.061 * stamp + 0.17 * shock) * resolve
  g.lean =
    (-0.024 * lock +
      0.118 * weight -
      0.178 * shock -
      0.103 * wind +
      (lean - 0.352) * recoil +
      0.438 * low +
      0.088 * sink) *
    resolve
  g.torque =
    s * (0.05 * sway - 0.043 * lock + 0.75 * counter * lock + 0.72 * spin * recoil - 0.181 * low) * resolve
  g.bend = s * (-0.046 * lock + 0.18 * sway + 0.099 * recoil - 0.195 * side * low) * resolve
  g.fall = down
  g.run = 0
  g.impact = impact
  g.roll = s * side * (0.112 + 0.219 * abs(turning)) * down
  g.scuffle = 0.92 * s * stamp
  const at = a.project(
    s * (travel + 0.008 * stamp + slip * low),
    depth - 0.017 * lock + a.advance * coast + strength * (0.25 * low + 0.127 * down),
  )
  move(room, g, at.x - g.x, at.z - g.z, 0.28)
  function cue(key, when, kind, amp) {
    if (t >= when && !a.cues.has(key)) {
      sound(kind, g, amp)
      a.cues.add(key)
    }
  }
  cue('step', a.entry * 0.34, 'rustle', 0.63)
  cue('catch', a.entry + 0.013, 'grip', 0.84)
  if (g.lantern) cue('lantern', a.entry + 0.465, 'lantern', 0.72)
  cue('inhale', a.entry + 0.014, 'strainIn', 0.93)
  for (let [i, [at, dir, size]] of a.motion.beats.entries()) {
    cue('boot' + i, a.entry + at + 0.068, 'scuff', 0.2 + 0.21 * size)
    cue('voice' + i, a.entry + at - 0.068, i % 2 ? 'strained' : 'resist', 0.32 + 0.31 * size)
  }
  cue('wind', a.hit - 0.217, 'rustle', 0.46)
  cue('cut', a.hit - 0.056, 'cut' + a.motion.arc, 1)
  cue('balance', a.hit + 0.352, 'silk', 0.81)
  cue('release', a.hit + land + 0.027, 'exhale', 0.72)
  for (let [when, kind, amp] of [
    [0.052, 'catchBreath', 0.84],
    [knee - 0.07, 'buckle', 0.48],
    [knee + 0.038, 'kneel', 0.64],
    [land - 0.182, 'silk', 0.63],
    [land - 0.014, 'drop', 0.39],
  ])
    cue(kind, when + a.hit, kind, amp)
  if (!a.alerted && h >= land - 0.031) {
    a.alerted = true
    noise(room, g, 2.37, 'fall')
  }
  if (t > a.end + 0.07 || (a.released && h > land + 0.195)) {
    g.mode = 'down'
    g.fall = 1
    g.impact =
      g.look =
      g.brace =
      g.scuffle =
      g.sink =
      g.gait =
      g.nod =
      g.grip =
      g.lean =
      g.torque =
      g.bend =
        0
  }
}
