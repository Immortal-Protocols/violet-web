import {
  T,
  Build,
  scene,
  group,
  uni,
  sin,
  cos,
  atan2,
  abs,
  clamp,
  damp,
  exp,
  min,
  max,
  PI,
  hypot,
  wrap,
  rng,
} from './core.js'
import { pyro } from './pyro.js'
import { vehicleFire } from './embers.js'
import { strobes, flame } from './strobes.js'
import { fireTrail } from './firebrand.js'
import { burst, smoke, simulateFX } from './effects.js'
import { buckle, shearWheel, stepScrap } from './scrap.js'
import { trailer } from './fleet.js'
import { surface } from './sand.js'
import { volley, replySound, ping, bodyHit, wreckSound, contactSound, movement } from './audio.js'

// Minimum translation axis of the two oriented hulls. Test the hub
// extensions separately so that brushing the sides doesn't snag a bumper.
export function overlap(a, b) {
  const x = b.x - a.x,
    z = b.z - a.z
  if (abs(x) > a.L + b.L + 1.8 || abs(z) > a.L + b.L + 1.8) return
  const ca = cos(a.a),
    sa = sin(a.a),
    cb = cos(b.a),
    sb = sin(b.a)
  const f = abs(ca * cb + sa * sb),
    g = abs(ca * sb - sa * cb)
  const w = a.W + a.spike * 0.67,
    v = b.W + b.spike * 0.67
  let depth = 100,
    nx = 0,
    nz = 0
  function axis(u, t, r) {
    const d = u * x + t * z,
      pen = r - abs(d)
    if (pen <= 0) return false
    if (pen < depth) {
      depth = pen
      nx = d < 0 ? -u : u
      nz = d < 0 ? -t : t
    }
    return true
  }
  if (
    !axis(ca, sa, w + v * f + b.L * g) ||
    !axis(sa, -ca, a.L + b.L * f + v * g) ||
    !axis(cb, sb, v + w * f + a.L * g) ||
    !axis(sb, -cb, b.L + a.L * f + w * g)
  )
    return
  const side = abs(nx * ca + nz * sa) > 0.71 && abs(nx * cb + nz * sb) > 0.67
  // Intersect support intervals on the tangent. Their midpoint gives the
  // moment arm of this contact, including long, articulated trailers.
  const tx = -nz,
    tz = nx
  const extent = (u, t, c, s, W, L) => abs(u * c + t * s) * W + abs(u * s - t * c) * L
  const aw = extent(tx, tz, ca, sa, w, a.L),
    bw = extent(tx, tz, cb, sb, v, b.L)
  const t = x * tx + z * tz
  const offset = (max(-aw, t - bw) + min(aw, t + bw)) * 0.5
  const along = extent(nx, nz, ca, sa, w, a.L) - depth * 0.5
  return { nx, nz, depth, side, x: a.x + nx * along + tx * offset, z: a.z + nz * along + tz * offset }
}
export function clash(h, pack) {
  const fire = vehicleFire(h, pack),
    fx = pyro(h),
    strobe = strobes(h),
    arc = fireTrail(h),
    returnFlash = flame(scene, 0)
  let tracer = new Build().tube([0, 0, 0], [0, 0, -1], 0.034, 0.012, 0xffc249, 40, 5).done(scene)
  tracer.layers.set(3)
  const origin = new T.Vector3(),
    target = new T.Vector3()
  let stats, s, rand, riposte, shake
  function reset(info) {
    stats = info
    rand = rng(28874)
    shake = 0
    s = {
      count: 0,
      hitId: 0,
      lock: null,
      flight: null,
      delay: 1.36,
      reply: 2.64,
      aim: new T.Vector3(),
      remaining: 14,
      cycle: 0,
      alternate: false,
    }
    riposte = null
    fx.reset()
    fire.reset()
    strobe.reset()
    simulateFX(0.001, true)
    stepScrap(0, h, true)
    returnFlash.visible = tracer.visible = false
  }
  function damage(c, amount, x, y, z, side, ram = false, body = c, direct = false) {
    if (c.dead) return
    const prev = c.stage
    c.scars += amount
    let down = c.scars >= c.limit
    c.stage = c.scars >= c.limit * 0.63 ? 2 : c.scars >= c.limit * 0.27 ? 1 : 0
    if (down || c.stage !== prev || (ram && amount > 2.7)) {
      const severity = down ? 1 : clamp(amount / 11, 0.25, 0.84)
      buckle(body, x, y, z, severity, down ? 4 : c.stage !== prev ? 2 : amount > 6 ? 1 : 0, stats)
      if (!down && ram && c.stage === 2 && amount > 6 && !c.hubLoss && !c.bike)
        shearWheel(c, side * c.W, -c.L * 0.4, stats)
    }
    fire.contact(c, x, y, z, down)
    if (!ram) {
      s.mark = { car: c, dx: 0, dz: 0, down, hp: clamp(1 - c.scars / c.limit) }
      s.hitId++
      stats.hits++
      ping(s.hitId, side, down)
    }
    if (amount > 3) {
      burst(x, y, z, 12, c.dx * 0.66, c.dz * 0.66)
      c.stun = 0.28
      c.bounce = 0.172
      if (!ram) fx.erupt(x, y, z, c.dx, c.dz, 0.47)
    }
    if (!down) return
    if (ram && direct) stats.ramKills++
    stats.wrecks++
    c.dead = 3.6
    c.rebound = 0.088
    c.touched = new Set()
    const sign = side < 0 ? 1 : -1
    const slam = clamp(amount / 14)
    c.spin = c.yawRate * 0.76 + (sign * (1.17 + rand() * 2.27 + slam * 2.49)) / Math.sqrt(c.mass)
    c.roll = c.trailer || c.mass > 2.61 ? 0 : sign * (ram || rand() > 0.28 ? 1 : 0)
    c.angular = c.roll * (4.86 + rand() * 1.77 + 2.86 * slam)
    if (c.roll) stats.flips++
    c.lift = 0
    c.rise = (2.15 + 4.91 * slam + rand() * 1.56) / Math.sqrt(c.mass)
    c.bank = 0
    c.landed = 0
    c.dx += cos(h.a) * side * 2.4
    c.dz += sin(h.a) * side * 2.4
    c.boom = 0.095 + rand() * 0.216
    shearWheel(c, -side * c.W, -c.L * 0.52, stats)
    wreckSound(c, side)
  }
  function collide(a, b, dt) {
    const A = a.owner || a,
      B = b.owner || b
    if (A === B || A.dead || B.dead) return 0
    let hit = overlap(a, b)
    if (!hit) return 0
    const { nx, nz, depth, side } = hit
    const rider = A.player
    const massA = A.mass * (rider ? 1.49 + 0.61 * A.boost : 1)
    const massB = B.mass * (B.order === 3 ? 2.6 : 1)
    const ra = (hit.z - a.z) * nx - (hit.x - a.x) * nz,
      rb = (hit.z - b.z) * nx - (hit.x - b.x) * nz
    const ia = 2.62 / (massA * (a.W * a.W + a.L * a.L)),
      ib = 2.62 / (massB * (b.W * b.W + b.L * b.L))
    const weightA = 1 / massA,
      weightB = 1 / massB,
      inv = weightA + weightB
    const normal = inv + 0.42 * (ra * ra * ia + rb * rb * ib)
    const dx = A.dx - B.dx,
      dz = A.dz - B.dz
    const approach = dx * nx + dz * nz
    const along = dx * nz - dz * nx,
      friction = abs(along)
    const correction = clamp((depth - 0.002) * 0.76, 0, 0.237) / inv
    A.x -= nx * correction * weightA
    A.z -= nz * correction * weightA
    B.x += nx * correction * weightB
    B.z += nz * correction * weightB
    if (a.owner) {
      a.x -= nx * correction * weightA
      a.z -= nz * correction * weightA
    }
    if (b.owner) {
      b.x += nx * correction * weightB
      b.z += nz * correction * weightB
    }
    const grind = side && friction > 2.1
    contactSound(a, b, nx, nz, approach, friction, side, depth)
    const fresh = B.hurt <= 0 && (approach > 1.26 || grind || depth > 0.11)
    const restitution = approach < 1.5 ? 0 : side ? 0.23 : 0.113
    let force = (max(0, approach) * (1 + restitution)) / normal
    const drag = clamp(along / inv, -force * 0.181, force * 0.181)
    const severity = clamp(0.08 + max(0, approach) * 0.084 + friction * (side ? 0.037 : 0.009))
    const { x, z } = hit
    const y = max(0.12, (a.y + b.y) * 0.5 + 0.76)
    const lr = Math.sign(nx * cos(A.a) + nz * sin(A.a)) || 1
    if (fresh && rider) {
      stats.collisions++
      if (side) stats.scrapes++
      B.hurt = 0.282
      B.stun = 0.18 + 0.394 * severity
      A.bounce = severity * 0.117
      B.bounce = severity * 0.267
      A.impactRoll = -lr * severity * 0.068
      B.impactRoll = lr * severity * 0.195
      shake = max(shake, 0.34 * severity)
      burst(x, y, z, Math.round(6 + 22 * severity), A.dx * 0.71, A.dz * 0.71)
      const thorns = 1 + a.spike + (A.id === 'rock' ? 0.78 : 0)
      const damageScale = clamp(Math.sqrt(A.mass / B.mass), 0.76, 1.71)
      const amount = (0.86 + severity * 6.73) * (side ? thorns : 1) * damageScale * (1 + 0.87 * A.boost)
      if (severity > 0.46) buckle(a, x, y, z, severity * 0.31, 0, stats)
      const push = (side ? 1.4 + severity * 2.95 : severity * 0.93) * (1 + 0.68 * A.boost)
      if (B.order !== 3) force += push / inv
      if (a.owner) A.tow += lr * 0.051
      damage(B, amount, x, y, z, lr, true, b, true)
    } else if (!rider && fresh && approach > 6.5) {
      B.hurt = 0.31
      B.stun = 0.24
      burst(x, y, z, 12, A.dx * 0.54, A.dz * 0.54)
      const amount = min(10, approach * 0.51)
      damage(B, amount, x, y, z, lr, true, b)
      if (A.hurt <= 0) {
        A.hurt = 0.33
        damage(A, amount * 0.72, x, y, z, -lr, true, a)
      }
    }
    const fx = nx * force + nz * drag,
      fz = nz * force - nx * drag
    A.dx -= fx * weightA
    A.dz -= fz * weightA
    B.dx += fx * weightB
    B.dz += fz * weightB
    // A glancing blow rotates the struck end away from the contact.
    A.yawRate = clamp(A.yawRate + ra * force * ia * (rider ? 0.17 : 0.64), -2.85, 2.85)
    B.yawRate = clamp(B.yawRate - rb * force * ib * 0.73, -4.76, 4.76)
    if (B.dead) B.spin += B.yawRate * 0.87
    return rider && nx * sin(A.a) - nz * cos(A.a) > 0.21 ? 1 : 0
  }
  // Sliding wrecks are light, movable obstacles. A collision can carry
  // through the pack, but no wreck can repeatedly score the same contact.
  function carom(c, bodies, dt) {
    c.rebound -= dt
    if (c.rebound > 0 || c.lift > 2.21 || c.dead < 0.06) return
    for (let a of bodies) {
      const live = a.owner || a
      if (live.dead || live === c || c.touched.has(live.rank)) continue
      const q = overlap(a, c)
      if (!q || q.depth < 0.074) continue
      const dx = live.dx - c.dx,
        dz = live.dz - c.dz
      const approach = dx * q.nx + dz * q.nz
      if (approach < 4.81) continue
      c.touched.add(live.rank)
      const side = Math.sign(q.nx * cos(a.a) + q.nz * sin(a.a)) || 1
      const force = min(19, approach) * 0.81
      const share = c.mass / (c.mass + live.mass * (live.order ? 8.75 : live.player ? 5.26 : 1.96))
      live.dx -= q.nx * force * share
      live.dz -= q.nz * force * share
      c.dx += force * ((1 - share) * q.nx - side * 0.36 * q.nz)
      c.dz += force * ((1 - share) * q.nz + side * 0.36 * q.nx)
      c.spin += side * 1.36
      c.rise = max(c.rise, 1.38)
      c.rebound = 0.12
      stats.rebounds++
      burst(q.x, a.y + 0.48, q.z, 14, live.dx * 0.48, live.dz * 0.48)
      if (live.player) {
        bodyHit(side * 0.78)
        shake = max(shake, 0.24)
        live.impactRoll = -side * 0.065
      } else {
        live.stun = live.order ? 0.03 : 0.229
        live.yawRate += side * (live.order ? 0.22 : 1.17)
        damage(live, min(9, force * (live.order ? 0.115 : 0.45)), q.x, a.y + 0.748, q.z, -side, true, a)
      }
      return
    }
  }
  function tumble(c, dt) {
    const age = 3.6 - c.dead
    c.dead = max(0.00001, c.dead - dt)
    c.a += c.spin * dt
    c.bank += c.angular * dt
    const height = min(c.height, 3.13),
      top = height * 0.56
    // Support height of a rotated rectangular shell over the terrain.
    const floor = c.W * abs(sin(c.bank)) + top * (abs(cos(c.bank)) - cos(c.bank))
    c.rise -= 17.7 * dt
    c.lift += c.rise * dt
    if (c.lift < floor) {
      const energy = max(0, -c.rise)
      c.lift = floor
      if (energy > 3.5 && c.landed < 3) {
        c.landed++
        burst(c.x, c.y + 0.27, c.z, 13, c.dx, c.dz)
        smoke(c.x, c.y + 0.33, c.z, c.dx, c.dz)
        if (hypot(h.x - c.x, h.z - c.z) < 17) bodyHit(clamp((c.x - h.x) / 7, -0.86, 0.86))
        if (c.landed === 1) buckle(c, c.x, c.y + height, c.z, 0.57, 2, stats)
        c.angular *= 0.73
      }
      c.rise = energy > 2.16 ? energy * 0.29 : 0
      c.angular *= exp(-dt * 2.38)
      if (age > 0.76 && abs(c.angular) < 3.1) c.angular += dt * (Math.round(c.bank / PI) * PI - c.bank) * 22
    }
    c.spin *= exp(-dt * (c.lift > floor + 0.1 ? 0.55 : 1.85))
    const drag = exp(-dt * (c.lift > floor + 0.1 ? 0.29 : 1.42))
    c.dx *= drag
    c.dz *= drag
    c.v = hypot(c.dx, c.dz)
    c.traveled += dt * c.v
    c.x += c.dx * dt
    c.z += c.dz * dt
    trailer(c, dt)
    surface(c)
    if (c.rear) surface(c.rear)
    c.y += c.lift
    if (c.boom > 0 && (c.boom -= dt) <= 0) {
      fx.erupt(c.x, c.y + c.height * 0.39, c.z, c.dx, c.dz, min(1.54, c.mass))
      burst(c.x, c.y + 1.14, c.z, 23, c.dx, c.dz)
    }
  }
  function step(dt, time) {
    shake *= exp(-13 * dt)
    let best = null,
      range = 27,
      close = 1e4
    for (let c of pack) {
      if (c.dead) continue
      const dx = c.x - h.x,
        dz = c.z - h.z,
        d = hypot(dx, dz)
      close = min(close, d)
      const front = dx * sin(h.a) - dz * cos(h.a)
      // Let the convoy reach the visible flanks before the rider responds.
      const merit = d + (c.left ? 24 : 0) + (front < -9 ? 26 : 0) - (s.lock === c ? 4 : 0)
      if (front < -11 || d > 23 || (c.order === 1 && front < 0)) continue
      if (merit < range) {
        best = c
        range = merit
      }
      c.aim += clamp(wrap(atan2(-dx, dz) - c.a - c.aim), -dt * 4, dt * 4)
      c.pitch = atan2(h.height * 0.73 - c.seat[1] - 0.4, d)
    }
    s.delay -= dt
    s.reply -= dt
    if (s.flight && (s.flight.after -= dt) <= 0) {
      const { c, alternate } = s.flight
      if (!c.dead && pack.includes(c))
        damage(
          c,
          alternate ? 9 : 1.38,
          c.x,
          c.y + c.height * 0.68,
          c.z,
          clamp(((c.x - h.x) * cos(h.a) + (c.z - h.z) * sin(h.a)) / 6, -1, 1),
        )
      s.flight = null
    }
    if (riposte) {
      const r = riposte
      r.elapsed += dt
      if (r.elapsed >= 0.226) {
        riposte = null
        if (!r.c.dead && hypot(h.x - r.x, h.z - r.z) < h.W + 1) {
          burst(r.x, h.y + h.height * 0.68, r.z, 9, h.dx * 0.73, h.dz * 0.73)
          bodyHit(r.side)
          shake = max(shake, 0.15)
          stats.received++
          h.dx *= 0.943
          h.dz *= 0.943
        }
      }
    }
    s.lock = best
    if (best) {
      const dx = best.x - h.x,
        dz = best.z - h.z,
        d = hypot(dx, dz)
      const side = clamp((dx * cos(h.a) + dz * sin(h.a)) / 7, -1, 1)
      const turn = wrap(atan2(dx, -dz) - h.a - h.aim)
      h.aim += clamp(turn, -dt * 5.93, dt * 5.93)
      h.pitch = atan2(best.y + best.height * 0.7 - h.y - h.seat[1] - 0.431, max(d, 1.2))
      if (s.reply < 0 && d < 22 && !best.stun) {
        s.reply = 1.89 + rand() * 0.71 - stats.stars * 0.194
        best.kick = 1
        replySound(side, best, d)
        riposte = {
          c: best,
          x: h.x + h.dx * 0.226 + 2.7 * (rand() - 0.5),
          z: h.z + h.dz * 0.226 + 2 * (rand() - 0.5),
          side,
          elapsed: 0,
        }
      }
      if (!s.flight && s.delay < 0 && abs(turn) < 0.31) {
        if (!s.remaining) {
          s.cycle++
          h.alt = s.cycle % 3 === 2
          s.remaining = h.alt ? 3 : 14
          movement(h.alt ? 2 : 1)
          s.delay = h.alt ? 0.62 : 0.48
        } else {
          s.alternate = h.alt
          s.remaining--
          s.count++
          stats.shots++
          s.delay = h.alt ? 0.777 : 0.088 + rand() * 0.022
          if (!s.remaining) s.delay += 0.36
          const span = h.alt ? 0.155 + d * 0.008 : 0.021 + d * 0.00115
          s.flight = { c: best, dx: 0, dz: 0, after: span, span, alternate: h.alt, contact: true }
          h.kick = h.alt ? 1 : 0.65
          s.aim.set(best.x, best.y + best.height * 0.69, best.z)
          volley(side * 0.61, h.alt, s.cycle, s.remaining === (h.alt ? 2 : 13))
        }
      }
    }
    fx.step(dt)
    fire.step(dt, stats)
    simulateFX(dt)
    stepScrap(dt, h)
    return close
  }
  function draw(dt, active) {
    strobe.draw(dt, active ? s : null)
    arc(active ? s.flight : null)
    returnFlash.visible = tracer.visible = false
    uni.reply.value.w = 0
    if (active && riposte && !riposte.c.dead) {
      const { c, x, z, elapsed } = riposte
      c.rider.tip.getWorldPosition(origin)
      target.set(x, h.y + h.height * 0.7, z)
      tracer.visible = true
      tracer.position.copy(origin).lerp(target, elapsed / 0.226)
      tracer.lookAt(origin)
      tracer.scale.z = 1.138
      if (elapsed < 0.108) {
        returnFlash.visible = true
        returnFlash.position.copy(origin)
        returnFlash.lookAt(origin.clone().multiplyScalar(2).sub(target))
        returnFlash.scale.setScalar(1.66 * (1 - elapsed / 0.111))
        uni.reply.value.set(origin.x, origin.y, origin.z, 2.1 * (1 - elapsed / 0.11))
      }
    }
    fx.draw()
    fire.draw()
    return shake
  }
  return { draw, step, reset, tumble, collide, carom }
}
