// Bits (round 38 i; the owner, of line, solid and code: "neither". For music a record, for the recorder the moving lines, the
// calculator the equation, the compass the circle and needle, notes the pen, maps the map, arcade as it is, health a heart thicker
// than the line one, Icons cycling smoothly between pictures, settings a gear, the browser the globe, community three new ideas.)
//
// Every picture is drawn once, in shapes on a square of 24, and set in square pixels three ways:
//   bold   on 24 × 24, a line two pixels wide: a body is its outline, a line is two pixels
//   tone   bold's outline, the body filled with a half tone (every other pixel); small parts solid, details cut white where ink
//          would not read on the tone
//   chunk  on 16 × 16, a body solid, its details cut out of it, a line one (big) pixel
// and each is a film (frame 0 the picture at rest) that plays now and then and hops when touched (interactions.bitIcons, .playIcons.hop).
// A body's outline is found on the pixels (every pixel of the body within two of its edge), so it is as wide on a curve as on a straight.
//
//   import { bitFilm, BIT_SETS, BIT_NAMES } from './bits.js'
//   bitFilm('music', 'bold') → { w, h, x0, y0, touch, idle: { fps, frames }, tap, fidget } | null   (as blockFilm)
//   bitFrames('music', 'bold') → { fps, frames }   (rows of '#' and '.', 24 or 16 square)
import { INTERACTIONS } from '../../os/interactions.js';
import { hopFilm } from './blocks.js';

export const BIT_SETS = ['bold', 'tone', 'chunk'];
const SET = { bold: { n: 24, w: 2 }, tone: { n: 24, w: 2 }, chunk: { n: 16, w: 1 } };
const TAU = Math.PI * 2, rad = (d) => (d * Math.PI) / 180;

// ---------- shapes, in units of the square of 24: a body is a signed distance (below 0 inside), a line an unsigned one
const circ = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
const box = (x0, y0, x1, y1, r = 0) => (x, y) => { const hx = (x1 - x0) / 2 - r, hy = (y1 - y0) / 2 - r, qx = Math.abs(x - (x0 + x1) / 2) - hx, qy = Math.abs(y - (y0 + y1) / 2) - hy; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
const seg = (ax, ay, bx, by) => (x, y) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, h = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - dx * h, py - dy * h); };
const poly = (P) => (x, y) => { let d = Infinity, s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j];
  d = Math.min(d, seg(xi, yi, xj, yj)(x, y)); if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = -s; } return s * d; };
const ring = (cx, cy, r) => (x, y) => Math.abs(Math.hypot(x - cx, y - cy) - r);
// an arc, from angle a0 to a1 (radians, clockwise from three o'clock, as on the screen)
const arc = (cx, cy, r, a0, a1) => { const span = ((a1 - a0) % TAU + TAU) % TAU, e0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], e1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
  return (x, y) => { const t = ((Math.atan2(y - cy, x - cx) - a0) % TAU + TAU) % TAU; return t <= span ? Math.abs(Math.hypot(x - cx, y - cy) - r) : Math.min(Math.hypot(x - e0[0], y - e0[1]), Math.hypot(x - e1[0], y - e1[1])); }; };
const ellipseLine = (cx, cy, rx, ry) => { rx = Math.max(rx, 0.05); return (x, y) => { const X = (x - cx) / rx, Y = (y - cy) / ry, f = X * X + Y * Y - 1; return Math.abs(f) / Math.max(1e-6, Math.hypot((2 * X) / rx, (2 * Y) / ry)); }; };
const U = (...d) => (x, y) => Math.min(...d.map((f) => f(x, y)));
const I = (...d) => (x, y) => Math.max(...d.map((f) => f(x, y)));
const minus = (a, b) => (x, y) => Math.max(a(x, y), -b(x, y));
const grow = (d, k) => (x, y) => d(x, y) - k;
// the heart (Inigo Quilez's), its point at (cx, tip), s wide in units of 1.2
const heart = (cx, tip, s) => (x, y) => { let px = Math.abs(x - cx) / s; const py = (tip - y) / s, d2 = (a, b) => a * a + b * b;
  if (py + px > 1) return (Math.sqrt(d2(px - 0.25, py - 0.75)) - Math.SQRT2 / 4) * s;
  return Math.sqrt(Math.min(d2(px, py - 1), d2(px - 0.5 * Math.max(px + py, 0), py - 0.5 * Math.max(px + py, 0)))) * Math.sign(px - py) * s; };
const inside = (test) => (x, y) => (test(x, y) ? -1 : 1);
const smin = (a, b, k) => (x, y) => { const A = a(x, y), B = b(x, y), h = Math.max(0, Math.min(1, 0.5 + (0.5 * (B - A)) / k)); return B + (A - B) * h - k * h * (1 - h); };

// ---------- the painter: shapes onto the pixels of one set
function painter(set) {
  const { n, w } = SET[set], u = 24 / n, K = 4, a = new Uint8Array(n * n);
  let tf = (x, y) => [x, y];
  const cover = (test) => { const m = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let c = 0;
      for (let sy = 0; sy < K; sy++) for (let sx = 0; sx < K; sx++) { const [x, y] = tf((i + (sx + 0.5) / K) * u, (j + (sy + 0.5) / K) * u); if (test(x, y)) c++; }
      m[j * n + i] = c * 2 >= K * K ? 1 : 0; }
    return m; };
  // the pixels of a body within `r` of its edge (off the square counts as outside)
  const edge = (m, r) => { const e = new Uint8Array(n * n), r2 = r === 1 ? 2 : r * r, R = Math.ceil(r);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (!m[j * n + i]) continue;
      out: for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > r2) continue; const X = i + dx, Y = j + dy; if (X < 0 || Y < 0 || X >= n || Y >= n || !m[Y * n + X]) { e[j * n + i] = 1; break out; } } }
    return e; };
  const put = (m, v) => { for (let k = 0; k < n * n; k++) if (m[k]) a[k] = typeof v === 'function' ? v(k % n, (k / n) | 0, a[k]) : v; };
  const checker = (i, j) => ((i + j) & 1) === 0 ? 1 : 0;
  const P = {
    set, n, u, w, bold: set === 'bold', tone: set === 'tone', chunk: set === 'chunk', lw: w * u,
    // draw inside a move: { dx, dy, rot (degrees), s | sx, sy, ox, oy (the centre of the turn and scale) }
    with(t, fn) { const o = tf, { dx = 0, dy = 0, rot = 0, s = 1, sx = s, sy = s, ox = 12, oy = 12 } = t, c = Math.cos(rad(-rot)), sn = Math.sin(rad(-rot));
      tf = (x, y) => { const [X0, Y0] = o(x, y), X = X0 - dx - ox, Y = Y0 - dy - oy; return [(X * c - Y * sn) / sx + ox, (X * sn + Y * c) / sy + oy]; }; fn(); tf = o; return P; },
    fill(d, v = 1) { put(cover((x, y) => d(x, y) <= 0), v); return P; },
    clear(d) { return P.fill(d, 0); },
    // a line `wc` pixels wide (of this set)
    line(dist, wc = w, v = 1) { put(cover((x, y) => dist(x, y) <= (wc * u) / 2), v); return P; },
    // every other pixel; `under` keeps what is drawn
    dither(d, under = false) { put(cover((x, y) => d(x, y) <= 0), (i, j, was) => (under && was ? was : checker(i, j))); return P; },
    // a body, per set: 'line' (its outline; inside cleared), 'dither' (outline and half tone), 'solid', 'clear'
    body(d, o = {}) { const mode = o[set] ?? { bold: 'line', tone: 'dither', chunk: 'solid' }[set], m = cover((x, y) => d(x, y) <= 0);
      if (mode === 'solid' || mode === 'clear') { put(m, mode === 'solid' ? 1 : 0); return P; }
      const e = edge(m, o.w ?? w); put(m, (i, j) => (e[j * n + i] ? 1 : mode === 'dither' ? checker(i, j) : 0)); return P; },
    // a detail line: ink in bold and tone, cut out in chunk (per set: 'ink', 'clear'); halo clears round it first
    detail(dist, o = {}) { const mode = o[set] ?? { bold: 'ink', tone: 'ink', chunk: 'clear' }[set], wc = o.w ?? (set === 'chunk' ? 1 : w);
      if (o.halo && mode === 'ink') P.line(dist, wc + 2 * o.halo, 0);
      return P.line(dist, wc, mode === 'ink' ? 1 : 0); },
    px(i, j, v = 1) { if (i >= 0 && j >= 0 && i < n && j < n) a[j * n + i] = v; return P; },
    // a coordinate on which a line of this set lies whole (bold: whole units, chunk: the middle of a big pixel)
    snap(v) { return set === 'chunk' ? (Math.round(v / u - 0.5) + 0.5) * u : Math.round(v); },
    rows() { const out = []; for (let j = 0; j < n; j++) { let r = ''; for (let i = 0; i < n; i++) r += a[j * n + i] ? '#' : '.'; out.push(r); } return out; },
  };
  return P;
}
// a bar along an axis, the width of a line of this set
const hbar = (P, x0, x1, y, k = 1) => box(x0, y - (P.lw * k) / 2, x1, y + (P.lw * k) / 2);
const vbar = (P, x, y0, y1, k = 1) => box(x - (P.lw * k) / 2, y0, x + (P.lw * k) / 2, y1);
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- the pictures: draw(P, frame, frames)
const PICS = {
  // a record that turns: the rim, the label with its hole, a shine going round
  music(P, f, N) {
    const turn = rad(-60) + (f / N) * TAU * 2;
    P.body(circ(12, 12, 10.5), { bold: 'line', tone: 'dither', chunk: 'solid' });
    if (P.chunk) P.detail(ring(12, 12, 5.6));
    P.fill(circ(12, 12, P.chunk ? 4.4 : 3.6)).clear(circ(12, 12, P.chunk ? 1.5 : 1));
    P.detail(arc(12, 12, P.chunk ? 8.2 : 6.6, turn, turn + rad(70)), { tone: 'clear' });
  },
  // the moving lines: bars that rise and fall in a wave going across; tone keeps each one's last peak in half tone
  recorder(P, f, N) {
    const n = P.chunk ? 5 : 7, bw = P.chunk ? 3 : 2, pitch = P.chunk ? 4.5 : 3, x0 = 12 - ((n - 1) * pitch) / 2, step = P.chunk ? 1.5 : 1;
    const h = (k, g) => { const x = (k - (n - 1) / 2) / ((n - 1) / 2), t = g / N, env = 1 - 0.5 * x * x;
      const lv = 0.55 + 0.3 * Math.sin(TAU * 2 * t - k * 1.1) + 0.15 * Math.sin(TAU * 3 * t + k * 2.3);
      return Math.max(step, Math.round(((1 + 8.5 * env * lv) / step)) * step); };
    for (let k = 0; k < n; k++) { const x = x0 + k * pitch, H = h(k, f);
      if (P.tone) { let peak = H; for (let b = 1; b <= 4; b++) peak = Math.max(peak, h(k, (f - b + N) % N) - b * 1.2); peak = Math.round(peak);
        if (peak > H) P.dither(box(x - bw / 2, 12 - peak, x + bw / 2, 12 + peak)); }
      P.fill(box(x - bw / 2, 12 - H, x + bw / 2, 12 + H)); }
  },
  // the equation: plus, minus, times, equals; one by one each is pressed (its key comes up behind it)
  calculator(P, f) {
    const c = P.chunk ? [6.75, 17.25] : [7, 17], L = P.chunk ? 3.75 : 4, kh = P.chunk ? 5.25 : 5, pressed = f === 0 ? -1 : Math.floor((f - 1) / 3);
    const sign = (k, cx, cy) => { const d = P.lw / 2, e = P.chunk ? 1.5 : 2;
      if (k === 0) return U(hbar(P, cx - L, cx + L, cy), vbar(P, cx, cy - L, cy + L));
      if (k === 1) return hbar(P, cx - L, cx + L, cy);
      if (k === 2) { const l = L * 0.78, s1 = seg(cx - l, cy - l, cx + l, cy + l), s2 = seg(cx - l, cy + l, cx + l, cy - l); return (x, y) => Math.min(s1(x, y), s2(x, y)) - d; }
      return U(hbar(P, cx - L, cx + L, cy - e), hbar(P, cx - L, cx + L, cy + e)); };
    [[0, c[0], c[0]], [1, c[1], c[0]], [2, c[0], c[1]], [3, c[1], c[1]]].forEach(([k, cx, cy]) => {
      if (k === pressed) { const key = box(cx - kh, cy - kh, cx + kh, cy + kh, P.chunk ? 0 : 1.5);
        if (P.tone) P.dither(key).clear(grow(sign(k, cx, cy), 1)).fill(sign(k, cx, cy)); else P.fill(key).clear(sign(k, cx, cy)); }
      else P.fill(sign(k, cx, cy)); });
  },
  // the circle and the needle: it is knocked, swings and settles to the north-east; its north half solid
  compass(P, f, N) {
    const [A, keep, rest] = INTERACTIONS.bitIcons.needle, half = 3.4, k = f === 0 ? Infinity : (f - 1) / half;
    const deg = rest + (k === Infinity ? 0 : A * Math.pow(keep, k) * Math.cos(Math.PI * k));
    const t = rad(deg), ux = Math.sin(t), uy = -Math.cos(t), vx = -uy, vy = ux, L = P.chunk ? 7.4 : 7.4, W = P.chunk ? 3.4 : 2.8;
    P.body(circ(12, 12, 10.5), { chunk: 'line', tone: 'line', w: 2 });
    P.fill(vbar(P, 12, 3, P.chunk ? 6 : 5.5));
    const north = poly([[12 + ux * L, 12 + uy * L], [12 + vx * W, 12 + vy * W], [12 - vx * W, 12 - vy * W]]), south = poly([[12 - ux * L, 12 - uy * L], [12 + vx * W, 12 + vy * W], [12 - vx * W, 12 - vy * W]]);
    P.body(south, { bold: 'line', tone: 'dither', chunk: 'line', w: 1 }).fill(north);
  },
  // the pen, writing: it writes on along the line, lifts, goes back and writes again
  notes(P, f, N) {
    const at = (g) => { if (g === 0) return { tx: 7.5, lift: 0, from: 2 };
      if (g <= 5) return { tx: lerp(7.5, 10, g / 5), lift: 0, from: 2 };
      if (g <= 8) return { tx: lerp(10, 4.5, (g - 5) / 3), lift: g === 8 ? 1 : 2.5, from: g === 8 ? 99 : 2 };
      return { tx: lerp(4.5, 7.5, (g - 8) / (N - 8)), lift: 0, from: 2 }; };
    const { tx, lift, from } = at(f), ty = 20.5, ux = Math.SQRT1_2, uy = -Math.SQRT1_2, vx = Math.SQRT1_2, vy = Math.SQRT1_2;
    const pt = (A, B) => [tx + ux * A + vx * B, ty - lift + uy * A + vy * B], hw = P.chunk ? 3.2 : 3, len = 17, nib = 5;
    if (from < tx - 0.5) { const wav = (x, y) => { let d = Infinity; for (let s = from; s <= tx - 0.4; s += 0.25) d = Math.min(d, Math.hypot(x - s, y - (ty + 0.4 + 0.9 * Math.sin(s * 1.3)))); return d; };
      P.line(wav, 1); }
    const pen = U(poly([pt(0, 0), pt(nib, -hw), pt(nib, hw)]), poly([pt(nib, -hw), pt(len, -hw), pt(len, hw), pt(nib, hw)]));
    P.clear(grow(pen, P.chunk ? 0 : 1)).body(pen, { tone: 'dither' });
    if (!P.chunk) P.fill(poly([pt(0, 0), pt(2.6, -1.6), pt(2.6, 1.6)])).detail(seg(...pt(nib, -hw), ...pt(nib, hw)), { w: 2 });
    else P.detail(seg(...pt(nib + 0.6, -hw), ...pt(nib + 0.6, hw)));
  },
  // the map, folded in three, its middle panel in shade; a pin hops from panel to panel
  maps(P, f, N) {
    const T = [[3, 6], [9, 4.5], [15, 6], [21, 4.5]], B = [[21, 18.5], [15, 20], [9, 18.5], [3, 20]], M = poly([...T, ...B]);
    P.body(M, { tone: 'line', chunk: 'line', w: P.chunk ? 1 : 2 });
    if (P.tone) P.dither(poly([[10, 7], [14, 8], [14, 18], [10, 16.5]]));
    P.detail(seg(9, 4.5, 9, 18.5), { w: P.chunk ? 1 : 2, chunk: 'ink' }).detail(seg(15, 6, 15, 20), { w: P.chunk ? 1 : 2, chunk: 'ink' });
    // where the pin stands (its point), and how high it is in a hop
    const spots = [[6, 16.5], [12, 14.5], [18, 17]], per = N / 3, k = f === 0 ? 1 : Math.floor((f - 1) / per + 1) % 3, g = f === 0 ? per : (f - 1) % per;
    const from = spots[(k + 2) % 3], to = spots[k], t = Math.min(1, g / (per - 2)), x = lerp(from[0], to[0], t), y = lerp(from[1], to[1], t) - Math.sin(t * Math.PI) * 4;
    const pin = U(circ(x, y - 4.6, P.chunk ? 2.9 : 2.8), poly([[x - 2.4, y - 3.6], [x + 2.4, y - 3.6], [x, y + 0.4]]));
    P.clear(grow(pin, P.chunk ? 1.5 : 1)).fill(pin).clear(circ(x, y - 4.8, P.chunk ? 1.2 : 1));
  },
  // the joystick, as it was; the stick rocks
  arcade(P, f) {
    const tilt = [0, -2, -3.4, -3.4, -2, 0, 2, 3.4, 3.4, 2, 0, 0][f] || 0, top = [12 + tilt, 8.2];
    P.body(box(3, 14.5, 21, 21, 2));
    P.line(seg(12, 15, top[0], top[1]), P.chunk ? 1 : 2);
    P.body(circ(top[0], top[1] - 1.8, P.chunk ? 3.8 : 3.6), { bold: 'line', tone: 'solid', chunk: 'solid' });
  },
  // the heart, a line twice as heavy; it beats
  health(P, f) {
    const s = INTERACTIONS.bitIcons.heart[f] ?? 1;
    P.with({ s, ox: 12, oy: 12 }, () => { P.body(heart(12, 20.8, 15.6)); if (P.tone) P.clear(circ(7.6, 8.4, 1.3)); });
  },
  // Icons: a picture of big pixels that turns, pixel by pixel in a sweep, into the next: a heart, a face, a spark, a house
  pixels(P, f) {
    const { hold, turn } = INTERACTIONS.bitIcons.pixels, per = hold + turn, k = Math.floor(f / per) % PIX.length, g = f % per;
    const A = PIX[k], B = PIX[(k + 1) % PIX.length], cell = P.chunk ? 2 : 3, pitch = P.chunk ? 2 : 3, o = P.chunk ? 1 : 2, sz = P.chunk ? 2 : 2;
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
      const a = A[j][i] === '#', b = B[j][i] === '#', lag = Math.round(((i + j) / 12) * (turn - 1)), t = g - hold - lag;
      // 0: as A; 1: half way (a single pixel); 2: as B
      const st = g < hold || t < 0 ? 0 : t === 0 ? 1 : 2, on = st === 0 ? a : st === 2 ? b : a !== b ? 'half' : a;
      const X = o + i * pitch, Y = o + j * pitch;
      if (on === true) { for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) P.px(X + x, Y + y); }
      else if (on === 'half') { P.px(X, Y); if (P.tone || P.chunk) P.px(X + 1, Y + 1); }
    }
  },
  community(P, f, N) { COMMUNITY[COMMUNITY_FOR[P.set]](P, f, N); },
  // the gear, turning a tooth's width
  settings(P, f, N) {
    const teeth = 8, phi = (f / N) * (TAU / teeth), R = 10.6, root = P.chunk ? 7.6 : 7.8, half = P.chunk ? 1.7 : 1.9;
    const gear = inside((x, y) => { const r = Math.hypot(x - 12, y - 12); if (r <= root) return true; if (r > R) return false;
      const a = Math.atan2(y - 12, x - 12) - phi, m = ((a % (TAU / teeth)) + TAU / teeth) % (TAU / teeth), off = Math.min(m, TAU / teeth - m); return off * r <= half + (R - r) * 0.18; });
    P.body(minus(gear, circ(12, 12, P.chunk ? 3 : 3.2)));
  },
  // the globe, turning: its meridians open and close; in tone its far side is in shade
  browser(P, f, N) {
    const phi = rad(30) + (f / N) * (Math.PI / 2), R = 10.5, inner = circ(12, 12, R - (P.chunk ? 1.6 : 2.2)), o = { w: P.chunk ? 1 : 2, tone: 'ink' };
    P.body(circ(12, 12, R), { tone: 'line' });
    const clip = (d) => (x, y) => (inner(x, y) <= 0 ? d(x, y) : 99);
    P.detail(clip((x, y) => Math.abs(y - 12)), o);
    for (const p of [phi, phi + Math.PI / 2]) P.detail(clip(ellipseLine(12, 12, R * Math.abs(Math.sin(p)), R)), o);
    if (P.tone) P.dither(I(circ(12, 12, R - 2), (x, y) => 15.5 - x + (y - 12) * 0.25), true);
  },
  // the bag; something drops into it
  store(P, f) {
    const drop = [null, -7, -3, 2, 7][f];
    if (drop != null) P.fill(box(9.5, drop, 14.5, drop + 5));
    const sq = f >= 5 && f <= 6 ? 0.94 : 1;
    P.with({ sy: sq, oy: 21 }, () => { P.body(box(4, 9.5, 20, 21, 1.5)); P.line(arc(12, 9.5, 4, Math.PI, TAU), P.chunk ? 1 : 2); });
  },
  // the pawn; it rocks on its foot
  chess(P, f) {
    const rot = [0, -6, -10, -6, 0, 6, 10, 6, 0, 0, 0, 0][f] || 0;
    P.with({ rot, ox: 12, oy: 21 }, () => P.body(U(circ(12, 6.5, 3.4), box(8, 10.5, 16, 12.5, 0.8), poly([[9.8, 12], [14.2, 12], [16.4, 17.5], [7.6, 17.5]]), box(5.5, 17, 18.5, 21, 1.2))));
  },
  // two spheres of a kind roll together, touch and meld into one larger (the game's rule); the film ends on the pair again
  meld(P, f, N) {
    const K = [[0, 0], [-1.6, 0], [-1, 0], [0, 0], [0.8, 0.25], [1.6, 0.55], [2.6, 0.8], [3.6, 1], [4.2, 1], [4.6, 1]], q = K[f] || (f < N - 4 ? [4.6, 1] : [0, 0]);
    const [pull, m] = q, r = 5.4, gap = 5.2 - pull, R = lerp(r, 7.4, m), pop = f === N - 6 || f === N - 5 ? 0.6 : 0;
    const two = U(circ(12 - gap, 12.5, r), circ(12 + gap, 12.5, r)), blend = m < 1 ? smin(circ(12 - gap, 12.5, r * (1 - m * 0.3)), circ(12 + gap, 12.5, r * (1 - m * 0.3)), 2 + m * 6) : circ(12, 12, R + pop);
    P.body(m > 0 ? (m < 1 ? U(blend, circ(12, 12.2, R * m)) : blend) : two);
    if (P.tone && m < 1) P.clear(circ(12 - gap - 2, 10.2, 1.1));
  },
  // the sun behind a drifting cloud; its rays turn now and then
  weather(P, f, N) {
    const dx = Math.sin((f / N) * TAU) * 2.4, rot = Math.floor(f / 4) % 2 ? 22.5 : 0, sx = 16, sy = 7.5, d = P.chunk ? 0.75 : 1;
    for (let k = 0; k < 8; k++) { const a = rad(rot + k * 45), x = sx + Math.cos(a) * 6.2, y = sy + Math.sin(a) * 6.2; P.fill(box(x - d, y - d, x + d, y + d)); }
    P.body(circ(sx, sy, 3.9), { bold: 'line', tone: 'solid', chunk: 'solid' });
    const cloud = U(circ(7.5 + dx, 17.3, 3.4), circ(11.5 + dx, 15.4, 4.4), circ(15.8 + dx, 17.8, 3.2), box(4.5 + dx, 17, 18.5 + dx, 21.3, 1.4));
    P.clear(grow(cloud, P.chunk ? 1.5 : 1)).body(cloud);
  },
  // the camera; it takes a picture: the lens closes and opens, the flash blinks
  camera(P, f) {
    const ap = [2, 1.2, 0.4, 0, 0.4, 1.2, 2, 2, 2, 2, 2, 2][f] ?? 2, flash = f >= 2 && f <= 3;
    P.body(U(box(2, 7, 22, 21, 2), box(8, 4, 15.5, 8.5, 1)));
    if (P.chunk) { P.clear(circ(12, 14, 5.2)).fill(circ(12, 14, 3.6)); if (ap > 0.2) P.clear(circ(12, 14, ap * 0.8)); }
    else { P.clear(circ(12, 14, 5.6)).body(circ(12, 14, 4.8), { bold: 'line', tone: 'line', w: 2 }); if (ap > 0.2) P.fill(circ(12, 14, ap)); }
    const fl = box(17, 9.5, 19.5, 12);
    if (P.bold) P.body(fl, { bold: flash ? 'solid' : 'line', w: 1 }); else P.fill(fl, flash ? 0 : 1);
  },
  // the clock; the minute hand goes round once
  clock(P, f, N) {
    const m = rad((f / N) * 360), h = rad(90);
    P.body(circ(12, 12, 10.5), { tone: 'line' });
    if (P.tone) P.dither(I(circ(12, 12, 8.5), (x, y) => 6.5 - Math.hypot(x - 12, y - 12)));
    const hand = (a, L) => seg(12, 12, 12 + Math.sin(a) * L, 12 - Math.cos(a) * L), o = { tone: 'ink' };
    P.detail(hand(h, P.chunk ? 4.5 : 4.6), o).detail(hand(m, P.chunk ? 6.8 : 7), o);
    if (!P.chunk) P.fill(vbar(P, 12, 3, 4.5));
  },
  // the speech bubble; someone is typing
  messages(P, f) {
    const bub = U(box(2, 4, 22, 16.5, 3), poly([[5, 15], [11, 15], [4.5, 21]]));
    if (P.tone) P.with({ dx: 1.6, dy: 1.6 }, () => P.dither(bub));
    P.body(bub, { tone: 'line' });
    [7, 12, 17].forEach((x, k) => { const up = f >= k * 3 + 1 && f <= k * 3 + 2 ? (P.chunk ? 1.5 : 1) : 0, r = P.chunk ? 1.5 : 1, y = 10.5 - up;
      const dot = box(x - r, y - r, x + r, y + r); if (P.chunk) P.clear(dot); else P.fill(dot); });
  },
  // the month: two rings, the head, six days; today moves on, a day at a time
  calendar(P, f) {
    P.body(box(3, 5, 21, 21, 1), { tone: 'line' });
    P.detail(hbar(P, 3, 21, 10, 1), { w: P.chunk ? 1 : 2 });
    if (P.tone) P.dither(box(5, 7, 19, 9));
    for (const x of P.chunk ? [7.5, 16.5] : [8, 16]) P.fill(vbar(P, x, 2.5, 7.5, P.chunk ? 1 : 1));
    // days on single pixels (bold, tone: four by two; chunk: four by two of its own grid); today a block round its day
    const today = [5, 5, 6, 7, 0, 1, 2, 3][f] ?? 5, cell = P.u, xs = P.chunk ? [4, 6, 9, 11] : [7, 10, 13, 16], ys = P.chunk ? [9, 11] : [13, 16];
    ys.forEach((j, r) => xs.forEach((i, c) => { const k = r * 4 + c, x = (i + 0.5) * cell, y = (j + 0.5) * cell, sq = (q) => box(x - q * cell, y - q * cell, x + q * cell, y + q * cell);
      if (P.chunk) { if (k !== today) P.clear(sq(0.5)); } else P.fill(sq(k === today ? 1.5 : 0.5)); }));
  },
  // the die, thrown: it turns, shows another face, and again
  dice(P, f) {
    const SEQ = [[5, 0], [5, 30], [5, 60], [2, 0], [2, 0], [2, 30], [2, 60], [6, 0], [6, 0], [6, 30], [6, 60], [3, 0], [3, 0], [3, 30], [3, 60], [5, 0], [5, 0], [5, 0]];
    const [face, rot] = SEQ[f] ?? [5, 0], lift = rot ? -1.5 : 0, o = P.chunk ? 4.5 : 4, r = P.tone ? 1.5 : P.chunk ? 1.5 : 1, c = P.tone ? 11.5 : 12;
    const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[face];
    P.with({ rot, dy: lift }, () => { if (P.tone) P.dither(box(5.5, 5.5, 21.5, 21.5, 2.6)); P.body(box(3.5, 3.5, 19.5, 19.5, 2.6), { tone: 'line' });
      for (const [i, j] of PIPS) { const pip = box(c + i * o - r, c + j * o - r, c + i * o + r, c + j * o + r); if (P.chunk) P.clear(pip); else P.fill(pip); } });
  },
  // the plant in its pot: it grows from the soil, its leaves open as the stem passes them, and at the top it flowers
  missions(P, f, N) {
    const g = f === 0 ? 1 : Math.min(1, (f - 1) / 22), top = lerp(15, 5, Math.min(1, g / 0.82)), leaf = (at) => Math.max(0, Math.min(1, (15 - top - (15 - at)) / 2.6));
    P.body(U(poly([[6.5, 16.5], [17.5, 16.5], [16, 22], [8, 22]]), box(5, 14.5, 19, 17.5, 0.6)), { tone: 'dither' });
    if (top < 14.5) P.fill(vbar(P, 12, top, 14.5));
    const lw = P.chunk ? [4, 2.2] : [3.4, 1.6], lf = (cx, cy, s, rot) => { if (s <= 0.05) return; P.with({ rot, ox: cx, oy: cy, s }, () => P.fill((x, y) => Math.hypot((x - cx) / lw[0], (y - cy) / lw[1]) - 1)); };
    lf(12 + 3.4 * leaf(10.5), 10.5 - 1.4 * leaf(10.5), leaf(10.5), -28);
    lf(12 - 3.4 * leaf(7.5), 7.5 - 1.4 * leaf(7.5), leaf(7.5), 28);
    const bloom = f === 0 ? 2 : g >= 1 ? 2 : g > 0.88 ? 1 : 0;
    if (bloom === 1) P.fill(circ(12, 4.6, 1.6));
    if (bloom === 2) P.fill(circ(12, 4, 2.6)).clear(circ(12, 4, 0.9));
  },
};
const PIX = [
  ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'],
  ['.......', '.#...#.', '.#...#.', '.......', '#.....#', '.#...#.', '..###..'],
  ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'],
  ['...#...', '..###..', '.#####.', '#######', '.##.##.', '.##.##.', '.##.##.'],
];

// ---------- community: three ideas
const person = (cx, cy, s = 1) => U(circ(cx, cy - 4 * s, 2.7 * s), I(circ(cx, cy + 5.5 * s, 5.6 * s), (x, y) => y - (cy + 5 * s)));
const COMMUNITY = {
  // a chain of three, hand in hand (as cut from folded paper); one after another they jump
  chain(P, f) {
    const xs = [4.5, 12, 19.5], up = (k) => { const t = f - 1 - k * 3; return f === 0 ? 0 : t === 0 || t === 3 ? 1.5 : t === 1 || t === 2 ? 3 : 0; };
    const hand = xs.map((x, k) => [x, 12.5 - up(k)]);
    P.line((x, y) => Math.min(seg(0.5, 12.5, ...hand[0])(x, y), seg(...hand[0], ...hand[1])(x, y), seg(...hand[1], ...hand[2])(x, y), seg(...hand[2], 23.5, 12.5)(x, y)), P.chunk ? 1 : 2);
    xs.forEach((x, k) => { const y = -up(k);
      P.fill(circ(x, 7 + y, P.chunk ? 2.5 : 2.4)).fill(poly([[x - 1.6, 10.5 + y], [x + 1.6, 10.5 + y], [x + 3.4, 17.5 + y], [x - 3.4, 17.5 + y]]));
      P.fill(vbar(P, x - 1.4, 17 + y, 21 + y)).fill(vbar(P, x + 1.4, 17 + y, 21 + y)); });
  },
  // three, one in front of two; they nod in turn as they talk
  stack(P, f) {
    const nod = (k) => (f >= 1 + k * 4 && f <= 2 + k * 4 ? 1 : 0), k = P.chunk ? 1.1 : 1;
    const bust = (cx, cy, s) => [circ(cx, cy - 4 * s, 2.7 * s), I(circ(cx, cy + 5.5 * s, 5.6 * s), (x, y) => y - (cy + 5 * s), (x, y) => cy - 0.6 * s - y)];
    for (const [cx, k2] of [[5.5, 0], [18.5, 2]]) { const [head, body] = bust(cx, 10.5 + nod(k2), 0.95 * k); P.fill(head).body(body, { bold: 'solid', tone: 'dither', chunk: 'solid', w: 1 }); }
    const [head, body] = bust(12, 13.5 + nod(1), 1.08 * k), front = U(head, body);
    P.clear(grow(front, P.chunk ? 1.5 : 1.2)).fill(front);
  },
  // two houses, neighbours; their windows light up and go dark in turn
  houses(P, f) {
    const H = P.chunk ? [[1.5, 10.5, 11, 6], [13.5, 22.5, 13, 8.5]] : [[1.5, 11.5, 11, 6], [12.5, 22.5, 13, 8]], step = f === 0 ? 0 : Math.floor((f - 1) / 3) % 4, lit = [[1, 0], [1, 1], [0, 1], [0, 0]][step];
    H.forEach(([x0, x1, eave, peak], k) => { const cx = (x0 + x1) / 2;
      P.body(U(box(x0, eave, x1, 21), poly([[x0 - 0.4, eave + 0.6], [cx, peak], [x1 + 0.4, eave + 0.6]])), { tone: 'dither' });
      const w = P.chunk ? box(cx - 1.5, eave + 2.5, cx + 1.5, eave + 5.5) : box(cx - 1.5, eave + 2.5, cx + 1.5, eave + 5.5);
      if (P.chunk) { if (lit[k]) P.clear(w); else P.clear(box(cx - 1.5, eave + 4, cx + 1.5, eave + 5.5)); }
      else if (lit[k]) { if (P.tone) P.clear(grow(w, 1)); P.fill(w); } else { if (P.tone) P.clear(grow(w, 1)); P.fill(box(cx - 1.5, eave + 4.5, cx + 1.5, eave + 5.5)); } });
  },
};
const COMMUNITY_FOR = { bold: 'chain', tone: 'stack', chunk: 'houses' };
export const COMMUNITY_IDEAS = Object.keys(COMMUNITY);

export const BIT_NAMES = Object.keys(PICS);
export const BIT_ALIAS = { 'notes-pencil': 'notes', 'notes-nib': 'notes', 'notes-caret': 'notes', 'notes-quill': 'notes', globe: 'browser', open: 'missions', build: 'missions' };
const cache = new Map();
// the frames of a picture in a set; `idea` draws community another way
export function bitFrames(name, set, idea) {
  name = BIT_ALIAS[name] || name; if (!SET[set] || !PICS[name]) return null;
  const key = `${set}:${name}:${idea || ''}`; if (cache.has(key)) return cache.get(key);
  const [fps, N] = INTERACTIONS.bitIcons.films[name], draw = idea ? (P, f) => COMMUNITY[idea](P, f, N) : PICS[name];
  const frames = Array.from({ length: N }, (_, f) => { const P = painter(set); draw(P, f, N); return P.rows(); });
  const out = { fps, frames }; cache.set(key, out); return out;
}
const films = new Map();
export function bitFilm(name, set) {
  const fr = bitFrames(name, set); if (!fr) return null;
  const key = `${set}:${BIT_ALIAS[name] || name}`; if (films.has(key)) return films.get(key);
  const out = hopFilm(fr.frames, fr.fps, true, INTERACTIONS.bitIcons.fidget); films.set(key, out); return out;
}
