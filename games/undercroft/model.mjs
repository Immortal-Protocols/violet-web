// Rebuild an editable high-detail character from the same geometry as the game.
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import assert from 'node:assert/strict'

const code = await build({
  stdin: {
    contents: "export {makeActor,pose} from './actors.js';export {finishRig} from './rig.js'",
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  external: ['three'],
  platform: 'node',
  format: 'cjs',
  plugins: [
    {
      name: 'model',
      setup(ctx) {
        ctx.onLoad({ filter: /render\.js$/ }, () => ({
          contents: 'export const material=null',
          loader: 'js',
        }))
      },
    },
  ],
})
const mod = { exports: {} }
new Function('module', 'require', code.outputFiles[0].text)(mod, createRequire(import.meta.url))
const { makeActor, pose, finishRig } = mod.exports
const scene = new T.Scene(),
  model = makeActor(scene, false, false, 0, false, true)
const { root, pelvis, head, spine, limbs, wick, cloth } = model
wick.removeFromParent()
root.name = 'Violet'
pelvis.name = 'Pelvis'
spine.name = 'Torso'
head.name = 'Head'
// Bake the runtime panel simulation to a smaller grid of cloth joints for
// interchange. The dense panel vertices interpolate four control points.
const { node, mesh, sides, rows } = cloth
const index = [],
  influence = [],
  grid = [],
  control = [pelvis]
for (let j = 0; j < rows; j += 3)
  for (let i = 0; i < sides; i += 4) {
    const b = new T.Bone(),
      n = j * sides + i
    b.name = 'Skirt_' + j + '_' + i
    b.position.copy(node[n].base)
    pelvis.add(b)
    grid.push({ b, n })
    control.push(b)
  }
const at = (i, j) => 1 + (Math.min((rows - 1) / 3, j) * sides) / 4 + (i % (sides / 4))
for (let j = 0; j < rows; j++)
  for (let i = 0; i < sides; i++) {
    const s = Math.floor(i / 4),
      t = Math.floor(j / 3),
      u = i / 4 - s,
      v = j / 3 - t
    index.push(at(s, t), at(s + 1, t), at(s, t + 1), at(s + 1, t + 1))
    influence.push((1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v)
    mesh.geometry.attributes.position.setXYZ(j * sides + i, ...node[j * sides + i].base.toArray())
  }
root.updateMatrixWorld(true)
const skirtGeo = mesh.geometry.clone()
skirtGeo.computeVertexNormals()
skirtGeo.setAttribute('skinIndex', new T.Uint16BufferAttribute(index, 4))
skirtGeo.setAttribute('skinWeight', new T.Float32BufferAttribute(influence, 4))
const skirt = new T.SkinnedMesh(skirtGeo)
skirt.bind(new T.Skeleton(control), new T.Matrix4())
mesh.removeFromParent()
root.add(skirt)
skirt.name = 'Linen_Skirt'
const state = {
  model,
  carry: 0,
  glow: 0,
  x: 0,
  z: 0,
  yaw: 0,
  stride: 0,
  gait: 0,
  twist: 0,
  duck: 0,
  reach: 0,
  grip: 0,
  cast: 0,
  hug: 0,
}
let nodes = [],
  serial = 0
root.traverse((o) => {
  if (!o.name) o.name = (o.isMesh ? 'Garment' : 'Joint') + '_' + ++serial
  o.name = T.PropertyBinding.sanitizeNodeName(o.name)
  if (!o.isMesh) nodes.push({ o, p: [], q: [] })
})
const lids = root.getObjectByName('Lids')
// Sample the same local bone transforms as gameplay. Remove forward travel
// from the exported walk cycles while keeping the foot plants in the solver.
function sample(name, duration, speed, duck) {
  const time = [],
    weights = [],
    tracks = []
  const frames = Math.round(30 * duration)
  for (const item of nodes) {
    item.p = []
    item.q = []
  }
  const moving = speed > 0
  Object.assign(state, { gait: +moving, stepBlend: +moving, stepLen: 0.714 - 0.115 * duck, duck })
  for (let i = moving ? -frames : 0; i <= frames; i++) {
    let t = (duration * i) / frames
    state.look = moving
      ? 0.036 * Math.sin((4 * Math.PI * t) / duration)
      : 0.116 * Math.sin((2 * Math.PI * t) / duration) - 0.072 * Math.sin((4 * Math.PI * t) / duration)
    state.z = t * speed
    state.stride = moving ? Math.PI * 4 * (1 + i / frames) : 0
    pose(state, t)
    finishRig(state, t)
    if (i < 0) continue
    for (let { b, n } of grid) b.position.fromBufferAttribute(mesh.geometry.attributes.position, n)
    const k = T.MathUtils.smootherstep(t, duration * (moving ? 0.917 : 0.86), duration)
    time.push(t)
    weights.push(lids.userData.closed)
    for (const { o, p, q } of nodes) {
      if (o === root) continue
      const position = o.position.clone(),
        rotation = o.quaternion.clone()
      if (k > 0) {
        position.lerp(new T.Vector3().fromArray(p), k)
        rotation.slerp(new T.Quaternion().fromArray(q), k)
      }
      p.push(...position)
      q.push(...rotation)
    }
  }
  for (const { o, p, q } of nodes) {
    if (o === root) continue
    for (const [values, dim, key, C] of [
      [q, 4, 'quaternion', T.QuaternionKeyframeTrack],
      [p, 3, 'position', T.VectorKeyframeTrack],
    ]) {
      if (values.some((v, i) => Math.abs(v - values[i % dim]) > 0.00001) || (moving && o.isBone))
        tracks.push(new C(o.name + '.' + key, time, values))
    }
  }
  tracks.push(new T.NumberKeyframeTrack(lids.name + '.morphTargetInfluences[Blink]', time, weights))
  return new T.AnimationClip(name, duration, tracks)
}
const clips = [
  sample('Idle', 11.84, 0, 0),
  sample('Walk', (4 * 0.714) / 1.562, 1.562, 0),
  sample('Sneak', (4 * 0.599) / 1.268, 1.268, 1),
]
Object.assign(state, { z: 0, duck: 0, gait: 0, stride: 0, stepBlend: 0 })
const blink = {}
model.locks(2.56)
for (let key of ['position', 'normal']) blink[key] = lids.geometry.attributes[key].clone()
state.look = 0
for (let i = 0; i < 16; i++) pose(state, i / 60)
pose(state, 0)
finishRig(state, 0)
for (let { b, n } of grid) b.position.fromBufferAttribute(mesh.geometry.attributes.position, n)
for (let key of ['position', 'normal']) {
  blink[key].name = 'Blink'
  lids.geometry.morphAttributes[key] = [blink[key]]
}
lids.updateMorphTargets()
// Replace the runtime material channels with PBR-compatible vertex reflectances.
const sm = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
function iris(x, y, t) {
  y -= 1.25
  const r = Math.hypot(x, y) / 16.18,
    a = Math.atan2(y, x)
  const vein = 0.153 * Math.sin(32 * a + 3 * r) + 0.18 * Math.sin(53 * a - 4 * r)
  const shade = 0.51 + (0.235 * y) / 16 + vein
  const ring = [0.117 + 0.314 * shade, 0.126 + 0.347 * shade, 0.169 + 0.369 * shade]
  const glint = 1 - sm(0.82, 3.29, Math.hypot(x - 3.05, y + 2.48))
  return ring.map((v, i) => {
    let c = T.MathUtils.lerp(0.034, v * (1 - 0.536 * sm(0.77, 1.016, r)), sm(0.327, 0.43, r))
    c = T.MathUtils.lerp(c, [0.621, 0.617, 0.666][i], sm(0.94, 1.06, r))
    return c * (0.42 + 0.579 * sm(0.006, 0.348, t)) + 0.651 * glint
  })
}
let faces = 0
root.traverse((o) => {
  if (!o.isMesh) return
  const g = o.geometry,
    { position, tint, kind } = g.attributes
  faces += (g.index?.count || position.count) / 3
  const c = new T.Color(),
    data = new Uint8Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    let id = kind.getX(i),
      rgb = [tint.getX(i), tint.getY(i), tint.getZ(i)]
    if (id === 16) rgb = iris(...rgb)
    let v = id === 14 || id === 15 ? 0.977 + 0.039 * Math.cos(i * 34.12) : 1
    c.setRGB(...rgb)
      .multiplyScalar(v)
      .convertSRGBToLinear()
    for (let [j, x] of [c.r, c.g, c.b].entries())
      data[i * 3 + j] = Math.round(255 * T.MathUtils.clamp(x, 0, 1))
  }
  g.setAttribute('color', new T.BufferAttribute(data, 3, true))
  g.deleteAttribute('tint')
  g.deleteAttribute('kind')
  const normal = g.getAttribute('normal')
  for (let i = 0; i < normal.count; i++)
    if (normal.getX(i) ** 2 + normal.getY(i) ** 2 + normal.getZ(i) ** 2 < 0.01) normal.setXYZ(i, 0, 1, 0)
  g.userData = {}
  o.userData = {}
  o.material = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: o === lids ? 0.55 : 0.89,
  })
  o.material.name = o.name + ' pigment'
  assert.ok(position.array.every(Number.isFinite))
})
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const binary = await new GLTFExporter().parseAsync(scene, {
  binary: true,
  animations: clips,
  onlyVisible: true,
})
let read = await new GLTFLoader().parseAsync(binary, '')
assert.deepEqual(
  read.animations.map((c) => c.name),
  ['Idle', 'Walk', 'Sneak'],
)
const skins = []
read.scene.traverse((o) => {
  if (o.isSkinnedMesh) skins.push(o)
})
assert.equal(skins.length, 2)
assert.ok(skins.some((s) => s.skeleton.bones.some((o) => o.name === 'ForearmTwist_R')))
const actor = read.scene
let mixer = new T.AnimationMixer(actor)
mixer.clipAction(read.animations[0]).play()
mixer.setTime(2.56)
assert.ok(actor.getObjectByName('Lids').morphTargetInfluences[0] > 0.82)
mixer.setTime(3.17)
assert.equal(actor.getObjectByName('Lids').morphTargetInfluences[0], 0)
let size = new T.Box3().setFromObject(actor, true).getSize(new T.Vector3())
assert.ok(size.y > 1.5 && size.y < 1.86)
console.log({
  faces,
  size,
  clips: clips.map((c) => c.name),
  joints: model.skeleton.bones.length,
  panels: grid.length,
  bytes: binary.byteLength,
})
writeFileSync(process.argv[2] || 'Violet.glb', new Uint8Array(binary))
