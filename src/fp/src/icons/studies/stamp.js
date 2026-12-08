// Round 38 n: Stamp, after the hand-cut camp icons (the coffee pot, the tent, the fire, the target). A second, closer reading of
// the reference the Cut study came from. What makes it itself, measured from the picture (taste/cut-stamp):
//   - every part is a solid piece cut with a knife: a curve is 10 to 16 straight cuts, and each cut bows a little (2–3 % of its
//     length), so nothing is ruler-straight or compass-round;
//   - parts never touch: they are kept apart by white cuts 1–3 % of the icon wide, which taper (the pot's legs); a piece that
//     crosses another (the arrow over the target) carries a white rim of its own, so it cuts the piece below;
//   - the edge is printed, not drawn: ink spread rounds every corner by about 0.6 % and the edge wavers by about 0.4 %;
//   - the ink is near-black #100f0e with a grain: white flecks in streaks that run one way per icon (the pot's run down, the
//     tent's across), dense in places and absent in others.
// Pieces are written by hand on 100 × 100. A piece is a list of points, or { o, h } for a piece with holes. `p` ink pieces,
// `w` white cuts laid over them, `o` ink pieces laid over everything with a white rim; `g` the grain's direction.
import { INTERACTIONS } from '../../../os/interactions.js';

const K = () => INTERACTIONS.stampIcons || {};
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rnd = (seed, i) => (hash(seed + ':' + i) % 10000) / 10000;
const r1 = (v) => Math.round(v * 10) / 10;

// a round thing as n straight cuts, its radius a little uneven
export const ngon = (cx, cy, r, n, rot = 0, irr = 0.035, seed = 'n') => Array.from({ length: n }, (_, i) => {
  const a = ((rot + (i + (rnd(seed, i) - 0.5) * 0.25) * 360 / n) - 90) * Math.PI / 180, rr = r * (1 + (rnd(seed, i + 99) - 0.5) * 2 * irr);
  return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
});
export const ring = (cx, cy, r0, r1, n, seed) => ({ o: ngon(cx, cy, r1, n, 0, 0.03, seed + 'o'), h: ngon(cx, cy, r0, n, 7, 0.03, seed + 'h') });
export const band = (cx, cy, r0, r1, a0, a1, n) => { const at = (a, r) => { const t = (a - 90) * Math.PI / 180; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; },
  A = Array.from({ length: n + 1 }, (_, i) => a0 + (a1 - a0) * i / n); return [...A.map((a) => at(a, r1)), ...A.reverse().map((a) => at(a, r0))]; };
export const oval = (cx, cy, rx, ry, n, seed) => ngon(0, 0, 1, n, 0, 0.02, seed).map(([x, y]) => [cx + x * rx, cy + y * ry]);
export const rot = (pts, cx, cy, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
export const mv = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
const flip = (pts) => pts.map(([x, y]) => [100 - x, y]);
export const strip = (x0, y0, x1, y1, w0, w1 = w0) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
  return [[x0 + nx * w0 / 2, y0 + ny * w0 / 2], [x1 + nx * w1 / 2, y1 + ny * w1 / 2], [x1 - nx * w1 / 2, y1 - ny * w1 / 2], [x0 - nx * w0 / 2, y0 - ny * w0 / 2]]; };

// ---------- the pictures
const plus = (cx, cy, s, w, cut) => [ // the bar across whole, the upright cut into two stubs
  mv([[-s, -w / 2], [s, -w / 2 + 0.6], [s - 0.5, w / 2], [-s + 0.4, w / 2 + 0.3]], cx, cy),
  mv([[-w / 2, -s], [w / 2 - 0.2, -s + 0.6], [w / 2, -w / 2 - cut], [-w / 2 + 0.3, -w / 2 - cut]], cx, cy),
  mv([[-w / 2 + 0.2, w / 2 + cut], [w / 2, w / 2 + cut + 0.2], [w / 2 - 0.4, s], [-w / 2, s - 0.5]], cx, cy)];

const gear = (cx, cy, root, tip, teeth, seed) => { const pts = [];
  for (let i = 0; i < teeth; i++) { const a = i * 360 / teeth, j = (rnd(seed, i) - 0.5) * 3, at = (d, r) => { const t = (a + d - 90) * Math.PI / 180; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; };
    pts.push(at(-14, root), at(-9, tip + j), at(9, tip - j * 0.6), at(14, root), at(22.5, root + 0.8)); }
  return pts; };

const dash = (x, y, deg, l = 6, w = 2.6) => rot([[x - l / 2, y - w / 2], [x + l / 2, y - w / 2 + 0.3], [x + l / 2 - 0.3, y + w / 2], [x - l / 2, y + w / 2 - 0.2]], x, y, deg);

export const STAMP = {
  music: { g: 'v', // a record: black, its label a white ring round the middle, one groove catching the light; the arm resting on it
    p: [{ o: ngon(46, 54, 42, 16, 0, 0.03, 'm1'), h: ngon(46, 54, 13.5, 11, 0, 0.03, 'm2') }, { o: ngon(46, 54, 9.5, 9, 0, 0.03, 'm3'), h: ngon(46, 54, 2.4, 6, 0, 0, 'm4') }],
    w: [band(46, 54, 27.5, 30, 205, 330, 6), band(46, 54, 33.5, 35.6, 225, 300, 4)],
    o: [ngon(86, 13, 7, 8, 0, 0.04, 'm5'), [[84.4, 19], [88.4, 19.4], [87.4, 58], [83.2, 58.4]], [[80, 57], [89.2, 59.4], [85.6, 70.4], [76.6, 68]]] },
  recorder: { g: 'v', // the voice, as strips cut to its loudness
    p: [22, 44, 70, 90, 62, 38, 18].map((h, i) => { const x = 7 + i * 12.6, s = (rnd('rec', i) - 0.5) * 3, t = (rnd('rec', i + 9) - 0.5) * 3;
      return [[x + 0.3, 50 - h / 2 + s], [x + 8.4, 50 - h / 2 - s], [x + 8.1, 50 + h / 2 + t], [x - 0.2, 50 + h / 2 - t]]; }) },
  calculator: { g: 'h', // plus, minus, times, equals; each sign in pieces kept apart by cuts
    p: [...plus(27, 27, 17, 9, 1.6),
      [[56, 23], [90, 23.6], [89.6, 31.6], [56.4, 31]],
      ...plus(0, 0, 17, 9, 1.6).map((P) => mv(rot(P, 0, 0, 45), 27, 73)),
      [[56, 61.5], [90, 62], [89.5, 69.4], [56.5, 69]], [[56.3, 77], [89.6, 77.4], [90, 85], [56, 84.6]]] },
  compass: { g: 'd', // the ring, and the needle laid across it, its north half the longer
    p: [ring(50, 52, 34, 44, 15, 'c1')],
    o: [rot([[50, 1], [61.5, 50], [38.5, 50]], 50, 52, 32), rot([[39, 54.4], [61, 54.4], [50, 88]], 50, 52, 32)] },
  notes: { g: 'd', // the fountain pen, its nib split, and the line it left
    p: [...[[[8, 49.2], [30, 41.6], [35, 49.2]], [[8, 50.8], [35, 50.8], [30, 58.4]], [[38, 42.6], [50, 41.4], [50.6, 58.8], [38, 57.4]],
      [[53, 40], [86, 38.6], [91, 42], [91, 58], [86, 61.4], [53, 60.2]], [[94, 42], [99, 43], [99, 57], [94, 58]]].map((P) => rot(P.map(([x, y]) => [x * 0.86 + 12, y - 8]), 52, 44, -45)),
      [[8, 90.4], [30, 86.6], [56, 87.6], [56.4, 92.6], [30, 92], [8.6, 95.6]]] },
  maps: { g: 'v', // the map folded in three, the way across it cut out in dashes, and where it ends
    p: [[[7, 21], [35, 12], [36, 84], [8, 93]], [[38.5, 12.4], [61.5, 21], [61, 92.6], [39, 84]], [[64.5, 21], [92.5, 12], [92, 84.4], [65, 92.6]]],
    w: [...[[17, 76, -28], [27, 70.5, -32], [45, 63, -12], [55, 60, -24], [70, 50, -40]].map(([x, y, d]) => dash(x, y, d)),
      rot([[73.5, 30], [86.5, 30.4], [86.2, 33.6], [73.5, 33.2]], 80, 32, 45), rot([[73.5, 30], [86.5, 30.4], [86.2, 33.6], [73.5, 33.2]], 80, 32, -45)] },
  health: { g: 'v', // the lifter, the bar over his head
    p: [[[8, 21], [92, 20], [92, 25.4], [8, 26.4]], [[9, 9], [18, 9], [18.6, 38], [9.4, 38.4]], [[20.4, 13], [25, 13.4], [25, 34], [20.6, 34]],
      [[91, 9], [82, 9.4], [81.4, 38.4], [90.6, 38]], [[79.6, 13.4], [75, 13], [75, 34], [79.4, 34.4]],
      ngon(50, 38, 8, 9, 0, 0.05, 'hh'), [[30, 28.6], [36, 28.6], [44.6, 50.4], [37.4, 52.6]], [[70, 28.6], [64, 28.6], [55.4, 50.4], [62.6, 52.6]],
      [[39.4, 50], [60.6, 50], [57.6, 70], [42.4, 70]], [[42, 72.6], [49, 72.6], [42.6, 95], [32.4, 94]], [[51, 72.6], [58, 72.6], [67.6, 94], [57.4, 95]]] },
  settings: { g: 'd', // the gear: teeth cut square, the hole in the middle cut in twelve
    p: [{ o: gear(50, 50, 31, 45, 8, 'gr'), h: ngon(50, 50, 13, 12, 0, 0.03, 'gh') }] },
  browser: { g: 'h', // the globe, its lines cut out of it
    p: [ngon(50, 50, 44, 16, 0, 0.025, 'gl')],
    w: [{ o: oval(50, 50, 22, 46, 14, 'b1'), h: oval(50, 50, 18.6, 46, 14, 'b2') }, [[48.4, 4], [51.6, 4.2], [51.8, 96], [48.2, 96]],
      [[5, 48.2], [95, 48.6], [95, 51.8], [5, 51.4]], [[13, 27], [87, 27.6], [87, 30.6], [13, 30]], [[13, 70], [87, 69.6], [87, 72.6], [13, 73]]] },
  store: { g: 'v', // a download: the arrow cut off its head, falling into the tray
    p: [[[42, 5], [58, 6], [57.4, 40], [42.6, 40.4]], [[27, 43.4], [73, 43], [50.4, 67]], [[9, 61], [19.6, 61.4], [19.4, 78.6], [9.4, 79]], [[80.4, 61.4], [91, 61], [90.6, 79], [80.6, 78.6]],
      [[9, 82], [91, 81.4], [90, 94], [10, 94.6]]] },
  weather: { g: 'h', // the sun with its rays cut like flames, the cloud laid over it
    p: [ngon(36, 36, 16, 11, 0, 0.04, 'ws'), ...Array.from({ length: 9 }, (_, k) => { const a = (k * 40 - 90 + 8) * Math.PI / 180, b = 0.2, r0 = 20.5, r1 = 30 + rnd('wr', k) * 4;
      return [[36 + Math.cos(a - b) * r0, 36 + Math.sin(a - b) * r0], [36 + Math.cos(a) * r1, 36 + Math.sin(a) * r1], [36 + Math.cos(a + b) * r0, 36 + Math.sin(a + b) * r0]]; })],
    o: [[[30, 86], [27, 75], [34, 64], [46, 62], [52, 51], [65, 47], [77, 53], [80, 62], [90, 65], [95, 75], [90, 86]]] },
  camera: { g: 'h', // the body with its lens cut out, the lens set in it, the viewfinder and the button apart
    p: [{ o: [[7, 30], [93, 29], [94, 85], [6, 86]], h: ngon(50, 58, 21, 14, 0, 0.03, 'cl') }, { o: ngon(50, 58, 14, 12, 0, 0.03, 'cm'), h: [] },
      [[31, 17], [56, 17.4], [60.6, 26.4], [27, 26.6]], [[70, 21], [83, 21.4], [83, 26.4], [70, 26.6]], [[12, 34], [20, 34], [20, 39], [12, 39]]] },
};

// ---------- the print
// each cut bows a little, the way a knife never runs quite straight
const ringPath = (pts, seed) => { const b = K().bow ?? 0.024, n = pts.length;
  return 'M' + pts.map((p, i) => { const q = pts[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), k = (rnd(seed, i) - 0.4) * 2 * b * L,
    mx = (p[0] + q[0]) / 2 - (q[1] - p[1]) / (L || 1) * k, my = (p[1] + q[1]) / 2 + (q[0] - p[0]) / (L || 1) * k;
    return (i ? '' : `${r1(p[0])} ${r1(p[1])}`) + `Q${r1(mx)} ${r1(my)} ${r1(q[0])} ${r1(q[1])}`; }).join('') + 'Z'; };
const pieceD = (P, seed) => Array.isArray(P) ? ringPath(P, seed) : ringPath(P.o, seed) + (P.h && P.h.length ? ringPath(P.h, seed + 'h') : '');

let uid = 0;
const GRAIN = { v: '0.6 0.13', h: '0.13 0.6', d: '0.3 0.3' };
// mode: 'on' the grain as printed; 'off' no grain, the ink solid (only the printed edge); 'live' the grain printed anew all the
// time, the flecks jumping from place to place (the noise's seeds stepped, `live` times a second, for as long as it is shown)
export function stampFilter(id, g = 'v', seed = 3, mode = 'on') {
  const k = { edge: 1.15, spread: 0.42, grain: 0.64, zone: 0.5, live: 8, ...K() };
  const step = (n, s0) => mode === 'live' ? `<animate attributeName="seed" values="${Array.from({ length: n }, (_, i) => s0 + i * 13).join(';')}" dur="${r1(n / k.live)}s" calcMode="discrete" repeatCount="indefinite"/>` : '';
  return `<filter id="${id}" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB">`
    + `<feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves="2" seed="${seed}" result="e"/>`
    + `<feDisplacementMap in="SourceGraphic" in2="e" scale="${k.edge}" xChannelSelector="R" yChannelSelector="G" result="d"/>`
    + `<feGaussianBlur in="d" stdDeviation="${k.spread}" result="b"/>`
    + `<feComponentTransfer in="b" result="s"><feFuncA type="linear" slope="12" intercept="-5.6"/></feComponentTransfer>`
    + (mode === 'off' ? '</filter>' : ''
    // flecks: streaks one way, only where the noise is highest
    + `<feTurbulence type="fractalNoise" baseFrequency="${GRAIN[g] || GRAIN.v}" numOctaves="4" seed="${seed + 7}" result="n">${step(7, seed + 7)}</feTurbulence>`
    + `<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  10 0 0 0 ${r1(-10 * k.grain)}" result="h"/>`
    // and only in some places: a slow noise says where the ink took badly
    + `<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${seed + 21}" result="z0">${step(5, seed + 21)}</feTurbulence>`
    + `<feColorMatrix in="z0" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  8 0 0 0 ${r1(-8 * k.zone)}" result="z"/>`
    + `<feComposite in="h" in2="z" operator="arithmetic" k1="-1" k2="0" k3="0" k4="1" result="m"/>`
    + `<feComposite in="s" in2="m" operator="in"/></filter>`);
}

// the drawing as SVG markup inside an <svg> of the given viewBox: its filter, its mask and its pieces. turn and at move the whole
// print (grain and all) as one sheet; ids are given so a film's frames can share them
export function stampInner(s, { id, mid = id + 'm', seed = 'x', grain, mode = 'on', vb = '0 0 100 100', turn = 0, at = [0, 0] } = {}) {
  const rim = K().rim ?? 3.2, [x, y, w, h] = vb.split(' ').map(Number), X = x - w * 0.2, Y = y - h * 0.2, W = w * 1.4, H = h * 1.4;
  const path = (P, i, fill, extra = '') => `<path d="${pieceD(P, seed + i)}" fill="${fill}" fill-rule="evenodd"${extra}/>`;
  // the cuts are a mask, not paint: the print is one ink, so the filter can make every edge, inner or outer, the same edge
  const mask = `<mask id="${mid}" maskUnits="userSpaceOnUse" x="${X}" y="${Y}" width="${W}" height="${H}"><path d="M${X} ${Y}h${W}v${H}h${-W}z" style="fill:#fff"/>`
    + (s.w || []).map((P, i) => path(P, 'w' + i, '#000', ' style="fill:#000"')).join('')
    + (s.o || []).map((P, i) => path(P, 'o' + i, '#000', ` style="fill:#000;stroke:#000;stroke-width:${rim};stroke-linejoin:round"`)).join('') + '</mask>';
  const tf = turn || at[0] || at[1] ? ` transform="translate(${r1(at[0])} ${r1(at[1])})${turn ? ` rotate(${r1(turn)} ${x + w / 2} ${y + h / 2})` : ''}"` : '';
  return `<defs>${stampFilter(id, grain || s.g, (hash(seed) % 50) + 1, mode)}${mask}</defs><g filter="url(#${id})"${tf}>`
    + `<g mask="url(#${mid})">${(s.p || []).map((P, i) => path(P, 'p' + i, 'currentColor')).join('')}</g>`
    + (s.o || []).map((P, i) => path(P, 'o' + i, 'currentColor')).join('') + '</g>';
}

export function stampSvg(name, { cls = '', grain, vb = '0 0 100 100', frame = 0 } = {}) {
  let s = typeof name === 'string' ? STAMP[name] : name, move = {}; if (!s) return '';
  if (typeof name === 'string' && frame && FILMS[name]) { const F = FILMS[name]; s = F.at(frame); move = { turn: F.turn?.(frame) || 0, at: F.shift?.(frame) || [0, 0] }; }
  return `<svg viewBox="${vb}" class="stamp ${cls}" aria-hidden="true">${stampInner(s, { id: `stp${++uid}`, seed: typeof name === 'string' ? name : 'x', grain, vb, ...move })}</svg>`;
}

// ---------- the films (round 38 n, the owner: "animate the icons"). Stop motion, as cut paper is filmed: the same knife-cut pieces
// moved a step at a time, about eight frames a second, each icon doing its own small thing; frame 0 is the picture at rest.
// FILMS[name] = { n, at(f) → the pieces in frame f, turn(f), shift(f) → the whole sheet turned or moved }
const mapP = (P, fn) => Array.isArray(P) ? P.map(fn) : { o: P.o.map(fn), h: (P.h || []).map(fn) };
const rotP = (P, cx, cy, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return mapP(P, ([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
const mvP = (P, dx, dy) => mapP(P, ([x, y]) => [x + dx, y + dy]);
const seq = (list) => (f) => list[f] ?? list[0];
const halfOval = (rx, ry, cx, cy, side, wd, n = 10) => { // a meridian: half an ellipse, cut wd wide
  const out = Array.from({ length: n + 1 }, (_, i) => { const t = -Math.PI / 2 + Math.PI * i / n; return [cx + side * Math.cos(t) * (rx + wd / 2), cy + Math.sin(t) * ry]; });
  const inn = Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI / 2 - Math.PI * i / n; return [cx + side * Math.cos(t) * Math.max(0, rx - wd / 2), cy + Math.sin(t) * (ry - 1)]; });
  return [...out, ...inn]; };
const bird = (x, y, flip = 1) => [[[-9, -2], [-2, -9], [7, -8], [11, -1], [6, 7], [-5, 6]], [[-8, 0], [-18, 5], [-14, 8.4]], [[12, -14.6], [18, -12], [12, -10.4]], [[-1, 6.4], [1.6, 6.4], [1.8, 11], [-0.8, 11]], [[4, 6], [6.4, 6], [6.6, 11], [3.8, 11]]]
  .map((P) => P.map(([a, b]) => [x + a * flip, y + b])).concat([ngon(x + 6.4 * flip, y - 12, 5.4, 8, 0, 0.05, 'bd' + x)]);
const PIPS = { 1: [[50, 50]], 2: [[33, 33], [67, 67]], 3: [[31, 31], [50, 50], [69, 69]], 5: [[31, 31], [69, 31], [50, 50], [31, 69], [69, 69]], 6: [[32, 29], [68, 29], [32, 50], [68, 50], [32, 71], [68, 71]] };
const die = (face) => ({ g: 'd', p: [{ o: [[19, 13], [81, 12], [88, 19], [88, 81], [81, 88], [19, 88.6], [12, 81], [12, 20]], h: [] }], w: PIPS[face].map(([x, y], i) => ngon(x, y, 6.4, 8, 0, 0.05, 'pip' + i)) });
const leaf = (x, y, dir, s) => [[x, y], [x + dir * s * 0.5, y - s * 0.42], [x + dir * s, y - s * 0.3], [x + dir * s * 0.62, y + s * 0.08]];
const plant = (h, leaves) => ({ g: 'v', p: [[[27, 60], [73, 59.6], [73.4, 65.6], [27, 66]], [[30.4, 68.6], [69.6, 68.6], [65, 89], [35, 89.4]],
  ...(h > 0 ? [[[48, 57], [52, 57], [51.6, 57 - h], [48.6, 57 - h]]] : []), ...(leaves > 0 ? [leaf(47, 57 - h * 0.45, -1, 22)] : []), ...(leaves > 1 ? [leaf(53, 57 - h * 0.78, 1, 24)] : [])] });

Object.assign(STAMP, {
  arcade: { g: 'v', p: [[[19, 70], [81, 69], [84, 87], [17, 88]]], w: [ngon(31, 79, 4.4, 8, 0, 0.05, 'ab1'), ngon(69, 79, 4.4, 8, 0, 0.05, 'ab2')],
    o: [[[47.4, 67.4], [52.6, 67.4], [52.4, 38], [47.6, 38]], ngon(50, 28.6, 12, 10, 0, 0.04, 'ab3')] }, // a joystick
  pixels: { g: 'd', p: [{ o: [[30, 24], [52, 16], [76, 21], [90, 39], [88, 61], [74, 77], [56, 81], [44, 75], [46, 63], [35, 61], [21, 57], [13, 44], [17, 32]], h: ngon(29, 44, 6, 8, 0, 0.05, 'ph') }],
    w: [ngon(48, 28, 6.4, 8, 0, 0.05, 'pw1'), ngon(67, 30, 6.4, 8, 0, 0.05, 'pw2'), ngon(78, 48, 6.4, 8, 0, 0.05, 'pw3'), ngon(70, 65, 6.4, 8, 0, 0.05, 'pw4')],
    o: [strip(97, 97, 66, 66, 6.4, 5), [[66.6, 62.4], [62.4, 66.6], [55, 63], [63, 55]], [[56, 56.6], [56.6, 56], [49, 50], [50, 49]]] }, // a palette and its brush
  community: { g: 'h', p: [strip(3, 74, 97, 70, 3.4), ...bird(22, 60), ...bird(52, 59, -1), ...bird(79, 57)] }, // birds on a wire
  messages: { g: 'h', p: [[[11, 15], [89, 14], [90, 64], [45, 66], [25, 85], [30, 66], [11, 66.4]]], w: [[32, 40], [50, 40], [68, 40]].map(([x, y], i) => ngon(x, y, 5.6, 8, 0, 0.05, 'md' + i)) }, // someone typing
  clock: { g: 'd', p: [ring(50, 50, 34, 44, 16, 'ck')], o: [strip(50, 50, 50, 22, 5), strip(50, 50, 65.6, 59, 6.6), ngon(50, 50, 4.6, 7, 0, 0.04, 'ch')] },
  calendar: { g: 'v', p: [[[9, 17], [91, 16.4], [91.4, 30], [9, 30.4]], [[9, 33.4], [91, 33], [91.6, 91], [8.4, 91.6]]],
    w: Array.from({ length: 12 }, (_, i) => i === 6 ? null : [[16 + (i % 4) * 19.5, 40 + Math.floor(i / 4) * 16.6], [28 + (i % 4) * 19.5, 40.4 + Math.floor(i / 4) * 16.6], [28 + (i % 4) * 19.5, 51 + Math.floor(i / 4) * 16.6], [16 + (i % 4) * 19.5, 51.2 + Math.floor(i / 4) * 16.6]]).filter(Boolean),
    o: [[[26, 6], [33, 6.4], [32.6, 23], [26.4, 23]], [[67, 6.4], [74, 6], [73.6, 23], [67.4, 23.4]]] }, // a month, today left in ink
  chess: { g: 'v', p: [ngon(50, 23, 9.6, 10, 0, 0.04, 'pn'), [[36, 37], [64, 36.4], [63, 42.4], [37, 43]], [[41, 46], [59, 46], [64, 71], [36, 71.4]], [[24, 74.6], [76, 74], [78, 88], [22, 88.6]]] }, // a pawn
  dice: die(5),
  meld: { g: 'd', p: [ngon(30, 50, 19, 13, 0, 0.03, 'ml1'), ngon(70, 50, 19, 13, 0, 0.03, 'ml2')] }, // two spheres that meet
  missions: plant(31, 2), // a plant growing
});

const MUS = STAMP.music, REC = [22, 44, 70, 90, 62, 38, 18];
const recStrips = (H) => H.map((h, i) => { const x = 7 + i * 12.6, s = (rnd('rec', i) - 0.5) * 3, t = (rnd('rec', i + 9) - 0.5) * 3;
  return [[x + 0.3, 50 - h / 2 + s], [x + 8.4, 50 - h / 2 - s], [x + 8.1, 50 + h / 2 + t], [x - 0.2, 50 + h / 2 - t]]; });
const CALC = STAMP.calculator.p, signOf = [0, 0, 0, 1, 2, 2, 2, 3, 3]; // which sign each piece belongs to
const PEN = STAMP.notes.p.slice(0, 5), penLine = (L) => [[8, 90.4], [8 + L * 0.5, 87.6], [8 + L, 87.8 - L * 0.02], [8 + L + 0.4, 92.6], [8 + L * 0.5, 92.2], [8.6, 95.6]];
const MAPW = STAMP.maps.w, LIFT = STAMP.health.p;
const globe = (ph) => { const w = [[[5, 48.2], [95, 48.6], [95, 51.8], [5, 51.4]], [[13, 27], [87, 27.6], [87, 30.6], [13, 30]], [[13, 70], [87, 69.6], [87, 72.6], [13, 73]]];
  for (let k = -3; k <= 3; k++) { const th = ph + k * 40; if (Math.abs(th) > 76) continue; const rx = 44 * Math.sin(th * Math.PI / 180);
    w.push(Math.abs(rx) < 2.4 ? [[50 + rx - 1.6, 4], [50 + rx + 1.6, 4.2], [50 + rx + 1.8, 96], [50 + rx - 1.8, 96]] : halfOval(Math.abs(rx), 46, 50, 50, Math.sign(rx), 3.4)); }
  return { g: 'h', p: STAMP.browser.p, w }; };
STAMP.browser = globe(0);
const ARR = STAMP.store.p.slice(0, 2), TRAY = STAMP.store.p.slice(2);
const SUN = STAMP.weather.p, CLOUD = STAMP.weather.o[0];

export const FILMS = {
  music: { n: 9, at: (f) => ({ g: 'v', p: MUS.p.map((P) => rotP(P, 46, 54, f * 30)), w: MUS.w.map((P) => rotP(P, 46, 54, f * 30)), o: MUS.o }) }, // the record turns under the arm
  recorder: { n: 8, at: (f) => ({ g: 'v', p: recStrips(REC.map((h, i) => f ? Math.max(10, h * (0.45 + 0.75 * Math.abs(Math.sin(f * 0.95 + i * 0.85)))) : h)) }) }, // the voice moves
  calculator: { n: 9, at: (f) => ({ g: 'h', p: CALC.map((P, i) => f && signOf[i] === Math.floor((f - 1) / 2) && f % 2 ? mvP(P, 0, -5) : P) }) }, // each sign hops in turn
  compass: { n: 8, at: (f) => { const a = [32, 72, 4, 54, 18, 42, 28, 34][f] - 32; return { g: 'd', p: STAMP.compass.p, o: STAMP.compass.o.map((P) => rotP(P, 50, 52, a)) }; } }, // the needle swings and settles
  notes: { n: 9, at: (f) => { const L = [48, 3, 10, 18, 27, 36, 44, 48, 48][f], d = [[0, 0], [-16, 22], [-9, 22.4], [-1, 21.6], [8, 22.6], [17, 21.8], [25, 22.4], [24, 10], [0, 0]][f];
    return { g: 'd', p: [...PEN.map((P) => mvP(P, d[0], d[1])), penLine(L)] }; } }, // the pen comes down and writes its line
  maps: { n: 8, at: (f) => ({ g: 'v', p: STAMP.maps.p, w: f ? MAPW.slice(0, Math.min(5, f - 1)).concat(f >= 7 ? MAPW.slice(5) : []) : MAPW }) }, // the way is cut, dash by dash, then the cross
  health: { n: 7, at: (f) => { const dy = [0, 18, 18, 10, 3, -3, 0][f]; return { g: 'v', p: LIFT.slice(5).map((P, i) => i === 1 || i === 2 ? P.map(([x, y], j) => [x, j < 2 ? y + dy : y]) : P), o: LIFT.slice(0, 5).map((P) => mvP(P, 0, dy)) }; } }, // the bar comes down across his face, then up again, laid over him
  settings: { n: 8, at: () => STAMP.settings, turn: (f) => f * 45 / 8 }, // the gear turns a tooth
  browser: { n: 6, at: (f) => globe(f * 8) }, // the globe turns
  store: { n: 8, at: (f) => { const dy = [0, -14, -14, -4, 8, 13, 5, 0][f]; return { g: 'v', p: [...ARR.map((P) => mvP(P, 0, dy)), ...TRAY.map((P, i) => f === 5 && i === 2 ? mvP(P, 0, 2) : P)] }; } }, // it drops into the tray
  weather: { n: 8, at: (f) => ({ g: 'h', p: [SUN[0], ...SUN.slice(1).map((P) => rotP(P, 36, 36, f * 10))], o: [mvP(CLOUD, [0, 2, 4, 6, 7, 5, 3, 1][f], 0)] }) }, // the rays turn, the cloud drifts
  camera: { n: 8, at: (f) => { const r = [14, 17, 20.4, 20.4, 17, 11, 9, 12][f], c = STAMP.camera.p; return { g: 'h', p: [c[0], { o: ngon(50, 58, r, 12, 0, 0.03, 'cm'), h: [] }, c[2], f === 1 || f === 2 ? mvP(c[3], 0, 2.4) : c[3], c[4]] }; } }, // the shutter closes and opens
  arcade: { n: 8, at: (f) => { const a = [0, -20, -20, 16, 16, -10, 6, 0][f]; return { ...STAMP.arcade, o: STAMP.arcade.o.map((P) => rotP(P, 50, 68, a)) }; } }, // the stick is pushed about
  pixels: { n: 7, at: (f) => { const d = [0, -6, -11, -11, -6, 0, 0][f]; return { ...STAMP.pixels, w: f >= 3 ? STAMP.pixels.w.filter((_, i) => i !== 3) : STAMP.pixels.w, o: STAMP.pixels.o.map((P) => mvP(P, d, d)) }; } }, // the brush takes paint
  community: { n: 9, at: (f) => { const k = f ? Math.floor((f - 1) / 2) : -1, up = f % 2 ? -9 : 0; return { g: 'h', p: [STAMP.community.p[0], ...[[22, 60, 1], [52, 59, -1], [79, 57, 1]].flatMap(([x, y, s], i) => bird(x, y + (i === k ? up : 0), s))] }; } }, // the birds hop in turn
  messages: { n: 8, at: (f) => { const k = [3, 0, 1, 2, 3, 0, 1, 2][f], M = STAMP.messages; return { g: 'h', p: M.p, w: M.w.slice(0, k).map((P, i) => i === k - 1 && f ? mvP(P, 0, -3) : P) }; } }, // someone types
  clock: { n: 9, at: (f) => ({ g: 'd', p: STAMP.clock.p, o: [rotP(STAMP.clock.o[0], 50, 50, f * 45), rotP(STAMP.clock.o[1], 50, 50, f * 45 / 12), STAMP.clock.o[2]] }) }, // the minute hand goes round
  calendar: { n: 7, at: (f) => { const C = STAMP.calendar, k = [6, 7, 8, 9, 10, 11, 6][f], sq = (i) => [[16 + (i % 4) * 19.5, 40 + Math.floor(i / 4) * 16.6], [28 + (i % 4) * 19.5, 40.4 + Math.floor(i / 4) * 16.6], [28 + (i % 4) * 19.5, 51 + Math.floor(i / 4) * 16.6], [16 + (i % 4) * 19.5, 51.2 + Math.floor(i / 4) * 16.6]];
    return { g: 'v', p: C.p, w: Array.from({ length: 12 }, (_, i) => i === k ? null : sq(i)).filter(Boolean), o: C.o }; } }, // the days go by
  chess: { n: 7, at: () => STAMP.chess, shift: (f) => [0, [0, -7, -13, -11, -4, 1, 0][f]] }, // the pawn hops forward
  dice: { n: 6, at: (f) => die([5, 2, 6, 3, 1, 5][f]), turn: (f) => [0, 30, 60, 90, 112, 90][f] }, // the die tumbles
  meld: { n: 8, at: (f) => { const d = [0, 4, 8, 12, 14, 10, 5, 0][f]; return { g: 'd', p: [ngon(30 + d, 50, 19, 13, 0, 0.03, 'ml1'), ngon(70 - d, 50, 19, 13, 0, 0.03, 'ml2')] }; } }, // they meet and melt into one
  missions: { n: 8, at: (f) => [plant(31, 2), plant(0, 0), plant(6, 0), plant(13, 0), plant(20, 1), plant(26, 1), plant(31, 2), plant(33, 2)][f] }, // it grows
};
export const STAMP_NAMES = Object.keys(STAMP);

// the film as frames of markup for an <svg viewBox="0 0 100 100">: rest, the moves, rest
export function stampFilm(name, mode = 'on') {
  const F = FILMS[name]; if (!F) return null; const id = `stf${++uid}`;
  const fr = (f, k) => stampInner(F.at(f), { id, mid: `${id}m${k}`, mode, seed: name, turn: F.turn?.(f) || 0, at: F.shift?.(f) || [0, 0] });
  return { vb: [100, 100], fps: K().fps ?? 8, frames: [...Array.from({ length: F.n }, (_, f) => fr(f, f)), fr(0, F.n)] };
}
