import { T, V, PI, cos, sin, abs, min, max, clamp, turn, dist, mix, smooth, hypot, atan2 } from './shapes.js'
import { scene, camera, render, dispose } from './render.js'
import { roomBase, furnish, dirs, burn } from './rooms.js'
import { makeActor, pose } from './actors.js'
import { maze, mapUpdate } from './maze.js'
import { spawn, noise, target, subdue, think, stride } from './stealth.js'
import { move, graph, clear } from './nav.js'
import { launch, flying, fragments, sparks } from './effects.js'
import { isDark, switchWick, updateWick, wickPower, wickRadius, patrolLamp, lanternRadius } from './candle.js'
import { arrest, restrain, gesture, letGo } from './encounters.js'
import { wallStep } from './cover.js'
import { unlock, listen, suspend, sound, acoustic, acousticsStep } from './sound.js'
import { arrive, emerge, settleCell } from './cell.js'
import { install } from './controls.js'
import { pick, feedback, inFrame } from './pointing.js'
import { steer, commit, stop } from './travel.js'
import { framing } from './lens.js'
import { frontispiece } from './title.js'
let controls,
  title,
  portraitTime = 0
const keys = new Set(),
  held = (code) => keys.has(code)
let room,
  p,
  t = 0,
  mode = 'play',
  memory = {},
  entry = null,
  fade = 1,
  elapsed = 0,
  paused = false,
  started = false,
  danger = 0,
  reading = 0,
  book = null,
  last = 0,
  transition,
  resetTime = 0
let cam = V(),
  look = V(),
  shake = 0,
  age = 0,
  history = [],
  pad = {},
  stepLock = false
let series = { mask: 0, last: -1 }
const slot = 'violet.undercroft.4'
const embedded = typeof window !== 'undefined' && window.parent !== window
let bridged = false,
  startingPoint = null

function save() {
  const encoded = JSON.stringify({ memory, entry, series })
  if (bridged) parent.postMessage({ type: 'violet:undercroft-save', value: encoded }, '*')
  else
    try {
      localStorage.setItem(slot, encoded)
    } catch {}
}
function load() {
  try {
    let x = JSON.parse(bridged ? startingPoint : localStorage.getItem(slot))
    if (x?.entry && maze[x.entry.id]) {
      memory = x.memory
      entry = x.entry
      series = x.series || series
    }
  } catch {}
}
function fresh() {
  series = { mask: 0, last: -1 }
  entry = null
  memory = {}
  save()
  enter(0)
  resetTime = 0
}
function progress() {
  memory[room.seed] = {
    bodies: room.guards.map((g) =>
      g.mode === 'down' || (g.mode === 'held' && g.event?.age > g.event?.hit)
        ? [g.x, g.z, g.yaw, g.roll || 0]
        : null,
    ),
    props: room.props.map((o) => (o.gone ? 2 : o.lit ? 1 : 0)),
  }
}
function enter(id, from = -1, lit = true) {
  stop(room)
  if (room) dispose(room.root)
  let a = maze[id],
    saved = memory[id] || {}
  room = roomBase(id, a.w, a.h, a.links, !id)
  let routes = furnish(room, a, saved),
    x = 0,
    z = 0.63,
    yaw = -0.057
  if (from >= 0) {
    let d = dirs[from]
    x = d[0] * (a.w - 0.731)
    z = d[1] * (a.h - 0.731)
    yaw = atan2(-d[0], -d[1])
  }
  p = {
    x,
    z,
    yaw,
    series,
    y: 0,
    side: 1,
    lastSide: 1,
    nx: 0,
    nz: 1,
    hug: 0,
    lit,
    glow: lit ? 1 : 0,
    blow: 0,
    match: 0,
    vx: 0,
    vz: 0,
    gait: 0,
    stride: 0,
    duck: 0,
    model: makeActor(room.root),
    twist: 0,
    grip: 0,
    reach: 0,
    cast: 0,
    cooldown: 0,
  }
  p.model.cloth.bindRoom(room)
  arrive(room, p, !!saved.props || from >= 0)
  listen(p)
  spawn(room, routes, saved, p)
  room.spark = sparks(room)
  p.dark = isDark(room, p)
  p.allowed = lit
  p.lit = lit && p.dark
  p.carry = p.glow = p.lit ? 1 : 0
  p.adjusted = p.lit || room.intro ? 0 : 0.76
  p.smoke = p.adapt = 0
  room.grace = 1.31
  danger = reading = shake = age = 0
  mode = 'play'
  book = null
  entry = { id, from, lit }
  history.push(id)
  save()
  frameCamera(1, true)
}
function change(next, data = null) {
  stop(room)
  transition = data
  mode = next
  elapsed = 0
  if (next === 'crossing') sound('door')
  if (next === 'caught') {
    arrest(room, p, data)
    shake = 0.019
    sound('caught')
    keys.clear()
  }
  if (next === 'escape') {
    sound('bell')
    keys.clear()
    p.yaw = PI
    entry = null
    memory = {}
    save()
  }
}
function shatter(o) {
  o.gone = true
  o.g.visible = false
  fragments(room, o)
  graph(room)
  let pottery = o.type === 'pot'
  sound(pottery ? 'break' : 'wood', o)
  noise(room, o, 9.4, pottery ? 'shards' : 'collapse')
  shake = 0.035
  if (o.light) {
    o.light.power = 0
    o.light.flame.visible = false
    o.light.size = 0
  }
}
function nearby() {
  return room.props
    .filter(
      (o) =>
        !o.gone && !o.lit && ['pot', 'note', 'brazier', 'crate'].includes(o.type) && dist(p, o) < 1.19 + o.rx,
    )
    .sort((a, b) => dist(p, a) - dist(p, b))[0]
}
function action(key) {
  // The wick remains available during a touch approach. Never make a
  // player abandon a selected patrol to hide the light.
  if (key === 'KeyX' && room.order?.guard && mode === 'play' && !p.act) {
    switchWick(p)
    return
  }
  if (['KeyE', 'Space', 'KeyQ', 'KeyX', 'KeyP'].includes(key)) stop(room)
  if (mode === 'read') {
    if (key === 'KeyE' || key === 'Escape' || key === 'Space') {
      mode = 'play'
      sound('hush')
    }
    return
  }
  if (mode === 'finished' && key === 'Enter') {
    fresh()
    fade = 0
    return
  }
  if (mode !== 'play' || reading > 0.16) return
  if (key === 'KeyX') {
    switchWick(p)
    return
  }
  if (p.act) return
  if (key === 'Space' || key === 'KeyE') {
    p.buffer = 0
    let a = target(room, p)
    if (a) {
      subdue(room, p, a)
      return
    }

    let o = nearby()
    if (!o) {
      if (p.dark) {
        switchWick(p)
        return
      }
      p.buffer = 0.199
      return
    }
    if (o.type === 'note') {
      mode = 'read'
      book = o
      sound('hush')
      return
    }
    if (!p.lit && o.type !== 'pot') sound('strike', p)
    p.act = { kind: 'use', o, age: 0, x: p.x, z: p.z, yaw: p.yaw }
  }
  if (key === 'KeyQ' && p.cooldown <= 0) {
    p.act = { kind: 'throw', age: 0 }
    p.cooldown = 0.69
    sound('toss', p)
  }
}
function interact(dt) {
  if (p.act.kind === 'gate') {
    emerge(room, p, dt)
    return
  }
  let a = p.act
  a.age += dt
  let u = a.age
  if (a.kind === 'sweep') {
    for (let st of a.g.event.motion.strokes) if (u >= st.hit && u - dt < st.hit) shake = 0.0068
    return
  }
  if (a.kind === 'throw') {
    p.cast = smooth(u / 0.204) * (1 - smooth((u - 0.231) / 0.26))
    if (!a.hit && u > 0.201) {
      let aim = p.throwYaw ?? p.yaw
      launch(
        room,
        p.x + sin(aim) * 0.27,
        1.35 - 0.216 * p.duck,
        p.z + cos(aim) * 0.27,
        6.41 * sin(aim),
        2.66,
        6.41 * cos(aim),
      )
      a.hit = true
    }
    if (u > 0.503) {
      p.cast = 0
      p.act = null
    }
  } else {
    let o = a.o
    const heading = atan2(o.x - a.x, o.z - a.z)
    const reach = clamp(dist(a, o) - o.rx - 0.39, 0, 0.694)
    const lean = smooth(u / 0.294) * (1 - smooth((u - 0.354) / 0.333))
    const low = o.type === 'pot'
    p.yaw = turn(a.yaw, heading - 0.122, smooth(u / 0.274))
    const strideIn = reach * smooth(u / 0.308)
    const x = p.x,
      z = p.z
    move(room, p, a.x + sin(heading) * strideIn - x, a.z + cos(heading) * strideIn - z, 0.234, true)
    stride(p, hypot(p.x - x, p.z - z), dt)
    p.sink = lean * (low ? 0.223 : 0.112) * (1 - 0.64 * p.duck)
    p.lean = lean * (low ? 0.37 : 0.153)
    p.bend = -lean * 0.115
    p.nod = lean * 0.215
    p.torque = 0.141 * lean
    p.reach = smooth(u / 0.29) * (1 - smooth((u - 0.36) / 0.31))
    if (!a.hit && u > 0.32) {
      if (o.type === 'pot') shatter(o)
      else {
        burn(room, o)
        noise(room, o, 8.6, 'fire')
        sound('ignite', o)
      }
      a.hit = true
    }
    if (u > 0.676) {
      p.sink = p.lean = p.bend = p.nod = p.torque = p.reach = 0
      p.act = null
    }
  }
}
function walk(dt) {
  let x =
    Number(held('KeyD') || held('ArrowRight')) - Number(held('KeyA') || held('ArrowLeft')) + (pad.x || 0)
  let z = Number(held('KeyS') || held('ArrowDown')) - Number(held('KeyW') || held('ArrowUp')) + (pad.z || 0)
  let len = hypot(x, z),
    quiet = held('ShiftLeft') || held('ShiftRight') || held('KeyC') || pad.quiet
  if (len) stop(room)
  if (room.order && !p.act) {
    const input = steer(room, p, dt)
    if (input) {
      x = input.x
      z = input.z
      quiet = quiet || input.quiet
      len = hypot(x, z)
    }
  }
  p.quietIntent = !!quiet
  p.cooldown -= dt
  room.grace -= dt
  updateWick(room, p, dt)
  const adapt = !room.intro && p.dark ? 1 - p.glow * (1 - (p.stow || 0)) : 0
  p.adjusted = mix(p.adjusted, adapt, 1 - Math.exp(-dt * (adapt > p.adjusted ? 1.42 : 5.9)))
  if (p.buffer > 0 && !p.act) {
    p.buffer -= dt
    if (target(room, p) || nearby()) {
      p.buffer = 0
      action('KeyE')
    }
  }
  if (p.act) {
    p.duckV = 0
    p.stalk = (p.stalk || 0) * Math.exp(-dt * 14)
    p.look = (p.look || 0) * Math.exp(-12 * dt)
    if (p.act.kind === 'sweep') {
      let e = p.act.g.event
      e.inputX = x / max(1, len)
      e.inputZ = z / max(1, len)
      p.twist *= Math.exp(-10 * dt)
      interact(dt)
      return
    }
    p.vx = p.vz = 0
    p.gait *= Math.exp(-10 * dt)
    p.twist *= Math.exp(-10 * dt)
    if (p.act.kind !== 'throw') p.hug *= Math.exp(-10 * dt)
    interact(dt)
    return
  }
  let yaw = p.yaw
  ;[x, z] = wallStep(room, p, x, z, dt)
  // Let the torso settle over the supporting foot. The input takes effect
  // before the crouch finishes and the release eases back into walking.
  p.recover = max(0, (p.recover || 0) - dt * (len ? 2.34 : 1))
  let want = quiet ? 1 : max(0.74 * smooth(p.recover / 0.492), 0.77 * p.hug),
    rate = want > p.duck ? 21.7 : 17.1
  let rise = (p.duckV || 0) + rate * (p.duck - want),
    decay = Math.exp(-rate * dt)
  p.duckV = ((p.duckV || 0) - rate * rise * dt) * decay
  p.duck = clamp(want + (p.duck - want + rise * dt) * decay)
  let stalking = 0,
    glance = 0,
    watch = 0
  for (let g of room.guards) {
    if (g.mode === 'down' || g.mode === 'held' || g.mode === 'chase' || !clear(room, p, g, 0, true)) continue
    let dx = g.x - p.x,
      dz = g.z - p.z
    let ahead = (sin(p.yaw) * dx + cos(p.yaw) * dz) / max(0.01, hypot(dx, dz))
    // Her attention can lead a turn. Never look through the stone.
    const attention = smooth((5.2 - hypot(dx, dz)) / 3.7) * smooth((ahead + 0.49) / 0.84)
    if (attention > watch) {
      watch = attention
      glance =
        clamp(atan2(dx * cos(p.yaw) - dz * sin(p.yaw), dx * sin(p.yaw) + dz * cos(p.yaw)), -0.64, 0.64) *
        watch
    }
    stalking = max(stalking, smooth((4.18 - hypot(dx, dz)) / 2.71) * smooth((ahead - 0.04) / 0.68))
  }
  p.stalk = mix(p.stalk || 0, stalking * p.duck * (1 - p.hug), 1 - Math.exp(-8.62 * dt))
  p.attention = mix(p.attention || 0, glance * (1 - p.hug), 1 - Math.exp(-5.6 * dt))
  p.wary = mix(p.wary || 0, watch, 1 - Math.exp(-4 * dt))
  const tread =
    1 -
    p.gait *
      ((0.036 + 0.024 * p.duck) * cos(2 * p.stride - 0.63) +
        0.015 * sin(p.stride + 0.19) +
        0.018 * sin(0.47 * p.stride + 0.82))
  let speed = (mix(1.562, 1.268, p.duck) * tread * (1 - 0.066 * stalking) * (1 - 0.263 * p.hug)) / max(len, 1)
  let v = 1 - Math.exp(-(len ? 10.8 : 14.4) * dt)
  p.vx = mix(p.vx, x * speed, v)
  p.vz = mix(p.vz, z * speed, v)

  p.twist = mix(p.twist, clamp(((p.yaw - yaw) / dt) * 0.079, -1, 1), 1 - Math.exp(-8 * dt))
  let px = p.x,
    pz = p.z
  move(room, p, p.vx * dt, p.vz * dt, 0.234, true)
  for (let g of room.guards) {
    if (g.mode === 'down' || g.mode === 'held') continue
    let d = dist(p, g)
    if (d < 0.466 && d > 0.001)
      move(room, p, (p.x - g.x) * (0.466 / d - 1), (p.z - g.z) * (0.466 / d - 1), 0.234, true)
  }
  if (stride(p, hypot(p.x - px, p.z - pz), dt) && p.duck < 0.45 && p.hug < 0.35) noise(room, p, 1.56, 'foot')
  if (maze[room.seed].final) p.y = clamp((-p.z - room.h + 2.6) * 0.303, 0, 0.87)
  if (abs(p.x) > room.w + 0.233 || abs(p.z) > room.h + 0.233) {
    let d = abs(p.x) > room.w ? (p.x > 0 ? 1 : 3) : p.z > 0 ? 2 : 0
    let id = room.links[d]
    if (id === -2) change('escape')
    else if (id) change('crossing', { id: id === -1 ? 0 : id, from: d ^ 2, lit: p.allowed })
  }
}
function update(dt) {
  if (title) {
    portraitTime += dt
    return
  }
  t += dt
  age += dt
  elapsed += dt
  if (held('KeyR')) {
    resetTime += dt
    if (resetTime > 1.64) {
      keys.delete('KeyR')
      fresh()
      fade = 0
    }
  } else resetTime = 0
  if (mode === 'play') fade = min(1, fade + dt * 3.15)
  reading = mix(reading, mode === 'read' ? 1 : 0, 1 - Math.exp(-dt * 8))
  if (mode === 'crossing' || mode === 'caught') {
    let lost = mode === 'caught',
      d = lost ? 1.59 : 0.32
    fade = 1 - smooth((elapsed - (lost ? 0.68 : 0)) / (lost ? 0.775 : 0.28))
    if (lost) restrain(room, p, transition, elapsed, dt)
    if (elapsed > d) {
      if (!lost) progress()
      let a = lost ? entry : transition
      enter(a.id, a.from, a.lit)
      fade = 0
    }
  } else if (mode === 'escape') {
    let ds = dt * 1.04 * (1 - smooth((elapsed - 6.83) / 1.45))
    p.z -= ds
    p.x *= Math.exp(-dt * 2.1)
    p.y = 0.916
    stride(p, ds, dt)
    p.hidden = elapsed > 0.94
    if (elapsed > 8.42) {
      mode = 'finished'
      sound('bell', null, 0.77)
      p.gait = 0
    }
  } else if (mode === 'play' && started && reading < 0.37) {
    acousticsStep(room, p, dt)
    walk(dt)
    if (mode === 'play') {
      if (!p.act && held('Space') && target(room, p)) action('KeyE')
      for (let g of room.guards) {
        think(room, p, g, dt, t, (guard) => change('caught', guard))
        if (mode === 'caught') break
      }
      flying(room, dt, (a, o) => {
        if (o?.type === 'cage' && !a.bounces) {
          let c = room.hanging.find((q) => q.x === o.x)
          if (c) {
            c.v = 0.37
            sound('chain', c)
            noise(room, c, 10, 'chains')
            return
          }
        }
        if (o && o.type === 'pot' && !o.gone) {
          shatter(o)
          return
        }
        sound('stone', a, 1 / (1 + a.bounces * 1.48))
        if (!a.bounces) noise(room, a, 8.08, 'stone')
      })
      for (let c of room.hanging || []) {
        c.v += (-4.36 * c.tilt - 0.7 * c.v) * dt
        c.tilt += c.v * dt
        if (!c.hit && dist(c, p) < 1.01 && p.duck < 0.5 && p.gait > 0.2) {
          c.v = 0.28 * Math.sign(c.x - p.x || 1)
          c.hit = true
          sound('chain', c, 0.82)
          noise(room, c, 6.5, 'chains')
        }
        if (dist(c, p) > 1.52) c.hit = false
      }
      for (let o of room.props)
        if (o.lit && !o.gone) {
          o.age += dt
          if (o.type === 'crate' && o.age > 5.37) shatter(o)
        }
    }
  }
  danger = mix(
    danger,
    mode === 'escape' || mode === 'finished' ? 0 : room.guards.reduce((v, g) => max(v, g.alert), 0),
    1 - Math.exp(-6 * dt),
  )
  shake *= Math.exp(-5 * dt)
  frameCamera(dt, false)
}
function frameCamera(dt, snap) {
  let zoom = (f, amount = 1) =>
    (360 / PI) * Math.atan(Math.tan((f * PI) / 360) * max(1, (1.33 / camera.aspect) ** amount))
  let a = V(),
    b = V(),
    fov = 41
  if (room.intro) {
    let z = p.z - 0.63,
      k = smooth((z - 0.94) / 1.92),
      x = p.x
    b.set(x * 0.81 - 0.55 * (1 - k), 0.967 - 0.431 * k, 0.38 + z * 0.87)
    a.set(clamp(1.441 + x * 0.53, -1.97, 2.11) * (1 - 0.66 * k), 3.88 + 2.26 * k, 6.53 + z * 0.76)
  } else {
    let mult = room.hall ? (room.w > room.h ? 0.791 : 0.774) : room.quiet ? 0.823 : 0.853
    let ax = clamp(p.x * 0.77, -room.w + 1.36, room.w - 1.36),
      az = p.z * 0.75
    let r = room.seed % 2 ? -0.96 : 1.12
    b.set(ax, 0.62 + p.y, az + 0.13)
    a.set(
      clamp(ax * 0.37 + r * mult * (1 - smooth(abs(ax) / 4)), -room.w + 1.86, room.w - 1.86),
      0.57 + 6.15 * mult + p.y,
      az + 6.62 * mult,
    )
    fov = 43
    // Keep the crouched silhouette large enough to read, with no cut or
    // change in control axes. Cushion the framing during transitions.
    // Bring the candle portrait closer in the unoccupied passages.
    const alone = p.dark && room.guards.length === 0
    const intimate = (p.intimate = mix(p.intimate || 0, alone ? 1 : 0, 1 - Math.exp(-dt * 3.7)))
    // Lower the lens in the empty corridors. Let the wall reliefs and
    // doorways take the upper part of the frame while the floor stays
    // visible ahead of the candle. Keep a wider view for a patrol.
    const gallery = room.hall && !room.guards.length ? 1 : 0
    const wide = smooth((camera.aspect - 0.512) / 0.741)
    const relief = gallery * intimate
    a.y -= 0.404 * wide + intimate * 0.984 + relief * 0.343
    a.x += relief * (r < 0 ? -0.157 : 0.154)
    a.z -= intimate * 0.607 + wide * 0.179
    b.y += intimate * 0.156 + relief * 0.122
    fov -= intimate * 2.32 + 0.493 * wide
    const near = p.duck * (1 - p.hug)
    const close = (p.framing = mix(p.framing || 0, near, 1 - Math.exp(-dt * 5.4)))
    // A small amount of lead gives a turn somewhere to go. Both focus
    // and eye receive the offset so the ground never swings underfoot.
    const lead = Math.min(0.194, 0.115 + close * 0.059) * (1 - p.hug)
    const dx = (p.leadX = mix(p.leadX || 0, p.vx * lead, 1 - Math.exp(-dt * 5.3)))
    const dz = (p.leadZ = mix(p.leadZ || 0, p.vz * lead, 1 - Math.exp(-dt * 5.3)))
    a.y -= close * 0.09
    b.y -= close * 0.09
    a.x += dx * 0.67
    b.x += dx
    a.z += dz * 0.73
    b.z += dz
    if (p.hug > 0.001 && mode !== 'escape' && mode !== 'finished') {
      let focus = smooth(p.hug) * 0.415
      a.lerp(V(clamp(p.x * 0.54 + p.nx * 1.52, -room.w + 0.51, room.w - 0.51), 3.96 + p.y, p.z + 5.07), focus)
      b.lerp(V(p.x + 0.98 * p.nx, 0.75 + p.y, p.z + 0.5 * p.nz), focus)
    }
    // The handset bezel crowds the sides of a portrait shot. Give the
    // selected patrol some leading room, then carry that drift into the hold.
    if (room.order?.guard || p.panX || p.panZ) {
      const g = room.order?.guard
      const weight = g ? smooth(room.order.time / 0.38) * smooth((1.25 - camera.aspect) / 0.7) : 0
      const rate = 1 - Math.exp(-dt * (g ? 8.8 : 6.3))
      const track = (prev, goal) => {
        const value = mix(prev || 0, goal, rate)
        return abs(value) > 0.0004 ? value : 0
      }
      p.panX = track(p.panX, g ? clamp((g.x - p.x) * 0.39, -0.88, 0.88) * weight : 0)
      p.panZ = track(p.panZ, g ? clamp((g.z - p.z) * 0.27, -0.55, 0.72) * weight : 0)
      b.x += p.panX
      b.z += p.panZ
      a.x += p.panX * 0.56
      a.z += p.panZ * 0.72
    }
  }
  if (mode === 'play') framing(room, p, a, b)
  if (mode === 'escape' || mode === 'finished') {
    const rise = smooth(elapsed / 4.2)
    a.y += 0.36 * rise
    b.y += 0.72 * rise
  }
  if (book && reading > 0.001) {
    const q = book.book.getWorldQuaternion(new T.Quaternion()),
      at = book.book.getWorldPosition(V()),
      v = smooth(reading)
    a.lerp(V(0, 0, 1.53).applyQuaternion(q).add(at), v)
    b.lerp(at, v)
  }
  let factor = snap ? 1 : 1 - Math.exp(-dt * 8.4)
  cam.lerp(a, factor)
  look.lerp(b, factor)
  camera.position.copy(cam)
  camera.position.x += shake * sin(t * 43)
  camera.position.y += shake * cos(t * 57)
  camera.userData.focus =
    reading > 0.001 || mode === 'escape' || mode === 'finished' ? 0 : cam.distanceTo(look)
  camera.lookAt(look)
  camera.fov = mix(camera.fov, zoom(fov, reading > 0.12 ? 0.98 : 0.55), snap ? 1 : 1 - Math.exp(-dt * 14))
  camera.updateProjectionMatrix()
}
function draw() {
  if (title) {
    title.draw(portraitTime)
    portraitTime = 0
    controls.update({ p, room, mode: 'title', age, paused: false })
    return
  }
  p.model.root.visible = reading < 0.88
  let sources = room.lights,
    feet = [[p.x, 8, p.z]]
  for (let g of room.guards) {
    pose(g, t)
    feet.push([g.x, 4.37, g.z])
    if (g.fall > 0.35) feet.push([g.x + 0.7 * sin(g.yaw), 4.1, g.z + 0.7 * cos(g.yaw)])
  }
  for (let o of room.obstacles)
    if (!o.gone && feet.length < 12) feet.push([o.x, 1 / (o.rx * o.rx + 0.11), o.z])
  pose(p, t)
  settleCell(room, p, t)
  gesture(p, room, elapsed, t)
  let lights = sources.map((s, i) => {
    if (s.steady) return s
    let flick = 1 + 0.054 * sin(t * 8.75 + i * 7) + 0.036 * cos(t * 15 + i) + 0.045 * sin(3.13 * t + 0.6 * i)
    return {
      ...s,
      power: s.power * flick,
      x: s.x + 0.019 * sin(t * 7 + i),
      y: s.y + 0.034 * sin(t * 6.8 + i),
    }
  })
  if (mode === 'escape' || mode === 'finished')
    for (let l of lights) l.power *= 1 - 0.96 * smooth(elapsed / 0.92)
  let torch = {
    ...p.light,
    power:
      wickPower(p) *
      (1 + (p.lit ? 1.13 * sin(PI * clamp(p.match / 0.366)) ** 4 : 0)) *
      (0.962 + 0.067 * sin(t * 23) + 0.054 * cos(t * 11) + 0.041 * sin(t * 4.7)),
    color: [1, 0.627, 0.339],
    radius: wickRadius,
  }
  for (let g of room.guards)
    if (g.lantern && !g.lostLamp && g.light && g.mode !== 'down' && g.mode !== 'held') {
      const light = patrolLamp(g)
      if (light) lights.push({ ...light, power: light.power * (1 + 0.052 * sin(17 * t + g.id)) })
    }
  for (let g of room.guards)
    if (g.event) {
      const before = lights.length
      letGo(room, g, g.event.age, lights)
      if (lights.length > before) lights[before].radius = lanternRadius
    }
  const weight = (l) => l.power / (1 + 0.28 * dist(l, p))
  lights.sort((a, b) => weight(b) - weight(a))
  if (!lights.length) lights.push({ x: 0, y: 1, z: 0, power: 0, color: [0, 0, 0] })
  lights.splice(1, 0, torch)
  for (let c of room.hanging || []) c.root.rotation.z = c.tilt + 0.009 * sin(t * 1.55 + c.x)
  room.spark(t)
  mapUpdate(room, p, memory, t)
  let end = mode === 'escape' || mode === 'finished'
  feedback(room)
  render(
    t,
    lights,
    feet,
    fade,
    end ? 0 : 1 - reading,
    danger,
    maze[room.seed].final ? 1 : 0,
    room.intro ? 1 : 0,
    p.adjusted,
  )
  acoustic(room, p, danger, end ? 1 : 0)
  controls?.update({
    p,
    room,
    mode,
    camera,
    age,
    paused,
    obj: nearby(),
    guard: target(room, p),
    guardInView: inFrame(room),
  })
}
function dismiss() {
  if (title) {
    title.close()
    title = null
    room.root.visible = true
    frameCamera(1, true)
    fade = 0
  }
}
function notify() {
  dismiss()
  started = true
  paused = false
  unlock()
}
function toggle() {
  if (document.fullscreenElement) document.exitFullscreen?.()
  else document.documentElement.requestFullscreen?.().catch(() => {})
}
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey) return
  if (embedded && e.code === 'Escape' && mode !== 'read') {
    e.preventDefault()
    parent.postMessage('violet:undercroft-exit', '*')
    return
  }
  if (!e.repeat) {
    if (e.code === 'KeyF') {
      toggle()
      return
    }
    if (e.code === 'KeyP' && !title) {
      paused = !paused
      if (paused) {
        stop(room)
        suspend()
        keys.clear()
        controls.update({ p, room, mode, age, paused })
      } else notify()
      return
    }
    notify()
    keys.add(e.code)
    action(e.code)
  }
  if (e.code !== 'Escape') e.preventDefault()
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
controls = install({
  wake: notify,
  perform: action,
  state: () => ({ mode: title ? 'title' : mode, paused }),
  pick: (x, y) => pick(room, p, x, y, document.querySelector('canvas').getBoundingClientRect()),
  commit: (r) => mode === 'play' && !paused && commit(room, p, r),
  stop: () => stop(room),
})
window.addEventListener('blur', () => {
  keys.clear()
  if (started) {
    paused = true
    suspend()
    controls.update({ p, room, mode, age, paused })
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    paused = true
    suspend()
    keys.clear()
  } else if (title) paused = false
})
function gamepad() {
  let g = navigator.getGamepads?.()[0]
  if (!g) {
    pad = {}
    return
  }
  let ax = g.axes[0],
    az = g.axes[1],
    active = g.buttons.some((o) => o.pressed) || hypot(ax, az) > 0.22
  if (active) {
    controls.pad()
    if (!started) notify()
  }
  pad.x = abs(ax) > 0.19 ? ax : 0
  pad.z = abs(az) > 0.19 ? az : 0
  pad.quiet = g.buttons[4]?.pressed
  for (let [i, k] of [
    [0, 'KeyE'],
    [2, 'Space'],
    [1, 'KeyQ'],
    [3, 'KeyX'],
    [9, 'Enter'],
  ]) {
    let down = g.buttons[i]?.pressed
    if (down && !pad[k]) {
      if (paused) notify()
      action(k)
    }
    pad[k] = down
  }
}
const test = new URLSearchParams(location.search).has('test')
function real(ms) {
  if (!stepLock) {
    gamepad()
    if (!paused) {
      let d = clamp((ms - last) / 1000, 0, 0.085)
      while (d > 0.00001) {
        update(min(d, 1 / 60))
        d -= 1 / 60
      }
      draw()
    }
  }
  last = ms
  requestAnimationFrame(real)
}
window.advanceTime = (ms) => {
  stepLock = true
  for (let n = ms / 1000; n > 0.00001; n -= 1 / 60) update(min(n, 1 / 60))
  draw()
}
const status = () => ({
  mode: title ? 'title' : mode,
  paused,
  started,
  room: room.seed,
  clock: t,
  order: room.order ? { guard: room.order.guard?.id, goal: room.order.goal, door: room.order.door } : null,
  cue: p.echo?.name,
  ambience: p.environment?.name,
  visited: Object.keys(memory).length,
  axes: '+x east/right, +z south/toward camera, yaw 0 south',
  halfWidth: room.w,
  halfDepth: room.h,
  doors: room.links.map((l, i) => (l ? ['N', 'E', 'S', 'W'][i] : null)).filter(Boolean),
  player: {
    x: p.x,
    z: p.z,
    yaw: p.yaw,
    crouch: p.duck,
    wall: p.hug,
    candle: p.lit,
    glow: p.glow,
    dark: p.dark,
    carry: p.carry,
    action: p.act?.kind,
    variation: p.act?.g?.event?.motion.name,
    canSilence: target(room, p)?.id,
    interact: nearby()?.type,
  },
  guards: room.guards.map((g) => ({
    x: g.x,
    z: g.z,
    yaw: g.yaw,
    type: g.heavy ? 'knight' : 'watchman',
    lantern: g.lantern,
    mode: g.mode,
    notice: g.alert,
    reason: g.reason,
  })),
  objects: room.props.filter((o) => !o.gone).map((o) => [o.type, o.x, o.z, o.lit || false]),
  debris: room.fx.length,
})
window.render_game_to_text = () =>
  JSON.stringify(status(), (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v))
if (test)
  window.laboratory = {
    enter(...args) {
      dismiss()
      enter(...args)
    },
    get title() {
      return title
    },
    maze,
    keys,
    status,
    draw,
    update,
    action,
    get room() {
      return room
    },
    get p() {
      return p
    },
    step() {
      stepLock = true
    },
    get camera() {
      return camera
    },
    notify,
  }
function boot() {
  if (room) return
  load()
  enter(entry?.id || 0, entry?.from ?? -1, entry?.lit ?? true)
  room.root.visible = false
  title = frontispiece()
  draw()
  requestAnimationFrame(real)
  if (embedded) parent.postMessage('violet:undercroft-ready', '*')
}
if (embedded && window.origin === 'null') {
  const receive = (e) => {
    if (e.source !== parent || e.data?.type !== 'violet:undercroft-load' || room) return
    window.removeEventListener('message', receive)
    startingPoint = e.data.value
    bridged = true
    boot()
  }
  window.addEventListener('message', receive)
  parent.postMessage('violet:undercroft-boot', '*')
  setTimeout(boot, 750)
} else boot()
