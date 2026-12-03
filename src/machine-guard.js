// A cross-domain guard, seen through: a 1U rack unit in which two computers that share nothing stand either side of a
// steel wall (the open network on the left, the secret one on the right). The one board across the gap in that wall,
// with its chip and its one-way light link, is the part our kernel runs on. Centimetres; the front panel faces +z.
import * as THREE from 'three';
import { Sheet, veil, box, cyl, ring, tube, PI } from './drawings.js';

const flat = (a) => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3));
// a box with faces left out (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z): a fan's frame, a socket seen from its open end
const shell = (w, h, d, open = [4, 5]) => { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = b.attributes.position.array, a = []; for (let f = 0; f < 6; f++) if (!open.includes(f)) a.push(...p.subarray(f * 18, f * 18 + 18)); b.dispose(); return flat(a); };
// an outline cut from sheet metal, standing in the xy plane, d thick; and a slotted hole with round ends
const cut = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -d / 2);
const plate = (pts, d = 0.06) => cut(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))), d);
const slot = (w, h, d = 0.26) => { const r = h / 2, a = w / 2 - r, s = new THREE.Shape(); s.moveTo(-a, -r); s.lineTo(a, -r); s.absarc(a, 0, r, -PI / 2, PI / 2, false); s.lineTo(-a, r); s.absarc(-a, 0, r, PI / 2, PI * 1.5, false); return cut(s, d); };
// a flat cable along a path, w wide across `side`, ridged so that every lead in it shows as a line
const ribbon = (pts, w, side = [1, 0, 0], k = 8) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = pts.length * 10, sv = new THREE.Vector3(...side).normalize(), rows = [], a = [];
  for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), up = new THREE.Vector3().crossVectors(sv, c.getTangent(i / n)).normalize(), row = []; for (let j = 0; j <= k; j++) row.push(p.clone().addScaledVector(sv, (j / k - 0.5) * w).addScaledVector(up, ((j % 2 ? 0.2 : -0.2) * w) / k)); rows.push(row); }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = rows[i][j], q = rows[i][j + 1], r = rows[i + 1][j + 1], s = rows[i + 1][j]; a.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z, p.x, p.y, p.z, r.x, r.y, r.z, s.x, s.y, s.z); }
  return flat(a);
};
const RJ = [[-0.6, 0.45], [0.6, 0.45], [0.6, -0.15], [0.3, -0.15], [0.3, -0.48], [-0.3, -0.48], [-0.3, -0.15], [-0.6, -0.15]];   // the keyed mouth of a network socket
const C14 = [[-1.2, -0.8], [1.2, -0.8], [1.2, 0.35], [0.75, 0.8], [-0.75, 0.8], [-1.2, 0.35]];                                    // the mouth of a mains inlet

export function guard(pen) {
  const top = new Sheet(pen), d = top.child([0, 0, -1.2]), spin = [];
  const I = (g, at, rot) => d.add(g, { at, rot }), H = (g, at, rot) => d.add(g, { at, rot, as: 'hull' }), K = (g, at, rot) => d.add(g, { at, rot, as: 'hot' });
  // floor, top of the main boards, top of the network cards; the turns that lay a cylinder along z or x; where the gap in the wall is; top of the guard's board
  const F = -2.05, Y = -1.29, N = -1.0, TX = [PI / 2, 0, 0], TZ = [0, 0, PI / 2], zN = 3.5, yb = 0.25, PORTS = [12.6, 14.35, 16.1, 17.85];

  // the chassis: tray, lid, rear wall, front panel, side walls, each a sheet of steel
  H(box(44, 0.15, 37.8), [0, -2.125, -0.1]); H(box(44, 0.12, 37.8), [0, 2.14, -0.1]); H(box(43.7, 4.13, 0.15), [0, 0.015, -18.925]); H(box(44, 4.4, 0.2), [0, 0, 18.9]);
  for (const s of [1, -1]) {
    H(box(0.15, 4.13, 37.7), [s * 21.925, 0.015, -0.05]);
    for (let k = 0; k < 9; k++) H(slot(2.2, 0.3), [s * 21.925, 0.1, -2.6 + k * 1.2], [0, PI / 2, PI / 2]);                        // ventilation slots in the side wall
    H(box(2.2, 4.4, 0.2), [s * 23.1, 0, 18.9]); H(box(0.14, 3.4, 5.6), [s * 22.07, 0, 16]);                                    // rack ear, its flange along the side
    for (const y of [1.5875, -1.5875]) H(slot(1.0, 0.62), [s * 23.2, y, 18.9]);                                                // its slotted holes
    for (const z of [14.2, 17.4]) H(cyl(0.24, 0.1, 6), [s * 22.19, 0.8, z], TZ);
    H(tube([[s * 20.6, 1.25, 19], [s * 20.6, 1.25, 20.6], [s * 20.6, 0.95, 21.4], [s * 20.6, 0, 21.6], [s * 20.6, -0.95, 21.4], [s * 20.6, -1.25, 20.6], [s * 20.6, -1.25, 19]], 0.2));   // handle
    for (const y of [1.25, -1.25]) H(cyl(0.42, 0.12, 6), [s * 20.6, y, 19.06], TX);
  }
  for (const x of [-20.6, 0, 20.6]) for (const z of [-17.7, 17]) H(cyl(0.26, 0.07, 8), [x, 2.22, z]);                           // screws in the lid: the corners, and a row over the wall
  for (const z of [-10, 13]) H(cyl(0.26, 0.07, 8), [0, 2.22, z]);

  // front panel, open side: four network sockets, the display window, three lamps
  H(box(7.15, 1.5, 0.06), [-15.225, -0.325, 19.03]); for (const u of PORTS) H(plate(RJ, 0.08), [-u, -0.325, 19.03]);
  H(box(5.2, 1.7, 0.06), [-5.5, 0.35, 19.03]); H(box(4.7, 1.25, 0.1), [-5.5, 0.35, 19.03]);
  for (const y of [0.95, 0.35, -0.25]) H(cyl(0.2, 0.1, 10), [-1.9, y, 19.03], TX);
  // front panel, secret side: four cages for optical modules, the key lock, three lamps, the erase button
  H(box(7.05, 1.15, 0.06), [15.225, -0.51, 19.03]); for (const u of PORTS) H(box(1.36, 0.86, 0.1), [u, -0.51, 19.03]);
  H(cyl(0.85, 0.1, 20), [2.6, 0.1, 19.03], TX); H(cyl(0.5, 0.2, 12), [2.6, 0.1, 19.06], TX); H(box(0.12, 0.62, 0.28), [2.6, 0.1, 19.06]);
  for (const x of [5, 5.8, 6.6]) H(cyl(0.2, 0.1, 10), [x, 0.7, 19.03], TX);
  H(cyl(0.45, 0.1, 14), [8.7, 0.2, 19.03], TX); H(cyl(0.26, 0.18, 8), [8.7, 0.2, 19.03], TX);

  // the dividing wall: steel from front to back, a lip along its top, rivets, and one gap over a low sill
  I(box(0.2, 4, 12.4), [0, -0.05, 12.6]); I(box(0.2, 4, 19.4), [0, -0.05, -9.15]); I(box(0.2, 1.75, 5.8), [0, -1.175, zN]);
  I(box(1, 0.1, 8.3), [0, 2, 14.65]); I(box(1, 0.1, 16.8), [0, 2, -10.45]);
  for (const z of [11.5, 15, -5, -14]) I(cyl(0.13, 0.05, 6), [0.28, 2.07, z]);

  // the guard: one board across the gap, its chip, and the light link, emitter and receiver facing each other over air
  K(box(6.8, 0.16, 3.6), [0, yb - 0.08, zN]); K(box(1.5, 0.26, 1.5), [-1.8, yb + 0.13, zN + 0.85]);
  K(box(0.9, 0.7, 0.9), [-1.7, yb + 0.35, zN - 0.8]); K(cyl(0.18, 0.5, 10), [-1, yb + 0.38, zN - 0.8], TZ);
  K(box(0.9, 0.7, 0.9), [1.7, yb + 0.35, zN - 0.8]); K(cyl(0.22, 0.5, 10, 0.32), [1, yb + 0.38, zN - 0.8], TZ);
  for (const x of [2.9, -2.9]) for (const z of [zN + 1.4, zN - 1.4]) I(cyl(0.2, yb - 0.16 - F, 6), [x, (yb - 0.16 + F) / 2, z]);   // the posts it stands on

  // a fan: frame, the mouth of its duct, a grille of rings, and on a sheet of its own the hub with seven blades
  const fan = (x, y, z, zg, w) => {
    I(shell(4, 4, 2), [x, y, z]); I(ring(1.86, 0.06, 24), [x, y, z + Math.sign(zg - z) * 0.97]);
    for (const r of [1.0, 1.6]) I(ring(r, 0.04, 20), [x, y, zg]); I(cyl(0.035, 3.9, 4), [x, y, zg]); I(cyl(0.035, 3.9, 4), [x, y, zg], TZ);
    const r = d.child([x, y, z], TX); r.add(cyl(0.78, 1.1, 14));
    for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; r.add(box(0.95, 0.04, 1.0), { at: [Math.sin(a) * 1.3, 0, Math.cos(a) * 1.3], rot: [0, a, 0.6] }); }
    spin.push([r.group, w]);
  };

  // one computer; sx says which side of the wall, u is the distance from the wall
  const half = (sx, secret) => {
    const X = (u) => sx * u;
    // motherboard on hexagonal standoffs, a screw through each
    I(box(17, 0.16, 17), [X(12.7), Y - 0.08, 2]);
    for (const [u, z] of [[4.8, -5.9], [20.6, -5.9], [4.8, 9.9], [20.6, 9.9]]) { I(cyl(0.22, 0.6, 6), [X(u), F + 0.3, z]); I(cyl(0.2, 0.08, 6), [X(u), Y + 0.04, z]); }
    // processor: socket, the heat sink's base, sixteen fins, four sprung screws
    I(box(5.2, 0.3, 5.2), [X(11.4), Y + 0.15, 0.6]); I(box(7.2, 0.4, 8.4), [X(11.4), Y + 0.5, 0.6]);
    for (let i = 0; i < 16; i++) I(box(0.1, 2, 7), [X(7.95 + i * 0.46), Y + 1.7, 0.6]);
    for (const [u, z] of [[8.4, -3.25], [14.4, -3.25], [8.4, 4.45], [14.4, 4.45]]) I(cyl(0.2, 0.5, 6), [X(u), Y + 0.95, z]);
    // memory: four sticks standing in their slots, a latch at each end, chips on both faces
    for (const u of [17.4, 18.3, 19.2, 20.1]) {
      I(box(0.5, 0.5, 14), [X(u), Y + 0.25, 2]); I(box(0.12, 2.9, 13.3), [X(u), Y + 1.75, 2]);
      for (const z of [-5.15, 9.15]) I(box(0.5, 0.9, 0.3), [X(u), Y + 0.45, z]);
      for (const z of [-2.2, 2, 6.2]) I(box(0.3, 0.8, 1.5), [X(u), Y + 2, z]);
    }
    // the power stage in front of the processor: a row of coils, a row of capacitors
    for (let i = 0; i < 4; i++) I(box(1, 0.9, 1), [X(8.6 + i * 1.6), Y + 0.45, 6.3]);
    for (let i = 0; i < 5; i++) I(cyl(0.34, 1, 10), [X(8.6 + i * 1.4), Y + 0.5, 7.9]);
    // the rest of the board: bridge chip under its low fins, a controller, coin cell, a header with its pins, sockets for the cables
    I(box(2.8, 0.25, 2.8), [X(6.2), Y + 0.125, -3.4]); for (let i = 0; i < 5; i++) I(box(2.8, 0.6, 0.08), [X(6.2), Y + 0.55, -4.6 + i * 0.6]);
    I(box(1.6, 0.18, 1.6), [X(6.3), Y + 0.09, 0.2]); I(cyl(1, 0.32, 16), [X(6.1), Y + 0.16, 8]);
    I(box(2.6, 0.3, 0.55), [X(10.2), Y + 0.15, 9.9]); for (let i = 0; i < 4; i++) I(box(0.07, 0.5, 0.07), [X(9.3 + i * 0.6), Y + 0.5, 9.9]);
    I(box(4.4, 1, 1), [X(17.9), Y + 0.5, -5.95]); I(box(1.6, 0.5, 0.7), [X(5.8), Y + 0.25, -5.9]); I(box(0.5, 0.4, 0.3), [X(10.7), Y + 0.2, -6.2]);
    I(box(3, 0.45, 0.5), [X(15), Y + 0.225, 10]); I(box(1.8, 0.45, 0.5), [X(6), Y + 0.225, 10]); I(box(0.5, 0.45, 2.2), [X(5.1), Y + 0.225, zN]);

    // the link to the guard: a plug on the guard's board, a short flat cable down to this board
    I(box(0.5, 0.4, 2.2), [X(3), yb + 0.2, zN]);
    I(ribbon([[X(3), yb + 0.45, zN], [X(3.8), yb + 0.5, zN], [X(4.5), -0.4, zN], [X(5.1), Y + 0.45, zN]], 1.9, [0, 0, sx], 7));

    // network card behind its sockets, on taller standoffs, with a flat cable to the motherboard
    I(box(8.6, 0.16, 7), [X(15.2), N - 0.08, 15.2]);
    for (const [u, z] of [[11.4, 12.2], [19, 12.2], [11.4, 18.2], [19, 18.2]]) I(cyl(0.22, 0.89, 6), [X(u), F + 0.445, z]);
    I(box(3, 0.45, 0.5), [X(15), N + 0.225, 12.1]);
    I(ribbon([[X(15), N + 0.45, 12.1], [X(15), N + 0.95, 11.5], [X(15), Y + 0.95, 10.6], [X(15), Y + 0.45, 10]], 2.6));
    if (!secret) {   // copper: four sockets, a transformer behind each, two chips and a crystal
      for (const u of PORTS) { I(box(1.6, 1.35, 2.2), [X(u), N + 0.675, 17.7]); I(box(1.4, 0.7, 0.95), [X(u), N + 0.35, 15.6]); }
      I(box(1.8, 0.18, 1.8), [X(13.2), N + 0.09, 13.75]); I(box(2.2, 0.2, 2.2), [X(16.4), N + 0.1, 13.75]); I(cyl(0.22, 0.8, 8), [X(18.6), N + 0.22, 13.9], TZ);
    } else {         // glass: four cages, their collar at the panel, a retimer behind each, two chips
      for (const u of PORTS) { I(box(1.45, 0.98, 4.4), [X(u), N + 0.49, 16.6]); I(box(0.9, 0.15, 0.8), [X(u), N + 0.075, 13.6]); }
      I(box(7.1, 1.1, 0.3), [X(15.225), N + 0.55, 18.6]); I(box(1.4, 0.18, 1), [X(12), N + 0.09, 12.5]); I(box(1.4, 0.18, 1), [X(18.3), N + 0.09, 12.5]);
    }

    // behind the front panel, and the flat cable from there along the floor to the motherboard
    if (!secret) {   // the display on its board
      I(box(7.6, 2.6, 0.12), [X(4.8), 0.3, 18.35]); I(box(5, 1.6, 0.35), [X(5.5), 0.35, 18.6]);
    } else {         // the lock's barrel and cam; the board behind the lamps, the button's switch
      I(cyl(0.7, 2.2, 12), [X(2.6), 0.1, 17.7], TX); I(box(0.3, 1.7, 0.1), [X(2.6), 0.5, 16.55], [0, 0, 0.5]);
      I(box(4.6, 1.8, 0.12), [X(6.9), 0.4, 18.35]); I(box(0.8, 0.8, 0.5), [X(8.7), 0.2, 18.55]);
    }
    I(ribbon([[X(6), secret ? -0.45 : -0.95, 18.25], [X(6), -1.7, 17.4], [X(6), -1.86, 14], [X(6), -1.25, 10.95], [X(6), Y + 0.45, 10]], secret ? 1.1 : 1.6, [1, 0, 0], secret ? 5 : 7));

    // storage drive between its rails at the back, label, plug, and its flat cable
    I(box(7, 0.7, 10), [X(5), -1.3, -13.3]); I(box(4.8, 0.02, 6.2), [X(5), -0.94, -13.9]); I(box(4, 0.4, 0.4), [X(5.2), -1.35, -8.1]);
    for (const s of [1, -1]) I(box(0.15, 1.2, 10.4), [X(5 + s * 3.6), -1.45, -13.3]);
    I(ribbon([[X(5.7), Y + 0.5, -5.9], [X(5.7), -0.45, -6.7], [X(5.6), -0.6, -7.5], [X(5.5), -1.15, -8.1]], 1.4, [1, 0, 0], 6));

    // power supply: an open box (its inner side, the front beside its fan with the slot the leads leave by, its board), the fan at the inner end
    I(box(0.1, 4, 10.5), [X(12.95), -0.05, -13.6]); I(box(4.45, 4, 0.1), [X(19.22), -0.05, -8.35]); I(box(3.3, 0.7, 0.16), [X(18.8), -0.3, -8.35]); I(box(8.3, 0.12, 8.2), [X(17.2), -1.75, -14.6]);
    for (const z of [-11, -18.2]) I(cyl(0.2, 0.24, 6), [X(20.9), -1.93, z]);
    fan(X(15), -0.05, -9.35, -8.29, sx * (secret ? 3.9 : 3.3));
    // in it: fins in the fan's wind, a coil, two capacitors, the transformer and its winding, the mains inlet with three pins
    for (let i = 0; i < 4; i++) I(box(0.08, 2.2, 5), [X(14.0 + i * 0.65), -0.6, -14.3]);
    I(ring(0.6, 0.26, 16), [X(19.2), -1.4, -11.3], TX);
    for (const u of [18.3, 20.2]) I(cyl(0.85, 2.5, 12), [X(u), -0.45, -13]);
    I(box(2.6, 2.4, 2.6), [X(19.2), -0.5, -15.6]); I(box(2.7, 1.2, 1.8), [X(19.2), -0.5, -15.6]);
    I(shell(2.5, 1.7, 1.6, [5]), [X(19.2), 0, -18.05]); for (const [du, y] of [[-0.6, -0.15], [0, 0.22], [0.6, -0.15]]) I(box(0.12, 0.5, 0.9), [X(19.2 + du), y, -18.4]);
    // on the rear wall: the inlet's mouth, the supply's exhaust slots, the round opening of the rear fan
    H(box(3.2, 2.3, 0.05), [X(19.2), 0, -19.02]); H(plate(C14, 0.08), [X(19.2), 0, -19.04]); H(box(3.9, 3.2, 0.05), [X(15), 0, -19.02]); H(cyl(1.86, 0.05, 24), [X(10.7), -0.05, -19.02], TX);
    for (let i = 0; i < 4; i++) I(box(0.2, 2.6, 0.05), [X(13.8 + i * 0.8), 0, -19.04]);
    fan(X(10.7), -0.05, -17.85, -19.06, sx * (secret ? -4.6 : -2.5));

    // round leads: four from the supply to the board's power socket under a strap, two to the drive, the rear fan's; a tie on each run
    for (let i = 0; i < 4; i++) I(tube([[X(17.6 + i * 0.8), -0.3, -8.4], [X(17.6 + i * 0.8), 0.25, -7.8], [X(16.4 + i), 0.2, -6.8], [X(16.4 + i), -0.27, -5.95]], 0.14));
    I(box(3.6, 0.38, 0.25), [X(18.35), 0.26, -7.3]);
    for (const dy of [0, 0.27]) I(tube([[X(12.9), -1.3 + dy, -10.8], [X(11.7), -1.7 + dy, -9.6], [X(10.2), -1.75 + dy, -7.9], [X(8.2), -1.6 + dy, -7.35], [X(7), -1.45 + dy, -7.6], [X(6.8), -1.4 + dy, -7.95]], 0.11));
    I(ring(0.36, 0.06, 10), [X(10.2), -1.62, -7.9], [0, sx * -0.72, 0]);
    I(tube([[X(10), -1.75, -16.85], [X(9.5), -1.95, -14], [X(9.6), -1.95, -10.5], [X(10.6), -1.95, -7.4], [X(10.7), -1.5, -6.75], [X(10.7), Y + 0.35, -6.25]], 0.07, 5));
    I(ring(0.2, 0.05, 8), [X(9.5), -1.92, -12.5]);
  };
  half(-1, false); half(1, true);

  top.done(); top.group.add(veil());
  return { group: top.group, size: 30, lift: 0, tick(t) { for (const [g, w] of spin) g.rotation.y = t * w; } };
}
