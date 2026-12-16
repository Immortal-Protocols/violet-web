import { road, side, maskLots } from './badlands.js'
import {
  Build,
  uni,
  beginCover,
  coverage,
  T,
  group,
  mesh,
  scene,
  PI,
  TAU,
  sin,
  cos,
  hypot,
  sqrt,
  atan2,
  min,
  max,
  floor,
  abs,
  clamp,
  mix,
  damp,
  pick,
  tone,
  rng,
  round,
  wrap,
} from './core.js'
import { person, stride } from './people.js'
import { lettering } from './letters.js'
const ink = 0x1b1a18,
  iron = 0x343238,
  gold = 0xd19b23,
  walk = 0x9b9b93
const tiles = new Map(),
  nodes = new Map(),
  BIN = 32
const key = (x, z) => floor(x / BIN) * 65536 + floor(z / BIN)
function bin(x, z) {
  let n = key(x, z)
  if (!tiles.has(n)) tiles.set(n, { roads: [], sides: [] })
  return tiles.get(n)
}
function node(x, z) {
  let k = round(x * 10) * 1000000 + round(z * 10)
  if (!nodes.has(k)) nodes.set(k, { x, z, links: [], w: 0 })
  return nodes.get(k)
}
function register(d, type) {
  let last = null
  for (let i = 0; i <= Math.ceil(d.len / 12); i++) {
    let t = i / Math.ceil(d.len / 12),
      b = bin(d.x + t * d.dx, d.z + t * d.dz)
    if (last !== b) b[type].push(d)
    last = b
  }
}
// Store the entire county extract compactly. Hydrate a sliding window around the car.
// Each coarse cell references integer street IDs. We keep the original order in the
// smaller physics bins so junctions, seeded city geometry and traffic are repeatable.
const blocks = new Map(),
  localRoads = new Map()
let streets,
  curbs,
  names,
  centerX = Infinity,
  centerZ = Infinity
const CELL = 3200
function block(x, z) {
  return floor(x / CELL) * 65536 + floor(z / CELL)
}
function index(id, x, z, X, Z) {
  for (let i = floor(min(x, X) / CELL); i <= floor(max(x, X) / CELL); i++)
    for (let j = floor(min(z, Z) / CELL); j <= floor(max(z, Z) / CELL); j++) {
      const key = i * 65536 + j
      let refs = blocks.get(key)
      if (!refs) blocks.set(key, (refs = []))
      refs.push(id)
    }
}
export function loadMap(bytes) {
  let at = 0,
    x = 0,
    z = 0
  function num() {
    let value = 0,
      b,
      shift = 0
    do {
      b = bytes[at++]
      value |= (b & 127) << shift
      shift += 7
    } while (b & 128)
    return (value >>> 1) ^ -(value & 1)
  }
  const size = num()
  names = JSON.parse(new TextDecoder().decode(bytes.subarray(at, at + size)))
  at += size
  const count = num()
  streets = new Int32Array(6 * count)
  for (let i = 0; i < count; i++) {
    const p = i * 6
    streets[p] = x += num()
    streets[p + 1] = z += num()
    streets[p + 2] = x += num()
    streets[p + 3] = z += num()
    streets[p + 4] = num()
    streets[p + 5] = num()
    index(i, streets[p], streets[p + 1], x, z)
  }
  const n = num()
  curbs = new Int32Array(n * 5)
  for (let p = 0; p < curbs.length; ) {
    const code = num(),
      start = p,
      end = p + (code >> 1) * 5
    for (; p < end; p += 5) {
      curbs[p] = x += num()
      curbs[p + 1] = z += num()
      curbs[p + 2] = p === start ? end - 5 : p - 5
      curbs[p + 3] = p + 5 === end ? start : p + 5
      curbs[p + 4] = code & 1
    }
    for (let q = start; q < end; q += 5) {
      const next = curbs[q + 3]
      index(count + q / 5, curbs[q], curbs[q + 1], curbs[next], curbs[next + 1])
    }
  }
  if (at !== bytes.length) throw Error('Incomplete city data')
}
function edge(p) {
  let q = curbs[p + 3],
    x = curbs[p] / 10,
    z = curbs[p + 1] / 10
  let dx = curbs[q] / 10 - x,
    dz = curbs[q + 1] / 10 - z,
    len = hypot(dx, dz) || 0.01
  return {
    x,
    z,
    dx,
    dz,
    len,
    ux: dx / len,
    uz: dz / len,
    wide: curbs[p + 4],
    id: streets.length / 6 + p / 5 + 1,
  }
}
export function refreshRoad(r) {
  return localRoads.get(r.id) || r
}
function neighborhood(x, z) {
  if (abs(centerX - x) < 112 && abs(centerZ - z) < 112) return
  centerX = x
  centerZ = z
  tiles.clear()
  nodes.clear()
  localRoads.clear()
  const selected = new Set(),
    count = streets.length / 6
  const X = round(x * 10),
    Z = round(z * 10),
    radius = 2050
  for (let i = floor((X - radius) / CELL); i <= floor((X + radius) / CELL); i++)
    for (let j = floor((Z - radius) / CELL); j <= floor((Z + radius) / CELL); j++) {
      const ids = blocks.get(i * 65536 + j)
      if (!ids) continue
      for (let id of ids) {
        if (selected.has(id)) continue
        const data = id < count ? streets : curbs,
          p = id < count ? id * 6 : (id - count) * 5,
          q = id < count ? p + 2 : data[p + 3]
        if (
          max(data[p], data[q]) < X - radius ||
          min(data[p], data[q]) > X + radius ||
          max(data[p + 1], data[q + 1]) < Z - radius ||
          min(data[p + 1], data[q + 1]) > Z + radius
        )
          continue
        selected.add(id)
      }
    }
  // Long roads can reach junctions outside this window. Include the other arms of
  // those junctions for road markings and vehicles deciding where to turn.
  const connected = new Set()
  for (let id of selected)
    if (id < count) {
      for (let d = 6 * id; d <= 6 * id + 2; d += 2) {
        const a = streets[d],
          b = streets[d + 1]
        for (let k of blocks.get(block(a, b))) {
          if (k >= count) break
          const j = k * 6
          if ((streets[j] === a && streets[j + 1] === b) || (streets[j + 2] === a && streets[j + 3] === b))
            connected.add(k)
        }
      }
    }
  for (let id of connected) selected.add(id)
  for (let id of [...selected].sort((a, b) => a - b)) {
    if (id < count) {
      const p = id * 6,
        x = streets[p] / 10,
        z = streets[p + 1] / 10,
        X = streets[p + 2] / 10,
        Z = streets[p + 3] / 10
      const dx = X - x,
        dz = Z - z,
        len = hypot(dx, dz),
        w = streets[p + 4] / 10
      const r = {
        id: id + 1,
        x,
        z,
        dx,
        dz,
        len,
        w,
        ux: dx / len,
        uz: dz / len,
        name: names[streets[p + 5]],
        A: node(x, z),
        B: node(X, Z),
        a: atan2(dx, -dz),
      }
      for (let n of [r.A, r.B]) {
        n.links.push(r)
        n.w = max(w, n.w)
      }
      localRoads.set(r.id, r)
      register(r, 'roads')
    } else {
      const p = (id - count) * 5,
        e = edge(p)
      const shift = (f) =>
        clamp((f.uz * e.ux - f.ux * e.uz) / max(0.05, 1 + f.ux * e.ux + f.uz * e.uz), -3.36, 3.36)
      e.left = shift(edge(curbs[p + 2]))
      e.right = shift(edge(curbs[p + 3]))
      register(e, 'sides')
    }
  }
}
export function along(r, x, z) {
  return (x - r.x) * r.ux + (z - r.z) * r.uz
}
export function lateral(r, x, z) {
  return (x - r.x) * r.uz - (z - r.z) * r.ux
}
export function dist(r, x, z) {
  let u = clamp(along(r, x, z), 0, r.len)
  return hypot(x - r.x - r.ux * u, z - r.z - r.uz * u)
}
function nearby(x, z, radius) {
  const roads = new Set(),
    sides = new Set()
  for (let u = floor((x - radius) / BIN) - 1; u <= floor((x + radius) / BIN) + 1; u++)
    for (let v = floor((z - radius) / BIN) - 1; v <= floor((z + radius) / BIN) + 1; v++) {
      let b = tiles.get(u * 65536 + v)
      if (!b) continue
      for (let r of b.roads) if (dist(r, x, z) < radius) roads.add(r)
      for (let e of b.sides) if (dist(e, x, z) < radius) sides.add(e)
    }
  return [[...roads], [...sides]]
}
export let roads = [],
  sides = [],
  props = [],
  walls = [],
  lots = [],
  anchors = []
export function closest(x, z, dir = null) {
  let score = 1e9,
    ans = null
  for (let r of roads) {
    let s = dist(r, x, z) + (dir == null ? 0 : (1 - abs(cos(dir - r.a))) * 4)
    if (s < score) {
      score = s
      ans = r
    }
  }
  return ans
}
let prevX = 1e9,
  prevZ = 1e9,
  clock = 0
const cache = new Map(),
  built = new Map(),
  pending = [],
  smashed = new Set()
function destroy(obj) {
  obj.traverse((p) => {
    if (p.geometry && !p.userData.shared) p.geometry.dispose()
  })
  obj.removeFromParent()
}
export function nearUpdate(x, z, force = false) {
  if (!force && hypot(x - prevX, z - prevZ) < 5.6) return
  prevX = x
  prevZ = z
  neighborhood(x, z)
  clock++
  ;[roads, sides] = nearby(x, z, 99)
  let live = new Set(),
    list = []
  function enqueue(e, t, d) {
    let key = e.id * 65536 + t
    live.add(key)
    if (!built.has(key)) list.push({ e, t, key, d })
  }
  for (let r of roads) if (dist(r, x, z) < 76) enqueue(r, -1, dist(r, x, z))
  for (let e of sides) {
    let n = Math.ceil(e.len / 15.8)
    let u = clamp(along(e, x, z), 0, e.len),
      l = e.len / n
    for (let t = max(0, floor((u - 80) / l)); t < min(n, 1 + floor((u + 80) / l)); t++) {
      let s = (t + 0.5) * l,
        d = hypot(e.x + e.ux * s - x, e.z + e.uz * s - z)
      if (d < 81) enqueue(e, t, d - l * 0.5)
    }
  }
  for (let [k, b] of built)
    if (!live.has(k)) {
      destroy(b.root)
      built.delete(k)
    }
  pending.length = 0
  pending.push(...list.sort((a, b) => b.d - a.d))
  props = []
  walls = []
  lots = []
  anchors = []
  for (let b of built.values()) {
    props.push(...b.props)
    walls.push(...b.walls)
    lots.push(...b.lots)
    anchors.push(...b.anchors)
  }
  stream(force ? 1e5 : 3)
}
export function stream(n = 2) {
  while (pending.length && (n-- > 0 || pending.at(-1).d < 31)) {
    let { e, t, key } = pending.pop(),
      obj = { root: group(scene), props: [], walls: [], lots: [], anchors: [], id: key }
    built.set(key, obj)
    if (t < 0) road(e, obj)
    else side(e, t, obj,smashed)
    props.push(...obj.props)
    walls.push(...obj.walls)
    lots.push(...obj.lots)
    anchors.push(...obj.anchors)
  }
}
export function clearCity() {
  for (let b of built.values()) destroy(b.root)
  built.clear()
  smashed.clear()
  prevX = 1e9
}
export function breakProp(o) {
  coverage(o.model, 1)
  smashed.add(o.id)
  o.broken = true
}
export function mask(cx,cz,vx,vz,h,px,pz,t,dt) {
  beginCover()
  maskLots(lots,cx,cz,h,px,pz,dt)
}
