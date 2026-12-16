import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

// Run the same fixed steps, collision, AI, map and checkpoint logic without a GPU or sound device.
const result = await build({
  entryPoints: ['game.js'],
  write: false,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  plugins: [
    {
      name: 'simulation',
      setup(context) {
        context.onLoad({ filter: /render\.js$/ }, () => ({
          contents: `
 import {T,group} from "./shapes.js"
 export const scene=new T.Scene,camera=new T.PerspectiveCamera(),material=new T.ShaderMaterial()
 export const chart={image:{data:new Uint8Array(65536)}}
 export function render(){}
 export function fire(root,x,y,z){return group(root,x,y,z)}
 export function dispose(o){o.removeFromParent()}
 `,
          loader: 'js',
        }))
        context.onLoad({ filter: /game\.js$/ }, () => ({
          contents:
            readFileSync('game.js', 'utf8').split('function notify(')[0] +
            `
 export {enter,keys,action,maze,load,progress,walk,update,draw,noise,change,fresh,camera,pick,commit,stop,sound}
 export function get(){return {room,p,mode,memory,entry}}
 export function start(){started=true}
 `,
          loader: 'js',
        }))
      },
    },
  ],
})
let mod = { exports: {} },
  slot = new Map()
new Function('module', 'localStorage', result.outputFiles[0].text)(mod, {
  getItem: (key) => slot.get(key),
  setItem: (key, value) => slot.set(key, value),
})
let { get, enter, keys, action, maze, update, draw, start, change, noise, load, fresh } = mod.exports
const step = (frames, ...buttons) => {
  keys.clear()
  for (let c of buttons) keys.add(c)
  for (let i = 0; i < frames; i++) update(1 / 60)
  keys.clear()
}
start()
fresh()
draw()
assert.equal(get().p.lit, false)
const violet = get().p.model
function checkSkeleton(actor) {
  const { skeleton, skin, limbs } = actor
  assert.equal(skeleton.bones.length, 58)
  assert.ok(skin.isSkinnedMesh && skin.skeleton === skeleton)
  const { skinIndex, skinWeight } = skin.geometry.attributes
  assert.ok(skinIndex.array.every((i) => i < skeleton.bones.length))
  for (let i = 0; i < skinWeight.count; i++) {
    const sum = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
    assert.ok(Math.abs(sum - 1) < 1e-5)
  }
  for (const l of limbs) {
    assert.ok(l.upper > 0.25 && l.upper < 0.32 && l.lower > 0.23 && l.lower < 0.29)
    assert.ok(Math.abs(l.arm.position.x) > 0.115)
    assert.equal(l.arm.parent, l.clav)
    assert.equal(l.elbow.parent, l.arm)
    assert.equal(l.hand.parent, l.elbow)
    assert.equal(l.digits.length, 5)
    assert.ok(l.digits.every((d) => d.tip.parent === d.middle && d.middle.parent === d.first))
  }
}
checkSkeleton(violet)
const scalp = violet.head.getObjectByName('Violet').geometry.attributes.kind.array
assert.ok(scalp.includes(13) && !scalp.includes(14), 'hair should be uncovered')
const eyes = violet.head.getObjectByName('Lids')
assert.ok(eyes && violet.head.getObjectByName('Violet'))
// Measure the neutral pose separately from the squint at the gate.
violet.locks(0)
let openEye = eyes.geometry.attributes.position.array.slice()
violet.locks(2.56)
assert.ok(eyes.userData.closed > 0.99)
assert.ok(openEye.some((x, i) => Math.abs(x - eyes.geometry.attributes.position.array[i]) > 0.005))
violet.locks(3.25)
assert.deepEqual(eyes.geometry.attributes.position.array, openEye)
violet.root.traverse((o) => {
  if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
})
// The same model is used on the cover and in play. Check the finished
// mesh, including material boundaries, rather than a source-file marker.
const { position: vertices, kind: surfaces, tint: swatch } = violet.skin.geometry.attributes
let arms = 0,
  torso = 0
for (let i = 0; i < vertices.count; i++) {
  const x = Math.abs(vertices.getX(i)),
    y = vertices.getY(i)
  if (x > 0.143 && y > 0.025 && y < 0.29) {
    assert.equal(surfaces.getX(i), 12)
    arms++
  }
  if (x < 0.084 && y > 0.177 && y < 0.372) {
    assert.equal(surfaces.getX(i), 14)
    assert.ok(swatch.getZ(i) > 0.93 * swatch.getX(i))
    torso++
  }
}
assert.ok(arms > 150 && torso > 150)
assert.ok(!violet.root.getObjectByName('Blue wool'))
console.log('Sleeveless linen, arm geometry and eyelid checks passed.')
assert.ok(get().room.lights.every((l) => l.steady && !l.flame && !l.size))
assert.equal(get().p.act.kind, 'gate')
step(44, 'KeyS')
draw()
assert.ok(get().room.cell.angle > 0.43 && get().room.cell.angle < 1.38)
step(55, 'KeyS')
draw()
assert.ok(get().room.cell.done && !get().p.act)
step(166, 'KeyS')
assert.equal(get().entry.id, 6)
assert.ok(get().p.dark && get().p.lit)
action('KeyX')
assert.ok(!get().p.lit)
assert.ok(get().memory[0])
step(33, 'KeyA')
action('KeyE')
step(65)
draw()
assert.equal(get().mode, 'read')
action('KeyE')
step(28)
assert.equal(get().mode, 'play')
let { room, p } = get(),
  guard = room.guards[0]
Object.assign(p, { x: 0, z: 0.56, yaw: Math.PI * 0.5 })
Object.assign(guard, { x: 1, z: 0.56, yaw: Math.PI * 0.5, wait: 4 })
action('KeyE')
step(18)
draw()
assert.ok(p.act?.kind === 'sweep' && p.grip > 0.84)
assert.ok(!room.walls[2].visible)
step(22)
draw()
assert.equal(guard.mode, 'held')
assert.equal(p.act.kind, 'sweep')
assert.ok(guard.grip > 0.65)
const marker = guard.event
step(Math.round((marker.hit - 0.23 - marker.age) * 60))
draw()
assert.equal(guard.mode, 'held')
assert.equal(guard.fall, 0)
assert.ok(guard.event.cues.has('catch') && guard.event.cues.has('boot0'))
assert.ok(!guard.event.cues.has('cut'))
assert.ok(p.act)
step(Math.ceil((marker.end + 0.008 - marker.age) * 60))
draw()
assert.ok(!p.act && guard.fall > 0 && guard.mode === 'held')
assert.equal(guard.model.wick.parent, room.root)
assert.ok(!room.walls[2].visible)
assert.ok(!p.model.wick.visible)
step(91)
draw()
assert.ok(guard.fall > 0.96)
step(40)
draw()
assert.equal(guard.mode, 'down')
assert.equal(room.walls[2].visible, false)
assert.equal(p.act, null)
Object.assign(p, { x: -1.42, z: 2.02 })
action('KeyE')
step(50)
assert.equal(room.props.find((o) => o.type === 'pot').gone, true)
action('KeyE')
step(50)
assert.ok(room.props.find((o) => o.type === 'crate').lit)
step(350)
assert.equal(room.props.find((o) => o.type === 'crate').gone, true)
assert.ok(room.fx.length > 14)
Object.assign(p, { x: 0, z: room.h - 0.1 })
step(49, 'KeyS')
assert.equal(get().room.seed, 122)
load()
assert.ok(get().memory[6].bodies[0])
step(84, 'KeyW')
assert.equal(get().room.seed, 6)
assert.equal(get().room.guards[0].mode, 'down')
assert.equal(get().room.props.filter((o) => o.gone).length, 2)
fresh()
enter(17, 0)
;({ room, p } = get())
let [a, b] = room.guards
Object.assign(a, { x: 2, z: 1.8, mode: 'down', fall: 1 })
Object.assign(b, { x: -2.31, z: 1.81, yaw: Math.PI * 0.5, wait: 5 })
step(20)
assert.ok(!b.seen.has(a.id), 'saw a fallen patrol across an unlit room')
// Only a pool of light at the far end changes this sightline.
room.lights.push({ x: a.x, y: 1, z: a.z, power: 1.6, radius: 3 })
step(5)
assert.equal(b.reason, 'body')
enter(6, 0)
;({ room, p } = get())
guard = room.guards[0]
Object.assign(p, { x: 0, z: -3.9, yaw: 0 })
Object.assign(guard, { x: 2.7, z: 0.6, yaw: 0.3, wait: 8 })
action('KeyQ')
step(72)
assert.equal(guard.reason, 'stone')
Object.assign(p, { x: 2.17, z: 1.9 })
action('KeyE')
step(28)
assert.ok(guard.tracking && guard.alert > 0.45)
assert.equal(guard.reason, 'stone', 'a sound cannot pull attention away from a visible player')
room.grace = 4
step(2)
assert.equal(guard.reason, 'glimpse')
const remembered = { ...guard.goal }
Object.assign(p, { x: -1.4, z: -2.6 })
noise(room, p, 8, 'stone')
step(12)
assert.deepEqual(guard.goal, remembered)
assert.equal(guard.reason, 'glimpse')
enter(6, 0)
;({ room, p } = get())
guard = room.guards[0]
room.grace = 26
Object.assign(p, { x: 2.17, z: 1.9 })
noise(room, { x: -1.9, z: 1.3 }, 9, 'stone')
action('KeyE')
step(28)
assert.equal(guard.reason, 'fire')
let searched = false,
  checked = false
for (let i = 0; i < 1200; i++) {
  step(1)
  searched ||= guard.mode === 'search'
  checked ||= searched && guard.mode === 'investigate' && guard.clue.visits > 0
}
assert.ok(searched && checked && guard.mode === 'patrol')
enter(17, 0)
;({ room, p } = get())
noise(room, { x: 0, z: 0 }, 20, 'chains')
const [watcher, helper] = room.guards
assert.equal(helper.reason, 'chains')
assert.equal(watcher.reason, 'chains')
assert.ok(Math.hypot(watcher.goal.x - helper.goal.x, watcher.goal.z - helper.goal.z) > 1.1)
enter(6, 0)
;({ room, p } = get())
guard = room.guards[0]
room.grace = 0
Object.assign(p, { x: 0, z: 0 })
Object.assign(guard, { x: 0, z: 0.64, yaw: Math.PI })
step(25)
assert.equal(get().mode, 'caught')
step(27)
draw()
assert.equal(p.caught.g, guard)
assert.ok(Math.hypot(p.x - guard.x, p.z - guard.z) > 0.4)
assert.ok(!room.walls[2].visible)
step(86)
assert.equal(get().mode, 'play')
assert.equal(get().room.seed, 6)
// Lean on a solid surface, cross-step, snuff, push away and relight.
fresh()
enter(3, 0)
;({ room, p } = get())
p.x = -room.w + 0.38
p.z = 2.25
step(38)
assert.ok(p.hug > 0.93 && p.duck > 0.68)
step(26, 'KeyS')
assert.ok(p.hug > 0.93 && p.z > 2.55)
action('KeyX')
step(28)
draw()
assert.equal(p.lit, false)
assert.equal(p.glow, 0)
assert.equal(p.model.flame.visible, false)
const skirt = p.model.cloth.mesh
skirt.updateWorldMatrix(true, false)
const hemVertices = skirt.geometry.attributes.position
const vertex = skirt.position.clone()
for (let i = 0; i < hemVertices.count; i++) {
  vertex.fromBufferAttribute(hemVertices, i).applyMatrix4(skirt.matrixWorld)
  assert.ok(vertex.y > 0.022 && vertex.x >= -room.w + 0.067, 'cloth intersected flags or wall')
}
step(19, 'KeyD')
assert.ok(p.hug < 0.1)
action('KeyX')
step(50)
draw()
assert.ok(p.glow > 0.99 && p.model.flame.visible)
// Standing by a lit post stows the candle. The same wick comes back in the dark.
const testLight = { x: p.x, y: 1.2, z: p.z, power: 5, color: [1, 0.65, 0.2] }
room.lights.push(testLight)
step(84)
draw()
assert.ok(p.allowed && !p.lit && !p.model.wick.visible)
room.lights.pop()
step(80)
draw()
assert.ok(p.allowed && p.lit && p.model.flame.visible)
// The door has a gap where contact with the wall should release.
enter(6, 0, false)
;({ room, p } = get())
p.x = -room.w + 0.32
p.z = 0.1
step(48, 'KeyA')
assert.equal(get().room.seed, 5)
assert.equal(get().p.lit, false)
assert.equal(JSON.parse([...slot.values()][0]).entry.lit, false)
// The near edge of a door guides straight travel. Cross input remains free.
enter(6, 0, false)
;({ room, p } = get())
Object.assign(p, { x: 1.074, z: room.h - 1.191, yaw: 0 })
step(92, 'KeyS')
assert.equal(get().room.seed, 122)
enter(6, 0, false)
;({ room, p } = get())
Object.assign(p, { x: 1.074, z: room.h - 0.813, yaw: 0 })
step(14, 'KeyD', 'KeyS')
assert.ok(p.x > 1.129)
fresh()
// Keep the poses and room identical while changing one light at a time.
function watch(x, z, lit, lantern = false, wall = false) {
  enter(6, 0, lit)
  const { room, p } = get()
  const g = room.guards[0]
  Object.assign(g, { x: 0, z: 0, yaw: 0, look: 0, wait: 20, lantern })
  Object.assign(p, { x, z, yaw: 0 })
  room.grace = 0
  if (wall) room.obstacles.push({ x: 0, z: 1.12, rx: 0.8, rz: 0.18, high: true })
  return g
}
for (const lit of [false, true]) {
  const side = watch(1.04, -0.12, lit)
  step(9)
  if (lit) assert.ok(side.alert > 0.35, 'visible by candle at shoulder')
  else assert.equal(side.alert, 0)
  const back = watch(0, -1.14, lit)
  step(20)
  assert.equal(back.alert, 0)
  step(52)
  if (lit) assert.equal(back.reason, 'glow')
  else assert.equal(back.mode, 'patrol')
  const front = watch(-0.29, 2.11, false, lit)
  step(15)
  if (lit) assert.ok(front.alert > 0.18, 'visible in a passing lantern')
  else assert.equal(front.alert, 0)
}
const behindStone = watch(-0.29, 2.11, false, true, true)
step(18)
assert.equal(behindStone.alert, 0)
console.log('Candle, lamp, dark, occlusion and peripheral vision checks passed.')
fresh()
// The same sightline, approaching the same guard, changing only the flame.
for (let lit of [false, true]) {
  enter(17, -1, lit)
  ;({ room, p } = get())
  Object.assign(p, { x: 0, z: 1 })
  guard = room.guards[0]
  assert.equal(p.lit, lit)
  Object.assign(guard, { x: 0, z: -2.7, yaw: 0, wait: 4, look: 0 })
  room.grace = 0
  step(26)
  if (lit) assert.ok(guard.alert > 0.45)
  else assert.equal(guard.alert, 0)
}
enter(6, 0, false)
;({ room, p } = get())
room.grace = 0
Object.assign(p, { x: 0, z: 0 })
Object.assign(room.guards[0], { x: 0, z: 0.64, yaw: Math.PI })
step(25)
assert.equal(get().mode, 'caught')
fresh()
// The same approach must yield six different clips. They complete in
// gameplay and release movement promptly, even before the guard settles.
const choices = new Set()
let biggestGap = 0,
  nearestCloth = Infinity
let worstShoulder = 0,
  worstElbow = 0,
  worstWrist = 0
for (let n = 0; n < 6; n++) {
  enter(6, 0)
  let { room, p } = get(),
    g = room.guards[0]
  checkSkeleton(g.model)
  let previousBoots
  const lastFrame = new Map()
  Object.assign(p, { x: -1.084, z: 0.755, yaw: Math.PI * 0.5 })
  Object.assign(g, { x: 0, z: 0.55, yaw: Math.PI * 0.5, wait: 4 })
  step(26, 'ShiftLeft')
  draw()
  let head = p.model.head.getWorldPosition(p.model.head.position.clone())
  assert.ok(head.y < 1.39)
  action('KeyE')
  const lens = mod.exports.camera.fov
  const moveName = g.event.motion.name
  choices.add(moveName)
  let released = false,
    changes = 0,
    solid = 0
  let lowered = false
  for (let j = 0; j < 285; j++) {
    const recovering = g.event.age >= g.event.end - 0.52
    step(1, 'ShiftLeft', ...(recovering ? ['KeyA'] : []))
    if (g.event.age < g.event.hit - 0.13 && g.event.age > g.event.entry + 0.13) {
      assert.ok(p.act && !g.fall && g.mode === 'held')
      assert.ok(Math.hypot(p.x - g.x, p.z - g.z) < 0.57)
      if (Math.abs(g.scuffle) > 0.31) changes++
      solid++
    }
    draw()
    assert.ok(Math.abs(mod.exports.camera.fov - lens) < 0.01, 'Encounter zoomed in')
    const e = g.event,
      held = e.age - e.entry,
      h = e.age - e.hit
    const pointOn = (bone) => bone.getWorldPosition(bone.position.clone())
    if (held > 0.23 && h < -0.302) {
      const boots = g.model.limbs.map((l) => pointOn(l.foot))
      if (previousBoots) {
        const slip = Math.min(...boots.map((pos, j) => pos.distanceTo(previousBoots[j])))
        assert.ok(slip < 0.002, 'Support boot sliding during ' + moveName + ' by ' + slip)
      }
      previousBoots = boots
    }
    if (held > 0.518 && h < -0.31) {
      const index = e.sign > 0 ? 1 : 0
      const arm = p.model.limbs[index],
        hand = pointOn(g.model.limbs[index].palm)
      const elbow = pointOn(arm.elbow),
        forearm = pointOn(arm.hand).sub(elbow)
      const u = Math.max(0, Math.min(1, hand.clone().sub(elbow).dot(forearm) / forearm.lengthSq()))
      const gap = hand.distanceTo(elbow.addScaledVector(forearm, u))
      biggestGap = Math.max(biggestGap, gap)
      assert.ok(gap < 0.111, 'Guard lost the moving forearm during ' + moveName + ' by ' + gap)
      assert.ok(-arm.elbow.rotation.x > 0.71, 'Locked elbow in ' + moveName)
    }
    if (g.fall > 0.74 && p.kneel > 0.7 && h < e.motion.fall[1] + 0.065) {
      const cloth = p.model.cloth.mesh.geometry.attributes.position
      const points = g.model.limbs.map((l) => pointOn(l.hand))
      const sample = points[0].clone()
      for (let n = 0; n < cloth.count; n++) {
        sample.fromBufferAttribute(cloth, n).applyMatrix4(p.model.pelvis.matrixWorld)
        for (const hand of points) nearestCloth = Math.min(nearestCloth, sample.distanceTo(hand))
      }
      assert.ok(nearestCloth > 0.072, 'Wrist inside dress in ' + moveName + ' at ' + nearestCloth)
    }
    for (const actor of [p, g])
      for (const l of actor.model.limbs) {
        const { arm, elbow, hand } = l
        const q = arm.position.clone()
        assert.ok(
          Math.abs(
            arm.getWorldPosition(q).distanceTo(elbow.getWorldPosition(q.clone())) / actor.model.root.scale.x -
              l.upper,
          ) < 0.0001,
        )
        assert.ok(
          Math.abs(
            hand.getWorldPosition(q).distanceTo(elbow.getWorldPosition(q.clone())) /
              actor.model.root.scale.x -
              l.lower,
          ) < 0.0001,
        )
        assert.ok(
          Math.abs(elbow.quaternion.y) + Math.abs(elbow.quaternion.z) < 0.00001,
          'elbow left hinge plane',
        )
        const saved = lastFrame.get(l)
        if (saved) {
          worstShoulder = Math.max(worstShoulder, saved[0].angleTo(arm.quaternion))
          worstElbow = Math.max(worstElbow, saved[1].angleTo(elbow.quaternion))
          worstWrist = Math.max(worstWrist, saved[2].angleTo(hand.quaternion))
        }
        lastFrame.set(l, [arm.quaternion.clone(), elbow.quaternion.clone(), hand.quaternion.clone()])
      }
    if (j % 6 === 0) {
      assert.ok(p.model.cloth.node.every((q) => Number.isFinite(q.q.length()) && q.q.length() < 1.36))
    }
    if (!p.act && !released) {
      assert.ok(j >= 190 && j < 268)
      assert.ok(lowered, 'must lower the guard before coming out of the pose')
      assert.ok(
        p.vx < -1.1 && p.gait > 0.78 && Math.sin(p.yaw) < -0.95,
        'exit must preserve the held direction and pace',
      )
      released = true
    }
    if (j % 6 === 0 && g.fall > 0) {
      if (
        g.fall > 0.79 &&
        p.kneel > 0.7 &&
        p.act &&
        g.event.age <= g.event.hit + g.event.motion.fall[1] + 0.045
      ) {
        lowered = true
        assert.ok(p.model.pelvis.position.y < 0.62)
        const hand = p.model.limbs[g.event.sign > 0 ? 1 : 0].hand
        const world = hand.getWorldPosition(hand.position.clone())
        const point = g.model.spine.localToWorld(
          hand.position.clone().set(0.149 * g.event.sign, 0.337, -0.127),
        )
        assert.ok(
          world.distanceTo(point) < 0.09,
          'support hand detached during ' + moveName + ' by ' + world.distanceTo(point),
        )
      }
      for (const limb of g.model.limbs) {
        for (const joint of [limb.foot, limb.knee, limb.hand, limb.elbow]) {
          const height = joint.getWorldPosition(joint.position.clone()).y
          assert.ok(height > 0.025, 'joint dropped through the floor in ' + moveName)
        }
      }
    }
  }
  assert.ok(solid > 67 && changes > 6)
  assert.ok(released && p.duck > 0.94)
  assert.equal(g.mode, 'down')
  assert.equal(get().mode, 'play')
}
assert.equal(choices.size, 6)
console.log(
  'Peak degrees per frame at 60 Hz for upper arm, elbow and wrist',
  [worstShoulder, worstElbow, worstWrist].map((v) => ((v * 180) / Math.PI).toFixed(2)),
)
assert.ok(
  worstShoulder < 0.245 && worstElbow < 0.23 && worstWrist < 0.16,
  'arm discontinuity in a paired action',
)
console.log(
  'Max palm to forearm centreline and min landing wrist to cloth in metres',
  biggestGap,
  nearestCloth,
)
console.log('Passed six motion checks', Array.from(choices))
// A second patrol can reach the pair before or after the main beat.
// Drive it through the actual perception loop and then reload the room.
for (const delay of [-0.34, 0.21]) {
  fresh()
  enter(17, 0, false)
  const { room, p } = get(),
    [first, next] = room.guards
  Object.assign(p, { x: -1.084, z: 1.76, yaw: Math.PI * 0.5 })
  Object.assign(first, { x: 0, z: 1.64, yaw: Math.PI * 0.5, wait: 5 })
  Object.assign(next, { x: 2.22, z: 2.11, yaw: 0, wait: 5 })
  room.grace = 12
  step(28, 'ShiftLeft')
  draw()
  action('KeyE')
  const e = first.event
  while (e.age < e.hit + delay) {
    step(1)
    if (Math.round(e.age * 60) % 5 === 0) draw()
  }
  room.grace = 0
  Object.assign(next, { x: p.x, z: p.z + 0.675, yaw: Math.PI, mode: 'chase', timer: 2, alert: 1 })
  step(1)
  draw()
  assert.equal(get().mode, 'caught')
  assert.equal(p.caught.g, next)
  assert.ok(!p.act && !room.performance)
  step(26)
  draw()
  if (delay < 0) assert.equal(first.mode, 'chase')
  else assert.ok(first.fall > 0)
  step(60)
  draw()
  if (delay > 0) assert.equal(first.mode, 'down')
  step(25)
  draw()
  assert.equal(get().mode, 'play')
  assert.equal(get().room.seed, 17)
  assert.ok(!get().p.caught && !get().room.guards[0].event)
}
console.log('Both interruption and recovery checks passed')
// Check the whole stride, including the transition through full extension.
// Ignore the heel roll when measuring contact and the initial pickup step.
enter(122, 0)
{
  const { p } = get()
  let prev,
    minKnee = Infinity,
    maxDelta = 0,
    drift = 0
  const leg = p.model.limbs[0]
  let strideStart
  for (let f = 0; f < 164; f++) {
    step(1, 'KeyS')
    draw()
    if (f === 43) strideStart = p.stride
    const phase = (p.stride / Math.PI) % 2
    const foot = leg.foot.getWorldPosition(leg.foot.position.clone())
    const bend = leg.knee.rotation.x
    if (f > 48) {
      minKnee = Math.min(minKnee, bend)
      maxDelta = Math.max(maxDelta, Math.abs(prev.bend - bend))
      if (phase > 0.31 && phase < 0.65) drift = Math.max(drift, foot.distanceTo(prev.foot))
    }
    prev = { foot, bend }
  }
  const cadence = ((p.stride - strideStart) / Math.PI) * 30
  assert.ok(cadence > 128 && cadence < 136, 'unexpected steady gait ' + cadence)
  console.log('Knee minimum, peak change (radians/frame), stance slip (m)', minKnee, maxDelta, drift)
  assert.ok(minKnee > 0.13 && maxDelta < 0.218 && drift < 0.003)
}
// Braking, starting and reversing should not teleport either foot.
enter(6, 0)
{
  const { room, p } = get()
  Object.assign(p, { x: -2.02, z: 0.85, yaw: Math.PI / 2 })
  Object.assign(room.guards[0], { x: -1, z: -2.1, yaw: 0, wait: 20 })
  room.grace = 18
  step(35)
  let previous,
    peak = 0
  for (let i = 0; i < 263; i++) {
    const key = i < 110 ? 'KeyD' : i < 150 ? null : i < 199 ? 'KeyW' : i < 233 ? 'KeyS' : null
    step(1, ...(key ? [key] : []))
    draw()
    const boots = p.model.limbs.map(({ foot }) => foot.getWorldPosition(foot.position.clone()))
    if (previous) boots.forEach((pt, j) => (peak = Math.max(peak, pt.distanceTo(previous[j]))))
    previous = boots
  }
  assert.ok(peak < 0.105, 'Foot jump on a turn ' + peak)
}
// A reversing watchman should plant one boot and lift the other.
// Measure the actual feet on the rig, including the end of the turn.
enter(6, 0)
{
  const { room } = get()
  const g = room.guards[0],
    m = g.model
  room.grace = 20
  Object.assign(g, {
    x: 0.41,
    z: 0.16,
    yaw: Math.PI * 0.5,
    next: 1,
    route: [
      { x: 0.41, z: 0.16 },
      { x: -1.65, z: 0.16 },
    ],
    wait: 0.1,
  })
  const cape = m.root.getObjectByName('Shoulder mantle').geometry.attributes.position
  const hips = m.pelvis.position
  let boots,
    shifts = new Set(),
    left = 0,
    right = 0,
    peak = 0
  for (let f = 0; f < 86; f++) {
    step(1)
    draw()
    assert.ok(cape.array.every(Number.isFinite))
    const next = m.limbs.map((l) => l.foot.getWorldPosition(hips.clone()))
    if (g.swivel?.lift > 0.7) shifts.add(g.swivel.index)
    if (boots && g.gait < 0.1) {
      for (const [i, pt] of next.entries()) {
        const move = pt.distanceTo(boots[i])
        peak = Math.max(peak, move)
        if (Math.max(pt.y, boots[i].y) < 0.092) {
          if (i) right += move
          else left += move
        }
      }
    }
    boots = next
  }
  console.log('Guard pivot, planted boot travel and peak step', shifts.size, left, right, peak)
  assert.equal(shifts.size, 2)
  assert.ok(peak < 0.06 && Math.max(left, right) < 0.135)
}
enter(6, 0)
{
  const { room, p } = get()
  // All of these run without an audio context.
  // The first step pushes off a foot already on the ground. No
  // artificial heel strike on frame one. Listen through the next contact.
  for (let i = 0; i < 38 && p.echo?.name !== 'Footsteps'; i++) step(1)
  assert.equal(p.echo?.name, 'Footsteps')
  const from = p.echo.x
  step(23)
  assert.notEqual(room.guards[0].x, from)
  assert.equal(p.echo.x, from)
  noise(room, p, 14, 'chains')
  assert.equal(p.echo.name, 'Guard listening')
  const { sound } = mod.exports
  sound('bell', room.wind)
  assert.equal(p.environment.name, 'A bell')
  assert.equal(p.echo.name, 'Guard listening')
  step(220)
  assert.notEqual(p.echo?.name, 'Guard listening')
}
fresh()
step(104, 'KeyS')
// Check finite, moving cloth vertices through changes of pace and direction.
let fabric = get().p.model.cloth
draw()
let hem = fabric.node.at(-1).q.clone()
for (let i = 0; i < 58; i++) {
  step(1, i < 23 ? 'KeyS' : i < 37 ? 'KeyA' : 'KeyD')
  draw()
}
assert.ok(fabric.node.at(-1).q.distanceTo(hem) > 0.008)
assert.ok(fabric.node.every((q) => Number.isFinite(q.q.length()) && q.q.length() < 1.27))
// Across a full crouched stride, rows below the waist should drape down
// from each knee without doubling over into horizontal bands.
enter(122, 0)
fabric = get().p.model.cloth
let worstFold = -Infinity
for (let f = 0; f < 96; f++) {
  step(1, 'ShiftLeft', 'KeyS')
  draw()
  if (f < 29) continue
  const { mesh, sides, rows } = fabric,
    points = mesh.geometry.attributes.position
  for (let i = 4 * sides; i < (rows - 2) * sides; i++) {
    const rise = points.getY(i + sides) - points.getY(i)
    worstFold = Math.max(worstFold, rise)
  }
}
assert.ok(get().p.duck > 0.9)
assert.ok(worstFold < 0.002, 'skirt folds back across the knee')
// She can light a prop without keeping the candle in hand in a lit room.
enter(6, 0, false)
;({ room, p } = get())
Object.assign(p, { x: 2.17, z: 1.9 })
action('KeyE')
step(42)
draw()
assert.ok(!p.lit && p.glow === 0 && !p.model.wick.visible)
assert.ok(room.props.find((o) => o.type === 'brazier' && o.lit))
enter(122, 0)
assert.ok(get().p.dark && get().p.lit)
assert.ok(get().room.hall && !get().room.lights.some((l) => l.threshold))
action('KeyE')
step(43)
draw()
assert.ok(!get().p.lit && get().p.glow === 0)
action('KeyE')
step(51)
draw()
assert.ok(get().p.lit && get().p.glow > 0.99)
enter(5, 1)
assert.equal(get().room.lights.length, 0)
enter(6, 0)
assert.equal(get().room.lights.length, 0)
assert.ok(get().p.dark && get().p.lit)
fresh()
// Project touch coordinates through the moving camera, including CSS offsets.
{
  const { camera, commit, pick, stop } = mod.exports
  const rect = { left: 13, top: 27, width: 372, height: 804 }
  camera.aspect = rect.width / rect.height
  const tap = (x, y, z) => {
    const { p, room } = get()
    draw()
    camera.updateMatrixWorld()
    const v = camera.position.clone().set(x, y, z).project(camera)
    const at = pick(
      room,
      p,
      rect.left + ((1 + v.x) * rect.width) / 2,
      rect.top + ((1 - v.y) * rect.height) / 2,
      rect,
    )
    assert.ok(commit(room, p, at))
  }
  step(130)
  tap(0, 0, 4.33)
  assert.equal(get().room.order.door, 2)
  step(185)
  const { room: hall, p: player } = get()
  assert.equal(hall.seed, 6)
  assert.ok(!hall.order)
  tap(0.13, 0, -1.8)
  step(79)
  const man = hall.guards[0]
  // Fingers land on the lit pixels and moving arms as well as the torso.
  draw()
  const flame = man.model.flame.getWorldPosition(camera.position.clone())
  tap(flame.x, flame.y, flame.z)
  assert.equal(hall.order?.guard, man)
  assert.equal(man.model.skin.material.uniforms.picked.value, 1)
  const wrist = man.model.limbs[1].hand.getWorldPosition(camera.position.clone())
  tap(wrist.x, wrist.y, wrist.z)
  assert.equal(hall.order, null)
  assert.notEqual(man.model.skin.material.uniforms.picked?.value, 1)
  const mark = () => tap(man.x, 1.2, man.z)
  mark()
  assert.equal(hall.order.guard, man)
  step(6)
  assert.ok(player.quietIntent && player.duck > 0.34)
  mark()
  assert.ok(!hall.order)
  mark()
  tap(0.76, 0, -1.63)
  assert.ok(hall.order.goal && !hall.order.guard)
  mark()
  for (let i = 0; i < 365 && !player.act; i++) step(1)
  assert.equal(player.act?.g, man)
  assert.equal(man.mode, 'held')
  assert.ok(!hall.order)
  // Refuse a conflicting order mid-hold, but preserve the next tap
  // through the release, when control is already returning to the player.
  const stepAway = { room: hall, goal: { x: 0.67, z: 3.14 } }
  assert.equal(commit(hall, player, stepAway), false)
  const tail = Math.floor((man.event.end - man.event.age - 0.26) * 60)
  step(tail)
  assert.ok(commit(hall, player, stepAway) && hall.order.goal === stepAway.goal)
  step(305 - tail)
  assert.equal(man.mode, 'down')
  assert.ok(!player.act)
  enter(122, 0)
  const { p: walker, room: hallway } = get()
  tap(0.71, 0, -4.8)
  step(172)
  assert.ok(Math.hypot(walker.x - 0.71, walker.z + 4.8) < 0.085)
  assert.ok(!hallway.order && walker.lit)
  tap(0, 0, -2.7)
  step(1, 'KeyA')
  assert.ok(!hallway.order)
  tap(0.4, 0, -2.1)
  action('KeyE')
  assert.ok(!hallway.order && !walker.lit)
  enter(17, 0)
  const { room: busy, p: visitor } = get()
  const [a, b] = busy.guards
  assert.ok(a && b)
  commit(busy, visitor, { room: busy, guard: a })
  commit(busy, visitor, { room: busy, guard: b })
  assert.equal(busy.order.guard, b)
  b.mode = 'chase'
  b.goal = { x: visitor.x, z: visitor.z }
  step(1)
  assert.ok(!busy.order && !visitor.act)
  assert.equal(commit(busy, visitor, { room: hall, guard: man }), false)
  stop(busy)
  enter(6, 0, false)
  const { room: near, p: quiet } = get(),
    sentry = near.guards[0]
  Object.assign(quiet, { x: 0, z: -1.88, yaw: 0 })
  Object.assign(sentry, { x: 0, z: 0.37, yaw: 0, wait: 4 })
  assert.ok(commit(near, quiet, { room: near, goal: { x: 0.13, z: -1.02 } }))
  step(24)
  assert.ok(quiet.duck > 0.93 && !quiet.act)
  assert.ok(commit(near, quiet, { room: near, guard: sentry }))
  step(48)
  assert.equal(quiet.act?.g, sentry)
  assert.equal(near.order, null)
  camera.aspect = 4 / 3
  console.log('Touch selection, redirection, wall passage, approach, release and cancellation passed.')
}
fresh()
let heavy = 0,
  unoccupied = 0,
  staffed = 0
let dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ],
  lamps = 0,
  num = 0,
  doors = 0
assert.equal(maze.filter((v) => v.hall).length, 58)
for (let v of maze) {
  enter(v.id)
  let { room } = get(),
    { obstacles, w, h } = room
  assert.ok(room.guards.length <= 2)
  const litPatrols = room.guards.filter((g) => g.lantern).length
  assert.ok(litPatrols <= 1)
  lamps += litPatrols
  num += room.guards.length
  heavy += room.guards.filter((g) => g.heavy).length
  if (room.quiet) {
    unoccupied++
    assert.equal(room.guards.length, 0)
  }
  if (room.staffed) {
    staffed++
    assert.ok(room.guards.length > 0)
  }
  if (v.id && !v.final) assert.equal(room.lights.length, 0, 'Unexpected light in ' + v.id)
  let walkable = (x, z, r) =>
    Math.abs(x) < w - r &&
    Math.abs(z) < h - r &&
    obstacles.every((o) => o.gone || Math.abs(o.x - x) > o.rx + r || Math.abs(o.z - z) > o.rz + r)
  if (v.hall) {
    assert.equal(v.links.filter(Boolean).length, 2)
    assert.ok(!room.staffed && get().p.dark)
    if (room.guards.length) {
      const horizontal = w > h,
        side = horizontal ? -1 : v.id % 2 ? 1 : -1,
        wall = side * (Math.min(w, h) - 0.31)
      for (let u = 1 - Math.max(w, h); u < Math.max(w, h) - 1; u += 0.103)
        assert.ok(walkable(horizontal ? u : wall, horizontal ? wall : u, 0.23), 'Blocked passage in ' + v.id)
    }
  }
  for (let g of room.guards)
    for (let p of g.route) assert.ok(walkable(p.x, p.z, 0.28), 'Invalid patrol in room ' + v.id)
  let cell = 0.186,
    points = []
  for (let d = 0; d < 4; d++)
    if (v.links[d]) {
      let to = v.links[d]
      if (to > 0) assert.equal(maze[to].links[d ^ 2], v.id || -1)
      points.push([Math.round(((w - 0.7) * dirs[d][0]) / cell), Math.round(((h - 0.7) * dirs[d][1]) / cell)])
      doors++
    }
  let k = (x, z) => x + z * 100,
    paths = [points[0]],
    seen = new Set([k(...points[0])])
  for (let [x, z] of paths)
    for (let [u, v] of dirs) {
      let j = k(x + u, z + v)
      if (!seen.has(j) && walkable((x + u) * cell, (z + v) * cell, 0.24)) {
        paths.push([x + u, z + v])
        seen.add(j)
      }
    }
  for (let q of points) assert.ok(seen.has(k(...q)), 'Disconnected door in room ' + v.id)
  if (v.id && !v.final) assert.ok(maze[v.links[v.way]].steps < v.steps)
}
console.log(lamps, 'watchmen carry a lantern.')
assert.ok(lamps > num * 0.3 && lamps < num * 0.6)
assert.ok(num < 150)
assert.ok(heavy > 0 && heavy < num / 4 && unoccupied > 0 && staffed < maze.length * 0.4)
console.log(
  num -
    heavy +
    ' watchmen, ' +
    heavy +
    ' knights, ' +
    unoccupied +
    ' quiet rooms, ' +
    staffed +
    ' rooms with stationed watch.',
)
let end = maze.find((q) => q.final)
enter(end.id, 2)
Object.assign(get().p, { x: 0, z: -end.h + 0.32, yaw: Math.PI })
step(30, 'KeyW')
assert.equal(get().mode, 'escape')
step(523)
draw()
assert.equal(get().mode, 'finished')
action('Enter')
assert.equal(get().room.seed, 0)
assert.deepEqual(get().memory, {})
console.log('Passed all interaction checks and the exit sequence.')
console.log(maze.length + ' spaces, ' + doors + ' thresholds, ' + num + ' guards.')
