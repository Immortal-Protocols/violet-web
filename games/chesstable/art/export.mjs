// Generate a reference sheet from the editable art without an image dependency.
import { bundle } from '../build.mjs'
import { deflateSync, crc32 } from 'node:zlib'
import { writeFileSync } from 'node:fs'
const { Ink } = eval(bundle('src/pixels.ts'))
const { idle, roles, anchor } = eval(bundle('art/cast.ts'))
const { sprite } = eval(bundle('art/sprites.ts'))
const poses = [
  'back',
  'idle',
  'look',
  'jump',
  'brace',
  'offer',
  'point',
  'lift',
  'bow',
  'squat',
  'puff',
  'fall',
  'shrug',
  'dash',
  'wave',
  'salute',
  'hide',
  'lean',
  'reach',
]
const sheet = new Ink(anchor.w * poses.length, anchor.h * roles.length * 2, 2)
for (const [j, role] of roles.entries())
  for (const [i, name] of poses.entries())
    for (const [k, side] of ['w', 'b'].entries()) {
      const pose = idle(name === 'back')
      if (i >= 2) {
        pose.gesture = name
        pose.action = 1
      }
      sheet.blit(sprite(role, side, pose), i * anchor.w, (j * 2 + k) * anchor.h)
    }
function u32(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(k, b) {
  const c = Buffer.concat([Buffer.from(k), b])
  return Buffer.concat([u32(b.length), c, u32(crc32(c))])
}
const bytes = sheet.rgba(),
  scan = Buffer.alloc((sheet.w * 4 + 1) * sheet.h)
for (let j = 0; j < sheet.h; j++)
  scan.set(bytes.subarray(sheet.w * j * 4, sheet.w * (j + 1) * 4), 1 + j * (sheet.w * 4 + 1))
const png = Buffer.concat([
  Buffer.from('89504e470d0a1a0a', 'hex'),
  chunk('IHDR', Buffer.concat([u32(sheet.w), u32(sheet.h), Buffer.from([8, 6, 0, 0, 0])])),
  chunk('IDAT', deflateSync(scan)),
  chunk('IEND', Buffer.alloc(0)),
])
writeFileSync(new URL('poses.png', import.meta.url), png)
writeFileSync(
  new URL('poses.json', import.meta.url),
  JSON.stringify(
    { cell: anchor, columns: poses, rows: roles.flatMap((r) => [r + 'w', r + 'b']) },
    null,
    2,
  ) + '\n',
)
