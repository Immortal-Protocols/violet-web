// A satellite of the CubeSat kind, three units long (10 × 10 × 34 cm; the drawing is in centimetres), lying at a slight
// tilt with its two solar wings opened at the top. The hull: four rails, the ribs that tie them, thin side panels, the
// wings with their cells, the tape aerials. Inside, from the top: the stack of boards on its four rods (the flight
// computer, uppermost, is the one in the accent), the battery, three reaction wheels at right angles, three torque
// rods, the star tracker, the propellant tank; at the far end the camera behind its long lens.
import { Sheet, veil, box, cyl, ball, ring, cone, tube, PI } from './drawings.js';

export function sat(pen) {
  const TH = 1.9, YAW = -0.46, TILT = 0.2, ROLL = 0, OFF = 16, PY = 6;   // how far the wings open; how it lies; where along its length, and how high, the middle of the picture is
  const d = new Sheet(pen), pose = d.child([0, PY, 0], [0, YAW, TILT - PI / 2]), b = pose.child([0, -OFF, 0], [0, ROLL, 0]), wheels = [];
  const F = (k, x, y, z) => { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k]; return [x * c + z * s, y, z * c - x * s]; };   // a place on side k of the four
  const Y = (k) => [0, (k * PI) / 2, 0], N = [[PI / 2, 0, 0], [0, 0, -PI / 2], [-PI / 2, 0, 0], [0, 0, PI / 2]];                 // lying on side k; an axis standing on side k
  const Q4 = (r) => [[r, r], [-r, r], [r, -r], [-r, -r]];

  // the frame: four rails with their feet; at the far end two separation springs and two switches
  for (const [x, z] of Q4(4.575)) {
    b.add(box(0.85, 33.2, 0.85), { at: [x, 0, z], as: 'hull' }).add(box(0.66, 0.45, 0.66), { at: [x, 16.82, z], as: 'hull' }).add(box(0.66, 0.45, 0.66), { at: [x, -16.82, z], as: 'hull' });
    if (x * z > 0) b.add(cyl(0.16, 0.6, 8), { at: [x, -17.3, z], as: 'hull' }).add(cyl(0.27, 0.1, 8), { at: [x, -17.08, z], as: 'hull' }); else b.add(box(0.32, 0.26, 0.32), { at: [x, -17.17, z], as: 'hull' });
  }
  b.add(box(9, 0.2, 9), { at: [0, 16.5, 0], as: 'hull' }).add(box(9, 0.2, 9), { at: [0, -16.5, 0], as: 'hull' });                // end plates
  for (let k = 0; k < 4; k++) {
    // ribs at four levels with a screw at each joint, the side panel and its three framed bays, a sun sensor
    for (const y of [16.25, 5.45, -5.45, -16.25]) { b.add(box(8.3, 0.7, 0.5), { at: F(k, 0, y, 4.75), rot: Y(k), as: 'hull' }); for (const x of [-3.7, 3.7]) b.add(cyl(0.17, 0.1, 6), { at: F(k, x, y, 5.03), rot: N[k], as: 'hull' }); }
    b.add(box(8.3, 32.5, 0.1), { at: F(k, 0, 0, 4.86), rot: Y(k), as: 'hull' });
    for (const y of [-10.85, 0, 10.85]) b.add(box(7.3, 9.1, 0.1), { at: F(k, 0, y, 4.9), rot: Y(k), as: 'hull' });
    b.add(box(1.5, 1.5, 0.3), { at: F(k, 2.3, 3, 5.08), rot: Y(k), as: 'hull' }).add(ring(0.42, 0.06, 14), { at: F(k, 2.3, 3, 5.25), rot: Y(k), as: 'hull' });
    if (k % 2) continue;
    // a solar wing on its hinge: the plate, two rows of seven cells (they show on both faces), three barrels on a pin,
    // the boss that held it down and the catch on the body it was held by
    const w = b.child(F(k, 0, 16.3, 5.35), [-TH, (k * PI) / 2, 0]); w.group.rotation.order = 'YXZ';
    w.add(box(8.2, 32, 0.22), { at: [0, -16.8, 0], as: 'hull' }).add(cyl(0.1, 7.8, 6), { rot: [0, 0, PI / 2], as: 'hull' }).add(cyl(0.26, 0.34, 8), { at: [0, -32.5, 0], rot: [PI / 2, 0, 0], as: 'hull' });
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) w.add(box(3.8, 4.2, 0.3), { at: [s * 2, -3.45 - i * 4.45, 0], as: 'hull' });
    for (const x of [-2.8, 0, 2.8]) w.add(cyl(0.3, 1.5, 10), { at: [x, 0, 0], rot: [0, 0, PI / 2], as: 'hull' }).add(box(1.3, 0.8, 0.1), { at: [x, -0.45, 0], as: 'hull' });
    b.add(box(7.4, 0.45, 0.4), { at: F(k, 0, 16.3, 5.12), rot: Y(k), as: 'hull' }).add(box(1.2, 0.6, 0.24), { at: F(k, 0, -15.3, 5.03), rot: Y(k), as: 'hull' });
  }
  // on top: the aerial module, a patch aerial, and four tape aerials springing from the corners, each bent once
  b.add(box(8.2, 0.5, 8.2), { at: [0, 16.85, 0], as: 'hull' }).add(box(5.4, 0.1, 5.4), { at: [0, 17.15, 0], as: 'hull' }).add(box(4, 0.24, 4), { at: [0, 17.32, 0], as: 'hull' }).add(cyl(0.14, 0.1, 6), { at: [0.9, 17.47, -0.6], as: 'hull' });
  for (let j = 0; j < 4; j++) {
    const f = PI / 4 + (j * PI) / 2, cx = Math.cos(f), cz = Math.sin(f), a1 = 0.95, a2 = 1.2, L = 8.5, p = [cx * 4.9, 17.3, cz * 4.9], d1 = [Math.sin(a1) * cx, Math.cos(a1), Math.sin(a1) * cz], d2 = [Math.sin(a2) * cx, Math.cos(a2), Math.sin(a2) * cz];
    b.add(box(1, 0.36, 1), { at: [p[0], 17.27, p[2]], rot: [0, -f, 0], as: 'hull' });
    b.add(box(0.05, L, 0.7), { at: p.map((c, i) => c + (d1[i] * L) / 2), rot: [0, -f, -a1], as: 'hull' }).add(box(0.05, L, 0.7), { at: p.map((c, i) => c + d1[i] * L + (d2[i] * L) / 2), rot: [0, -f, -a2], as: 'hull' });
  }
  // an access port with its pin and plug on one side
  b.add(box(2.6, 1.6, 0.16), { at: F(3, -1.8, -1.2, 4.97), rot: Y(3), as: 'hull' }).add(cyl(0.22, 0.8, 8), { at: F(3, -2.5, -1.2, 5.4), rot: N[3], as: 'hull' }).add(box(1, 0.55, 0.3), { at: F(3, -1.2, -1.2, 5.12), rot: Y(3), as: 'hull' });

  // the stack: six boards on four threaded rods, hexagonal spacers between them, each with its long stacking connector
  const ys = [14.9, 13.2, 11.6, 10, 8.3, 6.6];
  const chip = (w, l, x, y, z, h = 0.2, as = 'inner') => b.add(box(w, h, l), { at: [x, y + 0.08 + h / 2, z], as });
  const bits = (n, x, y, z, dx, dz) => { for (let i = 0; i < n; i++) b.add(box(dx ? 0.24 : 0.46, 0.14, dx ? 0.46 : 0.24), { at: [x + i * dx, y + 0.15, z + i * dz] }); };
  for (const [x, z] of Q4(3.45)) {
    b.add(cyl(0.14, 12.2, 6), { at: [x, 10.3, z] }).add(cyl(0.3, 0.24, 6), { at: [x, 4.3, z] });
    ys.forEach((y, i) => { const h = (i ? ys[i - 1] : 16.4) - y - 0.16; b.add(cyl(0.28, h, 6), { at: [x, y + 0.08 + h / 2, z] }); });
  }
  ys.forEach((y, i) => { b.add(box(8, 0.16, 8), { at: [0, y, 0], as: i ? 'inner' : 'hot' }).add(box(0.6, 0.9, 6), { at: [-3.3, y + 0.53, 0] }); if (i < 5) b.add(box(0.4, 0.3, 5.8), { at: [-3.3, y - 0.23, 0] }); });
  // the flight computer: the board our kernel runs on, its processor, memory and flash
  chip(1.9, 1.9, 0.4, 14.9, 0.2, 0.28, 'hot'); chip(1.5, 0.9, 0.4, 14.9, 2.4, 0.2, 'hot'); chip(0.9, 1.3, 2.5, 14.9, 0.2, 0.2, 'hot');
  chip(1.1, 1.3, -1.3, 14.9, -2.2, 0.18); chip(0.5, 0.9, -1.6, 14.9, 0.6, 0.25); bits(4, -0.6, 14.9, -1.5, 0.5, 0); bits(3, 2.2, 14.9, 1.9, 0, 0.45); b.add(box(0.5, 0.5, 2.2), { at: [3.4, 15.23, -1.6] });
  // satellite-navigation receiver and the aerial ports
  chip(2.6, 2, 1, 13.2, 1.3, 0.4); chip(1.1, 1.1, 0.9, 13.2, -1.5); bits(5, -2.2, 13.2, 0, 0, 0.5); for (let i = 0; i < 4; i++) b.add(cyl(0.2, 0.5, 8), { at: [-1.5 + i, 13.53, -3.1] });
  // the radio under its shield, two coaxial sockets, the cable to the aerials
  chip(4.2, 3.4, 0.7, 11.6, 0.8, 0.7); b.add(box(4.3, 0.08, 3.5), { at: [0.7, 12.4, 0.8] }); chip(1.2, 1.2, 0.3, 11.6, -2.3); chip(0.5, 1, -1.6, 11.6, -2.3, 0.3); bits(4, 1.6, 11.6, -2.6, 0.45, 0);
  for (const z of [0.2, 1.6]) b.add(cyl(0.26, 1, 8), { at: [3.5, 12.02, z], rot: [0, 0, PI / 2] }).add(cyl(0.36, 0.22, 6), { at: [3.3, 12.02, z], rot: [0, 0, PI / 2] });
  b.add(tube([[4, 12.02, 1.6], [4.4, 12.8, 1.9], [4.4, 15.4, 1.6], [3.7, 16.3, 0.8]], 0.1, 5), {});
  // attitude board: controller, gyroscope, magnetometer, three coil drivers
  chip(1.3, 1.3, 0.2, 10, 0.4); chip(0.9, 0.9, 2.2, 10, 2, 0.5); chip(0.7, 0.7, -1.6, 10, 2.2); for (let i = 0; i < 3; i++) chip(0.7, 1.1, -1.2 + i * 1.3, 10, -2.2); bits(4, -1.8, 10, -0.4, 0, 0.5); b.add(box(0.5, 0.5, 2), { at: [3.4, 10.33, 0] });
  // power board: three inductors, two capacitors, four switches, three plugs for the wings
  for (let i = 0; i < 3; i++) b.add(cyl(0.55, 0.5, 12), { at: [-1.4 + i * 1.6, 8.63, 2.2] }).add(box(1.4, 0.5, 0.5), { at: [-1.6 + i * 1.9, 8.63, -3.3] });
  for (const z of [-0.3, -1.4]) b.add(cyl(0.36, 0.9, 10), { at: [2.5, 8.83, z] }); for (let i = 0; i < 4; i++) chip(0.9, 0.7, -1.6 + i * 1.15, 8.3, 0.3);
  // battery: its board, four cells in a holder with two end plates, the strips that join them, two straps
  chip(1, 1, 0.5, 6.6, 0.5); chip(0.9, 0.7, 2, 6.6, -1.2); chip(0.9, 0.7, 2, 6.6, 0); bits(3, -1.6, 6.6, -1, 0.5, 0);
  for (let i = 0; i < 4; i++) { const z = -2.85 + i * 1.9, s = i % 2 ? -1 : 1; b.add(cyl(0.9, 6.4, 12), { at: [0, 5.5, z], rot: [0, 0, PI / 2] }).add(cyl(0.34, 0.22, 8), { at: [s * 3.3, 5.5, z], rot: [0, 0, PI / 2] }); }
  for (const s of [1, -1]) b.add(box(0.2, 2.2, 7.7), { at: [s * 3.5, 5.5, 0] }).add(box(0.6, 0.1, 7.7), { at: [s * 1.8, 4.55, 0] });
  b.add(box(0.06, 0.5, 2.2), { at: [3.63, 5.5, -1.9] }).add(box(0.06, 0.5, 2.2), { at: [3.63, 5.5, 1.9] }).add(box(0.06, 0.5, 2.2), { at: [-3.63, 5.5, 0] });

  // three reaction wheels at right angles on one block: motor, a three-armed foot, a guard ring on posts; the flywheel turns
  const wheel = (at, rot, a, speed) => {
    const u = b.child(at, rot), f = u.child([0, 1.05, 0]);
    u.add(cyl(0.9, 0.7, 12), { at: [0, 0.35, 0] }).add(cyl(1.78, 0.1, 3), { at: [0, 0.05, 0], rot: [0, a, 0] }).add(ring(1.74, 0.06, 28), { at: [0, 1.05, 0], rot: [PI / 2, 0, 0] });
    for (let j = 0; j < 3; j++) { const c = a + (j * 2 * PI) / 3; u.add(box(0.24, 1.1, 0.24), { at: [Math.sin(c) * 1.74, 0.55, Math.cos(c) * 1.74], rot: [0, c, 0] }); }
    f.add(cyl(1.5, 0.5, 28)).add(cyl(1.18, 0.54, 28)).add(cyl(0.42, 0.8, 8));
    for (let j = 0; j < 5; j++) { const c = (j * 2 * PI) / 5; f.add(cyl(0.22, 0.56, 8), { at: [Math.sin(c) * 0.8, 0, Math.cos(c) * 0.8] }); }
    wheels.push([f.group, speed]);
  };
  b.add(box(2.4, 2.4, 2.4), { at: [-0.6, 1.05, -0.6] }).add(box(1.4, 0.6, 1.4), { at: [-0.6, 2.55, -0.6] }).add(box(9, 0.3, 0.7), { at: [0, 3, -0.6] }).add(box(0.7, 0.3, 9), { at: [-0.6, 3, 0] });
  wheel([0.6, 1.05, -0.6], [0, 0, -PI / 2], PI, 5.2); wheel([-0.6, 1.05, 0.6], [PI / 2, 0, 0], 1.5 * PI, -3.4); wheel([-0.6, -0.15, -0.6], [PI, 0, 0], 0, 2.3);
  // three magnetic torque rods, one along each axis: core, winding, two flanges, two mounts
  const torq = (at, ax) => { const o = (v) => at.map((c, i) => c + (i === ax ? v : 0)), rot = [[0, 0, PI / 2], [0, 0, 0], [PI / 2, 0, 0]][ax];
    b.add(cyl(0.2, 7, 6), { at, rot }).add(cyl(0.42, 5.2, 12), { at, rot }); for (const s of [1, -1]) b.add(cyl(0.52, 0.12, 12), { at: o(s * 2.66), rot }).add(box(0.7, 0.7, 0.7), { at: o(s * 3.3) }); };
  torq([0, 3.6, 3.3], 0); torq([3.3, 0.2, -3.3], 1); torq([-3.3, -1.9, 0], 2);

  // the star tracker looking out of one side: its box and board, the lens, the conical baffle with two vanes
  b.add(box(2.6, 2.6, 2.6), { at: [-1.3, -4.1, -0.9] }).add(box(0.16, 3, 3), { at: [0.25, -4.1, -0.9] }).add(box(2.8, 0.2, 3), { at: [-1.3, -5.5, -0.9] }).add(cyl(0.9, 1, 12), { at: [-3.1, -4.1, -0.9], rot: [0, 0, PI / 2] }).add(cyl(1, 1.25, 16, 1.3), { at: [-4.22, -4.1, -0.9], rot: [0, 0, PI / 2], th: 20 });
  b.add(cyl(1.3, 2, 16, 1.95), { at: [-5.9, -4.1, -0.9], rot: [0, 0, PI / 2], as: 'hull', th: 20 }).add(ring(1.95, 0.07, 28), { at: [-6.9, -4.1, -0.9], rot: [0, PI / 2, 0], as: 'hull' });
  for (const [x, r] of [[-5.4, 1.3], [-6.1, 1.55]]) b.add(ring(r, 0.05, 24), { at: [x, -4.1, -0.9], rot: [0, PI / 2, 0] });
  // the thruster: the tank in its strap, the pipe down one corner past a valve, the chamber, and outside the nozzle
  b.add(ball(1.5, 12), { at: [-2, -4.2, 2.3] }).add(ring(1.53, 0.06, 24), { at: [-2, -4.2, 2.3], rot: [PI / 2, 0, 0] }).add(cyl(0.25, 0.5, 8), { at: [-2, -2.55, 2.3] }).add(box(0.5, 0.8, 0.5), { at: [-3.75, -4.2, 3.75] });
  b.add(tube([[-2.9, -5.05, 3.1], [-3.5, -6.3, 3.5], [-3.6, -8, 3.6], [-3.6, -12, 3.6], [-3.6, -15.2, 3.6], [-3.4, -16.2, 3.4]], 0.13), {}).add(box(0.8, 1.1, 0.8), { at: [-3.6, -9.6, 3.6] }).add(cyl(0.28, 0.7, 8), { at: [-3.6, -10.5, 3.6] }).add(cyl(0.42, 0.5, 8), { at: [-3.4, -16.15, 3.4] });
  b.add(cone(0.75, 1.4, 14), { at: [-3.4, -17.2, 3.4], as: 'hull' });
  // the wiring loom down one corner, from the stack to the camera, in five clamps
  for (const z of [-2.7, -3.05, -3.4]) b.add(tube([[-3.7, 15.6, z + 0.3], [-4.3, 14.7, z], [-4.3, 5, z], [-4.3, -4.6, z], [-3.9, -5.8, z + 0.3], [-2.9, -6.2, z + 0.9]], 0.11, 5), {});
  for (const y of [12.5, 8.2, 3.6, -0.6, -4]) b.add(box(0.42, 0.3, 1.2), { at: [-4.3, y, -3.05] });

  // the camera at the far end: sensor board and sensor, the body, the lens of stepped rings with glass between them, four tie rods, the hood
  b.add(box(6, 0.16, 6), { at: [0, -6.5, 0] }).add(box(5, 0.9, 5), { at: [0, -7.6, 0] }).add(box(0.5, 0.45, 2.4), { at: [-2.6, -6.2, -0.4] }).add(box(2.2, 0.3, 1.7), { at: [0, -6.73, 0] }); chip(1.5, 1.5, 0.9, -6.5, 0.7, 0.22);
  for (const [x, z] of Q4(2.38)) b.add(cyl(0.18, 0.6, 6), { at: [x, -6.87, z] }).add(cyl(0.1, 8.35, 6), { at: [x, -12.22, z] });
  for (const [r, h, y, r2, th] of [[1.9, 1.4, -8.75], [1.7, 0.5, -9.7], [2.3, 1.6, -10.75, 2.3, 10], [2.1, 0.5, -11.8], [2.7, 1.6, -12.85], [2.5, 0.5, -13.9], [3.2, 2.25, -15.27, 2.9]]) b.add(cyl(r, h, 24, r2 || r), { at: [0, y, 0], th: th || 24 });
  b.add(cyl(2.8, 0.2, 24), { at: [0, -16.52, 0] }).add(cyl(1.8, 0.3, 24), { at: [0, -16.6, 0] }).add(cyl(0.8, 0.36, 24), { at: [0, -16.65, 0] });
  b.add(cyl(3.6, 1.2, 24, 3.3), { at: [0, -17, 0], as: 'hull' }).add(cyl(3.3, 1.22, 24, 3.05), { at: [0, -17, 0], as: 'hull' }).add(cyl(3.95, 0.14, 24), { at: [0, -16.67, 0], as: 'hull' });

  d.done(); d.group.add(veil());
  return { group: d.group, size: 44, lift: 0, tick(t) { for (const [g, s] of wheels) g.rotation.y = t * s; pose.group.rotation.z = TILT - PI / 2 + Math.sin(t * 0.31) * 0.03; b.group.rotation.y = ROLL + Math.sin(t * 0.23) * 0.04; } };
}
