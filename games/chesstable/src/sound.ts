// The same short PCM patches are used for Web Audio and the offline recording.
export const rate = 24000
const patches = {
  step: [115, 57, 62, 0.45, 0.17],
  tap: [410, 160, 62, 0.25, 0.12],
  knock: [280, 108, 120, 0.3, 0.19],
  thud: [108, 43, 190, 0.42, 0.24],
  cloth: [240, 90, 120, 0.92, 0.048],
  ask: [480, 760, 120, 0.01, 0.056],
  bell: [1110, 1092, 340, 0, 0.09],
  chime: [805, 817, 520, 0, 0.085],
  clang: [588, 450, 264, 0.18, 0.125],
  drop: [394, 65, 275, 0.04, 0.105],
  turn: [334, 334, 134, 0, 0.072],
  win: [660, 662, 690, 0, 0.11],
}
export type Cue = keyof typeof patches
export function samples(id: Cue) {
  const [a, b, ms, hiss, level] = patches[id],
    n = (rate * ms) / 1000,
    buf = new Float32Array(n)
  let seed = 19,
    ph = 0
  for (let i = 0; i < n; i++) {
    const f = i / n
    seed = (seed * 16807) % 2147483647
    ph += (2 * Math.PI * (a + (b - a) * f)) / rate
    const pure =
      Math.sin(ph) + 0.33 * Math.sin(ph * 2.01) + 0.2 * Math.sin(ph * (id === 'chime' ? 1.5 : 3.8))
    buf[i] =
      level *
      ((1 - hiss) * pure + hiss * ((2 * seed) / 2147483647 - 1)) *
      Math.min(1, i / 33) *
      Math.pow(1 - f, 3)
  }
  return buf
}
export class AudioBus {
  ctx?: AudioContext
  master?: GainNode
  init() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.master = this.ctx.createGain()
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }
  play(id: Cue) {
    if (!this.ctx || !this.master) return
    const sound = samples(id),
      b = this.ctx.createBuffer(1, sound.length, rate),
      v = this.ctx.createBufferSource()
    b.getChannelData(0).set(sound)
    v.buffer = b
    v.connect(this.master)
    v.start()
  }
  mute(value: boolean) {
    if (this.master) this.master.gain.value = value ? 0 : 1
  }
}
