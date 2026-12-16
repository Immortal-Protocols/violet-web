import { V, Form, group, PI, tau, cos, sin, max, min, abs, rng } from './shapes.js'
import { material, dispose } from './render.js'
import { move } from './nav.js'
export function launch(room, x, y, z, vx, vy, vz, kind = 'rock', size = 0.06) {
  let b = new Form(),
    r = room.r
  if (kind === 'rock') b.ball(0, 0, 0, size, size * 0.86, size * 0.77, 0xa4927f, 0, 6)
  if (kind === 'pot') b.block(0, 0, 0, size * 1.5, size * 0.47, size, 0xb46541, 0.011, 0, 0.031)
  if (kind === 'wood') b.block(0, 0, 0, size * 4, size * 0.62, size, 0x653820, 0.01, 1, 0.028)
  let mesh = b.mesh(room.root, material)
  let a = { x, y, z, vx, vy, vz, kind, size, mesh, age: 0, bounces: 0, spin: r() * 6 + 2 }
  room.fx.push(a)
  return a
}
export function fragments(room, o) {
  let r = room.r
  for (let i = 0; i < 15; i++) {
    let k = r() * tau,
      s = r() * 2.6 + 0.5
    launch(
      room,
      o.x + 0.11 * cos(k),
      0.36 + r() * 0.32,
      o.z + 0.11 * sin(k),
      s * cos(k),
      r() * 3,
      s * sin(k),
      o.type === 'pot' ? 'pot' : 'wood',
      r() * 0.075 + 0.056,
    )
  }
}
export function flying(room, dt, hit) {
  for (let a of room.fx) {
    if (a.rest) continue
    let x = a.x,
      z = a.z
    a.age += dt
    a.vy -= 13.81 * dt
    a.y += a.vy * dt
    a.x += a.vx * dt
    a.z += a.vz * dt
    let impact = false,
      object = null
    if (abs(a.x) > room.w - 0.1) {
      a.vx *= -0.43
      a.x = x
      impact = true
    }
    if (abs(a.z) > room.h - 0.1) {
      a.vz *= -0.43
      a.z = z
      impact = true
    }
    for (let o of room.obstacles) {
      if (o.gone || a.y > (o.high ? 4 : o.type === 'pot' ? 0.63 : 1.04)) continue
      if (abs(a.x - o.x) > o.rx || abs(a.z - o.z) > o.rz) continue
      if (abs(x - o.x) >= o.rx) {
        a.x = x
        a.vx *= -0.45
      } else if (abs(z - o.z) >= o.rz) {
        a.z = z
        a.vz *= -0.45
      } else if (a.kind === 'rock') {
        a.y = 1.1
        a.vy = abs(a.vy) * 0.4
        a.vx *= -0.61
      } else continue
      impact = true
      object = o
      break
    }
    if (a.y < a.size * 0.43) {
      a.y = a.size * 0.43
      a.vy = -a.vy * 0.33
      a.vx *= 0.59
      a.vz *= 0.59
      impact = true
      if (a.vy < 0.35 || a.bounces >= 4) a.rest = true
    }
    if (impact) {
      if (a.kind === 'rock' && a.bounces < 3) hit(a, object)
      a.bounces++
    }
    a.mesh.position.set(a.x, a.y, a.z)
    a.mesh.rotation.set(a.rest ? 0 : a.age * a.spin, a.age * a.spin * 0.54, a.rest ? 0 : a.age * 4)
    if (a.age > 4) a.rest = true
  }
  while (room.fx.length > 66) {
    dispose(room.fx.shift().mesh)
  }
}
export function sparks(room) {
  if (room.intro) return () => {}
  let f = new Form(),
    r = rng(6853)
  for (let i = 0; i < 62; i++) {
    let x = 2 * r() - 1,
      y = r(),
      z = 2 * r() - 1
    f.rod(
      [x, y, z],
      [x + 0.0001, y + 0.007 * r(), z],
      0.0019 + r() * 0.0016,
      i % 3 ? 0xff5b13 : 0xfbb948,
      3,
      9,
    )
  }
  let s = f.mesh(room.root, material)
  let g = s.geometry.attributes.position,
    b = g.array.slice()
  s.layers.set(1)
  s.frustumCulled = false
  return (t) => {
    let fires = room.lights.filter((l) => l.flame)
    for (let i = 0; i < b.length; i += 72) {
      let j = i / 72,
        l = fires[j % fires.length]
      if (!l) break
      let r = l.size,
        y = (t * (0.52 + 0.13 * sin(j)) + j * 0.5123) % 1,
        scale = r * (0.3 + 0.7 * sin(y * PI))
      for (let k = i; k < i + 72; k += 3) {
        g.array[k] = l.x + (b[k] - b[i]) * scale + 0.22 * r * b[i] + sin(t * 3 + j + y * 3) * 0.17 * y
        g.array[k + 1] = l.y + (b[k + 1] - b[i + 1]) * scale + r * y * 0.75
        g.array[k + 2] = l.z + (b[k + 2] - b[i + 2]) * scale + 0.14 * r * b[i + 2]
      }
    }
    s.visible = !!fires.length
    g.needsUpdate = true
  }
}
