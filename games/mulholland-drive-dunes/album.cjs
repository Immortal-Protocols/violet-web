// Standalone stereo performance of the adaptive chase cue, using the same
// instruments and sequencer as the game. Render in Chrome, then encode to AAC.
const { chromium } = require('playwright')
const { buildSync } = require('esbuild')
const { mkdirSync } = require('node:fs')
const { execFileSync } = require('node:child_process')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const p = await browser.newPage()
    const src = buildSync({
      entryPoints: ['score.js'],
      bundle: true,
      format: 'iife',
      globalName: 'track',
      write: false,
    }).outputFiles[0].text
    await p.addScriptTag({ content: src })
    const total = await p.evaluate(async () => {
      const sr = 48000,
        duration = (60 / 148) * 4 * 32
      const ac = new OfflineAudioContext(2, Math.round((duration + 2.41) * sr), sr)
      let cursor = 0
      Object.defineProperty(ac, 'currentTime', {
        get() {
          return cursor
        },
      })
      const master = ac.createGain(),
        compressor = ac.createDynamicsCompressor()
      master.gain.value = 0.645
      compressor.threshold.value = -11
      compressor.ratio.value = 4
      compressor.attack.value = 0.007
      compressor.release.value = 0.185
      master.connect(compressor).connect(ac.destination)
      const play = track.score(ac, master)
      for (cursor = 0; cursor < duration - 0.072; cursor += 0.025) {
        const bar = (cursor * 148) / 240
        play(cursor, bar < 4 ? 1 : bar < 8 ? 2 : bar < 16 ? 3 : bar < 24 ? 4 : 5, 0, bar >= 16 && bar < 18)
      }
      const result = await ac.startRendering()
      const f = new Float32Array(result.length * 2)
      for (let i = 0; i < 2; i++) {
        const a = result.getChannelData(i)
        for (let j = 0; j < a.length; j++) f[2 * j + i] = a[j]
      }
      window.stereo = new Uint8Array(f.buffer)
      return stereo.length
    })
    const chunks = []
    for (let n = 0; n < total; n += 1024 * 1024) {
      const s = await p.evaluate((at) => {
        let block = stereo.subarray(at, at + 1024 * 1024),
          b = ''
        for (let j = 0; j < block.length; j += 8192) b += String.fromCharCode(...block.subarray(j, j + 8192))
        return btoa(b)
      }, n)
      chunks.push(Buffer.from(s, 'base64'))
    }
    mkdirSync('./dist', { recursive: true })
    execFileSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-f',
        'f32le',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-i',
        'pipe:0',
        '-af',
        'afade=t=out:st=53.5:d=0.73,alimiter=limit=0.9:level=false',
        '-c:a',
        'aac',
        '-b:a',
        '256k',
        '-metadata',
        'title=Redline',
        '-metadata',
        'album=Mulholland Drive · Dunes',
        '-movflags',
        'faststart',
        '-y',
        './dist/Dunes - Redline.m4a',
      ],
      { input: Buffer.concat(chunks) },
    )
    console.log('Rendered stereo score', total / 384000, 'seconds')
  } finally {
    await browser.close()
  }
})()
