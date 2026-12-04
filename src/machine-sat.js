// A communications satellite, seen through. The drawing is in decimetres: a bus of 1.2 × 1.6 × 1.2 m, 7.8 m from wing
// tip to wing tip. +y is the deck that faces the Earth, the wings leave by the ±x walls, +z is the wall drawn nearest.
// The hull: the bus with its panel seams and fasteners, two solar wings (drive, shaft, yoke, three hinged panels of
// cells), the large reflector on its tower (ribs, feed horn on three struts), a second small dish on a boom, a helix and
// a patch aerial, two star trackers, a sun sensor, a cluster of thrusters at each corner, the main engine, radiators
// with louvres on the wing walls. Inside: the flight computer on the near wall (the part in the accent: our kernel
// runs there) with two more boards behind it, the battery, two tanks in the central tube, two pressure bottles, four
// reaction wheels, four amplifier tubes and their filters on the far wall, the wing drives, the harness.
import * as THREE from 'three';
import { Sheet, veil, box, cyl, ball, tube, PI } from './drawings.js';

const flat = (a) => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3));
const pane = (w, h) => new THREE.PlaneGeometry(w, h);                    // a rectangle standing in xy: drawn, it is its outline
const tile = (w, l) => new THREE.PlaneGeometry(w, l).rotateX(-PI / 2);   // the same lying in xz
const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), n);
const hoop = (r, n = 48) => lathe([[r, 0], [r + 0.012, 0]], n);          // one circle round the y axis
const band = (r, h, n = 40) => lathe([[r, -h / 2], [r, h / 2]], n);      // a ring of sheet: two circles
// one line along a path: a strip too narrow to be seen as a strip
const trace = (pts, side = [0, 0, 1]) => { const a = [], [sx, sy, sz] = side.map((c) => c * 0.006);
  for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; a.push(p[0] - sx, p[1] - sy, p[2] - sz, q[0] - sx, q[1] - sy, q[2] - sz, q[0] + sx, q[1] + sy, q[2] + sz, p[0] - sx, p[1] - sy, p[2] - sz, q[0] + sx, q[1] + sy, q[2] + sz, p[0] + sx, p[1] + sy, p[2] + sz); } return flat(a); };
// a reflector: a paraboloid of focal length f out to radius R, opening along +y, with a little thickness so that it hides what is behind it from both sides
const bowl = (R, f, t = 0.16, k = 14) => { const p = []; for (let i = 0; i <= k; i++) { const r = (R * i) / k; p.push([r, (r * r) / (4 * f)]); } for (let i = k; i >= 0; i--) { const r = (R * i) / k; p.push([r, (r * r) / (4 * f) - t]); } return lathe(p); };
const TX = [PI / 2, 0, 0], TZ = [0, 0, PI / 2];                          // the turns that lay a cylinder along z, along x

export function sat(pen) {
  const top = new Sheet(pen), b = top.child([0, 0, 0], [0.06, 0, 0.36]), wheels = [], wings = [];
  const H = (g, at, rot, th) => b.add(g, { at, rot, as: 'hull', th }), I = (g, at, rot, th) => b.add(g, { at, rot, th }), K = (g, at, rot) => b.add(g, { at, rot, as: 'hot' });
  const X = 6, Y = 8, Z = 6, S2 = [1, -1];

  // ── the bus: six walls; on the near and far walls two panels each with their fasteners; the deck's panel
  H(box(2 * X, 2 * Y, 2 * Z));
  for (const s of S2) for (const y of [3.85, -3.85]) {
    H(pane(10.8, 7.1), [0, y, s * (Z + 0.03)], s > 0 ? [0, 0, 0] : [0, PI, 0]);
    for (const x of [-4.9, 0, 4.9]) for (const dy of [3.05, -3.05]) H(cyl(0.12, 0.05, 6), [x, y + dy, s * (Z + 0.05)], TX);
  }
  H(tile(10.8, 10.8), [0, Y + 0.03, 0]); for (const x of [-4.9, 4.9]) for (const z of [-4.9, 4.9]) H(cyl(0.12, 0.05, 6), [x, Y + 0.05, z]);
  // an access door with its two latches, and the sun sensor, on the near wall
  H(pane(3.0, 2.0), [3.3, 5.3, Z + 0.05]); for (const x of [2.2, 4.4]) H(cyl(0.15, 0.08, 8), [x, 5.3, Z + 0.08], TX);
  H(box(1.1, 1.1, 0.34), [3.9, -6.3, Z + 0.17]); H(cyl(0.34, 0.12, 16), [3.9, -6.3, Z + 0.4], TX);

  // ── a cluster of three thrusters at each of the eight corners: the block, and a nozzle along each axis
  const noz = () => cyl(0.42, 0.85, 16, 0.16);
  for (const sx of S2) for (const sy of S2) for (const sz of S2) {
    H(box(1.1, 1.1, 1.1), [sx * 6.2, sy * 7.2, sz * 6.2]);
    H(noz(), [sx * 7.17, sy * 7.2, sz * 6.2], [0, 0, (sx * PI) / 2]); H(noz(), [sx * 6.2, sy * 7.2, sz * 7.17], [(-sz * PI) / 2, 0, 0]); H(noz(), [sx * 6.2, sy * 8.17, sz * 6.2], [sy > 0 ? PI : 0, 0, 0]);
  }
  // ── the main engine under the bus, in the ring that held the satellite to its rocket
  H(band(4.3, 0.5), [0, -Y - 0.25, 0]); H(band(3.9, 0.5), [0, -Y - 0.25, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; H(cyl(0.11, 0.06, 6), [Math.cos(a) * 4.1, -Y - 0.52, Math.sin(a) * 4.1]); }
  H(cyl(0.75, 0.8, 16), [0, -Y - 0.4, 0]); H(lathe([[0.5, -0.8], [0.85, -1.4], [1.45, -2.3], [1.95, -3.2], [2.25, -4.0]], 40), [0, -Y, 0]); H(hoop(1.2, 32), [0, -Y - 1.9, 0]);

  // ── radiators on the two wing walls, above and below the drive: a frame, and eight louvres in each
  for (const s of S2) for (const y of [4.75, -4.75]) {
    H(pane(10.6, 5.3), [s * (X + 0.03), y, 0], [0, (s * PI) / 2, 0]);
    for (let i = 0; i < 8; i++) I(tile(0.5, 10), [s * (X + 0.24), y - 2.17 + i * 0.62, 0], [0, 0, s * 0.85]);
  }

  // ── the wings: a drive on the wall, a shaft, a yoke, three panels on hinges; on each panel four by six cells
  const PL = 8.2, PW = 13, GAP = 0.5;
  for (const s of S2) {
    const w = b.child([s * X, 0, 0], [0.55, 0, 0]), Hw = (g, at, rot) => w.add(g, { at, rot, as: 'hull' }); wings.push([w.group, s]);
    Hw(cyl(1.3, 0.8, 24), [s * 0.4, 0, 0], TZ); Hw(cyl(0.85, 0.6, 20), [s * 1.1, 0, 0], TZ); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; Hw(cyl(0.1, 0.06, 6), [s * 0.83, Math.cos(a) * 1.05, Math.sin(a) * 1.05], TZ); }
    Hw(cyl(0.26, 3.2, 16), [s * 3.0, 0, 0], TZ); Hw(cyl(0.5, 0.5, 16), [s * 4.5, 0, 0], TZ);
    for (const z of [-5.4, 0, 5.4]) Hw(tube([[s * 4.6, 0, 0], [s * 7.2, 0, z]], 0.13, 3)); Hw(tube([[s * 7.2, 0, -5.9], [s * 7.2, 0, 5.9]], 0.13, 3));
    for (let i = 0; i < 3; i++) {
      const x0 = 7.45 + i * (PL + GAP), xc = s * (x0 + PL / 2), px = (PL - 0.7) / 4, pz = (PW - 0.7) / 6;
      Hw(box(PL, 0.22, PW), [xc, 0, 0]);
      for (let u = 0; u < 4; u++) for (let v = 0; v < 6; v++) w.add(tile(px - 0.2, pz - 0.2), { at: [xc + (u - 1.5) * px, 0.13, (v - 2.5) * pz] });
      for (const z of [-3.25, 3.25]) w.add(box(PL - 0.9, 0.3, 0.3), { at: [xc, -0.27, z] });                              // the stiffeners on its back
      for (const z of [-4.4, 0, 4.4]) Hw(cyl(0.2, 1.3, 8), [s * (x0 - GAP / 2), 0, z], TX);                                 // the hinge it opened on
      for (const [dx, z] of [[-2.9, -4.9], [2.9, -4.9], [-2.9, 4.9], [2.9, 4.9]]) Hw(cyl(0.2, 0.3, 8), [xc + dx, 0, z]);   // where it was held down for the launch
    }
  }

  // ── the large reflector on its tower: twelve ribs and two rings on its face, six fins on its back, the feed horn
  //    at its focus held by three struts, the waveguide down one of them
  H(box(3.2, 0.4, 3.2), [0, Y + 0.2, 0]); H(cyl(0.7, 2.0, 16), [0, Y + 1.4, 0]); H(cyl(1.0, 0.3, 16), [0, Y + 0.55, 0]);
  for (const s of S2) H(box(0.22, 1.5, 1.3), [s * 0.95, Y + 2.9, 0.2]); H(cyl(0.3, 2.3, 12), [0, Y + 3.0, 0.2], TZ);
  const F1 = 5.4, R1 = 8.6, dish = b.child([0, Y + 3.7, 0.5], [0.36, 0, 0]), Hd = (g, at, rot) => dish.add(g, { at, rot, as: 'hull' }), par = (r, f) => (r * r) / (4 * f);
  Hd(bowl(R1, F1)); for (const r of [3.1, 6.0]) Hd(hoop(r), [0, par(r, F1) + 0.01, 0]); Hd(cyl(1.15, 0.7, 20), [0, -0.5, 0]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 + PI / 12, c = Math.cos(a), sn = Math.sin(a), pts = []; for (let k = 0; k <= 10; k++) { const r = 0.9 + ((R1 - 0.9) * k) / 10; pts.push([c * r, par(r, F1) + 0.01, sn * r]); } Hd(trace(pts, [-sn, 0, c])); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2, c = Math.cos(a), sn = Math.sin(a), q = []; for (let k = 0; k < 8; k++) { const r0 = 1.15 + ((R1 - 1.5) * k) / 8, r1 = 1.15 + ((R1 - 1.5) * (k + 1)) / 8, h0 = 0.75 * (1 - k / 8) + 0.14, h1 = 0.75 * (1 - (k + 1) / 8) + 0.14, y0 = par(r0, F1) - 0.16, y1 = par(r1, F1) - 0.16;
      q.push(c * r0, y0, sn * r0, c * r1, y1, sn * r1, c * r1, y1 - h1, sn * r1, c * r0, y0, sn * r0, c * r1, y1 - h1, sn * r1, c * r0, y0 - h0, sn * r0); } Hd(flat(q), undefined, undefined); }
  Hd(cyl(1.0, 1.7, 24, 0.36), [0, F1 + 0.85, 0]); Hd(box(1.3, 1.1, 1.3), [0, F1 + 2.25, 0]); Hd(cyl(0.36, 0.3, 16), [0, F1 + 1.75, 0]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + PI / 2, c = Math.cos(a), sn = Math.sin(a); Hd(tube([[c * 8.3, par(8.3, F1), sn * 8.3], [c * 0.6, F1 + 2.1, sn * 0.6]], 0.1, 3)); Hd(box(0.5, 0.3, 0.5), [c * 8.3, par(8.3, F1) + 0.1, sn * 8.3], [0, -a, 0]); }
  dish.add(tube([[0.35, F1 + 2.6, 0.75], [0.3, F1 + 1.2, 1.7], [0.2, par(8.1, F1) + 0.5, 7.9], [0.2, par(8.6, F1) - 0.4, 8.75], [0.2, par(7, F1) - 0.8, 7.2]], 0.12, 4), {});

  // ── the second dish on its boom from the near wall: the cone at its middle, the small plate it throws its signal at
  H(box(1.2, 1.2, 0.5), [3.2, -2.9, Z + 0.25]); H(tube([[3.2, -2.9, Z + 0.4], [3.2, -2.5, Z + 2.3], [3.2, -1.25, Z + 3.75]], 0.2, 6));
  const d2 = b.child([3.2, -0.7, Z + 4.3], [0.95, 0, 0]), F2 = 2.3, R2 = 3.3; d2.add(bowl(R2, F2, 0.12, 10), { as: 'hull' }).add(cyl(0.62, 0.6, 16), { at: [0, -0.4, 0], as: 'hull' }).add(cyl(0.5, 0.9, 16, 0.2), { at: [0, 0.45, 0], as: 'hull' });
  d2.add(cyl(0.55, 0.1, 20), { at: [0, F2 + 0.2, 0], as: 'hull' }); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + PI / 6, c = Math.cos(a), sn = Math.sin(a); d2.add(trace([[c * 2.0, par(2.0, F2), sn * 2.0], [c * 0.5, F2 + 0.2, sn * 0.5]], [-sn, 0, c]), { as: 'hull' }); }

  // ── a helix aerial on its round ground plate, and a patch aerial, on the near wall
  { const hx = -3.5, hy = -4.5, n = 78; H(cyl(0.3, 0.4, 12), [hx, hy, Z + 0.2], TX); H(cyl(1.3, 0.12, 24), [hx, hy, Z + 0.46], TX); H(trace([[hx, hy, Z + 0.5], [hx, hy, Z + 5.0]], [1, 0, 0]));
    H(tube(Array.from({ length: n + 1 }, (_, i) => { const a = (i / 12) * PI * 2, r = 0.66 - 0.16 * (i / n); return [hx + Math.cos(a) * r, hy + Math.sin(a) * r, Z + 0.62 + (i / n) * 4.2]; }), 0.055, 3)); H(cyl(0.16, 0.2, 8), [hx, hy, Z + 5.0], TX); }
  H(box(2.5, 2.5, 0.2), [-3.6, 5.2, Z + 0.1]); H(pane(1.7, 1.7), [-3.6, 5.2, Z + 0.22]); H(cyl(0.09, 0.05, 6), [-3.2, 4.9, Z + 0.24], TX);

  // ── two star trackers on the far wall, looking up and away: the box, the lens, the baffle with two vanes in it
  for (const s of S2) { const st = b.child([s * 3.9, 6.0, -Z], [-1.0, 0, -s * 0.4]); st.add(box(1.5, 1.4, 1.5), { at: [0, 0.6, 0], as: 'hull' }).add(cyl(0.55, 0.5, 16), { at: [0, 1.5, 0], as: 'hull' }).add(cyl(0.62, 2.1, 24, 1.08), { at: [0, 2.75, 0], as: 'hull' });
    for (const [y, r] of [[2.3, 0.68], [3.1, 0.9]]) st.add(hoop(r, 24), { at: [0, y, 0] }); }

  // ── inside. The flight computer, on the near wall: the board, its processor, memory, flash, the plug to the harness
  const fz = 4.95; K(box(6.6, 4.4, 0.14), [-0.6, 3.6, fz]); K(box(1.6, 1.6, 0.26), [-1.0, 3.9, fz + 0.2]); for (const x of [0.65, 1.6]) K(box(0.75, 1.3, 0.18), [x, 4.35, fz + 0.16]);
  K(box(1.1, 0.7, 0.18), [-3.0, 2.4, fz + 0.16]); K(box(0.5, 3.6, 0.5), [2.35, 3.6, fz + 0.32]); K(cyl(0.3, 0.16, 12), [-2.9, 4.6, fz + 0.15], TX); for (let i = 0; i < 5; i++) K(box(0.3, 0.2, 0.12), [-1.0 + i * 0.5, 2.2, fz + 0.13]);
  for (const x of [-3.6, 2.4]) for (const y of [1.7, 5.5]) I(cyl(0.13, 2.7, 6), [x, y, fz - 0.7], TX);
  // the two boards behind it: power, and the radio's
  for (const [z, k] of [[4.15, 0], [3.35, 1]]) { I(box(6.6, 4.4, 0.12), [-0.6, 3.6, z]); for (let i = 0; i < 3; i++) I(box(0.9, 0.9, 0.2), [-2.6 + i * 1.7, k ? 2.6 : 4.6, z + 0.16]); I(box(2.4, 1.2, 0.3), [k ? -1.6 : 0.6, k ? 4.6 : 2.6, z + 0.2]); }
  // the battery under them: six cells between two plates, a strap, the plug
  for (let i = 0; i < 6; i++) I(cyl(0.6, 2.9, 12), [-3.75 + i * 1.5, -2.6, 4.7]); for (const y of [-1.08, -4.12]) I(box(9.6, 0.14, 1.5), [0, y, 4.7]); I(box(0.12, 3.2, 1.6), [0, -2.6, 4.7]); I(box(0.8, 0.6, 0.5), [4.1, -0.7, 4.7]);
  // the central tube (its four rings and four stringers), two propellant tanks in it with their straps, two pressure bottles beside it
  for (const y of [-7.8, -0.6, 4.9, 7.8]) I(hoop(2.75, 40), [0, y, 0]); for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4, c = Math.cos(a) * 2.75, s = Math.sin(a) * 2.75; I(trace([[c, -7.8, s], [c, 7.8, s]], [-s, 0, c])); }
  for (const y of [-3.9, 1.9]) { I(ball(2.3, 12), [0, y, 0]); I(band(2.34, 0.3, 32), [0, y, 0]); } I(tube([[0, -6.2, 0], [0, -7.2, 0], [0, -8.0, 0]], 0.16, 5)); I(tube([[0, -1.6, 0], [0.5, -1.0, 0.4], [0.2, -0.4, 0]], 0.12, 5));
  for (const s of S2) { I(ball(1.0, 10), [s * 4.3, 6.3, -1.4]); I(band(1.03, 0.2, 20), [s * 4.3, 6.3, -1.4]); I(tube([[s * 4.3, 5.3, -1.4], [s * 3.6, 4.6, -1.0], [s * 2.4, 4.4, -0.6]], 0.09, 4)); }
  // four reaction wheels at the foot of the bus, leaning toward the middle: the base, the guard ring, and the flywheel, which turns
  for (const sx of S2) for (const sz of S2) { const u = b.child([sx * 3.95, -6.3, sz * 3.95], [-sz * 0.34, 0, sx * 0.34]), f = u.child([0, 0, 0]);
    u.add(cyl(1.0, 0.2, 12), { at: [0, -0.5, 0] }).add(hoop(1.6, 32), { at: [0, 0.3, 0] }).add(hoop(1.6, 32), { at: [0, -0.3, 0] }); for (let j = 0; j < 3; j++) { const c = (j * 2 * PI) / 3; u.add(trace([[Math.cos(c) * 1.6, -0.5, Math.sin(c) * 1.6], [Math.cos(c) * 1.6, 0.3, Math.sin(c) * 1.6]], [-Math.sin(c), 0, Math.cos(c)])); }
    f.add(cyl(1.36, 0.36, 28)).add(cyl(0.4, 0.62, 8)); for (let j = 0; j < 5; j++) { const c = (j * 2 * PI) / 5; f.add(cyl(0.2, 0.4, 8), { at: [Math.sin(c) * 0.86, 0, Math.cos(c) * 0.86] }); } wheels.push([f.group, sx * sz * 3.1 + sx * 0.9]); }
  // on the far wall: four amplifier tubes (gun, tube, the finned collector), their power boxes, the row of output filters, the waveguide to the deck
  for (let i = 0; i < 4; i++) { const y = -5.6 + i * 1.55; I(cyl(0.36, 5.6, 16), [-0.6, y, -4.9], TZ); I(cyl(0.62, 1.0, 16), [-3.8, y, -4.9], TZ); I(cyl(0.72, 1.3, 16), [2.9, y, -4.9], TZ); for (const x of [2.5, 2.9, 3.3]) I(band(0.86, 0.06, 20), [x, y, -4.9], TZ); }
  I(box(2.6, 5.6, 1.0), [5.1 - 0.4, -3.3, -3.3]);
  for (let i = 0; i < 5; i++) I(cyl(0.5, 1.9, 12), [-3.2 + i * 1.3, 3.4, -4.7]); I(box(7.0, 0.4, 0.6), [-0.6, 4.6, -4.7]); I(box(0.5, 3.2, 0.34), [3.4, 6.2, -4.9]); I(box(0.5, 0.34, 4.6), [3.4, 7.7, -2.7]);
  // the wing drives behind their walls, each with its slip ring
  for (const s of S2) { I(cyl(0.95, 1.5, 16), [s * 5.2, 0, 0], TZ); I(cyl(0.5, 0.9, 12), [s * 4.05, 0, 0], TZ); I(box(1.6, 1.0, 1.0), [s * 5.1, -1.4, 0]); }
  // the harness: three leads from the computer to each wing drive and down to the battery, one up through the deck to the reflector, in clamps
  for (const k of [0, 1, 2]) { const o = k * 0.24;
    I(tube([[2.6, 3.0 - o, fz + 0.3], [4.0, 2.4 - o, 4.6], [5.0, 1.2 - o, 3.2], [5.3, 0.5 - o, 1.2], [5.3, 0.2, 0.5]], 0.08, 4));
    I(tube([[-3.9, 3.0 - o, fz - 0.1], [-4.9, 2.4 - o, 4.4], [-5.3, 1.2 - o, 3.2], [-5.4, 0.5 - o, 1.2], [-5.3, 0.2, 0.5]], 0.08, 4));
    I(tube([[2.5 + o, 1.6, fz + 0.3], [3.4 + o, 0.9, 5.3], [4.0 + o, -0.2, 5.2], [4.1, -0.5, 4.8]], 0.08, 4)); }
  I(tube([[-2.4, 5.8, fz], [-2.9, 6.8, 4.2], [-2.2, 7.5, 2.2], [-0.5, 7.9, 0.5], [0, 8.4, 0]], 0.11, 4)); for (const [x, y, z] of [[5.05, 1.0, 3.0], [-5.3, 1.0, 3.0], [3.9, 0.3, 5.3]]) I(box(0.5, 0.9, 0.3), [x, y, z]);

  top.done();
  // set down with its own middle at the origin, whatever was added above
  const mid = new THREE.Box3().setFromObject(top.group).getCenter(new THREE.Vector3()), group = new THREE.Group(); top.group.position.copy(mid).negate(); group.add(top.group); top.group.add(veil());
  return { group, size: 50, lift: 0, tick(t) { for (const [g, s] of wheels) g.rotation.y = t * s; for (const [g, s] of wings) g.rotation.x = 0.55 + Math.sin(t * 0.31 + (s > 0 ? 0 : 0.9)) * 0.07; } };
}
