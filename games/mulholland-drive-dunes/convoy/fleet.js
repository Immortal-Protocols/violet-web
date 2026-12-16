import { pulse } from './foley.js'
import {
  T,
  scene,
  group,
  mesh,
  Build,
  mat,
  PI,
  TAU,
  rng,
  sin,
  cos,
  min,
  max,
  damp,
  clamp,
  wrap,
  atan2,
  hypot,
  abs,
} from './core.js'
import { signs, wheel, bar, tip, coal, tire, bone, steel, rust, red, chrome, salt } from './hardware.js'
import { band } from './pit.js'
import { restore } from './scrap.js'
import { outlier } from './outriders.js'
import { small } from './pursuers.js'
import { truck } from './rigs.js'
import { makeRattler, makeFirebrand } from './firebrand.js'
import { flame } from './strobes.js'

export const lineup = [
  ['rig', 'War Rig'],
  ['doof', 'Doof Wagon'],
  ['giga', 'Gigahorse'],
  ['peace', 'Peacemaker'],
  ['rock', 'Plymouth Rock'],
  ['pursuit', 'Interceptor'],
  ['nux', 'Nux Car'],
  ['big', 'Bigfoot'],
  ['razor', 'Razor Cola'],
  ['eater', 'People Eater'],
  ['pole', 'Polecat'],
  ['elvis', 'Elvis'],
  ['fdk', 'FDK'],
  ['mack', 'Mack'],
  ['plough', 'Ploughboy'],
  ['frank', 'Cranky Frank'],
  ['buick', 'Buick'],
  ['prince', 'Prince Valiant'],
  ['claw', 'Cuda'],
  ['fire4', 'Firecar No 4'],
  ['dodge', 'Dodge'],
  ['bug', 'Buggy 9'],
  ['med', 'Tyre Medic'],
  ['bones', 'Bones'],
  ['carrier', 'Car Carrier'],
  ['digger', 'Buzzard Excavator'],
  ['rhino', 'Rhino'],
  ['blitz', 'Blitz Buggy'],
  ['scout', 'The Scout'],
  ['jerry', 'Jerry Can'],
]
const cache = new Map(),
  rubber = new Map()
export function spec(id) {
  if (cache.has(id)) return cache.get(id)
  const b = new Build(),
    f = { id, W: 1, L: 2.4, height: 2, mass: 1, spike: 0.38, axes: [], seat: [0, 2, 0] }
  if (['rig', 'doof', 'mack', 'eater', 'carrier'].includes(id)) truck(id, b, f)
  else if (['digger', 'rhino', 'blitz', 'scout', 'jerry'].includes(id)) outlier(id, b, f)
  else small(id, b, f)
  f.geo = b.geo()
  if (f.trailer) {
    f.trailer.geo = f.trailer.b.geo()
    delete f.trailer.b
  }
  cache.set(id, f)
  return f
}
function tyres(c, parent, axes, spike) {
  for (const [z, r, w, dx] of axes)
    for (const s of signs) {
      let key = [r, w, s, spike].join()
      if (!rubber.has(key)) rubber.set(key, wheel(r, w, s, spike))
      let m = mesh(rubber.get(key), parent)
      m.position.set(s * dx, r, z)
      m.rotation.order = 'YXZ'
      c.wheels.push({ m, r, s, steers: z < 0 && parent === c.root })
    }
}
const shoe = new Build()
  .box(0, 0, 0, 0.55, 0.082, 0.176, 0x50433a, 3)
  .box(0, -0.044, 0, 0.52, 0.038, 0.049, 0xaaa08c, 8)
  .geo()
function belt(parent) {
  let m = new T.InstancedMesh(shoe, mat, 124)
  parent.add(m)
  m.frustumCulled = false
  const path = [
    [-1.847, 0.055],
    [1.847, 0.055],
    [2.455, 0.67],
    [2.557, 1],
    [2.361, 1.275],
    [2.13, 1.356],
    [-2.14, 1.35],
    [-2.49, 1.17],
    [-2.58, 0.862],
    [-2.466, 0.67],
    [-1.847, 0.055],
  ]
  let length = 0
  const line = path.slice(1).map(([z, y], i) => {
    let dz = z - path[i][0],
      dy = y - path[i][1],
      a = atan2(dy, dz)
    length += hypot(dz, dy)
    return { z, y, a, end: length }
  })
  let o = new T.Object3D()
  return (d) => {
    let k = 0
    for (let i = 0; i < 62; i++) {
      const p = (d + (i * length) / 62) % length
      const { z, y, a, end } = line.find((r) => p < r.end) || line[0]
      for (let s of signs) {
        o.position.set(s * 1.002, y + (p - end) * sin(a), z + (p - end) * cos(a))
        o.rotation.x = -a
        o.updateMatrix()
        m.setMatrixAt(k++, o.matrix)
      }
    }
    m.instanceMatrix.needsUpdate = true
  }
}
function lookout(friendly) {
  const b = new Build(),
    leather = 0x47332b,
    skin = friendly ? 0xce855a : 0xc6ac86,
    c = friendly ? red : leather
  b.tube([0, -0.131, 0.07], [0, 0.193, 0.06], 0.218, 0.152, coal, 0, 7, 0.77)
  b.tube([0, 0.172, 0.062], [0, 0.54, -0.049], 0.15, 0.234, c, 3, 7, 0.71)
  b.tube([0, 0.174, 0.062], [0, 0.23, 0.05], 0.17, 0.164, coal, 0, 7, 0.75)
  for (const s of signs) {
    bar(b, [s * 0.172, 0.532, -0.107], [-0.117 * s, 0.212, -0.061], 0.029, leather)
    b.tube([s * 0.225, 0.519, -0.053], [s * 0.31, 0.279, -0.152], 0.09, 0.055, skin, 0, 6)
    b.tube([s * 0.316, 0.278, -0.15], [s * 0.119, 0.419, -0.379], 0.073, 0.052, leather, 0, 6)
    b.tube([s * 0.127, 0.431, -0.389], [s * 0.095, 0.439, -0.413], 0.061, 0.067, skin, 0, 6)
    b.tube([s * 0.119, 0.063, 0.05], [s * 0.245, 0.088, -0.224], 0.132, 0.116, coal, 0, 7)
  }
  bar(b, [0, 0.516, -0.092], [0, 0.678, -0.13], 0.091, skin)
  b.tube([0, 0.644, -0.123], [0, 0.811, -0.113], 0.116, 0.148, skin, 0, 8, 1.075)
  b.tube([0, 0.79, -0.106], [0, 0.902, -0.097], 0.155, 0.074, friendly ? 0x37211b : bone, 0, 8)
  b.box(0, 0.765, -0.249, 0.243, 0.065, 0.042, tire)
  for (let s of signs) b.box(0.068 * s, 0.762, -0.274, 0.065, 0.037, 0.014, 0xc68238, 8)
  b.tube([0, 0.62, -0.115], [0, 0.717, -0.107], 0.16, 0.153, friendly ? 0x842610 : coal, 0, 7, 1.11)
  if (friendly)
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 0.054
      let last = [
        [x - 0.052, 0.814, -0.013, 0, 0],
        [x + 0.052, 0.814, -0.013, 0, 1],
      ]
      for (let i = 1; i < 8; i++) {
        let u = i / 7,
          y = 0.81 - 0.137 * u + 0.037 * sin(u * 5 + j),
          z = 0.635 * u
        let next = [
          [x - 0.045, y, z, u * 0.6, j],
          [x + 0.036, y - 0.067, z, u * 0.6, j + 1],
        ]
        b.q(last[0], last[1], next[1], next[0], j % 2 ? 0x462f23 : 0x231719, 72)
        last = next
      }
    }
  return b.geo()
}
const crew = [lookout(false), lookout(true)],
  r = new Build(),
  f = new Build()
makeRattler(r)
makeFirebrand(f)
const arms = [r.geo(), f.geo()]
function gunner(c, hero) {
  const g = group(c.shell)
  g.position.set(...c.seat)
  const body = mesh(crew[+hero], g)
  const mount = group(g)
  mount.position.set(0, 0.447, -0.23)
  let tools = arms.map((p) => mesh(p, mount))
  const tip = group(mount)
  tip.position.set(0, 0.04, -0.81)
  c.rider = { g, body, mount, tools, tip }
}
let boom = new Build()
bar(boom, [0, 0, 0], [0, 5.76, 0], 0.051, steel)
for (let i = 0; i < 5; i++) bar(boom, [0, i + 0.4, 0], [0, i + 0.53, 0], 0.069, i % 2 ? red : salt)
bar(boom, [-0.33, 5.47, 0], [0.33, 5.47, 0], 0.06, coal)
const rod = boom.geo()
// Irregular tapered clusters detach and climb out of each side of the speaker stack.
const flameGeo = Array.from({ length: 4 }, (_, k) => {
  const b = new Build(),
    r = rng(561 + k)
  for (let i = 0; i < 34; i++) {
    let u = r(),
      d = 0.071 + u * 0.54,
      x = (r() - 0.5) * d * 1.56,
      y = (r() - 0.4) * d * 1.26 + u * u * 0.412
    const warm = i % 4 === 0 ? 0xffe386 : i % 3 ? 0xf76b0a : 0xc6390d
    b.tube(
      [x * 0.754, y, -u * 2],
      [x + 0.236 * (r() - 0.5), y + 0.351 * r(), -u * 2 - 0.726 * r()],
      (0.057 + 0.123 * r()) * (1.3 - u),
      0.001,
      warm,
      41,
      5,
    )
  }
  return b.geo()
})
function fireShow(c, s) {
  let boom = group(c.shell),
    p = group(boom)
  boom.position.set(c.jet[0] * s, c.jet[1], c.jet[2])
  const flames = Array.from({ length: 5 }, (_, i) => flame(p, i))
  const doof = c.id === 'doof',
    tongue = mesh(flameGeo[0], boom)
  tongue.layers.set(3)
  return (t, intro) => {
    let u = pulse(doof, t)
    let env = (intro ? 0.75 : 0) + (0.96 - (intro ? 0.64 : 0)) * Math.pow(sin(u * PI), 0.54)
    c.heat = c.dead ? 0 : env * (doof ? 0.82 : 0.435)
    if (c.dead || env < 0.02) {
      boom.visible = false
      return
    }
    boom.visible = true
    const frame = Math.floor(t * 18)
    boom.rotation.set(0.386 + 0.08 * sin(t * 7), -s * (doof ? 0.776 : 0.163), 0)
    p.rotation.z = frame * 1.37
    tongue.geometry = flameGeo[frame % 4]
    tongue.position.z = -1.05 * env
    tongue.scale.setScalar((doof ? 2.184 : 1.16) * env)
    for (let j = 0; j < 5; j++) {
      let q = flames[j],
        a = j * 1.571
      q.rotation.set(j ? 0.289 * sin(a) : 0, j ? 0.302 * cos(a) : 0, a)
      let size = (doof ? 1.24 : 0.78) * env * (0.92 + 0.193 * sin(frame * 3 + j * 5.21))
      q.scale.set(2.704 * size, 2.7 * size, (j ? 7.853 : 5.007) * size)
    }
  }
}
// The exhaust flickers on individual frames while the boost pressure decays.
function exhaust(c) {
  const beams = signs.map((side) => {
    const jet = group(c.bed || c.shell),
      tail = c.rear || c
    jet.position.set(side * tail.W * 0.625, c.bike ? 0.52 : tail.W * 0.672, tail.L - 0.12)
    jet.rotation.set(0.067, PI + side * 0.147, 0, 'YXZ')
    const a = flame(jet, 0),
      b = mesh(flameGeo[side < 0 ? 1 : 2], jet)
    b.layers.set(3)
    return { jet, a, b, side }
  })
  return (t) => {
    for (let { jet, a, b, side } of beams) {
      jet.visible = !!(c.player && c.boost > 0.01)
      if (!jet.visible) continue
      const frame = Math.floor(t * 23),
        scale = (c.bike ? 0.52 : c.mass > 2 ? 1.14 : 0.91) * c.boost
      const f = scale * (0.82 + 0.24 * sin(frame * 4.41 + side))
      a.scale.set(f, f, 2.18 * f)
      b.geometry = flameGeo[(frame + side + 1) % 4]
      b.position.z = -f * 0.47
      b.scale.set(scale * 0.91, scale * 0.61, 1.46 * f)
    }
  }
}
const stock = new Map()
export function release(c) {
  restore(c)
  scene.remove(c.root)
  if (!stock.has(c.id)) stock.set(c.id, [])
  stock.get(c.id).push(c)
}
export function vehicle(id, player = false) {
  let c = stock.get(id)?.pop()
  if (!c) {
    c = { ...spec(id), root: group(), wheels: [], jets: [] }
    c.shell = mesh(c.geo, c.root)
    tyres(c, c.root, c.axes, c.spike)
    if (c.id === 'doof') c.band = band(c.shell)
    if (c.track) c.belt = belt(c.root)
    if (c.trailer) {
      const a = c.trailer
      c.hinge = group(c.root)
      c.hinge.position.z = a.hitch
      const chassis = (c.bed = group(c.hinge))
      chassis.position.z = a.L + 0.18
      c.tank = mesh(a.geo, chassis)
      tyres(c, chassis, a.axes, 0.305)
      c.rear = { W: a.W, L: a.L, owner: c, spike: 0.305 }
    }
    if (c.pole) {
      c.poleArm = mesh(rod, c.shell)
      c.poleArm.position.set(0, 1.5, 1.687)
      mesh(crew[0], c.poleArm).position.y = 5.57
    }
    if (c.jet) c.jets = (c.jetpair ? signs : [1]).map((s) => fireShow(c, s))
    gunner(c, player)
  }
  if (player && !c.exhaust) c.exhaust = exhaust(c)
  for (const { m } of c.wheels) m.visible = true
  c.rider.body.geometry = crew[+player]
  scene.add(c.root)
  return Object.assign(c, {
    crumple: 0,
    hubLoss: 0,
    grip: 1,
    impactRoll: 0,
    yawRate: 0,
    boost: 0,
    mass: spec(id).mass,
    cutoff: false,
    left: false,
    player,
    x: 0,
    z: 0,
    y: 0,
    v: 0,
    dx: 0,
    dz: 0,
    a: 0,
    angle: 0,
    bank: 0,
    bounce: 0,
    kick: 0,
    hurt: 0,
    dead: 0,
    age: 0,
    scars: 0,
    stage: 0,
    limit: Math.round(9 + spec(id).mass * 6),
    stun: 0,
    spin: 0,
    traveled: 0,
    tow: 0,
    last: 0,
    boom: 0,
    visible: true,
    aim: 0,
    pitch: 0,
    alt: false,
  })
}
export function trailer(c, dt) {
  if (!c.rear) return
  const a = c.trailer,
    b = c.rear
  c.tow = c.a + clamp(wrap(c.tow - c.a) * Math.exp((-dt * c.v) / (a.L + 1.65)), -0.984, 0.984)
  b.x = c.x - sin(c.a) * a.hitch - sin(c.tow) * (a.L + 0.18)
  b.z = c.z + cos(c.a) * a.hitch + cos(c.tow) * (a.L + 0.18)
  b.a = c.tow
  b.v = c.v
  b.dead = c.dead
}
export function pose(c, t, steer, intro) {
  const { root, shell, rider: g } = c
  if (c.band) c.band(t)
  if (c.exhaust) c.exhaust(t)
  const limp = c.hubLoss && !c.dead ? c.wobble * 0.106 : 0
  root.position.set(c.x, c.y, c.z)
  root.rotation.set(c.slope || 0, -c.a, c.bank + (c.cross || 0) - (c.bike ? 0.392 * steer : 0), 'YXZ')
  shell.position.y = -abs(limp) * 1.35 + 0.026 * sin(c.traveled * 1.41) + c.bounce
  shell.rotation.set(
    0.013 * sin(c.traveled * 0.833) + c.kick * 0.064,
    0,
    c.impactRoll - limp - 0.064 * steer + 0.014 * cos(c.traveled * 1.725),
  )
  if (c.hinge) {
    c.hinge.rotation.y = c.a - c.tow
    c.hinge.position.y = aftRise(c)
    c.bed.rotation.x = (c.rear.slope || 0) - (c.slope || 0)
    c.bed.rotation.z = (c.rear.cross || 0) - (c.cross || 0)
    c.tank.rotation.z = 0.094 * clamp(c.a - c.tow, -0.85, 0.85)
  }
  for (let { m, r, s, steers } of c.wheels) {
    m.rotation.x = -c.traveled / r
    if (steers) m.rotation.y = -steer * 0.355
  }
  if (c.belt) c.belt(c.traveled)
  if (c.poleArm) c.poleArm.rotation.z = 0.76 * sin(t * 2.74) + steer * 0.385
  g.g.rotation.y = -c.aim
  g.body.rotation.x = c.kick * 0.13 + 0.057 * sin(t * 5.63 + c.x * 0.043)
  g.tools[0].visible = !c.alt
  g.tools[1].visible = c.alt
  g.mount.rotation.x = c.pitch + c.kick * 0.118
  g.mount.position.z = -0.23 + c.kick * 0.17
  g.tip.position.z = c.alt ? -1.19 : -0.81
  for (const jets of c.jets) jets(t, intro)
}

function aftRise(c) {
  return (
    c.rear.y -
    c.y +
    (c.slope || 0) * (c.trailer.hitch + cos(c.a - c.tow) * (c.trailer.L + 0.18)) -
    (c.cross || 0) * sin(c.a - c.tow) * (c.trailer.L + 0.18)
  )
}
