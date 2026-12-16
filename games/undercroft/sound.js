import { clamp, hypot, sin, cos, max, min, rng } from './shapes.js'
let ctx,
  ear,
  master,
  wet,
  impulse,
  noise,
  rumble,
  flames,
  breath,
  pan,
  wind,
  heart = 0,
  drip = 0,
  snap = 0,
  peal = 2.2,
  r = rng(217)
const gain = (g, value, now) => g.gain.setTargetAtTime(value, now, 0.085)
function wash(o, loop, rate = 1) {
  let a = ctx.createBufferSource()
  a.buffer = noise
  a.loop = loop
  a.playbackRate.value = rate
  a.connect(o)
  return a
}
function filter(type, f, q) {
  let a = ctx.createBiquadFilter()
  a.type = type
  a.frequency.value = f
  a.Q.value = q
  return a
}
function stream(type, f, q, vol = 0) {
  let b = filter(type, f, q),
    v = ctx.createGain(),
    a = wash(b, true, 0.65 + 0.59 * r()),
    p = ctx.createStereoPanner()
  v.gain.value = vol
  b.connect(v)
  v.connect(p)
  p.connect(master)
  p.connect(wet)
  a.start()
  return { v, p, b }
}
// Captions use simulation time, independent of AudioContext permission,
// volume, suspended tabs and render rate. Keep the source at the point
// where the sound happened. Repeated footfalls form a single phrase.
const words = {
  boots: ['Footsteps', 1],
  plate: ['Armour', 1],
  listen: ['Guard listening', 4],
  alarm: ['Alarm', 5],
  bell: ['A bell', 3],
  chain: ['Chains', 2],
  stone: ['Stone', 2],
  break: ['Breaking pottery', 2],
  wood: ['Splintering wood', 2],
  ignite: ['Flames', 2],
}
export function acousticsStep(room, p, dt) {
  if (p.echo && (p.echo.life -= dt) <= 0) p.echo = null
  if (p.environment && (p.environment.life -= dt) <= 0) p.environment = null
  if (p.pauseSteps > 0) p.pauseSteps -= dt
  peal -= dt
  if (peal <= 0 && room.wind) {
    peal = 14 + ((room.seed * 13) % 11)
    sound('bell', room.wind, 0.58)
  }
}
function indicate(kind, at, k) {
  const detail = words[kind]
  if (!detail || !ear || !at || !Number.isFinite(at.x + at.z)) return
  const [name, rank] = detail
  // A bell or stone can coincide with a warning. Keep both legible.
  const channel = rank === 2 || rank === 3 ? 'environment' : 'echo'
  if ((ear[channel]?.rank || 0) > rank || (kind === 'stone' && k < 0.8)) return
  const foot = rank === 1
  if (foot && ((ear.pauseSteps || 0) > 0 || hypot(at.x - ear.x, at.z - ear.z) > 8.67)) return
  if (foot) ear.pauseSteps = 2.29
  const lifetime = kind === 'bell' ? 2.4 : foot ? 1.15 : 1.64
  ear[channel] = {
    name: foot && at.mode === 'chase' ? 'Running' : kind === 'listen' && k > 1 ? 'A gasp' : name,
    rank,
    x: at.x,
    z: at.z,
    life: lifetime,
    lifetime,
  }
}
export function listen(p) {
  ear = p
}
export function unlock() {
  if (ctx) {
    if (ctx.state !== 'running') ctx.resume()
    return
  }
  // Some embedded browsers allow no audio device at all.
  try {
    ctx = new AudioContext()
  } catch {
    return
  }
  let fs = ctx.sampleRate
  noise = ctx.createBuffer(1, fs * 4, fs)
  let b = noise.getChannelData(0)
  for (let i = 0; i < b.length; i++) b[i] = r() * 2 - 1
  impulse = ctx.createBuffer(2, fs * 2.95, fs)
  for (let c = 0; c < 2; c++) {
    let b = impulse.getChannelData(c),
      slow = 0
    for (let i = 0; i < b.length; i++) {
      let t = i / fs
      slow = 0.53 * slow + 0.47 * (r() * 2 - 1)
      b[i] = t > 0.038 ? slow * (1 - t / 2.95) ** 4 : 0
    }
    for (let t of [0.021, 0.053, 0.087, 0.123, 0.203]) b[Math.floor((t + r() * 0.009) * fs)] += 2.2
  }
  let rev = ctx.createConvolver(),
    lim = ctx.createDynamicsCompressor()
  rev.buffer = impulse
  wet = ctx.createGain()
  wet.gain.value = 0.43
  wet.connect(rev)
  master = ctx.createGain()
  master.gain.value = 0.78
  let cut = filter('lowpass', 3570, 0.36)
  rev.connect(cut)
  cut.connect(master)
  master.connect(lim)
  lim.connect(ctx.destination)
  lim.threshold.value = -12
  lim.knee.value = 9
  lim.ratio.value = 6
  lim.attack.value = 0.002
  rumble = stream('lowpass', 113, 0.87, 0.204)
  wind = stream('bandpass', 294, 3.6, 0.072)
  flames = stream('bandpass', 410, 0.6)
  breath = stream('bandpass', 980, 1.52)
  for (let f of [49, 73.6, 98.13, 146.6, 195.72, 293.7]) {
    let o = ctx.createOscillator(),
      v = ctx.createGain(),
      lfo = ctx.createOscillator(),
      z = ctx.createGain()
    o.frequency.value = f
    v.gain.value = (0.016 * 73) / f
    z.gain.value = v.gain.value * 0.77
    lfo.frequency.value = 0.039 + r() * 0.091
    lfo.connect(z)
    z.connect(v.gain)
    lfo.start()
    o.connect(v)
    v.connect(master)
    o.start()
  }
}
export function suspend() {
  if (ctx) ctx.suspend()
}
function part(at, f, end, d, amp, delay = 0, bw = 0, atk = 0.004, room = 0.56) {
  if (!ctx || ctx.state !== 'running') return
  let t = ctx.currentTime + delay,
    n = ctx.createGain(),
    p = ctx.createStereoPanner(),
    g = 1
  if (at && ear) {
    let dx = at.x - ear.x,
      dz = at.z - ear.z,
      b = hypot(dx, dz)
    p.pan.value = clamp((dx / (1.38 + b)) * 1.49, -0.93, 0.93)
    g = 1 / (1 + b * b * 0.044)
  }
  let s, v
  if (bw) {
    let c = filter('bandpass', f, bw)
    s = wash(c, true, 0.83 + 0.34 * r())
    v = c.frequency
    c.connect(n)
  } else {
    s = ctx.createOscillator()
    s.type = 'sine'
    v = s.frequency
    s.connect(n)
  }
  v.setValueAtTime(f, t)
  v.exponentialRampToValueAtTime(end, t + d * 0.65)
  n.gain.setValueAtTime(0.000001, t)
  n.gain.linearRampToValueAtTime(max(0.00001, g * amp), t + atk)
  n.gain.exponentialRampToValueAtTime(0.000001, t + d)
  n.connect(p)
  p.connect(master)
  let send = ctx.createGain()
  send.gain.value = room
  p.connect(send)
  send.connect(wet)
  if (bw) s.start(t, r() * 2)
  else s.start(t)
  s.stop(t + d + 0.01)
}
export function sound(kind, at = null, k = 1) {
  indicate(kind, at, k)
  if (!ctx) return
  let p = (f, e, d, a, t = 0, w = 0, atk = 0.003, rm = 0.6) => part(at, f, e, d, a * k, t, w, atk, rm),
    m = 0.93 + r() * 0.16
  function metal(delay = 0, s = 1) {
    for (let f of [532, 876, 1398, 2304, 3970])
      p(f * m, f * m * 0.993, 0.18 + r() * 0.31, 0.035 * s, delay + r() * 0.022, 0, 0.001, 1.18)
  }
  switch (kind) {
    case 'step':
      p(174 * m, 84, 0.163, 0.033, 0.014, 0.2, 0.024)
      p(768 * m, 293, 0.17, 0.102, 0, 0.71, 0.019)
      p(2860, 1170, 0.19, 0.049, 0.061, 0.77)
      p(1500, 350, 0.375, 0.052, 0.095, 0.72, 0.054)
      break
    case 'latch':
      p(721, 292, 0.137, 0.216, 0, 2.7)
      metal(0.012, 0.52)
      p(382, 184, 0.34, 0.251, 0.108, 1.21)
      metal(0.145, 0.376)
      break
    case 'hinge':
      p(228, 138, 1.22, 0.093, 0.04, 0, 0.311, 1)
      p(474, 287, 1.34, 0.063, 0.031, 0, 0.342, 0.82)
      p(824, 447, 1.08, 0.117, 0.137, 5.5, 0.288)
      p(219, 431, 1.22, 0.164, 0.073, 1.42, 0.241)
      p(422, 349, 0.526, 0.083, 0.595, 0, 0.147, 0.84)
      break
    case 'chain':
      for (let j = 0; j < 9; j++) metal(j * 0.096, 0.77 / (1 + j * 0.21))
      p(290, 435, 0.77, 0.108, 0, 6)
      break
    case 'boots':
      p(116 * m, 47, 0.34, 0.202)
      p(570, 149, 0.212, 0.31, 0, 0.61)
      p(1821, 660, 0.175, 0.124, 0.062, 0.68)
      p(743, 312, 0.28, 0.042, 0.14, 2.3)
      metal(0.067, 0.22)
      break
    case 'snuff':
      p(540, 1470, 0.36, 0.182, 0.018, 1.1, 0.082)
      p(2861, 710, 0.23, 0.045, 0.078, 0.4)
      break
    case 'strike':
      p(852, 2538, 0.137, 0.169, 0.062, 0.45, 0.032)
      p(1791, 531, 0.192, 0.221, 0.138, 0.71)
      p(363, 143, 0.32, 0.162, 0.187, 0.34, 0.036)
      break
    case 'plate':
      p(122 * m, 38, 0.46, 0.28)
      p(440, 110, 0.25, 0.32, 0, 0.67)
      p(3180, 840, 0.21, 0.148, 0.029, 1.6)
      metal(0.018, 0.84)
      metal(0.147 + r() * 0.058, 0.341)
      break
    case 'toss':
      p(441, 1850, 0.32, 0.083, 0, 1, 0.072)
      break
    case 'stone':
      p(734 * m, 365, 0.093, 0.21)
      p(2700, 720, 0.19, 0.44, 0, 0.49)
      p(1487 * m, 1270 * m, 0.16, 0.094, 0.01)
      break
    case 'break':
      p(260, 90, 0.3, 0.34)
      p(2029, 420, 0.47, 0.46, 0, 0.4)
      for (let i = 0; i < 16; i++) {
        let f = 760 + r() * 2260
        p(f, f * 0.83, 0.13 + r() * 0.27, 0.075, r() ** 2 * 0.54)
      }
      break
    case 'wood':
      for (let i = 0; i < 5; i++) {
        p(480, 82, 0.34, 0.35, r() * 0.23, 0.7)
        p(189, 47, 0.31, 0.16, r() * 0.32)
      }
      break
    case 'ignite':
      p(324, 142, 0.91, 0.63, 0, 0.45, 0.19)
      p(2400, 933, 0.76, 0.16, 0.06, 0.71, 0.22)
      break
    case 'listen':
      metal(0.016, 1.58)
      p(185, 151, 1.62, 0.07, 0.01, 0, 0.081, 1.3)
      p(618, 1397, 0.4, 0.12, 0.17, 2, 0.057)
      break
    case 'alarm':
      metal(0, 2)
      p(85, 61, 2.87, 0.183)
      p(112, 56, 2.45, 0.086, 0.03)
      p(730, 453, 1.15, 0.245, 0.04, 3, 0.22)
      break
    case 'lantern':
      p(291, 92, 0.132, 0.196)
      metal(0.009, 0.68)
      metal(0.208, 0.364)
      p(2170, 467, 0.238, 0.131, 0.197, 2)
      metal(0.354, 0.168)
      break
    case 'silk':
      p(2421, 871, 0.32, 0.135, 0.019, 0.78, 0.073, 0.3)
      p(481, 836, 0.29, 0.178, 0.133, 0.569, 0.068, 0.29)
      break
    case 'exhale':
      p(1381 * m, 584, 0.548, 0.119, 0.015, 0.89, 0.111, 0.37)
      p(563, 379, 0.497, 0.147, 0.067, 1.44, 0.089, 0.34)
      break
    case 'strainIn':
      p(231 * m, 402, 0.374, 0.119, 0, 2.16, 0.086, 0.36)
      p(1269, 2431, 0.351, 0.159, 0.01, 0.74, 0.107, 0.39)
      p(463, 964, 0.39, 0.137, 0.027, 0.81, 0.082, 0.51)
      break
    case 'resist':
      p(197 * m, 129, 0.423, 0.142, 0.001, 2.83, 0.074, 0.27)
      p(501 * m, 312, 0.356, 0.114, 0.032, 1.73, 0.082, 0.27)
      p(934, 477, 0.417, 0.123, 0.066, 1.22, 0.061, 0.49)
      p(2121, 948, 0.317, 0.07, 0.121, 0.84, 0.066, 0.41)
      break
    case 'rustle':
      p(414, 1461, 0.193, 0.163, 0, 0.63, 0.05, 0.22)
      p(521, 309, 0.243, 0.16, 0.08, 1.08, 0.035, 0.29)
      break
    case 'cut0':
    case 'cut1':
    case 'cut2':
    case 'cut3':
    case 'cut4':
    case 'cut5': {
      const index = +kind.slice(-1)
      const [start, end, duration, tone] = [
        [3538, 1091, 0.173, 1.11],
        [899, 4163, 0.253, 1.03],
        [4134, 530, 0.249, 0.899],
        [2125, 844, 0.333, 0.921],
        [1827, 477, 0.324, 0.805],
        [3878, 1192, 0.225, 1.057],
      ][index]
      p(start, end, duration, 0.49, 0, 1.25, 0.041, 0.31)
      p(start * 0.49, 716, duration + 0.063, 0.246, 0.019, 0.661, 0.025, 0.43)
      p(211 * tone, 64, 0.248, 0.258, 0.058, 0, 0.005, 0.51)
      p(537 * tone, 181, 0.26, 0.355, 0.056, 0.53, 0.006, 0.4)
      p(7163 * tone, 1650, 0.081, 0.125, 0.061, 0.91)
      if (index === 3 || index === 4) p(464, 196, 0.32, 0.187, 0.158, 0.71, 0.047, 0.45)
      if (index === 1 || index === 5) p(2883, 5341, 0.127, 0.111, 0.051, 3.94, 0.031, 0.86)
      break
    }
    case 'catchBreath':
      p(238, 89, 0.437, 0.188, 0.007, 0.623, 0.031)
      p(715, 243, 0.447, 0.217, 0.025, 2.34, 0.045)
      p(1683, 581, 0.379, 0.111, 0.053, 1.81, 0.061)
      break
    case 'scuff':
      p(722, 221, 0.46, 0.216, 0, 0.81, 0.062)
      p(168, 75, 0.343, 0.199, 0.11)
      metal(0.07, 0.284)
      break
    case 'strained':
      p(164, 73, 0.518, 0.143, 0, 1.6, 0.065)
      p(735, 266, 0.621, 0.182, 0.025, 0.67, 0.099)
      p(1147, 355, 0.52, 0.102, 0.331, 0.78, 0.057)
      break
    case 'buckle':
      p(297, 112, 0.175, 0.25)
      metal(0, 0.57)
      metal(0.135, 0.31)
      break
    case 'kneel':
      p(119, 53, 0.36, 0.33)
      p(427, 99, 0.39, 0.37, 0.02, 0.45)
      metal(0.08, 0.53)
      break
    case 'grip':
      p(453, 173, 0.48, 0.255, 0.01, 0.4)
      p(780, 299, 0.75, 0.149, 0.19, 1.4, 0.061)
      metal(0.11, 0.83)
      break
    case 'drop':
      p(103, 33, 0.49, 0.36)
      p(468, 117, 0.4, 0.41, 0, 0.39)
      p(157, 52, 0.48, 0.38, 0.012, 0.86, 0.015)
      p(429, 164, 0.51, 0.27, 0.133, 1.32, 0.031)
      metal(0.024, 0.51)
      metal(0.163, 0.28)
      break
    case 'door':
      p(273, 128, 1.37, 0.144, 0.06, 7, 0.23)
      p(114, 39, 0.51, 0.17)
      p(659, 545, 0.46, 0.059, 0.03, 9)
      break
    case 'bell':
      for (let [j, f] of [196, 392.5, 472, 590, 803, 1076, 1348].entries())
        p(f, f * 0.999, 7.65 - j * 0.72, 0.114 / (1 + j * 0.71), 0.001 * j, 0, 0.018, 2.8)
      break
    case 'caught':
      p(76, 31, 1.83, 0.47)
      metal(0.19, 0.9)
      p(819, 64, 1.52, 0.43, 0.16, 0.58, 0.109)
      break
    case 'hush':
      p(704, 1191, 0.68, 0.078, 0.01, 1.3, 0.12)
      break
  }
}
export function acoustic(room, p, danger, finish) {
  if (!ctx || ctx.state !== 'running') return
  let t = ctx.currentTime,
    best = 0,
    near
  for (let l of room.lights) {
    if (!l.size) continue
    let g = l.size / (1 + 0.27 * hypot(p.x - l.x, p.z - l.z))
    if (g > best) {
      best = g
      near = l
    }
  }
  gain(flames.v, finish ? 0.001 : 0.102 * best, t)
  flames.p.pan.setTargetAtTime(near ? clamp((near.x - p.x) / 5, -0.86, 0.86) : 0, t, 0.29)
  flames.b.frequency.setTargetAtTime(363 + 73 * sin(t * 4.65) + 57 * sin(t * 8.33), t, 0.06)
  gain(wind.v, 0.061 + 0.026 * sin(0.77 * t) + 0.018 * finish, t)
  wind.b.frequency.setTargetAtTime(307 + 38 * sin(0.67 * t), t, 0.37)
  gain(breath.v, (0.014 + 0.048 * danger) * (0.57 + 0.43 * sin(t * (2 + danger * 3))), t)
  if (t > heart && danger > 0.14) {
    heart = t + 1.07 - 0.56 * danger
    part(null, 84, 47, 0.29, 0.25 * danger)
    part(null, 71, 43, 0.246, 0.161 * danger, 0.165)
  }
  if (room.wind) wind.p.pan.setTargetAtTime(clamp((room.wind.x - p.x) * 0.165, -0.8, 0.8), t, 0.33)
  if (t > drip && !finish) {
    drip = t + 2.4 + r() * 6.43
    let a = { x: (r() - 0.5) * 7, z: (r() - 0.5) * 7 }
    part(a, 815, 1721, 0.309, 0.052)
    part(a, 1761, 583, 0.32, 0.092, 0.05, 2)
  }
  if (t > snap && near && !finish) {
    snap = t + 0.027 + r() * 0.17
    part(near, 862 + r() * 2300, 320, 0.087 + r() * 0.17, 0.041 + r() * 0.113, 0, 0.86)
  }
}
