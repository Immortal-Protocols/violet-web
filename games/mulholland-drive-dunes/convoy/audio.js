import { soundBank } from './reports.js'
import { score } from './score.js'
export { musicReady } from './score.js'
import { sounds } from './foley.js'
import { clamp, sin, max, min, abs } from './core.js'
let ac,
  music,
  out,
  playReport,
  silenceTimer,
  buffer,
  sfx,
  stopped = false
export function audioInfo() {
  return sfx?.debug
}
export function audioStart(hero) {
  clearTimeout(silenceTimer)
  stopped = false
  if (!ac) {
    if (!window.AudioContext) return
    ac = new AudioContext()
    const compressor = ac.createDynamicsCompressor()
    compressor.threshold.value = -11.4
    compressor.knee.value = 13
    compressor.ratio.value = 3.7
    compressor.attack.value = 0.007
    compressor.release.value = 0.114
    const guard = ac.createWaveShaper()
    // Soft knee just above the compressor's normal working range.
    guard.curve = Float32Array.from({ length: 4097 }, (_, i) => {
      let x = i / 2048 - 1
      return abs(x) < 0.63 ? x : Math.sign(x) * (0.63 + 0.24 * Math.tanh((abs(x) - 0.63) / 0.24))
    })
    compressor.connect(guard).connect(ac.destination)
    out = ac.createGain()
    out.gain.value = 0.394
    out.connect(compressor)
    const musicBus = ac.createGain()
    const musicLevel = ac.createGain()
    musicLevel.gain.value = 0.956
    musicBus.connect(musicLevel).connect(out)
    sfx = sounds(ac, out, musicBus)
    playReport = soundBank(ac, stereo)
    buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
    const a = buffer.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    music = score(ac, musicBus)
  } else if (ac.state !== 'running') ac.resume()
  if (hero) sfx.start(hero)
  out.gain.setTargetAtTime(0.394, ac.currentTime, 0.058)
}
export function audioUpdate(pack, elapsed, steer, stall, stars, weather, boost) {
  if (!ac || stopped) return
  music(elapsed, stars, stall, false, boost)
  sfx.update(pack, elapsed, steer, stall, weather)
}
export function horn(c, side, range, urgent) {
  sfx?.horn(c, side, range, urgent)
}
export function contactSound(a, b, x, z, approach, friction, side, depth) {
  if (!stopped) sfx?.contactSound(a, b, x, z, approach, friction, side, depth)
}
export function bodyHit(side) {
  sfx?.bounce(side)
}
export function wreckSound(c, side) {
  sfx?.blast(c, side)
}
export function audioStop() {
  if (!ac) return
  out.gain.setTargetAtTime(0, ac.currentTime, 0.058)
  stopped = true
  clearTimeout(silenceTimer)
  silenceTimer = setTimeout(() => {
    if (ac.state === 'running') ac.suspend().catch(() => {})
  }, 360)
}
function generator(shape, freq, level, filter = 'lowpass', hz = 390, q = 0.72, bus = out) {
  let osc = shape === 'noise' ? ac.createBufferSource() : ac.createOscillator(),
    gain = ac.createGain(),
    eq = ac.createBiquadFilter()
  if (shape === 'noise') {
    osc.buffer = buffer
    osc.loop = true
  } else {
    osc.type = shape
    osc.frequency.setValueAtTime(freq, ac.currentTime)
  }
  eq.type = filter
  eq.frequency.setValueAtTime(hz, ac.currentTime)
  eq.Q.value = q
  gain.gain.setValueAtTime(level, ac.currentTime)
  osc.connect(eq)
  eq.connect(gain)
  gain.connect(bus)
  osc.start()
  return { osc, gain: gain.gain, f: osc.frequency, cut: eq.frequency }
}
function stereo(pan) {
  if (!ac.createStereoPanner) return out
  const node = ac.createStereoPanner()
  node.pan.value = clamp(pan, -0.9, 0.9)
  node.connect(out)
  return node
}
export function backfire(beat) {
  if (!ac) return
  for (let i = 0; i < 2; i++) {
    const now = ac.currentTime + i * 0.062
    const to = stereo(i ? 0.58 : -0.58)
    const pop = generator('noise', 0, 0.0001, 'lowpass', 2181, 1, to)
    pop.gain.exponentialRampToValueAtTime(0.396, now + 0.004)
    pop.gain.exponentialRampToValueAtTime(0.0001, now + 0.151)
    pop.cut.exponentialRampToValueAtTime(183, now + 0.102)
    pop.osc.stop(now + 0.172)
    const bark = generator('triangle', 144 + 16 * sin(beat * 3.1), 0.0001, 'lowpass', 580, 0.91, to)
    bark.f.exponentialRampToValueAtTime(43, now + 0.103)
    bark.gain.exponentialRampToValueAtTime(0.369, now + 0.007)
    bark.gain.exponentialRampToValueAtTime(0.0001, now + 0.198)
    bark.osc.stop(now + 0.2)
  }
}
export function volley(pan, alternate, cycle, opening) {
  sfx?.volley(pan, alternate, cycle, opening)
  if (ac && (opening || alternate)) {
    const now = ac.currentTime
    const whomp = generator('sine', alternate ? 139 : 183, 0.0001, 'lowpass', 432, 0.72, stereo(pan * 0.34))
    whomp.f.exponentialRampToValueAtTime(alternate ? 41 : 63, now + 0.063)
    whomp.gain.linearRampToValueAtTime(alternate ? 0.48 : 0.326, now + 0.004)
    whomp.gain.exponentialRampToValueAtTime(0.0001, now + (alternate ? 0.24 : 0.153))
    whomp.osc.stop(now + 0.25)
  }
  if (ac && alternate) {
    const now = ac.currentTime
    const rush = generator('noise', 0, 0.01, 'bandpass', 1541, 0.94, stereo(pan * 0.37))
    rush.gain.linearRampToValueAtTime(0.611, now + 0.064)
    rush.cut.exponentialRampToValueAtTime(213, now + 0.209)
    rush.gain.exponentialRampToValueAtTime(0.001, now + 0.288)
    rush.osc.stop(now + 0.29)
  }
  if (playReport)
    playReport(
      alternate ? 3 : cycle % 3 === 1 ? 2 : 0,
      0.035 + pan * 0.51,
      0,
      alternate ? 0.827 : cycle % 3 === 1 ? 0.924 : 1.024,
      alternate ? 0.851 : cycle % 3 === 1 ? 0.671 : 0.772,
    )
}
export function movement(cue) {
  if (playReport) playReport(4 + cue, 0.21, 0)
}
export function replySound(pan, c, distance) {
  sfx?.answer(c, pan, distance)
  const heavy = c.mass > 1.6
  if (playReport)
    playReport(
      c.jet ? 3 : heavy ? 1 : c.bike ? 0 : 1,
      pan,
      distance,
      c.jet ? 1.24 : heavy ? 0.723 : c.bike ? 1.29 : 1.064,
      0.851,
    )
}
export function ping(n, pan, final) {
  sfx?.hit(pan, final)
  if (!ac) return
  const t = ac.currentTime,
    p = stereo(pan)
  if (final) {
    for (let i = 0; i < 7; i++) {
      const o = generator('noise', 0, 0.0001, 'bandpass', 1340 + i * 540, 2.4, p)
      const at = t + 0.042 + i * 0.038 + 0.015 * sin(n + i)
      o.gain.setValueAtTime(0.0001, at)
      o.gain.exponentialRampToValueAtTime(0.282 - i * 0.024, at + 0.003)
      o.gain.exponentialRampToValueAtTime(0.0001, at + 0.103)
      o.osc.stop(at + 0.11)
    }
  }
  const tone = final ? 720 : 1127 + 131 * sin(n * 4.2)
  for (const [shape, hz, amp, dur] of [
    ['noise', 0, final ? 0.28 : 0.132, 0.092],
    ['sine', tone, 0.031, 0.093],
    ['triangle', tone * 1.69, 0.031, 0.07],
  ]) {
    const o = generator(shape, hz, amp, 'bandpass', hz || 3600, hz ? 0.95 : 1.43, p)
    if (o.f) o.f.exponentialRampToValueAtTime(hz * (final ? 0.43 : 0.87), t + dur)
    o.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.osc.stop(t + dur + 0.013)
  }
}

// A brief swell as the flame catches, then a softer, ragged tail.
export function burnSound(pan, distance) {
  if (!ac || distance > 28) return
  const bus = stereo(pan),
    now = ac.currentTime
  const level = 0.61 * clamp(1 - distance / 31)
  const air = generator('noise', 0, 0.0001, 'lowpass', 185, 0.81, bus)
  air.gain.exponentialRampToValueAtTime(level, now + 0.094)
  air.gain.linearRampToValueAtTime(level * 0.6, now + 0.235)
  air.gain.exponentialRampToValueAtTime(0.0001, now + 0.87)
  air.cut.exponentialRampToValueAtTime(765, now + 0.13)
  air.cut.exponentialRampToValueAtTime(116, now + 0.67)
  air.osc.stop(now + 0.89)
  const grit = generator('noise', 0, 0.0001, 'bandpass', 2830, 1.9, bus)
  for (const delay of [0.156, 0.307, 0.356, 0.501, 0.692]) {
    grit.gain.setValueAtTime(0.0001, now + delay)
    grit.gain.exponentialRampToValueAtTime(level * 0.211 * (1 - delay), now + delay + 0.004)
    grit.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.037)
  }
  grit.osc.stop(now + 0.75)
}
// A pair of short radio tones marks each change of pursuit level.
export function upgrade(level) {
  if (!ac) return
  for (let i = 0; i < 2; i++) {
    const time = ac.currentTime + i * 0.105
    const voice = generator('triangle', 485 + level * 56 + i * 249, 0.0001, 'lowpass', 1850)
    voice.gain.setValueAtTime(0.0001, time)
    voice.gain.linearRampToValueAtTime(0.097, time + 0.01)
    voice.gain.exponentialRampToValueAtTime(0.0001, time + 0.178)
    voice.osc.stop(time + 0.18)
  }
}
export function thunder(pan, scale) {
  if (!ac) return
  const bus = stereo(pan * 0.7),
    now = ac.currentTime
  for (const [type, f, peak, vol, life] of [
    ['sine', 123, 250, 0.71, 0.57],
    ['noise', 0, 3600, 0.58, 0.21],
    ['noise', 0, 348, 0.89, 0.89],
    ['triangle', 55, 108, 0.32, 1.04],
  ]) {
    const v = generator(type, f, 0.001, 'lowpass', peak, 0.84, bus)
    if (v.f) v.f.exponentialRampToValueAtTime(29, now + life * 0.55)
    v.cut.exponentialRampToValueAtTime(90, now + life)
    v.gain.linearRampToValueAtTime(vol * scale * 0.87, now + 0.009)
    v.gain.exponentialRampToValueAtTime(0.0001, now + life)
    v.osc.stop(now + life + 0.02)
  }
}
