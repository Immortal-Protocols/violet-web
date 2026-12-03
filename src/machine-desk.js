// Three things from the desk and the street, seen through (see drawings.js for the pens and the sheet): a portable Mac
// standing open, a mobile-phone mast at the edge of a town, and a plain phone of another make. Centimetres; the mast is
// a model of one (sixty units high). Only the Mac has a part in the accent: the one chip package it all runs on.
import * as THREE from 'three';
import { Sheet, veil, box, cyl, ball, tube, PI } from './drawings.js';

const flat = (a) => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3));
// a box with faces left out (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z): a sheet or a key drawn by its rim, so it hides nothing under it
const shell = (w, h, d, open = [2, 3]) => { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = b.attributes.position.array, a = []; for (let f = 0; f < 6; f++) if (!open.includes(f)) a.push(...p.subarray(f * 18, f * 18 + 18)); b.dispose(); return flat(a); };
// outlines: a rounded rectangle, a polygon; cut from sheet standing in xy (ext: from z = 0, stand: about z = 0) or lying flat with its y along z (lay: d thick, upwards from 0)
const rr = (w, h, r, x = 0, y = 0) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(x - a + r, y - b); s.lineTo(x + a - r, y - b); s.absarc(x + a - r, y - b + r, r, -PI / 2, 0); s.lineTo(x + a, y + b - r); s.absarc(x + a - r, y + b - r, r, 0, PI / 2); s.lineTo(x - a + r, y + b); s.absarc(x - a + r, y + b - r, r, PI / 2, PI); s.lineTo(x - a, y - b + r); s.absarc(x - a + r, y - b + r, r, PI, PI * 1.5); return s; };
const poly = (pts) => new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
const ext = (s, d, seg = 8) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg });
const stand = (s, d, seg) => ext(s, d, seg).translate(0, 0, -d / 2);
const lay = (s, d, seg) => ext(s, d, seg).rotateX(PI / 2).translate(0, d, 0);
const band = (w, h, r, t, d, x = 0, y = 0) => { const s = rr(w, h, r, x, y); s.holes.push(rr(w - 2 * t, h - 2 * t, Math.max(r - t, 0.01), x, y)); return stand(s, d); };
// a tube wall without ends, and a flat ring: lying (hoop about y, disc facing up) or standing (eye facing +z)
const hoop = (r, h, n = 32) => new THREE.CylinderGeometry(r, r, h, n, 1, true);
const disc = (r1, r2, n = 32) => new THREE.RingGeometry(r1, r2, n).rotateX(-PI / 2);
const eye = (r1, r2, n = 32) => new THREE.RingGeometry(r1, r2, n);
// a straight bar from a to b
const UP = new THREE.Vector3(0, 1, 0);
const strut = (a, b, r = 0.05, n = 4) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), v = B.clone().sub(A), g = cyl(r, v.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, v.clone().normalize())); return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); };
// a flat strap along a path, w wide and t thick: its width lies along `side`, or else square to `up` (a heat pipe, a flat cable)
const strap = (pts, w, t = 0.02, { side, up = [0, 1, 0] } = {}) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = pts.length * 8, rows = [], a = [], U = new THREE.Vector3(...up);
  for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), T = c.getTangent(i / n), s = (side ? new THREE.Vector3(...side) : new THREE.Vector3().crossVectors(U, T)).normalize(), v = new THREE.Vector3().crossVectors(T, s).normalize(); rows.push([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([e, f]) => p.clone().addScaledVector(s, (e * w) / 2).addScaledVector(v, (f * t) / 2))); }
  const quad = (p, q, r, s) => a.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z, p.x, p.y, p.z, r.x, r.y, r.z, s.x, s.y, s.z);
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) quad(rows[i][j], rows[i][(j + 1) % 4], rows[i + 1][(j + 1) % 4], rows[i + 1][j]);
  quad(rows[0][0], rows[0][3], rows[0][2], rows[0][1]); quad(rows[n][0], rows[n][1], rows[n][2], rows[n][3]); return flat(a);
};
// a key cap by its sides only: w by d at the foot, drawn in by i all round at the top, h high
const cap = (w, h, d, i = 0.07) => { const a = [], B = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], T = B.map(([x, z]) => [x - Math.sign(x) * i, z - Math.sign(z) * i]); for (let k = 0; k < 4; k++) { const p = B[k], q = B[(k + 1) % 4], r = T[(k + 1) % 4], t = T[k]; a.push(q[0], 0, q[1], p[0], 0, p[1], t[0], h, t[1], q[0], 0, q[1], t[0], h, t[1], r[0], h, r[1]); } return flat(a); };
const TX = [PI / 2, 0, 0], TZ = [0, 0, PI / 2];   // the turns that lay a cylinder along z, along x

// ── a portable Mac, open: the base a tray with its deck as a frame, the lid leaning back fifteen degrees on the barrel at
//    the back edge. Under the keys the logic board with a bay for each fan, the heat pipe from fin stack to fin stack
//    over the chip package; under the palm rest six cells, the trackpad on its flexures, a speaker box either side.
export function mac(pen) {
  const top = new Sheet(pen), d = top.child([0, 0, 2.6]), spin = [];
  const I = (g, at, rot) => d.add(g, { at, rot }), H = (g, at, rot) => d.add(g, { at, rot, as: 'hull' }), K = (g, at, rot) => d.add(g, { at, rot, as: 'hot' });
  const YB = 0.36, C = (x, z, w, dz, h = 0.08) => I(box(w, h, dz), [x, YB + h / 2, z]);   // the top of the logic board; a part standing on it

  // the base: bottom plate on four feet, the wall all round, the deck as a frame (keyboard well, trackpad and the two speaker grilles cut out of it)
  H(lay(rr(31.3, 22.1, 1.1), 0.08), [0, 0.1, 0]); for (const x of [-13.3, 13.3]) for (const z of [-8.9, 8.9]) H(cyl(0.7, 0.1, 20), [x, 0.05, z]);
  const wall = rr(31.3, 21.2, 1.1, 0, 0.45); wall.holes.push(rr(31.06, 20.96, 0.98, 0, 0.45)); H(lay(wall, 0.87), [0, 0.18, 0]);
  const deck = rr(31.3, 21.2, 1.1, 0, 0.45); deck.holes.push(rr(27.75, 10.85, 0.3, 0, -4.175), rr(13, 8.2, 0.3, 0, 5.85), rr(0.8, 9.4, 0.39, -14.75, -4.2), rr(0.8, 9.4, 0.39, 14.75, -4.2)); H(lay(deck, 0.05), [0, 1.05, 0]);
  // ports in the side walls: on the left the charging slot, two sockets (a tongue in each) and the round jack; on the right the display socket and one more; the vent slots in the back wall
  const port = (s, x, z) => H(stand(s, 0.04), [x, 0.6, z], [0, PI / 2, 0]);
  port(rr(1.7, 0.42, 0.2), -15.65, -7.3); for (const [x, z] of [[-15.65, -5.5], [-15.65, -4.1], [15.65, -5.2]]) { port(rr(0.9, 0.34, 0.16), x, z); H(box(0.04, 0.06, 0.6), [x, 0.6, z]); }
  H(cyl(0.18, 0.04, 14), [-15.65, 0.6, -2.9], TZ); port(poly([[-0.75, 0.26], [0.75, 0.26], [0.75, -0.05], [0.55, -0.26], [-0.55, -0.26], [-0.75, -0.05]]), 15.65, -7);
  for (const s of [1, -1]) H(stand(rr(4.8, 0.3, 0.14), 0.04), [s * 10.2, 0.6, -10.15]);
  // the hinge barrel in the channel behind the deck, its arms to either end
  H(cyl(0.42, 25.6, 10), [0, 0.8, -10.6], TZ); for (const s of [1, -1]) H(cyl(0.3, 1.9, 10), [s * 13.75, 0.8, -10.6], TZ);

  // the lid, on a sheet of its own that leans back about the barrel: the shell, the screen's edge with the notch, the lens in it
  const lid = d.child([0, 0.8, -10.6], [-0.2618, 0, 0]), LW = (u, v, w) => [u, 0.8 + 0.9659 * v + 0.2588 * w, -10.6 - 0.2588 * v + 0.9659 * w];
  const LI = (g, at, rot) => lid.add(g, { at, rot }), LH = (g, at, rot) => lid.add(g, { at, rot, as: 'hull' });
  LH(ext(rr(31.3, 22.07, 1, 0, 10.615), 0.45), [0, 0, -0.8]);
  const scr = new THREE.Shape(); scr.moveTo(-14.92, 1.3); scr.lineTo(14.92, 1.3); scr.absarc(14.92, 1.5, 0.2, -PI / 2, 0); scr.lineTo(15.12, 20.55); scr.absarc(14.52, 20.55, 0.6, 0, PI / 2); scr.lineTo(1.8, 21.15); scr.lineTo(1.8, 20.73); scr.absarc(1.6, 20.73, 0.2, 0, -PI / 2, true);
  scr.lineTo(-1.6, 20.53); scr.absarc(-1.6, 20.73, 0.2, -PI / 2, -PI, true); scr.lineTo(-1.8, 21.15); scr.lineTo(-14.52, 21.15); scr.absarc(-14.52, 20.55, 0.6, PI / 2, PI); scr.lineTo(-15.12, 1.5); scr.absarc(-14.92, 1.5, 0.2, PI, PI * 1.5);
  LH(ext(scr, 0.012), [0, 0, -0.35]); LH(cyl(0.1, 0.012, 12), [0, 20.84, -0.344], TX);
  // in the lid: the display as three thin sheets, the light strips along its foot with their board, the camera at the notch and its long flat cable, the antenna strips in the barrel
  LI(shell(30.24, 19.85, 0.03, [4, 5]), [0, 11.225, -0.4]); LI(shell(29.9, 19.5, 0.03, [4, 5]), [0, 11.225, -0.49]); LI(shell(30.24, 19.85, 0.03, [4, 5]), [0, 11.225, -0.58]);
  LI(box(1, 0.46, 0.2), [0, 20.84, -0.56]); LI(cyl(0.16, 0.14, 12), [0, 20.84, -0.42], TX); LI(box(0.26, 0.2, 0.1), [0.8, 20.84, -0.45]); LI(box(0.14, 0.14, 0.08), [-0.75, 20.84, -0.44]); LI(box(0.3, 19.9, 0.02), [0, 10.65, -0.68]);
  LI(box(16, 0.44, 0.04), [0, 0.38, -0.56]); for (const x of [-7.2, -4.4, 4.4, 7.2]) LI(box(0.7, 0.2, 0.02), [x, 0.7, -0.54]);
  for (const s of [1, -1]) {
    LI(box(14.6, 0.42, 0.04), [s * 7.55, 1, -0.52]); for (let i = 0; i < 6; i++) LI(box(0.34, 0.1, 0.06), [s * (1.4 + i * 2.4), 1.17, -0.47]);
    LI(box(1.3, 0.3, 0.06), [s * 3.6, 0.38, -0.51]); LI(box(1.3, 0.22, 0.06), [s * 1.6, 0.38, -0.51]); LI(box(5.6, 0.26, 0.03), [s * 5.8, 0.05, 0.12]);
    // the clutch at each end of the barrel: its shaft, the leaf screwed into the lid, the leaf and post on the base
    LI(cyl(0.2, 2.6, 8), [s * 12.3, 0, 0], TZ); LI(box(0.5, 0.3, 0.7), [s * 13.4, 0.1, -0.37]); LI(box(2.2, 1.5, 0.05), [s * 13.2, 0.75, -0.72]); for (const [dx, y] of [[-0.6, 0.5], [0.6, 0.5], [0, 1.15]]) LI(cyl(0.11, 0.05, 6), [s * 13.2 + dx, y, -0.69], TX);
    I(box(1.4, 0.05, 0.7), [s * 14.45, 0.205, -10.6]); I(box(0.3, 0.75, 0.4), [s * 14.9, 0.605, -10.55]); I(cyl(0.1, 0.04, 6), [s * 14.05, 0.25, -10.6]);
    // through the hinge: a display cable from the board up into the lid, and the lead of an antenna
    I(strap([[s * 1.6, 0.47, -9.35], [s * 1.6, 0.6, -9.8], [s * 1.6, 0.72, -10.2], [s * 1.6, 0.74, -10.58], LW(s * 1.6, 0.15, -0.52), LW(s * 1.6, 0.4, -0.52)], 1.1, 0.02, { side: [1, 0, 0] }));
    I(tube([LW(s * 3.1, 0.05, 0.12), [s * 3.2, 0.72, -10.15], [s * 3.8, 0.55, -9.75], [s * 4.4, 0.5, -9.3]], 0.035, 4));
  }

  // the keys, each a low box drawn by its rim: fourteen half-height at the back, then 14, 14, 13, 12, and the bottom row of seven with the four arrows (78)
  const key = (x, z, w, dz) => I(cap(w, 0.08, dz, 0.06), [x + w / 2, 1.04, z + dz / 2]), U = 1.6, n = (k, w = U) => Array(k).fill(w);
  for (const [z, dz, ws] of [[-9.35, 0.85, n(14, 1.668)], [-8.2, U, [...n(13), 2.55]], [-6.3, U, [2.55, ...n(13)]], [-4.4, U, [3.025, ...n(11), 3.025]], [-2.5, U, [3.975, ...n(10), 3.975]], [-0.6, U, [U, U, U, 2.075, 9.2, 2.075, U]]]) { let x = -13.625; for (const w of ws) { key(x, z, w, dz); x += w + 0.3; } }
  key(8.225, 0.25, U, 0.75); key(10.125, -0.6, U, 0.75); key(10.125, 0.25, U, 0.75); key(12.025, 0.25, U, 0.75);
  // the trackpad plate hung on a flexure at each corner, the actuator under its back edge, its flat cable and the keyboard's down to the board
  I(shell(12.9, 0.1, 8.1), [0, 1.03, 5.85]); I(box(3.2, 0.22, 1), [0, 0.87, 2.7]); for (const s of [1, -1]) for (const z of [2.3, 9.4]) { I(box(1.5, 0.03, 0.5), [s * 6.9, 1, z]); I(cyl(0.12, 0.07, 6), [s * 7.4, 1.015, z]); }
  I(strap([[0.8, 0.97, 2.05], [0.8, 0.9, 1.5], [0.8, 0.62, 0.3], [0.8, 0.5, -0.6], [0.8, 0.49, -0.9]], 0.9, 0.02, { side: [1, 0, 0] })); I(strap([[3.4, 0.97, 0.95], [3.4, 0.9, 0.3], [3.4, 0.6, -0.5], [3.4, 0.5, -0.9]], 1.4, 0.02, { side: [1, 0, 0] }));

  // the logic board: a wide plate with a bay cut out for each fan, a screw at its corners
  I(lay(poly([[-7.2, -9.7], [7.2, -9.7], [7.2, -2.95], [13.2, -2.95], [13.2, -8.9], [15.3, -8.9], [15.3, -0.5], [-15.3, -0.5], [-15.3, -8.9], [-13.2, -8.9], [-13.2, -2.95], [-7.2, -2.95]]), 0.06), [0, 0.3, 0]);
  for (const [x, z] of [[6.8, -8.3], [6.8, -0.95], [14.9, -0.95], [14.9, -8.5], [10.2, -0.95]]) for (const s of [1, -1]) I(cyl(0.14, 0.05, 6), [s * x, YB + 0.025, z]);
  // THE CHIP: the package, its lid, and the ring of capacitors round the lid
  const HZ = -5.5; K(box(3.4, 0.06, 2.5), [0, YB + 0.03, HZ]); K(box(2.6, 0.1, 1.8), [0, YB + 0.11, HZ]);
  for (const s of [1, -1]) { for (let i = 0; i < 8; i++) K(box(0.16, 0.05, 0.09), [-1.33 + i * 0.38, YB + 0.085, HZ + s * 1.08]); for (let i = 0; i < 4; i++) K(box(0.09, 0.05, 0.16), [s * 1.5, YB + 0.085, HZ - 0.6 + i * 0.4]); }
  // over it the cold plate (by its rim) on four sprung screws, and the heat pipe from one fin stack across the plate to the other
  I(shell(4.2, 0.05, 3.95), [0, 0.545, -5.975]); for (const s of [1, -1]) for (const z of [-4.35, -6.65]) { I(box(0.5, 0.05, 0.5), [s * 2.35, 0.545, z]); I(cyl(0.13, 0.2, 8), [s * 2.35, 0.67, z]); I(cyl(0.07, 0.16, 6), [s * 2.35, 0.44, z]); }
  I(strap([[-12.6, -9.45], [-10.2, -9.45], [-7.9, -9.45], [-6.3, -9.2], [-4.7, -8.1], [-3.2, -7.5], [0, -7.5], [3.2, -7.5], [4.7, -8.1], [6.3, -9.2], [7.9, -9.45], [10.2, -9.45], [12.6, -9.45]].map(([x, z]) => [x, 0.64, z]), 0.7, 0.14));
  // memory either side of it, storage beyond, the power stage in front (a row of coils, three regulators), small parts in rows, the sockets along the front edge and the back
  for (const s of [1, -1]) { C(s * 3.55, HZ, 1.5, 1.9, 0.1); C(s * 5.9, -7, 1.4, 1.7, 0.1); C(s * 5.9, -4.9, 1.4, 1.7, 0.1); for (let i = 0; i < 6; i++) C(s * 4.75, -6.65 + i * 0.46, 0.3, 0.16, 0.07); C(s * 4.4, -9.15, 1.3, 0.8, 0.12); C(s * 1.6, -9.35, 1.3, 0.4, 0.1); }
  for (let i = 0; i < 8; i++) C(-3.15 + i * 0.9, -3.55, 0.45, 0.45, 0.24); C(-1.9, -2.6, 0.9, 0.9); C(0.1, -2.6, 0.7, 0.7); C(1.9, -2.6, 1.1, 0.8); for (let i = 0; i < 12; i++) C(-3.3 + i * 0.6, -1.75, 0.16, 0.3, 0.07);
  C(-3, -0.9, 2.4, 0.5, 0.16); C(0.8, -0.9, 1.1, 0.35, 0.12); C(3.4, -0.9, 1.6, 0.35, 0.12); C(5.8, -1, 0.8, 0.35, 0.12);
  // the wings of the board: a chip for each socket, an amplifier, a row of small parts, the plugs of fan and speaker; the sockets themselves behind their slots
  for (const s of [1, -1]) { C(s * 11.8, -1.9, 0.8, 0.8); C(s * 9.4, -2, 0.6, 0.6); C(s * 8, -2.55, 0.6, 0.3, 0.12); C(s * 14.2, -0.9, 0.9, 0.3, 0.12); C(s * 13.9, -6.4, 0.5, 0.7); C(s * 13.9, -4.6, 0.5, 0.7); for (let i = 0; i < 7; i++) C(s * (8.3 + i * 0.55), -1.1, 0.16, 0.3, 0.07); }
  I(box(1, 0.44, 1.8), [-14.95, 0.6, -7.3]); for (const [x, z] of [[-14.9, -5.5], [-14.9, -4.1], [14.9, -5.2]]) I(box(1.1, 0.42, 0.95), [x, 0.59, z]); I(cyl(0.22, 1.3, 10), [-14.85, 0.6, -2.9], TZ); I(box(1.2, 0.48, 1.6), [14.85, 0.62, -7]);

  // a fan in each bay: the housing (floor, wall, the rim of its cover, the mouth towards the fins), the fin stack in its shroud at the vent, and on a sheet of its own the hub with twenty blades
  const fan = (sx, w) => {
    const cx = sx * 10.2, cz = -6, y = 0.56;
    I(cyl(2.75, 0.03, 32), [cx, 0.235, cz]); I(hoop(2.75, 0.62), [cx, y, cz]); I(disc(2.3, 2.75), [cx, 0.87, cz]); for (const s of [1, -1]) I(box(0.04, 0.62, 1.9), [cx + s * 2.55, y, -8]);
    for (const a of [0.9, 2.24]) { I(cyl(0.26, 0.03, 10), [cx + Math.cos(a) * 2.97, 0.235, cz + Math.sin(a) * 2.97]); I(cyl(0.13, 0.08, 6), [cx + Math.cos(a) * 2.97, 0.29, cz + Math.sin(a) * 2.97]); }
    I(shell(5.14, 0.62, 1, [4, 5]), [cx, y, -9.45]); for (let i = 0; i < 14; i++) I(box(0.03, 0.56, 0.96), [cx - 2.34 + i * 0.36, y, -9.45]);
    I(tube([[sx * 8.6, 0.3, -3.8], [sx * 8.3, 0.32, -3.3], [sx * 8, 0.44, -2.85], [sx * 8, 0.47, -2.55]], 0.035, 4));
    const r = d.child([cx, y, cz]); r.add(cyl(0.8, 0.44, 20)).add(cyl(0.34, 0.02, 12), { at: [0, 0.23, 0] }).add(hoop(2.25, 0.04), { at: [0, 0.2, 0] });
    for (let i = 0; i < 20; i++) { const b = (i / 20) * PI * 2; r.add(box(1.05, 0.4, 0.03), { at: [Math.cos(b) * 1.72, 0, Math.sin(b) * 1.72], rot: [0, -b + sx * 0.5, 0] }); }
    spin.push([r.group, w]);
  };
  fan(-1, 3); fan(1, -3.6);

  // the battery: two large cells under the trackpad, two smaller each side, every one with the seam of its pouch; their tabs to the long board behind them, its chips, and the wide flat cable up to the logic board
  for (const s of [1, -1]) {
    I(box(6.45, 0.42, 8.7), [s * 3.375, 0.41, 5.65]); I(box(5.6, 0.01, 7.8), [s * 3.375, 0.625, 5.65]); for (const zc of [2.7, 7.6]) { I(box(6, 0.58, 4.6), [s * 10, 0.49, zc]); I(box(5.2, 0.01, 3.8), [s * 10, 0.785, zc]); }
    for (const x of [2.2, 4.6]) I(box(0.45, 0.02, 1.05), [s * x, 0.26, 0.8]); for (const x of [8.5, 11.5]) I(box(0.45, 0.02, 0.3), [s * x, 0.26, 0.3]); I(box(0.22, 0.02, 5.3), [s * 6.8, 0.26, 2.95]); I(box(0.3, 0.02, 0.3), [s * 7, 0.26, 5.45]);
    // a speaker box beside the cells: slots, two drivers, its lead
    I(box(1.85, 0.6, 9), [s * 14.4, 0.5, 5]); for (let i = 0; i < 6; i++) I(box(1.2, 0.012, 0.12), [s * 14.4, 0.806, 1.1 + i * 0.42]); for (const z of [5.4, 7.6]) I(cyl(0.62, 0.012, 20), [s * 14.4, 0.806, z]);
    I(tube([[s * 14.3, 0.5, 0.5], [s * 14.3, 0.5, 0.1], [s * 14.25, 0.48, -0.4], [s * 14.2, 0.47, -0.78]], 0.04, 4));
  }
  I(box(25.6, 0.05, 0.42), [0, 0.225, 0.1]); for (const x of [-5.2, 2, 5.6]) I(box(0.5, 0.06, 0.3), [x, 0.28, 0.1]);
  I(strap([[-3, 0.26, 0.05], [-3, 0.36, -0.3], [-3, 0.52, -0.55], [-3, 0.54, -0.85]], 2, 0.02, { side: [1, 0, 0] }));

  top.done(); top.group.add(veil());
  return { group: top.group, size: 28, lift: 8.8, tick(t) { for (const [g, w] of spin) g.rotation.y = t * w; } };
}

// ── a mobile-phone mast: three legs, a ring every five and braces in every bay; near the top two triangular headframes
//    with three sector panels each (bracket, radio unit and jumpers behind every panel), a microwave dish on a side arm
//    lower down, rod and beacon on top; down one face the cable ladder with the feeders, on another the climbing
//    ladder; at the foot the pad, the cabinet the feeders end in, and the fence.
export function tower(pen) {
  const d = new Sheet(pen), I = (g, at, rot) => d.add(g, { at, rot }), H = (g, at, rot) => d.add(g, { at, rot, as: 'hull' });
  const Y0 = 0.4, R = (y) => (3.2 - (2 * y) / 60) / Math.sqrt(3), AZ = [-PI / 3, PI / 3, PI], S = [0, (2 * PI) / 3, (4 * PI) / 3], RC = 2.5;   // the pad's top; how far a leg stands from the axis at height y; where the legs stand, where the faces look; the headframes' corners
  const leg = (i, y, k = 0) => { const a = AZ[i % 3], r = R(y) + k; return [Math.cos(a) * r, Y0 + y, Math.sin(a) * r]; };
  const W = (j, r, y, t = 0) => { const a = S[j % 3]; return [r * Math.cos(a) - t * Math.sin(a), Y0 + y, r * Math.sin(a) + t * Math.cos(a)]; };   // out from the axis the way face j looks, y above the pad, t along the face
  const F = (j, y, t = 0, out = 0) => W(j, R(y) / 2 + out, y, t);                                                                                   // a place on face j (or off it)

  // the lattice: legs on bolted foot plates, rings, braces (crossed in the lower half, single above), flanges where the sections join
  for (let i = 0; i < 3; i++) {
    I(strut(leg(i, 0), leg(i, 60), 0.1, 5)); const f = leg(i, 0); I(box(0.9, 0.08, 0.9), [f[0], Y0 + 0.04, f[2]], [0, -AZ[i], 0]); for (const [u, v] of [[0.32, 0.32], [-0.32, -0.32]]) I(cyl(0.05, 0.22, 6), [f[0] + u * Math.cos(AZ[i]) - v * Math.sin(AZ[i]), Y0 + 0.15, f[2] + u * Math.sin(AZ[i]) + v * Math.cos(AZ[i])]);
    for (const y of [20, 40]) I(cyl(0.2, 0.12, 8), leg(i, y));
    for (let y = 5; y <= 60; y += 5) I(strut(leg(i, y), leg(i + 1, y), 0.045, 4));
    for (let b = 0; b < 12; b++) { const y = b * 5, both = b < 6, odd = (b + i) % 2; if (both || odd) I(strut(leg(i, y), leg(i + 1, y + 5), 0.032, 3)); if (both || !odd) I(strut(leg(i + 1, y), leg(i, y + 5), 0.032, 3)); }
  }
  // on top: the plate, the lightning rod on its collar, the beacon
  I(cyl(R(60) + 0.14, 0.08, 3), [0, Y0 + 60.04, 0], [0, PI / 6, 0]); I(cyl(0.05, 4.6, 5, 0.012), [0, Y0 + 62.38, 0]); I(cyl(0.14, 0.16, 8), [0, Y0 + 60.16, 0]);
  I(cyl(0.04, 0.5, 5), [0.2, Y0 + 60.33, -0.3]); I(cyl(0.2, 0.3, 12), [0.2, Y0 + 60.73, -0.3]); I(ball(0.2, 10), [0.2, Y0 + 60.9, -0.3]);

  // the cable ladder up face 0 and the climbing ladder up face 1
  for (const s of [1, -1]) { I(strut(F(0, 4.6, s * 0.32, 0.14), F(0, 52, s * 0.32, 0.14), 0.03, 4)); I(strut(F(1, 3, s * 0.21, 0.16), F(1, 58.5, s * 0.21, 0.16), 0.03, 4)); }
  for (let y = 5; y <= 51; y += 2) I(strut(F(0, y, -0.32, 0.14), F(0, y, 0.32, 0.14), 0.022, 3));
  for (let y = 3.6; y <= 58.2; y += 2.4) I(strut(F(1, y, -0.21, 0.16), F(1, y, 0.21, 0.16), 0.022, 3));

  // two headframes: a triangle of bars above and below, tied to each leg; at each corner a pipe with its panel, tilted a little down
  [53.5, 43].forEach((yc, L) => {
    for (const dy of [-2.7, 2.7]) for (let j = 0; j < 3; j++) { I(strut(W(j, RC, yc + dy), W(j + 1, RC, yc + dy), 0.05, 4)); I(strut(leg(j, yc + dy), leg(j, yc + dy, RC / 2 - R(yc + dy)), 0.045, 4)); }
    for (let j = 0; j < 3; j++) {
      const s = d.child([0, Y0 + yc, 0], [0, -S[j], 0]), p = s.child([RC + 0.75, 0, 0], [0, 0, -0.087]);
      s.add(cyl(0.07, 7.6, 6), { at: [RC, 0, 0] }).add(box(0.7, 0.14, 0.34), { at: [RC + 0.42, 3, 0] }).add(box(0.18, 0.14, 0.34), { at: [RC + 0.155, -3, 0] });
      p.add(box(0.5, 8, 1.6), { as: 'hull' }); for (const y of [-3.75, 3.75]) p.add(box(0.52, 0.04, 1.62), { at: [0, y, 0], as: 'hull' }); for (const z of [-0.4, 0.4]) p.add(cyl(0.07, 0.24, 6), { at: [0, -4.12, z] });
      // the radio unit behind the panel on the same pipe, its fins, and two jumpers looping down and up into the panel's foot
      s.add(box(0.5, 1.8, 1), { at: [RC - 0.42, -0.6, 0] }).add(box(0.1, 0.4, 0.3), { at: [RC - 0.12, -0.6, 0] }); for (let k = 0; k < 4; k++) s.add(box(0.12, 1.6, 0.03), { at: [RC - 0.73, -0.6, -0.36 + k * 0.24] });
      for (const z of [-1, 1]) s.add(tube([[RC - 0.42, -1.5, z * 0.12], [RC - 0.42, -2.7, z * 0.12], [RC - 0.36, -3.8, z * 0.3], [RC - 0.1, -4.85, z * 0.4], [RC + 0.2, -5.05, z * 0.4], [RC + 0.37, -4.75, z * 0.4], [RC + 0.385, -4.24, z * 0.4]], 0.045, 5));
      // its feeder: up the ladder, then across (through the mast for the two far sectors) to the foot of the radio unit
      const k = L * 3 + j, o = -0.24 + k * 0.08, ye = yc - 3.3, end = [W(j, RC - 0.8, yc - 2.3), W(j, RC - 0.6, yc - 1.5)];
      I(strut(F(0, 5.6, o, 0.2), F(0, ye - 1, o, 0.2), 0.04, 3));
      I(tube(j ? [F(0, ye - 1, o, 0.2), F(0, ye, o, 0.2), F(0, ye + 0.5, o * 0.5, -0.25), [0, Y0 + ye + 0.75, 0], W(j, 0.95, yc - 2.75, j === 1 ? 0.4 : 0), ...end] : [F(0, ye - 1, o, 0.2), F(0, ye, o, 0.2), W(0, 1.25, yc - 2.65, o * 0.5), ...end], 0.04, 3));
    }
  });

  // the dish on its side arm off leg 1: arms and stay, the pipe, the mount, the back of the reflector and the drum (the feed inside), and its cable along the ring to the ladder
  const dc = d.child([0, Y0 + 35.8, 0], [0, -AZ[1], 0]), Wd = (r, y, t = 0) => [r * Math.cos(AZ[1]) - t * Math.sin(AZ[1]), Y0 + y, r * Math.sin(AZ[1]) + t * Math.cos(AZ[1])];
  dc.add(strut([R(35), -0.8, 0], [2.42, -0.8, 0], 0.045, 4)).add(strut([R(36.6), 0.8, 0], [2.42, 0.8, 0], 0.045, 4)).add(strut([R(33.4), -2.4, 0], [2.3, -0.8, 0], 0.035, 3)).add(cyl(0.07, 2.6, 6), { at: [2.42, 0, 0] }).add(box(0.34, 0.7, 0.34), { at: [2.62, 0, 0] });
  dc.add(cyl(0.3, 0.5, 28, 1.3), { at: [3.04, 0, 0], rot: [0, 0, -PI / 2], as: 'hull' }).add(cyl(1.3, 0.7, 28), { at: [3.64, 0, 0], rot: [0, 0, -PI / 2], as: 'hull' }).add(cyl(0.05, 0.75, 6), { at: [3.4, 0, 0], rot: TZ }).add(cyl(0.14, 0.06, 12), { at: [3.8, 0, 0], rot: TZ });
  I(strut(F(0, 5.6, 0.24, 0.2), F(0, 34, 0.24, 0.2), 0.04, 3)); I(tube([F(0, 34, 0.24, 0.2), F(0, 34.75, 0.25, 0.2), F(0, 35.14, 0.55, 0.1), F(0, 35.14, 0.95, 0.06), Wd(1.6, 35.14, -0.1), Wd(2.3, 35.2, -0.13), Wd(2.52, 35.6, -0.13)], 0.04, 3));

  // at the foot: the pad; the cabinet on its plinth (roof, two doors with handle, hinges and louvres, the meter box and its conduit), what stands in it; the bridge that carries the feeders across, and each feeder down into the roof
  const cx = 5.4;
  H(box(11.8, 0.4, 7.6), [1.7, 0.2, 0]); H(box(2, 0.3, 3.4), [cx, Y0 + 0.15, 0]); H(box(1.7, 2.9, 3.1), [cx, Y0 + 1.75, 0]); H(box(1.95, 0.12, 3.35), [cx, Y0 + 3.26, 0]);
  for (const s of [1, -1]) {
    H(box(0.03, 2.66, 1.46), [6.265, Y0 + 1.75, s * 0.76]); H(box(0.07, 0.42, 0.07), [6.31, Y0 + 1.8, s * 0.14]); for (const y of [0.75, 2.75]) H(cyl(0.05, 0.22, 6), [6.28, Y0 + y, s * 1.5]);
    for (const y of [0.65, 0.81, 0.97, 2.45, 2.61, 2.77]) H(box(0.03, 0.05, 1), [6.285, Y0 + y, s * 0.82]);
    I(strut([1.3, Y0 + 3.86, s * 0.34], [5, Y0 + 3.86, s * 0.34], 0.035, 4)); I(strut([2.9, Y0, s * 0.34], [2.9, Y0 + 3.86, s * 0.34], 0.035, 4)); I(strut([4.9, Y0 + 3.32, s * 0.34], [4.9, Y0 + 3.86, s * 0.34], 0.035, 4));
  }
  H(box(0.9, 1.1, 0.36), [cx - 0.1, Y0 + 2, -1.73]); H(box(0.42, 0.3, 0.02), [cx - 0.1, Y0 + 2.2, -1.92]); H(cyl(0.05, 1.45, 6), [cx - 0.1, Y0 + 0.725, -1.76]);
  for (const y of [1.05, 1.9, 2.65]) I(box(1.4, 0.04, 2.8), [cx, Y0 + y, 0]); for (const z of [-1, -0.33, 0.33, 1]) I(box(0.9, 0.55, 0.56), [cx, Y0 + 0.59, z]); I(box(1.2, 0.36, 1.3), [cx, Y0 + 1.25, -0.6]); I(box(1.2, 0.5, 1), [cx, Y0 + 1.32, 0.8]); I(box(1.2, 0.3, 2.4), [cx, Y0 + 2.07, 0]);
  for (const x of [1.6, 2.5, 3.4, 4.3]) I(strut([x, Y0 + 3.86, -0.34], [x, Y0 + 3.86, 0.34], 0.025, 3));
  for (let k = 0; k < 7; k++) { const o = -0.24 + k * 0.08; I(tube([F(0, 5.6, o, 0.2), F(0, 4.9, o, 0.2), [1.3, Y0 + 4.15, o], [1.95, Y0 + 4, o], [4.3, Y0 + 4, o], [4.95, Y0 + 3.88, o], [5.1, Y0 + 3.32, o]], 0.04, 3)); }

  // the fence: posts, a rail at the top and at the foot, the gate in two leaves
  const X0 = -5.6, X1 = 8.9, ZF = 5.1, post = (x, z) => I(cyl(0.06, 2.4, 6), [x, 1.2, z]);
  for (let k = 0; k <= 6; k++) for (const z of [-ZF, ZF]) post(X0 + (k * (X1 - X0)) / 6, z); for (const z of [-2.55, 0, 2.55]) post(X0, z); for (const z of [-3.2, -1.3, 1.3, 3.2]) post(X1, z);
  for (const y of [0.35, 2.3]) { for (const z of [-ZF, ZF]) I(strut([X0, y, z], [X1, y, z], 0.03, 4)); I(strut([X0, y, -ZF], [X0, y, ZF], 0.03, 4)); for (const s of [1, -1]) I(strut([X1, y, s * ZF], [X1, y, s * 1.3], 0.03, 4)); }
  for (const s of [1, -1]) { I(shell(0.05, 2, 1.22, [0, 1]), [X1, 1.3, s * 0.64]); I(strut([X1, 0.3, s * 0.03], [X1, 2.3, s * 1.25], 0.025, 3)); }

  d.done(); d.group.add(veil());
  return { group: d.group, size: 54, lift: 32, tick() {} };
}

// ── a plain phone of another make, upright, its screen towards +z: the slab by its rounded outline front and back, the
//    screen's edge, the raised island with three lenses and a lamp, the keys in its sides. Inside: an L of logic board,
//    the battery beside it with the charging coil behind, the three camera modules, and along the foot the motor,
//    the port and the speaker box.
export function otherPhone(pen) {
  const d = new Sheet(pen), I = (g, at, rot) => d.add(g, { at, rot }), H = (g, at, rot) => d.add(g, { at, rot, as: 'hull' });
  const Z = 0.39, IX = 1.6, IY = 5.3, CAM = [[-0.78, 0.78], [-0.78, -0.78], [0.78, 0]];   // half the thickness; the middle of the island; the lenses on it
  const front = (x, y, w, h, t = 0.08) => I(box(w, h, t), [x, y, 0.03 + t / 2]), back = (x, y, w, h, t = 0.08) => I(box(w, h, t), [x, y, -0.02 - t / 2]);   // a part on the board's front, on its back

  // the slab, the edge of the glass front and back, the screen; the earpiece slot and the camera's hole in it
  H(stand(rr(7.1, 14.7, 1.05), 0.78)); H(ext(rr(6.9, 14.5, 0.95), 0.01), [0, 0, Z]); H(ext(rr(6.62, 14.22, 0.82), 0.012), [0, 0, Z]); H(ext(rr(6.9, 14.5, 0.95), 0.01), [0, 0, -Z - 0.01]);
  H(ext(rr(0.9, 0.07, 0.03, 0, 7.18), 0.014), [0, 0, Z]); H(cyl(0.13, 0.014, 16), [-0.1, 6.55, Z + 0.007], TX);
  // the island: three lenses (ring, glass, pupil), the lamp, a microphone hole
  H(ext(rr(3.5, 3.5, 0.85, IX, IY), 0.14), [0, 0, -Z - 0.14]);
  for (const [x, y] of CAM) { H(cyl(0.66, 0.1, 28), [IX + x, IY + y, -Z - 0.19], TX); H(cyl(0.46, 0.02, 24), [IX + x, IY + y, -Z - 0.25], TX); H(cyl(0.2, 0.012, 16), [IX + x, IY + y, -Z - 0.266], TX); }
  H(cyl(0.2, 0.03, 16), [IX + 0.9, IY + 1.1, -Z - 0.155], TX); H(cyl(0.06, 0.02, 8), [IX + 0.9, IY - 1.1, -Z - 0.15], TX);
  // in the sides: the power key, two volume keys and a switch, the card tray with its pinhole, the four breaks in the frame; in the foot the port, the speaker's and the microphone's holes
  H(box(0.07, 1.5, 0.28), [3.57, 1.6, 0]); for (const [y, h] of [[2.9, 0.95], [1.75, 0.95], [4.2, 0.45]]) H(box(0.07, h, 0.28), [-3.57, y, 0]);
  H(box(0.02, 1.5, 0.2), [-3.555, -3.3, -0.09]); H(cyl(0.035, 0.02, 6), [-3.555, -4.3, -0.09], TZ); for (const x of [-3.55, 3.55]) for (const y of [-6.1, 6.1]) H(box(0.03, 0.09, 0.78), [x, y, 0]);
  H(lay(rr(0.9, 0.3, 0.14), 0.02), [0, -7.365, 0]); for (let i = 0; i < 5; i++) H(cyl(0.055, 0.02, 8), [1.1 + i * 0.24, -7.355, 0]); for (let i = 0; i < 3; i++) H(cyl(0.055, 0.02, 8), [-1.1 - i * 0.24, -7.355, 0]);

  // the display under the glass, by its rim, and the fold of its flat cable at the foot
  I(band(6.6, 14.2, 0.8, 0.05, 0.05), [0, 0, 0.3]); I(box(2.6, 0.5, 0.02), [0.6, -5.3, 0.24]); I(box(0.9, 0.3, 0.05), [-0.2, -5.3, 0.205]);
  // the logic board, an L down the left; on its front the main chip under its can, the modem, power and radio chips, storage and more down the leg, sockets for the flat cables, small parts in rows
  I(stand(poly([[-3.2, 6.45], [-2.75, 6.95], [-0.45, 6.95], [-0.45, 3.5], [-1.85, 3.5], [-1.85, -5], [-3.2, -5]]), 0.05), [0, 0, 0.005]);
  front(-1.9, 5.5, 1.25, 1.25, 0.1); I(band(1.55, 1.55, 0.08, 0.03, 0.14, -1.9, 5.5), [0, 0, 0.1]); front(-1.4, 4.1, 0.95, 0.95); front(-2.7, 4.2, 0.7, 0.7); for (const [x, y] of [[-2.55, 6.6], [-1.9, 6.6], [-1.25, 6.6]]) front(x, y, 0.45, 0.4, 0.07);
  for (let i = 0; i < 6; i++) { front(-2.95, 4.9 + i * 0.26, 0.2, 0.12, 0.05); front(-2.4 + i * 0.22, 4.62, 0.1, 0.18, 0.05); }
  front(-2.52, 2.5, 0.95, 1.15); front(-2.5, 1.25, 0.55, 0.55); front(-2.62, 0.3, 0.65, 0.65); front(-2.52, -1.2, 0.85, 0.95); front(-2.12, -2.6, 0.32, 1, 0.1); front(-2.1, -0.2, 0.28, 0.9, 0.1); front(-0.72, 5.9, 0.3, 0.9, 0.1); front(-0.72, 4.75, 0.3, 0.9, 0.1); front(-0.7, 3.76, 0.34, 0.3, 0.1);
  for (let i = 0; i < 12; i++) front(-3.08, -4.2 + i * 0.62, 0.12, 0.2, 0.05); for (let i = 0; i < 5; i++) front(-2.75 + i * 0.2, -3.6, 0.1, 0.18, 0.05);
  // on its back: three radio chips, a can by its rim, the card reader, more small parts, the sprung contacts of the coil
  back(-2.5, 6.2, 0.6, 0.6); back(-1.4, 6.2, 0.6, 0.6); back(-1.9, 4.5, 0.8, 0.7); I(band(1.15, 2.1, 0.06, 0.03, 0.12, -2.52, 1.6), [0, 0, -0.08]); back(-2.52, 2.1, 0.7, 0.7); back(-2.52, 1.1, 0.5, 0.5); back(-2.55, -3.3, 1.15, 1.5, 0.12);
  for (let i = 0; i < 8; i++) back(-2.95 + i * 0.3, 3.75, 0.14, 0.1, 0.05); I(box(0.3, 0.5, 0.24), [-2.3, -0.6, -0.14]);
  for (const [x, y] of [[-2.95, 6.3], [-0.65, 6.72], [-2.9, -4.75], [-2.05, 3.25], [-2.95, 0.75]]) I(cyl(0.09, 0.05, 6), [x, y, 0.055], TX);

  // the battery, by its rim, with the outline of its label and three lines of print; its plug on the board; behind it the charging coil, three turns in a ring
  I(shell(4.75, 8.2, 0.4, [4, 5]), [0.78, -0.9, 0]); I(shell(4.35, 7.8, 0.012, [4, 5]), [0.78, -0.9, 0.2]); for (const [y, w] of [[-3.75, 2.6], [-4.05, 1.8], [-4.35, 2.2]]) I(shell(w, 0.14, 0.012, [4, 5]), [-1.1 + w / 2, y, 0.2]);
  I(box(0.5, 0.7, 0.02), [-1.78, -0.2, 0.14]);
  for (const r of [1.45, 1.75, 2.05]) I(eye(r, r + 0.25, 40), [0.3, -0.9, -0.27]); I(eye(2.42, 2.46, 40), [0.3, -0.9, -0.28]); I(box(0.5, 0.3, 0.01), [-2.15, -0.6, -0.27]);

  // the three cameras, each a stepped barrel on its sensor board, with a flat cable to the logic board; the lamp's little board
  for (const [x, y] of CAM) { I(box(1.2, 1.2, 0.1), [IX + x, IY + y, 0.1]); I(cyl(0.56, 0.3, 20), [IX + x, IY + y, -0.1], TX); I(cyl(0.46, 0.2, 20), [IX + x, IY + y, -0.35], TX); I(cyl(0.36, 0.12, 16), [IX + x, IY + y, -0.51], TX); }
  for (const y of [5.9, 4.75]) I(box(1, 0.5, 0.02), [-0.25, y, 0.14]); I(stand(poly([[2.2, 4.7], [2.2, 3.62], [-0.9, 3.62], [-0.9, 3.9], [1.85, 3.9], [1.85, 4.7]]), 0.02), [0, 0, 0.16]); I(box(0.5, 0.5, 0.16), [IX + 0.9, IY + 1.1, -0.3]);
  // behind the top of the glass: the front camera, the earpiece, two sensors
  I(cyl(0.2, 0.2, 14), [-0.1, 6.55, 0.14], TX); I(cyl(0.13, 0.08, 12), [-0.1, 6.55, 0.28], TX); I(box(1.2, 0.26, 0.2), [-0.1, 7.05, 0.2]); for (const x of [0.75, 1.15]) I(box(0.3, 0.2, 0.2), [x, 7.05, 0.2]); I(box(1.6, 0.2, 0.02), [0.6, 7.05, 0.09]);

  // along the foot: the motor (its case by its rim, the weight on two springs inside), the port with its tongue and the flat cable up to the board, a microphone, the speaker box with its driver and its duct to the holes
  I(shell(2.2, 1.05, 0.38, [4, 5]), [-2, -6.2, 0]); I(box(1.2, 0.62, 0.3), [-2, -6.2, 0]); for (const s of [1, -1]) I(box(0.3, 0.5, 0.02), [-2 + s * 0.85, -6.2, 0]);
  I(box(0.95, 0.7, 0.32), [0, -6.93, 0]); I(box(0.66, 0.5, 0.07), [0, -7, 0]); I(stand(poly([[-0.45, -6.6], [0.45, -6.6], [0.45, -5.35], [-2.2, -5.35], [-2.2, -4.75], [-2.8, -4.75], [-2.8, -5.6], [-0.45, -5.6]]), 0.02), [0, 0, -0.1]); I(box(0.25, 0.25, 0.12), [-1.3, -7.08, 0]);
  I(box(2.3, 1.15, 0.38), [2, -6.2, 0]); I(eye(0.3, 0.44, 24), [2.1, -6.15, 0.195]); I(box(1.2, 0.3, 0.2), [1.6, -6.93, 0]);
  // the switches behind the keys, and the screws that hold it all to the frame
  I(box(0.12, 1.2, 0.2), [3.36, 1.6, 0]); for (const y of [2.9, 1.75]) I(box(0.1, 0.7, 0.2), [-3.36, y, 0]);
  for (const [x, y] of [[3.15, 3.6], [3.15, -5.35], [-0.6, -5.85], [0.65, -5.85], [3.1, 6.2], [-0.2, 7.0]]) I(cyl(0.09, 0.05, 6), [x, y, -0.3], TX);

  d.done(); d.group.add(veil());
  return { group: d.group, size: 12, lift: 0, tick() {} };
}
