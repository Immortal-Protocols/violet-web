// The agent's own drawings, taken over from the system's reference (faceplate/os/edge.js, orb.js, interactions.js) so
// that the page shows what the phone shows, not a likeness of it. All of it is drawn in the screen's own measures
// (360 by 800; the caller scales its canvas by two), and all of it has a memory, so it is stepped with the time that
// has passed and then drawn.
//   edge()    two rows of fine dots along the screen's edge in each upper corner. Left is the agent, in the accent;
//             right is you, in ink. A voice travels: a level leaves the corner and runs along the edge, so a syllable
//             is a band of light on its way outward. Listening: the agent's side is lit softly and breathes.
//             Thinking: beads of light run outward along the agent's rows.
//   ring()    the agent as dust on a circle: many small squares, dense on the line and thinning away from it, each on
//             its own slow orbit. A voice enters at the top and runs round both sides; thinking, a comet goes round.
//   opened()  how far the agent's screen is open so many milliseconds after it began (the curve measured on the phone)
//   bump()    the liquid at the right edge: a plateau standing out of the edge with long soft shoulders; the same
//             outline, grown, is what the agent's screen opens through
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// a cubic curve of the kind CSS has (x1, y1, x2, y2), solved for the share of the time that has passed
export const curve = ([x1, y1, x2, y2]) => { const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  return (x) => { x = Math.max(0, Math.min(1, x)); let lo = 0, hi = 1, t = x; for (let i = 0; i < 24; i++) { const fx = ((ax * t + bx) * t + cx) * t; if (Math.abs(fx - x) < 1e-5) break; if (fx < x) lo = t; else hi = t; t = (lo + hi) / 2; } return ((ay * t + by) * t + cy) * t; }; };
// the system's strong ease-out (what appears), a strong in-and-out (what moves from one place to another), and a spring that goes a little past and settles (what is set down)
export const OUT = curve([0.2, 0, 0, 1]), INOUT = curve([0.77, 0, 0.175, 1]), spring = (x, bounce = 0.22) => { x = Math.max(0, x); if (x >= 1.6) return 1; const w = 9.5, z = 1 - bounce * 1.6; return 1 - Math.exp(-z * w * x) * Math.cos(w * Math.sqrt(Math.max(0, 1 - z * z)) * x); };
const MEASURED = [[0, 0.08], [17, 0.19], [33, 0.3], [50, 0.42], [67, 0.52], [83, 0.6], [100, 0.68], [133, 0.79], [167, 0.87], [200, 0.92], [250, 0.962], [300, 0.983], [350, 0.992], [400, 0.996], [483, 1]];
export const opened = (ms) => { if (ms <= 0) return 0; if (ms >= 483) return 1; for (let i = 1; i < MEASURED.length; i++) if (ms <= MEASURED[i][0]) { const [a, x] = MEASURED[i - 1], [b, y] = MEASURED[i]; return x + (y - x) * ((ms - a) / (b - a)); } return 1; };

const RATE = 120, HIST = 256, SPEED = 320, TOP = 104, SIDE = 50;
const ROWS = { rows: 2, pitch: 5, first: 4, gap: 4.6, min: 0.5, max: 1.3 };
const HERE = { bright: 0.94, reach: 0.8, soft: 0.3, breath: 0.045, rows: 3, rowBright: [1, 0.84, 0.68], inner: 0.82, marked: [0.2, 0.14, 0.1], you: { bright: 0.8, reach: 0.8, marked: [0.2, 0.14, 0.1] } };
function memory(up = 30, down = 7) {
  const hist = new Float32Array(HIST); let at = 0, e = 0, acc = 0;
  return { lvl: 0,
    step(dt) { e += (this.lvl - e) * (1 - Math.exp(-dt * (this.lvl > e ? up : down))); acc += dt * RATE; while (acc >= 1) { acc -= 1; at = (at + 1) % HIST; hist[at] = e; } },
    ago(seconds) { const f = Math.min(HIST - 2, Math.max(0, seconds * RATE)), i = f | 0, a = hist[(at - i + HIST) % HIST], b = hist[(at - i - 1 + 2 * HIST) % HIST]; return a + (b - a) * (f - i); },
    clear() { hist.fill(0); e = this.lvl = 0; } };
}
export function edge(radius = 33, width = 360) {
  const R = Math.max(ROWS.first + ROWS.gap * ROWS.rows + 2, radius), ARC = (R * Math.PI) / 4, dots = [];
  for (let row = 0; row < ROWS.rows; row++) { const d = ROWS.first + row * ROWS.gap, r = R - d, half = (r * Math.PI) / 4;
    for (let u = -(SIDE - ARC + half); u <= TOP - ARC + half; u += ROWS.pitch) { const n = Math.round(u / ROWS.pitch) * ROWS.pitch; let x, y, s;
      if (n > half) { x = R + (n - half); y = d; s = ARC + (n - half); } else if (n < -half) { x = d; y = R + (-n - half); s = -(ARC + (-n - half)); } else { const th = Math.PI / 4 + n / r; x = R - Math.cos(th) * r; y = R - Math.sin(th) * r; s = (n / r) * R; }
      const a = Math.abs(s), far = a / (s > 0 ? TOP : SIDE); if (far > 1) continue; dots.push({ a, far, row, x, y, end: Math.min(1, (1 - far) / 0.2) }); } }
  const lit = [new Float32Array(dots.length), new Float32Array(dots.length)], rad = [new Float32Array(dots.length), new Float32Array(dots.length)], side = [memory(), memory()]; let t = 0, phase = 'idle', born = 0, pour = 0, LQ = null; const LIQ_FILM = 4.6, LIQ_AMP = 6;
  return {
    /** idle · listening · thinking · speaking */
    set(ph) { if (ph === phase) return; if (phase === 'idle') { born = 0; for (const L of lit) L.fill(0); for (const Q of side) Q.clear(); } phase = ph; },
    /** the two levels of this moment, 0…1: the agent's voice and yours */
    push(agent, you) { side[0].lvl = Math.max(0, Math.min(1, agent || 0)); side[1].lvl = Math.max(0, Math.min(1, you || 0)); },
    step(dt) { t += dt; born = Math.min(1, born + dt / 0.45); pour = phase === 'idle' ? Math.max(0, pour - dt / 1.4) : Math.min(1, pour + dt / 1.6); const show = phase === 'idle' ? 0 : OUT(born);
      for (let sd = 0; sd < 2; sd++) { const Q = side[sd], thinking = sd === 0 && phase === 'thinking', L = lit[sd]; Q.step(dt);
        for (let i = 0; i < dots.length; i++) { const { a, far, row, end } = dots[i]; let want, glow = 1;
          if (thinking) want = (0.5 + 0.5 * Math.cos(((a - t * 84) / 44 - row * 0.12) * 6.2832)) ** 5 * (1 - far) ** 0.7 * (row ? 0.7 : 1);
          else { const lv = Q.ago(a / SPEED + row * 0.02); want = smooth((lv * 1.3 - far - row * 0.04) / 0.2); glow = 0.62 + 0.38 * Math.min(1, lv * 1.4); }
          if (row < HERE.rows || (sd === 0 && phase === 'speaking')) { const Wd = sd === 0 ? HERE : HERE.you, here = Wd.bright * HERE.rowBright[Math.min(2, row)] * smooth((Wd.reach + HERE.breath * Math.sin(t * 1.25 + sd * 1.6) - far - row * 0.03) / HERE.soft); if (here > want * glow) { want = here; glow = 1; } }
          L[i] += (want - L[i]) * (1 - Math.exp(-dt * (want > L[i] ? 28 : 9)));
          const rest = (sd === 0 ? HERE.marked : HERE.you.marked)[Math.min(2, row)] * (1 - far) ** (0.9 + row * 0.3), level = Math.min(1, rest + L[i] * glow) * end;
          rad[sd][i] = level < 0.04 ? 0 : (ROWS.min + (ROWS.max - ROWS.min) * level) * HERE.inner ** row * (0.35 + 0.65 * show) * Math.min(1, show * 1.5); } } },
    /** g is scaled so that one unit is one of the screen's own pixels */
    /** (round 153) the liquid along the whole edge of the screen (360 by h), as the phone's own design draws the agent: one black shape, poured out of
     * the droplet at the side key (on the right edge at y `cy`) round both ways, as thick as a thin film where nothing is said and swelling where the
     * voice has come to (the voice leaves the droplet and runs outward), in long smooth waves; drained back into the droplet when the agent is done */
    liquid(g, colour = '#000', h = 800, cy = 297.5) { if (pour <= 0.001) return; const w = width, rr = radius + 8;
      if (!LQ) { const pts = [], seg = (x0, y0, x1, y1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 3)); for (let i = 0; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]); }, arc = (cx, cy0, a0) => { for (let i = 0; i < 12; i++) { const a = a0 + (i / 12) * (Math.PI / 2); pts.push([cx + Math.cos(a) * rr, cy0 + Math.sin(a) * rr]); } };
        seg(rr, 0, w - rr, 0); arc(w - rr, rr, -Math.PI / 2); seg(w, rr, w, h - rr); arc(w - rr, h - rr, 0); seg(w - rr, h, rr, h); arc(rr, h - rr, Math.PI / 2); seg(0, h - rr, 0, rr); arc(rr, rr, Math.PI);
        const n = pts.length, P = pts.map(([x, y], i) => { const [xa, ya] = pts[(i - 1 + n) % n], [xb, yb] = pts[(i + 1) % n], dx = xb - xa, dy = yb - ya, l = Math.hypot(dx, dy) || 1; return { x, y, nx: -dy / l, ny: dx / l, s: 0 }; });
        let s = 0; for (let i = 1; i < n; i++) { s += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); P[i].s = s; } const L = s + Math.hypot(P[0].x - P[n - 1].x, P[0].y - P[n - 1].y);
        let k0 = 0, best = 1e9; for (let i = 0; i < n; i++) { const d = Math.hypot(P[i].x - w, P[i].y - cy); if (d < best) { best = d; k0 = i; } } LQ = { P, L, s0: P[k0].s, hg: new Float32Array(n), tmp: new Float32Array(n) }; }
      const { P, L, s0, hg, tmp } = LQ, n = P.length, out = phase !== 'idle', reach = (out ? OUT(pour) : INOUT(pour)) * (L / 2 + 40), think = phase === 'thinking';
      for (let i = 0; i < n; i++) { let d = Math.abs(P[i].s - s0); d = Math.min(d, L - d); const mask = smooth((reach - d) / 46), v = Math.max(side[1].ago(d / 230), side[0].ago(d / 230) * 0.8), wave = 0.5 + 0.5 * Math.sin(d / 52 - t * 2.1), crest = think ? 0.5 + 0.5 * Math.sin(d / 70 - t * 3.4) : 0;
        hg[i] = mask * (LIQ_FILM + LIQ_AMP * Math.min(1, v * 1.25) * (0.45 + 0.55 * wave) + 2.2 * crest * out); }
      for (let pass = 0; pass < 3; pass++) { for (let i = 0; i < n; i++) tmp[i] = (hg[(i - 1 + n) % n] + 2 * hg[i] + hg[(i + 1) % n]) / 4; hg.set(tmp); }
      g.fillStyle = colour; g.beginPath(); for (let i = 0; i < n; i++) { const p = P[i]; if (i) g.lineTo(p.x - p.nx * 3, p.y - p.ny * 3); else g.moveTo(p.x - p.nx * 3, p.y - p.ny * 3); } g.closePath();
      for (let i = n - 1; i >= 0; i--) { const p = P[i]; if (i === n - 1) g.moveTo(p.x + p.nx * hg[i], p.y + p.ny * hg[i]); else g.lineTo(p.x + p.nx * hg[i], p.y + p.ny * hg[i]); } g.closePath(); g.fill('evenodd'); },
    draw(g, ink, accent) { if (phase === 'idle') return; for (let sd = 0; sd < 2; sd++) { g.fillStyle = sd === 0 ? accent : ink; g.beginPath(); for (let i = 0; i < dots.length; i++) { const r = rad[sd][i]; if (r < 0.3) continue; const px = sd === 1 ? width - dots[i].x : dots[i].x; g.moveTo(px + r, dots[i].y); g.arc(px, dots[i].y, r, 0, 6.2832); } g.fill(); } },
  };
}

const TAU = Math.PI * 2, HALF_PI = Math.PI * 0.5, INV_PI = 1 / Math.PI, seeded = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function ring(points = 90) {
  let level = 0, eased = 0, mode = 'idle', spin = 0, acc = 0, t = 0; const HN = 40, hist = new Float32Array(HN); let head = 0;
  const past = (u) => hist[(head - 1 - Math.min(HN - 1, Math.max(0, Math.round(u * (HN - 1)))) + 2 * HN) % HN], rnd = seeded(points * 7 + 3), D = [];
  for (let i = 0; i < points * 3.4; i++) { const stray = rnd() < 0.2, o = stray ? (rnd() < 0.72 ? 1 : -0.7) * (0.07 + rnd() ** 2 * 0.3) : (rnd() + rnd() + rnd() - 1.5) * 0.085;
    D.push({ a: rnd() * TAU, o, s: 0.55 + rnd() ** 2 * 1.3, v: (0.35 + rnd() * 0.9) * (rnd() < 0.85 ? 1 : -0.5), ph: rnd() * TAU, k: 0.35 + rnd() * 0.9, faint: stray ? 0.55 : 1, fall: 1 - Math.min(0.6, Math.abs(o) * 1.6) }); }
  return {
    /** idle · listen · think · speak */
    set(m) { mode = m; }, push(l) { level = Math.max(0, Math.min(1, l)); },
    step(dt) { t += dt; eased += (level - eased) * (1 - Math.exp(-dt * (level > eased ? 20 : 6))); acc += dt; while (acc > 1 / 60) { hist[head] = eased; head = (head + 1) % HN; acc -= 1 / 60; } spin += dt * (mode === 'think' ? 2.2 : mode === 'idle' ? 0.2 : 0.45 + eased * 1.2); },
    /** in a square of `size` about (cx, cy) */
    draw(g, cx, cy, size, colour, alpha = 1, dotScale = 1) { if (alpha < 0.01) return; const think = mode === 'think', idleOff = mode === 'idle' ? -0.1 : 0, R = size * 0.33 * (1 + 0.08 * eased), px = Math.max(0.5, size / 170) * dotScale, comet = t * 4.2, spinHalf = spin * 0.5, t13 = t * 1.3; g.fillStyle = colour;
      for (let i = 0; i < D.length; i++) { const d = D[i], a = d.a + spinHalf * d.v;
        let L = 0, near = 0;
        if (think) { let dd = (((a - comet) % TAU) + TAU) % TAU; if (dd > Math.PI) dd = TAU - dd; near = Math.exp(-dd * dd * 1.6); }
        else { let u = (((a + HALF_PI) % TAU) + TAU) % TAU; if (u > Math.PI) u = TAU - u; L = past(u * INV_PI); }
        const ga = alpha * Math.min(1, (think ? 0.3 + 0.7 * near : 0.55 + 0.45 * L + idleOff) * d.faint * d.fall);
        if (ga < 0.01) continue;
        const c = Math.cos(a), s = Math.sin(a), breath = 0.014 * Math.sin(t13 + d.ph), r = R * (1 + d.o * (1 + 2.4 * L * d.k + 0.5 * eased + 0.8 * near) + 0.18 * L + breath), sz = px * d.s * (0.8 + 0.9 * L + 0.7 * near);
        g.globalAlpha = ga; g.fillRect(cx + c * r - sz * 0.5, cy + s * r - sz * 0.5, sz, sz); }
      g.globalAlpha = 1; },
  };
}

// the liquid's outline on the right edge: `out` how far it stands out, `half` half the height of its flat part about
// `cy`, `shoulder` how long each soft shoulder is. Grown (out to the whole width, half past the whole height) it is the
// whole screen. The path is left open for the caller to fill or to cut by.
export function bump(g, { out, half, shoulder, cy = 297.5, w = 360, h = 800 }) {
  const prof = (d) => { d = Math.max(0, Math.min(1, d)); return 1 - d * d * d * (d * (d * 6 - 15) + 10); }, y0 = Math.max(-2, cy - half - shoulder), y1 = Math.min(h + 2, cy + half + shoulder), n = 64;
  g.beginPath(); g.moveTo(w + 2, y0); for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n, d = (Math.abs(y - cy) - half) / shoulder; g.lineTo(w - out * prof(d), y); } g.lineTo(w + 2, y1); g.closePath();
}
