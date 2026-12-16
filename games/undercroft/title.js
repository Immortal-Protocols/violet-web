import { Form, group, PI, sin, cos, max, min, rng, smooth } from './shapes.js'
import { render, scene, camera, material, dispose, fire } from './render.js'
import { Surface } from './portrait.js'
import { makeActor, pose } from './actors.js'
import { finishRig } from './rig.js'
import { arch, chain, sconce, shade } from './rooms.js'
import { ashlar, relief, stringCourse } from './masonry.js'
import { imprint } from './pigment.js'

function lettering(parent) {
  const f = new Surface(),
    map = new Map()
  for (let i = 0; i < imprint.length; i += 4) {
    let x = imprint[i] + 256 * (imprint[i + 1] & 1),
      y = (imprint[i + 1] >> 1) + 128 * (imprint[i + 2] & 1)
    let d = (imprint[i + 2] >> 1) / 3,
      m = imprint[i + 3] / 255
    let z = 2.7 * Math.sqrt(d) + 1.8 * sin(x * 0.066) * cos(y * 0.152)
    let ii = f.pt(
      [(x - 162) / 300, (115 - y) / 300, z / 300],
      [1.327 * m + 0.185, 1.105 * m + 0.121, 0.779 * m + 0.06],
      18,
    )
    map.set(x + y * 320, ii)
  }
  for (let [idx, a] of map) {
    let b = map.get(idx + 1),
      c = map.get(idx + 320),
      d = map.get(idx + 321)
    if (b != null && c != null) {
      f.i.push(a, c, b)
      if (d != null) f.i.push(b, c, d)
    } else if (b != null && d != null) f.i.push(a, d, b)
    else if (c != null && d != null) f.i.push(a, c, d)
  }
  // The carved metal has a narrow oxidised bevel under the gilded face.
  // Build a recessed contour from the same sampled letter profiles.
  const band = new Map()
  for (const idx of map.keys()) {
    if (map.has(idx - 1) && map.has(idx + 1) && map.has(idx + 320) && map.has(idx - 320)) continue
    for (let dx = -4; dx <= 4; dx++)
      for (let dy = -4; dy <= 5; dy++) {
        let dist = Math.hypot(dx, dy - 1)
        if (dist > 4.1) continue
        let j = idx + dx + dy * 320
        band.set(j, min(band.get(j) ?? 10, dist))
      }
  }
  const edge = new Map()
  for (const [j, d] of band) {
    let x = j % 320,
      y = Math.floor(j / 320),
      m = 0.13 - 0.019 * d
    edge.set(j, f.pt([(x - 162) / 300, (115 - y) / 300, (-4 - d * 0.71) / 300], [m, m * 0.47, m * 0.23], 19))
  }
  for (const [j, a] of edge) {
    let b = edge.get(j + 1),
      c = edge.get(j + 320),
      d = edge.get(j + 321)
    if (b != null && c != null) f.i.push(a, c, b)
    if (b != null && c != null && d != null) f.i.push(b, c, d)
  }
  let mark = f.finish(parent, 'Violet · bird', false)
  mark.layers.set(1)
  return mark
}
// A continuous wide shot of the same actor and stonework used in play.
// Nothing from this set, including its fire or lights, enters a saved room.
export function frontispiece() {
  const root = group(scene),
    logo = lettering(root),
    f = new Form(),
    r = rng(671)
  const pale = 0xbc9065,
    ash = 0x957258
  let age = 0
  const player = {
    x: 0.16,
    y: 0,
    z: 0.45,
    yaw: -0.293,
    model: makeActor(root),
    carry: 0,
    hidden: true,
    glow: 0,
    side: 1,
    stride: 0,
    gait: 0,
    duck: 0,
  }
  f.block(0, -0.153, -0.6, 4.75, 0.22, 9, 0x33261c)
  for (let i = 0; i < 26; i++) {
    const z = -4.721 + i * 0.318
    for (let x = -2.06 - 0.24 * (i % 2); x < 1.98;) {
      const w = 0.32 + 0.17 * r()
      ashlar(
        f,
        x + w * 0.5,
        0.008 * r(),
        z,
        w - 0.009,
        0.309,
        shade(0xad8865, 0.82 + 0.285 * r()),
        0.026,
        true,
      )
      x += w
    }
  }
  for (let s of [-1, 1]) {
    f.at(s * 1.852, 0, 0, (-s * PI) / 2)
    f.block(0, 2.41, -0.19, 10, 5, 0.231, 0x2e1913)
    for (let i = 0; i < 14; i++) {
      for (let x = -4.71 - 0.36 * (i % 2); x < 4.95;) {
        const w = 0.62 + r() * 0.419
        ashlar(
          f,
          x + w / 2,
          0.186 + i * 0.373,
          0.065 * r(),
          w - 0.01,
          0.366,
          shade(ash, 0.831 + r() * 0.264),
          0.036,
        )
        x += w
      }
    }
    for (let y of [0.338, 0.74, 3.087]) stringCourse(f, -4.6, 4.6, y, ash)
    for (let x of [-2.91, -0.9, 1.071, 3.204]) {
      for (let i = 0; i < 11; i++)
        f.block(x, i * 0.42 + 0.213, 0.084, 0.36, 0.41, 0.296, ash, 0.027, 0, 0.018)
      for (let y of [0.176, 0.37, 2.774, 2.968]) f.block(x, y, 0.125, 0.511, 0.159, 0.427, pale, 0.025)
    }
    if (s === -1) {
      relief(f, 0.041, 1.15, 0.07)
      chain(f, -1.45, 3.92, 0.258, 2.42)
    } else {
      sconce(f, -0.243, 1.821, 0.118)
      relief(f, 1.97, 1.061)
    }
  }
  f.at(0, 0, -1.724)
  arch(f, 1.304, 1.852, pale, 0.52)
  for (const s of [-1, 1]) f.block(s * 1.636, 2.18, -0.16, 0.646, 4.37, 0.324, ash, 0.028)
  f.block(0, 3.986, -0.19, 3.4, 1.718, 0.26, 0x422818)
  f.block(0, 2.21, -2.79, 4.53, 4.51, 0.46, 0x1e100c)
  f.mesh(root, material)
  fire(root, 0.532, -0.227, -2.283, 4.659, 5.15, 2.03, 17)
  const key = { x: 0.762, y: 1.534, z: -1.305, color: [1, 0.492, 0.18], power: 8 }
  const fill = { x: -1.256, y: 2.11, z: -0.354, color: [1, 0.591, 0.295], power: 1 }
  const side = { x: 1.384, y: 2.051, z: 0.24, color: [1, 0.573, 0.233], power: 2 }
  // Sparks are small triangular solids. Stagger the drifts in depth,
  // keep the foreground free of ash and let the stone cut them off.
  const ember = new Form(),
    paths = []
  for (let j = 0; j < 67; j++) {
    const x = (r() - 0.5) * 3.29,
      z = -1.396 + r() * 0.92,
      size = 0.004 + 0.007 * r()
    const a = ember.p.length
    ember.rod([x, 0, z], [x + 0.006, 0.015 + r() * 0.029, z], size, 0xff832a, 3, 9, size * 0.24)
    paths.push([a, ember.p.length, 0.212 + 0.193 * r(), r()])
  }
  const sparks = ember.mesh(root, material)
  sparks.layers.set(1)
  sparks.frustumCulled = false
  function embers(t) {
    const g = sparks.geometry.attributes.position
    for (const [a, b, v, phase] of paths) {
      const u = (phase + v * t) % 1
      for (let k = a; k < b; k += 3) {
        const dx = 0.127 * sin(phase * 41 + u * 7) + 0.291 * u * u
        g.setXYZ(k / 3, ember.p[k] + dx, ember.p[k + 1] + 3.88 * u, ember.p[k + 2] - 0.45 * u)
      }
    }
    g.needsUpdate = true
  }
  const feet = [[player.x, 5.87, player.z]]
  function draw(dt = 0) {
    age += dt
    const t = age,
      ratio = camera.aspect,
      portrait = ratio < 1
    const fit = min(1, ratio / 1.37)
    const cue = (t + 1.48) % 12.324
    const glance = smooth((cue - 4.14) / 1.68) * (1 - smooth((cue - 8.1) / 2.04))
    embers(t)
    player.look = -0.145 + 0.808 * glance + 0.052 * sin(t * 1.447)
    player.nod = 0.136 - 0.193 * glance + 0.018 * sin(t * 1.32)
    player.torque = -0.061 + 0.189 * glance
    pose(player, t)
    finishRig(player, t)
    const push = 0.069 * cos(t * 0.419)
    camera.position.set(
      (portrait ? 0.86 : 1.096) + 0.056 * sin(0.388 * t),
      portrait ? 2.11 : 2.76,
      (portrait ? 5.29 : 5.194) + push,
    )
    camera.lookAt(portrait ? 0.124 : -0.616 * fit, portrait ? 1.452 : 1.201, 0.29)
    camera.fov = portrait ? 47.5 : 36.91
    camera.updateProjectionMatrix()
    camera.userData.focus = 4.83
    const size = Math.tan((camera.fov * PI) / 360)
    logo.quaternion.copy(camera.quaternion)
    logo.position.set((portrait ? 0 : -0.264) * size * ratio, (portrait ? 0.322 : -0.034) * size, -0.5)
    logo.position.applyQuaternion(camera.quaternion).add(camera.position)
    logo.scale.setScalar(size * ratio * (portrait ? 0.759 : min(0.383, 0.624 / ratio)))
    key.power = 6.393 + 0.415 * sin(t * 5) + 0.691 * sin(t * 3.25) + 0.226 * cos(14 * t)
    key.x = 0.767 + 0.139 * cos(t * 3.162)
    fill.power = 1.02 + 0.129 * sin(t * 7)
    side.power = 1.223 + 0.134 * cos(t * 6.21)
    render(t, [key, fill, side], feet, 1, 0, 0, 0, 0, 0.12, true)
  }
  return {
    root,
    draw,
    close() {
      dispose(root)
    },
    get age() {
      return age
    },
  }
}
