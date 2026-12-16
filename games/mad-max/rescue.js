// One destination for the entire run, independent of the camera, odometer
// or reinforcements. The radius is the edge of the refuge's clearing.
import { hypot, atan2, sin, cos, wrap, clamp } from './core.js'
export const haven = { x: 476, z: -1321, r: 24 }
export function rescue() {
  const run = {}
  function navigate(h) {
    const x = haven.x - h.x,
      z = haven.z - h.z
    run.bearing = atan2(x, -z)
    run.remaining = Math.max(0, hypot(x, z) - haven.r)
  }
  function reset() {
    Object.assign(run, {
      wave: 0,
      phase: 'waiting',
      since: 0,
      breaking: 0,
      notice: '',
      until: 0,
      escaped: 0,
      elapsed: 0,
    })
    navigate({ x: 0, z: 0 })
  }
  function tell(text, t, span) {
    run.notice = text
    run.until = t + span
  }
  // An exhausted pack cannot replace its losses forever. A well-timed
  // drift and boost can leave it behind long before the last truck falls.
  function start(t) {
    run.wave++
    run.since = t
    run.phase = 'chase'
    run.breaking = 0
    if (run.wave > 1) tell(run.wave === 3 ? 'Last wave' : 'Wave 2', t, 1.65)
  }
  function regroup(t, cars, h, angle) {
    if (run.phase !== 'chase') return
    run.phase = 'clear'
    run.since = t
    run.escaped++
    for (const c of cars) {
      if (c.dead) continue
      c.retreat = true
      c.exiting = 0
      const side = (c.x - h.x) * cos(angle) + (c.z - h.z) * sin(angle)
      c.escapeHeading = angle + (side < 0 ? -1 : 1) * (1.02 + 0.094 * (c.rank % 5))
      c.left = true
      c.attack = c.order = 0
      c.cutoff = false
    }
    tell(run.wave === 3 ? 'Home stretch' : 'Lost them', t, 1.65)
  }
  function track(dt, t, h, angle, cars, boost) {
    navigate(h)
    if (run.phase !== 'chase') return
    let close = 0,
      pressing = 0
    for (const c of cars) {
      if (c.dead || c.retreat) continue
      const x = c.x - h.x,
        z = c.z - h.z
      const behind = z * cos(angle) - x * sin(angle)
      const across = Math.abs(x * cos(angle) + z * sin(angle))
      if (behind < 17 && behind > -35 && across < 18) close++
      if (!c.left && behind < 35 && across < 30) pressing++
    }
    const age = t - run.since
    const empty = !close && !pressing
    const outpaced = !close && boost > 0.1 && h.v > 20
    run.breaking = empty || outpaced ? run.breaking + dt : 0
    // Leave enough road for the next pack, including when the player
    // takes a direct line in one of the quicker cars.
    const breakaway = run.wave === 1 ? 918 : run.wave === 2 ? 448 : 118
    if (
      run.remaining < breakaway ||
      (age > 7 && run.breaking > 0.55) ||
      (age > 13 + run.wave * 1.4 && !close) ||
      age > 16 + run.wave * 1.55
    )
      regroup(t, cars, h, angle)
  }
  function due(t) {
    if (!run.wave) return t >= 2 - 1e-8
    if (run.phase !== 'clear' || run.wave >= 3 || run.remaining < 145) return false
    const gap = t - run.since
    return gap > 4.8 && (run.remaining < (run.wave === 1 ? 990 : 560) || gap > 9)
  }
  function assist(dt, a, steer) {
    const error = wrap(run.bearing - a)
    const near = clamp(1 - run.remaining / 120)
    const reach = 0.143 + 0.39 * near
    if (Math.abs(error) >= reach || Math.abs(steer) > 0.27) return 0
    return error * (1 - Math.exp(-dt * (0.86 + 1.9 * near))) * clamp(3 * (1 - Math.abs(error) / reach))
  }
  function cue(t) {
    if (t < 3.5) return 'Get both women to the light'
    if (t < run.until) return run.notice
    if (run.remaining < 90) return 'Almost there'
    return ''
  }
  return Object.assign(run, { reset, start, track, due, assist, cue })
}
