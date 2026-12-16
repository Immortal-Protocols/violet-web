import { grilleCrew, salute } from './rack.js'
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
  sin,
  cos,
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
import { torchMesh, expose } from './cels.js'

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
// The cadence matches the speaker beat. The two jets use different cels.
function fireShow(c, side) {
  const jet = torchMesh(c.shell)
  const doof = c.id === 'doof'
  jet.position.set(c.jet[0] * side, c.jet[1], c.jet[2])
  return (t, intro) => {
    const u = pulse(doof, t)
    const env = (intro ? 0.66 : 0) + (intro ? 0.38 : 0.98) * Math.pow(sin(u * PI), 0.58)
    c.heat = c.dead ? 0 : env * (doof ? 1.32 : 0.81) * (0.96 + 0.095 * sin(Math.floor(t * 16) * 2.1))
    jet.visible = !c.dead && env > 0.025
    if (!jet.visible) return
    expose(jet, t, side < 0 ? 4 : 0)
    const size = doof ? 1.07 : 0.61
    jet.rotation.set(0.437 + 0.068 * sin(t * 6.3 + side * 0.23), -side * (doof ? 0.776 : 0.163), 0)
    jet.scale.set(1.41 * size * env, 1.33 * size * env, size * env * (1.04 + 0.073 * sin(t * 9 + side)))
  }
}
function exhaust(c) {
  const beams = signs.map((side) => {
    const tail = c.rear || c,
      jet = torchMesh(c.bed || c.shell)
    jet.position.set(side * tail.W * 0.625, c.bike ? 0.52 : tail.W * 0.672, tail.L - 0.12)
    jet.rotation.set(0.067, PI + side * 0.147, 0, 'YXZ')
    return { jet, side }
  })
  return (t) => {
    for (const { jet, side } of beams) {
      jet.visible = !!(c.player && c.boost > 0.01)
      if (!jet.visible) continue
      expose(jet, t * 1.47, side > 0 ? 2 : 9)
      const size = (c.bike ? 0.52 : c.mass > 2 ? 1.14 : 0.91) * c.boost
      jet.scale.set(size * 0.56, size * 0.57, size * 0.684)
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
    c.grilleCrew = grilleCrew(c)
    c.salute = salute(c)
    gunner(c, player)
  }
  if (player && !c.exhaust) c.exhaust = exhaust(c)
  for (const { m } of c.wheels) m.visible = true
  c.rider.body.geometry = crew[+player]
  if (c.poleArm) c.poleArm.visible = c.poleArm.children[0].visible = true
  c.root.visible = true
  scene.add(c.root)
  return Object.assign(c, {
    crumple: 0,
    crewHits: 0,
    riderOut: false,
    fall: 0,
    engaged: false,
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
    whirled: false,
    updraft: null,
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
  if (c.band) c.band(c.dead ? t - (3.6 - c.dead) : t, c.dead, intro, c.player)
  c.grilleCrew?.(t, steer)
  c.salute?.(t)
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
  g.g.visible = c.fall < 1
  g.g.rotation.x = c.fall * 1.63
  g.g.position.y = c.seat[1] - 0.57 * c.fall * c.fall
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
