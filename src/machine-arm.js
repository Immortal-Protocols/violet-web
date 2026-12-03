// A six-axis industrial robot arm, seen through (centimetres, reach about 90): the base with its flange and junction box,
// six joints that each hold the same drive (servo motor, strain-wave gear, brake, encoder), two hollow castings with the
// loom running through them, a three-joint wrist and a two-finger gripper. See drawings.js for the pens and the sheet.
import * as THREE from 'three';
import { Sheet, veil, box, cyl, ring, tube, PI } from './drawings.js';

const TAU = PI * 2, H = { as: 'hull' }, v2 = (x, y) => new THREE.Vector2(x, y);
// outlines: an oval, a ring of teeth (pointed, or square with a duty), a small shape repeated round a circle (its points as [radius, across])
const oval = (a, b = a, n = 40) => Array.from({ length: n }, (_, i) => v2(Math.cos((i / n) * TAU) * a, Math.sin((i / n) * TAU) * b));
const cogs = (n, a, b, duty = 0) => { const p = [], w = TAU / n; for (let i = 0; i < n; i++) { const t = i * w; if (duty) p.push([a, t], [b, t + w * 0.07], [b, t + w * duty], [a, t + w * (duty + 0.07)]); else p.push([a, t], [b, t + w / 2]); } return p.map(([r, t]) => v2(Math.cos(t) * r, Math.sin(t) * r)); };
const round = (n, poly, ph = 0) => Array.from({ length: n }, (_, i) => { const t = ph + (i / n) * TAU, c = Math.cos(t), s = Math.sin(t); return poly.map(([r, u]) => v2(r * c - u * s, r * s + u * c)); });
const gon = (R, r, n = 6) => Array.from({ length: n }, (_, i) => [R + Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r]);
const bar = (r0, r1, w) => [[r0, -w], [r1, -w], [r1, w], [r0, w]];
// a round outline with a few sharp ridges on it: a smooth housing has no edge to draw along its side, its fins give it some
const finned = (r, nf, up = 0.12, n = 48) => { const p = [], at = (t, q) => p.push(v2(Math.cos(t) * q, Math.sin(t) * q)); for (let i = 0; i < n; i++) { const t = (i / n) * TAU; if (i % (n / nf)) at(t, r); else { at(t - 0.02 / r, r); at(t, r + up); at(t + 0.02 / r, r); } } return p; };
// a slab: outlines (the first may have holes) pushed out along Y, centred; a plate: one outline pushed out along Z; a web: the plate between two bosses
const slab = (outs, h, holes = []) => { const sh = (Array.isArray(outs[0]) ? outs : [outs]).map((o) => new THREE.Shape(o)); for (const q of holes) sh[0].holes.push(new THREE.Path(q)); return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-PI / 2).translate(0, -h / 2, 0); };
const plate = (pts, w) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => v2(p[0], p[1]))), { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2);
const web = (r1, r2, L, w) => { const f = Math.asin((r1 - r2) / L), c = Math.cos(f), s = Math.sin(f); return plate([[r1 * c, r1 * s], [r2 * c, L + r2 * s], [-r2 * c, L + r2 * s], [-r1 * c, r1 * s]], w); };
// the windows in the wave generator, between its four spokes
const win = (q) => { const a = (q * PI) / 2 + 0.24, b = ((q + 1) * PI) / 2 - 0.24, p = []; for (let i = 0; i <= 6; i++) { const t = a + ((b - a) * i) / 6; p.push(v2(Math.cos(t) * 3.3, Math.sin(t) * 2.95)); } for (let i = 4; i >= 0; i--) { const t = a + ((b - a) * i) / 4; p.push(v2(Math.cos(t) * 1.5, Math.sin(t) * 1.5)); } return p; };

// ── one joint's drive, drawn at a scale: its axis along Y, the output at +Y (unit size: a housing of radius 6, 12 long).
//    Returns the two things that turn: the rotor (fast) and the output (with the joint).
function drive(to, at, rot, s) {
  const g = to.child(at, rot), rotor = g.child(), out = g.child(), big = s > 0.8;
  const put = (sh, geo, y, o = {}) => sh.add(geo, { ...o, at: [(o.x || 0) * s, y * s, (o.z || 0) * s], s });
  const nT = big ? 12 : 9, k = 12 / nT, nM = big ? 10 : 8, m = 10 / nM, nG = 2 * Math.round(26 * s), nB = big ? 8 : 6, nR = Math.round(22 * s) + 2, nE = Math.round(20 * s) + 8;
  // housing: back cover and its cap, the finned shell, the collar round the gear; the output flange with its bolts
  put(g, cyl(4.4, 1.0, 32, 6), -6.4, H); put(g, cyl(1.5, 0.3, 12), -7.05, H); put(g, slab(finned(6, big ? 8 : 6), 7.3), -2.25, H); put(g, cyl(6.5, 2.8, 32), 2.8, H);
  put(out, cyl(5.6, 0.8, 32), 4.7, H); put(out, slab(round(nB, gon(4.7, 0.42)), 0.36), 5.26);
  // servo motor: the stator's teeth and their windings between two yoke rings; on the rotor the hub, its magnets and the hollow shaft; two bearings
  put(g, slab(round(nT, [[3.25, -0.6 * k], [3.5, -0.6 * k], [3.5, -0.3 * k], [4.7, -0.3 * k], [4.7, 0.3 * k], [3.5, 0.3 * k], [3.5, 0.6 * k], [3.25, 0.6 * k]]), 2.6), -1.3);
  put(g, slab(round(nT, bar(3.62, 4.42, 0.74 * k)), 3.3), -1.3);
  for (const y of [-2.66, 0.06]) put(g, slab(oval(5.1), 0.12, [oval(4.55)]), y);
  for (const y of [-3.5, 0.9]) put(g, ring(1.5, 0.3, 14), y, { rot: [PI / 2, 0, 0] });
  put(rotor, cyl(2.4, 2.6, 16), -1.3); put(rotor, slab(round(nM, bar(2.36, 3.06, 0.62 * m)), 2.6), -1.3); put(rotor, cyl(0.9, 9.4, 10), -1.2);
  // strain-wave gear: the fixed ring with its inner teeth, the thin cup with its outer teeth (two fewer), the oval wave generator turning inside it
  put(g, slab(oval(5.6, 5.6, 48), 0.9, [cogs(nG + 2, 4.84, 4.63)]), 2.05);
  put(out, slab(cogs(nG, 4.4, 4.6), 0.9, [oval(4.3)]), 2.05); put(out, slab(oval(4.4), 1.6, [oval(4.3)]), 3.3); put(out, slab(oval(2.3, 2.3, 24), 0.36, [oval(1.2, 1.2, 16)]), 4.12);
  put(rotor, slab(oval(4.0, 3.62), 0.8, [0, 1, 2, 3].map(win)), 2.05); put(rotor, slab(oval(4.27, 3.89), 0.6, [oval(4.08, 3.7)]), 2.05);
  // output bearing: crossed rollers in their race
  put(g, slab(round(nR, bar(5.02, 5.52, 0.2)), 0.5), 3.55); put(g, slab(oval(5.95), 0.62, [oval(5.62)]), 3.55);
  // behind the motor: the brake star and its solenoid pin; the encoder disc with its slots, the read head on its small board
  put(rotor, slab(cogs(big ? 8 : 6, 2.2, 3.0, 0.4), 0.3), -4.35); put(g, cyl(0.62, 1.7, 10), -4.35, { z: 4.5, rot: [PI / 2, 0, 0] }); put(g, cyl(0.2, 1.0, 6), -4.35, { z: 3.3, rot: [PI / 2, 0, 0] });
  put(rotor, slab(oval(3.4), 0.1, round(nE, bar(2.7, 3.2, 0.13))), -5.3); put(g, box(1.5, 1.0, 1.1), -5.3, { x: 3.2 }); put(g, box(2.6, 0.14, 2.2), -5.76, { x: 3.4 });
  return { rotor: rotor.group, out: out.group };
}

export function arm(pen) {
  const d = new Sheet(pen), B = d.child([-19, -34, 0]), L1 = 32, L2 = 28;
  // base: the flange with its ring of bolts, washers and two dowels; the pedestal and its gussets; inside it the first joint's drive
  B.add(cyl(15, 1.6, 40), { at: [0, 0.8, 0], ...H }).add(slab(finned(11.5, 12, 0.2), 11.4), { at: [0, 7.3, 0], ...H }).add(cyl(11.5, 1.6, 36, 8.9), { at: [0, 13.8, 0], ...H });
  B.add(slab(round(8, gon(13.1, 0.8), PI / 8), 0.7), { at: [0, 2.1, 0] }).add(slab(round(8, gon(13.1, 1.25, 12), PI / 8), 0.16), { at: [0, 1.68, 0] }).add(slab(round(2, gon(13.1, 0.5, 8), PI / 4), 1.9), { at: [0, 0.9, 0] });
  for (const a of [0.26, -0.26, 1.31, -1.31, 2.36, -2.36]) B.add(plate([[11.4, 1.6], [14.4, 1.6], [11.4, 6.4]], 0.7), { rot: [0, a, 0], ...H });
  const j1 = drive(B, [0, 12.2, 0], [0, PI, 0], 1.3);
  // junction box at the back; in it the safety controller, the one board our kernel runs on (three chips, a connector), on its standoffs
  B.add(box(9.6, 10.4, 8.8), { at: [-14.6, 7.8, 0], ...H });
  B.add(box(7.4, 6.6, 0.25), { at: [-14.9, 9.2, -1.6], as: 'hot' }).add(box(2.3, 2.3, 0.45), { at: [-16.2, 10.5, -1.25], as: 'hot' }).add(box(1.5, 1.5, 0.4), { at: [-13.4, 10.9, -1.28], as: 'hot' }).add(box(2.6, 1.3, 0.4), { at: [-16.0, 7.4, -1.28], as: 'hot' }).add(box(1.0, 4.4, 1.0), { at: [-12.0, 8.3, -1.0], as: 'hot' });
  B.many(() => cyl(0.22, 2.7, 6), [[-18.1, 6.4, -3.05, PI / 2], [-11.7, 6.4, -3.05, PI / 2], [-18.1, 12, -3.05, PI / 2], [-11.7, 12, -3.05, PI / 2]]);
  B.add(box(6.2, 0.3, 1.8), { at: [-15.6, 2.9, 2.9] }); for (let i = 0; i < 6; i++) B.add(box(0.8, 1.1, 1.5), { at: [-18.1 + i, 3.6, 2.9] });                                  // terminal block on its rail
  B.add(tube([[-11.5, 8.0, -1.0], [-10.2, 6.8, -0.9], [-8, 5.4, -0.4], [-5.5, 4.75, 0]], 0.2, 5));                                                                               // from the board to the first joint's encoder
  // cable entry: a multi-pin connector (plate, shell, insert, pins) and a gland with the supply cable; from both the loom runs under the drive and up its shaft
  B.add(box(0.4, 4, 4), { at: [-19.6, 10, 0], ...H }).add(cyl(1.7, 1.9, 20), { at: [-20.7, 10, 0], rot: [0, 0, PI / 2], ...H }).add(cyl(1.35, 0.4, 16), { at: [-20.4, 10, 0], rot: [0, 0, PI / 2] }).add(slab([...round(8, gon(0.9, 0.15)), ...round(3, gon(0.38, 0.15))], 1.5), { at: [-20.7, 10, 0], rot: [0, 0, PI / 2] });
  B.add(cyl(1.15, 0.7, 6), { at: [-16.6, 4.6, -4.75], rot: [PI / 2, 0, 0] }).add(cyl(0.75, 1.8, 10, 1.0), { at: [-16.6, 4.6, -6], rot: [PI / 2, 0, 0] }).add(tube([[-16.6, 4.6, -6.6], [-16.7, 4.2, -7.8], [-17, 2.4, -8.4], [-17.2, 0.9, -8], [-16.4, 0.75, -10.5], [-13.5, 0.75, -12.6]], 0.7, 6));
  for (let i = 0; i < 4; i++) { const k = (i - 1.5) * 0.5, up = [[-0.8, 2.7, k * 0.6], [k * 0.7, 4.6, 0], [k * 0.7, 12, 0]];
    B.add(tube(i < 2 ? [[-19.2, 10, k], [-18.3, 9.4, -2.6], [-17.6, 6.4, -3.3], [-14.6, 3.6, -2.2 + k], [-10, 2.7, k], [-4, 2.5, k], ...up] : [[-16.6, 4.6, -4.6], [-16.2 + k, 4.1, -3.2], [-14, 3.1, -1.6 + k], [-10, 2.7, k], [-4, 2.5, k], ...up], 0.24, 5)); }

  // turret on the first joint: turntable, the saddle that carries the shoulder drive, the cover over the cable loop behind it
  const T = B.child([0, 18.95, 0]);
  T.add(cyl(9.4, 1.5, 36), { at: [0, 0.75, 0], ...H }).add(box(11.6, 5.4, 13.2), { at: [0, 4.2, -3.8], ...H }).add(cyl(4.4, 2.6, 24), { at: [0, 10, -9.1], rot: [PI / 2, 0, 0], ...H });
  const j2 = drive(T, [0, 10, 0.5], [PI / 2, 0, 0], 1.2);
  for (let i = 0; i < 4; i++) { const k = (i - 1.5) * 0.55; T.add(tube([[k * 0.6, -7.5, 0], [k * 0.6, 0.6, 0], [k * 0.8, 2.1, -1.8], [k, 2.15, -6.2], [k, 3.4, -9.3], [k * 0.9, 7.6, -9.7], [k * 0.6, 9.9, -8.7], [k * 0.5, 10, -6], [k * 0.5, 10, 4.4]], 0.24, 5)); }

  // upper arm: a hollow casting (a web between two bosses) on the shoulder's flange; ribs across it, the loom and its tie points
  const U = T.child([0, 10, 0]), zu = 10.25;
  U.add(cyl(8.3, 6.3, 40), { at: [0, 0, zu], rot: [PI / 2, 0, 0], ...H }).add(cyl(7.2, 6.3, 40), { at: [0, L1, zu], rot: [PI / 2, 0, 0], ...H }).add(web(8.1, 7.0, L1, 5.5), { at: [0, 0, zu], ...H });
  for (const y of [9.5, 13, 16.5, 20, 23.5]) U.add(box(11.2, 0.4, 1.5), { at: [0, y, 8.3] }); for (const x of [-5.6, 5.6]) U.add(box(0.4, 14.4, 1.5), { at: [x, 16.5, 8.3] });
  for (let i = 0; i < 4; i++) { const k = (i - 1.5) * 0.8; U.add(tube([[k * 0.3, 0, 3.6], [k * 0.3, 0, 7.6], [k * 0.5, 0.9, 9.9], [k, 4, 10.6], [k, 10, 10.6], [k, L1 - 10, 10.6], [k, L1 - 4, 10.6], [k * 0.5, L1 - 0.9, 9.9], [k * 0.3, L1, 7.6], [k * 0.3, L1, 3.5]], 0.26, 5)); }
  for (const y of [6.5, 16.5, 26]) U.add(box(4.2, 0.9, 1.1), { at: [0, y, 10.7] }).many(() => cyl(0.22, 1.6, 6), [[-1.85, y, 11, PI / 2], [1.85, y, 11, PI / 2]]);

  // forearm: the elbow drive in its housing (its flange bolted to the upper arm), the tapering casting, the duct that takes the loom round the back of the joint
  const F = U.child([0, L1, 0]), j3 = drive(F, [0, 0, 1.15], [PI / 2, 0, 0], 1.05);
  F.add(web(6.0, 4.0, L2, 7.4), { at: [0, 0, 0.2], rot: [0, 0, -PI / 2], ...H }).add(cyl(4.1, 7.4, 28), { at: [L2, 0, 0.2], rot: [PI / 2, 0, 0], ...H });
  F.add(cyl(3.6, 2.4, 24), { at: [0, 0, -7.3], rot: [PI / 2, 0, 0], ...H }).add(box(9, 4.2, 5), { at: [4.5, 0, -6], ...H }).add(cyl(2.4, 1.7, 20), { at: [L2, 0, -4.2], rot: [PI / 2, 0, 0], ...H }).add(box(4.6, 2.8, 1.6), { at: [L2 - 2.3, 0, -4.25], ...H });
  for (const [x, h] of [[10, 7.6], [13.5, 7.1], [17, 6.6], [20.5, 6.1]]) F.add(box(0.4, h, 1.6), { at: [x, 0, -2.3] }); F.add(box(10.9, 0.4, 1.6), { at: [15.25, 0, -2.3] });
  for (let i = 0; i < 4; i++) { const k = (i - 1.5) * 0.7; F.add(tube([[0, k * 0.3, 4.6], [0, k * 0.3, -5.5], [0.6, k * 0.4, -7.5], [3.4, k * 0.7, -7.6], [7.4, k, -5.6], [10.5, k, -1.6], [13.5, k, 0.2], [L2 - 7, k, 0.2], [L2 - 3.6, k * 0.6, -1.6], [L2 - 1.6, k * 0.4, -4.3], [L2 - 0.2, k * 0.35, -4.6], [L2, k * 0.35, -3.2], [L2, k * 0.35, 2.4]], 0.24, 5)); }
  for (const x of [14.5, 20.5]) F.add(box(0.9, 3.8, 1.1), { at: [x, 0, 0.5] }).many(() => cyl(0.2, 1.6, 6), [[x, -1.65, 0.8, PI / 2], [x, 1.65, 0.8, PI / 2]]);

  // wrist: the pitch drive in the forearm's end; on its flange a cranked body with the roll drive; on that the last drive, whose flange is the tool flange
  const j4 = drive(F, [L2, 0, 0.9], [PI / 2, 0, 0], 0.62), W = F.child([L2, 0, 0]);
  W.add(cyl(3.6, 1.2, 28), { at: [0, 0, 5.05], rot: [PI / 2, 0, 0], ...H }).add(box(7, 5, 1.2), { at: [3.5, 0, 5.05], ...H }).add(box(2.4, 6.8, 9), { at: [5.8, 0, 1.15], ...H });
  for (const k of [-0.3, 0.3]) W.add(tube([[0, k, 1.6], [0, k, 4.2], [1.6, k, 5.1], [4.6, k, 4.4], [6.2, k, 1.2], [7.6, k, 0], [12.5, k, 0]], 0.2, 5));
  const j5 = drive(W, [10.86, 0, 0], [0, 0, -PI / 2], 0.56), N = W.child([13.75, 0, 0]);
  N.add(cyl(2.9, 1.8, 24), { at: [0.9, 0, 0], rot: [0, 0, PI / 2], ...H });
  const j6 = drive(N, [4.9, -0.5, 0], [PI, 0, 0], 0.54), G = N.child([4.9, -3.28, 0]);

  // gripper: adapter and body; the motor and its pinion, the lead screw (left- and right-handed) with its gear, the rails; two fingers on their carriages
  G.add(cyl(3, 0.7, 28), { at: [0, -0.35, 0], ...H }).add(box(13, 5.6, 5), { at: [0, -3.5, 0], ...H });
  G.add(cyl(1.05, 4.5, 14), { at: [0.75, -2.2, 0], rot: [0, 0, PI / 2] }).add(cyl(0.85, 0.5, 10), { at: [-1.75, -2.2, 0], rot: [0, 0, PI / 2] }).add(tube([[0, 1.2, 0], [0, -0.7, 0], [-0.9, -1.1, 0.7], [-2.5, -1.6, 0.5], [-2.1, -2.2, 0]], 0.16, 5));
  G.many(() => cyl(0.18, 12.4, 6), [[0, -5.7, 1.7, 0, 0, PI / 2], [0, -5.7, -1.7, 0, 0, PI / 2]]).many(() => box(0.5, 1.3, 1.3), [[-6.1, -4.6, 0], [6.1, -4.6, 0]]);
  const pin = G.child([0, -2.2, 0]), scr = G.child([0, -4.6, 0]);
  pin.add(cyl(0.2, 2.7, 6), { at: [4.35, 0, 0], rot: [0, 0, PI / 2] }).add(slab(cogs(8, 0.55, 0.9), 0.6), { at: [5.3, 0, 0], rot: [0, 0, PI / 2] });
  scr.add(cyl(0.26, 12.2, 6), { rot: [0, 0, PI / 2] }).add(slab(cogs(14, 1.18, 1.5), 0.6), { at: [5.3, 0, 0], rot: [0, 0, PI / 2] });
  for (const sg of [1, -1]) scr.add(tube(Array.from({ length: 41 }, (_, i) => [sg * (0.3 + i * 0.105), Math.cos((i * PI) / 4) * 0.42, Math.sin((i * PI) / 4) * 0.42]), 0.09, 3));
  const fin = [1, -1].map((sg) => { const f = G.child([sg * 2.6, 0, 0]); f.add(box(1.5, 2.4, 4), { at: [0, -5.1, 0] }).add(plate([[-0.8 * sg, -6.3], [0.8 * sg, -6.3], [0.8 * sg, -11], [0.1 * sg, -15.5], [-0.8 * sg, -15.5]], 2.4), H).add(box(0.3, 4, 2), { at: [-0.95 * sg, -13.2, 0] }); return f.group; });

  d.done(); d.group.add(veil());
  const wave = (t, p, ph = 0) => Math.sin((t * TAU) / p + ph), RATIO = 22;
  return { group: d.group, size: 68, lift: -6, tick(t) {
    // a calm working motion: waist and shoulder swing, the forearm and the tool keep their own angle to the floor (elbow and wrist make up for the shoulder); each rotor turns as its gear demands
    const a1 = 0.35 * wave(t, 11), lean = 0.5 + 0.25 * wave(t, 8.5, 1.1), fa = -0.6 + 0.3 * wave(t, 7, 2.3), el = fa + lean, pitch = -0.2 + 0.4 * wave(t, 9.5, 0.4) - fa, roll = 0.15 * wave(t, 10.3, 2), turn = 0.5 * wave(t, 7.7, 0.9), c = 2.6 + 0.8 * wave(t, 6.3);
    T.group.rotation.y = a1; U.group.rotation.z = -lean; F.group.rotation.z = el; W.group.rotation.z = pitch; N.group.rotation.x = roll; G.group.rotation.y = turn;
    [[j1, a1], [j2, -lean], [j3, -el], [j4, pitch], [j5, roll], [j6, -turn]].forEach(([j, a]) => { j.out.rotation.y = a; j.rotor.rotation.y = a * RATIO; });
    fin[0].position.x = c; fin[1].position.x = -c; scr.group.rotation.x = (c * TAU) / 0.84; pin.group.rotation.x = (-scr.group.rotation.x * 14) / 8;
  } };
}
