import { T, clamp, damp, sin, cos } from './core.js'

// The shared portrait geometry stays immutable. Keep the crown attached
// and move the longer locks in the head's local coordinates.
export function windRig(head, index) {
  const g = (head.geometry = head.geometry.clone()),
    source = g.getAttribute('position')
  const coords = new Float32Array(source.count * 3)
  const ends = []
  for (let i = 0; i < source.count; i++) {
    const x = source.getX(i),
      y = source.getY(i),
      z = source.getZ(i),
      j = i * 3
    coords[j] = x
    coords[j + 1] = y
    coords[j + 2] = z
    if (g.getAttribute('kind').getX(i) !== 19 || y > 0.086) continue
    const w = clamp((0.087 - y) / (index ? 0.3 : 0.235))
    const weight = w * w * clamp((z + 0.1) * 8 + 0.4)
    ends.push({ j, x, y, z, weight, phase: index * 2.3 + x * 16 + z * 6 - w * 2.75 })
  }
  const pos = new T.BufferAttribute(coords, 3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', pos)
  g.boundingSphere.radius += 0.34
  let air = 0,
    cross = 0,
    lag = 0
  return (dt, t, car, yaw) => {
    if (car.v === 0 && t === 0) air = cross = lag = 0
    air = damp(air, clamp(car.v / 17), 6.2, dt)
    cross = damp(cross, clamp(car.roll * 7.4 + car.steer * 0.27, -1, 1), 6, dt)
    lag = damp(lag, cross, 8, dt)
    const left = cos(yaw),
      front = sin(yaw),
      cycle = t * (index ? 10.73 : 12.09)
    const wind = air * (index ? 0.157 : 0.131)
    const swing = (lag * 0.122 + sin(t * 5.17 + index) * 0.024) * air
    for (const { j, x, y, z, weight: w, phase: k } of ends) {
      const gust = sin(cycle + k) + 0.36 * sin(t * 19.35 + k * 2)
      const arm = swing + 0.024 * air * gust + 0.004 * sin(2.7 * t + k)
      const trail = wind * (1 + 0.135 * sin(t * 6.37 + k) + 0.063 * gust)
      coords[j] = x + w * (arm * left - trail * front)
      coords[j + 1] = y + w * air * (0.081 + 0.026 * gust + 0.019 * sin(cycle * 0.6 + k) + car.pitch * 0.2)
      coords[j + 2] = z + w * (trail * left + arm * front)
    }
    pos.needsUpdate = true
  }
}

// A stitched scarf on the driver's shoulder. Inertia is integrated in the
// car's local frame, then distance constraints keep the folds from stretching.
export function silk(shell, Build) {
  const strip = new Build(),
    N = 14
  for (let i = 0; i <= N; i++) {
    const w = 0.144 * (1 - (0.27 * i) / N)
    for (let side of [-1, 0, 1])
      strip.pt([side * w, 0, i * 0.165], side < 0 ? 0x961933 : side ? 0xdb2422 : 0xd02b23, 70)
    if (i)
      for (let j = 0; j < 2; j++) {
        let a = (i - 1) * 3 + j
        strip.ii.push(a, a + 1, a + 3, a + 1, a + 4, a + 3)
      }
  }
  const mesh = strip.done(shell)
  mesh.frustumCulled = false
  const g = mesh.geometry,
    p = g.attributes.position
  const point = Array.from(
    { length: N + 1 },
    (_, i) => new T.Vector3(-0.5 - i * 0.052, 1.39, 0.085 + i * 0.157),
  )
  const history = point.map((pt) => pt.clone())
  const delta = new T.Vector3(),
    v = new T.Vector3()
  let time = 0,
    acc = 0
  function step(c) {
    time += 1 / 60
    const speed = clamp(c.v / 16)
    const root = point[0]
    root.set(-0.51, 1.384 + 0.014 * sin(time * 4), 0.085)
    for (let i = 1; i <= N; i++) {
      const a = point[i],
        b = history[i],
        k = i / N
      v.copy(a).sub(b).multiplyScalar(0.955)
      b.copy(a)
      a.add(v)
      a.x += 0.0037 * sin(time * 6.3 - k * 7) - 0.0034 + 0.019 * c.steer * speed * k
      a.y += -0.0054 + 0.0085 * speed + 0.01 * sin(time * 10.6 - k * 8.6) * (0.45 + 0.55 * speed)
      a.z += 0.0108 + 0.016 * speed
    }
    for (let j = 0; j < 6; j++)
      for (let i = 1; i <= N; i++) {
        const a = point[i],
          b = point[i - 1]
        delta.copy(a).sub(b)
        delta.multiplyScalar(1 - 0.194 / Math.max(0.001, delta.length()))
        if (i !== 1) b.addScaledVector(delta, 0.42)
        a.addScaledVector(delta, i === 1 ? -1 : -0.58)
        a.y = Math.max(a.y, a.z < 1.19 ? 1.313 : 1.032)
      }
  }
  return (dt, t, c) => {
    acc += Math.min(0.066, dt)
    while (acc >= 1 / 60) {
      step(c)
      acc -= 1 / 60
    }
    const pose = Math.floor(time * 16) / 16
    for (let i = 0; i <= N; i++) {
      const a = point[i],
        k = i / N
      const twist = 0.74 * sin(pose * 8.7 - k * 8.8) + 0.26
      const width = 0.145 * (1 - 0.23 * k) * (0.9 + 0.1 * cos(k * 14 + pose * 3.16))
      for (let j = -1; j <= 1; j++) {
        p.setXYZ(
          i * 3 + j + 1,
          a.x + cos(twist) * j * width,
          a.y + sin(twist) * j * width + (j === 0 ? 0.029 : 0),
          a.z + (i === N && j === 0 ? -0.13 : 0),
        )
      }
    }
    p.data.needsUpdate = true
  }
}
