// The unoccupied margins of the playing field. All paths are on the pixel lattice.
import { Ink, W, R } from '../src/pixels'
export function landscape(p: Ink) {
  let seed = 1249
  function dice(n: number) {
    seed = (seed * 16807) % 2147483647
    return Math.floor((seed * n) / 2147483647)
  }
  function cloud(x: number, y: number, k = 1) {
    const points = [
      0, 0, 2, -2, 7, -2, 11, -5, 15, -5, 17, -4, 19, -8, 23, -11, 27, -11, 30, -10, 33, -14, 38, -16, 43,
      -15, 46, -12, 46, -9, 49, -10, 53, -9, 56, -6, 56, -4, 60, -5, 65, -2, 72, -1, 75, 0,
    ]
    const curve = (a: number[]) => p.path(a.map((v, i) => (i % 2 ? y + v : x + k * v)))
    curve(points)
    curve([45, -8, 46, -10])
    curve([54, -3, 56, -5])
    curve([27, -5, 30, -7, 33, -6, 34, -4, 37, -5, 40, -3])
    curve([0, 0, 14, 0, 18, -1, 38, -1, 42, 0, 75, 0])
    curve([14, 3, 27, 3])
    curve([60, 2, 69, 2])
  }
  cloud(1, 55)
  cloud(568, 47, -1)
  p.line(85, 43, 106, 43)
  p.line(79, 43, 81, 43)
  p.line(484, 56, 522, 56)
  p.line(535, 59, 559, 59)
  for (const [x, y] of [
    [84, 34],
    [93, 31],
    [478, 41],
    [500, 29],
    [67, 67],
    [546, 71],
    [537, 77],
  ]) {
    p.path([x - 3, y - 1, x - 2, y - 1, x, y + 1, x + 2, y - 1, x + 3, y - 1])
  }
  // Far ridges and foothills. Leave open sky behind the far rank.
  function ridge(a: number[], shade: number) {
    for (let i = 2; i < a.length; i += 2) {
      let [x0, y0, x1, y1] = a.slice(i - 2, i + 2)
      for (let x = x0; x < x1; x++) {
        let y = R(y0 + ((x - x0) * (y1 - y0)) / (x1 - x0)) + dice(2)
        p.put(x, y)
        p.line(x, y + 1, x, 322, 0)
        for (let t = 2; t < 90; t++) if (dice(shade) < 1 && (x + t) % 2 === 0) p.put(x, y + t)
        if (y1 > y0 && x % 3 === 0) p.line(x, y + 1, x - dice(4) - 1, y + dice(7) + 3)
      }
    }
  }
  ridge(
    [
      0, 91, 21, 82, 51, 111, 78, 84, 86, 89, 106, 74, 222, 123, 415, 123, 469, 93, 485, 100, 513, 68, 522,
      79, 526, 78, 551, 104, 566, 90, 576, 86,
    ],
    18,
  )
  ridge([0, 124, 48, 117, 79, 137, 106, 117, 290, 108, 474, 130, 516, 111, 541, 126, 576, 113], 10)
  function tower(x: number, y: number, w: number, h: number, roof: number) {
    p.box(x, y, w, h, 0)
    p.frame(x, y, w, h)
    p.box(x + w - 3, y, 3, h)
    for (let i = 2; i < h; i += 2) p.line(x + w - 5, y + i, x + w - 4, y + i - 1)
    if (roof) {
      p.poly([x - 2, y, x + (w >> 1), y - roof, x + w + 1, y], 1)
      p.line(x + 1, y - 2, x + (w >> 1), y - roof + 3, 0)
      p.line(x - 1, y + 2, x + w, y + 2)
      const u = x + (w >> 1),
        v = y - roof
      p.line(u, v, u, v - 10)
      p.poly(
        [
          u,
          v - 10,
          u + 4,
          v - 10,
          u + 7,
          v - 9,
          u + 11,
          v - 10,
          u + 9,
          v - 8,
          u + 11,
          v - 6,
          u + 6,
          v - 5,
          u,
          v - 7,
        ],
        1,
      )
    } else {
      p.box(x - 1, y - 3, w + 2, 5)
      for (let i = 2; i < w; i += 4) p.box(x + i - 1, y - 3, 2, 2, 0)
      p.line(x, y, x + w - 2, y, 0)
    }
    for (let t = 5; t < h - 3; t += 10) p.box(x + 3, y + t, 2, 4)
  }
  tower(23, 93, 18, 46, 0)
  tower(35, 89, 10, 45, 16)
  tower(14, 97, 13, 42, 17)
  tower(45, 106, 14, 35, 0)
  tower(3, 111, 11, 34, 12)
  p.poly([0, 121, 15, 120, 16, 114, 35, 114, 40, 117, 59, 118, 60, 142, 0, 152])
  for (let x = 2; x < 58; x += 4) p.box(x, 119, 2, 6)
  p.oval(29, 133, 5, 10)
  p.line(0, 125, 56, 125)
  tower(554, 113, 12, 35, 18)
  tower(544, 120, 10, 34, 0)
  ridge(
    [0, 132, 17, 129, 35, 135, 47, 129, 68, 145, 87, 147, 290, 155, 511, 138, 534, 147, 562, 128, 576, 124],
    6,
  )
  // Pine groves with cut-in highlights.
  function pine(x: number, y: number, h: number, dark: boolean) {
    p.line(x, y - h, x, y)
    for (let i = 1; i < h - 3; i++) {
      const r = R(i * 0.22 * (0.68 + (i % 6) * 0.08))
      for (let j = -r; j <= r; j++)
        if (dark || dice(4) > 0) p.put(x + j, y - h + i + R(Math.abs(j) * 0.68), 1)
      if (dark && i % 6 === 0) p.line(x - r, y - h + i + R(r * 0.68), x - 1, y - h + i - 1, 0)
    }
  }
  for (let side of [0, 1]) {
    let X = (x: number) => (side ? W - 1 - x : x)
    for (let x = 0; x < 89; x += 3) pine(X(x), 178 + dice(14), 12 + dice(23), false)
    for (let y = 182; y < 322; y++)
      for (let x = 0; x < 90; x++) p.put(X(x), y, +((x + y) % 2 === 0 && dice(5) > 0))
    for (let x = 0; x < 76; x += 8) pine(X(x), 231 + dice(30), 40 + dice(48), true)
    for (let x = 0; x < 70; x += 7) pine(X(x), 295 + dice(10), 55 + dice(39), true)
    for (let x = 0; x < 50; x++)
      for (let y = 275 + dice(8); y <= 324; y++) p.put(X(x), y, +(dice(10) > 0 || y > 317))
    pine(X(8), 299, side ? 146 : 116, true)
  }
  p.box(0, 321, W, 5)
  p.box(0, 20, W, 2)
}
