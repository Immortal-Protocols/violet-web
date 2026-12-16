import { max, mix, clamp, PI, sin, smooth, hypot, cos } from './shapes.js'
import { sound } from './sound.js'
import { clear } from './nav.js'

// The same photometric falloff drives the room shaders, automatic
// stowing beside a fire, and the light reaching Violet in the simulation.
export const falloffStart = 0.34
export const lanternRadius = 3.29
export const wickRadius = 3.52
export function incident(source, p, height) {
  const d = hypot(source.x - p.x, source.z - p.z, source.y - height)
  const r = source.radius || 4.72
  return (source.power / (0.45 + d * d)) * (1 - smooth((d / r - falloffStart) / (1 - falloffStart)))
}
export function wickPower(p) {
  return 1.89 * p.glow * (1 - (p.stow || 0)) * (p.hidden ? 0 : 1 - 0.63 * p.duck)
}
function socketPosition(a, fallback) {
  const mark = a.socket || fallback
  const c = cos(a.yaw),
    s = sin(a.yaw)
  return { x: a.x + mark.x * c + mark.z * s, y: mark.y, z: a.z + mark.z * c - mark.x * s }
}
export function candleLight(p) {
  return {
    ...socketPosition(p, { x: -0.31, z: 0.34, y: 1.31 - 0.28 * p.duck }),
    power: wickPower(p),
    radius: wickRadius,
  }
}
export function patrolLamp(g) {
  if (!g.lantern || g.lampRest || g.mode === 'down') return null
  if (g.mode === 'held') {
    if (!g.event) return null
    const after = g.event.age - g.event.hit
    const glow = 1 - smooth((after - 0.287) / (g.event.motion.fall[1] - 0.181))
    if (g.lostLamp && g.light) return { ...g.light, power: 1.09 * glow, radius: lanternRadius }
  }
  // Save a hand offset, never a stale world position. Fixed updates
  // between rendered frames still translate and rotate with the carrier.
  return {
    ...socketPosition(g, { x: -0.319, y: 0.794, z: 0.296 }),
    power: 1.61,
    radius: lanternRadius,
    color: [1, 0.526, 0.226],
  }
}
export function isDark(room, p) {
  if (room.intro) return room.cell.done === true
  // A passing lamp should never take control of her wick.
  let light = 0
  for (const l of room.lights) {
    if (l.power <= 0 || !clear(room, l, p, 0, true)) continue
    light = max(light, incident(l, p, 1))
  }
  return light < (p.dark ? 0.68 : 0.34)
}
function toggle(p, on, manual) {
  if (on === p.lit) return
  p.lit = on
  p.smoke = on ? 0 : 1.23
  p.match = on ? 0.58 : 0.414
  if (manual || p.carry > 0.328) sound(on ? 'strike' : 'snuff', p, manual ? 1 : 0.62)
}
export function switchWick(p) {
  if (!p.dark || p.match > 0 || p.act) return
  p.allowed = !p.allowed
  toggle(p, p.allowed, true)
}
export function updateWick(room, p, dt) {
  const dark = isDark(room, p)
  if (dark !== p.dark) {
    p.adapt += dt
    if (p.adapt > (room.intro ? 0.036 : dark ? 0.43 : 0.14)) {
      p.dark = dark
      p.adapt = 0
      toggle(p, p.allowed && dark, false)
    }
  } else p.adapt = 0
  p.match = max(0, p.match - dt)
  p.smoke = max(0, p.smoke - dt)
  let show = p.lit || p.smoke > 0.56
  p.carry = mix(p.carry, show ? 1 : 0, 1 - Math.exp(-dt * (show ? 8.7 : 5.3)))
  p.blow = p.match > 0 ? sin(PI * clamp(p.match / (p.lit ? 0.58 : 0.414))) : 0
  let lit = p.lit && p.match < 0.333
  p.glow = mix(p.glow, lit ? 1 : p.match > 0.271 && !p.lit ? 0.72 : 0, 1 - Math.exp(-(lit ? 11 : 26) * dt))
  if (p.glow < 0.005) p.glow = 0
  if (p.glow > 0.995) p.glow = 1
}
