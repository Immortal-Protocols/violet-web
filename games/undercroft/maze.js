import { rng, min, max, abs, clamp, floor, hypot, sin } from './shapes.js'
import { chart } from './render.js'
const N = 11,
  dx = [0, 1, 0, -1],
  dz = [-1, 0, 1, 0],
  random = rng(1391)
export const maze = [{ id: 0, x: 5, z: -1, links: [0, 0, 6, 0], w: 2.63, h: 4.38, way: 2 }]
for (let z = 0; z < N; z++)
  for (let x = 0; x < N; x++) {
    let id = x + z * N + 1
    maze.push({
      id,
      x,
      z,
      links: [0, 0, 0, 0],
      w: 4.83 + random() * 1.87,
      h: 5.23 + random() * 1.49,
      style: (id * 13 + floor(random() * 8)) % 7,
    })
  }
function neighbor(a, d) {
  let x = a.x + dx[d],
    z = a.z + dz[d]
  return x >= 0 && z >= 0 && x < N && z < N ? maze[x + z * N + 1] : null
}
function join(a, b, d) {
  a.links[d] = b.id
  b.links[d ^ 2] = a.id
}
let start = maze[6]
start.style = 0
start.w = 4.55
start.h = 5.9
let path = [start],
  done = new Set(path)
while (path.length) {
  let a = path.at(-1),
    dirs = [0, 1, 2, 3].filter((d) => neighbor(a, d) && !done.has(neighbor(a, d)))
  if (!dirs.length) {
    path.pop()
    continue
  }
  let d = dirs[floor(random() * dirs.length)],
    b = neighbor(a, d)
  join(a, b, d)
  path.push(b)
  done.add(b)
}
for (let a of maze.slice(1))
  for (let d of [1, 2]) if (neighbor(a, d) && random() < 0.16) join(a, neighbor(a, d), d)
function lengths(m) {
  for (let a of maze) a.steps = 999
  m.steps = 0
  let queue = [m]
  for (let a of queue)
    for (let j of a.links)
      if (j && maze[j].steps > a.steps + 1) {
        maze[j].steps = a.steps + 1
        maze[j].way = maze[j].links.indexOf(a.id)
        queue.push(maze[j])
      }
}
lengths(start)
let out = maze.slice(1, N + 1).sort((a, b) => b.steps - a.steps)[0]
out.final = true
// Keep the original room numbers and checkpoints. A corridor is a real
// space with two reciprocal doors, its own acoustics and an entry checkpoint.
const insert = (a, d) => {
  let b = maze[a.links[d]],
    links = [0, 0, 0, 0],
    id = maze.length
  let span = id === 122 ? 8.65 : 6.48 + random() * 3.32,
    half = 2.01 + random() * 0.63
  let hall = {
    id,
    links,
    x: (a.x + b.x) / 2,
    z: (a.z + b.z) / 2,
    w: d === 1 ? span : half,
    h: d === 1 ? half : span,
    hall: true,
  }
  maze.push(hall)
  join(a, hall, d)
  join(hall, b, d)
}
insert(start, 2)
for (let a of maze.slice(1, 122))
  for (let d of [1, 2]) {
    let to = a.links[d]
    if (to > 0 && to <= 121 && to !== out.id && !a.final && !(a.id === 5 && to === 6) && random() < 0.385)
      insert(a, d)
  }
lengths(out)
out.links[0] = -2
out.w = 5.6
out.h = 6.4
out.way = 0
start.links[0] = -1
export const gates = maze.map((a) => a.links.filter(Boolean).length)
const B = 128,
  plane = new Uint8Array(B * B * 4),
  used = new Uint8Array(B * B),
  pitch = 66
const sx = (v) => (v.hall && v.w > v.h ? 1.6 : 2.32),
  sz = (v) => (v.hall && v.h > v.w ? 1.6 : 2.32)
let last = '',
  previous = null
// One local floor plan. Keep the cell pattern locked to world coordinates
// while the player moves. Only the near end of an unknown route is visible.
export function mapUpdate(room, p, memory, t) {
  const u = maze[room.seed],
    gx = Math.round(p.x * sx(u)),
    gz = Math.round(p.z * sz(u))
  const key = [gx, gz, Math.round(p.yaw * 10), room.obstacles.filter((o) => o.gone).length].join('/')
  if (previous === room && key === last) return
  last = key
  previous = room
  used.fill(0)
  plane.fill(0)
  const inSight = (v) => v === u || !!memory[v?.id]
  for (let v of maze) {
    let dx = (v.x - u.x) * pitch,
      dz = (v.z - u.z) * pitch
    if (Math.abs(dx) > 91 || Math.abs(dz) > 91) continue
    const seen = inSight(v),
      adjacent = u.links.includes(v.id || -1)
    if (!seen && !adjacent) continue
    let cx = 64 + dx - gx,
      cz = 64 + dz - gz
    let w = Math.round(v.w * sx(v)),
      h = Math.round(v.h * sz(v))
    let ends = v.links.map((id, i) => {
      if (!id || (!seen && id !== (u.id || -1))) return 0
      const to = maze[id === -1 ? 0 : id]
      if (!to) return (i % 2 ? w : h) + 9
      if (v.hall) return (i % 2 ? w : h) + 3
      if (to.hall) return pitch / 2 - Math.round(i % 2 ? to.w * sx(to) : to.h * sz(to)) - 1
      return pitch / 2 + 1
    })
    for (let j = -max(h, ends[0]); j <= max(h, ends[2]); j++)
      for (let i = -max(w, ends[3]); i <= max(w, ends[1]); i++) {
        const x = cx + i,
          z = cz + j
        if (x < 1 || x >= 127 || z < 1 || z >= 127) continue
        let inner = abs(i) <= w && abs(j) <= h
        let link =
          (abs(i) <= 2 && abs(j) <= ends[j > 0 ? 2 : 0]) || (abs(j) <= 2 && abs(i) <= ends[i > 0 ? 1 : 3])
        if (inner || link) used[x + z * B] = max(used[x + z * B], seen ? (v === u ? 3 : 2) : 1)
      }
  }
  // Solid masonry casts a tiny diagonal shadow just like the walkable room.
  for (let o of room.obstacles) {
    if (o.gone || (!o.high && o.type !== 'coffin')) continue
    let x = 64 + Math.round(o.x * sx(u)) - gx,
      z = 64 + Math.round(o.z * sz(u)) - gz
    const r = o.rx > 0.5 ? 2 : 1
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) if (used[x + i + (z + j) * B] === 3) used[x + i + (z + j) * B] = 4
  }
  const X = sin(p.yaw),
    Z = Math.cos(p.yaw)
  for (let z = 5; z < 123; z++)
    for (let x = 5; x < 123; x++) {
      const i = x + z * B,
        ox = x - 64,
        oz = z - 64,
        d = hypot(ox, oz)
      if (d > 58) continue
      let l = used[i],
        e = max(used[i - 1], used[i + 1], used[i + B], used[i - B])
      if (!l && !e && d > 6) continue
      const xx = x + gx + u.x * pitch + 117,
        zz = z + gz + u.z * pitch + 117
      const noise = ((xx * 73 + zz * 1531 + (xx ^ zz) * 37) % 53) / 53
      let light = 0,
        alpha = 0
      if (!l && e) {
        light = (used[i + 1] || used[i + B] ? 167 : 113) + 27 * noise
        alpha = 231
      } else if (l === 4) {
        light = used[i - 1] === 4 && used[i - B] === 4 ? 24 : 104
        alpha = 242
      } else if (l) {
        const seam = xx % 5 === 0 || zz % 5 === 0
        light = (seam ? 24 : xx % 5 === 1 || zz % 5 === 1 ? 61 : 41) + noise * 18
        if (!used[i - B] || !used[i - 1]) light *= 0.52
        if (!used[i + B] || !used[i + 1]) light *= 1.26
        alpha = l === 3 ? 223 : 186
      }
      const extent = max(l, e),
        k = clamp(1 - (d - (extent === 1 ? 22 : 34)) / (extent === 1 ? 29 : 24))
      if (!k || k < ((xx + zz) % 2) * 0.51 + noise * 0.47) alpha = 0
      if (extent === 1) {
        light *= 0.84
        alpha *= 0.76
      }
      const o = 4 * i
      plane[o] = light * 1.126 + 8
      plane[o + 1] = light * 0.87 + 3
      plane[o + 2] = light * 0.573 + 5
      plane[o + 3] = alpha * (0.54 + 0.46 * k)
      const along = ox * X + oz * Z,
        across = abs(ox * Z - oz * X)
      if (d < 2.16 || (along >= 0 && along <= 6 && across < 2.61 - 0.36 * along))
        plane.set([255, 221, 154, 255], o)
      else if (d < 4.28 && light < 97) plane.set([156, 108, 54, 178 * (1 - d / 5.6)], o)
    }
  chart.image.data.set(plane)
  chart.needsUpdate = true
}
