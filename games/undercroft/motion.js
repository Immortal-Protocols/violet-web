import { T, V, sin, cos, PI, max, min, abs, mix, clamp, smooth, atan2, hypot } from './shapes.js'
import { hinge } from './rig.js'
import { sound } from './sound.js'

import { walk, sneak } from './cycles.js'
// Re-time by actual distance. Cubic interpolation keeps velocity continuous
// at a loop seam, even on a slow analog drag.
function sample(table, n, u, i) {
  const a = table[(n + 63) & 63][i],
    b = table[n][i],
    c = table[(n + 1) & 63][i],
    d = table[(n + 2) & 63][i]
  return 0.00005 * (2 * b + (c - a + (2 * a - 5 * b + 4 * c - d + (3 * (b - c) + d - a) * u) * u) * u)
}
export function cycle(a, phase, duck) {
  const track = (a.model.capture ??= new Float32Array(35))
  const frame = (phase * 32) / PI,
    base = Math.floor(frame),
    j = base & 63,
    u = frame - base
  for (let i = 0; i < track.length; i++) track[i] = mix(sample(walk, j, u, i), sample(sneak, j, u, i), duck)
  return track
}
// Turn in short alternating steps. Each boot holds its bearing until
// lifted. Only the free foot advances through the next arc of the turn.
function pivotSteps(a, rate, dt) {
  const feet = a.model.limbs
  const still = 1 - smooth((a.gait - 0.05) / 0.46)
  if (!still || a.event || a.fall) {
    for (const l of feet) l.bearing = a.yaw
    a.swivel = null
    a.transfer = 0
    return
  }
  for (const l of feet) l.bearing ??= a.yaw
  if (!a.swivel) {
    const diff = feet.map((l) => atan2(sin(a.yaw - l.bearing), cos(a.yaw - l.bearing)))
    if (max(abs(diff[0]), abs(diff[1])) > 0.154) {
      const index = abs(diff[0] - diff[1]) < 0.04 ? +(rate >= 0) : +(abs(diff[1]) > abs(diff[0]))
      const foot = feet[index]
      const gap = clamp(diff[index] + clamp(rate * 0.227, -0.56, 0.56), -1.28, 1.28)
      a.swivel = {
        index,
        age: 0,
        start: foot.bearing,
        gap,
        span: clamp(0.315 - 0.032 * abs(rate), 0.164, 0.283),
      }
    }
  }
  const step = a.swivel
  let shift = 0
  if (step) {
    const l = feet[step.index],
      u = clamp((step.age += dt) / step.span)
    l.bearing = step.start + step.gap * smooth(u)
    step.lift = sin(PI * u) ** 2 * still
    shift = -l.s * still * sin(PI * clamp(u + 0.12))
    if (u >= 1) a.swivel = null
  }
  a.transfer = mix(a.transfer || 0, shift, 1 - Math.exp(-19 * dt))
}
// Pace is distance between heel strikes. Use the same distance for the
// support foot, the audible step, the weight shift and the passing knee.
export function stride(a, d, dt) {
  const speed = d / dt,
    guard = a.knight,
    h = a.hug || 0,
    q = a.duck || 0
  let run = guard ? smooth((speed - 1.48) / 1.27) : 0
  a.run = mix(a.run || 0, run, 1 - Math.exp(-9 * dt))
  let pace = guard
    ? 0.572 + 0.128 * smooth((speed - 0.54) / 1.04) + 0.149 * a.run
    : mix(0.714 - 0.115 * q, 0.448, h)
  let scale = a.model.root.scale.x
  let amount = smooth(speed / (guard ? 0.72 : 0.92 - 0.39 * q))
  // Hip drive and shoulder motion trail a change in player input. A brief
  // braking pose carries the previous stride into a stop or a reversal.
  const drive = clamp((speed - (a.rollingSpeed ?? 0)) * 0.71, -1, 1)
  a.rollingSpeed = mix(a.rollingSpeed || 0, speed, 1 - Math.exp(-7.3 * dt))
  a.drive = mix(a.drive || 0, drive, 1 - Math.exp(-13.5 * dt))
  a.stepBlend = mix(a.stepBlend || 0, a.gait, 1 - Math.exp(-14 * dt))
  if (!a.event && !a.act && !a.caught && !a.fall) {
    // Keep the support foot under the hips on the first push. Restart
    // from the last planted side, rather than resuming a frozen swing.
    if (speed > 0.063 && (a.previousSpeed || 0) <= 0.063 && a.gait < 0.075) {
      const base = Math.floor(a.stride / PI)
      a.stride = PI * (base + 0.5 + ((base % 2 ? -1 : 1) * (0.042 + 0.097 * q)) / pace)
      for (const leg of a.model.limbs) leg.plant = null
    }
    if (
      speed < 0.43 &&
      a.previousSpeed >= 0.43 &&
      a.gait > 0.43 &&
      h < 0.31 &&
      abs(a.yawRate || a.turnRate || 0) < 2.5
    ) {
      a.landing = { age: 0, s: cos(a.stride) < 0 ? 1 : -1 }
    }
    if (a.landing) {
      a.landing.age += dt
      if (speed > 0.45 || a.landing.release) a.landing.release = (a.landing.release || 0) + dt
      if (a.landing.release > 0.14 || a.landing.age > 0.51) a.landing = null
    }
    a.previousSpeed = speed
    // Separate the upper body from changes in travel speed. Two successive lags keep direction changes continuous.
    const spring = 1 - Math.exp(-dt * 12.3)
    a.chestDrive = mix(a.chestDrive || 0, a.drive, spring)
    a.chestTurn = mix(a.chestTurn || 0, a.twist || 0, spring)
    a.afterTurn = mix(a.afterTurn || 0, a.chestTurn, 1 - Math.exp(-dt * 6.4))
    a.shoulderFlow = mix(a.shoulderFlow || 0, a.stepBlend, spring)
  } else {
    a.landing = null
  }
  let prev = a.stride
  a.gait = mix(a.gait, amount, 1 - Math.exp(-(speed > 0.16 ? 13.2 : 10.5) * dt))
  a.stride += (PI * d) / pace
  a.stepLen = mix(a.stepLen || pace / scale, pace / scale, 1 - Math.exp(-14 * dt))
  let turnRate = a.lastFacing == null ? 0 : atan2(sin(a.yaw - a.lastFacing), cos(a.yaw - a.lastFacing)) / dt
  a.lastFacing = a.yaw
  if (guard) pivotSteps(a, turnRate, dt)
  a.bank = mix(
    a.bank || 0,
    clamp(turnRate * 0.114, -1, 1) * min(1, speed) * (0.95 - 0.66 * h),
    1 - Math.exp(-10 * dt),
  )
  // A free hanging lamp behaves like a short pendulum about the wrist.
  if (a.lantern) {
    let target = -0.124 * drive + 0.091 * sin(a.stride - 0.51) * a.gait + 0.014 * cos(2 * a.stride)
    a.swingSpeed = ((a.swingSpeed || 0) + (target - (a.swing || 0)) * dt * 59) * Math.exp(-dt * 4.22)
    a.swing = clamp((a.swing || 0) + a.swingSpeed * dt, -0.237, 0.237)
  }
  a.pivot = mix(a.pivot || 0, clamp(abs(turnRate) * 0.35), 1 - Math.exp(-14 * dt))
  a.pivotAngle = (a.pivotAngle || 0) + abs(turnRate) * dt * 3.1
  if (Math.floor((prev - 0.184) / PI) === Math.floor((a.stride - 0.184) / PI)) return false
  let weight = guard
    ? 0.92 + 0.185 * a.alert
    : (0.81 + 0.079 * cos(a.stride)) * (1 - 0.76 * q) * (1 - 0.43 * h)
  sound(guard ? (a.heavy ? 'plate' : 'boots') : 'step', a, weight * (0.49 + 0.51 * amount))
  return true
}

const unitDown = V(0, -1, 0),
  axisY = V(0, 1, 0),
  temp = V(),
  forward = V(),
  joint = V(),
  end = V(),
  point = V(),
  Q = new T.Quaternion(),
  R = new T.Quaternion(),
  S = new T.Quaternion()
// Two-bone solve in the parent's frame. The pole chooses the elbow or knee plane.
export function solve(upper, lower, to, pole, len, span, k = 1) {
  const reach = clamp(to.length(), abs(len - span) + 0.001, len + span - 0.0004)
  forward.copy(to).normalize()
  let along = (len * len + reach * reach - span * span) / (2 * reach)
  joint.copy(pole).addScaledVector(forward, -pole.dot(forward)).normalize()
  joint.multiplyScalar(Math.sqrt(max(0, len * len - along * along))).addScaledVector(forward, along)
  end.copy(forward).multiplyScalar(reach).sub(joint).normalize()
  Q.setFromUnitVectors(unitDown, joint.normalize())
  R.copy(Q).invert()
  S.setFromUnitVectors(unitDown, end.applyQuaternion(R))
  upper.quaternion.slerp(Q, k)
  lower.quaternion.slerp(S, k)
}

export function footwork(l, a, phase, lower, v, duck, hug, fall, drop) {
  const { s, hip, knee, foot } = l,
    guard = a.knight,
    run = a.run || 0
  const root = a.model.pelvis
  let step = (phase / PI) % 2,
    transfer = clamp(step - 1),
    arc = sin(PI * transfer)
  let flight = arc * arc * (1 + 0.24 * cos(PI * transfer))
  // The unweighted toe rolls off before clearing the ground and then
  // reaches forward. A small trailing step catches up with the wall side.
  let stepLen = a.stepLen || 0.63
  let rolling = step < 1 ? 0.5 - step : -0.5 - transfer + 2 * smooth(transfer)
  const frame = a.model.capture,
    i = s < 0 ? 9 : 22
  const use = (1 - hug) * (1 - run) * (1 - (a.brace || 0)) * (1 - fall)
  // Use recorded foot clearance and swing. During stance the foot moves
  // at the inverse of root speed so it stays on its patch of stone.
  let swing = smooth(transfer / 0.316) * (1 - smooth((transfer - 0.769) / 0.231))
  let trail = (frame[i + 1] * stepLen) / mix(0.81, 0.64, duck)
  let push = mix(stepLen * rolling, trail, 0.39 * swing * use) * v
  let pivot = guard ? 0 : sin((a.pivotAngle || 0) + (s * PI) / 2) * (a.pivot || 0) * (1 - v)
  let lead = (a.side || 1) * s
  let cross = push * mix(1, 0.82, hug)
  let aside = hug * (a.side || 1) * cross
  let edge = hug * (0.042 + 0.051 * lead * rolling * v)
  let x =
    s * ((guard ? 0.083 : 0.056) + 0.017 * duck + edge) + aside + frame[i] * v * (0.26 - 0.12 * duck) * use
  let z = push * (1 - 0.757 * hug) + (0.034 + 0.053 * lead) * hug - 0.042 * duck * (1 - hug) + 0.047 * pivot
  // Anchor a loaded foot in room space through changes of heading and
  // speed. Soften the lock as the heel rises or the stride changes sides.
  let support = step < 1 && v > 0.12 && !a.caught && !a.act && !a.event && !fall
  let plantYaw = 0
  if (support) {
    let scale = a.model.root.scale.x,
      c = cos(a.yaw),
      sn = sin(a.yaw)
    let cycle = Math.floor(phase / (2 * PI))
    if (l.plant?.cycle !== cycle) {
      l.plant = { x: a.x + scale * (c * x + sn * z), z: a.z + scale * (c * z - sn * x), yaw: a.yaw, cycle }
    }
    const b = l.plant,
      dx = (b.x - a.x) / scale,
      dz = (b.z - a.z) / scale
    let shiftX = c * dx - sn * dz - x,
      shiftZ = c * dz + sn * dx - z
    let w =
      smooth((v - 0.12) / 0.421) *
      (1 - smooth((step - 0.71) / 0.29)) *
      (1 - smooth((hypot(shiftX, shiftZ) - 0.109) / 0.23))
    x += shiftX * w
    z += shiftZ * w
    plantYaw = clamp(atan2(sin(b.yaw - a.yaw), cos(b.yaw - a.yaw)), -0.52, 0.52) * w
  } else l.plant = null
  z += (0.041 + 0.109 * duck) * s * (1 - v) * (1 - hug) * (guard ? 0.85 : 1)
  let toe =
    (step < 1
      ? -0.146 * (1 - smooth(step / 0.211)) + 0.34 * smooth((step - 0.66) / 0.34)
      : 0.34 + 0.224 * sin(transfer * 2 * PI) - 0.486 * smooth(transfer)) *
    (1 - 0.53 * duck - 0.31 * hug) *
    v
  let lift =
    flight * (guard ? 0.069 + 0.137 * run : 0.064 - 0.022 * duck - 0.012 * hug) * v + 0.031 * abs(pivot)
  lift = mix(
    lift,
    max(0, frame[i + 2] + 0.023) * swing * v * ((guard ? 0.571 : 0.548) - 0.087 * duck),
    use * 0.737,
  )
  toe = mix(toe, clamp(0.46 * frame[i + 3], -0.134, 0.51) * v, use * 0.46 * swing)
  if (guard && !a.event && !fall && l.bearing != null) {
    const amount = 1 - smooth((v - 0.05) / 0.46)
    const rotation = atan2(sin(l.bearing - a.yaw), cos(l.bearing - a.yaw)) * amount
    const ang = clamp(rotation, -1.12, 1.12)
    const free = a.swivel?.index === (s > 0 ? 1 : 0) ? a.swivel.lift : 0
    const ahead = 0.041 * 0.85 * s * (1 - v)
    const u = x * cos(ang) + (z + ahead) * sin(ang)
    z = (z + ahead) * cos(ang) - x * sin(ang) - ahead
    x = u + s * free * 0.021
    lift += 0.046 * free
    toe += 0.166 * free
    plantYaw += clamp(rotation, -0.58, 0.58)
  }
  // Complete the trailing step on release instead of sliding both
  // soles together. Move the lifted foot first, then settle the other.
  if (a.landing && !a.act && !a.caught) {
    const age = a.landing.age
    const lead = s === a.landing.s
    const release = smooth((a.landing.release || 0) / 0.14)
    const u = mix(smooth((age - (lead ? 0.136 : 0.014)) / (lead ? 0.284 : 0.227)), 1, release)
    if (!l.lastSole || l.lastSole.stop !== a.landing) {
      l.stopMark = l.lastSole
    }
    const mark = l.stopMark
    if (mark && u < 1) {
      const dx = mark.x - a.x,
        dz = mark.z - a.z
      const ax = cos(a.yaw) * dx - sin(a.yaw) * dz,
        az = sin(a.yaw) * dx + cos(a.yaw) * dz
      const len = hypot(ax - x, az - z)
      x = mix(ax, x, u)
      z = mix(az, z, u)
      toe = mix(mark.toe, toe, u)
      lift = mix(mark.lift, lift, u) + min(0.038, len * 0.145) * sin(u * PI)
      plantYaw = mix(clamp(atan2(sin(mark.yaw - a.yaw), cos(mark.yaw - a.yaw)), -0.4, 0.4), plantYaw, u)
    }
  }
  if (!a.event && !a.act && !a.caught && !a.fall) {
    l.lastSole = {
      x: a.x + x * cos(a.yaw) + z * sin(a.yaw),
      z: a.z + z * cos(a.yaw) - x * sin(a.yaw),
      lift,
      toe,
      yaw: a.yaw + plantYaw,
      stop: a.landing,
    }
  } else l.lastSole = null
  if (a.scuffle && !a.event && !a.act) {
    const f = max(0, a.scuffle * s)
    lift += 0.117 * f
    z += 0.228 * f - 0.049 * abs(a.scuffle)
    x += 0.094 * f * s
    toe += 0.211 * f
  }
  // A staggered stance takes the weight during the hold. Keep the
  // support leg quiet when the upper body recoils.
  const set = a.brace || 0,
    inside = a.stance === s
  x = mix(x, s * (guard ? 0.168 : inside ? 0.127 : 0.169) + s * lift * 0.38, set)
  z = mix(z, (inside ? 0.178 : -0.197) + (a.scuffle || 0) * s * 0.105, set)
  const kneel = a.kneel || 0
  if (kneel > 0) {
    z = mix(z, inside ? 0.299 : -0.191, kneel)
    x = mix(x, s * (inside ? 0.169 : 0.113), kneel)
    toe = mix(toe, inside ? -0.031 : 0.986, kneel)
  }
  let y = 0.079 + lift + max(0, toe) * 0.118 + max(0, -toe) * 0.061
  // The two actors share floor marks. A foot has a fixed world point
  // and heading while it supports the moving pelvis. Interval boundaries
  // for the travelling boot are different for each of the six clips.
  const e = guard ? (a.mode === 'held' ? a.event : null) : a.act?.kind === 'sweep' ? a.act.g.event : null
  if (e) {
    const h = e.age - e.hit,
      u = e.age - e.entry,
      near = s === e.sign
    const [knee] = e.motion.fall
    const ease = (x, l, r) => smooth((x - l) / (r - l))
    const join = ease(u, guard ? -0.105 : -0.172, guard ? 0.137 : 0.054)
    let hold =
      join *
      (1 -
        ease(h, guard ? (near ? 0.162 : 0.038) : near ? 0.046 : 0.167, guard ? knee + 0.118 : knee + 0.181))
    if (hold > 0) {
      const arc = e.motion.arc
      const shuffle = [0.313, 0.454, 0.478, 0.241, 0.398, 0.366][arc]
      const pivot = [0.047, 0.074, 0.355, -0.087, -0.095, -0.311][arc]
      const moves = guard ? near === ([1, 0, 0, 1, 0, 1][arc] === 1) : near === pivot < 0
      const w = moves ? ease(u, shuffle - 0.153, shuffle + 0.158) : 0
      const lift = sin(w * PI) ** 2
      const left = guard ? (near ? 0.163 : -0.152) : near ? 0.299 : 0.014
      const ahead = guard ? (near ? -0.045 : 0.135) : near ? -0.224 : -0.49
      const yaw = pivot * w
      const mark = e.project(
        e.sign * (left * cos(yaw) + ahead * sin(yaw) + w * (near ? 0.042 : -0.041)),
        e.advance + ahead * cos(yaw) - left * sin(yaw) + w * (guard ? 0.073 : -0.047),
      )
      const dx = (mark.x - a.x) / a.model.root.scale.x,
        dz = (mark.z - a.z) / a.model.root.scale.x
      x = mix(x, cos(a.yaw) * dx - sin(a.yaw) * dz, hold)
      z = mix(z, cos(a.yaw) * dz + sin(a.yaw) * dx, hold)
      y = mix(y, 0.079 + lift * (guard ? 0.074 : 0.049), hold)
      toe = mix(toe, lift * 0.232, hold)
      plantYaw = mix(plantYaw, e.heading - a.yaw + e.sign * (yaw - (guard ? 0 : 0.203)), hold)
    }
  }
  // Keep both ankles above the stone as the knees fold. The knee
  // plane rolls outward while the leg trails the hips.
  const unfold = smooth(fall / 0.94),
    down = smooth((fall - 0.085) / 0.73)
  if (fall > 0) {
    const far = (a.roll || 0) * s > 0
    x = mix(x, s * (far ? 0.364 : 0.211), unfold)
    z = mix(z, far ? -0.618 : -0.801, unfold) - 0.092 * drop
    toe = mix(toe, far ? 0.877 : 1.141, unfold)
    y = mix(y, 0.218 + 0.048 * drop, unfold) + 0.038 * drop
  }
  point.set(x, y, z).sub(root.position).applyQuaternion(Q.copy(root.quaternion).invert()).sub(hip.position)
  const walkBlend = v * use
  temp.set(
    ((guard ? 0.145 : 0.063) + 0.116 * duck * (1 - hug) + 0.88 * frame[i + 4] * walkBlend) * s +
      (0.58 * (a.side || 1) + 0.17 * s) * hug,
    0,
    1,
  )
  if (fall > 0) {
    temp.set(s * (0.155 + 1.02 * down), -0.386 * down, 1 - down)
    temp.applyQuaternion(Q.copy(root.quaternion).invert())
  }
  // Ease into the reach limit in the last third of swing. A hard IK
  // clamp straightens the knee for one frame before the foot settles.
  // Leave the loaded foot and the paired choreography fully constrained.
  if (!e && !fall && step > 1) {
    const d = point.length(),
      soft = 0.826
    if (d > soft) {
      const eased = soft + 0.017 * (1 - Math.exp(-(d - soft) / 0.017))
      point.setLength(mix(d, eased, smooth(transfer / 0.23) * smooth((1 - transfer) / 0.112) * v))
    }
  }
  solve(hip, knee, point, temp, 0.448, 0.401)
  Q.copy(root.quaternion).multiply(hip.quaternion).multiply(knee.quaternion).invert()
  R.setFromEuler(
    new T.Euler(
      toe,
      (guard ? 0.117 : 0.046) * s + plantYaw + hug * ((a.side || 1) * 0.48 + s * 0.12),
      0.007 * s,
    ),
  )
  foot.quaternion.copy(Q.multiply(R))
  l.toe.rotation.x = -max(0, toe) * 0.62
}

// Keep the resting arms on the same floor plane as the boots. Work in
// actor space so the final pose can also be reconstructed from a checkpoint.
export function settleArm(a, l) {
  const { pelvis, spine } = a.model,
    { arm, elbow, hand, s } = l
  const near = (a.roll || 0) * s > 0
  let fall = a.fall,
    land = smooth((fall - 0.03) / 0.389)
  let extend = smooth((fall - (near ? 0.064 : 0.099)) / 0.647)
  const rig = a.model.root
  const rot = rig
    .getWorldQuaternion(new T.Quaternion())
    .invert()
    .multiply(l.clav.getWorldQuaternion(new T.Quaternion()))
  let shoulder = rig.worldToLocal(arm.getWorldPosition(V()))
  let x = s * mix(0.231, near ? -0.113 : -0.087, extend),
    z = mix(0.276, near ? 0.419 : 0.481, extend)
  const e = a.event
  const touchdown = e ? e.age - e.hit - e.motion.fall[1] : 0.32
  const cushion = smooth((fall - 0.18) / 0.26) * (1 - smooth((touchdown + 0.151) / 0.24))
  let y = max(0.083 + 0.124 * cushion, shoulder.y - mix(0.27, 0.418, extend)) + 0.049 * (1 - extend)
  point.set(x, y - shoulder.y, z).applyQuaternion(rot.clone().invert())
  // As the hand meets the ground, turn the elbow away from the torso.
  temp
    .set(s * (0.72 + 0.167 * extend), -0.54 * (1 - extend) + 0.134 * extend, near ? 0.317 : 0.411)
    .applyQuaternion(rot.invert())
  hinge(l, point, temp, land)
  hand.rotation.x = mix(hand.rotation.x, -0.093, land)
  hand.rotation.z = mix(hand.rotation.z, 0.087 * s, land)
}
