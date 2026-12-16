// The hot side of the front carries a column of ash, inside-out flame
// and scraps. The axis moves across the ground independently of the chase.
import { T, scene, uni, clamp, rng, cos, sin, hypot } from './core.js'
import { pigment } from './pigment.js'
import { level } from './sand.js'
import { thunder } from './audio.js'
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const material = new T.ShaderMaterial({
  uniforms: uni,
  vertexShader: `
 varying vec3 cell,paint,world,normalEye;
 void main(){
    vec4 point=instanceMatrix*vec4(position,1.);
    cell=position;
    paint=instanceColor;
    world=point.xyz;
    normalEye=normalize(mat3(instanceMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*point;
 }`,
  fragmentShader: `
 ${pigment}
 uniform float time;
 varying vec3 cell,paint,world,normalEye;
 void main(){
  float tick=floor(time*16.)*.0625;
  vec3 p=cell*2.9+vec3(paint.y,tick*-2.1,paint.y*.69);
  float roll=wash(p);
  float dry=dab(p*5.9+.73*roll);
  float edge=abs(dot(normalize(cameraPosition-world),normalize(normalEye)));
  if(edge+.34*roll+.15*dry<.12)discard;
  float t=paint.x+.45*roll+.121*dry-.25*(1.-edge);
  vec3 soot=mix(vec3(.116,.048,.058),vec3(.483,.141,.037),smoothstep(-.37,.17,t));
  soot+=vec3(.15,.069,.022)*smoothstep(.0,.45,normalEye.y+roll);
  vec3 color=mix(soot,flame(t,dry),smoothstep(-.045,.125,t));
  if(paint.z>.5)color=paint.z>1.5?vec3(.101,.061,.062):vec3(1.,.82,.41);
  gl_FragColor=vec4(color,.854);
 }`,
})
export function vortex() {
  const cells = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), material, 306)
  cells.frustumCulled = false
  cells.layers.set(3)
  cells.name = 'Fire whirl'
  cells.visible = false
  cells.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(cells)
  const o = new T.Object3D(),
    tint = new T.Color(),
    rand = rng(534)
  const seeds = Array.from({ length: 306 }, () => [rand(), rand(), rand(), rand()])
  let spot, next
  function reset() {
    spot = null
    next = 12.3
    cells.visible = false
    uni.thermal.value.w = 0
  }
  function step(dt, t, h, heading, cars, combat, stats) {
    if (t >= next) {
      const side = stats.whirls % 2 ? 1 : -1
      const lead = clamp(h.v, 15, 29) * 4.6
      spot = {
        x: h.x + lead * sin(heading) + side * cos(heading) * 16,
        z: h.z - lead * cos(heading) + side * sin(heading) * 16,
        angle: heading,
        start: t,
        side,
        touched: new Set(),
      }
      stats.whirls++
      next += stats.whirls % 2 ? 69.9 : 34.1
    }
    if (!spot) return
    const q = spot,
      u = t - q.start
    if (u > 9.4) {
      spot = null
      return
    }
    q.x -= q.side * cos(q.angle) * dt * 2.35
    q.z -= q.side * sin(q.angle) * dt * 2.35
    const r = hypot(q.x - h.x, q.z - h.z)
    q.strength = smooth(u / 2.2) * (1 - smooth((u - 7.1) / 2.3))
    if (r < 46 && !q.heard) {
      thunder(q.side * 0.73, 0.63)
      q.heard = true
    }
    if (r > 37 || q.strength < 0.6) return
    for (const c of [h, ...cars]) {
      if (c.dead || q.touched.has(c)) continue
      const x = q.x - c.x,
        z = q.z - c.z,
        d = hypot(x, z)
      if (d < 10 && d > 0.8) {
        const wind = ((10 - d) * dt * (c === h ? 0.68 : 1.78)) / d
        c.dx += wind * (x * 0.51 - z * 0.86)
        c.dz += wind * (z * 0.51 + x * 0.86)
      }
      if (d < 3.1) {
        q.touched.add(c)
        combat.hazard(c, h, q.side, 0.058, true)
        stats.scorched++
      }
    }
  }
  function draw(t) {
    uni.thermal.value.w = 0
    cells.visible = !!spot && spot.strength > 0.005
    if (!cells.visible) return
    const { x, z, strength: w } = spot,
      base = level(x, z)
    uni.thermal.value.set(x, base, z, w)
    const tick = Math.floor(t * 24) / 24
    let count = 0
    for (let i = 0; i < seeds.length; i++) {
      const [a, b, c, d] = seeds[i]
      const ember = i > 204,
        heel = i < 33
      const u = heel ? 0.012 * b : (a + t * (ember ? 0.25 + b * 0.17 : 0.116 + 0.05 * b)) % 1
      const rise = u * 39
      const axisX = 3 * u + sin(7 * u + tick * 1.51) * u * 3
      const axisZ = cos(6 * u + tick * 1.24) * u * 3
      const width = 1.02 + 10.71 * u * u + 2.21 * Math.exp(-15 * u)
      const r = width * (heel ? 1.1 + b * 0.45 : ember ? 1.34 + d * 1.48 : 0.68 + b * 0.49)
      const spin = (i % 3) * 2.094 + u * 9.57 + tick * 2.93 + (c - 0.5) * (ember ? 5.1 : 1.54)
      const live = heel ? 1 : smooth(u * 24) * (1 - smooth((u - 0.84) / 0.16))
      const size =
        w *
        live *
        (ember ? 0.03 + 0.107 * d : heel ? 0.78 + 0.6 * c : (0.89 + 0.43 * width) * (0.54 + 0.66 * d))
      if (size < 0.012) continue
      o.position.set(
        x + axisX + w * r * cos(spin),
        base - 0.27 + rise + Number(heel) * b,
        z + axisZ + w * r * sin(spin),
      )
      o.scale.set(size * (ember ? 4 : 1.28), size * (heel ? 0.72 : ember ? 0.52 : 1.65), size)
      o.rotation.set(0.25, -spin + 1.57, ember ? 0.38 : -0.56, 'YXZ')
      o.updateMatrix()
      cells.setMatrixAt(count, o.matrix)
      const heat = heel ? 0.12 + 0.39 * d : (i % 3 === 0 ? 0.87 : 0.42) - 0.78 * u + 0.25 * (b - 0.5)
      cells.setColorAt(count++, tint.setRGB(heat, 182 * b, ember ? (b > 0.75 ? 2 : 1) : 0))
    }
    cells.count = count
    cells.instanceMatrix.needsUpdate = true
    if (cells.instanceColor) cells.instanceColor.needsUpdate = true
  }
  return {
    draw,
    reset,
    step,
    get spot() {
      return spot
    },
  }
}
