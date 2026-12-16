import * as T from 'three'
import fs from 'node:fs'
let file = process.argv[2] || '07_01'
let asf = fs.readFileSync(file.split('_')[0] + '.asf', 'utf8')
const v = (...args) => new T.Vector3(...args),
  q = () => new T.Quaternion()
function rot(x = 0, y = 0, z = 0) {
  return q().setFromEuler(new T.Euler((x * Math.PI) / 180, (y * Math.PI) / 180, (z * Math.PI) / 180, 'ZYX'))
}
let bones = {}
for (const str of asf
  .split(':bonedata')[1]
  .split(':hierarchy')[0]
  .matchAll(/begin([\s\S]+?)end/g)) {
  let table = Object.fromEntries(
    str[1]
      .trim()
      .split(/\r?\n/)
      .map((a) => a.trim().split(/\s+/))
      .map(([k, ...x]) => [k, x]),
  )
  bones[table.name[0]] = {
    dir: v(...table.direction.map(Number)).multiplyScalar(+table.length[0]),
    angle: rot(...table.axis.map(Number)),
    dof: table.dof || [],
  }
}
let tree = asf
  .split(':hierarchy')[1]
  .split('begin')[1]
  .split('end')[0]
  .trim()
  .split(/\r?\n/)
  .map((a) => a.trim().split(/\s+/))
let frames = [],
  f
for (let row of fs.readFileSync(file + '.amc', 'utf8').split(/\r?\n/)) {
  const [k, ...raw] = row.trim().split(/\s+/),
    a = raw.map(Number)
  if (+k > 0) {
    f = {}
    frames.push(f)
  } else if (f) f[k] = a
}
let samples = frames.map((f) => {
  let P = { root: v(...f.root) },
    Q = { root: rot(...f.root.slice(3)) }
  for (let [parent, ...children] of tree)
    for (let name of children) {
      let { dir, angle, dof } = bones[name]
      let m = rot(...['rx', 'ry', 'rz'].map((a) => f[name]?.[dof.indexOf(a)] || 0))
      Q[name] = Q[parent].clone().multiply(angle).multiply(m).multiply(angle.clone().invert())
      P[name] = dir.clone().applyQuaternion(Q[name]).add(P[parent])
    }
  return P
})
const sub = (a, b) => a.clone().sub(b)
const atan = Math.atan2,
  len = bones.lfemur.dir.length() + bones.ltibia.dir.length(),
  scale = 0.849 / len
const phi = (v) => atan(v.x, v.z)
const data = samples.map((frame) => {
  const hips = frame.lhipjoint.clone().lerp(frame.rhipjoint, 0.5)
  const hip = sub(frame.lhipjoint, frame.rhipjoint),
    chest = sub(frame.lclavicle, frame.rclavicle)
  // Anatomical facing is stable even when the route describes an arc.
  let hd =
    phi(hip.clone().normalize().multiplyScalar(0.46).addScaledVector(chest.clone().normalize(), 0.54)) -
    Math.PI / 2
  let Y = v(0, 1, 0),
    p = Object.fromEntries(
      Object.entries(frame).map(([k, a]) => [k, sub(a, hips).multiplyScalar(scale).applyAxisAngle(Y, -hd)]),
    )
  const twist = (a) => atan(-a.z, a.x),
    roll = (a) => atan(a.y, Math.hypot(a.x, a.z)),
    pitch = (a) => atan(a.z, a.y)
  const center = p.rclavicle.clone().lerp(p.lclavicle, 0.5)
  let legs = sub(p.lhipjoint, p.rhipjoint),
    arms = sub(p.lclavicle, p.rclavicle)
  const channels = [
    hips.y * scale,
    twist(legs),
    roll(legs),
    twist(arms),
    roll(arms),
    pitch(center),
    pitch(sub(p.head, p.thorax)),
    center.x,
    center.z,
  ]
  for (let tag of ['r', 'l']) {
    let side = tag === 'r' ? -1 : 1
    const wrist = sub(p[tag + 'radius'], p[tag + 'clavicle']),
      elbow = sub(p[tag + 'humerus'], p[tag + 'clavicle'])
    const foot = p[tag + 'tibia'],
      knee = p[tag + 'femur'],
      tip = sub(p[tag + 'foot'], foot)
    channels.push(
      foot.x,
      foot.z,
      foot.y + hips.y * scale,
      atan(-tip.y, tip.z),
      side * knee.x,
      knee.z,
      side * wrist.x,
      wrist.y,
      wrist.z,
      side * elbow.x,
      elbow.y,
      elbow.z,
      p[tag + 'clavicle'].y,
    )
  }
  return channels
})
const crouch = file === '17_03',
  N = 64
let keys = crouch ? [5950, 6077, 6224] : [121, 186, 251]
let poses = []
for (let i = 0; i <= N; i++) {
  let j = Math.round(
    keys[0] + (keys[1] - keys[0]) * Math.min(i / 32, 1) + (keys[2] - keys[1]) * Math.max(i / 32 - 1, 0),
  )
  poses.push(
    data[j].map((x, k) => {
      let y = 0
      for (let d = -5; d <= 5; d++) y += (data[j + d][k] * (6 - Math.abs(d))) / 36
      return y
    }),
  )
}
const tracks = poses[0].map((x, k) => {
  const a = poses.slice(0, -1).map((p, i) => p[k] + ((x - poses[N][k]) * i) / N)
  const avg = a.reduce((x, y) => x + y) / N
  return a.map((v, i) => Math.round((v - avg) * 10000))
})
const frame = Array.from({ length: N }, (_, j) => tracks.map((T) => T[(j + (crouch ? 32 : 0)) % N]))
console.log(
  file,
  'bounds',
  ...tracks.map((a) => [Math.round(Math.min(...a) / 100), Math.round(Math.max(...a) / 100)].join('..')),
)
console.log(frame.filter((_, n) => n % 16 === 0).map((a) => a.slice(9, 22).map((v) => Math.round(v / 100))))
fs.writeFileSync(file + '.txt', JSON.stringify(frame))
