// Keep the demo clock running, but only route sound from a game the visitor plays.
const NativeContext = window.AudioContext || window.webkitAudioContext
if (NativeContext) {
 const outputs = new Set()
 const audible = () => manual && visible && !document.hidden
 function syncAudio(event) {
  const enabled = audible()
  for (const output of outputs) {
   const context = output.context
   if (context.state === 'closed') {
    outputs.delete(output)
    continue
   }
   output.gain.value = enabled ? 1 : 0
   if (enabled && event?.isTrusted && context.state !== 'running') {
    context.resume().catch(() => {}) // A later gesture can retry.
   }
  }
 }
 class GalleryAudio extends NativeContext {
  #output = this.createGain()
  constructor(...args) {
   super(...args)
   this.#output.gain.value = audible() ? 1 : 0
   this.#output.connect(super.destination)
   outputs.add(this.#output)
  }
  get destination() { return this.#output }
 }
 window.AudioContext = GalleryAudio
 if (window.webkitAudioContext) window.webkitAudioContext = GalleryAudio
 // The gallery registers take() in capture phase before these listeners.
 for (const type of ['pointerdown','pointerup','touchend','keydown','click']) {
  addEventListener(type, syncAudio, { capture:true, passive:true })
 }
 document.addEventListener('visibilitychange', () => syncAudio())
 addEventListener('message', event => {
  if (event.source === parent && typeof event.data?.show === 'boolean') syncAudio()
 })
}
