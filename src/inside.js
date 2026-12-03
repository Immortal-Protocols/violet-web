// What is under the back: a main board with its traces, pads and print, some eight hundred small parts set in rows as
// they are on a real board, chips with their marks, shield cans (one with a lid that lifts), sockets with gold pins and
// flat cables with their stiffeners, the two cameras with stepped barrels, the battery with its label and tab, the lower
// board with USB-C, speaker and motor, the antenna lead, screws, and the frame that holds it all.
// It is a plausible layout for a phone of this class, not a teardown of the real one. Lengths in centimetres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { W, H, D, R, FW, FH, SW, SH, SY, IX, IY, RY, rr, rand } from './model.js';

export const BY = FH / 2 - 2.78, BW = 6.6, BH = 4.55, BV0 = -2.3;   // the main board: centre, size, its lower edge
export const PCBZ = -0.02;                                           // the side of the board that faces the back
export const SOC = { x: -0.8, y: BY + 0.92, z: PCBZ - 0.045 };
export const TAGS = [
  { id: 'soc', name: 'Snapdragon 680', note: 'seL4 runs here', at: [SOC.x, SOC.y, SOC.z], on: true },
  { id: 'radio', name: 'Radios', note: 'Wi-Fi, Bluetooth', at: [-1.72, BY - 1.22, -0.18] },
  { id: 'battery', name: 'Battery', note: '5000 mAh', at: [0.15, -1.6, -0.28] },
  { id: 'usb', name: 'USB-C', at: [0, -FH / 2 + 0.55, 0] },
];
const PPC = 300;   // pixels of board picture per centimetre

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, aniso) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }

// A board's picture: solder mask, tracks that run in bundles and turn at 45°, vias, pads for every part, a little print.
function boardPicture(wcm, hcm, seed, pads, big) {
  const w = Math.round(wcm * PPC), h = Math.round(hcm * PPC), [cv, c] = canvas(w, h), rnd = rand(seed), g = 8;
  c.fillStyle = '#15191b'; c.fillRect(0, 0, w, h);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const snap = (v) => Math.round(v / g) * g, vias = [];
  // ground pour: a faint cross-hatch under everything
  c.strokeStyle = 'rgba(255,255,255,0.018)'; c.lineWidth = 1; for (let i = -h; i < w; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); }
  // bundles of tracks
  for (let b = 0; b < Math.round(wcm * hcm * 1.5); b++) {
    let x = snap(rnd() * w), y = snap(rnd() * h), n = 3 + Math.floor(rnd() * 9), dx = rnd() > 0.5 ? 1 : -1; const pts = [[x, y]];
    for (let s = 0; s < 2 + Math.floor(rnd() * 4); s++) { const len = snap(40 + rnd() * 260); if (s % 2 === 0) x += dx * len; else { x += dx * len * 0.5; y += (rnd() > 0.5 ? 1 : -1) * len * 0.5; } pts.push([x, y]); }
    c.lineWidth = 2.2; for (let k = 0; k < n; k++) { c.strokeStyle = k % 4 === 0 ? '#454d51' : '#2c3336'; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py + k * 6) : c.moveTo(px, py + k * 6))); c.stroke(); if (rnd() > 0.6) vias.push([pts[pts.length - 1][0], pts[pts.length - 1][1] + k * 6]); }
  }
  // single tracks wandering between parts
  for (let i = 0; i < Math.round(wcm * hcm * 16); i++) {
    let x = snap(rnd() * w), y = snap(rnd() * h), dir = Math.floor(rnd() * 8); c.strokeStyle = rnd() > 0.8 ? '#4b5357' : '#30373a'; c.lineWidth = rnd() > 0.85 ? 4 : 2; c.beginPath(); c.moveTo(x, y);
    for (let s = 0; s < 2 + Math.floor(rnd() * 5); s++) { const len = snap(16 + rnd() * 120), a = (dir * Math.PI) / 4; x += Math.round(Math.cos(a)) * len; y += Math.round(Math.sin(a)) * len; c.lineTo(x, y); dir = (dir + (rnd() > 0.5 ? 1 : 7)) % 8; }
    c.stroke(); vias.push([x, y]);
  }
  for (const [x, y] of vias) { c.fillStyle = '#6a7073'; c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); c.fillStyle = '#060707'; c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill(); }
  // gold test points and the plated ring round the edge
  for (let i = 0; i < Math.round(wcm * hcm * 2.2); i++) { c.fillStyle = '#a58c54'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 4 + rnd() * 3, 0, 7); c.fill(); }
  c.strokeStyle = '#3a3526'; c.lineWidth = 7; c.strokeRect(6, 6, w - 12, h - 12);
  // pads, print
  for (const p of pads) { c.fillStyle = p.gold ? '#a58c54' : '#8d9193'; c.fillRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); }
  c.strokeStyle = 'rgba(214,218,220,0.5)'; c.fillStyle = 'rgba(214,218,220,0.55)'; c.lineWidth = 1.5; c.font = '500 11px "Geist Mono Variable", monospace';
  for (const b of big) { c.strokeRect(b.x - b.w / 2 - 5, b.y - b.h / 2 - 5, b.w + 10, b.h + 10); c.beginPath(); c.arc(b.x - b.w / 2 - 12, b.y - b.h / 2 - 12, 3, 0, 7); c.fill(); if (b.name) c.fillText(b.name, b.x - b.w / 2 - 4, b.y + b.h / 2 + 20); }
  for (let i = 0; i < Math.round(wcm * hcm * 5); i++) c.fillText(['C', 'R', 'L', 'U', 'D', 'TP', 'FB'][Math.floor(rnd() * 7)] + Math.floor(100 + rnd() * 880), rnd() * w, rnd() * h);
  return cv;
}
function chipPicture(lines, die) {
  const [cv, c] = canvas(256, 256); c.fillStyle = '#232426'; c.fillRect(0, 0, 256, 256);
  const im = c.getImageData(0, 0, 256, 256), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 9; d[i] += n; d[i + 1] += n; d[i + 2] += n; } c.putImageData(im, 0, 0);
  c.fillStyle = 'rgba(205,208,210,0.6)'; c.font = `500 ${die ? 30 : 26}px "Geist Mono Variable", monospace`; lines.forEach((l, i) => c.fillText(l, 26, 96 + i * 38));
  c.beginPath(); c.arc(34, 34, 9, 0, 7); c.fill(); return cv;
}
function diePicture() {   // the processor's floor plan: eight cores, graphics, the radio, memory, pads all round
  const [cv, c] = canvas(512, 512), rnd = rand(3); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 2;
  c.strokeRect(14, 14, 484, 484); for (let i = 0; i < 30; i++) for (const s of [0, 1, 2, 3]) { const t = 30 + i * 15.2; c.fillRect(s < 2 ? t : s === 2 ? 20 : 484, s === 0 ? 20 : s === 1 ? 484 : t, s < 2 ? 7 : 8, s < 2 ? 8 : 7); }
  const blk = (x, y, w, h, fill) => { c.strokeRect(x, y, w, h); c.globalAlpha = fill; c.fillRect(x, y, w, h); c.globalAlpha = 0.5; for (let i = 0; i < (w * h) / 700; i++) c.fillRect(x + 6 + rnd() * (w - 12), y + 6 + rnd() * (h - 12), rnd() > 0.5 ? 12 + rnd() * 20 : 2, rnd() > 0.5 ? 2 : 10 + rnd() * 14); c.globalAlpha = 1; };
  for (let i = 0; i < 4; i++) { blk(48 + i * 74, 48, 66, 92, 0.16); blk(48 + i * 58, 150, 50, 60, 0.07); }
  blk(352, 48, 112, 162, 0.1); blk(48, 222, 190, 150, 0.2); blk(248, 222, 216, 86, 0.05); blk(248, 318, 104, 146, 0.12); blk(362, 318, 102, 146, 0.04); blk(48, 382, 190, 82, 0.08);
  return cv;
}
function batteryPicture() {
  const [cv, c] = canvas(560, 860); c.fillStyle = '#242527'; c.fillRect(0, 0, 560, 860); c.fillStyle = 'rgba(200,203,205,0.62)'; c.strokeStyle = 'rgba(200,203,205,0.62)'; c.lineWidth = 2;
  c.font = '500 30px "Space Grotesk Variable", sans-serif'; c.fillText('5000 mAh', 44, 96); c.font = '400 15px "Geist Mono Variable", monospace';
  ['Li-ion polymer battery', '3.87 V   19.35 Wh', 'limited charge voltage 4.45 V', 'model NH50'].forEach((t, i) => c.fillText(t, 44, 136 + i * 24));
  c.strokeRect(44, 250, 88, 88); for (let i = 0; i < 36; i++) if ((i * 7) % 3) c.fillRect(52 + (i % 6) * 12, 258 + Math.floor(i / 6) * 12, 10, 10);
  for (let i = 0; i < 46; i++) c.fillRect(160 + i * 7, 250, i % 3 ? 2 : 4, 52);
  for (const [x, k] of [[60, 0], [130, 1], [200, 2], [270, 3]]) { c.beginPath(); if (k === 1) { c.moveTo(x, 720); c.lineTo(x + 20, 684); c.lineTo(x + 40, 720); c.closePath(); } else c.arc(x + 20, 702, 20, 0, 7); c.stroke(); if (k === 2) { c.beginPath(); c.moveTo(x + 6, 688); c.lineTo(x + 34, 716); c.stroke(); } }
  c.font = '400 12px "Geist Mono Variable", monospace'; for (let i = 0; i < 5; i++) c.fillText('do not disassemble, crush, heat above 60 °C or dispose of in fire', 44, 760 + i * 17);
  return cv;
}
function flexPicture() { const [cv, c] = canvas(96, 512); c.fillStyle = '#2a2622'; c.fillRect(0, 0, 96, 512); c.strokeStyle = '#6a5a44'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(10 + i * 7, 0); c.lineTo(10 + i * 7, 512); c.stroke(); } return cv; }

export function buildInside({ anisotropy = 8 } = {}) {
  const group = new THREE.Group(), mats = [], rnd = rand(21);
  const M = (o, Cls = THREE.MeshStandardMaterial) => { const m = new Cls(o); mats.push(m); return m; };
  const add = (g, m, x, y, z, { rz = 0, cast = true, parent = group } = {}) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
  const rb = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const cyl = (r, h, s = 32, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, s); g.rotateX(Math.PI / 2); return g; };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const many = (g, m, items, cast = false) => { const im = new THREE.InstancedMesh(g, m, items.length); items.forEach((it, i) => { e.set(it.rx || 0, it.ry || 0, it.rz || 0); im.setMatrixAt(i, m4.compose(v3.set(it.x, it.y, it.z), q.setFromEuler(e), s3.set(it.sx || 1, it.sy || 1, it.sz || 1))); }); im.castShadow = cast; im.receiveShadow = true; group.add(im); return im; };

  const mCan = M({ color: 0xa4a7aa, metalness: 1, roughness: 0.34 }), mSteel = M({ color: 0xc6c8ca, metalness: 1, roughness: 0.22 }), mFrame = M({ color: 0x4a4c50, metalness: 0.9, roughness: 0.42 });
  const mPlastic = M({ color: 0x1d1e20, metalness: 0.05, roughness: 0.6 }), mGold = M({ color: 0xb59a5e, metalness: 1, roughness: 0.3 }), mRubber = M({ color: 0x1a1a1b, metalness: 0, roughness: 0.92 });
  const mLens = M({ color: 0x05060a, metalness: 0.3, roughness: 0.03, clearcoat: 1 }, THREE.MeshPhysicalMaterial), mLed = M({ color: 0xd9c45a, emissive: 0x4a3d0a, roughness: 0.5 }), mWhite = M({ color: 0xd8d6d0, roughness: 0.6 });
  const mFlex = M({ map: tex(flexPicture(), anisotropy), metalness: 0.3, roughness: 0.5 }), mParts = M({ vertexColors: true, metalness: 0.35, roughness: 0.5 });
  const chipM = (lines, die) => M({ map: tex(chipPicture(lines, die), anisotropy), metalness: 0.1, roughness: 0.52 });

  // ── frame: the wall round everything, the plate behind, the battery's bay, ribs, bosses for screws
  { const ring = rr(W - 0.04, H - 0.04, R - 0.02); ring.holes.push(rr(W - 0.52, H - 0.52, R - 0.26)); const g = new THREE.ExtrudeGeometry(ring, { depth: 0.6, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -0.3); add(g, mFrame, 0, 0, 0.02); }
  add(new THREE.ExtrudeGeometry(rr(W - 0.5, H - 0.5, R - 0.25), { depth: 0.05, bevelEnabled: false, curveSegments: 20 }), mFrame, 0, 0, 0.17, { cast: false });
  for (const [x, y, w, h] of [[0.15, 2.78, 5.9, 0.07], [0.15, -5.92, 5.9, 0.07], [-2.72, -1.55, 0.07, 8.8], [3.02, -1.55, 0.07, 8.8]]) add(new THREE.BoxGeometry(w, h, 0.3), mFrame, x, y, 0.03);
  for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(0.05, 0.5, 0.2), mFrame, -3.1 + i * 0.78, -FH / 2 + 2.02, 0.07);

  // ── battery: the cell, its label, the pull tab, its little board and cable
  add(rb(5.5, 8.5, 0.44, 0.13), M({ color: 0x242527, metalness: 0.3, roughness: 0.34 }), 0.15, -1.55, -0.06);
  { const lab = add(new THREE.PlaneGeometry(4.7, 7.2), M({ map: tex(batteryPicture(), anisotropy), metalness: 0.2, roughness: 0.42 }), 0.15, -1.7, -0.283, { cast: false }); lab.rotation.y = Math.PI; }
  add(rb(1.5, 0.5, 0.012, 0.004), M({ color: 0x8f9395, metalness: 0.4, roughness: 0.5 }), 0.15, -5.55, -0.287, { cast: false });
  add(new THREE.BoxGeometry(3.6, 0.36, 0.06), M({ color: 0x14181a, metalness: 0.2, roughness: 0.6 }), -0.9, 2.5, -0.2); add(rb(1.1, 0.55, 0.03, 0.01), mFlex, -1.8, 2.75, -0.26, { cast: false });

  // ── main board
  const pads = [], bigs = [], occ = new Uint8Array(Math.ceil(BW / 0.04) * Math.ceil(BH / 0.04)), GW = Math.ceil(BW / 0.04), GH = Math.ceil(BH / 0.04);
  const cells = (x, v, w, h) => [Math.max(0, Math.floor((x - w / 2 + BW / 2) / 0.04)), Math.min(GW - 1, Math.floor((x + w / 2 + BW / 2) / 0.04)), Math.max(0, Math.floor((v - h / 2 - BV0) / 0.04)), Math.min(GH - 1, Math.floor((v + h / 2 - BV0) / 0.04))];
  const block = (x, v, w, h) => { const [a, b, c2, d] = cells(x, v, w, h); for (let j = c2; j <= d; j++) for (let i = a; i <= b; i++) occ[j * GW + i] = 1; };
  const free = (x, v, w, h) => { if (x - w / 2 < -BW / 2 + 0.08 || x + w / 2 > BW / 2 - 0.08 || v - h / 2 < BV0 + 0.08 || v + h / 2 > BV0 + BH - 0.08) return false; const [a, b, c2, d] = cells(x, v, w, h); for (let j = c2; j <= d; j++) for (let i = a; i <= b; i++) if (occ[j * GW + i]) return false; return true; };
  const px = (x, v) => [(BW / 2 - x) * PPC, (BV0 + BH - v) * PPC];           // board place → pixel of its picture (as seen from the back)
  const pad = (x, v, w, h, gold) => { const [X, Y] = px(x, v); pads.push({ x: X, y: Y, w: w * PPC, h: h * PPC, gold }); };
  const CV = IY + RY - BY, FV = IY - RY - BY;                                // the camera's and the flash's place on the board
  block(IX, CV, 1.72, 1.72); block(IX, FV, 1.3, 1.1);
  const chips = [], big = (x, v, w, h, lines, name, ht = 0.085) => { block(x, v, w + 0.1, h + 0.1); const [X, Y] = px(x, v); bigs.push({ x: X, y: Y, w: w * PPC, h: h * PPC, name }); const o = add(new THREE.BoxGeometry(w, h, ht), chipM(lines), x, BY + v, PCBZ - ht / 2); chips.push(o); return o; };
  // processor with memory on it, storage, power, radio, audio: the big parts
  const soc = big(SOC.x, SOC.y - BY, 1.25, 1.25, ['SM6225', '001 AB', 'T2413'], 'U1', 0.09);
  big(0.42, 1.0, 0.9, 1.15, ['KM8V', '128G', 'UFS'], 'U2'); big(0.42, 0.02, 0.5, 0.5, ['PM61', '25'], 'U3', 0.07);
  big(-2.5, -1.3, 0.78, 0.78, ['WCN', '3950'], 'U7'); big(-1.45, -1.05, 0.55, 0.42, ['QPA', '5461'], 'U8', 0.07); big(-1.45, -1.56, 0.55, 0.42, ['QPA', '5463'], 'U9', 0.07); big(-0.72, -1.3, 0.42, 0.62, ['SKY', '77'], 'U10', 0.07);
  big(0.48, -0.95, 0.6, 0.6, ['PMI', '632'], 'U12', 0.07); big(0.5, -1.58, 0.46, 0.46, ['WCD', '9370'], 'U13', 0.07);
  for (let i = 0; i < 4; i++) { const v = -0.55 - i * 0.44; block(2.88, v, 0.36, 0.36); add(rb(0.34, 0.34, 0.17, 0.03), M({ color: 0x3a3b3d, metalness: 0.5, roughness: 0.6 }), 2.88, BY + v, PCBZ - 0.085); pad(2.88, v, 0.4, 0.4); }
  // the SIM and card socket
  block(-2.45, 1.22, 1.45, 1.8); { const sim = add(rb(1.4, 1.75, 0.13, 0.03), mSteel, -2.45, BY + 1.22, PCBZ - 0.065); for (let i = 0; i < 2; i++) add(new THREE.BoxGeometry(0.9, 0.02, 0.01), mFrame, -2.45, BY + 0.85 + i * 0.75, PCBZ - 0.135, { cast: false }); add(rb(0.5, 0.36, 0.012, 0.004), mFrame, -2.45, BY + 1.22, PCBZ - 0.134, { cast: false }); }
  // shield cans: a frame of walls and a lid; the one over the processor has a lid that lifts
  const can = (x, v, w, h, ht = 0.15) => { for (const [dx, dv, ww, hh] of [[0, h / 2, w, 0.03], [0, -h / 2, w, 0.03], [w / 2, 0, 0.03, h], [-w / 2, 0, 0.03, h]]) { add(new THREE.BoxGeometry(ww, hh, ht), mCan, x + dx, BY + v + dv, PCBZ - ht / 2); block(x + dx, v + dv, ww + 0.06, hh + 0.06); pad(x + dx, v + dv, ww + 0.05, hh + 0.05); }
    const lid = add(rb(w + 0.04, h + 0.04, 0.02, 0.008), M({ color: 0xaeb1b4, metalness: 1, roughness: 0.3, transparent: true }), x, BY + v, PCBZ - ht - 0.008); for (let i = 0; i < 3; i++) add(cyl(0.035, 0.004, 12), mFrame, -w / 2 + 0.18 + i * 0.16, h / 2 - 0.16, -0.012, { cast: false, parent: lid }); return lid; };
  const lid = can(SOC.x + 0.5, 0.72, 2.6, 2.25); can(-1.72, -1.22, 2.75, 1.3); can(0.48, -1.22, 1.0, 1.3);
  // sockets with gold pins along the lower edge; two of them carry a cable under a steel stiffener
  const pins = []; for (const [x, n, cable] of [[-1.9, 16, 1], [0.1, 22, 0], [2.2, 18, 1]]) { const L = n * 0.045 + 0.16, v = -2.1; block(x, v, L + 0.1, 0.34); add(new THREE.BoxGeometry(L, 0.26, 0.07), mPlastic, x, BY + v, PCBZ - 0.035);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { pins.push({ x: x - L / 2 + 0.1 + i * 0.045, y: BY + v + s * 0.09, z: PCBZ - 0.072 }); pad(x - L / 2 + 0.1 + i * 0.045, v + s * 0.16, 0.022, 0.07, true); }
    if (cable) { add(rb(L + 0.14, 0.4, 0.022, 0.008), mSteel, x, BY + v, PCBZ - 0.085); add(rb(L * 0.8, 1.0, 0.016, 0.005), mFlex, x, BY + v - 0.62, PCBZ - 0.1, { cast: false }); } }
  many(new THREE.BoxGeometry(0.022, 0.07, 0.014), mGold, pins);
  // the small parts: capacitors (tan with silver ends) and resistors (black), in rows beside what they serve
  const small = (body) => { const a = new THREE.BoxGeometry(0.062, 0.05, 0.042), b = new THREE.BoxGeometry(0.02, 0.052, 0.044), c = b.clone(); b.translate(-0.041, 0, 0); c.translate(0.041, 0, 0); const col = (g, hex) => { const k = new THREE.Color(hex), n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) arr.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); }; col(a, body); col(b, 0xb9bcbe); col(c, 0xb9bcbe); return mergeGeometries([a, b, c]); };
  const caps = [], ress = [];
  for (let t = 0; t < 5200 && caps.length + ress.length < 900; t++) {
    const x = -BW / 2 + rnd() * BW, v = BV0 + rnd() * BH, horiz = rnd() > 0.5, n = 1 + Math.floor(rnd() * rnd() * 7), pitch = 0.078, list = rnd() > 0.42 ? caps : ress;
    const w = horiz ? 0.13 : n * pitch, h = horiz ? n * pitch : 0.13; if (!free(x, v, w + 0.04, h + 0.04)) continue; block(x, v, w + 0.03, h + 0.03);
    for (let i = 0; i < n; i++) { const ox = horiz ? 0 : (i - (n - 1) / 2) * pitch, ov = horiz ? (i - (n - 1) / 2) * pitch : 0; list.push({ x: x + ox, y: BY + v + ov, z: PCBZ - 0.021, rz: horiz ? 0 : Math.PI / 2 }); for (const s of [-1, 1]) pad(x + ox + (horiz ? s * 0.045 : 0), v + ov + (horiz ? 0 : s * 0.045), horiz ? 0.036 : 0.06, horiz ? 0.06 : 0.036); }
  }
  many(small(0x8b7a63), mParts, caps); many(small(0x17171a), mParts, ress);
  // the board itself, cut round the camera, with its picture
  { const sh = new THREE.Shape(); sh.moveTo(-BW / 2, BV0); sh.lineTo(BW / 2, BV0); sh.lineTo(BW / 2, BV0 + BH); sh.lineTo(-BW / 2, BV0 + BH); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(IX - 0.8, CV - 0.8); hole.lineTo(IX - 0.8, CV + 0.8); hole.lineTo(IX + 0.8, CV + 0.8); hole.lineTo(IX + 0.8, CV - 0.8); hole.closePath(); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (BW / 2 - p.getX(i)) / BW, (p.getY(i) - BV0) / BH);
    add(g, M({ map: tex(boardPicture(BW, BH, 5, pads, bigs), anisotropy), metalness: 0.3, roughness: 0.5 }), 0, BY, PCBZ, { cast: false }); }

  // ── cameras: a steel can, a barrel in steps with a toothed ring, glass
  const camera = (x, y, s, z0) => { const g = new THREE.Group(); g.position.set(x, y, z0); g.scale.setScalar(s); group.add(g); const P = { parent: g };
    add(rb(1.5, 1.5, 0.3, 0.07), mCan, 0, 0, -0.15, P); add(rb(1.34, 1.34, 0.05, 0.02), mFrame, 0, 0, -0.32, P); add(cyl(0.62, 0.1, 48), mFrame, 0, 0, -0.38, P); add(cyl(0.52, 0.12, 48), mPlastic, 0, 0, -0.47, P);
    const teeth = []; for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; teeth.push({ x: Math.cos(a) * 0.57, y: Math.sin(a) * 0.57, z: -0.4, rz: a }); } const t = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.035, 0.06), mSteel, 44); teeth.forEach((it, i) => { e.set(0, 0, it.rz); t.setMatrixAt(i, m4.compose(v3.set(it.x, it.y, it.z), q.setFromEuler(e), s3.set(1, 1, 1))); }); g.add(t);
    add(cyl(0.4, 0.03, 40), mLens, 0, 0, -0.535, P); const ir = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 40), mFrame); ir.position.z = -0.55; g.add(ir); add(cyl(0.13, 0.01, 24), M({ color: 0x1a1d33, metalness: 0.8, roughness: 0.1 }), 0, 0, -0.553, P);
    add(rb(0.5, 1.1, 0.016, 0.005), mFlex, 0.2, -1.2, -0.02, { parent: g, cast: false }); return g; };
  camera(IX, IY + RY, 0.86, PCBZ + 0.06); camera(0, SY + SH / 2 - 0.42, 0.34, 0.16).rotation.y = Math.PI;
  // the flash: a ceramic package with its yellow window, on a strip of board
  add(rb(1.0, 0.8, 0.04, 0.01), M({ color: 0x0c1410, metalness: 0.3, roughness: 0.5 }), IX, IY - RY, PCBZ - 0.02); add(rb(0.5, 0.5, 0.1, 0.02), mWhite, IX, IY - RY, PCBZ - 0.09); add(rb(0.3, 0.3, 0.02, 0.008), mLed, IX, IY - RY, PCBZ - 0.145, { cast: false });
  // earpiece, sensors, the keys' strip, contact springs
  add(rb(1.25, 0.34, 0.2, 0.04), mPlastic, -1.2, FH / 2 - 0.42, 0.02); add(rb(0.9, 0.2, 0.01, 0.004), mCan, -1.2, FH / 2 - 0.42, -0.085, { cast: false });
  add(rb(0.07, 3.6, 0.22, 0.02), mFlex, W / 2 - 0.36, 2.3, 0.02); for (const y of [3.4, 2.6, 1.0]) add(cyl(0.1, 0.05, 20), mSteel, W / 2 - 0.33, y, 0.02).rotation.y = Math.PI / 2;
  const clips = []; for (const [x, y] of [[-3.05, FH / 2 - 0.45], [3.05, FH / 2 - 0.45], [3.12, 4.2], [-3.12, 3.1], [-3.0, -FH / 2 + 0.35], [3.0, -FH / 2 + 0.35], [2.1, FH / 2 - 0.4], [-0.2, FH / 2 - 0.38]]) clips.push({ x, y, z: -0.08, rz: rnd() * 3 });
  many(rb(0.22, 0.12, 0.09, 0.02), mGold, clips);

  // ── lower board: USB-C in its steel shell, the speaker's box, the motor, two microphones
  { const sw = 6.3, sh2 = 1.5, sy = -FH / 2 + 1.1, pd = [], bg = []; const g = new THREE.BoxGeometry(sw, sh2, 0.08), uv = g.attributes.uv; add(g, M({ map: tex(boardPicture(sw, sh2, 9, pd, bg), anisotropy), metalness: 0.3, roughness: 0.5 }), 0, sy, PCBZ + 0.04, { cast: false });
    add(rb(0.95, 0.8, 0.32, 0.12), mSteel, 0, -FH / 2 + 0.52, -0.03); add(rb(0.74, 0.1, 0.2, 0.04), mPlastic, 0, -FH / 2 + 0.14, -0.03);
    add(rb(2.1, 1.3, 0.36, 0.09), mPlastic, -2.0, sy + 0.02, -0.12); add(rb(1.3, 0.8, 0.012, 0.004), mCan, -2.0, sy + 0.02, -0.305, { cast: false }); add(rb(1.9, 1.1, 0.02, 0.008), mRubber, -2.0, sy + 0.02, -0.298, { cast: false });
    add(cyl(0.48, 0.24, 40), mSteel, 2.25, sy + 0.05, -0.1); add(cyl(0.3, 0.02, 30), mFrame, 2.25, sy + 0.05, -0.225, { cast: false });
    for (const x of [-0.85, 1.2]) { add(rb(0.3, 0.22, 0.1, 0.02), mCan, x, -FH / 2 + 0.5, PCBZ - 0.05); add(cyl(0.03, 0.004, 12), mPlastic, x, -FH / 2 + 0.5, PCBZ - 0.102, { cast: false }); }
    const sp = []; for (let i = 0; i < 70; i++) sp.push({ x: 0.7 + rnd() * 1.0, y: sy - 0.6 + rnd() * 1.2, z: PCBZ - 0.021, rz: rnd() > 0.5 ? 0 : Math.PI / 2 }); many(small(0x8b7a63), mParts, sp); }
  // the long flat cable from board to board, the antenna lead with its gold snaps, screws
  add(rb(0.95, 9.9, 0.018, 0.006), mFlex, 2.35, -1.55, -0.292, { cast: false }); add(rb(1.05, 0.42, 0.022, 0.008), mSteel, 2.35, -6.3, -0.3);
  { const pts = [[-2.95, BY - 1.9], [-3.02, 2.4], [-2.93, 1.2], [-2.93, -4.6], [-2.95, -5.9], [-2.6, -FH / 2 + 1.75]].map(([x, y]) => new THREE.Vector3(x, y, -0.2)); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.03, 8), M({ color: 0x9a9c9e, metalness: 0.6, roughness: 0.4 }), 0, 0, 0, { cast: false }); for (const p of [pts[0], pts[pts.length - 1]]) add(cyl(0.085, 0.07, 20), mGold, p.x, p.y, -0.2); }
  { const pos = [[-3.12, FH / 2 - 0.42], [3.12, FH / 2 - 0.42], [-3.12, BY - 2.45], [3.12, BY - 2.45], [0.2, BY - 2.48], [-3.05, -FH / 2 + 1.95], [3.05, -FH / 2 + 1.95], [-3.1, -FH / 2 + 0.4], [3.1, -FH / 2 + 0.4], [3.2, 0], [-3.2, -1], [3.2, -3.6], [-3.2, 1.2], [1.0, FH / 2 - 0.4]];
    many(cyl(0.12, 0.05, 24), mSteel, pos.map(([x, y]) => ({ x, y, z: -0.13 })), true); const slots = []; pos.forEach(([x, y], i) => { const a = i * 0.7; slots.push({ x, y, z: -0.157, rz: a }, { x, y, z: -0.157, rz: a + Math.PI / 2 }); }); many(new THREE.BoxGeometry(0.15, 0.028, 0.012), mFrame, slots);
    many(cyl(0.17, 0.2, 24), mFrame, pos.map(([x, y]) => ({ x, y, z: 0 }))); }

  // ── the die under the processor's mark
  const die = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.16), new THREE.MeshBasicMaterial({ map: tex(diePicture(), anisotropy), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); die.rotation.y = Math.PI; die.position.set(SOC.x, SOC.y, SOC.z - 0.047); group.add(die);
  return { group, mats, soc, lid, die };
}
