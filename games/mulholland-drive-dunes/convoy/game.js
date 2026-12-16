import {
  T,
  group,
  setup,
  scene,
  camera,
  uni,
  mobile,
  sin,
  cos,
  atan2,
  hypot,
  min,
  max,
  mix,
  damp,
  clamp,
  rng,
  wrap,
  PI,
  abs,
  exp,
  round,
  floor,
} from './core.js'
import { vehicle, release, lineup, pose, trailer } from './fleet.js'
import { surface, sand, level, focus } from './sand.js'
import { clash } from './clash.js'
import { plume } from './windtrail.js'
import { musicReady, audioInfo, audioStart, audioUpdate, audioStop, upgrade, horn } from './audio.js'
const $ = (id) => document.getElementById(id),
  canvas = document.querySelector('canvas'),
  draw = setup(canvas)
const args = new URLSearchParams(location.search),
  inPhone = parent !== window && args.get('phone') === '1'
const notifyHost = (data) => {
  if (inPhone) parent.postMessage(data, '*')
}
const goal = 1800,
  desert = sand(),
  dust = plume(),
  police = [],
  slot = group(),
  icons = []
let hero,
  idx = max(
    0,
    lineup.findIndex(([id]) => args.get('vehicle') === id),
  ),
  night = args.has('night')
let mode = 'load',
  time = 0,
  t = 0,
  distance = 0,
  stats,
  drive,
  steer,
  speed,
  camA,
  rand,
  stopped,
  hit,
  heat,
  age,
  deploy,
  serial,
  next,
  crash = false
let hazard, breakAt, gap, sideStep, charge, boost, cooldown, swing, horizon, elevation, driveKick
const heavyPack = ['mack', 'blitz', 'digger', 'rhino', 'doof', 'carrier']
let input = null,
  key = 0,
  pressed = 0,
  dir = 0,
  lockTime = 0,
  finishTime = 0,
  best = 0
const ramp = (a, b, x) => {
  let y = clamp((x - a) / (b - a))
  return y * y * (3 - 2 * y)
}
// The light and sound emitters persist when the player switches vehicles.
const player = { rider: { tip: slot } }
for (const name of [
  'x',
  'y',
  'z',
  'dx',
  'dz',
  'a',
  'v',
  'W',
  'height',
  'seat',
  'pitch',
  'aim',
  'alt',
  'kick',
]) {
  Object.defineProperty(player, name, {
    get: () => hero[name],
    set: (value) => {
      hero[name] = value
    },
  })
}
const combat = clash(player, police)
for (let j = 0; j < 5; j++) {
  let e = document.createElement('span')
  e.textContent = String.fromCharCode(0xe000 + j)
  icons.push(e)
  $('wanted').append(e)
}
try {
  best = Number(localStorage.getItem('dunes.convoy.distance')) || 0
} catch {}
const pool = [
  'peace',
  'pole',
  'fdk',
  'big',
  'scout',
  'nux',
  'razor',
  'eater',
  'pursuit',
  'blitz',
  'plough',
  'doof',
  'frank',
  'buick',
  'prince',
  'rock',
  'fire4',
  'med',
  'jerry',
  'elvis',
  'giga',
  'bones',
  'claw',
  'carrier',
  'rhino',
  'dodge',
  'bug',
  'digger',
  'mack',
  'rig',
]
function spawn(id, side, front, rate = 17) {
  if (id === hero.id) id = hero.id === 'rig' ? 'razor' : 'rig'
  let c = vehicle(id),
    cs = cos(drive),
    sn = sin(drive)
  c.x = hero.x + cs * side + sn * front
  c.z = hero.z + sn * side - cs * front
  c.a = c.angle = c.tow = drive
  c.v = rate
  c.dx = sn * rate
  c.dz = -cs * rate
  c.phase = serial * 2.4173
  c.lane = side < 0 ? -1 : 1
  c.rank = serial++
  c.next = 0.96 + (c.rank % 4) * 0.46
  c.attack = 0
  c.behind = 0
  c.pace = 30.68 + 1.24 * (c.rank % 4) - 0.59 * c.mass
  c.order = 0
  c.spinOut = 0
  c.wobble = 0
  c.grip = 1
  c.passed = false
  c.heading = drive
  c.flinch = 0
  c.impactRoll = 0
  c.yawRate = 0
  c.boost = 0
  c.entry = front
  trailer(c, 0)
  surface(c)
  if (c.rear) surface(c.rear)
  police.push(c)
  return c
}
function reset() {
  clearTouch()
  if (hero) release(hero)
  for (let c of police) release(c)
  police.length = 0
  hero = vehicle(lineup[idx][0], true)
  hero.rider.tip.add(slot)
  hero.impactRoll = hero.yawRate = hero.flinch = hero.boost = 0
  focus(hero)
  trailer(hero, 0)
  surface(hero)
  if (hero.rear) surface(hero.rear)
  distance = time = steer = drive = camA = serial = stopped = age = hit = next = 0
  hazard = null
  charge = boost = cooldown = swing = driveKick = 0
  horizon = 0
  elevation = hero.y
  breakAt = 121
  gap = 0
  sideStep = 0
  rand = rng(2718)
  heat = 30
  speed = 14.5
  deploy = 2.19
  stats = {
    gates: 0,
    boosts: 0,
    rebounds: 0,
    pieces: 0,
    flips: 0,
    reinforcements: 0,
    dodged: 0,
    stars: 1,
    shots: 0,
    received: 0,
    hits: 0,
    wrecks: 0,
    ramKills: 0,
    collisions: 0,
    scrapes: 0,
    fires: 0,
    turns: 0,
    passes: 0,
  }
  combat.reset(stats)
  spawn('doof', 10.75, -12.6, 26)
  spawn('giga', -5.7, -9.9, 24)
  spawn('rock', 4.66, -4.93, 23)
  spawn('peace', -9.64, -18.81, 25)
  spawn('pole', 13.37, -34, 26)
  next = 2
  mode = 'intro'
  $('help').textContent = 'Tap left or right to drift'
  $('sky').textContent = night ? 'Night run' : 'Day run'
  $('vehicle').textContent = lineup[idx][1]
  $('intro').className = 'on'
  $('hud').className = $('end').className = $('wanted').className = ''
  uni.brake.value = 0
  paint = true
  last = acc = 0
}
function select(i) {
  idx = (i + lineup.length) % lineup.length
  reset()
  view(0)
  wake()
}
function begin() {
  if (mode === 'end') {
    const saved = input,
      k = contacts.get(input)
    reset()
    if (saved !== null) {
      contacts.set(saved, k)
      input = saved
    }
  }
  if (mode !== 'intro') return
  audioStart(hero)
  mode = 'play'
  age = t
  hero.dz = -speed
  hero.v = speed
  $('intro').className = ''
  $('hud').className = 'on'
  $('wanted').className = 'visible'
  display()
  wake()
}
function finish(won) {
  if (mode !== 'play') return
  mode = 'end'
  audioStop()
  clearTouch()
  finishTime = performance.now()
  $('wanted').className = ''
  $('hud').className = ''
  $('end').className = 'on'
  $('result').textContent = won ? 'Escaped' : 'Engine stalled'
  $('info').textContent =
    lineup[idx][1] + '   /   ' + floor(distance) + ' m   /   ' + stats.wrecks + ' wrecked'
  $('again').textContent = 'Tap to run again'
  best = max(best, floor(distance))
  try {
    localStorage.setItem('dunes.convoy.distance', String(best))
  } catch {}
  notifyHost({ type: 'violet:mulholland-score', best })
}
function pause() {
  if (mode !== 'play') return
  clearTouch()
  mode = 'paused'
  audioStop()
  $('end').className = 'on'
  $('result').textContent = 'Paused'
  $('info').textContent = floor(max(0, goal - distance)) + ' m to escape'
  $('again').textContent = 'Tap to resume'
}
function resume() {
  if (mode !== 'paused') return
  $('end').className = ''
  audioStart()
  mode = 'play'
  last = 0
  wake()
}
function press(k) {
  if (mode === 'load' || (mode === 'end' && performance.now() - finishTime < 675)) return
  if (mode === 'paused') {
    resume()
    return
  }
  if (mode !== 'play') begin()
  if (k !== dir) stats.turns++
  pressed = dir = k
  lockTime = speed < 4 ? 0.45 : 0.185
}
function lift() {
  pressed = 0
  if (lockTime <= 0) dir = 0
}
$('prev').onclick = () => select(idx - 1)
$('next').onclick = () => select(idx + 1)
$('garage').onclick = () => {
  audioStop()
  select(idx)
}
$('sky').onclick = () => {
  night = !night
  $('sky').textContent = night ? 'Night run' : 'Day run'
  view(0)
}
// The last thumb down drives. Lifting it hands control back to the first.
// A narrow dead band at centre prevents an unintentional double reversal.
const contacts = new Map()
function clearTouch() {
  contacts.clear()
  input = null
  pressed = key = dir = lockTime = 0
}
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || mode === 'load' || (mode === 'end' && performance.now() - finishTime < 675)) return
  e.preventDefault()
  if (mode === 'paused') {
    resume()
    return
  }
  try {
    canvas.setPointerCapture(e.pointerId)
  } catch {}
  input = e.pointerId
  const k = e.clientX < innerWidth * 0.5 ? -1 : 1
  contacts.set(input, k)
  press(k)
})
canvas.addEventListener('pointermove', (e) => {
  if (!contacts.has(e.pointerId) || mode !== 'play') return
  const x = 0.5 + (e.clientX - innerWidth * 0.5) / Math.max(1, canvas.clientWidth)
  const k = x < 0.466 ? -1 : x > 0.534 ? 1 : 0
  if (!k || k === contacts.get(e.pointerId)) return
  contacts.set(e.pointerId, k)
  if (input === e.pointerId) press(k)
})
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  canvas.addEventListener(type, (e) => {
    if (!contacts.delete(e.pointerId) || input !== e.pointerId) return
    input = [...contacts.keys()].at(-1) ?? null
    if (input === null) {
      lift()
      if (type === 'pointercancel') dir = lockTime = 0
    } else if (contacts.get(input) !== pressed) press(contacts.get(input))
  })
document.addEventListener('contextmenu', (e) => e.preventDefault())
function interrupt() {
  clearTouch()
  if (mode === 'play') {
    if (crash) finish(false)
    else pause()
  }
  if (document.hidden || offscreen) stopClock()
}
document.addEventListener('visibilitychange', () => (document.hidden ? interrupt() : wake(true)))
addEventListener('pagehide', () => {
  interrupt()
  stopClock()
})
addEventListener('pageshow', () => wake(true))
addEventListener('blur', interrupt)
addEventListener('resize', () => {
  if (input !== null) clearTouch()
  wake(true)
})
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  lost = true
  interrupt()
  stopClock()
})
canvas.addEventListener('webglcontextrestored', () => {
  lost = false
  wake(true)
})
if (inPhone)
  addEventListener('message', (e) => {
    if (e.source !== parent) return
    const data = e.data
    if (data?.type === 'violet:mulholland-state' && Number.isFinite(data.best))
      best = max(best, clamp(data.best, 0, 1e8))
    if (data?.type === 'violet:mulholland-active') {
      offscreen = !data.active
      if (offscreen) interrupt()
      else wake(true)
    }
  })
addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.tagName === 'BUTTON') return
  if (e.repeat) return
  if (mode === 'intro' && ['[', ']'].includes(e.key)) {
    select(idx + (e.key === '[' ? -1 : 1))
    return
  }
  if (inPhone && e.key === 'Escape') {
    e.preventDefault()
    notifyHost('violet:mulholland-exit')
    return
  }
  if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(e.key)) {
    e.preventDefault()
    key = ['ArrowLeft', 'a', 'A'].includes(e.key) ? -1 : 1
    press(key)
  }
  if (e.key === 'Escape' || e.key === 'p') mode === 'play' ? pause() : resume()
  if ((e.key === 'Enter' || e.code === 'Space') && mode !== 'play') {
    e.preventDefault()
    press(0)
  }
})
addEventListener('keyup', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(e.key)) {
    key = 0
    lift()
  }
})

function drivePlayer(dt) {
  const c = hero
  lockTime -= dt
  if (!pressed && lockTime <= 0) dir = 0
  const heavy = clamp((c.mass - 1) / 2)
  steer = damp(steer, dir, dir ? 7.71 : 6.13, dt)
  let turn = (1.228 - 0.31 * heavy + (c.bike ? 0.42 : 0)) * steer * (1.13 - 0.14 * clamp(speed / 20))
  // A controlled carve stores a short burst. Commit, then let the tyres bite.
  boost = max(0, boost - dt)
  cooldown = max(0, cooldown - dt)
  if (dir && swing && swing !== dir) charge = 0
  if (dir) swing = dir
  if (!cooldown && speed > 9 && dir && abs(steer) > 0.37) charge = min(1, charge + dt * 2.37)
  if (!dir && charge >= 1 && abs(steer) < 0.52 && !cooldown) {
    boost = 1.83
    cooldown = 3.22
    stats.boosts++
    charge = 0
    gap = max(gap, 0.94)
    if (c.v > 4) {
      c.dx += sin(drive) * 2.36
      c.dz -= cos(drive) * 2.36
    }
  }
  if ((!dir && charge < 1) || stopped > 0.05 || speed < 5) charge = 0
  if (abs(steer) > 0.62 && dir) boost = max(0, boost - dt * 1.6)
  c.boost = ramp(0, 0.63, boost)
  driveKick = damp(driveKick, c.boost, boost ? 6.8 : 3.35, dt)
  drive += turn * dt
  c.flinch = damp(c.flinch, 0, 5.5, dt) + c.yawRate * dt
  c.yawRate *= exp(-dt * 7.1)
  c.impactRoll *= exp(-dt * 6.3)
  c.a = drive + (0.238 + 0.059 * heavy) * steer * clamp(speed / 14) + clamp(c.flinch, -0.17, 0.17)
  const sn = sin(drive),
    cs = cos(drive)
  let forward = c.dx * sn - c.dz * cs,
    side = c.dx * cs + c.dz * sn
  const limit = 25.1 - 2.37 * heavy + stats.stars * 0.44 - abs(steer) * 7.33 + 10.26 * c.boost
  forward += clamp((limit - forward) * 1.88, -12, 8.13 + 8.52 * c.boost) * dt
  side *= exp(-dt * (4.75 - abs(steer) * 1.79))
  if (stopped > 0.015 || sideStep > 0) {
    sideStep = max(0, sideStep - dt)
    side += steer * dt * 34.4
  }
  c.dx = forward * sn + side * cs
  c.dz = -forward * cs + side * sn
  c.x += dt * c.dx
  c.z += dt * c.dz
  c.v = hypot(c.dx, c.dz)
  c.traveled += c.v * dt
  c.kick *= exp(-dt * 16)
  c.bounce *= exp(-dt * 12)
  focus(c)
  trailer(c, dt)
  surface(c)
  if (c.rear) surface(c.rear)
  // Follow the travel line, never the truck's visual yaw or collision impulses.
  camA += wrap(drive - camA) * (1 - exp(-dt * (c.rear ? 6.4 : 5.58)))
  elevation = damp(elevation, c.y, 6.6, dt)
  horizon = damp(horizon, c.slope, 2.65, dt)
  uni.brake.value = abs(steer)
}
// Reserves enter far behind the camera. A flanker has to drive the
// whole length of the rig before it can turn across the nose.
function join(id, rush = false) {
  const lane = serial % 2 === 0 ? 1 : -1
  let row = -42 - (serial % 4) * 3.2
  const side = lane * (rush ? 9.6 : 5.1 + rand() * 6.7)
  for (let c of police) {
    const u = c.x - hero.x,
      v = c.z - hero.z
    if (abs(u * cos(drive) + v * sin(drive) - side) < 4 && abs(u * sin(drive) - v * cos(drive) - row) < 14)
      row -= 16
  }
  const c = spawn(id, side, row, rush ? 36 : 31)
  stats.reinforcements++
  return c
}
function intercept() {
  const c = join(heavyPack[stats.gates % heavyPack.length], true)
  c.order = 1
  c.cutoff = true
  c.limit = max(54, c.limit * 1.79)
  c.clock = 0
  c.attack = 0
  hazard = c
  stats.gates++
  breakAt = distance + 243 + rand() * 73
}
function endRush(c, cleared) {
  if (hazard !== c) return
  hazard = null
  c.cutoff = false
  c.order = 0
  if (cleared) {
    c.left = true
    c.exiting = 1.6
    c.stun = 0.8
    stats.dodged++
    gap = max(gap, 1.1)
  }
}
function move(c, dt) {
  c.v = hypot(c.dx, c.dz)
  c.x += c.dx * dt
  c.z += c.dz * dt
  c.traveled += c.v * dt
  trailer(c, dt)
  surface(c)
  if (c.rear) surface(c.rear)
}
function hunt(c, dt) {
  const cs = cos(drive),
    sn = sin(drive),
    x = c.x - hero.x,
    z = c.z - hero.z
  const front = x * sn - z * cs,
    side = x * cs + z * sn
  const d = hypot(x, z),
    flank = hero.W + c.W + 2.18
  c.age += dt
  c.hurt = max(0, c.hurt - dt)
  c.stun = max(0, c.stun - dt)
  c.kick *= exp(-dt * 12)
  c.bounce *= exp(-dt * 11)
  c.impactRoll *= exp(-dt * 5.6)
  c.yawRate *= exp(-dt * (c.stun ? 2.07 : 4.33))
  c.a += c.yawRate * dt
  c.heading += wrap(drive - c.heading) * (1 - exp(-dt * (c.bike ? 5.5 : c.mass > 2 ? 2.35 : 3.92)))
  if (!c.passed && front > -12) c.passed = true
  if (c.order) {
    c.clock += dt
    if (c.order === 1 && front > 6.5) {
      c.order = 2
      c.clock = 0
      horn(c, c.lane * 0.68, 12, true)
    } else if (c.order === 2 && front > 23.6) {
      c.order = 3
      c.clock = 0
      c.wall = drive
      c.shift = side
    }
    if (c.order === 3) {
      const u = ramp(0, 1.22, c.clock),
        a = c.wall - c.lane * u * 1.36
      const f = 28 * (1 - ramp(0.07, 1.39, c.clock))
      const slide = -c.shift * 1.21 * sin(PI * clamp(c.clock / 1.32))
      const k = c.stun ? 1.4 : 8.5
      c.a += wrap(a - c.a) * (1 - exp(-dt * k))
      c.dx = damp(c.dx, sin(c.wall) * f + cos(c.wall) * slide, k, dt)
      c.dz = damp(c.dz, -cos(c.wall) * f + sin(c.wall) * slide, k, dt)
      move(c, dt)
      if (front < -7 || abs(side) > 20 || c.clock > 6.1) endRush(c, true)
      return true
    }
    if (c.clock > 8.2 || (c.passed && front < -23) || abs(side) > 31) endRush(c, true)
  }
  const overshoot = abs(wrap(drive - c.heading))
  if (
    !c.left &&
    !c.order &&
    c.passed &&
    c.age > 1.66 &&
    front < 4.65 &&
    (overshoot > 0.235 + (c.rank % 3) * 0.056 || (boost > 1 && front < -0.5 && c.rank % 3 !== 1))
  ) {
    c.left = true
    c.exiting = 1.36 + rand() * 0.84
    c.attack = 0
  }
  if (c.left) {
    c.exiting -= dt
    if (front < -32 || (front < -13 && abs(side) > 24)) return false
    if (c.exiting < 0) {
      c.left = false
      c.next = c.age + 1.64
    }
    c.dx *= exp(-dt * 0.33)
    c.dz *= exp(-dt * 0.33)
    move(c, dt)
    return true
  }
  // Retire a laggard only after it is outside the rear of the view.
  if (front < -92 || (front < -43 && c.passed)) return false
  if (abs(side) > 3.6 && !c.order) c.lane = side < 0 ? -1 : 1
  if (c.age >= c.next && abs(front) < 10 && !c.attack && !c.order && !gap && !hazard) {
    c.attack = 1.61 + stats.stars * 0.089
    c.next = c.age + 3.33 + rand() * 2.2
    c.cut = c.rank % 3 === 0 || rand() > 0.67
  }
  const swing = sin(time * 0.821 + c.phase)
  let desired = flank + (c.rank % 3) * 1.485
  let ahead = (c.rank % 3) * 4.96 - 3.1 + swing * 1.98
  if (c.attack) {
    c.attack = max(0, c.attack - dt)
    if (c.cut) {
      ahead = hero.L + c.L + 0.54
      if (front > hero.L + c.L - 1.18) desired = 0.24
    } else {
      ahead = c.rank % 2 === 0 ? -1.52 : 1.55
      if (abs(front) < 6.5) desired = -1
    }
  }
  if (gap > 0 || hazard) {
    desired = flank + (c.rank % 4) * 1.56 + 1.35
    ahead = hazard ? -3.61 : -9.3
  }
  if (c.order) {
    desired = flank + 0.51
    ahead = 36
  }
  if (front < -7.1) desired = max(desired, flank - 0.35)
  const target = c.lane * (desired + 0.54 * sin(c.age * 2.46 + c.phase))
  const blocking = c.attack && c.cut && front > 3.85 && front < hero.L + c.L + 2.19 && abs(side) < 2.38
  const chase = clamp(speed + (ahead - front) * 1.13, 7, c.order ? 37.6 : c.pace + 0.58 * stats.stars)
  const v = blocking ? max(1, speed - 15.2) : min(chase, (c.order ? 40 : 36.5) * c.grip)
  const lateral = clamp((target - side) * 1.527, -10.3, 10.3)
  const tx = sin(c.heading) * v + cs * lateral,
    tz = -cos(c.heading) * v + sn * lateral
  const pull = (c.order ? 2.75 : 2.05 - 0.148 * c.mass) * (c.stun ? 0.21 : 1)
  c.dx = damp(c.dx, tx, pull, dt)
  c.dz = damp(c.dz, tz, pull, dt)
  c.a += wrap(atan2(c.dx, -c.dz) - c.a) * (1 - exp(-dt * (c.stun ? 0.94 : 5.6)))
  move(c, dt)
  return true
}
function step(dt) {
  time += dt
  drivePlayer(dt)
  gap = max(0, gap - dt)
  if (!hazard && distance > breakAt && distance < goal - 128 && police.length < 12) intercept()
  const old = stats.stars
  stats.stars =
    1 + Number(distance > 138) + Number(distance > 338) + Number(distance > 693) + Number(distance > 1142)
  if (old < stats.stars) upgrade(stats.stars)
  let bodies = [hero],
    count = 0
  if (hero.rear) bodies.push(hero.rear)
  for (let j = police.length - 1; j >= 0; j--) {
    let c = police[j]
    if (c.dead) {
      surface(c)
      combat.tumble(c, dt)
    }
    if (c.dead && c === hazard) endRush(c, false)
    if (
      c.dead
        ? c.dead < 0.05 &&
          ((c.x - hero.x) * sin(drive) - (c.z - hero.z) * cos(drive) < -29 ||
            hypot(c.x - hero.x, c.z - hero.z) > 65)
        : !hunt(c, dt)
    ) {
      if (hazard === c) hazard = null
      if (!c.dead) stats.passes++
      release(c)
      police.splice(j, 1)
      continue
    }
    if (!c.dead) {
      bodies.push(c)
      if (c.rear) bodies.push(c.rear)
      count++
    }
  }
  for (const c of police) if (c.dead) combat.carom(c, bodies, dt)
  let blocked = false
  for (let j = 0; j < bodies.length; j++)
    for (let k = j + 1; k < bodies.length; k++) {
      if (combat.collide(bodies[j], bodies[k], dt)) blocked = true
    }
  trailer(hero, 0)
  speed = hero.v = hypot(hero.dx, hero.dz)
  const progress = hero.dx * sin(drive) - hero.dz * cos(drive)
  distance += max(0, progress) * dt
  if (blocked && progress < 4) sideStep = 0.4
  stopped = blocked && progress < 3 ? stopped + dt : max(0, stopped - dt * (progress < 4 ? 0.41 : 2.37))
  heat = combat.step(dt, time)
  deploy -= dt
  if (
    deploy <= 0 &&
    gap <= 0 &&
    (!hazard || count < 4) &&
    count < 5 + floor(stats.stars * 0.69) &&
    police.length < 11
  ) {
    join(pool[next++ % pool.length])
    deploy = 0.72 + rand() * 0.49
  }
  if (distance >= goal) finish(true)
  else if (stopped > 2.12) finish(false)
}
function label(id, value) {
  if ($(id).textContent !== value) $(id).textContent = value
}
function display() {
  label('score', floor(distance) + ' M')
  label('street', lineup[idx][1])
  label(
    'status',
    stopped > 0.18
      ? 'Stalled   Turn to break free'
      : hazard && !hazard.dead && hazard.order >= 2
        ? 'Cutoff   Break away'
        : charge >= 1
          ? 'Release to boost'
          : boost > 0.14
            ? 'Boost'
            : hazard && hazard.order === 1 && hazard.passed
              ? hazard.lane === 1
                ? 'Passing right'
                : 'Passing left'
              : distance > goal - 280
                ? Math.ceil(goal - distance) + ' m to escape'
                : time > 4.1 && time < 8 && !stats.boosts
                  ? 'Hold drift   Release for boost'
                  : time < 4.1
                    ? 'Escape  ' + goal + ' m'
                    : '',
  )
  if (stats.shown !== stats.stars) {
    for (let [i, e] of icons.entries()) e.classList.toggle('lit', i < stats.stars)
    $('wanted').setAttribute('aria-label', stats.stars + ' of 5 pursuit stars')
    stats.shown = stats.stars
  }
  audioUpdate(police, time, steer, stopped, stats.stars, storm(time), hero.boost)
}
function storm(t) {
  return night ? 0 : ramp(14.7, 23.3, t) * (1 - ramp(28.4, 35.64, t))
}
function view(dt) {
  const h = hero,
    intro = mode === 'intro'
  const cut = intro ? 0 : 1,
    heavy = clamp((h.L - 2.2) / 2.16)
  const rear = h.rear ? 1 : 0
  const aspect = clamp(0.53 / camera.aspect, 0.96, 1.44)
  const focal = intro ? 47 : 59.8 + 2.8 * driveKick + 2.25 * (1 - ramp(0, 0.84, time))
  if (camera.fov !== focal) {
    camera.fov = focal
    camera.updateProjectionMatrix()
  }
  if (intro) {
    const az = 2.484 + 0.126 * rear + 0.061 * sin(t * 0.37)
    const len = aspect * ((h.bike ? 9.232 : 14.19) + heavy * 6.68 + rear * 8.71)
    const alt = (h.bike ? 2.116 : 3.33) + heavy * 1.77 + rear * 1.1
    const cz = rear ? 2.164 : -0.19,
      base = level(h.x, cz) * 0.71
    camera.position.set(-sin(az) * len, alt + base, cz + cos(az) * len)
    camera.lookAt(0, base + alt - Math.tan(atan2(alt - h.height * 0.419, len) + 0.062) * len, cz)
  } else {
    const sn = sin(camA),
      cs = cos(camA)
    const rig = h.rear ? h.trailer.hitch + h.trailer.L * 2 : 0
    const spread = 1 + 0.37 * (aspect - 1)
    const tall = h.id === 'doof'
    const len = (h.bike ? 10.55 : rear ? 14.56 + rig : tall ? 20.14 : 13.68 + heavy * 3.65) * spread
    const alt = (h.bike ? 5.82 : rear ? 12.78 : tall ? 12.91 : 7.53 + heavy * 2.53) * spread
    const pitch = (rear ? 0.337 : tall ? 0.394 : 0.349) - 0.137 * horizon
    const side = h.rear ? clamp(sin(camA - h.tow) * rig * 0.32, -2.18, 2.18) : 0
    const cx = h.x + side * cs,
      cz = h.z + side * sn,
      y = alt + elevation
    camera.position.set(cx - sn * len, y, cz + cs * len)
    camera.lookAt(cx, y - Math.tan(pitch) * len, cz)
  }
  uni.centre.value.set(h.x, 0, h.z)
  const dark = night ? 1 : ramp(31.3, 39.7, time) * (1 - ramp(66, 76, time))
  uni.gale.value = storm(time)
  uni.twilight.value = dark
  uni.evening.value = ramp(6, 15, time) * (1 - ramp(72, 82, time))
  let bearing = mix(2.61, -0.102, cut)
  uni.sun.value.set(sin(bearing), 0.088 + 0.039 * cut + 0.046 * sin(time * 0.139), -cos(bearing)).normalize()
  uni.stageFire.value.w = 0
  let i = 0,
    all = [h, ...police],
    wheels = []
  for (let c of all) {
    pose(c, intro ? t : time, c === h ? steer : clamp(wrap(c.a - drive) * 1.44, -1, 1), intro)
    if (!c.dead) {
      if (c.jet && c.heat > uni.stageFire.value.w) {
        uni.stageFire.value.set(c.x - sin(c.a) * c.jet[2], c.y + c.jet[1], c.z + cos(c.a) * c.jet[2], c.heat)
      }
      const sn = sin(c.a),
        cs = cos(c.a)
      uni.vehicleLight.value[i++].set(c.x + sn * c.L, c.z - cs * c.L, sn, -cs)
      wheels.push(c)
      if (c.rear) wheels.push(c.rear)
    }
  }
  uni.vehicles.value = i
  desert(h, wheels, !intro)
  dust(h, wheels.slice(1), dt, abs(steer), !intro)
  hit = combat.draw(dt, !intro)
  draw(h.x, h.z, t, hit)
}
let last = 0,
  acc = 0,
  raf = 0,
  paint = false,
  offscreen = false,
  lost = false
function stopClock() {
  cancelAnimationFrame(raf)
  raf = 0
  last = 0
}
function wake(redraw = false) {
  if (redraw) paint = true
  if (!raf && !document.hidden && !offscreen && !lost && mode !== 'load') raf = requestAnimationFrame(frame)
}
// Fixed simulation cadence keeps arcs and tyre slip identical across refresh rates.
function frame(now) {
  raf = 0
  if (document.hidden || offscreen || lost) return
  if (DEBUG && window.manual) {
    last = now
    return
  }
  const elapsed = last ? max(0, now - last) : 0
  if (mode === 'paused' || (mode === 'end' && now - finishTime > 691)) {
    if (paint) view(0)
    paint = false
    last = 0
    return
  }
  if (!paint && last && ((mode === 'intro' && elapsed < 32) || (mobile && elapsed < 13))) {
    wake()
    return
  }
  paint = false
  let dt = min(0.09, elapsed * 0.001)
  last = now
  t += dt
  if (mode === 'play') {
    draw.adapt(elapsed)
    acc += dt
    while (acc >= 1 / 120 && mode === 'play') {
      step(1 / 120)
      acc -= 1 / 120
    }

    if (mode === 'play') display()
  }
  view(dt)
  wake()
}

reset()
if (DEBUG) {
  if (location.hash === '#capture') window.manual = true
  window.md = {
    musicReady,
    audioInfo,
    get hero() {
      return hero
    },
    get state() {
      return {
        mode,
        time,
        distance,
        stats,
        boost,
        charge,
        drive,
        camA,
        health: clamp(1 - stopped / 2.12),
        speed,
      }
    },
    select,
    lineup,
    police,
    scene,
    view,
    draw,
    frame,
    press,
    lift,
    begin,
    reset,
    finish,
    camera,
    uni,
    setRun() {},
    pause,
    resume,
    step,
    idle(dt) {
      t += dt
      view(dt)
    },
    advance() {
      if (mode === 'play') {
        t += 1 / 120
        step(1 / 120)
        if (Math.round(time * 120) % 2 === 0) display()
      }
    },
  }
}
view(0)
wake()
notifyHost('violet:mulholland-ready')
