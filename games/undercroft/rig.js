import { T, V, group, clamp, smooth, mix, abs, sin, cos, max, min, PI } from './shapes.js'
import { violet, watch } from './anatomy.js'
import { dress } from './tailor.js'

const Q = () => new T.Quaternion()
const identity = Q(),
  basis = new T.Matrix4()
export function rig(parent, guard, heavy, variant = 0) {
  const root = group(parent),
    source = guard ? watch : violet,
    joints = source.joints
  const references = { Root: root },
    rest = new Map([[root, V()]])
  function joint(p, key, name, xyz = joints[key]) {
    const bone = new T.Bone(),
      point = V(...xyz)
    bone.name = name
    bone.position.subVectors(point, rest.get(p))
    rest.set(bone, point)
    p.add(bone)
    references[key] = bone
    return bone
  }
  const pelvis = joint(root, 'pelvis', 'Pelvis', [0, 0, 0])
  references.Root = pelvis
  const lumbar = joint(pelvis, 'spine_01', 'Spine')
  const ribs = joint(lumbar, 'spine_02', 'Spine_1')
  const chest = joint(ribs, 'spine_03', 'Thorax')
  const neck = joint(chest, 'neck_01', 'Neck')
  const head = joint(neck, 'head', 'Head')
  const spine = group(chest, 0, 0.05 - chest.position.y - joints.spine_02[1], -joints.spine_03[2])
  const limbs = []
  for (const s of [-1, 1]) {
    const key = s === 1 ? '_l' : '_r',
      suffix = key.toUpperCase()
    const bone = (parent, k, name, xyz) => joint(parent, k + key, name + suffix, xyz)
    const hip = bone(pelvis, 'thigh', 'Thigh'),
      knee = bone(hip, 'calf', 'Shin'),
      foot = bone(knee, 'foot', 'Foot'),
      toe = bone(foot, 'ball', 'Toe')
    const clav = bone(chest, 'clavicle', 'Clavicle')
    const arm = bone(clav, 'upperarm', 'UpperArm'),
      elbow = bone(arm, 'lowerarm', 'Forearm')
    const crease = bone(arm, 'elbowFold', 'ElbowFold', joints['lowerarm' + key])
    const hand = bone(elbow, 'hand', 'Hand')
    const twist = bone(
      elbow,
      'radius',
      'ForearmTwist',
      rest.get(elbow).clone().lerp(rest.get(hand), 0.52).toArray(),
    )
    const palm = bone(
      hand,
      'palm',
      'Palm',
      rest
        .get(hand)
        .clone()
        .lerp(V(...joints['middle_01' + key]), 0.43)
        .toArray(),
    )
    const digits = ['pinky', 'ring', 'middle', 'index', 'thumb'].map((tag, i) => {
      const n = ['Little', 'Ring', 'Middle', 'Index', 'Thumb'][i]
      const first = bone(palm, tag + '_01', n + '1'),
        middle = bone(first, tag + '_02', n + '2'),
        tip = bone(middle, tag + '_03', n + '3')
      return { first, middle, tip, thumb: i === 4 }
    })
    limbs.push({
      hip,
      knee,
      foot,
      toe,
      s,
      clav,
      arm,
      elbow,
      hand,
      palm,
      crease,
      twist,
      digits,
      upper: elbow.position.length(),
      lower: hand.position.length(),
      width: abs(rest.get(arm).x),
      shoulderY: rest.get(arm).y,
    })
  }
  root.updateWorldMatrix(true, true)
  const bones = []
  root.traverse((o) => {
    if (o.isBone) bones.push(o)
  })
  const skeleton = new T.Skeleton(bones)
  const model = {
    root,
    pelvis,
    lumbar,
    ribs,
    chest,
    neck,
    head,
    spine,
    limbs,
    guard,
    heavy,
    variant,
    skeleton,
  }
  model.skin = dress(model, source, references)
  return model
}
export function articulate(model) {
  const { lumbar, ribs, chest, spine, neck, head } = model
  // Lumbar flexion and thoracic rotation have different distributions.
  const a = spine.rotation
  const overall = spine.quaternion.clone()
  lumbar.rotation.set(0.53 * a.x, 0.237 * a.y, 0.36 * a.z, 'YXZ')
  ribs.rotation.set(0.305 * a.x, 0.364 * a.y, 0.422 * a.z, 'YXZ')
  chest.quaternion.copy(lumbar.quaternion).multiply(ribs.quaternion).invert().multiply(overall)
  spine.quaternion.identity()
  neck.quaternion.slerpQuaternions(identity, head.quaternion, 0.42)
  head.quaternion.slerp(identity, 0.42)
}
export function shoulder(l, lift, forward) {
  const len = l.width - 0.034
  l.clav.rotation.set(
    0,
    -l.s * Math.asin(clamp(forward / len, -0.55, 0.55)),
    l.s * Math.asin(clamp(lift / len, -0.39, 0.46)),
    'YZX',
  )
}

// In the local bone basis the elbow has one bending axis. Construct the
// upper arm frame from the wrist and the plane of flexion. Near extension,
// blend into the current elbow plane to remove the pole singularity.
export function hinge(l, to, pole, k = 1) {
  const { arm, elbow, upper: A, lower: B, s } = l
  const forward = to.clone()
  if (forward.lengthSq() < 0.000001) forward.set(0, -1, 0)
  forward.normalize()
  const raw = to.length()
  const maxReach = A + B - 0.005
  const soft = maxReach - 0.024
  const d = raw > soft ? soft + 0.024 * (1 - Math.exp(-(raw - soft) / 0.024)) : max(0.174, raw)
  const angle = Math.acos(clamp((d * d - A * A - B * B) / (2 * A * B), -0.991, 1))
  const along = (A * A + d * d - B * B) / (2 * d)
  const radius = Math.sqrt(max(0, A * A - along * along))
  const tangent = pole.clone().addScaledVector(forward, -forward.dot(pole))
  const natural = V(s * 0.58, -0.28, -0.85)
  natural.addScaledVector(forward, -forward.dot(natural))
  if (natural.lengthSq() < 0.002) natural.set(s, 0, 0).addScaledVector(forward, -s * forward.x)
  const confidence = smooth((tangent.length() - 0.14) / 0.55)
  tangent.normalize().lerp(natural.normalize(), 0.16 + 0.68 * (1 - confidence))
  if (tangent.lengthSq() < 0.001) tangent.copy(natural)
  tangent.normalize()
  const axisY = forward.clone().multiplyScalar(-along).addScaledVector(tangent, -radius).normalize()
  const axisX = V().crossVectors(axisY, forward).normalize()
  const axisZ = V().crossVectors(axisX, axisY)
  const orient = Q().setFromRotationMatrix(basis.makeBasis(axisX, axisY, axisZ))
  arm.quaternion.slerp(orient, k)
  elbow.rotation.set(mix(elbow.rotation.x, -angle, k), 0, 0)
}
export function placeHand(a, s, target, pole, k, guide, influence = 0) {
  if (k <= 0.0001) return
  const l = a.model.limbs[s > 0 ? 1 : 0],
    { clav, arm } = l
  // The sternum leads. Let the collarbone carry a portion of extension.
  const req = clav.parent.worldToLocal(target.clone()).sub(clav.position)
  const extra = smooth((req.length() - 0.364) / 0.271) * k
  const lift = clamp((req.y + 0.135) * 0.48, -0.07, 0.24) * extra
  const sweep = clamp(req.z * 0.497, -0.144, 0.29) * extra
  clav.rotation.z += s * lift * (a.mode === 'held' ? 0.49 : 1)
  clav.rotation.y -= s * sweep
  const to = clav.worldToLocal(target.clone()).sub(arm.position)
  const localPole = pole.clone().applyQuaternion(clav.quaternion.clone().invert())
  if (influence > 0) {
    const elbowGuide = clav.worldToLocal(guide).sub(arm.position)
    const axis = to.clone().normalize()
    elbowGuide.addScaledVector(axis, -axis.dot(elbowGuide))
    localPole.lerp(elbowGuide.normalize().multiplyScalar(1.53), influence)
  }
  hinge(l, to, localPole, k)
}

// Filter in local space after both performers have set their targets. The
// exponential response is independent of refresh rate. Cap rotational speed
// through reversals and shorten the filter lag as an actor takes weight.
function follow(bone, dt, rate, limit) {
  const prior = bone.userData.previous
  if (!prior) bone.userData.previous = bone.quaternion.clone()
  else {
    if (dt > 0 && dt < 0.095) {
      const q = bone.quaternion,
        angle = prior.angleTo(q)
      if (angle > 0.00001) q.slerp(prior, 1 - min(1 - Math.exp(-dt * rate), (limit * dt) / angle))
    }
    prior.copy(bone.quaternion)
  }
}
// Turn the hand in the forearm's local frame as it meets the stone. Keep
// its heading while the fingers unroll, even on a mirrored landing.
function landHand(l, fall) {
  const u = smooth((fall - 0.17) / 0.51)
  if (!u) return
  const hand = l.hand
  const frame = l.elbow.getWorldQuaternion(Q())
  const local = V(0, -1, 0).applyQuaternion(hand.quaternion)
  const world = local.clone().applyQuaternion(frame)
  const forward = V(world.x, 0, world.z)
  if (forward.lengthSq() < 0.00001) return
  forward.normalize()
  forward.y = -0.22
  forward.normalize().applyQuaternion(frame.invert())
  const tip = Q().setFromUnitVectors(local, forward).multiply(hand.quaternion)
  hand.quaternion.slerp(tip, u)
}
export function finishRig(a, t) {
  const model = a.model
  const dt = t - (model.frame ?? -1)
  if (dt === 0) {
    for (let l of model.limbs)
      for (let b of [l.clav, l.arm, l.elbow, l.hand])
        if (b.userData.previous) b.quaternion.copy(b.userData.previous)
    return
  }
  model.frame = t
  const grip = a.grip || 0,
    fall = a.fall || 0,
    guard = model.guard
  const during = !!(a.act || a.caught || a.mode === 'held')
  const action = a.act?.kind === 'sweep' ? a.act.g.event : null
  for (let l of model.limbs) {
    const { arm, clav, elbow, hand, crease, twist, palm, digits, s } = l
    const working = action && s === action.sign
    const fast = working ? 1 - smooth((abs(action.age - action.hit) - 0.117) / 0.196) : 0
    const load = action && s === action.sign ? smooth((action.age - action.hit - 0.27) / 0.48) : 0
    if (fall) landHand(l, fall)
    if (during) model.easeOut = t + 0.31
    if (during || t < model.easeOut) {
      follow(clav, dt, 31, 3.6)
      follow(arm, dt, 27 + 16 * fast + 14 * load + 17 * fall, 5.93 + 3.12 * fast + 2.33 * load + 3.72 * fall)
      follow(
        elbow,
        dt,
        30 + 21 * fast + 16 * load + 21 * fall,
        6.18 + 2.84 * fast + 2.46 * load + 3.59 * fall,
      )
      follow(hand, dt, 20 + 17 * fast + 19 * fall, 5.1 + 2.6 * fast + 2.8 * fall)
    } else {
      // Carry fractional rotation through a turn or a change of gait.
      // The wrist trails the collar and elbow by a few frames.
      follow(clav, dt, 36, 4)
      follow(arm, dt, 29, 5.53)
      follow(elbow, dt, 26, 5.19)
      follow(hand, dt, 18, 4.97)
    }
    crease.quaternion.slerpQuaternions(identity, elbow.quaternion, 0.48)
    // Spread pronation along the radius. Preserve wrist flexion separately.
    const twistAngle = clamp(hand.rotation.y, -1.21, 1.21)
    twist.rotation.y = twistAngle * 0.63
    let holding = s < 0 && model.wick && !a.lostLamp ? (guard ? 1 : (a.carry ?? 1) * (1 - (a.stow || 0))) : 0
    const close = max(holding, grip * (guard ? 0.53 : 0.78), l.grasp || 0, a.cast || 0, a.reach || 0)
    l.grasp = 0
    palm.rotation.z = -s * (0.043 + 0.083 * close)
    for (let [i, digit] of digits.entries()) {
      const { first, middle, tip, thumb } = digit
      const bias = (3 - i) * 0.047
      const ratio = clamp(
        close + (0.13 * grip + 0.05 * (a.gait || 0)) * sin(t * 3.7 + i * 0.49) - 0.24 * fall,
      )
      const curl = mix(0.049 + bias * 0.6, 0.566 + 0.064 * (3 - i), ratio)
      if (thumb) {
        first.rotation.set(0.12 + ratio * 0.55, -s * (0.094 + 0.28 * ratio), -s * (0.052 + 0.328 * ratio))
        middle.rotation.set(0.21 + ratio * 0.65, 0, s * (0.11 + 0.21 * ratio))
        tip.rotation.x = 0.18 + 0.46 * ratio
      } else {
        first.rotation.set((1.65 - i) * 0.062 * (1 - ratio), 0, -s * curl)
        middle.rotation.z = -s * (0.078 + bias * 0.34 + ratio * 0.946)
        tip.rotation.z = -s * (0.043 + 0.386 * ratio + 0.29 * bias)
      }
    }
    if (s < 0 && holding > 0 && (!guard || !a.event)) {
      const w = model.wick
      w.quaternion.copy(hand.getWorldQuaternion(Q())).invert().multiply(model.root.quaternion)
      if (guard) {
        w.rotateX((a.swing || 0) + 0.047 * (a.gait || 0) * sin(a.stride - 0.71) + 0.025 * cos(t * 2))
        w.rotateZ(0.076 * (a.gait || 0) * cos(a.stride) + 0.207 * (a.twist || 0))
      }
      a.light = model.flame.getWorldPosition(V())
      a.light.y += guard ? 0.098 : 0.041
    }
  }
}
