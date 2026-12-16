import { vertex as vsh, wash as fsh, outline } from './ink.js'
import * as T from 'three'
export { T }
export const { sin, cos, atan2, hypot, abs, min, max, floor, PI, sqrt, exp, round } = Math,
  TAU = PI * 2
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  mix = (a, b, t) => a + (b - a) * t,
  damp = (a, b, s, dt) => mix(a, b, 1 - exp(-s * dt)),
  wrap = (a) => atan2(sin(a), cos(a))
export function rng(s) {
  return () => ((s = (Math.imul(1664525, s) + 1013904223) | 0) >>> 0) / 4294967296
}
export const tone = (c, t) =>
  (min(255, (c >> 16) * t) << 16) + (min(255, ((c >> 8) & 255) * t) << 8) + (min(255, (c & 255) * t) | 0)
export const pick = (r, list) => list[floor(r() * list.length)]
export function group(p) {
  let g = new T.Group()
  if (p) p.add(g)
  return g
}
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(64, 1, 0.25, 690)
const random = rng(986),
  size = 64,
  data = Uint8Array.from({ length: size ** 3 }, () => random() * 256)
const noise = new T.Data3DTexture(data, size, size, size)
noise.wrapS = noise.wrapT = noise.wrapR = T.RepeatWrapping
noise.format = T.RedFormat
noise.magFilter = noise.minFilter = T.LinearFilter
noise.needsUpdate = true
export const uni = {
  centre: { value: new T.Vector3() },
  gale: { value: 0 },
  sun: { value: new T.Vector3() },
  evening: { value: 0 },
  twilight: { value: 0 },
  blast: { value: new T.Vector4(0, 0, 0, 0) },
  reply: { value: new T.Vector4(0, 0, 0, 0) },
  pool: { value: [new T.Vector4(0, 0, 0, 0)] },
  overhead: { value: [new T.Vector3()] },
  flare: { value: new T.Vector4(0, 0, 0, 0) },
  strike: { value: new T.Vector4(0, 0, 0, 0) },
  salt: { value: noise },
  sources: { value: Array.from({ length: 24 }, () => new T.Vector4()) },
  glow: { value: Array.from({ length: 24 }, () => new T.Vector3()) },
  activeLamps: { value: 0 },
  vehicleLight: { value: Array.from({ length: 14 }, () => new T.Vector4()) },
  vehicles: { value: 0 },
  depth: { value: null },
  time: { value: 0 },
  lightVP: { value: new T.Matrix4() },
  brake: { value: 0 },
  cars: { value: Array.from({ length: 14 }, () => new T.Vector4(1e6, 0, 1, 0)) },
  feet: { value: Array.from({ length: 18 }, () => new T.Vector4(1e6, 0, 1e6, 0)) },
  patrol: { value: Array.from({ length: 4 }, () => new T.Vector3(1e6, 0, 0)) },
}
export const mat = new T.ShaderMaterial({
  uniforms: uni,
  vertexShader: vsh,
  fragmentShader: fsh,
  side: T.DoubleSide,
})
// Keep the depth buffer active during the reveal. The front surface blends against
// the original street once, so windows, walls and furniture never accumulate opacity.
const coverMaterials = [],
  streetView = { value: null }
let reveals = 0
export function beginCover() {
  reveals = 0
}
export function coverage(object, opacity) {
  let level = round(clamp(opacity) * 100)
  if (level > 0 && level < 100) reveals++
  if (object.userData.cover === level) return
  object.userData.cover = level
  let layer = level === 100 ? 0 : level === 0 ? 2 : 1
  const material =
    layer !== 1
      ? mat
      : (coverMaterials[level] ??= new T.ShaderMaterial({
          uniforms: { ...uni, streetView, cover: { value: level / 100 } },
          defines: { CUTAWAY: 1 },
          vertexShader: vsh,
          fragmentShader: fsh,
          side: T.DoubleSide,
        }))
  object.traverse((m) => {
    if (m.isMesh) {
      m.layers.set(layer)
      m.material = material
    }
  })
}
export function mesh(geo, parent, material = mat) {
  let o = new T.Mesh(geo, material)
  if (parent) parent.add(o)
  return o
}
export class Build {
  constructor() {
    this.a = []
    this.ii = []
    this.origin()
  }
  origin(x = 0, y = 0, z = 0, c = 1, s = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.c = c
    this.s = s
    return this
  }
  pt(p, color, k = 0, u = p[0], v = p[2], f = 1) {
    let [x, y, z] = p
    this.a.push(
      this.x + this.c * x - this.s * z,
      this.y + y,
      this.z + this.s * x + this.c * z,
      ((color >> 16) * f) / 255,
      (((color >> 8) & 255) * f) / 255,
      ((color & 255) * f) / 255,
      k,
      u,
      v,
    )
  }
  q(a, b, c, d, C, k = 0, f = 1, g = 1) {
    let i = this.a.length / 9
    this.pt(a, C, k, a[3], a[4], f)
    this.pt(b, C, k, b[3], b[4], f)
    this.pt(c, C, k, c[3], c[4], g)
    this.pt(d, C, k, d[3], d[4], g)
    this.ii.push(i, i + 1, i + 2, i, i + 2, i + 3)
    return this
  }
  tri(a, b, c, C, k = 0) {
    let i = this.a.length / 9
    this.pt(a, C, k)
    this.pt(b, C, k)
    this.pt(c, C, k)
    this.ii.push(i, i + 1, i + 2)
    return this
  }
  box(x, y, z, w, h, l, C, k = 0) {
    let a = x - w / 2,
      b = x + w / 2,
      d = y - h / 2,
      e = y + h / 2,
      f = z - l / 2,
      g = z + l / 2,
      i = this.a.length / 9
    for (let Y of [d, e])
      for (let Z of [f, g]) for (let X of [a, b]) this.pt([X, Y, Z], C, k, X, Z, Y == d ? 0.91 : 1)
    this.ii.push(
      i,
      i + 1,
      i + 5,
      i,
      i + 5,
      i + 4,
      i + 2,
      i + 3,
      i + 7,
      i + 2,
      i + 7,
      i + 6,
      i,
      i + 2,
      i + 6,
      i,
      i + 6,
      i + 4,
      i + 1,
      i + 3,
      i + 7,
      i + 1,
      i + 7,
      i + 5,
      i + 4,
      i + 5,
      i + 7,
      i + 4,
      i + 7,
      i + 6,
      i,
      i + 1,
      i + 3,
      i,
      i + 3,
      i + 2,
    )
    return this
  }
  tube(a, b, r, R, C, k = 0, N = 7, aspect = 1) {
    let x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2],
      len = hypot(x, y, z) || 1
    x /= len
    y /= len
    z /= len
    let m = hypot(x, z),
      u = m > 1e-6 ? z / m : 1,
      w = m > 1e-6 ? -x / m : 0
    let i = this.a.length / 9
    for (let j = 0; j < N; j++) {
      let o = (TAU * (j + 0.5)) / N,
        U = cos(o),
        V = sin(o) * aspect,
        dx = u * U + y * w * V,
        dy = (z * u - x * w) * V,
        dz = w * U - y * u * V
      this.pt([a[0] + dx * r, a[1] + dy * r, a[2] + dz * r], C, k, 0, 0, 0.92)
      this.pt([b[0] + dx * R, b[1] + dy * R, b[2] + dz * R], C, k)
      let p = i + 2 * j,
        q = i + 2 * ((j + 1) % N)
      this.ii.push(p, p + 1, q, p + 1, q, q + 1)
      if (j > 0 && j < N - 1) this.ii.push(i, p, q, i + 1, p + 1, q + 1)
    }
    return this
  }
  geo() {
    let g = new T.BufferGeometry(),
      v = new T.InterleavedBuffer(new Float32Array(this.a), 9)
    for (let [name, n, start] of [
      ['position', 3, 0],
      ['tint', 3, 3],
      ['kind', 1, 6],
      ['uv', 2, 7],
    ])
      g.setAttribute(name, new T.InterleavedBufferAttribute(v, n, start))
    g.setIndex(this.ii)
    g.computeBoundingSphere()
    return g
  }
  done(parent) {
    return mesh(this.geo(), parent)
  }
}
export const mobile =
  matchMedia('(pointer:coarse)').matches ||
  (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 1024)
export function setup(canvas) {
  document.documentElement.classList.toggle('upright', !mobile)
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: DEBUG && location.hash === '#capture',
  })
  renderer.autoClear = true
  renderer.setClearColor(0x050811, 0)
  const sw = mobile ? 1024 : 1536,
    sh = sw
  const shadow = new T.WebGLRenderTarget(sw, sh),
    beam = new T.OrthographicCamera(-39, 39, 39, -39, 0.1, 210)
  beam.layers.enable(1)
  beam.layers.enable(2)
  camera.layers.enable(3)
  shadow.depthTexture = new T.DepthTexture(sw, sh)
  shadow.depthTexture.compareFunction = T.LessEqualCompare
  shadow.depthTexture.magFilter = shadow.depthTexture.minFilter = T.LinearFilter
  uni.depth.value = shadow.depthTexture
  const flat = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false })
  const frame = new T.WebGLRenderTarget(2, 2, { depthTexture: new T.DepthTexture(2, 2) })
  const postScene = new T.Scene(),
    postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const post = new T.ShaderMaterial({
    defines: { SAMPLES: mobile ? 4 : 6 },
    uniforms: {
      pic: { value: frame.texture },
      tight: { value: null },
      broad: { value: null },
      zbuf: { value: frame.depthTexture },
      px: { value: new T.Vector2() },
      time: uni.time,
      impact: { value: 0 },
    },
    vertexShader: `
 varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: outline,
  })
  postScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), post))
  postCam.position.z = 1
  // Cap the GPU render area independently of the DOM. Text stays at screen resolution.
  let quality = 1,
    debt = 0,
    recovery = 0,
    cooldown = 0
  let lastW = 0,
    lastH = 0
  function resize() {
    let w = max(1, canvas.clientWidth),
      h = max(1, canvas.clientHeight)
    const scale =
      min(devicePixelRatio, (mobile ? 1152 : 1560) / max(w, h), sqrt((mobile ? 615000 : 1460000) / (w * h))) *
      quality
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    w = max(1, round(w * scale))
    h = max(1, round(h * scale))
    if (w === lastW && h === lastH) return
    lastW = w
    lastH = h
    renderer.setSize(w, h, false)
    frame.setSize(w, h)
    streetView.value?.dispose()
    streetView.value = new T.FramebufferTexture(w, h)
    post.uniforms.px.value.set(1 / w, 1 / h)
  }
  function adapt(ms) {
    // Ignore startup, hidden-tab gaps and the deliberately throttled title.
    if (ms <= 0 || ms > 155 || (DEBUG && window.manual)) return
    if (cooldown > 0) {
      cooldown -= ms
      return
    }
    debt = max(0, debt + (ms > 26 ? min(ms, 58) : -ms * 1.65))
    recovery = ms < 20 ? recovery + ms : max(0, recovery - ms * 6)
    if (debt > 650 && quality > 0.65) quality = max(0.64, quality * 0.83)
    else if (recovery > 5400 && quality < 1) quality = min(1, quality * 1.125)
    else return
    cooldown = 1800
    recovery = debt = 0
    resize()
  }
  resize()
  addEventListener('resize', resize)
  function draw(x, z, t, hit) {
    uni.time.value = t
    post.uniforms.impact.value = hit
    const sx = round(x * 12) / 12,
      sz = round(z * 12) / 12
    beam.position.set(sx - 66, 92, sz - 57)
    beam.lookAt(sx, 0, sz)
    beam.updateMatrixWorld()
    uni.lightVP.value.multiplyMatrices(beam.projectionMatrix, beam.matrixWorldInverse)
    renderer.setRenderTarget(shadow)
    scene.overrideMaterial = flat
    renderer.render(scene, beam)
    scene.overrideMaterial = null
    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)
    if (reveals) {
      renderer.copyFramebufferToTexture(streetView.value)
      renderer.autoClear = false
      camera.layers.set(1)
      renderer.render(scene, camera)
      camera.layers.set(0)
      camera.layers.enable(3)
      renderer.autoClear = true
    }
    renderer.setRenderTarget(null)
    renderer.render(postScene, postCam)
  }
  draw.adapt = adapt
  return draw
}
