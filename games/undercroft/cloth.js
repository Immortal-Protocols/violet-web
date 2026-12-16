import { T, V, PI, clamp, sin, cos, abs, max, min, mix, tau, rgb, smooth } from './shapes.js'
import { material } from './render.js'

// Each panel is part of the same closed ring mesh. The waistband is pinned,
// with stretch, bias and bend constraints below it and moving leg colliders.
export function garment(root, guard, colour, trim) {
  const sides = guard ? 48 : 72,
    rows = guard ? 13 : 19,
    count = sides * rows,
    node = [],
    links = [],
    index = []
  const geo = new T.BufferGeometry(),
    positions = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const ink = [],
    cat = []
  const at = (i, j) => j * sides + ((i + sides) % sides)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      let u = j / (rows - 1),
        a = (tau * i) / sides,
        front = cos(a),
        side = sin(a)
      let bias = sin(3 * a + 0.3) * 0.009 + sin(7 * a) * 0.009
      let fold =
        cos((guard ? 8 : 12) * a + 0.32 * sin(4 * a) - 0.61 * u) +
        0.43 * cos(6 * a + 0.4) +
        0.17 * sin(17 * a)
      let height = guard ? 0.384 : 0.958
      let width = guard ? 0.162 + 0.059 * u : 0.119 + 0.068 * (1 - Math.exp(-u * 9)) + 0.132 * u ** 1.56
      let depth = guard ? 0.138 + 0.044 * u : 0.091 + 0.058 * (1 - Math.exp(-u * 10)) + 0.137 * u ** 1.63
      let rip = (0.003 + 0.021 * u ** 0.65) * fold + 0.006 * cos(18 * a + u * 1.2) * sin(u * 2.72)
      if (!guard)
        bias +=
          (0.009 * sin(13 * a) + 0.012 * cos(19 * a) + 0.046 * (i % 13 === 6) + 0.018 * sin(6 * a)) * u ** 7
      let base = V(
        (width + rip) * side,
        (guard ? 0.119 : 0.157) - height * u + u * u * (bias + 0.015 * front),
        (depth + rip) * front - 0.022 * u,
      )
      let p = {
        u,
        a,
        side,
        front,
        base,
        q: base.clone(),
        last: base.clone(),
        weight: j < 2 ? 0 : Math.min(1, j * 0.23),
      }
      node.push(p)
      let band = j === rows - 1,
        k = 0.97 + 0.092 * fold - 0.096 * u - 0.146 * (1 - clamp(u * 7))
      if (!guard) k *= 1 - u ** 4 * (0.085 + 0.065 * cos(a * 9) + 0.04 * sin(21 * a))
      ink.push(...rgb(band ? trim : colour, k))
      cat.push(guard ? 21 : 14)
      if (j > 0) {
        let v = at(i, j),
          w = at(i + 1, j)
        index.push(v, w, v - sides, w, w - sides, v - sides)
      }
    }
  function connect(a, b, k) {
    let x = node[a],
      y = node[b]
    if (x.weight + y.weight > 0) links.push([x, y, x.base.distanceTo(y.base), k / (x.weight + y.weight)])
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      let a = at(i, j)
      connect(a, at(i + 1, j), 0.85)
      connect(a, at(i + 2, j), 0.29)
      if (j > 0) {
        connect(a, a - sides, 0.9)
        connect(a, at(i + 1, j - 1), 0.43)
        connect(a, at(i - 1, j - 1), 0.43)
      }
      if (j > 1) connect(a, a - sides * 2, 0.36)
    }
  geo.setIndex(index)
  geo.setAttribute('position', positions)
  geo.setAttribute('tint', new T.Float32BufferAttribute(ink, 3))
  geo.setAttribute('kind', new T.Float32BufferAttribute(cat, 1))
  let mesh = new T.Mesh(geo, material)
  mesh.frustumCulled = false
  root.add(mesh)
  let oldTime = null,
    oldYaw = null,
    oldPos = V(),
    lastV = V(),
    lastSpin = 0
  let tmp = V(),
    goal = V(),
    vel = V(),
    force = V(),
    axis = V(),
    center = V(),
    inv = new T.Matrix4()
  let legs = [0, 1].map(() => [V(), V(), V()])

  // Final contact uses the actual room and pelvis matrices. A flat clamp
  // in the skirt's own coordinates cannot follow a sidestep or a turn.
  let bounds
  const contact = V(),
    nearby = []
  function bindRoom({ w, h, links, obstacles }) {
    bounds = { w, h, links, obstacles }
  }
  function settle(v, u) {
    const { w, h, links } = bounds
    for (const o of nearby) {
      const dx = v.x - o.x,
        dz = v.z - o.z
      const px = o.rx + 0.018 - abs(dx),
        pz = o.rz + 0.018 - abs(dz)
      if (px <= 0 || pz <= 0) continue
      const height = o.high ? 1.42 : o.type === 'pot' ? 0.51 : o.type === 'crate' ? 0.732 : 0.99
      const influence = smooth((height + 0.033 - v.y) * 16)
      if (px < pz) v.x += Math.sign(dx) * px * influence
      else v.z += Math.sign(dz) * pz * influence
    }
    // Keep an open path through a portal. The bottom course of blocks
    // and the belt course stand proud of the rest of the wall.
    const inset = 0.069 + 0.066 * max(smooth((0.28 - v.y) * 14), 1 - smooth((abs(v.y - 0.66) - 0.092) * 20))
    if (abs(v.x) > w - inset && !(links[v.x > 0 ? 1 : 3] && abs(v.z) < 1.014))
      v.x = Math.sign(v.x) * (w - inset)
    if (abs(v.z) > h - inset && !(links[v.z > 0 ? 2 : 0] && abs(v.x) < 1.014))
      v.z = Math.sign(v.z) * (h - inset)
    // Ease the last few centimetres into a fold above the flags.
    v.y = max(0.023 + 0.009 * (1 - u), v.y)
  }
  function step(a, time) {
    let dt = oldTime == null ? 1 / 60 : time - oldTime,
      reset = dt > 0.15 || dt < 0 || oldTime === null
    if (dt <= 0.00001 && !reset) return
    dt = reset ? 1 / 60 : dt
    const { limbs, pelvis } = a.model
    pelvis.updateWorldMatrix(true, true)
    inv.copy(pelvis.matrixWorld).invert()
    for (let side = 0; side < 2; side++) {
      let pair = legs[side],
        l = limbs[side]
      let k = 0
      for (let joint of [l.hip, l.knee, l.foot])
        pair[k++].setFromMatrixPosition(joint.matrixWorld).applyMatrix4(inv)
    }
    const duck = a.duck || 0,
      grip = a.grip || 0,
      fall = a.fall || 0,
      hug = a.hug || 0
    const waistOffset = a.model.lumbar.position.clone().sub(V(0, 0.05, 0))
    const waistQ = a.model.lumbar.quaternion.clone().identity()
    let pos = pelvis.getWorldPosition(center)
    let yaw = a.yaw + pelvis.rotation.y,
      dy = yaw - (oldYaw ?? yaw)
    let spin = clamp(Math.atan2(sin(dy), cos(dy)) / dt, -7, 7)
    vel
      .subVectors(pos, oldPos)
      .multiplyScalar(1 / dt)
      .clampLength(0, 3.3)
    if (reset) {
      vel.set(0, 0, 0)
      lastV.set(0, 0, 0)
      lastSpin = 0
    }
    force
      .subVectors(vel, lastV)
      .applyAxisAngle(axis.set(0, 1, 0), -yaw)
      .clampLength(0, 1.1)
    oldTime = time
    oldPos.copy(pos)
    oldYaw = yaw
    lastV.copy(vel)
    let gather = guard ? 0 : clamp(duck * (1 - 0.77 * hug) + max(0, a.sink || 0) * 2.84)
    let times = min(10, max(1, Math.round(dt * 90))),
      ds = dt / times
    for (let n = 0; n < times; n++) {
      for (let i = 0; i < count; i++) {
        let { q, last, base, u, front, side, weight } = node[i]
        let loose = u * u,
          swirl = clamp((spin - lastSpin) * 0.028 + spin * 0.018, -0.18, 0.18) * loose
        goal.copy(base)
        if (!guard) {
          const crouch = duck * (1 - hug),
            lift = gather
          goal.y +=
            u * (0.147 * crouch + 0.066 * hug + grip * 0.115 + 0.025 * a.gait) +
            0.029 * loose * abs(spin * 0.23)
          // Drive extra folds back over the bending knee and gather the
          // train in the direction opposite the turn.
          const billow = sin(u * 3.14159)
          goal.x += side * (0.023 * billow * lift + 0.031 * loose * abs(spin * 0.211))
          goal.z +=
            lift * (billow * (0.033 * front + 0.017) - 0.069 * loose) + 0.026 * loose * spin * side * 0.25
          goal.z += loose * (-0.019 * duck - 0.065 * a.gait) + u * 0.012 * front * duck
          // The advancing shin carries one panel forward. Let the other
          // drop, and pass the diagonal fold into the trailing hem.
          const free = a.gait * (1 - duck) * (1 - hug) * (1 - grip)
          const wave = a.stride - 0.19 - u * 0.52
          const passing = -side * cos(wave)
          goal.y +=
            loose * max(0, front) * (0.043 + 0.017 * sin(a.stride * 2 - 0.45) + 0.051 * passing) * a.gait
          goal.x += loose * 0.042 * sin(wave) * free
          goal.z += loose * free * (0.059 * passing + 0.032 * sin(2 * wave + 0.18) * max(0, front))
          goal.x += loose * (0.019 * sin(time * 2.1 + front * 3) + 0.007 * sin(7 * time + side * 3) * a.gait)
          goal.z += 0.016 * loose * sin(time * 2.7 + side * 3)
          const tuck = clamp(side * 1.5) * clamp(front + 0.32) * sin(u * PI) * (1 - grip) * (1 - hug)
          goal.y += tuck * (0.022 + 0.023 * a.gait)
          goal.x += tuck * 0.016
        } else {
          // The shorter tunic catches the thigh first. The back panels
          // lag on a turn and settle below the belt after a halt.
          const pass = -side * cos(a.stride - 0.14 - u * 0.68)
          const pace = a.gait * (1 - grip)
          const carry = a.shoulderFlow || 0
          goal.z += loose * ((front * 0.017 - 0.02 + 0.047 * pass) * pace - 0.027 * carry * (1 - front))
          goal.y += loose * max(0, front) * (0.022 + 0.021 * pass) * pace
          goal.x += loose * (0.018 * pace * sin(a.stride - 0.65) - 0.017 * spin * (1 - front) * 0.34)
          goal.z += loose * side * 0.018 * (a.afterTurn || 0)
        }
        goal.x -= swirl * base.z
        goal.z += swirl * base.x
        if (!guard && u < 0.154) {
          const back = clamp(1 - u * 6.5)
          goal.applyQuaternion(waistQ.identity().slerp(a.model.lumbar.quaternion, back))
          goal.addScaledVector(waistOffset, back)
        }
        if (!weight || reset) {
          q.copy(goal)
          last.copy(goal)
          continue
        }
        tmp.subVectors(q, last).multiplyScalar(Math.exp(-ds * (guard ? 13 : 8.4)))
        last.copy(q)
        if (n === 0) {
          tmp.addScaledVector(force, -loose * ds * 0.75)
          tmp.x -= base.z * (spin - lastSpin) * ds * loose * 0.45
          tmp.z += base.x * (spin - lastSpin) * ds * loose * 0.45
        }
        q.add(tmp.clampLength(0, 0.037))
        q.y -= 5.8 * ds * ds
        q.lerp(goal, clamp((guard ? 356 : 198) * (1.8 - u) * ds * ds))
      }
      for (let k = 0; k < 3; k++) {
        for (let j = 0; j < links.length; j++) {
          let [x, y, l, w] = links[j]
          tmp.subVectors(y.q, x.q)
          let f = w * (1 - l / max(0.00001, tmp.length()))
          x.q.addScaledVector(tmp, f * x.weight)
          y.q.addScaledVector(tmp, -f * y.weight)
        }
        for (let i = 2 * sides; i < count; i++) {
          let { q, u, side, front, base } = node[i]

          if (u > 0.13) {
            for (let [top, knee, ankle] of legs) {
              let lo = q.y > knee.y ? knee : ankle,
                hi = q.y > knee.y ? top : knee
              let f = clamp((hi.y - q.y) / max(0.01, hi.y - lo.y))
              let lx = mix(hi.x, lo.x, f),
                lz = mix(hi.z, lo.z, f)
              if (!guard && q.y > ankle.y + 0.16)
                lz -= max(0, lz - 0.177) * 0.24 * gather * min(1, (q.y - ankle.y - 0.16) * 8)
              let r = guard ? 0.112 : 0.109 - 0.019 * u
              let dx = q.x - lx,
                dz = q.z - lz
              // Project from inside each leg, including a knee that crossed the cloth
              // between frames. Preserve the side each part of the hem belongs to.
              let sx = Math.sign(side),
                sz = Math.sign(front)
              if (abs(front) > 0.36 && abs(dx) < r * 1.56) {
                let margin = r * Math.sqrt(max(0, 1 - (dx / (1.56 * r)) ** 2))
                if (dz * sz < margin) q.z = lz + margin * sz
              }
              if (abs(side) > 0.56 && abs(dz) < r * 1.38) {
                let margin = r * Math.sqrt(max(0, 1 - (dz / (1.38 * r)) ** 2))
                if (dx * sx < margin) q.x = lx + margin * sx
              }
            }
          }
          // Fold the loose edge back in over the near boot as the legs bend.
          // Distribute the gather over several rings to keep the hem off the floor.
          if (!guard && gather > 0.001) {
            const advance = (0.5 + 0.5 * -side * cos(a.stride - 0.293)) * a.gait
            const crease = 0.018 * sin(u * 17 + front * 2 + side * 1.85 + sin(a.stride) * 0.6)
            const opening = clamp((u - 0.468) * 1.88)
            const weight = gather * clamp((u - 0.273) * 2.61)
            const top = 0.058 + 0.067 * max(0, front) + 0.086 * advance * max(0, front)
            const fold = base.z - 0.074 * opening + 0.035 * crease + 0.035 * max(0, front) * advance
            q.z = mix(q.z, fold, 0.088 * weight)
            q.x = mix(q.x, base.x + side * crease, 0.079 * weight)
            q.y = mix(q.y, base.y + u * (0.919 - pelvis.position.y) + opening * (top - 0.072), 0.139 * weight)
          }
          if (!guard && a.kneel > 0) {
            const rest = a.kneel * clamp((u - 0.21) * 1.95)
            q.z = mix(q.z, base.z + 0.065 * front - 0.073, 0.131 * rest)
            q.x = mix(q.x, base.x + 0.073 * side, 0.12 * rest)
          }
          q.y = max(q.y, -pelvis.position.y + 0.047)
          if (!guard && hug > 0.01) q.z = max(q.z, -0.39 + 0.162 * hug)
          if (guard && fall > 0.07) q.z = min(q.z, 0.28 - 0.137 * fall)
        }
      }
    }
    lastSpin = spin
    if (bounds) {
      nearby.length = 0
      for (const o of bounds.obstacles) {
        if (!o.gone && abs(o.x - pos.x) < o.rx + 0.701 && abs(o.z - pos.z) < o.rz + 0.701) nearby.push(o)
      }
    }
    for (let i = 0; i < count; i++) {
      let { q, u, a: angle, side, front } = node[i]
      const rip =
        (0.0031 * sin(angle * 19 + u * 3.1) +
          0.0046 * cos(angle * 12 + 0.88 * sin(5 * u)) +
          0.0023 * sin(22 * u + 4 * angle)) *
        sin(u * 2.27)
      const above = node[max(i - sides, i % sides)].q,
        below = node[min(i + sides, count - sides + (i % sides))].q
      const smoothness = guard ? 0.14 : 0.204 * clamp(u * 8) * clamp(12 - 12 * u)
      let x = q.x + rip * side + (above.x + below.x - 2 * q.x) * smoothness
      let y = q.y + (above.y + below.y - 2 * q.y) * smoothness
      let z = q.z + rip * front + (above.z + below.z - 2 * q.z) * smoothness
      // A bent leg carries fabric forward. Redirect compression into long
      // pleats hanging from each knee while retaining the simulated hem lag.
      if (!guard && duck > 0.001) {
        const spread = clamp(0.5 + side * 0.94)
        const knee = mix(legs[0][1].z, legs[1][1].z, spread)
        const ankle = mix(legs[0][2].z, legs[1][2].z, spread)
        const fore = max(0, front),
          rim = u * u
        const load = clamp((knee - 0.102) * 3.34)
        const sway = sin(angle * 3 + 0.61 * cos(a.stride) + u * 4)
        const ridge = angle * 12 + 0.5 * sin(4 * angle) + 0.71 * sway + 0.42 * side * load
        const pleat =
          (0.014 * cos(ridge) + 0.009 * cos(ridge * 0.5 + 0.42) + 0.006 * sin(angle * 16 + 1.31 * u)) *
          (0.25 + u)
        const ledge = sin(PI * u) * (1 + 0.22 * side * sway)
        const width = 0.12 + 0.072 * (1 - Math.exp(-u * 8)) + 0.113 * u ** 1.53 + pleat + 0.021 * ledge
        const depth = 0.09 + 0.057 * (1 - Math.exp(-u * 9)) + 0.136 * u ** 1.6 + pleat
        const carry = fore * (0.48 + 0.52 * fore) * ledge * (0.064 + 0.152 * load)
        const train = rim * (0.087 + 0.045 * a.gait)
        const edge = clamp((ankle + 0.171) * 2.37)
        const tx = width * side + 0.0052 * rim * spin + 0.021 * ledge * side * load
        const tz = depth * front + carry + rim * fore * (0.061 + 0.098 * edge) - train
        const ty =
          0.157 -
          (pelvis.position.y + 0.06) * u +
          0.052 * carry +
          rim * (0.017 * sway + 0.28 * pleat + 0.008 * sin(9 * angle) + fore * (0.027 + 0.081 * edge))
        const blend = duck * (1 - 0.84 * hug) * (1 - (a.kneel || 0)) * clamp((u - 0.049) * 8)
        x = mix(x, tx, blend * (0.878 - 0.252 * rim))
        y = mix(y, ty, blend * (0.872 - 0.257 * rim))
        z = mix(z, tz, blend * (0.833 - 0.245 * rim))
      }
      // When kneeling, spare length spreads towards the side and back.
      // Shape the compression along the bias to avoid parallel concertina folds.
      if (!guard && a.kneel > 0) {
        const open = clamp((u - 0.058) * 4.7) * a.kneel
        const pocket = 0.5 + 0.5 * side * (a.stance || 1)
        const forward = max(0, front),
          rim = u ** 2.97
        const crease = sin(angle * 9 + u * 3.5 + sin(angle * 3.1)) * u * 0.018
        const wide = 0.115 + 0.073 * (1 - Math.exp(-u * 7)) + 0.098 * rim + 0.069 * u + crease
        const depth = 0.117 + 0.099 * u + 0.196 * rim + 0.084 * max(0, -front) + crease
        const knee = forward * pocket * sin(PI * u)
        const floor = -pelvis.position.y + 0.037
        const height =
          mix(0.152, floor, 1 - (1 - u) ** 1.62) + knee * 0.105 + 0.022 * sin(angle * 6.2 + u * 13) * u
        x = mix(x, wide * side + rip, 0.79 * open)
        y = mix(y, max(height, floor), 0.92 * open)
        z = mix(z, front * depth - 0.07 * rim + 0.177 * knee + 0.028 * side * rim, 0.71 * open)
      }
      // Resolve against the shin again after smoothing and folding. The
      // moving ankle can arrive outside the interpolated hem during a turn.
      if (!guard && u > 0.49 && front > 0.05) {
        for (const [, knee, foot] of legs) {
          const factor = clamp((knee.y - y) / max(0.036, knee.y - foot.y))
          const sx = mix(knee.x, foot.x, factor),
            sz = mix(knee.z, foot.z, factor)
          const outside = abs(x - sx) / 0.162
          const cover = smooth(1 - outside) * smooth((u - 0.49) * 3.2)
          const extension = 0.121 + 0.038 * smooth((factor - 0.65) * 3)
          const gap = sz + extension - z
          if (gap > 0) z += gap * cover * (1 - 0.92 * (a.kneel || 0))
          const within = abs(z - sz)
          if (within < 0.154 && side * sx > 0 && abs(side) > 0.59) {
            const width = abs(sx) + 0.112 * (1 - (within / 0.154) ** 2)
            x += Math.sign(side) * max(0, width - abs(x)) * smooth((u - 0.48) * 4)
          }
        }
      }
      if (guard && fall > 0.01) {
        const m = pelvis.matrixWorld.elements
        const clearance = m[1] * x + m[5] * y + m[9] * z + m[13] - 0.026
        if (clearance < 0) {
          const w = clearance / (m[1] * m[1] + m[5] * m[5] + m[9] * m[9])
          x -= m[1] * w
          y -= m[5] * w
          z -= m[9] * w
        }
        z = mix(z, clamp(z, -0.141, 0.18), fall)
      }
      if (bounds && u > 0.191) {
        contact.set(x, y, z).applyMatrix4(pelvis.matrixWorld)
        settle(contact, u)
        contact.applyMatrix4(inv)
        x = contact.x
        y = contact.y
        z = contact.z
      }
      positions.setXYZ(i, x, y, z)
    }
    positions.needsUpdate = true
    geo.computeVertexNormals()
  }
  return { mesh, step, node, sides, rows, bindRoom }
}
