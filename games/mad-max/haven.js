// The same survey lamp is visible over the dunes and on its actual tower.
import { T, Build, group, scene, camera, uni, clamp, mix, sin, cos, wrap, TAU } from './core.js'
import { level } from './sand.js'
import { haven } from './rescue.js'
const black = 0x29202a,
  steel = 0x6b5750,
  rust = 0xbb5631,
  canvas = 0xffe8be,
  gold = 0xffefab
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
function outpost() {
  const b = new Build()
  // A tapered wind tower, ladders, reflector and catwalks.
  const corners = (i, y, r = 2.12 - 0.093 * y) => [
    cos((i * TAU) / 4 + 0.7) * r,
    y,
    sin((i * TAU) / 4 + 0.7) * r,
  ]
  for (let i = 0; i < 4; i++) {
    b.tube(corners(i, -1), corners(i, 17), 0.19, 0.11, rust, 3)
    for (let j = 0; j < 5; j++) {
      const y = j * 3.33
      b.tube(corners(i, y), corners(i + 1, y + 3.33), 0.063, 0.048, steel, 8, 5)
      b.tube(corners(i + 1, y), corners(i, y + 3.33), 0.063, 0.048, steel, 8, 5)
      b.tube(corners(i, y), corners(i + 1, y), 0.09, 0.09, black, 8, 6)
    }
    b.tube(corners(i, 16.7, 1.92), corners(i, 17.9, 1.92), 0.044, 0.044, black)
    b.tube(corners(i, 17.9, 1.92), corners(i + 1, 17.9, 1.92), 0.061, 0.061, black)
  }
  const drum = (y, r, h, c, k = 3, d = r) => b.tube([0, y, 0], [0, y + h, 0], r, d, c, k, 14)
  drum(-1, 3.18, 4.9, steel)
  drum(3.88, 4.2, 0.31, rust)
  drum(4.13, 3.85, 0.79, black, 3, 2.63)
  drum(7.12, 2.47, 2.94, 0x945c46)
  for (const y of [7.08, 7.5, 9.57, 10.03]) drum(y, 2.53, 0.16, black)
  drum(10.17, 2.61, 0.43, steel, 3, 1.71)
  drum(16.48, 2.08, 0.29, black)
  drum(16.76, 1.34, 0.47, rust)
  drum(17.24, 0.74, 0.63, steel)
  drum(17.91, 1.01, 1.35, 0xfff7ce, 80)
  drum(19.29, 1.31, 0.47, rust, 3, 0.47)
  drum(19.74, 0.079, 1.82, black)
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    b.origin(0, 0, 0, cos(a), sin(a))
    b.box(0, 1.63, 3.06, 1.48, 3.26, 0.14, black, 8)
    b.box(0, 1.54, 3.16, 1.13, 2.98, 0.18, 0xffbf62, 80)
    b.box(0, 3.38, 3.16, 1.85, 0.19, 0.33, black)
    for (const s of [-1, 1]) {
      b.box(0.77 * s, 1.5, 3.26, 0.115, 3.58, 0.21, rust, 3)
      b.box(0.35 * s, 2.59, 3.27, 0.05, 0.88, 0.09, black)
    }
    b.box(0, 2.22, 3.27, 1.21, 0.075, 0.12, black)
    b.tube([0, -1.4, 5.77], [0, 3.36, 5.83], 0.12, 0.069, black)
    b.tube([0, 3.33, 5.82], [0, 4.2, 3.88], 0.085, 0.05, steel)
    b.box(0, 2.99, 5.78, 0.25, 0.32, 0.25, gold, 80)
    for (let j = 0; j < 6; j++) {
      const point = (k, d) => [
        sin((k * TAU) / 48) * d,
        4.36 - (d - 4) * 0.49 - 0.41 * sin((k * Math.PI) / 6),
        cos((k * TAU) / 48) * d,
      ]
      b.q(
        point(j, 3.8),
        point(j + 1, 3.8),
        point(j + 1, 5.86),
        point(j, 5.86),
        i % 2 ? canvas : 0xb55232,
        77,
        0.89,
        1,
      )
    }
    b.tube([0.78, 17.77, 0.56], [0.78, 19.43, 0.56], 0.038, 0.038, black)
  }
  b.origin()
  for (let i = 0; i < 6; i++) {
    const y = 19.87 + i * 0.23
    b.q(
      [0, y, 0, 0, i],
      [0, y + 0.24, 0, 0, i],
      [3.75 - 0.23 * i, y + 0.21, 0.38, 1, i],
      [3.9 - 0.23 * i, y, 0.38, 1, i],
      i === 1 ? canvas : rust,
      72,
    )
  }
  const tower = b.done(scene)
  tower.name = 'Haven'
  tower.position.set(haven.x, level(haven.x, haven.z), haven.z)
  tower.visible = false
  return tower
}

// Two original travellers. The different wraps, boots, hair and stride
// stay distinct even at the scale of the chase camera.
function traveller(index) {
  const root = group(scene),
    body = group(root),
    b = new Build()
  const skin = index ? 0xad6955 : 0xe2a779,
    cloth = index ? 0xaccbc2 : 0xffe6ba,
    hair = index ? 0x30212a : 0x68291e
  root.visible = false
  root.name = 'Passenger ' + (index + 1)
  b.tube([0, -0.12, 0], [0, 0.15, 0], 0.208, 0.144, cloth, 77, 10, 0.74)
  b.tube([0, 0.13, 0], [0, 0.48, -0.018], 0.145, 0.22, cloth, 77, 10, 0.64)
  b.tube([0, 0.475, -0.018], [0, 0.56, 0], 0.22, 0.09, cloth, 77, 10, 0.64)
  b.tube([0, 0.045, 0], [0, 0.12, 0], 0.191, 0.17, 0x703e29, 77, 10, 0.76)
  b.tube([0, 0.48, 0], [0, 0.644, -0.02], 0.077, 0.069, skin, 77)
  b.tube([0, 0.57, -0.064], [0, 0.715, -0.022], 0.068, 0.13, skin, 77, 9)
  b.tube([0, 0.68, 0], [0, 0.823, 0.02], 0.137, 0.119, hair, 77, 10, 1.18)
  b.tube([0, 0.82, 0.024], [0, 0.859, 0.032], 0.121, 0.072, hair, 77, 9)
  b.tube([0, 0.46, 0.11], [0, 0.75, 0.063], 0.12, 0.145, hair, 77)
  for (const side of [-1, 1]) {
    b.tube([side * 0.105, 0.78, 0.016], [side * 0.098, 0.44, 0.135], 0.049, 0.019, hair, 77, 5)
    b.tube([side * 0.027, 0.681, -0.137], [side * 0.079, 0.689, -0.105], 0.009, 0.012, black, 77, 5)
  }
  if (index) b.tube([0, 0.79, 0.12], [0, 0.84, 0.239], 0.108, 0.083, black, 77)
  b.tube([0, 0.46, 0], [0, 0.58, 0], 0.179, 0.116, index ? 0xc44522 : canvas, 77, 10, 0.89)
  b.tube([-0.161, 0.485, -0.117], [0.115, 0.093, -0.112], 0.035, 0.031, steel, 77)
  b.done(body)
  const tail = new Build()
  for (let j = 0; j < 5; j++) {
    const edge = (k, s) => [
      0.08 + s * (0.067 - 0.006 * k),
      0.531 - 0.065 * k,
      0.08 + 0.123 * k,
      k / 5,
      s * 0.7,
    ]
    tail.q(edge(j, -1), edge(j, 1), edge(j + 1, 1), edge(j + 1, -1), index ? 0xbf391c : canvas, 72)
  }
  tail.done(body)
  const limbs = [-1, 1].map((s) => {
    const thigh = group(root),
      shin = group(thigh),
      arm = group(body)
    thigh.position.x = s * 0.105
    shin.position.y = -0.429
    arm.position.set(s * 0.207, 0.435, 0)
    new Build().tube([0, 0.025, 0], [0, -0.44, 0], 0.113, 0.073, cloth, 77).done(thigh)
    new Build()
      .tube([0, 0, 0], [0, -0.38, 0], 0.079, 0.05, 0x5a3c39, 77)
      .tube([0, -0.39, 0.028], [0, -0.417, -0.147], 0.072, 0.048, black, 77)
      .done(shin)
    new Build()
      .tube([0, 0, 0], [s * 0.039, -0.286, 0.045], 0.073, 0.05, skin, 77)
      .tube([s * 0.039, -0.286, 0.045], [s * 0.04, -0.496, -0.154], 0.053, 0.035, skin, 77)
      .tube([s * 0.04, -0.49, -0.154], [s * 0.04, -0.538, -0.19], 0.042, 0.033, skin, 77)
      .done(arm)
    return { s, thigh, shin, arm }
  })
  function walk(x, z, angle, step, pace, hop) {
    root.visible = true
    root.position.set(x, level(x, z) + 0.875 + 0.046 * pace * Math.abs(sin(step)) + 0.85 * hop, z)
    root.rotation.y = -angle
    body.rotation.set(-0.165 * pace - 0.14 * hop, 0.16 * sin(step) * pace, 0.038 * cos(step) * pace)
    for (const { s, thigh, shin, arm } of limbs) {
      const phase = step + (s < 0 ? Math.PI : 0)
      thigh.rotation.x = pace * (0.57 * sin(phase) + 0.175) + hop * 0.46
      shin.rotation.x = -pace * (0.128 + 0.89 * Math.max(0, -cos(phase))) - 0.74 * hop
      arm.rotation.x = -0.62 * sin(phase) * pace + 0.14
      arm.rotation.z = s * (0.09 + 0.27 * hop)
    }
  }
  return { root, walk }
}

export function refuge() {
  const tower = outpost(),
    pair = [traveller(0), traveller(1)]
  const point = new T.Vector3(),
    corner = document.getElementById('bearing')
  const arrival = {}
  function hide() {
    tower.visible = false
    for (const p of pair) p.root.visible = false
    uni.beacon.value.set(0, 0, 0, 0)
    uni.refuge.value.z = 0
    corner.hidden = true
  }
  function show(run, t, camA, done) {
    const d = run.remaining + haven.r
    tower.visible = d < 465
    uni.refuge.value.set(haven.x, haven.z, 1 - smooth((d - 38) / 36))
    if (done) {
      uni.beacon.value.set(0, 0, 0, 0)
      corner.hidden = true
      return
    }
    // Far away, keep a fixed horizon and field of view independent of
    // suspension pitch and pursuit zoom. Resolve onto the real lamp up close.
    const relative = wrap(run.bearing - camA)
    const behind = Math.abs(relative) > Math.PI * 0.5
    const far = smooth((d - 105) / 205)
    const bearingX = 0.5 + (Math.tan(clamp(relative, -1.53, 1.53)) * 0.86) / Math.max(0.92, camera.aspect)
    camera.updateMatrixWorld()
    point.set(haven.x, tower.position.y + 18.51, haven.z).project(camera)
    const u = behind ? (relative > 0 ? 1 : 0) : mix(0.5 + point.x * 0.5, bearingX, far)
    const v = mix(clamp(0.5 + 0.5 * point.y, 0.44, 0.814 + 0.15 * (1 - smooth((d - 70) / 155))), 0.799, far)
    const off = behind || u < 0.035 || u > 0.965
    const x = clamp(u, 0.044, 0.956)
    const pulse = 0.5 + 0.5 * cos(t * 3.06)
    const swell = 0.72 + 0.28 * cos(t * 1.37 + 0.3)
    const brightness = 0.49 + 0.35 * pulse + 0.55 * swell * pulse ** 4
    const fade = off ? 1 : 0.18 + 0.82 * smooth((d - 26) / 50)
    uni.beacon.value.set(x, v, brightness * (off ? 0.48 : fade), off ? 0.36 : fade)
    if (corner.hidden === off) corner.hidden = !off
    if (off) {
      corner.style.top = (100 * (1 - v)).toFixed(1) + '%'
      const right = u > 0.5
      if (corner.textContent === (right ? '›' : '‹')) return
      corner.textContent = right ? '›' : '‹'
      corner.style.left = right ? 'auto' : '2.1%'
      corner.style.right = right ? '2.1%' : 'auto'
    }
  }
  function stop(h, run) {
    const a = run.bearing
    Object.assign(arrival, {
      a,
      x: h.x,
      z: h.z,
      initial: h.a,
      length: clamp(h.v * 0.52, 8.2, 11.36),
      side: wrap(a - h.a) < 0 ? -1 : 1,
    })
    run.elapsed = 0
  }
  function park(h, run, dt) {
    const { a, x, z, initial, length } = arrival,
      t = run.elapsed
    const u = clamp(t / 1.36),
      p = 1 - (1 - u) ** 3
    h.x = x + length * p * sin(a)
    h.z = z - length * p * cos(a)
    h.a = initial + wrap(a - initial) * smooth(u)
    h.traveled += h.v * dt
    h.v = (length * 3 * (1 - u) ** 2) / 1.36
    h.dx = h.v * sin(h.a)
    h.dz = -h.v * cos(h.a)
    h.impactRoll *= Math.exp(-7.4 * dt)
    h.bounce = 0.082 * sin(12 * t) * Math.exp(-t * 3)
    h.kick *= Math.exp(-12 * dt)
    h.boost = 0
  }
  function stage(h, run) {
    const t = run.elapsed,
      { a, side } = arrival
    const sn = sin(a),
      cs = cos(a)
    const at = (x, z, y) => point.set(h.x + side * x * cs + z * sn, h.y + y, h.z + side * x * sn - z * cs)
    const pan = smooth(t / 2.66)
    camera.position.lerp(at(8.7 + 1.37 * pan, 1.6 + 1.64 * smooth((t - 2) / 4), 2.36), pan)
    const aim = at(1.65, 4.76 + 3.01 * smooth((t - 2.3) / 3), 1.08)
    const old = camera.quaternion.clone()
    camera.lookAt(aim)
    camera.quaternion.slerp(old, 1 - pan)
    for (let i = 0; i < 2; i++) {
      const life = t - 1.06 - i * 0.56
      if (life < 0) continue
      const leap = clamp(life / 0.34)
      const u = clamp((life - 0.26) / 3.2)
      const p = u * (1.46 - 0.46 * u)
      const front = mix(0.31 - i * 1.1, haven.r - arrival.length - 4.15 - i * 1.94, p)
      const right = h.W - 0.12 + 0.98 * smooth(leap) + 1.17 * sin(Math.PI * p) + i * 0.21 * p - 1.61 * p * p
      const v = at(right, front, 0)
      const turn = i ? -0.42 : 2.21
      const facing = mix(0.39 * cos(p * Math.PI) + 0.83 * (1 - leap), turn, smooth((life - 3.12) / 0.7))
      pair[i].walk(
        v.x,
        v.z,
        a + side * facing,
        p * TAU * 4.35 + i,
        smooth(life / 0.24) * (1 - smooth((u - 0.83) / 0.17)),
        1 - smooth(leap),
      )
    }
  }
  hide()
  return { show, hide, stop, park, stage }
}
