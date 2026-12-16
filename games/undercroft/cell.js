import { V, Form, group, rng, PI, sin, cos, smooth, clamp, mix, max, min } from './shapes.js'
import { material } from './render.js'
import { sound } from './sound.js'
import { reach } from './encounters.js'

const hingeX = 1.084,
  threshold = 0.411,
  open = 1.582
const ease = (t, lo, hi) => smooth((t - lo) / (hi - lo))
const metal = 0x564a48,
  black = 0x322e32,
  edge = 0x806854,
  tarnish = 0xae8358
function rivet(f, x, y, z, r = 0.027) {
  f.ball(x, y, z, r, r, r * 0.56, edge, 2, 7)
}
function rod(f, x, from, to, z, r = 0.026) {
  f.rod([x, from, z], [x, to, z], r, metal, 8, 2)
  for (let y of [from + 0.111, to - 0.113]) {
    f.rod([x, y - 0.038, z], [x, y + 0.035, z], r * 1.45, edge, 8, 2)
  }
}
export function cell(room) {
  const { root, w, h } = room,
    f = new Form(),
    r = rng(21407)
  const gate = group(root, hingeX, 0, threshold),
    frame = new Form()
  // Wrought iron leaf, shifting latch bar and loose pull ring.
  for (let x of [-2.092, -0.055]) f.block(x, 1.17, 0, 0.081, 2.271, 0.082, metal, 0.014, 2)
  for (let i = 0; i < 8; i++) {
    const x = -1.949 + 0.24 * i - (i === 3 ? 0.019 : 0)
    rod(f, x, 0.11, 2.225, 0, 0.021)
    for (let y of [0.188, 1.007, 2.137]) rivet(f, x, y, 0.061, 0.025)
  }
  for (let y of [0.152, 1.007, 2.161]) {
    f.block(-1.073, y, 0, 2.132, y > 2 ? 0.137 : 0.099, 0.104, black, 0.014, 2)
    f.block(-1.073, y + 0.047, 0, 2.132, 0.021, 0.107, edge, 0.005, 2)
  }
  f.block(-1.866, 1.002, 0.026, 0.412, 0.257, 0.111, metal, 0.025, 2)
  f.block(-1.866, 0.996, 0.083, 0.286, 0.122, 0.032, black, 0.012, 2)
  for (let s of [-1, 1]) for (let k of [-1, 1]) rivet(f, -1.872 + s * 0.165, 1.003 + k * 0.083, 0.084)
  for (let y of [0.226, 1.013, 2.117]) {
    f.rod([0, y - 0.128, 0], [0, y + 0.12, 0], 0.068, edge, 9, 2)
    f.block(-0.171, y, 0, 0.34, 0.115, 0.111, metal, 0.013, 2)
    rivet(f, -0.296, y, 0.063)
  }
  f.mesh(gate, material)
  const latch = group(gate, -1.932, 0.996, 0.122),
    lf = new Form()
  lf.block(0, 0, 0, 0.563, 0.051, 0.046, edge, 0.007, 2)
  lf.block(0.112, 0, -0.218, 0.616, 0.044, 0.047, edge, 0.006, 2)
  lf.rod([0.38, 0.003, -0.216], [0.38, 0.121, -0.239], 0.022, metal, 7, 2)
  lf.ball(0.38, 0.118, -0.232, 0.037, 0.047, 0.035, tarnish, 2, 9)
  lf.rod([-0.03, 0, 0], [-0.03, 0, 0.061], 0.031, metal, 7, 2)
  lf.ring(-0.03, -0.053, 0.069, 0.056, 0.071, 0.012, tarnish)
  lf.mesh(latch, material)
  // Stone piers with fluted jambs. The adjacent bars make the opening read
  // as a cell even after the gate has swung away from the lens.
  for (let s of [-1, 1]) {
    let x = 1.231 * s
    for (let j = 0; j < 8; j++)
      frame.block(
        x,
        j * 0.328 + 0.164,
        threshold,
        0.273 + r() * 0.037,
        0.319,
        0.44 + r() * 0.025,
        j % 2 ? 0x716456 : 0x827361,
        0.026,
        10,
        0.014,
      )
    for (let j of [0.124, 2.312, 2.526]) frame.block(x, j, threshold, 0.39, 0.152, 0.552, 0x957e65, 0.017, 10)
    for (let j = 0; j <= 4; j++) rod(frame, s * (1.501 + j * 0.249), 0.123, 3.91, threshold, 0.034)
    for (let y of [0.16, 0.974, 2.22])
      frame.block(s * 1.962, y, threshold, 1.17, 0.124, 0.17, metal, 0.014, 2)
    room.obstacles.push({
      x: s * (w + 1.086) * 0.5,
      z: threshold,
      rx: (w - 1.086) * 0.5,
      rz: 0.216,
      high: true,
    })
  }
  for (let j = 0; j < 15; j++) {
    let a = ((j - 7) * PI) / 15
    frame.block(
      1.23 * sin(a),
      2.355 + 0.781 * cos(a),
      threshold,
      0.255,
      0.31,
      0.49,
      0x796552,
      0.019,
      10,
      0.011,
      0,
      0,
      -a,
    )
  }
  for (let j = -4; j <= 4; j++) rod(frame, j * 0.216, 2.259, 3.082 - (0.357 * j * j) / 16, threshold)
  frame.block(0, 2.288, threshold, 2.464, 0.089, 0.14, metal, 0.013, 2)
  // Deep window reveal, pale sky and iron tracery. Light and the shaft
  // both originate in this recess. Everything in the cell can occlude it.
  const win = group(root, 0.927, 0, -h + 0.123),
    b = new Form()
  b.block(0, 2.603, 0.046, 1.189, 1.679, 0.034, 0x332e2a)
  for (let j = -2; j <= 2; j++) b.block(j * 0.226, 2.617, 0.073, 0.221, 1.603, 0.055, 0xb66025, 0.01, 9)
  for (let j = -2; j <= 2; j++) rod(b, j * 0.226, 1.741, 3.53, 0.234, 0.026)
  for (let s of [-1, 1])
    for (let j = 0; j < 5; j++)
      b.block(0.706 * s, 1.898 + j * 0.356, 0.133, 0.276, 0.345, 0.424, 0x726351, 0.022, 0, 0.02)
  for (let y of [1.725, 3.482]) b.block(0, y, 0.156, 1.819, 0.139, 0.541, 0x998673, 0.026)
  for (let y of [2.109, 3.119]) b.block(0, y, 0.228, 1.258, 0.056, 0.068, black, 0.009, 2)
  b.mesh(win, material)
  frame.mesh(root, material)
  // The slit is the only light before she draws the candle.
  room.lights.push({
    x: 0.926,
    y: 2.834,
    z: -3.762,
    power: 13.4,
    radius: 8.8,
    color: [1, 0.611, 0.373],
    steady: true,
  })
  const dust = new Form()
  for (let i = 0; i < 167; i++) {
    let z = -3.71 + r() * 6.977,
      y = 2.7 - 0.388 * (z + 3.76) + r() * 1.42 - 0.72
    if (y < 0.06) continue
    let size = 0.002 + r() * 0.006
    dust.ball(
      0.91 - (z + 3.76) * 0.304 + (r() - 0.5) * 1.81,
      y,
      z,
      size,
      size,
      size,
      r() > 0.66 ? 0xffc382 : 0x655d59,
      8,
      4,
    )
  }
  const grains = dust.mesh(root, material)
  grains.layers.set(1)
  room.cell = { gate, latch, grains, t: 0, angle: 0.084, started: false }
}
export function arrive(room, p, returning) {
  const a = room.cell
  if (!a) return
  room.obstacles.push({ x: 1.091, z: 1.478, rx: 0.083, rz: 1.041, high: true })
  if (returning) {
    a.done = true
    a.angle = open
    a.t = 2
    a.gate.rotation.y = open
    a.latch.position.x = -1.721
    return
  }
  Object.assign(p, { x: -0.153, z: 0.053, yaw: -0.19, act: { kind: 'gate', age: 0 } })
  emerge(room, p, 0)
}
export function emerge(room, p, dt) {
  const a = room.cell
  const before = a.t,
    t = (a.t += dt)
  let raise = ease(t, 0.015, 0.225),
    push = ease(t, 0.157, 1.274),
    start = ease(t, 0.158, 0.81)
  a.angle = 0.084 - 0.023 * raise + (open - 0.061) * push + 0.061 * sin(PI * ease(t, 1.044, 1.545))
  a.gate.rotation.y = a.angle
  a.latch.position.x = -1.932 + 0.211 * raise
  a.latch.rotation.x = 0.161 * sin(PI * raise) - 0.36 * sin(push * PI)
  let step = ease(t, 0.201, 1.56),
    side = ease(t, 0.27, 0.834) - ease(t, 0.848, 1.542)
  let listen = 1 - ease(t, 0.868, 1.567)
  const last = p.z
  p.z = 0.053 - 0.018 * raise + 1.318 * step
  p.x = -0.153 - 0.126 * side + 0.153 * step
  p.yaw = -0.093 + 0.585 * start - 0.492 * ease(t, 0.73, 1.52)
  p.stride += ((p.z - last) * PI) / 0.523
  p.gait = clamp((p.z - last) / max(0.001, dt) / 1.12)
  p.sink = 0.061 * listen + 0.035 * sin(PI * start)
  p.torque = 0.118 * side
  p.lean = 0.082 * listen + 0.076 * sin(PI * start)
  p.bend = -0.057 * side
  p.nod = 0.076 * listen - 0.158 * start * (1 - step)
  p.look =
    -0.128 * listen +
    0.442 * ease(t, 0.119, 0.5) -
    0.843 * ease(t, 0.61, 1.049) +
    0.401 * ease(t, 1.123, 1.586)
  p.grip = 0.29 * listen
  for (let [at, kind, amp] of [
    [0.063, 'latch', 0.69],
    [0.21, 'hinge', 0.72],
    [0.462, 'step', 0.48],
    [0.87, 'step', 0.56],
    [1.196, 'step', 0.58],
    [1.287, 'latch', 0.198],
  ]) {
    if (before < at && t >= at) sound(kind, p, amp)
  }
  p.act.age = t
  if (t >= 1.568) {
    a.done = true
    p.act = null
    p.grip = p.torque = p.lean = p.sink = p.nod = p.bend = p.look = 0
    p.lastFacing = p.yaw
    p.gait = 0
  }
}
export function settleCell(room, p, time) {
  const a = room.cell
  if (!a) return
  a.grains.position.set(0.051 * sin(time * 0.576), 0.067 * sin(0.519 * time), 0.089 * cos(time * 0.313))
  if (a.done) return
  const t = a.t,
    q = ease(t, 0.163, 0.901)
  const at = a.gate.localToWorld(V(-0.976 + 0.004 * q, 1.259 - 0.105 * q, -0.043))
  reach(p, 1, at, V(0.78, -0.77, -0.203), 1 - ease(t, 0.525, 0.883))
  const buckle = a.latch.localToWorld(V(0.38, 0.118, -0.232))
  buckle.y += 0.042
  buckle.z -= 0.047
  const grip = 1 - ease(t, 0.203, 0.532)
  reach(p, -1, buckle, V(-0.727, -0.59, -0.704), grip)
  p.model.limbs[0].grasp = 0.754 * grip
  p.model.limbs[1].grasp = 0.421 * (1 - ease(t, 0.535, 0.823))
}
