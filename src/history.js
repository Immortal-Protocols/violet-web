// An opening for /one/ (round 92). The owner: "the first thing we see is melting from multiple frames … cutting through different frames
// from the earliest computer to all the different iterations of … phones and smartphones … and then at the end we end up on this thing,
// our phone, the future." And: no pictures are needed for it, and forty are enough.
// Some forty machines, from the first computers to the Violet phone, each drawn as lines from its own measures (width, height, depth,
// where its screen and its keys are, whether it opens, whether it has an aerial), all brought to one height. Every machine is the same
// set of lines (three boxes, a screen, rows of keys, an aerial), so one melts into the next: the lines themselves go from where they
// are in one to where they are in the other. The last one has the handset's own measures, and the handset takes its place.
// The measures are the machines' published ones, rounded, from memory: near enough for a drawing, not a reference.
// Drawn in the handset's renderer, in the handset's own frame (so the drawing stands and turns as the handset does), after everything else.
import * as THREE from 'three';
import { W, H, D } from './model.js';
import { clamp, smooth } from './kit.js';

// the kinds of machine. Each gives three boxes [x, y, z, w, h, d, tilt back], the screen [box, u0, v0, u1, v1] on a box's front (parts
// of its width and of its height from the top), the keys [box, v0, v1, on its top?] and the aerial's length (parts of the height)
const none = [0, 0, 0, 0, 0, 0, 0];
const cabs = (w, h, d) => ({ b: [[-w * 1.04, h / 2, 0, w, h, d, 0], [0, h / 2, 0, w, h, d, 0], [w * 1.04, h / 2, 0, w, h, d, 0]], s: [1, 0.2, 0.16, 0.8, 0.36], k: [1, 0.5, 0.7, 0], a: 0 });
const desk = (mw, mh, md, bw, bh, bd, kw, kd) => ({ b: [[0, bh + mh / 2, -bd * 0.08, mw, mh, md, 0], [0, bh / 2, 0, bw, bh, bd, 0], [0, bh * 0.14, bd / 2 + kd * 0.75, kw, bh * 0.28, kd, 0]], s: [0, 0.12, 0.12, 0.88, 0.84], k: [2, 0.12, 0.88, 1], a: 0 });
const aio = (w, h, d, kd, s0 = 0.12, s1 = 0.62) => ({ b: [[0, h / 2, 0, w, h, d, 0], [0, h * 0.045, d / 2 + kd * 0.7, w * 0.9, h * 0.09, kd, 0], [0, h / 2, 0, w, h, d, 0]], s: [0, 0.14, s0, 0.86, s1], k: [1, 0.12, 0.88, 1], a: 0 });
const lug = (w, h, d) => ({ b: [[0, h / 2, 0, w, h, d, 0], [0, h * 0.04, d / 2 + h * 0.48, w, h * 0.08, h * 0.9, 0], [0, h / 2, 0, w, h, d, 0]], s: [0, 0.36, 0.26, 0.64, 0.68], k: [1, 0.12, 0.88, 1], a: 0 });
const lap = (w, d, t) => ({ b: [[0, t + d * 0.47, -d * 0.62, w, d * 0.96, t * 0.45, 0.24], [0, t / 2, 0, w, t, d, 0], [0, t / 2, 0, w, t, d, 0]], s: [0, 0.07, 0.08, 0.93, 0.9], k: [1, 0.1, 0.62, 1], a: 0 });
const hand = (w, h, d, s0, s1, k0 = 0, k1 = 0, a = 0) => ({ b: [[0, h / 2, 0, w, h, d, 0], [0, h / 2, 0, w, h, d, 0], [0, h / 2, 0, w, h, d, 0]], s: [0, 0.1, s0, 0.9, s1], k: k1 > k0 ? [0, k0, k1, 0] : [0, 0.5, 0.5, 0], a });
const flip = (w, h, d, a = 0) => ({ b: [[0, h * 0.74, -h * 0.07, w, h * 0.5, d * 0.5, 0.26], [0, h * 0.25, 0, w, h * 0.5, d * 0.6, 0], [0, h * 0.25, 0, w, h * 0.5, d * 0.6, 0]], s: [0, 0.14, 0.16, 0.86, 0.78], k: [1, 0.16, 0.86, 0], a });
const fold = (w, h, d) => ({ b: [[-w * 0.26, h / 2, 0.3, w * 0.5, h, d, 0], [w * 0.26, h / 2, 0.3, w * 0.5, h, d, 0], [w * 0.26, h / 2, 0.3, w * 0.5, h, d, 0]], s: [0, 0.06, 0.03, 0.94, 0.97], k: [0, 0.5, 0.5, 0], a: 0 });

// the machines, in their order: [year, name, its kind with its measures (centimetres)]
export const MACHINES = [
  [1946, 'ENIAC', cabs(60, 240, 90)], [1951, 'UNIVAC I', cabs(120, 250, 160)], [1964, 'IBM System/360', cabs(150, 180, 75)], [1965, 'DEC PDP-8', cabs(53, 180, 60)],
  [1973, 'Xerox Alto', desk(38, 46, 36, 58, 70, 60, 46, 20)], [1975, 'Altair 8800', aio(43, 18, 46, 0, 0.3, 0.5)], [1977, 'Apple II', desk(34, 28, 30, 39, 11, 46, 36, 14)], [1977, 'Commodore PET', aio(42, 36, 47, 14)],
  [1977, 'TRS-80', desk(42, 34, 30, 42, 8, 20, 42, 20)], [1981, 'IBM PC', desk(38, 30, 36, 50, 14, 41, 50, 20)], [1981, 'Osborne 1', lug(52, 23, 33)], [1982, 'Commodore 64', desk(36, 32, 34, 40, 4, 12, 40, 20)],
  [1983, 'Compaq Portable', lug(51, 22, 41)], [1983, 'Motorola DynaTAC 8000X', hand(4.4, 25, 8.9, 0.1, 0.17, 0.3, 0.9, 0.32)], [1984, 'Macintosh', aio(24.4, 34.4, 27.7, 14, 0.1, 0.56)], [1984, 'Psion Organiser', hand(7.8, 14.2, 2.9, 0.08, 0.22, 0.42, 0.94)],
  [1989, 'Macintosh Portable', lap(39, 37, 10)], [1989, 'Motorola MicroTAC', flip(6, 23, 3, 0.14)], [1991, 'PowerBook 100', lap(28, 21.6, 4.6)], [1992, 'ThinkPad 700C', lap(29.7, 21, 5.6)],
  [1992, 'Nokia 1011', hand(6, 19.5, 4.5, 0.12, 0.3, 0.4, 0.92, 0.2)], [1993, 'Apple Newton', hand(11.4, 18.4, 1.9, 0.08, 0.8)], [1994, 'IBM Simon', hand(6.4, 20, 3.8, 0.14, 0.78, 0, 0, 0.12)], [1996, 'Motorola StarTAC', flip(5.5, 17, 2.4, 0.1)],
  [1996, 'PalmPilot', hand(8, 12, 1.8, 0.07, 0.7, 0.78, 0.95)], [1996, 'Nokia 9000 Communicator', hand(6.4, 17.3, 3.8, 0.1, 0.36, 0.46, 0.94, 0.1)], [1998, 'iMac', aio(38, 40, 44, 15, 0.12, 0.66)], [1999, 'Nokia 3210', hand(5.05, 12.4, 2.25, 0.14, 0.42, 0.52, 0.94)],
  [1999, 'BlackBerry 850', hand(6.4, 8.9, 2.3, 0.1, 0.44, 0.54, 0.95)], [2000, 'Nokia 3310', hand(4.8, 11.3, 2.2, 0.16, 0.44, 0.54, 0.94)], [2002, 'Danger Hiptop', hand(6.6, 11.6, 2.7, 0.1, 0.62, 0.7, 0.94)], [2003, 'BlackBerry 7230', hand(7.4, 11.3, 2, 0.08, 0.5, 0.58, 0.95)],
  [2004, 'Motorola RAZR V3', flip(5.3, 17, 1.4)], [2007, 'iPhone', hand(6.1, 11.5, 1.16, 0.14, 0.86)], [2008, 'T-Mobile G1', hand(5.57, 11.77, 1.7, 0.08, 0.76, 0.82, 0.96)], [2010, 'iPhone 4', hand(5.86, 11.52, 0.93, 0.14, 0.86)],
  [2010, 'iPad', hand(18.97, 24.28, 1.34, 0.09, 0.91)], [2013, 'Moto G', hand(6.59, 12.99, 1.16, 0.08, 0.92)], [2017, 'iPhone X', hand(7.09, 14.36, 0.77, 0.02, 0.98)], [2019, 'Galaxy Fold', fold(11.8, 16.1, 0.76)],
  [2026, 'Violet phone', hand(W, H, D, 0.02, 0.98)],
];
const SEG = 3 * 12 + 4 + 6 + 1, EDGES = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];

// a machine as its lines: every line's two ends and how strongly it is drawn, all machines brought to one height (the handset's)
function lines(m) { const P = new Float32Array(SEG * 6), A = new Float32Array(SEG); let lo = 1e9, hi = -1e9, wd = 0, dp = 0; for (const b of m.b) { if (b[3] * b[4] === 0) continue; lo = Math.min(lo, b[1] - b[4] / 2); hi = Math.max(hi, b[1] + b[4] / 2); wd = Math.max(wd, Math.abs(b[0]) + b[3] / 2); dp = Math.max(dp, Math.abs(b[2]) + b[5] / 2); }
  const k = Math.min(H * 0.96 / (hi - lo), 7.6 / wd, 8.5 / dp), cy = (hi + lo) / 2; let n = 0;   /* (no deeper toward the reader than it may be wide: a deep machine would fill the window) */
  const corner = (b, sx, sy, sz) => { const c = Math.cos(-b[6]), s = Math.sin(-b[6]), y = sy * b[4] / 2, z = sz * b[5] / 2; return [(b[0] + sx * b[3] / 2) * k, (b[1] + y * c - z * s - cy) * k, (b[2] + y * s + z * c) * k]; };
  const put = (a, b, al) => { P.set(a, n * 6); P.set(b, n * 6 + 3); A[n++] = al; };
  for (const b of m.b) { const c8 = []; for (let i = 0; i < 8; i++) c8.push(corner(b, i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1)); const al = 1; for (const [i, j] of EDGES) put(c8[i], c8[j], b[3] * b[4] > 0 ? al : 0); }
  // on a box's front (or its top): a place given in parts of its width and of its height from the top
  const on = (b, u, v, top) => (top ? (() => { const p = corner(b, u * 2 - 1, 1, v * 2 - 1); return p; })() : corner(b, u * 2 - 1, 1 - v * 2, 1));
  { const [bi, u0, v0, u1, v1] = m.s, b = m.b[bi], q = [on(b, u0, v0), on(b, u1, v0), on(b, u1, v1), on(b, u0, v1)]; for (let i = 0; i < 4; i++) put(q[i], q[(i + 1) % 4], 0.9); }
  { const [bi, v0, v1, top] = m.k, b = m.b[bi], al = v1 > v0 ? 0.55 : 0; for (let i = 0; i < 6; i++) { const v = v0 + (v1 - v0) * i / 5; put(on(b, 0.14, v, top), on(b, 0.86, v, top), al); } }
  { const b = m.b[0], base = corner(b, 0.6, 1, -0.4), tip = [base[0], base[1] + m.a * (hi - lo) * k, base[2]]; put(base, tip, m.a > 0 ? 1 : 0); }
  return { P, A }; }

export function createHistory(phone) {
  const all = MACHINES.map((m) => lines(m[2])), N = all.length, scene = new THREE.Scene(), geo = new THREE.BufferGeometry(), pos = new Float32Array(SEG * 6), col = new Float32Array(SEG * 8);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, toneMapped: false })); obj.matrixAutoUpdate = false; obj.frustumCulled = false; scene.add(obj);
  let shown = false; const ink = new THREE.Color();
  phone.after = (renderer, camera) => { if (!shown) return; renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); renderer.autoClear = true; };
  return { count: N, name: (i) => MACHINES[clamp(i, 0, N - 1)].slice(0, 2),
    // every frame: where in the row of machines (0 … count-1, with every step between), how strongly drawn (0: not at all), in which colour
    frame(u, alpha, hex) { shown = alpha > 0.004; if (!shown) return; const i = clamp(Math.floor(u), 0, N - 2), f = u - i, t = smooth(clamp((f - 0.22) / 0.56)), a = all[i], b = all[i + 1]; ink.set(hex);
      for (let q = 0; q < SEG * 6; q++) pos[q] = a.P[q] + (b.P[q] - a.P[q]) * t;
      for (let q = 0; q < SEG; q++) { const al = (a.A[q] + (b.A[q] - a.A[q]) * t) * alpha; for (let e = 0; e < 2; e++) { const o = q * 8 + e * 4; col[o] = ink.r; col[o + 1] = ink.g; col[o + 2] = ink.b; col[o + 3] = al; } }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; phone.turn.updateWorldMatrix(true, false); obj.matrix.copy(phone.turn.matrixWorld); obj.matrixWorldNeedsUpdate = true; },
  };
}
