// A software one-bit raster. Sprite layers alone have a transparent value (2).
export const W = 576
export const H = 348
export const BLACK = 1
export const WHITE = 0
export const CLEAR = 2
export type Point = { x: number; y: number }
export const R = Math.round
export class Ink {
  data: Uint8Array
  ox = 0
  oy = 0
  constructor(
    public w = W,
    public h = H,
    base = 0,
  ) {
    this.data = new Uint8Array(w * h).fill(base)
  }
  put(x: number, y: number, c = 1) {
    x = R(x) + this.ox
    y = R(y) + this.oy
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.data[y * this.w + x] = c
  }
  at(x: number, y: number) {
    x = R(x) + this.ox
    y = R(y) + this.oy
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 2 : this.data[y * this.w + x]
  }
  box(x: number, y: number, w: number, h: number, c = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c)
  }
  frame(x: number, y: number, w: number, h: number, c = 1) {
    this.box(x, y, w, 1, c)
    this.box(x, y + h - 1, w, 1, c)
    this.box(x, y, 1, h, c)
    this.box(x + w - 1, y, 1, h, c)
  }
  line(x: number, y: number, a: number, b: number, c = 1) {
    x = R(x)
    y = R(y)
    a = R(a)
    b = R(b)
    const dx = Math.abs(a - x),
      dy = -Math.abs(b - y),
      sx = x < a ? 1 : -1,
      sy = y < b ? 1 : -1
    let e = dx + dy
    if (!Number.isFinite(e)) throw Error(JSON.stringify([x, y, a, b, c]))
    while (true) {
      this.put(x, y, c)
      if (x === a && y === b) break
      let t = 2 * e
      if (t >= dy) {
        e += dy
        x += sx
      }
      if (t <= dx) {
        e += dx
        y += sy
      }
    }
  }
  path(p: number[], c = 1) {
    for (let i = 2; i < p.length; i += 2) this.line(p[i - 2], p[i - 1], p[i], p[i + 1], c)
  }
  poly(p: number[], c = 0, edge = 1) {
    let top = Infinity,
      bottom = -Infinity
    for (let i = 1; i < p.length; i += 2) {
      top = Math.min(top, p[i])
      bottom = Math.max(bottom, p[i])
    }
    for (let y = Math.ceil(top); y <= bottom; y++) {
      const xs: number[] = []
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const a = p[i + 1],
          b = p[j + 1]
        if ((a <= y && y < b) || (b <= y && y < a)) xs.push(R(p[i] + ((y - a) * (p[j] - p[i])) / (b - a)))
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i < xs.length; i += 2) this.line(xs[i], y, xs[i + 1], y, c)
    }
    this.path([...p, p[0], p[1]], edge)
  }
  oval(x: number, y: number, rx: number, ry: number, c = 1, border = c) {
    for (let i = -ry; i <= ry; i++) {
      let r = R(rx * Math.sqrt(1 - (i * i) / (ry + 0.22) ** 2))
      this.line(x - r, y + i, x + r, y + i, border)
    }
    if (border !== c && ry > 1 && rx > 1) this.oval(x, y, rx - 1, ry - 1, c)
  }
  stamp(x: number, y: number, rows: string[], ink = 1, paper = 0) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = row[i]
        if (c === 'x' || c === '#') this.put(x + i, y + j, ink)
        if (c === 'o' || c === '.') this.put(x + i, y + j, paper)
      }
    })
  }
  blit(s: Ink, x: number, y: number) {
    for (let j = 0; j < s.h; j++)
      for (let i = 0; i < s.w; i++) {
        const c = s.data[s.w * j + i]
        if (c !== 2) this.put(x + i, y + j, c)
      }
  }
  rgba() {
    const rgba = new Uint8ClampedArray(this.data.length * 4)
    let n = 0
    for (let c of this.data) {
      let l = c === 1 ? 0 : 255
      rgba[n++] = l
      rgba[n++] = l
      rgba[n++] = l
      rgba[n++] = c === 2 ? 0 : 255
    }
    return rgba
  }
}
