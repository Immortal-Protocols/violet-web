// Line drawings of machines, seen through: every part is drawn by its edges. What is inside is drawn first, fine and
// faint, with its own hidden lines removed; then the hull over it, heavier, with its hidden lines removed; the hull does
// not hide what is inside. The one part our kernel runs on is drawn in the accent. (After the technical-drawing skills
// for three.js: edges by crease angle, a depth pass per class of line, heavier lines for the outline.)
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
export const PI = Math.PI, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (r, h, n = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n), ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.round(n * 0.66)), ring = (r, t, n = 28) => new THREE.TorusGeometry(r, t, 6, n), cone = (r, h, n = 20) => new THREE.ConeGeometry(r, h, n);
export const tube = (pts, r = 0.1, n = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), pts.length * 8, r, n);

// the pens: shared by every drawing, so a change of colours reaches them all
export function pens() {
  const ink = new THREE.Color('#f2f1ec'), hot = new THREE.Color('#ff6200');
  const depth = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
  const P = { ink, hot, depth,
    inner: new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.36 }),
    hull: new LineMaterial({ color: 0xffffff, linewidth: 2.4, transparent: true, opacity: 0.95 }),
    hotL: new LineMaterial({ color: 0xffffff, linewidth: 2.4, transparent: true }),
    hotF: new THREE.MeshBasicMaterial({ color: hot, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }),
    look(L) { ink.set(L.dark ? '#f2f1ec' : L.v.ink); hot.set(L.accent); P.inner.color.copy(ink); P.hull.color.copy(ink); P.hotL.color.copy(hot); P.hotF.color.copy(hot); P.inner.opacity = L.dark ? 0.34 : 0.46; },
    size(w, h, d) { P.hull.resolution.set(w, h); P.hotL.resolution.set(w, h); P.hull.linewidth = Math.max(0.8, 0.55 * d); P.hotL.linewidth = Math.max(0.9, 0.65 * d); } };
  P.hull.color.copy(ink); P.hotL.color.copy(hot); return P;
}

// A sheet: parts are added to it as 'inner', 'hull' or 'hot'; done() makes of each class one object. A sheet can have
// children that move (a rotor, a joint): each is a sheet of its own on a group.
export class Sheet {
  constructor(pen, at = [0, 0, 0], rot = [0, 0, 0]) { this.pen = pen; this.group = new THREE.Group(); this.group.position.set(...at); this.group.rotation.set(...rot); this.e = { inner: [], hull: [], hot: [] }; this.f = { inner: [], hull: [], hot: [] }; this.kids = []; }
  // one part: a geometry, where it is, how it is turned, how big, which class, and the crease angle that makes an edge
  add(g, { at = [0, 0, 0], rot = [0, 0, 0], s = 1, as = 'inner', th = 24 } = {}) {
    M4.compose(V.set(...at), Q.setFromEuler(E.set(...rot)), typeof s === 'number' ? S.set(s, s, s) : S.set(...s));
    const ed = new THREE.EdgesGeometry(g, th).applyMatrix4(M4); this.e[as].push(ed.attributes.position.array);
    const fg = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(M4); this.f[as].push(fg.attributes.position.array); ed.dispose(); fg.dispose(); g.dispose(); return this;
  }
  // a part that already stands somewhere (a mesh of another model): its geometry, and the matrix that puts it there
  addAt(g, matrix, as = 'inner', th = 24) { const ed = new THREE.EdgesGeometry(g, th).applyMatrix4(matrix); if (ed.attributes.position) this.e[as].push(ed.attributes.position.array); const fg = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(matrix); this.f[as].push(fg.attributes.position.array); ed.dispose(); fg.dispose(); return this; }
  // the same part at many places: [[x, y, z, rx, ry, rz], …]
  many(make, list, o = {}) { for (const p of list) this.add(make(), { ...o, at: [p[0], p[1], p[2]], rot: [p[3] || 0, p[4] || 0, p[5] || 0] }); return this; }
  child(at, rot) { const k = new Sheet(this.pen, at, rot); this.kids.push(k); this.group.add(k.group); return k; }
  done() {
    const cat = (list) => { const n = list.reduce((a, b) => a + b.length, 0), out = new Float32Array(n); let o = 0; for (const a of list) { out.set(a, o); o += a.length; } return out; };
    const faces = (list, mat, order) => { if (!list.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(cat(list), 3)); const m = new THREE.Mesh(g, mat); m.renderOrder = order; this.group.add(m); };
    const fat = (list, mat, order) => { if (!list.length) return; const g = new LineSegmentsGeometry(); g.setPositions(cat(list)); const l = new LineSegments2(g, mat); l.renderOrder = order; this.group.add(l); };
    faces(this.f.inner, this.pen.depth, 0); faces(this.f.hot, this.pen.depth, 0);
    if (this.e.inner.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(cat(this.e.inner), 3)); const l = new THREE.LineSegments(g, this.pen.inner); l.renderOrder = 1; this.group.add(l); }
    faces(this.f.hot, this.pen.hotF, 2); fat(this.e.hot, this.pen.hotL, 2.5);
    faces(this.f.hull, this.pen.depth, 4); fat(this.e.hull, this.pen.hull, 5);
    for (const k of this.kids) k.done(); this.e = this.f = null; return this;
  }
}
// what stands between the inside and the hull: the depth is forgotten, so the hull does not hide what was drawn
export function veil() { const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, transparent: true })); m.frustumCulled = false; m.renderOrder = 3; m.onBeforeRender = (r) => r.clearDepth(); return m; }

// ── a quadcopter, as the research programme flew one: frame plates and arms, four motors with their windings, the
//    speed controllers, the stack of boards in the middle (the flight computer on top), battery, camera on its gimbal
export function drone(pen) {
  const d = new Sheet(pen), props = [];
  const oct = (r, h) => cyl(r, h, 8);
  d.add(oct(8.6, 0.22), { at: [0, 1.6, 0], rot: [0, PI / 8, 0], as: 'hull' }).add(oct(8.6, 0.22), { at: [0, -1.6, 0], rot: [0, PI / 8, 0], as: 'hull' });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8; d.add(cyl(0.28, 3.0, 8), { at: [Math.cos(a) * 7.2, 0, Math.sin(a) * 7.2] }); d.add(cyl(0.2, 0.12, 6), { at: [Math.cos(a) * 7.2, 1.78, Math.sin(a) * 7.2] }); }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4, R1 = 24, arm = d.child([0, 0, 0], [0, -a, 0]);
    arm.add(cyl(0.95, 18, 14), { at: [15, 0, 0], rot: [0, 0, PI / 2], as: 'hull' }); arm.add(cyl(0.7, 18.2, 10), { at: [15, 0, 0], rot: [0, 0, PI / 2] });
    for (const x of [7.4, 9.2]) arm.add(box(0.5, 2.6, 2.6), { at: [x, 0, 0] });                              // the clamps that hold the arm
    arm.add(cyl(2.9, 0.3, 20), { at: [R1, 0.9, 0], as: 'hull' });                                              // motor plate
    for (let k = 0; k < 4; k++) { const b = (k / 4) * PI * 2 + PI / 4; arm.add(cyl(0.16, 0.5, 6), { at: [R1 + Math.cos(b) * 1.5, 0.75, Math.sin(b) * 1.5] }); }
    arm.add(cyl(2.4, 2.0, 24), { at: [R1, 2.1, 0], as: 'hull' }); arm.add(cyl(2.4, 0.5, 24, 1.3), { at: [R1, 3.35, 0], as: 'hull' });   // the bell and its cap
    for (let k = 0; k < 12; k++) { const b = (k / 12) * PI * 2; arm.add(box(1.2, 1.3, 0.42), { at: [R1 + Math.cos(b) * 1.35, 2.05, Math.sin(b) * 1.35], rot: [0, -b, 0] }); arm.add(box(0.3, 1.4, 0.7), { at: [R1 + Math.cos(b) * 2.0, 2.05, Math.sin(b) * 2.0], rot: [0, -b, 0] }); }   // the stator's teeth, wound
    for (let k = 0; k < 14; k++) { const b = ((k + 0.5) / 14) * PI * 2; arm.add(box(0.14, 1.5, 0.8), { at: [R1 + Math.cos(b) * 2.26, 2.05, Math.sin(b) * 2.26], rot: [0, -b, 0] }); }                                                                                   // the magnets in the bell
    arm.add(cyl(0.7, 1.7, 12), { at: [R1, 2.05, 0] }); arm.add(cyl(0.22, 3.4, 8), { at: [R1, 3.2, 0] }); for (const y of [1.3, 2.8]) arm.add(ring(0.5, 0.12, 14), { at: [R1, y, 0], rot: [PI / 2, 0, 0] });                                                                 // shaft and bearings
    arm.add(box(4.6, 0.5, 2.1), { at: [13.5, 1.25, 0] }); arm.add(box(1.4, 0.3, 1.4), { at: [12.6, 1.6, 0] }); arm.add(cyl(0.5, 1.3, 10), { at: [15.4, 1.3, 0], rot: [PI / 2, 0, 0] });                                                                                  // speed controller, its chip, its capacitor
    for (const z of [-0.5, 0, 0.5]) arm.add(tube([[15.8, 1.2, z], [18, 1.5, z * 1.4], [21, 1.4, z * 1.2], [R1 - 1.6, 1.3, z]], 0.11, 5), {});
    arm.add(tube([[11.2, 1.2, 0.3], [8.5, 1.9, 0.4], [5, 2.2, 0.2], [2.4, 2.6, 0.1]], 0.09, 5), {});
    arm.add(cyl(0.5, 0.5, 10), { at: [R1, -0.6, 0] }); arm.add(cyl(0.16, 7, 6), { at: [R1, -4.2, 0] }); arm.add(ball(0.55, 8), { at: [R1, -7.8, 0] });                                                                                                                 // a leg under each motor
    const p = arm.child([R1, 4.15, 0]);
    p.add(cyl(0.75, 0.7, 12), { as: 'hull' }); for (const s of [1, -1]) { p.add(box(9.6, 0.1, 1.5), { at: [s * 5.4, 0.1, 0], rot: [s * 0.24, 0, 0], as: 'hull' }); p.add(box(2.2, 0.1, 1.0), { at: [s * 11.0, 0.1, s * -0.1], rot: [s * 0.12, s * 0.12, 0], as: 'hull' }); }
    props.push([p.group, i % 2 ? 1 : -1]);
  }
  // the stack in the middle: power board, radio, and on top the flight computer
  for (const [x, z] of [[1.9, 1.9], [-1.9, 1.9], [1.9, -1.9], [-1.9, -1.9]]) d.add(cyl(0.18, 4.6, 6), { at: [x, 3.3, z] });
  d.add(box(4.6, 0.14, 4.6), { at: [0, 2.2, 0] }).add(box(4.6, 0.14, 4.6), { at: [0, 3.5, 0] }).add(box(4.6, 0.14, 4.6), { at: [0, 4.8, 0], as: 'hot' });
  d.add(box(1.5, 0.3, 1.5), { at: [0.2, 5.0, 0.2], as: 'hot' }).add(box(0.8, 0.22, 0.8), { at: [-1.3, 4.98, 1.2], as: 'hot' }).add(box(3.4, 0.5, 0.5), { at: [0, 5.1, -1.8], as: 'hot' }).add(box(0.5, 0.5, 2.6), { at: [1.9, 5.1, 0], as: 'hot' });
  for (let i = 0; i < 7; i++) d.add(box(0.26, 0.2, 0.5), { at: [-1.7 + i * 0.36, 2.4, 1.7] }).add(box(0.26, 0.16, 0.26), { at: [-1.6 + i * 0.52, 3.68, -1.2] }); d.add(box(1.8, 0.4, 1.2), { at: [0.6, 3.74, 0.6] }).add(box(1.1, 0.3, 1.1), { at: [-1.1, 2.42, -0.6] }).add(cyl(0.45, 0.9, 10), { at: [1.4, 2.7, -1.2] });
  d.add(cyl(0.14, 6.4, 6), { at: [-4.6, 5, -4.6] }).add(cyl(1.7, 0.6, 20), { at: [-4.6, 8.4, -4.6], as: 'hull' }).add(box(1.6, 0.14, 1.6), { at: [-4.6, 8.4, -4.6] }).add(cyl(0.5, 0.4, 8), { at: [-4.6, 1.9, -4.6] });   // the mast with the compass and satellite receiver
  for (const s of [1, -1]) d.add(cyl(0.09, 7, 5), { at: [s * 3.4, 4.6, 6.2], rot: [0.5, 0, s * -0.3] }).add(cyl(0.25, 0.9, 6), { at: [s * 2.55, 1.9, 4.75], rot: [0.5, 0, s * -0.3] });                                 // two aerials
  // battery, slung under: four cells, the strap, the plug
  d.add(box(11, 3.4, 5), { at: [0, -3.6, 0], as: 'hull' }); for (let i = 0; i < 4; i++) d.add(box(10.4, 0.66, 4.5), { at: [0, -4.75 + i * 0.77, 0] }); for (const x of [-3, 3]) d.add(box(1.3, 3.7, 5.3), { at: [x, -3.6, 0] });
  d.add(box(1.5, 0.9, 1.9), { at: [6.5, -3.2, 0] }).add(tube([[5.6, -3.0, 0.5], [7.5, -2.2, 0.6], [6.4, -0.6, 0.4], [3.4, 1.1, 0.3], [2.3, 2.1, 0.2]], 0.18), {}).add(tube([[5.6, -3.0, -0.5], [7.5, -2.2, -0.6], [6.4, -0.6, -0.4], [3.4, 1.1, -0.3], [2.3, 2.1, -0.2]], 0.18), {});
  // the camera on its gimbal, at the nose
  const gim = d.child([0, -2.4, 10.4]); gim.add(cyl(0.9, 1.0, 14), { at: [0, 1.2, 0] }).add(box(0.5, 0.5, 3.4), { at: [0, 0.5, 0] }); for (const s of [1, -1]) gim.add(box(0.4, 3.0, 0.5), { at: [s * 1.9, -0.8, 1.5] }); gim.add(box(4.2, 0.4, 0.5), { at: [0, 0.6, 1.5] });
  gim.add(cyl(0.7, 0.8, 12), { at: [2.25, -1.6, 1.5], rot: [0, 0, PI / 2] }).add(cyl(0.7, 0.8, 12), { at: [-2.25, -1.6, 1.5], rot: [0, 0, PI / 2] });
  gim.add(box(3.0, 2.4, 2.6), { at: [0, -1.6, 1.5], as: 'hull' }).add(cyl(0.95, 1.5, 18), { at: [0, -1.6, 3.4], rot: [PI / 2, 0, 0], as: 'hull' }).add(cyl(0.7, 1.7, 16), { at: [0, -1.6, 3.4], rot: [PI / 2, 0, 0] }).add(box(2.2, 1.8, 0.14), { at: [0, -1.6, 1.0] }).add(box(1.2, 1.2, 0.3), { at: [0, -1.6, 1.25] });
  d.done(); d.group.add(veil());
  return { group: d.group, size: 30, tick(t) { for (const [g, s] of props) g.rotation.y = t * 9 * s; d.group.position.y = Math.sin(t * 0.9) * 0.4; d.group.rotation.z = Math.sin(t * 0.6) * 0.03; d.group.rotation.x = Math.sin(t * 0.45) * 0.03; } };
}
