// The drawings a back can be given. New ones (after the owner's sheet of maps and contour drawings) come first;
// the earlier ones follow. Each is { id, name, draw(c) } on a canvas of TW by TH (see model.js for the measures).
// Every drawing here is worked out from a seed: height fields cut into contours, flow fields followed into lines,
// plans split into plots. Nothing is traced and nothing is a picture, so each comes out the same every time.
import { DESIGNS, TW, TH, PLATE, RINGS, mark, rand } from './model.js';

// ── Numbers
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = clamp(0.5 + (b - a) / (2 * k)); return b + (a - b) * h - k * h * (1 - h); };

// Smooth noise (gradient noise, about -1 to 1), and several sizes of it laid over each other (about -0.6 to 0.6).
function noise(seed) {
  const r = rand(seed), p = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; const a = r() * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, X = xi & 255, Y = yi & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = p[p[X] + Y], b = p[p[X + 1] + Y], d = p[p[X] + Y + 1], e = p[p[X + 1] + Y + 1];
    const na = gx[a] * fx + gy[a] * fy, nb = gx[b] * (fx - 1) + gy[b] * fy, nd = gx[d] * fx + gy[d] * (fy - 1), ne = gx[e] * (fx - 1) + gy[e] * (fy - 1);
    const top = na + (nb - na) * u, bot = nd + (ne - nd) * u;
    return (top + (bot - top) * v) * 1.45;
  };
}
const fbm = (n, oct = 4, gain = 0.5, lac = 2.03) => (x, y) => { let a = 1, f = 1, s = 0, t = 0; for (let i = 0; i < oct; i++) { s += a * n(x * f + i * 17.3, y * f - i * 9.7); t += a; a *= gain; f *= lac; } return s / t; };

// ── Places a drawing keeps clear: the two rings (one rounded shape round both) and the foot, where the wordmark goes.
const ringD = (x, y) => smin(Math.hypot(x - RINGS[0].x, y - RINGS[0].y) - RINGS[0].r, Math.hypot(x - RINGS[1].x, y - RINGS[1].y) - RINGS[1].r, 60);
const RC = { x: (RINGS[0].x + RINGS[1].x) / 2, y: (RINGS[0].y + RINGS[1].y) / 2 };
const FOOT = { x: TW / 2, y: TH - 95, w: 76, h: 27 };
const footD = (x, y) => { const qx = Math.abs(x - FOOT.x) - FOOT.w, qy = Math.abs(y - FOOT.y) - FOOT.h; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0); };

// ── A field: values on a grid a little larger than the back, read anywhere between the grid points.
const PAD = 3;
function field(v, gw, gh, s) {
  const at = (x, y) => { const fx = clamp(x / s + PAD, 0, gw - 1.001), fy = clamp(y / s + PAD, 0, gh - 1.001), i = fx | 0, j = fy | 0, u = fx - i, w = fy - j, k = j * gw + i; return (v[k] * (1 - u) + v[k + 1] * u) * (1 - w) + (v[k + gw] * (1 - u) + v[k + gw + 1] * u) * w; };
  const grad = (x, y, o) => { o[0] = (at(x + s, y) - at(x - s, y)) / (2 * s); o[1] = (at(x, y + s) - at(x, y - s)) / (2 * s); return o; };
  const t = [0, 0], slope = (x, y) => { grad(x, y, t); return Math.hypot(t[0], t[1]); };
  return { v, gw, gh, s, at, grad, slope };
}
function grid(fn, s = 4) {
  const gw = Math.ceil(TW / s) + 1 + 2 * PAD, gh = Math.ceil(TH / s) + 1 + 2 * PAD, v = new Float32Array(gw * gh);
  for (let j = 0, k = 0; j < gh; j++) for (let i = 0; i < gw; i++) v[k++] = fn((i - PAD) * s, (j - PAD) * s);
  return field(v, gw, gh, s);
}
function blur(g, times = 1) {
  const { v, gw, gh } = g, t = new Float32Array(v.length);
  for (let q = 0; q < times; q++) {
    for (let j = 0; j < gh; j++) for (let i = 0, k = j * gw; i < gw; i++, k++) t[k] = (v[i > 0 ? k - 1 : k] + 2 * v[k] + v[i < gw - 1 ? k + 1 : k]) / 4;
    for (let j = 0; j < gh; j++) for (let i = 0, k = j * gw; i < gw; i++, k++) v[k] = (t[j > 0 ? k - gw : k] + 2 * t[k] + t[j < gh - 1 ? k + gw : k]) / 4;
  }
  return g;
}

// The lines along which a field has one value (marching squares), joined up into whole lines: [{ p: [x, y, x, y …], closed }].
function contours(g, L) {
  const { v, gw, gh, s } = g, n = gw * gh;
  const A = g.A || (g.A = new Int32Array(2 * n).fill(-1)), B = g.B || (g.B = new Int32Array(2 * n).fill(-1)), S = g.S || (g.S = new Uint8Array(2 * n)), ids = [];
  const link = (a, b) => { if (A[a] < 0) { A[a] = b; ids.push(a); } else B[a] = b; if (A[b] < 0) { A[b] = a; ids.push(b); } else B[b] = a; };
  for (let j = 0; j < gh - 1; j++) for (let i = 0, k = j * gw; i < gw - 1; i++, k++) {
    const m = (v[k] >= L ? 1 : 0) | (v[k + 1] >= L ? 2 : 0) | (v[k + gw + 1] >= L ? 4 : 0) | (v[k + gw] >= L ? 8 : 0);
    if (m === 0 || m === 15) continue;
    const T = 2 * k, Lf = 2 * k + 1, Rt = 2 * (k + 1) + 1, Bt = 2 * (k + gw);
    switch (m) {
      case 1: case 14: link(Lf, T); break;
      case 2: case 13: link(T, Rt); break;
      case 3: case 12: link(Lf, Rt); break;
      case 4: case 11: link(Rt, Bt); break;
      case 6: case 9: link(T, Bt); break;
      case 7: case 8: link(Lf, Bt); break;
      case 5: if ((v[k] + v[k + 1] + v[k + gw] + v[k + gw + 1]) / 4 >= L) { link(T, Rt); link(Lf, Bt); } else { link(Lf, T); link(Rt, Bt); } break;
      case 10: if ((v[k] + v[k + 1] + v[k + gw] + v[k + gw + 1]) / 4 >= L) { link(Lf, T); link(Rt, Bt); } else { link(T, Rt); link(Lf, Bt); } break;
    }
  }
  const pt = (id, o) => { const k = id >> 1, i = k % gw, j = (k - i) / gw; if (id & 1) o.push((i - PAD) * s, (j + (L - v[k]) / (v[k + gw] - v[k]) - PAD) * s); else o.push((i + (L - v[k]) / (v[k + 1] - v[k]) - PAD) * s, (j - PAD) * s); };
  const out = [];
  for (const id0 of ids) {
    if (S[id0]) continue;
    let prev = -1, cur = id0, closed = false;
    for (;;) { const nx = A[cur] !== prev ? A[cur] : B[cur]; if (nx < 0) break; prev = cur; cur = nx; if (cur === id0) { closed = true; break; } }
    const p = [], start = cur; prev = -1;
    for (;;) { S[cur] = 1; pt(cur, p); const nx = A[cur] !== prev ? A[cur] : B[cur]; if (nx < 0 || nx === start) break; prev = cur; cur = nx; }
    if (p.length >= 4) out.push({ p, closed });
  }
  for (const id of ids) { A[id] = B[id] = -1; S[id] = 0; }
  return out;
}

// How far every place is from a set of lines, in px.
function distance(lines, s = 4) {
  const gw = Math.ceil(TW / s) + 1 + 2 * PAD, gh = Math.ceil(TH / s) + 1 + 2 * PAD, D = new Float32Array(gw * gh).fill(1e12), near = new Int32Array(gw * gh).fill(-1), sx = [], sy = [];
  for (const { p, closed } of lines) { const n = p.length >> 1; for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], bx = p[2 * j], by = p[2 * j + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 1.2)); for (let q = 0; q < m; q++) { sx.push(ax + ((bx - ax) * q) / m); sy.push(ay + ((by - ay) * q) / m); } } }
  const take = (k, i, j, q) => { if (q < 0) return; const dx = (i - PAD) * s - sx[q], dy = (j - PAD) * s - sy[q], d = dx * dx + dy * dy; if (d < D[k]) { D[k] = d; near[k] = q; } };
  for (let q = 0; q < sx.length; q++) { const i = Math.floor(sx[q] / s) + PAD, j = Math.floor(sy[q] / s) + PAD; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const ii = i + a, jj = j + b; if (ii >= 0 && ii < gw && jj >= 0 && jj < gh) take(jj * gw + ii, ii, jj, q); } }
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const k = j * gw + i; if (i > 0) take(k, i, j, near[k - 1]); if (j > 0) { take(k, i, j, near[k - gw]); if (i > 0) take(k, i, j, near[k - gw - 1]); if (i < gw - 1) take(k, i, j, near[k - gw + 1]); } }
    for (let j = gh - 1; j >= 0; j--) for (let i = gw - 1; i >= 0; i--) { const k = j * gw + i; if (i < gw - 1) take(k, i, j, near[k + 1]); if (j < gh - 1) { take(k, i, j, near[k + gw]); if (i < gw - 1) take(k, i, j, near[k + gw + 1]); if (i > 0) take(k, i, j, near[k + gw - 1]); } }
  }
  for (let k = 0; k < D.length; k++) D[k] = Math.sqrt(D[k]);
  return field(D, gw, gh, s);
}

// ── Lines
// A smooth line through points (each corner rounded between the middles of its two sides), added to a path.
function curve(path, p, closed) {
  const n = p.length >> 1; if (n < 2) return;
  if (closed && n > 2) {
    path.moveTo((p[0] + p[2 * n - 2]) / 2, (p[1] + p[2 * n - 1]) / 2);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; path.quadraticCurveTo(p[2 * i], p[2 * i + 1], (p[2 * i] + p[2 * j]) / 2, (p[2 * i + 1] + p[2 * j + 1]) / 2); }
    path.closePath(); return;
  }
  path.moveTo(p[0], p[1]); if (n === 2) { path.lineTo(p[2], p[3]); return; }
  path.lineTo((p[0] + p[2]) / 2, (p[1] + p[3]) / 2);
  for (let i = 1; i < n - 1; i++) path.quadraticCurveTo(p[2 * i], p[2 * i + 1], (p[2 * i] + p[2 * i + 2]) / 2, (p[2 * i + 1] + p[2 * i + 3]) / 2);
  path.lineTo(p[2 * n - 2], p[2 * n - 1]);
}
const straight = (path, p) => { path.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) path.lineTo(p[i], p[i + 1]); };
// The parts of a line where keep(x, y) holds, each ending exactly where it stops holding.
function cut(p, closed, keep) {
  const n = p.length >> 1, k = new Uint8Array(n); let all = true, any = false;
  for (let i = 0; i < n; i++) { if ((k[i] = keep(p[2 * i], p[2 * i + 1]) ? 1 : 0)) any = true; else all = false; }
  if (all) return [{ p, closed }]; if (!any) return [];
  const edge = (i, j, o) => { let ax = p[2 * i], ay = p[2 * i + 1], bx = p[2 * j], by = p[2 * j + 1]; for (let q = 0; q < 4; q++) { const mx = (ax + bx) / 2, my = (ay + by) / 2; if (keep(mx, my)) { ax = mx; ay = my; } else { bx = mx; by = my; } } o.push(ax, ay); };
  const out = []; let s = 0, cur = null; if (closed) while (k[s]) s++;
  for (let t = 0; t <= (closed ? n : n - 1); t++) {
    const i = closed ? (s + t) % n : t, j = closed ? (i - 1 + n) % n : i - 1;
    if (k[i]) { if (!cur) { cur = []; if (j >= 0 && !k[j]) edge(i, j, cur); } cur.push(p[2 * i], p[2 * i + 1]); }
    else if (cur) { edge(j, i, cur); if (cur.length >= 4) out.push({ p: cur, closed: false }); cur = null; }
  }
  if (cur && cur.length >= 4) out.push({ p: cur, closed: false });
  return out;
}
const long = (p) => { let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return l; };
const lay = (path, lines, keep, least = 0) => { for (const l of lines) for (const q of keep ? cut(l.p, l.closed, keep) : [l]) if (!least || long(q.p) >= least) curve(path, q.p, q.closed); };
// A straight line, drawn only where inside(x, y) holds.
function where(path, x0, y0, x1, y1, inside) { const l = Math.hypot(x1 - x0, y1 - y0), p = []; for (let q = 0; q <= l; q += 2) p.push(x0 + ((x1 - x0) * q) / l, y0 + ((y1 - y0) * q) / l); for (const q of cut(p, false, inside)) { path.moveTo(q.p[0], q.p[1]); path.lineTo(q.p[q.p.length - 2], q.p[q.p.length - 1]); } }
// A smooth line through a few given points (Catmull-Rom), as many small steps.
function spline(pts, per = 14) {
  const o = [], n = pts.length, P = (i) => pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) { const a = P(i - 1), b = P(i), d = P(i + 1), e = P(i + 2);
    for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t; for (const q of [0, 1]) o.push(0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t2 + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t3)); } }
  o.push(pts[n - 1][0], pts[n - 1][1]); return o;
}
// The line that runs beside another, d px to one side (d may change along it).
function beside(p, d) {
  const o = [], n = p.length >> 1;
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), tx = p[2 * b] - p[2 * a], ty = p[2 * b + 1] - p[2 * a + 1], l = Math.hypot(tx, ty) || 1, q = typeof d === 'function' ? d(i) : d; o.push(p[2 * i] + (ty / l) * q, p[2 * i + 1] - (tx / l) * q); }
  return o;
}
// Pens: every line of one weight goes into one path and is stroked once, the faint ones first.
function pens(c) {
  const m = new Map();
  const pen = (a, w = 1) => { const k = a + '/' + w; let p = m.get(k); if (!p) m.set(k, (p = { a, w, path: new Path2D() })); return p.path; };
  pen.done = (cap = 'butt') => { c.lineJoin = 'round'; c.lineCap = cap; for (const { a, w, path } of [...m.values()].sort((x, y) => x.a * x.w - y.a * y.w)) { c.strokeStyle = mark(a); c.lineWidth = w; c.stroke(path); } m.clear(); };
  return pen;
}
// Straight parallel lines over a box at an angle. With inside(x, y) only the parts where it holds are drawn.
function hatch(path, x0, y0, x1, y1, ang, gap, inside, off = 0) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, ca = Math.cos(ang), sa = Math.sin(ang);
  for (let t = -r + (((off % gap) + gap) % gap); t <= r; t += gap) {
    const ax = cx - sa * t - ca * r, ay = cy + ca * t - sa * r;
    if (!inside) { path.moveTo(ax, ay); path.lineTo(ax + 2 * r * ca, ay + 2 * r * sa); continue; }
    const ok = (q) => { const x = ax + ca * q, y = ay + sa * q; return x >= x0 && x <= x1 && y >= y0 && y <= y1 && inside(x, y); };
    const turn = (a, b) => { for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m; } return a; };   // a holds, b does not
    let on = false;
    for (let q = 0; q <= 2 * r + 2; q += 2) { const k = q <= 2 * r && ok(q); if (k && !on) { const s = q > 0 ? turn(q, q - 2) : q; path.moveTo(ax + ca * s, ay + sa * s); on = true; } else if (!k && on) { const s = turn(q - 2, q); path.lineTo(ax + ca * s, ay + sa * s); on = false; } }
  }
}

// Lines that follow a direction field, kept apart: each new line starts beside an earlier one and stops before it comes
// nearer than sep(x, y) to any line already drawn, itself included. dir(x, y, o) gives a unit direction.
function flow({ dir, sep, seeds, step = 2, max = 700, min = 8, ok = () => true, ratio = 0.6 }) {
  const Bk = 8, ox = 24, bw = Math.ceil((TW + 2 * ox) / Bk) + 1, bh = Math.ceil((TH + 2 * ox) / Bk) + 1, bk = new Array(bw * bh), log = [];
  const put = (x, y) => { const k = (((y + ox) / Bk) | 0) * bw + (((x + ox) / Bk) | 0); (bk[k] || (bk[k] = [])).push(x, y); log.push(k); };
  const hit = (x, y, d) => { const r = Math.ceil(d / Bk), ci = ((x + ox) / Bk) | 0, cj = ((y + ox) / Bk) | 0, d2 = d * d;
    for (let j = Math.max(0, cj - r); j <= Math.min(bh - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(bw - 1, ci + r); i++) { const b = bk[j * bw + i]; if (b) for (let q = 0; q < b.length; q += 2) { const dx = b[q] - x, dy = b[q + 1] - y; if (dx * dx + dy * dy < d2) return true; } }
    return false; };
  const inside = (x, y) => x > 2 - ox && x < TW + ox - 2 && y > 2 - ox && y < TH + ox - 2;
  const v = [0, 0], lines = [], queue = [];
  const half = (x, y, hx, hy, lag) => {   // one way from the seed; the line's own points count as drawn once they are lag steps behind
    const p = []; let ins = lag;
    for (let n = 0; n < max; n++) {
      dir(x, y, v); let dx = v[0], dy = v[1]; if (!dx && !dy) break; if (dx * hx + dy * hy < 0) { dx = -dx; dy = -dy; }
      dir(x + (dx * step) / 2, y + (dy * step) / 2, v); let mx = v[0], my = v[1]; if (!mx && !my) break; if (mx * dx + my * dy < 0) { mx = -mx; my = -my; }
      x += mx * step; y += my * step; hx = mx; hy = my;
      if (!inside(x, y) || !ok(x, y) || hit(x, y, sep(x, y) * ratio)) break;
      p.push(x, y);
      while ((p.length >> 1) - ins > lag) { put(p[2 * ins], p[2 * ins + 1]); ins++; }
    }
    for (; ins < p.length >> 1; ins++) put(p[2 * ins], p[2 * ins + 1]);
    return p;
  };
  const run = (x0, y0) => {
    if (!inside(x0, y0) || !ok(x0, y0)) return; const s0 = sep(x0, y0); if (!(s0 > 0) || hit(x0, y0, s0 * 0.92)) return;
    dir(x0, y0, v); const hx = v[0], hy = v[1]; if (!hx && !hy) return;
    const from = log.length, lag = Math.ceil((s0 * ratio) / step) + 2, f = half(x0, y0, hx, hy, lag), b = half(x0, y0, -hx, -hy, lag), p = [];
    for (let i = (b.length >> 1) - 1; i >= 0; i--) p.push(b[2 * i], b[2 * i + 1]); p.push(x0, y0); for (let i = 0; i < f.length; i++) p.push(f[i]);
    if (p.length >> 1 < min) { for (let i = log.length - 1; i >= from; i--) bk[log[i]].length -= 2; log.length = from; return; }
    for (let i = 0; i < Math.min(lag, f.length >> 1); i++) put(f[2 * i], f[2 * i + 1]); for (let i = 0; i < Math.min(lag, b.length >> 1); i++) put(b[2 * i], b[2 * i + 1]); put(x0, y0);
    lines.push({ p, closed: false });
    const every = Math.max(2, Math.round((s0 * 1.6) / step)), n = p.length >> 1;
    for (let i = every >> 1; i < n - 1; i += every) { const tx = p[2 * i + 2] - p[2 * i - 2], ty = p[2 * i + 3] - p[2 * i - 1], l = Math.hypot(tx, ty) || 1, d = sep(p[2 * i], p[2 * i + 1]); queue.push(p[2 * i] + (ty / l) * d, p[2 * i + 1] - (tx / l) * d, p[2 * i] - (ty / l) * d, p[2 * i + 1] + (tx / l) * d); }
  };
  let qi = 0;
  for (let i = 0; i < seeds.length; i += 2) { run(seeds[i], seeds[i + 1]); while (qi < queue.length) { run(queue[qi], queue[qi + 1]); qi += 2; } }
  return lines;
}
// The direction along the lines of equal value of a field (a flow that neither gathers nor spreads).
const along = (g) => (x, y, o) => { g.grad(x, y, o); const l = Math.hypot(o[0], o[1]); if (l < 1e-9) { o[0] = o[1] = 0; return; } const t = o[0]; o[0] = o[1] / l; o[1] = -t / l; };
const scatter = (seed, n) => { const r = rand(seed), o = []; for (let i = 0; i < n; i++) o.push(r() * TW, r() * TH); return o; };

// ── Round the rings
let RG; const ringLines = (d) => contours(RG || (RG = grid(ringD, 4)), d);
function clearRings(c, d) { const path = new Path2D(); for (const l of ringLines(d)) curve(path, l.p, true); c.fillStyle = PLATE; c.fill(path); }
const NUM = '500 13px "Geist Mono Variable", monospace';

export const PATTERNS = [
  // 1 · A bay left blank, a cross-hair and a ring in it; the land round it packed with contours that follow the shore.
  { id: 'isobath', name: 'Isobath', draw(c) {
    const n1 = noise(101), n2 = noise(102), hills = fbm(noise(103), 3, 0.45), ink = pens(c), cx = 346, cy = 690, yb = TH - 196;
    const ponds = [[566, 466, 18], [596, 716, 14], [92, 906, 16], [470, 246, 12]];
    const oval = (x, y, ox, oy, rx, ry) => (Math.hypot((x - ox) / rx, (y - oy) / ry) - 1) * Math.min(rx, ry);
    const water = (x, y) => {   // below zero in the water; near the shore it is px from the shore
      let w = smin(oval(x, y, cx, cy, 166, 236), oval(x, y, 468, 584, 80, 70), 40); w = smin(w, oval(x, y, 222, 806, 76, 62), 40);
      w = smin(w, oval(x - (y - 1010) * 0.12, y, 312, 1010, 74, 190), 64);
      const sea = 1118 + 430 * sstep(385, 610, x) - 46 * sstep(150, 0, x) - y;
      return smin(w, sea, 56) + 62 * n1(x / 205, y / 205) + 22 * n2(x / 72, y / 72);
    };
    const hc = 205;
    const g = grid((x, y) => {
      const s = water(x, y); if (s < 0) return s;
      const rise = sstep(0, 95, s); let h = 250 * (1 - Math.exp(-s / 250)) + 185 * rise * hills(x / 205, y / 205);
      for (const [px, py, pr] of ponds) h -= 120 * rise * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 * pr * pr));
      const d = ringD(x, y); if (d < 180) h = mix(hc + (64 - d) * 0.82, h, sstep(30, 180, d));
      return h;
    });
    // ordinary contours are left out where they would run into one another; index contours never are
    const steep = blur(grid((x, y) => g.slope(x, y)), 6), clear = (x, y) => ringD(x, y) > 9, easy = (x, y) => ringD(x, y) > 9 && steep.at(x, y) < 1.9;
    for (let L = 5.5, i = 1; L < 470; L += 5.5, i++) { const idx = i % 5 === 0; lay(ink(idx ? 0.66 : 0.28, idx ? 1.6 : 1), contours(g, L), idx ? clear : easy, idx ? 0 : 30); }
    lay(ink(0.34, 1), contours(g, -5.5)); lay(ink(0.82, 1.8), contours(g, 0));
    // the cross-hair, the ring and the baseline, all only over the water
    const wet = (x, y) => g.at(x, y) < -7, thin = ink(0.5, 1.1);
    where(thin, cx, 380, cx, yb + 30, wet); where(thin, 60, cy, TW - 40, cy, wet); where(thin, 0, yb, TW, yb, wet); where(thin, 132, 1150, 132, TH + 4, wet);
    const ring = ink(0.64, 1.4); ring.moveTo(cx + 46, cy); ring.arc(cx, cy, 46, 0, 7);
    for (let a = 0; a < 4; a++) { const ca = Math.cos((a * Math.PI) / 2), sa = Math.sin((a * Math.PI) / 2); ring.moveTo(cx + ca * 40, cy + sa * 40); ring.lineTo(cx + ca * 52, cy + sa * 52); }
    ring.moveTo(132 + 6, yb); ring.arc(132, yb, 6, 0, 7);
    for (let x = 4, i = 0; x < TW; x += 12, i++) if (wet(x, yb) && wet(x, yb + 12)) { thin.moveTo(x, yb); thin.lineTo(x, yb + (i % 5 ? 5 : 10)); }
    ink.done();
    c.fillStyle = mark(0.44); c.font = NUM; c.textAlign = 'center';
    for (const [x, y, t] of [[cx - 96, cy - 112, '14'], [cx + 74, cy - 146, '9'], [cx + 92, cy + 70, '31'], [cx - 104, cy + 92, '22'], [cx + 26, cy + 158, '27'], [300, 1090, '18'], [214, 1318, '40']]) if (g.at(x, y) < -22 && g.at(x - 14, y - 8) < -12 && g.at(x + 14, y + 6) < -12) { c.fillText(t, x, y); c.fillRect(x - 9, y + 4, 18, 1); }
  } },

  // 2 · A coast down the back; lines offset from it into the sea at growing distances; hatched blocks; islands with their rings.
  { id: 'coast', name: 'Coast', draw(c) {
    const n1 = noise(201), big = fbm(noise(202), 3), fine = noise(203), up = fbm(noise(204), 2, 0.5), blk = noise(205), ink = pens(c);
    const xc = (y) => 432 + 96 * Math.sin(y / 235 + 0.9) + 38 * Math.sin(y / 97 + 2.0) + 64 * sstep(1120, 1400, y);
    const isles = [[226, 902, 30], [366, 262, 21], [296, 1196, 12], [204, 566, 9]];
    const land = grid((x, y) => x - xc(y) + 120 * big(x / 250, y / 250) + 15 * fine(x / 48, y / 48));
    const isle = grid((x, y) => { let f = -1e9; for (const [ix, iy, r] of isles) f = Math.max(f, r - Math.hypot(x - ix, y - iy) + r * 0.45 * n1(x / 38, y / 38)); return f; });
    const shore = contours(land, 0), rocks = contours(isle, 0), D = blur(distance(shore), 1), DI = distance(rocks);
    // the sea is below zero; and round each island the sea's lines part, leaving room for the island's own rings
    for (let j = 0, k = 0; j < D.gh; j++) for (let i = 0; i < D.gw; i++, k++) { if (land.v[k] < 0) D.v[k] = -Math.max(0, smin(D.v[k], ringD((i - PAD) * D.s, (j - PAD) * D.s) - 8, 34)); if (isle.v[k] > 0) DI.v[k] = -DI.v[k]; }
    { const here = isles.map(([ix, iy]) => D.at(ix, iy));
      for (let j = 0, k = 0; j < D.gh; j++) for (let i = 0; i < D.gw; i++, k++) if (DI.v[k] < 90) { const x = (i - PAD) * D.s, y = (j - PAD) * D.s; let best = 1e9, at = 0; isles.forEach(([ix, iy], q) => { const d = Math.hypot(x - ix, y - iy); if (d < best) { best = d; at = here[q]; } }); D.v[k] = at + (D.v[k] - at) * sstep(27, 90, DI.v[k]); } }
    const clear = (x, y) => ringD(x, y) > 8.4 && footD(x, y) > 4;
    // blocks on the land that are hatched instead of contoured
    const B = grid((x, y) => Math.min(blk(x / 150, y / 96) - 0.3, (D.at(x, y) - 16) / 70));
    const H = grid((x, y) => D.at(x, y) * 0.5 + 66 * up(x / 165, y / 165));
    // the sea: lines offset from the shore, each further from the last
    const Dfar = blur(field(D.v.slice(), D.gw, D.gh, D.s), 7);
    for (let d = 7, gap = 8, k = 0; d < 360; d += gap, gap *= 1.33, k++) lay(ink(Math.max(0.2, 0.54 - k * 0.036), 1.1), contours(d > 60 ? Dfar : D, -d), clear);
    // a route far out
    { const p = spline([[250, -20], [228, 220], [208, 470], [146, 730], [128, 1010], [190, 1240], [236, 1480]], 30), far = (x, y) => D.at(x, y) < -24 && clear(x, y), pen = ink(0.32, 1); let run = 0; for (let i = 0; i + 2 < p.length; i += 2) { run += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (run % 15 < 9 && far(p[i], p[i + 1]) && far(p[i + 2], p[i + 3])) { pen.moveTo(p[i], p[i + 1]); pen.lineTo(p[i + 2], p[i + 3]); } } }
    // the land: an inner shore line, contours, hatched blocks
    const dry = (x, y) => D.at(x, y) > 5 && B.at(x, y) < 0;
    lay(ink(0.4, 1), contours(D, 5));
    for (let L = -120, i = 0; L < 420; L += 7, i++) lay(ink(i % 5 === 0 ? 0.56 : 0.27, i % 5 === 0 ? 1.4 : 1), contours(H, L), dry, 10);
    lay(ink(0.5, 1.2), contours(B, 0));
    hatch(ink(0.25, 1), 0, 0, TW, TH, 0, 3.6, (x, y) => B.at(x, y) > 0.012);
    lay(ink(0.82, 1.8), shore, clear); lay(ink(0.82, 1.7), rocks); lay(ink(0.4, 1), contours(DI, -4.5)); lay(ink(0.5, 1.1), contours(DI, 6)); lay(ink(0.4, 1.1), contours(DI, 13.5)); lay(ink(0.3, 1.1), contours(DI, 22.5));
    ink.done();
    // boxes of hatching in the sea, and a pier
    for (const [x, y, w, h, a] of [[0, 800, 40, 132, 0], [0, 944, 26, 60, Math.PI / 2], [58, 1250, 86, 46, 0]]) { c.fillStyle = PLATE; c.fillRect(x - 5, y - 5, w + 10, h + 10); hatch(ink(0.24, 1), x, y, x + w, y + h, a, 3.4, () => true, 1); ink(0.46, 1.1).rect(x, y, w, h); }
    { let px = 0; const py = 1076; for (let x = 60; x < TW; x += 1) if (land.at(x, py) > 0) { px = x; break; }
      const ex = px - 104, ey = py + 30, l = Math.hypot(px - ex, py - ey), nx = (-(py - ey) / l) * 3, ny = ((px - ex) / l) * 3;
      c.strokeStyle = PLATE; c.lineWidth = 15; c.lineCap = 'butt'; c.beginPath(); c.moveTo(px + 4, py - 1); c.lineTo(ex - 3, ey + 1); c.stroke();
      const p = ink(0.62, 1.2); p.moveTo(px + 4 + nx, py - 1 + ny); p.lineTo(ex + nx, ey + ny); p.lineTo(ex - nx, ey - ny); p.lineTo(px + 4 - nx, py - 1 - ny); }
    ink.done();
  } },

  // 3 · A massif of fine flow lines that knot and swirl, dissolving at one side into a calm survey grid.
  { id: 'tangle', name: 'Tangle', draw(c) {
    const ink = pens(c), lobe = fbm(noise(505), 2, 0.5), dn = noise(504), base = fbm(noise(501), 2, 0.5);
    const M = grid((x, y) => Math.hypot((x - 700) / 500, (y - 1520) / 660) - 1 + 0.75 * lobe(x / 260, y / 260));   // above zero in the massif
    const dens = grid((x, y) => sstep(-0.26, 0.3, dn(x / 240, y / 240)));   // 1 where the lines lie closest
    // a direction that turns away from the slope of a field by an angle: a quarter turn runs along its contours, less spirals in
    const turn = (g, ang) => { const ca = Math.cos(ang), sa = Math.sin(ang); return (x, y, o) => { g.grad(x, y, o); const l = Math.hypot(o[0], o[1]); if (l < 1e-9) { o[0] = o[1] = 0; return; } const gx = o[0] / l, gy = o[1] / l; o[0] = gx * ca - gy * sa; o[1] = gx * sa + gy * ca; }; };
    // one layer of lines. The layers share one large field and each adds a little of its own, so they run together in
    // strands and cross at slight angles; where the large field is weak they part company, and that makes the knots.
    const layer = (seed, share, k, scale, ang, s0, s1, a, w, o = {}) => {
      const f = fbm(noise(seed), 2, 0.5), reach = o.reach || 0, pt = o.patch && noise(seed + 50), K = pt && grid((x, y) => pt(x / o.patch, y / o.patch));
      const P = grid((x, y) => { const m = M.at(x, y), d = ringD(x, y); let v = share * 200 * base(x / 250, y / 250) + k * f(x / scale, y / scale) + (o.drift ? o.drift[0] * x + o.drift[1] * y : 0); if (!o.loose) v = mix(520 * m, v, sstep(0, 0.2, m)); return mix(d * 1.2, v, sstep(22, 92, d)); });
      lay(ink(a, w), flow({ dir: turn(P, ang), seeds: scatter(seed, 700), max: o.max || 600, min: o.min || 10,
        sep: (x, y) => mix(s1, s0, dens.at(x, y)) * (1 + 2.6 * (1 - sstep(reach, reach + 0.16, M.at(x, y)))),
        ok: (x, y) => M.at(x, y) > reach - 0.02 && ringD(x, y) > 27 && (!K || K.at(x, y) > o.cutoff) }));
    };
    // the survey grid, where the massif is not
    // (it is set so that the wordmark stands in a block of five squares by two, left empty)
    const pitch = 34, gx = FOOT.x + pitch * 8.5, gy = FOOT.y + pitch * 3, open = (x, y) => M.at(x, y) < -0.012 && !(Math.abs(x - FOOT.x) < pitch * 2.5 - 1 && Math.abs(y - FOOT.y) < pitch - 1);
    for (let x = gx, i = 0; x > 0; x -= pitch, i++) where(ink(i % 4 ? 0.2 : 0.38, 1), x, 0, x, TH, open);
    for (let y = gy, i = 0; y > 0; y -= pitch, i++) where(ink(i % 4 ? 0.2 : 0.38, 1), 0, y, TW, y, open);
    layer(511, 1, 0, 100, Math.PI / 2, 6, 17, 0.31, 1, { max: 800 });
    layer(512, 1, 40, 120, Math.PI / 2 + 0.1, 6, 18, 0.29, 1);
    layer(513, 1, 36, 90, Math.PI / 2 - 0.12, 7, 19, 0.27, 1);
    layer(514, 1, 70, 150, Math.PI / 2, 7, 20, 0.27, 1);
    layer(515, 0, 50, 62, 1.25, 3.8, 7, 0.25, 1, { patch: 150, cutoff: 0.16, loose: true });
    layer(516, 0, 300, 430, Math.PI / 2, 18, 40, 0.56, 1.35, { drift: [0.42, 0.2], reach: -0.1, max: 1400, min: 40, loose: true });
    lay(ink(0.5, 1.2), ringLines(9)); lay(ink(0.38, 1), ringLines(18));
    ink.done();
    { const x = gx - pitch * 5, y = gy - pitch * 8, w = pitch * 3, h = pitch * 2; c.fillStyle = PLATE; c.fillRect(x, y, w, h); hatch(ink(0.28, 1), x, y, x + w, y + h, -0.7, 3.5, () => true); ink(0.5, 1.2).rect(x, y, w, h); ink.done(); }
  } },

  // 4 · Bold angular bands across the back, as on a fault map: a few heavy straight lines, the ground between them hatched.
  { id: 'strata', name: 'Strata', draw(c) {
    const r = rand(64), pl = (pts) => (y) => { let i = 1; while (i < pts.length - 1 && pts[i][1] < y) i++; const a = pts[i - 1], b = pts[i]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); };
    // the first fault, from the top down: long runs that lean a little, short jogs that lean a lot
    const first = [[318, -40]]; { let x = 318, y = -40, jog = false; while (y < TH + 40) { const len = jog ? 60 + r() * 62 : 170 + r() * 190, sl = jog ? -(0.62 + r() * 0.5) : -(0.015 + r() * 0.09); y += len; x += sl * len; first.push([x, y]); jog = !jog; } }
    const F = [{ f: pl(first), ys: first.map((p) => p[1]) }];
    for (let k = 1; k < 5; k++) { const gp = []; for (let y = -40 - r() * 200; y < TH + 300; y += 190 + r() * 250) gp.push([r() < 0.2 ? 20 + r() * 12 : 46 + r() * 78, y]); const g = pl(gp), prev = F[k - 1]; F.push({ f: (y) => prev.f(y) + g(y), ys: [...prev.ys, ...gp.map((p) => p[1])].filter((y) => y > -40 && y < TH + 40).sort((a, b) => a - b) }); }
    const part = (K, ya, yb) => { const o = [[K.f(ya), ya]]; for (const y of K.ys) if (y > ya + 1 && y < yb - 1) o.push([K.f(y), y]); o.push([K.f(yb), yb]); return o; };
    const poly = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
    const fill = (pts, ang, gap, a, w = 1) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const p = new Path2D(); hatch(p, x0, y0, x1, y1, ang, gap); c.save(); c.clip(poly(pts)); c.strokeStyle = mark(a); c.lineWidth = w; c.stroke(p); c.restore(); };
    c.lineCap = 'butt'; c.lineJoin = 'miter';
    // the open ground to the right: a faint grid
    { const pts = [...part(F[4], -40, TH + 40), [TW + 40, TH + 40], [TW + 40, -40]]; c.save(); c.clip(poly(pts)); c.strokeStyle = mark(0.15); c.lineWidth = 1; c.beginPath(); for (let x = FOOT.x + 84 + 56 * 4; x > 0; x -= 56) { c.moveTo(x, 0); c.lineTo(x, TH); } for (let y = FOOT.y + 28 + 56; y > 0; y -= 56) { c.moveTo(0, y); c.lineTo(TW, y); } c.stroke(); c.fillStyle = PLATE; c.fillRect(FOOT.x - 83, FOOT.y - 27, 166, 54); c.restore(); }
    // the ground to the left: close hatching in three tones, parted by two blank bands that wind through it
    { const pts = [[-40, -40], ...part(F[0], -40, TH + 40), [-40, TH + 40]], ground = poly(pts), band1 = spline([[-30, 470], [70, 520], [150, 640], [86, 760], [150, 880], [300, 900]], 18), band2 = spline([[-30, 1010], [60, 1060], [120, 1180], [40, 1300], [-30, 1330]], 18);
      const below = new Path2D(); straight(below, band1); below.lineTo(700, 900); below.lineTo(700, TH + 60); below.lineTo(-60, TH + 60); below.lineTo(-60, 470); below.closePath();
      const bay = new Path2D(); straight(bay, band2); bay.lineTo(-60, 1330); bay.lineTo(-60, 1010); bay.closePath();
      const tone = (clips, ang, gap, a) => { const p = new Path2D(); hatch(p, -40, -40, 340, TH + 40, ang, gap); c.save(); for (const q of clips) c.clip(q); c.fillStyle = PLATE; c.fillRect(-40, -40, TW, TH + 80); c.strokeStyle = mark(a); c.lineWidth = 1; c.stroke(p); c.restore(); };
      tone([ground], 1.83, 3.7, 0.27); tone([ground, below], 1.18, 3.1, 0.29); tone([ground, bay], 2.5, 4.4, 0.25); tone([ground, bay], 0.55, 6.6, 0.22);
      c.save(); c.clip(ground); c.lineCap = 'round'; c.lineJoin = 'round';
      for (const [w, q] of [[26, band1], [15, band2]]) { const p = new Path2D(); curve(p, q, false); c.strokeStyle = mark(0.6); c.lineWidth = w + 2.8; c.stroke(p); c.strokeStyle = PLATE; c.lineWidth = w; c.stroke(p); }
      c.restore(); c.lineCap = 'butt'; c.lineJoin = 'miter'; }
    // the bands between the faults, cut into pieces, each hatched its own way
    const cuts = [];
    for (let k = 0; k < 4; k++) {
      const a = F[k], b = F[k + 1]; let yl = -40, yr = -40;
      while (yl < TH + 40) {
        const y = Math.max(yl, yr) + 130 + r() * 300, t = (r() - 0.5) * 110, nl = Math.min(TH + 40, y - t), nr = Math.min(TH + 40, y + t), pts = [...part(a, yl, nl), ...part(b, yr, nr).reverse()];
        const ym = (yl + nl) / 2, dir = Math.atan2(40, a.f(ym + 20) - a.f(ym - 20)), kind = r(), turn = [0, 0, 0.32, -0.3, 1.1, Math.PI / 2][Math.floor(r() * 6)];
        if (kind < 0.3) fill(pts, dir + turn, 3.3, 0.3); else if (kind < 0.58) fill(pts, dir + turn, 5.2, 0.27); else if (kind < 0.74) fill(pts, dir + turn, 8.5, 0.24); else if (kind < 0.86) { fill(pts, dir, 5.5, 0.26); fill(pts, dir + 1.2, 7.5, 0.22); }
        if (nl < TH + 40) cuts.push([a.f(nl), nl, b.f(nr), nr]); yl = nl; yr = nr;
      }
    }
    // long fine lines that cross the middle bands
    { c.save(); c.clip(poly([...part(F[1], -40, TH + 40), ...part(F[4], -40, TH + 40).reverse()])); c.strokeStyle = mark(0.34); c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 13; i++) { const ya = r() * TH, yb = ya + (r() - 0.35) * 620; c.moveTo(F[1].f(ya), ya); c.lineTo(F[4].f(yb), yb); } c.stroke(); c.restore(); }
    // the cuts and the faults themselves
    c.strokeStyle = mark(0.5); c.lineWidth = 1.2; c.beginPath(); for (const [x0, y0, x1, y1] of cuts) { c.moveTo(x0, y0); c.lineTo(x1, y1); } c.stroke();
    [[0, 0.72, 2.4], [1, 0.56, 1.4], [3, 0.56, 1.4], [4, 0.72, 2.4], [2, 0.84, 4.6]].forEach(([k, a, w]) => { c.strokeStyle = mark(a); c.lineWidth = w; c.beginPath(); part(F[k], -40, TH + 40).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); });
    // round the rings: a clean margin and three lines
    clearRings(c, 30); const ink = pens(c); lay(ink(0.6, 1.5), ringLines(30)); lay(ink(0.4, 1.1), ringLines(20)); lay(ink(0.4, 1.1), ringLines(10)); ink.done();
  } },

  // 5 · Hachures: short strokes down the slope of a height field, close where it is steep, none on flat ground or water.
  { id: 'relief', name: 'Relief', draw(c) {
    const r1 = noise(401), r2 = noise(402), r3 = noise(403), cn = noise(404), rnd = rand(45), ink = pens(c);
    const xc = (y) => 568 + 30 * Math.sin(y / 180 + 1) - 566 * Math.pow(sstep(640, 1330, y), 1.25);
    const S = grid((x, y) => (xc(y) - x) * 0.82 + 40 * cn(x / 175, y / 175));   // above zero on land, about px from the shore
    const H = grid((x, y) => {
      const s = S.at(x, y); if (s < 0) return s / 100;
      const wx = x + 70 * cn(x / 310 + 5, y / 310), wy = y + 70 * cn(x / 310, y / 310 + 9);
      const a = 1 - Math.abs(r1(wx / 270, wy / 270)), b = 1 - Math.abs(r2(wx / 125 + 3, wy / 125)); let t = a * a * 0.95 + b * 0.1 * (0.4 + a) + 0.02 * r3(x / 40, y / 40);
      const d = ringD(x, y); if (d < 140) t = mix(1.25 - d / 260, t, sstep(10, 140, d));
      return (0.05 + t) * sstep(0, 115, s) + s / 300;
    }, 3);
    const dh = 0.045, v = [0, 0], clear = (x, y) => ringD(x, y) > 9;
    for (let L = dh; L < 3.4; L += dh) for (const { p } of contours(H, L)) {
      let need = rnd() * 3;
      for (let i = 0; i + 2 < p.length; i += 2) {
        const sx = p[i + 2] - p[i], sy = p[i + 3] - p[i + 1], sl = Math.hypot(sx, sy); need -= sl; if (need > 0) continue;
        let x = p[i], y = p[i + 1]; if (!clear(x, y) || S.at(x, y) < 3) { need = 2; continue; }
        const g0 = H.slope(x, y), est = dh / Math.max(g0, 1e-5); need = (2.1 + 0.22 * Math.min(est, 26)) * (0.72 + 0.56 * rnd()); if (est > 24) continue;
        const q = [x, y], foot = L - dh * (0.6 + 0.44 * rnd()); let len = 0, done = false;
        for (let n = 0; n < 22; n++) { H.grad(x, y, v); const m = Math.hypot(v[0], v[1]); if (m < 1e-5) break; x -= (v[0] / m) * 1.3; y -= (v[1] / m) * 1.3; len += 1.3; q.push(x, y); if (H.at(x, y) <= foot || S.at(x, y) < 1) { done = true; break; } }
        if (!done || q.length < 4 || !clear(x, y)) continue;
        curve(len < 4.6 ? ink(0.6, 1.25) : len < 8.5 ? ink(0.44, 1.1) : ink(0.3, 1), q, false);
      }
    }
    // streams: from high ground down the slope to the shore
    { const got = []; for (let t = 0; t < 26; t++) { let x = 40 + rnd() * 470, y = 380 + rnd() * 760; if (S.at(x, y) < 60) continue; const q = [x, y]; let okay = false; for (let n = 0; n < 700; n++) { H.grad(x, y, v); const m = Math.hypot(v[0], v[1]); if (m < 2e-5) break; x -= (v[0] / m) * 2; y -= (v[1] / m) * 2; if (!clear(x, y)) break; q.push(x, y); if (S.at(x, y) < 0.5) { okay = true; break; } } if (okay && q.length > 120) got.push(q); }
      got.sort((a, b) => b.length - a.length); for (const q of got.slice(0, 3)) { const thin = []; for (let i = 0; i < q.length; i += 6) thin.push(q[i], q[i + 1]); thin.push(q[q.length - 2], q[q.length - 1]); curve(ink(0.66, 1.5), thin, false); } }
    lay(ink(0.5, 1.2), ringLines(9));
    // the shore, a line far out that keeps it company, and a loop with a mark in it
    lay(ink(0.82, 1.8), contours(S, 0)); lay(ink(0.36, 1.1), contours(S, -54), (x, y) => footD(x, y) > 4); lay(ink(0.22, 1), contours(S, -128), (x, y) => footD(x, y) > 4 && y > 300 && y < 1040);
    { const p = ink(0.6, 1.4), ex = 474, ey = 1138; p.moveTo(ex + 118 * Math.cos(-0.5), ey + 118 * Math.sin(-0.5)); p.ellipse(ex, ey, 118, 74, -0.5, 0, Math.PI * 2); p.moveTo(ex - 26, ey + 16); p.lineTo(ex + 14, ey - 8); }
    ink.done('round');
    c.fillStyle = mark(0.7); c.beginPath(); c.arc(474 + 17, 1138 - 10, 3.4, 0, 7); c.fill();
  } },

  // 6 · The quiet one: a few wide contour lines of a smooth height field, and one long sight-line across them.
  { id: 'survey', name: 'Survey', draw(c) {
    const n = fbm(noise(301), 2, 0.45), fine = noise(302), ink = pens(c), bump = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
    const h0 = (x, y) => 0.85 * n(x / 430, y / 430) + bump(x, y, 372, 610, 185, 245) + 0.6 * bump(x, y, 236, 1050, 165, 190) - 0.4 * bump(x, y, 590, 1230, 150, 230) + 0.55 * Math.exp(-x / 130) + 0.3 * (x / TW - 0.5) - 0.2 * (y / TH) + 0.05 * fine(x / 46, y / 46) * bump(x, y, 372, 610, 90, 110);
    const hc = h0(RC.x + 110, RC.y + 40);
    const g = grid((x, y) => { const d = ringD(x, y), h = h0(x, y); return d < 170 ? mix(hc + (70 - d) * 0.0042, h, sstep(24, 170, d)) : h; });
    const clear = (x, y) => ringD(x, y) > 13 && footD(x, y) > 6, dl = 0.16;
    for (let L = -1.6, i = 0; L < 2; L += dl, i++) lay(ink(i % 3 === 0 ? 0.62 : 0.4, i % 3 === 0 ? 1.7 : 1.2), contours(g, L), clear);
    // lines between, only where the ground is nearly level, and the small shapes of the summit
    const level = (x, y) => clear(x, y) && g.slope(x, y) < 0.0021;
    for (let L = -1.6 + dl / 2; L < 2; L += dl) lay(ink(0.24, 1), contours(g, L), level, 64);
    const top = (x, y) => bump(x, y, 372, 610, 96, 120) > 0.5; for (const L of [1.345, 1.39, 1.43]) lay(ink(0.3, 1), contours(g, L), top);
    // the sight-line, and the mark where it starts
    const ax = 108, ay = 1172, bx = 552, by = 316, line = ink(0.56, 1.2), l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l;
    line.moveTo(ax + ux * 11, ay + uy * 11); line.lineTo(bx - ux * 5, by - uy * 5); line.moveTo(bx + 5, by); line.arc(bx, by, 5, 0, 7);
    line.moveTo(ax + 11, ay); line.arc(ax, ay, 11, 0, 7); line.moveTo(ax - 18, ay); line.lineTo(ax - 11, ay); line.moveTo(ax, ay - 18); line.lineTo(ax, ay - 11); line.moveTo(ax, ay + 11); line.lineTo(ax, ay + 18);
    for (let q = 160; q < l - 40; q += 160) { const x = ax + ux * q, y = ay + uy * q; line.moveTo(x - uy * 5, y + ux * 5); line.lineTo(x + uy * 5, y - ux * 5); }
    ink.done();
    c.fillStyle = mark(0.7); c.beginPath(); c.arc(ax, ay, 2.6, 0, 7); c.fill();
  } },

  // 7 · Braided channels: bundles of flow lines that converge and part, heavier lines along the banks, calm lines far out.
  { id: 'delta', name: 'Delta', draw(c) {
    const ink = pens(c), W = 148, mid = (y) => 335 + 105 * Math.sin(y / 340 + 2.18) + 30 * Math.sin(y / 133 + 0.4), u = (x, y) => x - mid(y);
    const bar = (x, y) => (Math.hypot((x - FOOT.x) / 96, (y - FOOT.y - 16) / 172) - 1) * 96;   // the bar the channels part round, at the foot
    const round = (psi) => { const pr = psi(RC.x, RC.y), pf = psi(FOOT.x, FOOT.y); return grid((x, y) => { let v = psi(x, y); const d = ringD(x, y); if (d < 100) v = pr + (v - pr) * sstep(4, 100, d); const b = bar(x, y); if (b < 84) v = pf + (v - pf) * sstep(-4, 84, b); return v; }); };
    const nb = fbm(noise(701), 2, 0.5), O = round((x, y) => { const q = u(x, y); return q + 64 * nb(x / 210, y / 430) * Math.exp(-Math.max(0, Math.abs(q) - W) / 170); });
    const clear = (x, y) => ringD(x, y) > 9 && bar(x, y) > 3, belt = (x, y) => Math.abs(O.at(x, y)) < W - 5 && bar(x, y) > 9;
    // far out: long calm lines, further and further apart
    for (let d = W + 24, gap = 30, k = 0; d < 700; d += gap, gap *= 1.36, k++) for (const s of [-1, 1]) lay(ink(Math.max(0.2, 0.38 - k * 0.035), 1.1), contours(O, s * d), clear);
    // the banks: a heavy line and a lighter one that keeps close to it
    for (const s of [-1, 1]) { lay(ink(0.78, 1.8), contours(O, s * W), clear); lay(ink(0.5, 1.2), contours(O, s * (W + 4.5)), clear); lay(ink(0.3, 1), contours(O, s * (W + 11)), clear); }
    // the threads: each a bundle of close lines with its own wandering, so the bundles cross; none ever folds back on itself
    const threads = [[-84, 9, 4.3, 92, 711, 1], [18, 11, 3.7, 96, 712, 1], [88, 8, 4.6, 88, 713, 1], [-26, 7, 5.2, 96, 714, 0], [-112, 5, 5, 80, 715, 0], [56, 6, 4, 96, 716, 0], [-40, 9, 2.9, 70, 721, 0], [44, 9, 2.9, 74, 723, 0]];
    for (const [c0, n, d, amp, seed, bold] of threads) { const f = fbm(noise(seed), 2, 0.5), T = round((x, y) => u(x, y) + amp * f(x / 250 + seed, y / 300)); for (let i = 0; i < n; i++) { const rim = i === 0 || i === n - 1; lay(rim && bold ? ink(0.6, 1.4) : ink(rim ? 0.42 : 0.28, 1), contours(T, c0 + (i - (n - 1) / 2) * d), belt); } }
    // the bar itself, and two straight boundaries on the dry ground
    { const Bg = grid(bar); lay(ink(0.5, 1.2), contours(Bg, 3)); }
    const st = ink(0.4, 1.1); st.moveTo(TW + 4, 968); st.lineTo(548, 1150); st.lineTo(TW + 4, 1232); st.moveTo(548, 1150); st.lineTo(520, 1196);
    ink.done();
  } },

  // 8 · A cadastral plan: roads as double lines, plots, a river as a band of close parallel curves, a few plots hatched.
  { id: 'parcels', name: 'Parcels', draw(c) {
    const r = rand(83), ink = pens(c);
    const m1 = spline([[-30, 486], [120, 520], [262, 566], [420, 650], [600, 742], [700, 800]], 10), m2 = spline([[408, -30], [388, 150], [352, 380], [300, 580], [262, 800], [236, 1010], [196, 1230], [150, 1490]], 10);
    const m3 = spline([[246, 968], [360, 1004], [470, 1010], [600, 1060]], 10);
    const river = spline([[690, 452], [604, 600], [548, 780], [590, 960], [556, 1130], [486, 1300], [470, 1500]], 22), wide = (i) => { const t = i / (river.length / 2); return 44 + 30 * Math.sin(t * 9.4 + 0.6) ** 2 + 40 * Math.exp(-(((t - 0.52) / 0.13) ** 2)); };
    const region = (p, ...corners) => { const q = new Path2D(); straight(q, p); for (const [x, y] of corners) q.lineTo(x, y); q.closePath(); return q; };
    const far = 80, leftOf2 = region(m2, [-far, TH + far], [-far, -far]), rightOf2 = region(m2, [TW + far, TH + far], [TW + far, -far]), above1 = region(m1, [TW + far, -far], [-far, -far]), below1 = region(m1, [TW + far, TH + far], [-far, TH + far]);
    const above3 = region([-far, 968, ...m3, TW + far, 1070], [TW + far, -far], [-far, -far]), below3 = region([-far, 968, ...m3, TW + far, 1070], [TW + far, TH + far], [-far, TH + far]), eastBank = region(river, [TW + far, TH + far], [TW + far, -far]);
    // plots: a block is split again and again; the first splits leave a road between the halves
    const plots = (clips, ox, oy, ang, w, h, o) => {
      const leaves = [], split = (u0, v0, u1, v1, depth) => {
        const dw = u1 - u0, dh = v1 - v0;
        if (dw * dh < o.area * (0.55 + r() * 1.1) || depth > 11 || Math.min(dw, dh) < o.least) { leaves.push([u0, v0, u1, v1]); return; }
        const g = (o.roads[depth] || 0) / 2, t = 0.34 + r() * 0.32;
        if (dw > dh * (0.8 + r() * 0.5)) { const m = u0 + dw * t; split(u0, v0, m - g, v1, depth + 1); split(m + g, v0, u1, v1, depth + 1); } else { const m = v0 + dh * t; split(u0, v0, u1, m - g, depth + 1); split(u0, m + g, u1, v1, depth + 1); }
      };
      split(-w / 2, -h / 2, w / 2, h / 2, 0);
      c.save(); for (const q of clips) c.clip(q); c.translate(ox, oy); c.rotate(ang);
      const edge = new Path2D(), inner = new Path2D(), shade = new Path2D(), house = new Path2D();
      for (const [u0, v0, u1, v1] of leaves) {
        const dw = u1 - u0, dh = v1 - v0; edge.rect(u0, v0, dw, dh);
        if (o.strips && Math.max(dw, dh) > 34) { if (dw > dh) for (let x = u0 + 7 + r() * 9; x < u1 - 5; x += 7 + r() * 11) { inner.moveTo(x, v0); inner.lineTo(x, v1); } else for (let y = v0 + 7 + r() * 9; y < v1 - 5; y += 7 + r() * 11) { inner.moveTo(u0, y); inner.lineTo(u1, y); } }
        else if (r() < o.shade) { const gap = 3.2 + r() * 2.6; if (r() < 0.5) { if (dw > dh) for (let y = v0 + gap; y < v1 - 1; y += gap) { shade.moveTo(u0, y); shade.lineTo(u1, y); } else for (let x = u0 + gap; x < u1 - 1; x += gap) { shade.moveTo(x, v0); shade.lineTo(x, v1); } } else for (let t = gap; t < dw + dh; t += gap * 1.3) { shade.moveTo(u0 + Math.min(t, dw), v0 + Math.max(0, t - dw)); shade.lineTo(u0 + Math.max(0, t - dh), v0 + Math.min(t, dh)); } }
        else if (o.houses && dw > 13 && dh > 13 && r() < o.houses) { const hw = 5 + r() * Math.min(9, dw - 11), hh = 5 + r() * Math.min(9, dh - 11); house.rect(r() < 0.5 ? u0 + 3 : u1 - 3 - hw, r() < 0.5 ? v0 + 3 : v1 - 3 - hh, hw, hh); }
      }
      c.lineJoin = 'miter'; c.lineWidth = 1; c.strokeStyle = mark(0.2); c.stroke(shade); c.strokeStyle = mark(0.24); c.stroke(inner); c.strokeStyle = mark(o.line || 0.36); c.stroke(edge); c.strokeStyle = mark(0.5); c.stroke(house);
      c.restore();
    };
    plots([leftOf2, above1], 130, 240, -0.1, 560, 620, { area: 2300, least: 15, roads: [7, 5, 5, 0, 0], shade: 0.1, houses: 0.3 });
    plots([rightOf2, above1], 540, 330, 0.49, 620, 820, { area: 950, least: 11, roads: [8, 6, 5, 4, 0], shade: 0.09, houses: 0.5 });
    plots([leftOf2, below1], 90, 1010, -0.19, 520, 1000, { area: 5200, least: 30, roads: [6, 0, 5], shade: 0, strips: true, line: 0.34 });
    plots([rightOf2, below1, above3], 420, 830, 0.3, 520, 520, { area: 1300, least: 12, roads: [7, 5, 5, 0], shade: 0.12, houses: 0.4 });
    plots([rightOf2, below3], 380, 1250, -0.16, 470, 560, { area: 13000, least: 54, roads: [6, 0, 0], shade: 0.22, line: 0.34 });
    // the plot at the foot is left empty
    { c.save(); c.translate(FOOT.x, FOOT.y); c.rotate(-0.16); c.fillStyle = PLATE; c.fillRect(-98, -44, 196, 88); c.strokeStyle = mark(0.34); c.lineWidth = 1; c.strokeRect(-98, -44, 196, 88); c.restore(); }
    // the far bank: its own long plots
    c.fillStyle = PLATE; c.fill(eastBank); plots([eastBank], 640, 1010, 0.28, 330, 1250, { area: 3800, least: 26, roads: [0, 5], shade: 0, strips: true, line: 0.34 });
    // two boundary lines that pay no heed to the plots
    { const p = new Path2D(); curve(p, spline([[-20, 742], [96, 700], [176, 770], [300, 742], [392, 838], [520, 800]], 16), false); curve(p, spline([[640, 78], [520, 150], [470, 300], [520, 430], [660, 470]], 16), false); c.strokeStyle = mark(0.62); c.lineWidth = 1.5; c.setLineDash([14, 4, 2, 4]); c.stroke(p); c.setLineDash([]); }
    // the roads: both sides drawn, the middle taken out again, so they open into each other where they meet
    { const roads = [[m3, 7], [m1, 10], [m2, 10]]; c.lineCap = 'butt'; c.lineJoin = 'round';
      for (const [p, w] of roads) { const q = new Path2D(); straight(q, p); c.strokeStyle = mark(0.66); c.lineWidth = w + 2.6; c.stroke(q); }
      for (const [p, w] of roads) { const q = new Path2D(); straight(q, p); c.strokeStyle = PLATE; c.lineWidth = w; c.stroke(q); } }
    // the river: its banks, and close lines inside that follow them
    { const n = river.length / 2, a = beside(river, wide), b = beside(river, (i) => -wide(i)), q = new Path2D(); straight(q, a); for (let i = n - 1; i >= 0; i--) q.lineTo(b[2 * i], b[2 * i + 1]); q.closePath(); c.fillStyle = PLATE; c.fill(q);
      for (let k = 1; k < 26; k++) for (const s of [1, -1]) { const p = beside(river, (i) => s * (wide(i) - k * 5.2)); let run = null; const path = ink(k % 4 === 0 ? 0.46 : 0.28, 1); for (let i = 0; i < n; i++) { if (wide(i) - k * 5.2 > 0.5) { (run || (run = [])).push(p[2 * i], p[2 * i + 1]); } else if (run) { if (run.length > 6) curve(path, run, false); run = null; } } if (run && run.length > 6) curve(path, run, false); }
      curve(ink(0.8, 1.8), a, false); curve(ink(0.8, 1.8), b, false); }
    // a faint survey grid with crosses, and a ring road round the rings
    { const p = ink(0.5, 1.1); const dry = (x, y) => { if (ringD(x, y) < 40) return false; for (let i = 0; i < river.length; i += 2) if (Math.hypot(x - river[i], y - river[i + 1]) < wide(i / 2) + 10) return false; return true; }; for (let x = 104; x < TW; x += 196) for (let y = 86; y < TH - 150; y += 196) if (dry(x, y)) { p.moveTo(x - 6, y); p.lineTo(x + 6, y); p.moveTo(x, y - 6); p.lineTo(x, y + 6); } }
    clearRings(c, 27); lay(ink(0.66, 1.3), ringLines(27)); lay(ink(0.66, 1.3), ringLines(18)); lay(ink(0.34, 1), ringLines(9));
    ink.done();
  } },
];
export const BACKS = [...PATTERNS, ...DESIGNS];
