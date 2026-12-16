import { V, Form, rng, clamp, sin, cos, PI, abs, min, max, smooth, mix, turn, atan2, dist } from './shapes.js'
import { nearest, move, clear } from './nav.js'
import { sound } from './sound.js'
import { material } from './render.js'
import { placeHand, finishRig } from './rig.js'
const beat = (t, a, b) => smooth((t - a) / (b - a))
const pulse = (t, a, b, c, d) => beat(t, a, b) * (1 - beat(t, c, d))
const offset = (g, x, y, z) =>
  V(g.x + cos(g.yaw) * x + sin(g.yaw) * z, y, g.z + cos(g.yaw) * z - sin(g.yaw) * x)
function rhythm(o, t, beats) {
  for (let [when, kind, scale] of beats)
    if (t >= when && !o.cues.has(kind)) {
      o.cues.add(kind)
      sound(kind, o.g, scale)
    }
}
import { begin, timing, reaction } from './repertoire.js'
export function take(room, p, g) {
  let rec = begin(room, p, g)
  rec.fx = arcLight(room, p, g, rec)
  g.event = rec
  room.performance = rec
  g.mode = 'held'
  g.speed = g.lead = g.alert = g.look = g.drive = g.bank = g.run = g.stepBlend = 0
  p.yawRate = p.turnLead = p.drive = p.stepBlend = p.bank = p.pivot = 0
  p.act = { kind: 'sweep', g, age: 0 }
}

// Capture is a running stop. The player recoils as the guard closes the
// last gap. Keep feet on their own sides even up against a wall.
export function arrest(room, p, g) {
  // Preserve the last rendered pose when another guard interrupts.
  const exit = []
  if (room.performance) {
    const e = room.performance,
      other = e.g
    for (const actor of [p, other]) {
      const { head, spine, pelvis, limbs } = actor.model
      for (const joint of [head, spine, pelvis, ...limbs.flatMap((l) => [l.arm, l.elbow, l.hand])]) {
        exit.push([joint, joint.quaternion.clone()])
      }
    }
    e.released = true
    if (e.age < e.hit) {
      other.mode = 'chase'
      other.alert = 1
      other.repath = 0
      e.fx?.(Infinity)
      e.interrupted = true
      if (!other.lostLamp) other.event = null
    }
    p.kneel = p.scuffle = p.brace = p.grip = p.sink = p.nod = p.torque = p.lean = p.bend = p.stow = 0
    room.performance = null
  }
  p.yawRate =
    p.turnLead =
    g.lead =
    p.drive =
    g.drive =
    p.bank =
    g.bank =
    p.stepBlend =
    g.stepBlend =
    g.run =
      0
  p.act = null
  p.stow = 0
  p.hidden = false
  p.reach = p.cast = p.blow = 0
  p.caught = {
    g,
    exit,
    rear: smooth((cos(p.yaw - g.yaw) - 0.24) / 0.59),
    lane: Math.sign(g.x - p.x || 1) * smooth((0.69 - abs(g.x - p.x)) / 0.64),
    initial: p.yaw,
    facing: g.yaw,
    duck: p.duck,
    hug: p.hug,
    gv: g.gait,
    pv: p.gait,
    sign: sin(g.yaw - p.yaw) > 0.0 ? 1 : -1,
    cues: new Set(),
  }
}
export function restrain(room, p, g, t, dt) {
  let a = p.caught,
    dx = p.x - g.x,
    dz = p.z - g.z,
    d = max(0.001, Math.hypot(dx, dz))
  let yaw = atan2(dx, dz),
    s = a.sign,
    step = beat(t, 0, 0.226),
    catching = beat(t, 0.067, 0.393),
    recoil = pulse(t, 0.18, 0.349, 0.39, 0.812),
    pull = beat(t, 0.39, 0.98)
  let gap = clamp((d - 0.558) * dt * 12, -0.012, 0.049)
  let shift = a.lane * dt * 1.18 * pulse(t, 0.035, 0.18, 0.33, 0.616)
  move(room, g, (gap * dx) / d + 0.72 * shift, (gap * dz) / d, 0.28)
  g.stride += (Math.hypot(gap, shift) * PI) / 0.63
  let weight = dt * (0.659 * recoil - 0.21 * pulse(t, 0.53, 0.76, 0.81, 1.085))
  move(room, p, (dx / d) * weight - 0.44 * shift, (dz / d) * weight, 0.234, true)
  p.stride += (abs(weight) * PI) / 0.573
  let facing = turn(yaw + PI + 0.585 * s, yaw - 1.36 * s, a.rear)
  p.yaw = turn(a.initial, facing, beat(t, 0.055, 0.527))
  g.yaw = turn(a.facing, yaw, step)
  g.gait = a.gv * (1 - step) + 0.36 * abs(a.lane) * recoil
  p.gait = min(1, a.pv * (1 - catching) + 0.464 * recoil)
  p.hug = a.hug * (1 - catching)
  p.duck = a.duck * (1 - catching)
  p.lean = -0.224 * recoil + 0.063 * pull
  p.nod = -0.31 * recoil + 0.257 * pull
  p.look = -s * 0.498 * catching
  p.bend = s * (0.152 * recoil + 0.137 * pull)
  p.twist *= Math.exp(-11 * dt)
  p.torque = -s * 0.293 * catching
  p.sink = 0.057 * pull
  g.alert *= Math.exp(-4 * dt)
  g.twist *= Math.exp(-9 * dt)
  g.lean = 0.161 * catching - 0.114 * pull
  g.torque = -0.135 * catching
  g.nod = 0.139 * catching
  g.grip = 0.42 * catching
  g.look = 0
  p.pivot = 0.58 * recoil
  p.pivotAngle = 4.52 * catching
  p.glow *= Math.exp(-11 * dt * catching)
  p.carry *= Math.exp(-8 * dt * catching)
  for (let q of room.guards)
    if (q !== g) {
      if (q.mode === 'held') reaction(room, q, dt, () => {})
      else {
        if (q.event?.interrupted) q.event.age += dt
        for (const key of [
          'gait',
          'sink',
          'grip',
          'nod',
          'torque',
          'lean',
          'bend',
          'scuffle',
          'look',
          'brace',
        ])
          q[key] = (q[key] || 0) * Math.exp(-10 * dt)
      }
    }
  rhythm(a, t, [
    [0.197, 'rustle', 1.17],
    [0.31, 'scuff', 0.74],
    [0.535, 'catchBreath', 0.91],
  ])
}

export function reach(a, s, target, pole, k) {
  placeHand(a, s, target, pole, k)
}
// Poses are relative to the moving chest. Each row defines the incoming
// arc, preparation and follow-through in centimetres, plus two acting cues
// in seconds. Sides are mirrored together in the original floor frame.
const gestures = [
  [[30, 33, 9], [5, 47, 15], [45, 33, 9], 0.083, 0.59],
  [[34, 44, 8], [5, 48, 16], [46, 27, 6], 0.135, 0.71],
  [[31, 39, 7], [5, 41, 16], [43, 50, 3], 0.058, 0.65],
  [[28, 47, 6], [6, 49, 15], [48, 38, 8], 0.163, 0.88],
  [[31, 23, 11], [6, 40, 18], [44, 54, 6], 0.111, 0.53],
  [[33, 39, 12], [1, 48, 15], [48, 33, 3], 0.064, 0.76],
]
function part(actor, s) {
  return actor.model.limbs[s > 0 ? 1 : 0]
}

// Violet poses first. The watchman's hands are solved against the
// displayed forearm after the last clavicle, elbow and wrist filters.
function joined(p, g, a) {
  const s = a.sign,
    t = a.age,
    arc = a.motion.arc
  const { h, u, weight, stamp, sway, wind, follow, low } = timing(a, t)
  const [knee, land] = a.motion.fall
  const [outside, prep, exit] = gestures[arc]
  const on = (x, y) => beat(h, x, y)
  const lift = beat(u, -min(0.537, a.entry), -0.126)
  const enter = beat(u, -0.144, 0.081)
  const local = (x, y, z) => g.model.spine.localToWorld(V(s * x, y, z))
  const mark = (key) => local(...key.map((q) => q * 0.01))
  const leading = part(p, s),
    trailing = part(p, -s)
  const handOff = on(0.173, knee + 0.23)
  const catchArm = lift * (1 - on(land + 0.042, land + 0.449))
  const draw = on(-0.373, -0.103)
  const sweep = on(-0.153, 0.163)
  const flex = pulse(u, 0.078, 0.213, 0.256, 0.463)
  const release = on(land + 0.039, land + 0.218)
  const rise = offset(p, 0.347 * s, 1.227 - 0.06 * p.duck, 0.281)
  const tension = local(
    0.086 + 0.033 * stamp - 0.014 * flex,
    0.445 + 0.055 * weight + 0.017 * flex - 0.01 * stamp,
    0.17 + 0.008 * weight,
  )
  // Stage the entrance above the hanging lamp and ease around the sleeve.
  const wrist = rise.lerp(mark(outside), beat(u, -0.344, -0.091)).lerp(tension, enter)
  // Vary the line of action across the six takes, with a small crest
  // when the guard tries to lift the player's arm.
  const crest = pulse(u, 0.23, 0.36, 0.398, 0.553)
  const raised = local(0.098, 0.511, 0.171)
  wrist.lerp(raised, crest * [0.36, 0.49, 0.31, 0.74, 0.43, 0.32][arc])
  wrist.lerp(mark(prep), draw)
  const end = mark(exit)
  wrist.lerp(end, sweep)
  wrist.addScaledVector(local(0, 0, 0.065).sub(local(0, 0, 0)), sin(sweep * PI))
  // Stay outside the shoulder on the way down. The hand rolls onto the
  // back and then unweights a moment before the elbow withdraws.
  wrist.lerp(local(0.149, 0.337, -0.127), handOff)
  wrist.lerp(local(0.206, 0.349, -0.223), release)
  const pole = V(
    s * (1.184 - 0.292 * sweep),
    -0.665 - 0.221 * enter + 0.309 * sway + 0.467 * wind - 0.378 * sweep + 0.454 * handOff,
    0.144 + 0.365 * enter - 0.474 * sweep - 0.214 * handOff,
  )
  const line = [-0.027, 0.011, -0.018, 0.022, -0.039, 0.027][arc]
  const guide = local(
    0.356,
    0.516 + line + 0.05 * wind - 0.134 * weight - 0.071 * stamp + 0.059 * crest,
    0.139,
  )
  const wrap = beat(u, -0.154, 0.073) * (1 - on(-0.106, 0.102))
  placeHand(p, s, wrist, pole, catchArm, guide, wrap)
  leading.grasp = catchArm * (0.36 + 0.28 * enter + 0.28 * wind - 0.389 * handOff)
  leading.hand.rotation.z = mix(
    leading.hand.rotation.z,
    s * (0.063 + 0.09 * stamp + 0.143 * wind - 0.209 * follow - 0.139 * handOff),
    catchArm,
  )
  leading.hand.rotation.x +=
    catchArm * (0.112 + 0.067 * flex + 0.113 * wind - 0.221 * follow - 0.193 * handOff)
  leading.hand.rotation.y += s * catchArm * (0.243 + 0.214 * wind - 0.279 * handOff)
  // Independent delayed far arm. Meet the fabric before it takes load.
  const support = beat(u, -min(0.378, a.entry), 0.048) * (1 - on(land - 0.243, land + 0.112))
  const loaded = beat(u, -0.157, 0.184)
  const back = offset(p, -0.26 * s, 1.146 - 0.061 * p.duck, 0.253)
  back.lerp(local(-0.201, 0.264 + 0.066 * loaded + 0.052 * stamp, -0.108), beat(u, -0.241, -0.013))
  back.lerp(local(-0.147, 0.407, -0.047), on(-0.609, -0.188))
  back.lerp(local(-0.037, 0.303, -0.164), on(0.046, knee + 0.147))
  reach(p, -s, back, V(-s * (1 + 0.177 * sway), -0.68 + 0.231 * wind, -0.336 + 0.152 * low), support)
  trailing.grasp = support * (0.44 + 0.27 * loaded + 0.13 * wind)
  trailing.hand.rotation.x += support * (0.138 + 0.128 * wind - 0.178 * low)
  trailing.hand.rotation.z -= s * (0.168 * support + 0.11 * follow)
}

function respond(p, g, a) {
  const s = a.sign,
    t = a.age,
    arc = a.motion.arc
  const { h, u, weight, stamp, sway, down } = timing(a, t)
  const [knee, land] = a.motion.fall
  const [, , , delay, second] = gestures[arc]
  const leading = part(p, s)
  const wrist = leading.hand.getWorldPosition(V()),
    elbow = leading.elbow.getWorldPosition(V())
  const local = (x, y, z) => g.model.spine.localToWorld(V(s * x, y, z))
  const on = (x, y) => beat(h, x, y)
  for (let k of [-1, 1]) {
    const near = k === s,
      arm = part(g, k)
    const lamp = g.lantern && k < 0
    const lag = (lamp ? 0.077 : 0.014) + (near ? 0 : delay)
    const start = beat(u, lag - 0.049, lag + 0.212)
    const join = beat(u, lag + 0.043, lag + 0.298)
    const ease = on(near ? -0.149 : -0.077, near ? 0.073 : 0.199)
    const tryAgain = near ? 0 : pulse(u, second - 0.193, second - 0.02, second + 0.049, second + 0.251)
    const grip = start * (1 - ease)
    const follow = elbow.clone().lerp(wrist, near ? 0.345 + 0.043 * stamp : 0.984)
    // The hand joint is at the cuff. Offset it by the palm length and
    // give each wrist room to curl from below the moving contact.
    follow.add(local(near ? 0.036 : -0.103, -0.055 + 0.005 * stamp, near ? 0.041 : 0.056).sub(local(0, 0, 0)))
    const reachOut = local(near ? 0.287 : -0.296, 0.214 + 0.067 * weight, 0.309)
    const arrive = local(near ? 0.294 : -0.254, 0.143, 0.292).lerp(follow, join)
    arrive.lerp(reachOut, tryAgain * 0.93)
    const brace = on(near ? 0.142 : 0.194, knee + 0.075)
    const rest = local(near ? 0.254 : -0.233, 0.249 + 0.044 * stamp, 0.242)
    const long = k * s * a.motion.fall[7] > 0
    const out = offset(
      g,
      k * (long ? 0.302 : 0.248),
      max(0.126, 1.09 - g.sink - 0.204 * brace - 0.388 * down),
      0.241 + brace * (long ? 0.331 : 0.217),
    )
    rest.lerp(out, brace)
    arrive.lerp(rest, ease)
    const end = 1 - beat(g.fall, long ? 0.038 : 0.066, long ? 0.389 : 0.487)
    reach(
      g,
      k,
      arrive,
      V(k * (0.765 + 0.262 * tryAgain), -1.46 + 0.147 * sway, 0.281 - 0.559 * ease),
      start * end,
    )
    arm.grasp = grip * join * (1 - 0.91 * tryAgain)
    arm.hand.rotation.x += grip * (-0.127 - 0.18 * tryAgain)
    arm.hand.rotation.z -= k * grip * (0.21 - 0.23 * tryAgain)
    arm.hand.rotation.y += k * grip * 0.407
  }
}

export function gesture(p, room, elapsed, clock) {
  if (p.act?.kind === 'use') {
    const a = p.act,
      o = a.o,
      hit = o.type === 'pot',
      u = a.age
    const x = o.x - p.x,
      z = o.z - p.z,
      range = max(0.001, dist(p, o))
    const rim = o.rx * (hit ? 0.538 : 0.413)
    const point = V(
      o.x - (x * rim) / range,
      hit ? 0.424 : o.type === 'crate' ? 0.636 : 0.864,
      o.z - (z * rim) / range,
    )
    point.y += hit ? 0.369 * (1 - beat(u, 0.171, 0.325)) - 0.068 * beat(u, 0.321, 0.384) : 0
    reach(p, 1, point, V(0.83, -0.48, -0.64), pulse(u, 0.016, 0.296, 0.358, 0.641))
    if (!p.lit)
      reach(p, -1, offset(p, -0.328, 1.039 - 0.129 * p.duck, -0.232), V(-1, -0.37, -0.234), 0.74 * p.reach)
  }
  if (p.act?.kind === 'throw') {
    const t = p.act.age,
      wind = beat(t, 0.059, 0.213),
      release = beat(t, 0.208, 0.464)
    const point = offset(
      p,
      mix(0.268, 0.071, wind),
      1.42 - 0.42 * release - 0.192 * p.duck,
      mix(-0.213, 0.54, wind),
    )
    reach(p, 1, point, V(0.98, -0.127, 0.228), pulse(t, 0, 0.112, 0.261, 0.493))
  }
  if (p.caught) {
    const { g, sign: s, rear } = p.caught,
      hit = beat(elapsed, 0.042, 0.323)
    let arm = g.model.limbs[1]
    let armIndex = rear > 0.5 && s > 0 ? 1 : 0
    let shoulder = p.model.limbs[armIndex].arm.getWorldPosition(V())
    reach(g, 1, shoulder.add(V(0, -0.042, 0)), V(0.6, -0.96, 0.07), hit)
    let wrist = arm.hand.getWorldPosition(V())
    let side = armIndex ? 1 : -1
    reach(p, side, wrist, V(side, -1, 0.18), beat(elapsed, 0.204, 0.549))
    reach(
      p,
      -side,
      offset(p, -0.123 * side, 1.284, 0.277),
      V(-side * 0.61, -0.54, 0.15),
      beat(elapsed, 0.143, 0.418),
    )
  }

  const active = p.act?.kind === 'sweep' ? p.act.g : null
  if (active) joined(p, active, active.event)
  if (p.caught?.exit.length) {
    const w = 1 - beat(elapsed, 0, 0.272)
    for (const [joint, q] of p.caught.exit) joint.quaternion.slerp(q, w)
    if (!w) p.caught.exit = []
  }
  finishRig(p, clock)
  for (const g of room.guards) {
    if (g === active) respond(p, g, g.event)
    finishRig(g, g.mode === 'down' ? g.restTime : clock)
    if (g.event && g.mode === 'held') {
      const a = g.event
      a.fx?.(a.age)
      if (a.age - a.hit > 1.45) a.fx = null
    }
  }
}

export function letGo(room, g, age, lights) {
  const lamp = g.model.wick
  if (!lamp || !g.lantern || !g.event || g.lampRest) return
  const t = age - g.event.entry - 0.118
  if (!g.lostLamp) {
    // Counter-rotate the moving wrist until the ring slips free.
    lamp.parent.getWorldQuaternion(lamp.quaternion).invert().multiply(g.model.root.quaternion)
    lamp.rotateX(0.091 * sin(age * 13) + 0.152 * beat(age, g.event.entry - 0.126, g.event.entry + 0.16))
  }
  if (t < 0) {
    g.light = g.model.flame.getWorldPosition(V())
    lights.push({ ...g.light, power: 1.12, color: [1, 0.508, 0.21] })
    return
  }
  if (t >= 0) {
    if (!g.lostLamp) {
      g.lostLamp = lamp.getWorldPosition(V())
      room.root.attach(lamp)
    }
    const where = (g.lampSpot ??= nearest(room, offset(g, -0.78, 0, 0.924), 0.157))
    const start = g.lostLamp
    const yaw = (g.lampYaw ??= g.yaw)
    const rot = (g.lampStart ??= lamp.quaternion.clone())
    const v = clamp(t / 0.35),
      land = beat(t, 0.194, 0.63)
    const hop = 0.096 * sin(PI * clamp((t - 0.35) / 0.212)) + 0.024 * sin(PI * clamp((t - 0.562) / 0.147))
    const roll = 1.57 * land + 0.198 * sin(PI * clamp((t - 0.542) / 0.187))
    const path = 1 - (1 - clamp(t / 0.733)) ** 1.72
    // Animate the centre of mass. The handle revolves around it instead
    // of pushing the base through the floor.
    const axis = V(cos(yaw), 0, -sin(yaw))
    const cx = mix(start.x, where.x, path),
      cz = mix(start.z, where.z, path)
    const clearance = 0.123 + 0.314 * cos(min(PI * 0.5, roll))
    lamp.position.set(
      cx + 0.314 * sin(roll) * axis.x,
      mix(start.y, clearance, v * v) + hop,
      cz + 0.314 * sin(roll) * axis.z,
    )
    lamp.rotation.set(0, yaw, -roll, 'YXZ')
    lamp.quaternion.slerp(rot, 1 - beat(t, 0, 0.209))
    lamp.visible = true
    lamp.scale.setScalar(1)
    const after = age - g.event.hit,
      landed = g.event.motion.fall[1]
    const glow = 1 - beat(after, 0.287, landed + 0.106)
    g.model.flame.visible = glow > 0.017
    g.model.flame.scale.setScalar(0.84 + 0.16 * glow)
    g.lampRest = glow < 0.001
    g.light = g.model.flame.getWorldPosition(V())
    g.light.y += 0.088
    if (!g.lampRest)
      lights.push({
        ...g.light,
        power: (1.09 + 0.071 * sin(t * 19) + 0.059 * sin(t * 33)) * glow,
        color: [1, 0.465, 0.138],
      })
  }
}

// Track a short reflection in world space. Only sample distinct poses.
// At low frame rates interpolate a fixed time window behind the palm.
function arcLight(room, p, g, a) {
  const st = a.motion.strokes[0]
  const spray = redSpray(room, g, a, st)
  const form = new Form()
  form.rod([0, 0, 0], [0, 0, 0.61], 0.0011, 0xbc663f, 6, 8, 0.0052)
  form.rod([0, 0, 0.61], [0, 0, 1], 0.0052, 0xffe2b6, 6, 8, 0.0004)
  const glint = form.mesh(room.root, material)
  glint.layers.set(1)
  glint.visible = false
  const points = [],
    tangent = V(),
    axis = V(0, 0, 1)
  let origin, rotation
  return (t) => {
    glint.visible = false
    if (t < st.start) return
    if (!origin && t >= st.hit - 0.019 && t !== Infinity) {
      origin = g.model.spine.localToWorld(V(0, 0.435, 0))
      rotation = g.model.spine.getWorldQuaternion(glint.quaternion.clone())
    }
    spray(t, origin, rotation)
    if (t > st.start + st.duration || a.released) return
    if (points.at(-1)?.time !== t) {
      const pt = part(p, a.sign).palm.localToWorld(V(0, -0.036, 0.018))
      points.push({ time: t, pt })
    }
    const oldest = t - 0.046
    while (points.length > 2 && points[1].time <= oldest) points.shift()
    if (points.length < 2) return
    const [b, c] = points
    if (c.time - b.time > 0.095) return
    glint.position.copy(b.pt).lerp(c.pt, clamp((oldest - b.time) / (c.time - b.time)))
    tangent.subVectors(points.at(-1).pt, glint.position)
    const size = tangent.length()
    if (size < 0.024) return
    const k = pulse(t, st.start, st.hit - 0.038, st.hit + 0.065, st.start + st.duration)
    glint.scale.set(k, k, size)
    glint.quaternion.setFromUnitVectors(axis, tangent.normalize())
    glint.visible = true
  }
}

// One dynamic mesh for a short fan of airborne drops. After impact the
// same volumes relax into low beads on the masonry and lose their gloss.
function redSpray(room, g, a, stroke) {
  const r = rng(49 + g.id + 797 * a.motion.arc)
  const form = new Form(),
    drops = []
  for (let i = 0; i < 38; i++) {
    const start = form.p.length
    const size = i < 5 ? 0.01 + 0.006 * r() : 0.004 + 0.008 * r()
    const angle = -0.415 + 1.38 * r(),
      speed = 0.44 + 1.64 * r()
    const vel = V(
      a.sign * speed * Math.cos(angle),
      -0.58 + 1.72 * r(),
      0.386 + speed * Math.sin(angle) + 0.574 * r(),
    )
    form.ball(0, 0, 0, 1, 1, 1, i % 3 === 1 ? 0x611316 : i % 3 ? 0x540914 : 0x8a191a, 8, 5)
    drops.push({
      start,
      end: form.p.length,
      vel,
      size,
      lag: i * 0.0029,
      stretch: i < 7 ? 0.034 + r() * 0.054 : 0.017 * r(),
      shine: i % 5 === 0,
    })
  }
  const mesh = form.mesh(room.root, material)
  mesh.frustumCulled = false
  mesh.layers.set(1)
  mesh.visible = false
  const { position, tint } = mesh.geometry.attributes,
    base = position.array.slice(),
    tone = tint.array.slice()
  const level = V(0, 1, 0),
    center = V(),
    dir = V(),
    xAxis = V(),
    yAxis = V()
  let seed,
    finished = false
  return (t, origin, rotation) => {
    if (t === Infinity) {
      mesh.visible = false
      return
    }
    if (finished || t < stroke.hit - 0.019 || !origin) return
    if (!seed) {
      seed = origin.clone()
      for (const d of drops) {
        d.vel.applyQuaternion(rotation)
        d.birth = V(a.sign * (0.062 + d.lag * 1.37), 0.011 + 0.036 * r(), 0.17 + 0.063 * r())
          .applyQuaternion(rotation)
          .add(seed)
        let vy = d.vel.y
        d.stop = (vy + Math.sqrt(vy * vy + 19.62 * (d.birth.y - 0.012))) / 9.81
      }
    }
    mesh.visible = true
    for (const d of drops) {
      const age = t - stroke.hit + 0.019 - d.lag,
        u = clamp(age, 0, d.stop)
      center.copy(d.birth).addScaledVector(d.vel, u)
      center.y -= 4.905 * u * u
      const spread = beat(age - d.stop, 0, 0.116)
      dir.copy(d.vel)
      dir.y -= u * 9.81
      dir.normalize()
      xAxis.crossVectors(level, dir).normalize()
      yAxis.crossVectors(dir, xAxis)
      const w = d.size * beat(age, 0, 0.043)
      const len = w + d.stretch * pulse(age, 0, 0.048, 0.119, 0.411)
      const stain = beat(age, 0.233, d.stop + 0.22)
      for (let j = d.start; j < d.end; j += 3) {
        let x = base[j],
          y = base[j + 1],
          z = base[j + 2]
        const pos = position.array
        pos[j] = center.x + mix((xAxis.x * x + yAxis.x * z) * w + dir.x * y * len, x * w * 1.53, spread)
        pos[j + 1] = max(
          0.007,
          center.y + mix((xAxis.y * x + yAxis.y * z) * w + dir.y * y * len, y * w * 0.398, spread),
        )
        pos[j + 2] = center.z + mix((xAxis.z * x + yAxis.z * z) * w + dir.z * y * len, z * w * 1.287, spread)
        const glint = d.shine ? smooth((z + 0.05) * 1.81) * (1 - stain) : 0
        tint.array[j] = tone[j] * (1 - 0.694 * stain) + 0.084 * glint
        tint.array[j + 1] = tone[j + 1] * (1 - 0.68 * stain) + 0.061 * glint
        tint.array[j + 2] = tone[j + 2] * (1 - 0.64 * stain) + 0.032 * glint
      }
    }
    position.needsUpdate = tint.needsUpdate = true
    finished = t > stroke.hit + 1.23
  }
}
