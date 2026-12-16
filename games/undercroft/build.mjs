import { build } from 'esbuild'
import fs from 'node:fs'
let js = (
  await build({
    entryPoints: ['game.js'],
    bundle: true,
    format: 'iife',
    minify: true,
    write: false,
    legalComments: 'inline',
  })
).outputFiles[0].text
const license = fs.readFileSync('node_modules/three/LICENSE', 'utf8')
fs.writeFileSync(
  process.argv[2] || 'Violet.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1,viewport-fit=cover"><title>Violet · The Undercroft</title>
<style>*{margin:0}body{display:grid;place-items:center;height:100dvh;background:#000;overflow:hidden;touch-action:none;cursor:none}canvas{display:block;image-rendering:pixelated;width:min(100vw,133.333dvh);aspect-ratio:4/3}</style>
<body><canvas aria-label="Violet. Tap the floor to walk, a guard to approach and silence him, or Violet to stop. Drag gently to sneak. Tap the action words for interactions. On a keyboard move with WASD or arrows. Walk against stone to lean. Shift to sneak, E for the candle and nearby interactions, Q to throw a stone."></canvas>
<!-- The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217. -->
<!-- Three.js
${license}\nDroid Serif for carved lettering.\n${fs.readFileSync('node_modules/three/examples/fonts/droid/NOTICE', 'utf8')} -->
<script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`,
)
