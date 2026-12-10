// What is under the back: a main board with its traces, pads and print, some eight hundred small parts set in rows as
// they are on a real board, chips with their marks, shield cans (one with a lid that lifts), sockets with gold pins and
// flat cables with their stiffeners, the two cameras with stepped barrels, the battery with its label and tab, the lower
// board with USB-C, speaker and motor, the antenna lead, screws, and the frame that holds it all.
// It is a plausible layout for a phone of this class, not a teardown of the real one. Lengths in centimetres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { W, H, D, R, FW, FH, SW, SH, SY, IX, IY, RY, rr, rand, flat } from './model.js';

export const BY = FH / 2 - 2.78, BW = 6.6, BH = 4.55, BV0 = -2.3;   // the main board: centre, size, its lower edge
export const PCBZ = -0.02;                                           // the side of the board that faces the back
export const SOC = { x: -0.8, y: BY + 0.92, z: PCBZ - 0.045 };
// which of the system's layers a part belongs to, for the scan to pick out: where apps run, what an app may touch,
// what leaves the phone, the kernel's own chip
export const L = { none: 0, run: 1, touch: 2, air: 3, kernel: 4 };
export const TAGS = [
  { id: 'soc', name: 'Snapdragon 680', note: 'seL4 runs here', at: [SOC.x, SOC.y, SOC.z], on: true },
  { id: 'radio', name: 'Radios', note: 'Wi-Fi, Bluetooth', at: [-1.72, BY - 1.22, -0.18] },
  { id: 'battery', name: 'Battery', note: '5000 mAh', at: [0.15, -1.6, -0.28] },
  { id: 'usb', name: 'USB-C', at: [0, -FH / 2 + 0.55, 0] },
];
const PPC = 300;   // pixels of board picture per centimetre
const isMob = () => typeof innerWidth !== 'undefined' && innerWidth < 821;

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, aniso) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }

// A board's picture: solder mask, tracks that run in bundles and turn at 45°, vias, pads for every part, a little print.
function boardPicture(wcm, hcm, seed, pads, big, labels) {
  const mob = isMob(), ppc = mob ? 160 : PPC, sc = ppc / PPC;
  const w = Math.round(wcm * PPC), h = Math.round(hcm * PPC), [cv, c] = canvas(Math.round(wcm * ppc), Math.round(hcm * ppc)), rnd = rand(seed), g = 8;
  if (sc !== 1) c.scale(sc, sc);
  c.fillStyle = '#0c1116'; c.fillRect(0, 0, w, h);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const snap = (v) => Math.round(v / g) * g, vias = [];
  // ground pour: a faint cross-hatch under everything
  c.strokeStyle = 'rgba(150,190,220,0.028)'; c.lineWidth = 1; for (let i = -h; i < w; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); }
  // bundles of tracks
  for (let b = 0; b < Math.round(wcm * hcm * 1.5); b++) {
    let x = snap(rnd() * w), y = snap(rnd() * h), n = 3 + Math.floor(rnd() * 9), dx = rnd() > 0.5 ? 1 : -1; const pts = [[x, y]];
    for (let s = 0; s < 2 + Math.floor(rnd() * 4); s++) { const len = snap(40 + rnd() * 260); if (s % 2 === 0) x += dx * len; else { x += dx * len * 0.5; y += (rnd() > 0.5 ? 1 : -1) * len * 0.5; } pts.push([x, y]); }
    c.lineWidth = 2.2; for (let k = 0; k < n; k++) { c.strokeStyle = k % 4 === 0 ? '#5d4a2e' : '#33291d'; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py + k * 6) : c.moveTo(px, py + k * 6))); c.stroke(); if (rnd() > 0.6) vias.push([pts[pts.length - 1][0], pts[pts.length - 1][1] + k * 6]); }
  }
  // single tracks wandering between parts
  for (let i = 0; i < Math.round(wcm * hcm * 16); i++) {
    let x = snap(rnd() * w), y = snap(rnd() * h), dir = Math.floor(rnd() * 8); c.strokeStyle = rnd() > 0.8 ? '#6a5433' : '#3a2e20'; c.lineWidth = rnd() > 0.85 ? 4 : 2; c.beginPath(); c.moveTo(x, y);
    for (let s = 0; s < 2 + Math.floor(rnd() * 5); s++) { const len = snap(16 + rnd() * 120), a = (dir * Math.PI) / 4; x += Math.round(Math.cos(a)) * len; y += Math.round(Math.sin(a)) * len; c.lineTo(x, y); dir = (dir + (rnd() > 0.5 ? 1 : 7)) % 8; }
    c.stroke(); vias.push([x, y]);
  }
  for (const [x, y] of vias) { c.fillStyle = '#8a744a'; c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); c.fillStyle = '#060707'; c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill(); }
  // gold test points and the plated ring round the edge
  for (let i = 0; i < Math.round(wcm * hcm * 2.2); i++) { c.fillStyle = '#a58c54'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 4 + rnd() * 3, 0, 7); c.fill(); }
  c.strokeStyle = '#3a3526'; c.lineWidth = 7; c.strokeRect(6, 6, w - 12, h - 12);
  // the soft dark under every big part, a white label with its code, two fiducials
  c.save(); c.shadowColor = 'rgba(0,0,0,0.9)'; c.shadowBlur = mob ? 16 : 34; c.fillStyle = 'rgba(0,0,0,0.55)'; for (const b of big) c.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h); c.restore();
  for (const [fx, fy] of [[40, 40], [w - 40, h - 40]]) { c.fillStyle = '#0c1116'; c.beginPath(); c.arc(fx, fy, 17, 0, 7); c.fill(); c.fillStyle = '#b79c5e'; c.beginPath(); c.arc(fx, fy, 8, 0, 7); c.fill(); }
  for (const l of labels || []) { c.fillStyle = '#d9d7cf'; c.fillRect(l.x - l.w / 2, l.y - l.h / 2, l.w, l.h); c.fillStyle = '#0c0c0c'; const q = l.h - 12; for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) if (rnd() > 0.5 || (i < 3 && j < 3) || (i > 7 && j < 3) || (i < 3 && j > 7)) c.fillRect(l.x - l.w / 2 + 6 + (i * q) / 11, l.y - l.h / 2 + 6 + (j * q) / 11, q / 11 + 0.5, q / 11 + 0.5); for (let i = 0; i < 26; i++) c.fillRect(l.x - l.w / 2 + l.h + 4 + i * ((l.w - l.h - 12) / 26), l.y - l.h / 2 + 8, rnd() > 0.5 ? 3 : 1.4, l.h * 0.42); c.font = '500 12px "Geist Mono Variable", monospace'; c.fillText('XT2413 · 5A', l.x - l.w / 2 + l.h + 4, l.y + l.h / 2 - 10); }
  // pads, print
  for (const p of pads) { c.fillStyle = p.gold ? '#a58c54' : '#8d9193'; c.fillRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); }
  c.strokeStyle = 'rgba(214,218,220,0.5)'; c.fillStyle = 'rgba(214,218,220,0.55)'; c.lineWidth = 1.5; c.font = '500 11px "Geist Mono Variable", monospace';
  for (const b of big) { c.strokeRect(b.x - b.w / 2 - 5, b.y - b.h / 2 - 5, b.w + 10, b.h + 10); c.beginPath(); c.arc(b.x - b.w / 2 - 12, b.y - b.h / 2 - 12, 3, 0, 7); c.fill(); if (b.name) c.fillText(b.name, b.x - b.w / 2 - 4, b.y + b.h / 2 + 20); }
  for (let i = 0; i < Math.round(wcm * hcm * 5); i++) c.fillText(['C', 'R', 'L', 'U', 'D', 'TP', 'FB'][Math.floor(rnd() * 7)] + Math.floor(100 + rnd() * 880), rnd() * w, rnd() * h);
  return cv;
}
// What a scanner sees of a board: its copper (taken from the picture's own brightness) and the layers under the top one.
function boardDensity(pic, seed) {
  const w = pic.width >> 1, h = pic.height >> 1, [cv, c] = canvas(w, h), rnd = rand(seed); c.drawImage(pic, 0, 0, w, h);
  const im = c.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const l = (d[i] * 0.3 + d[i + 1] * 0.5 + d[i + 2] * 0.2) / 255, v = Math.min(255, Math.max(0, (l - 0.075) * 620)); d[i] = d[i + 1] = d[i + 2] = v; } c.putImageData(im, 0, 0);
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let b = 0; b < (w * h) / 5200; b++) { let x = rnd() * w, y = rnd() * h, dir = Math.floor(rnd() * 8); const n = 1 + Math.floor(rnd() * 6); c.strokeStyle = `rgba(255,255,255,${0.16 + rnd() * 0.2})`; c.lineWidth = 1;
    const pts = [[x, y]]; for (let s = 0; s < 2 + Math.floor(rnd() * 4); s++) { const len = 12 + rnd() * 110, a = (dir * Math.PI) / 4; x += Math.round(Math.cos(a)) * len; y += Math.round(Math.sin(a)) * len; pts.push([x, y]); dir = (dir + (rnd() > 0.5 ? 1 : 7)) % 8; }
    for (let k = 0; k < n; k++) { c.beginPath(); pts.forEach(([X, Y], i) => (i ? c.lineTo(X + k * 2.5, Y - k * 2.5) : c.moveTo(X + k * 2.5, Y - k * 2.5))); c.stroke(); } c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); }
  return cv;
}
// What it sees of a chip: the grid of solder balls under it, the die in the middle, the wires from die to balls.
function chipDensity() {
  const [cv, c] = canvas(256, 256); c.fillStyle = '#1c1c1c'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff';
  for (let j = 0; j < 18; j++) for (let i = 0; i < 18; i++) { if (i > 5 && i < 12 && j > 5 && j < 12 && (i + j) % 2) continue; c.beginPath(); c.arc(15 + i * 13.3, 15 + j * 13.3, 3.6, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.strokeRect(64, 64, 128, 128); c.lineWidth = 0.8; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; c.beginPath(); c.moveTo(128 + Math.cos(a) * 66, 128 + Math.sin(a) * 66); c.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); c.stroke(); }
  return cv;
}
// What it sees of the battery: the wound layers as fine lines, the two tabs.
// round 70: the proof's two rules as the scan sees them: set into the battery's can, denser than it (white is dense). Drawn again when the page's letters have come.
function rulesDensity() { const [cv, c] = canvas(1024, 556); const draw = () => { const fam = (typeof document !== 'undefined' && getComputedStyle(document.body).fontFamily) || 'sans-serif', size = 186; c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 556); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    const line = (parts, cy) => { const f = (it) => `${it ? 'italic ' : ''}300 ${size}px ${fam}`, ms = parts.map(([t, it]) => { c.font = f(it); return c.measureText(t).width; }); let px = 512 - ms.reduce((a, b) => a + b, 0) / 2; parts.forEach(([t, it, over], i) => { c.font = f(it); c.fillText(t, px, cy); if (over) c.fillRect(px + size * 0.08, cy - size * 0.88, ms[i] - size * 0.04, size * 0.05); px += ms[i]; }); };
    line([['|', 0], ['O', 1], ['|', 0], [' ≤ ', 0], ['1', 0]], 232); line([['A', 1, 1], [' ∩ ', 0], ['P', 1], [' = ', 0], ['∅', 0]], 478); }; draw(); return [cv, draw]; }
function batteryDensity() {
  const [cv, c] = canvas(256, 512); c.fillStyle = '#3a3a3a'; c.fillRect(0, 0, 256, 512);
  // Soft low-contrast vertical wound-layer shading (avoids Nyquist zebra moiré when tilted in x-ray)
  for (let x = 0; x < 256; x += 6) { c.fillStyle = x % 12 ? '#454545' : '#525252'; c.fillRect(x, 10, 3, 492); }
  c.fillStyle = '#fff'; c.fillRect(40, 0, 26, 60); c.fillRect(150, 0, 26, 60); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(4, 4, 248, 504); return cv;
}
// the plate everything is screwed to: machined pockets, stamped slots, the dark sheet under the battery, its etched code
function platePicture() {
  const [cv, c] = canvas(512, 1160), r = rand(17); c.fillStyle = '#2a2c30'; c.fillRect(0, 0, 512, 1160);
  for (let i = 0; i < 1600; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},0.03)`; c.fillRect(0, r() * 1160, 512, 1); }
  c.fillStyle = '#383b40'; c.beginPath(); c.roundRect(28, 30, 456, 290, 14); c.fill(); c.beginPath(); c.roundRect(28, 960, 456, 170, 14); c.fill();
  c.fillStyle = '#141517'; c.beginPath(); c.roundRect(64, 344, 384, 596, 10); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#0a0a0b'; for (let i = 0; i < 7; i++) { c.beginPath(); c.roundRect(96 + i * 48, 70, 26, 8, 4); c.fill(); c.beginPath(); c.roundRect(96 + i * 48, 1090, 26, 8, 4); c.fill(); }
  for (const [x, y, q] of [[110, 150, 26], [380, 200, 34], [250, 250, 18], [140, 1030, 30], [390, 1020, 22]]) { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.16)'; c.stroke(); }
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(40, 100 + i * 46); c.lineTo(472, 100 + i * 46); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.font = '500 13px "Geist Mono Variable", monospace'; c.fillText('XT2413-3   MID FRAME   AL-MG   0.6', 70, 332); c.fillText('LOT 24-17-A', 330, 950);
  return cv;
}
// a shield can's lid: brushed, with its rows of holes and its code
function lidPicture(seed) {
  const [cv, c] = canvas(512, 512), rnd = rand(seed); c.fillStyle = '#b9bcbf'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},0.035)`; c.fillRect(0, rnd() * 512, 512, 1 + rnd() * 2); }
  c.fillStyle = '#17181a'; for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(60 + i * 26, 56 + j * 26, 6.5, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(40,42,46,0.55)'; c.font = '500 22px "Geist Mono Variable", monospace'; c.fillText('SH' + Math.floor(100 + rnd() * 800) + '  ' + Math.floor(1000 + rnd() * 8000), 44, 470); c.strokeStyle = 'rgba(40,42,46,0.4)'; c.lineWidth = 2; c.strokeRect(24, 24, 464, 464);
  return cv;
}
function chipPicture(lines, die) {
  const mob = isMob(), sz = mob ? 128 : 256, [cv, c] = canvas(sz, sz);
  if (mob) c.scale(0.5, 0.5);
  c.fillStyle = '#232426'; c.fillRect(0, 0, 256, 256);
  if (!mob) { const im = c.getImageData(0, 0, 256, 256), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 9; d[i] += n; d[i + 1] += n; d[i + 2] += n; } c.putImageData(im, 0, 0); }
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
  c.fillStyle = '#c9952e'; c.fillRect(0, 380, 560, 58); c.fillStyle = '#17150f'; c.font = '500 20px "Geist Mono Variable", monospace'; c.fillText('CAUTION   risk of fire and burns   do not open', 44, 416);
  c.fillStyle = '#d9d7cf'; c.fillRect(380, 470, 136, 136); c.fillStyle = '#101010'; const r2 = rand(5); for (let j = 0; j < 17; j++) for (let i = 0; i < 17; i++) if (r2() > 0.5 || (i < 4 && j < 4) || (i > 12 && j < 4) || (i < 4 && j > 12)) c.fillRect(388 + i * 7.1, 478 + j * 7.1, 7.4, 7.4);
  c.fillStyle = 'rgba(200,203,205,0.62)'; c.font = '400 14px "Geist Mono Variable", monospace'; ['cell origin and assembly marked on the cell', 'rated capacity 4850 mAh (typ 5000 mAh)', 'standard GB 31241-2014', 'S/N  ZY22K7P4XQ'].forEach((t, i) => c.fillText(t, 44, 490 + i * 24));
  for (let i = 0; i < 60; i++) c.fillRect(44 + i * 5, 600, i % 4 ? 1.6 : 3.2, 40);
  return cv;
}
function flexPicture() { const [cv, c] = canvas(96, 512); c.fillStyle = '#2a2622'; c.fillRect(0, 0, 96, 512); c.strokeStyle = '#6a5a44'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(10 + i * 7, 0); c.lineTo(10 + i * 7, 512); c.stroke(); } return cv; }

// Fast direct copper density map for X-ray scan mode: skips the 1980×1365 lit albedo + shadowBlur + getImageData pass
// when only X-ray density is needed on cold boot. Visually matches boardDensity() at a fraction of the CPU time.
function fastBoardDensity(wcm, hcm, seed, pads, bigs) {
  const ppc = 110, w = Math.round(wcm * ppc), h = Math.round(hcm * ppc), [cv, c] = canvas(w, h), rnd = rand(seed), s = ppc / PPC;
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
  c.lineCap = 'round'; c.lineJoin = 'round';
  // copper trace bundles + wandering traces
  for (let b = 0; b < Math.round(wcm * hcm * 1.4); b++) {
    let x = rnd() * w, y = rnd() * h, n = 2 + Math.floor(rnd() * 6), dx = rnd() > 0.5 ? 1 : -1;
    const pts = [[x, y]];
    for (let st = 0; st < 2 + Math.floor(rnd() * 3); st++) { const len = 18 + rnd() * 90; if (st % 2 === 0) x += dx * len; else { x += dx * len * 0.5; y += (rnd() > 0.5 ? 1 : -1) * len * 0.5; } pts.push([x, y]); }
    c.lineWidth = 1.2;
    for (let k = 0; k < n; k++) { c.strokeStyle = k % 3 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.2)'; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py + k * 2.4) : c.moveTo(px, py + k * 2.4))); c.stroke(); }
  }
  c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1;
  for (let i = 0; i < Math.round(wcm * hcm * 7); i++) {
    let x = rnd() * w, y = rnd() * h, dir = Math.floor(rnd() * 8); c.beginPath(); c.moveTo(x, y);
    for (let st = 0; st < 2 + Math.floor(rnd() * 3); st++) { const len = 8 + rnd() * 44, a = (dir * Math.PI) / 4; x += Math.round(Math.cos(a)) * len; y += Math.round(Math.sin(a)) * len; c.lineTo(x, y); dir = (dir + (rnd() > 0.5 ? 1 : 7)) % 8; }
    c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,0.68)';
  for (let i = 0; i < pads.length; i++) { const p = pads[i]; c.fillRect((p.x - p.w / 2) * s, (p.y - p.h / 2) * s, Math.max(1.5, p.w * s), Math.max(1.5, p.h * s)); }
  c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.2;
  for (let i = 0; i < bigs.length; i++) { const b = bigs[i]; c.strokeRect((b.x - b.w / 2) * s, (b.y - b.h / 2) * s, b.w * s, b.h * s); }
  c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 2.5; c.strokeRect(3, 3, w - 6, h - 6);
  return cv;
}

// Returns the group, its five assemblies (so a scene can take the handset apart), the materials, and what the stage
// reaches for: the processor, its can's lid, its die, and the two things that travel through the board's copper.
export function buildInside({ anisotropy = 8, lazyLit = false } = {}) {
  const group = new THREE.Group(), mats = [], rnd = rand(21), A = {}, litTasks = [];
  let litReady = !lazyLit, dieReady = !lazyLit;
  for (const n of ['frame', 'battery', 'pcb', 'board', 'lids', 'low', 'cams']) { A[n] = new THREE.Group(); A[n].name = n; group.add(A[n]); }
  let cur = A.frame, lay = L.none;                                      // the assembly and the layer of what is being added
  const M = (o, Cls = THREE.MeshStandardMaterial) => { const m = new Cls({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...o }); mats.push(m); return m; };
  const mark = (o, id, xk, xmap) => { o.userData.x = { id, k: xk, map: xmap }; return o; };
  const add = (g, m, x, y, z, { rz = 0, cast = true, parent = cur, id = lay, xk = 1, xmap = null } = {}) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = cast; o.receiveShadow = true; parent.add(o); return mark(o, id, xk, xmap); };
  const rb = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const cyl = (r, h, s = 24, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, s); g.rotateX(Math.PI / 2); return g; };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const many = (g, m, items, { cast = false, parent = cur, id = lay, xk = 1.6 } = {}) => { const im = new THREE.InstancedMesh(g, m, items.length); items.forEach((it, i) => { e.set(it.rx || 0, it.ry || 0, it.rz || 0); im.setMatrixAt(i, m4.compose(v3.set(it.x, it.y, it.z), q.setFromEuler(e), s3.set(it.sx || 1, it.sy || 1, it.sz || 1))); }); im.castShadow = cast; im.receiveShadow = true; parent.add(im); return mark(im, id, xk, null); };
  const xt = (cv) => { const t = new THREE.CanvasTexture(cv); t.anisotropy = anisotropy; return t; };

  const brushed = lazyLit ? null : (() => { const [cv, c] = canvas(128, 128), r = rand(4); c.fillStyle = '#8080ff'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 350; i++) { c.fillStyle = `rgba(${r() > 0.5 ? 170 : 90},128,255,0.22)`; c.fillRect(0, r() * 128, 128, 1); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const mCan = M({ color: 0xb1b4b7, metalness: 1, roughness: 0.3, normalMap: brushed, normalScale: new THREE.Vector2(0.25, 0.25) }), mSteel = M({ color: 0xcfd1d3, metalness: 1, roughness: 0.2 }), mFrame = M({ color: 0x2e3034, metalness: 0.85, roughness: 0.46, normalMap: brushed, normalScale: new THREE.Vector2(0.35, 0.35) }), mFrame2 = M({ color: 0x474a4f, metalness: 0.9, roughness: 0.38 });
  const mPlastic = M({ color: 0x141517, metalness: 0.05, roughness: 0.55 }), mGold = M({ color: 0xc9a85c, metalness: 1, roughness: 0.26 }), mRubber = M({ color: 0x121213, metalness: 0, roughness: 0.92 }), mCopper = M({ color: 0xb8733a, metalness: 1, roughness: 0.34, normalMap: brushed, normalScale: new THREE.Vector2(0.5, 0.5) });
  const mKapton = M({ color: 0xa8691a, metalness: 0.25, roughness: 0.22, clearcoat: 0.6 }, THREE.MeshPhysicalMaterial), mGraphite = M({ color: 0x1b1c1f, metalness: 0.45, roughness: 0.5 });
  const mLens = M({ color: 0x05060a, metalness: 0.3, roughness: 0.03, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6 }, THREE.MeshPhysicalMaterial), mLed = M({ color: 0xe2cc5e, emissive: 0x5a4a0c, roughness: 0.5 }), mWhite = M({ color: 0xdedcd5, roughness: 0.6 });
  const mFlex = M({ map: lazyLit ? null : tex(flexPicture(), anisotropy), metalness: 0.35, roughness: 0.36 }), mParts = M({ vertexColors: true, metalness: 0.4, roughness: 0.42 });
  if (lazyLit) litTasks.push(() => { mFlex.map = tex(flexPicture(), anisotropy); mFlex.needsUpdate = true; });
  const chipX = xt(chipDensity()), chipM = (lines, die) => { const m = M({ color: 0x232426, map: lazyLit ? null : tex(chipPicture(lines, die), anisotropy), metalness: 0.15, roughness: 0.44 }); if (lazyLit) litTasks.push(() => { m.color.set(0xffffff); m.map = tex(chipPicture(lines, die), anisotropy); m.needsUpdate = true; }); return m; };

  // ── frame: the wall round everything, the plate behind, the battery's bay, ribs, bosses for screws
  { const ring = rr(W - 0.04, H - 0.04, R - 0.02); ring.holes.push(rr(W - 0.52, H - 0.52, R - 0.26)); const g = new THREE.ExtrudeGeometry(ring, { depth: 0.6, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -0.3); add(g, mFrame2, 0, 0, 0.02, { id: 5, xk: 1.0 }); }
  add(new THREE.ExtrudeGeometry(rr(W - 0.5, H - 0.5, R - 0.25), { depth: 0.05, bevelEnabled: false, curveSegments: 20 }), mFrame, 0, 0, 0.17, { cast: false });
  { const g = flat(W - 0.5, H - 0.5, R - 0.25); g.rotateY(Math.PI); const pm = M({ color: lazyLit ? 0x2a2c30 : 0xffffff, map: lazyLit ? null : tex(platePicture(), anisotropy), metalness: 0.8, roughness: 0.42, normalMap: brushed, normalScale: new THREE.Vector2(0.3, 0.3) }); if (lazyLit) litTasks.push(() => { pm.color.set(0xffffff); pm.map = tex(platePicture(), anisotropy); pm.needsUpdate = true; }); add(g, pm, 0, 0, 0.168, { cast: false, xk: 0 }); }
  for (const [x, y, w, h] of [[0.15, 2.78, 5.9, 0.07], [0.15, -5.92, 5.9, 0.07], [-2.72, -1.55, 0.07, 8.8], [3.02, -1.55, 0.07, 8.8]]) add(new THREE.BoxGeometry(w, h, 0.3), mFrame2, x, y, 0.03);
  for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(0.05, 0.5, 0.2), mFrame2, -3.1 + i * 0.78, -FH / 2 + 2.02, 0.07);
  // a sheet of graphite and a strip of copper on the plate, to carry the heat away
  add(rb(1.2, 3.4, 0.008, 0.003), mGraphite, -3.02, -1.2, 0.165, { cast: false }); add(rb(0.34, 7.6, 0.01, 0.004), mCopper, 3.28, -1.5, -0.05, { cast: false });

  // ── battery: the cell, its label, the pull tab, its little board and cable
  cur = A.battery;
  const batX = new THREE.CanvasTexture(batteryDensity()); batX.anisotropy = 1;
  add(rb(5.5, 8.5, 0.44, 0.13), M({ color: 0x1a1b1e, metalness: 0.6, roughness: 0.3, normalMap: brushed, normalScale: new THREE.Vector2(0.18, 0.18) }), 0.15, -1.55, -0.06, { xk: 0.7, xmap: batX });
  { const bm = M({ color: lazyLit ? 0x242527 : 0xffffff, map: lazyLit ? null : tex(batteryPicture(), anisotropy), metalness: 0.25, roughness: 0.36 }); if (lazyLit) litTasks.push(() => { bm.color.set(0xffffff); bm.map = tex(batteryPicture(), anisotropy); bm.needsUpdate = true; }); const lab = add(new THREE.PlaneGeometry(4.7, 7.2), bm, 0.15, -1.7, -0.283, { cast: false, xk: 0 }); lab.rotation.y = Math.PI; }
  // (round 70) the rules, on the can's upper half, facing the back: a plane that the lit handset does not show and the scan does, and only when a view asks (etch.visible)
  const [rulesCv, rulesDraw] = rulesDensity(), rulesTex = xt(rulesCv), etch = add(new THREE.PlaneGeometry(4.9, 2.66), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0.15, 0.9, -0.292, { cast: false, id: 4, xk: 1.7, xmap: rulesTex });   /* (id 4: the kernel's layer, so the rules light with the kernel's chip) */ etch.rotation.y = Math.PI; etch.visible = false;
  if (typeof document !== 'undefined' && document.fonts) document.fonts.ready.then(() => { rulesDraw(); rulesTex.needsUpdate = true; });
  add(rb(1.5, 0.5, 0.012, 0.004), mKapton, 0.15, -5.55, -0.287, { cast: false }); add(rb(5.3, 0.3, 0.008, 0.003), mKapton, 0.15, 2.52, -0.286, { cast: false });
  add(new THREE.BoxGeometry(3.6, 0.36, 0.06), M({ color: 0x0d1318, metalness: 0.2, roughness: 0.5 }), -0.9, 2.5, -0.2); add(rb(1.1, 0.55, 0.03, 0.01), mFlex, -1.8, 2.75, -0.26, { cast: false }); add(rb(1.5, 0.46, 0.012, 0.004), mCopper, 1.75, 2.5, -0.236, { cast: false });

  // ── main board
  cur = A.board;
  const pads = [], bigs = [], labels = [], occ = new Uint8Array(Math.ceil(BW / 0.04) * Math.ceil(BH / 0.04)), GW = Math.ceil(BW / 0.04), GH = Math.ceil(BH / 0.04);
  const cells = (x, v, w, h) => [Math.max(0, Math.floor((x - w / 2 + BW / 2) / 0.04)), Math.min(GW - 1, Math.floor((x + w / 2 + BW / 2) / 0.04)), Math.max(0, Math.floor((v - h / 2 - BV0) / 0.04)), Math.min(GH - 1, Math.floor((v + h / 2 - BV0) / 0.04))];
  const block = (x, v, w, h) => { const [a, b, c2, d] = cells(x, v, w, h); for (let j = c2; j <= d; j++) for (let i = a; i <= b; i++) occ[j * GW + i] = 1; };
  const free = (x, v, w, h) => { if (x - w / 2 < -BW / 2 + 0.08 || x + w / 2 > BW / 2 - 0.08 || v - h / 2 < BV0 + 0.08 || v + h / 2 > BV0 + BH - 0.08) return false; const [a, b, c2, d] = cells(x, v, w, h); for (let j = c2; j <= d; j++) for (let i = a; i <= b; i++) if (occ[j * GW + i]) return false; return true; };
  const px = (x, v) => [(BW / 2 - x) * PPC, (BV0 + BH - v) * PPC];           // board place → pixel of its picture (as seen from the back)
  const pad = (x, v, w, h, gold) => { const [X, Y] = px(x, v); pads.push({ x: X, y: Y, w: w * PPC, h: h * PPC, gold }); };
  const CV = IY + RY - BY, FV = IY - RY - BY;                                // the camera's and the lamp's place on the board
  block(IX, CV, 1.72, 1.72); block(IX, FV, 1.3, 1.1);
  const big = (x, v, w, h, lines, name, ht = 0.085, id = L.none) => { block(x, v, w + 0.1, h + 0.1); const [X, Y] = px(x, v); bigs.push({ x: X, y: Y, w: w * PPC, h: h * PPC, name }); for (let i = 0; i < Math.round(w / 0.07); i++) for (const s of [-1, 1]) { pad(x - w / 2 + 0.04 + i * 0.07, v + s * (h / 2 + 0.025), 0.03, 0.05, true); } return add(new THREE.BoxGeometry(w, h, ht), chipM(lines), x, BY + v, PCBZ - ht / 2, { id, xk: 0.8, xmap: chipX }); };
  // processor with memory on it, storage, power, radio, audio: the big parts
  const soc = big(SOC.x, SOC.y - BY, 1.25, 1.25, ['SM6225', '001 AB', 'T2413'], 'U1', 0.09, L.kernel);
  big(0.42, 1.0, 0.9, 1.15, ['KM8V', '128G', 'UFS'], 'U2', 0.085, L.run); big(0.42, 0.02, 0.5, 0.5, ['PM61', '25'], 'U3', 0.07);
  big(-2.5, -1.3, 0.78, 0.78, ['WCN', '3950'], 'U7', 0.085, L.air); big(-1.45, -1.05, 0.55, 0.42, ['QPA', '5461'], 'U8', 0.07, L.air); big(-1.45, -1.56, 0.55, 0.42, ['QPA', '5463'], 'U9', 0.07, L.air); big(-0.72, -1.3, 0.42, 0.62, ['SKY', '77'], 'U10', 0.07, L.air);
  big(0.48, -0.95, 0.6, 0.6, ['PMI', '632'], 'U12', 0.07); big(0.5, -1.58, 0.46, 0.46, ['WCD', '9370'], 'U13', 0.07, L.touch);
  big(1.45, 0.25, 0.42, 0.42, ['4G', 'LP4'], 'U4', 0.07, L.run); big(1.45, -0.3, 0.34, 0.34, ['NFC'], 'U5', 0.06);
  const mInductor = M({ color: 0x2c2d30, metalness: 0.5, roughness: 0.5 });
  for (let i = 0; i < 4; i++) { const v = -0.55 - i * 0.44; block(2.88, v, 0.36, 0.36); add(rb(0.34, 0.34, 0.17, 0.03), mInductor, 2.88, BY + v, PCBZ - 0.085, { xk: 2 }); add(rb(0.2, 0.2, 0.004, 0.001), mCopper, 2.88, BY + v, PCBZ - 0.172, { cast: false, xk: 0 }); pad(2.88, v, 0.4, 0.4); }
  // two crystals in their steel cans, three snap sockets for antenna leads
  for (const [x, v] of [[1.5, 1.72], [-0.2, -0.42]]) if (free(x, v, 0.4, 0.3)) { block(x, v, 0.4, 0.3); add(rb(0.34, 0.24, 0.07, 0.03), mSteel, x, BY + v, PCBZ - 0.035, { xk: 2 }); pad(x, v, 0.4, 0.3); }
  for (const [x, v] of [[-3.0, -0.35], [-3.0, -0.7], [2.3, 1.95]]) { block(x, v, 0.26, 0.26); add(cyl(0.085, 0.05, 20), mGold, x, BY + v, PCBZ - 0.025, { id: L.air, xk: 3 }); add(cyl(0.035, 0.07, 12), mGold, x, BY + v, PCBZ - 0.035, { id: L.air, xk: 3 }); pad(x, v, 0.26, 0.26, true); }
  { const [X, Y] = px(1.75, -1.85); block(1.75, -1.85, 0.95, 0.42); labels.push({ x: X, y: Y, w: 0.9 * PPC, h: 0.36 * PPC }); }
  // the SIM and card socket
  block(-2.45, 1.22, 1.45, 1.8); { lay = L.touch; add(rb(1.4, 1.75, 0.13, 0.03), mSteel, -2.45, BY + 1.22, PCBZ - 0.065, { xk: 1.4 }); for (let i = 0; i < 2; i++) add(new THREE.BoxGeometry(0.9, 0.02, 0.01), mFrame2, -2.45, BY + 0.85 + i * 0.75, PCBZ - 0.135, { cast: false }); add(rb(0.5, 0.36, 0.012, 0.004), mFrame2, -2.45, BY + 1.22, PCBZ - 0.134, { cast: false }); lay = L.none; }
  // shield cans: a frame of walls and a lid; the one over the processor has a lid that lifts
  const can = (x, v, w, h, ht = 0.15, seed = 1) => { for (const [dx, dv, ww, hh] of [[0, h / 2, w, 0.042], [0, -h / 2, w, 0.042], [w / 2, 0, 0.042, h], [-w / 2, 0, 0.042, h]]) { add(new THREE.BoxGeometry(ww, hh, ht), mCan, x + dx, BY + v + dv, PCBZ - ht / 2, { xk: 2 }); block(x + dx, v + dv, ww + 0.06, hh + 0.06); pad(x + dx, v + dv, ww + 0.05, hh + 0.05); }
    const g = rb(w + 0.04, h + 0.04, 0.02, 0.008), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 - p.getX(i) / (w + 0.04), 0.5 + p.getY(i) / (h + 0.04));
    const lm = M({ color: 0xffffff, map: lazyLit ? null : tex(lidPicture(seed), anisotropy), metalness: 1, roughness: 0.3, normalMap: brushed, normalScale: new THREE.Vector2(0.3, 0.3), transparent: true }); if (lazyLit) litTasks.push(() => { lm.map = tex(lidPicture(seed), anisotropy); lm.needsUpdate = true; }); return add(g, lm, x, BY + v, PCBZ - ht - 0.008, { xk: 0.5, parent: A.lids }); };
  const lid = can(SOC.x + 0.5, 0.72, 2.6, 2.25, 0.15, 3); can(-1.72, -1.22, 2.75, 1.3, 0.15, 8); can(0.48, -1.22, 1.0, 1.3, 0.15, 13);
  // sockets with gold pins along the lower edge; two of them carry a cable under a steel stiffener
  const pins = []; for (const [x, n, cable] of [[-1.9, 16, 1], [0.1, 22, 0], [2.2, 18, 1]]) { const Ln = n * 0.045 + 0.16, v = -2.1; block(x, v, Ln + 0.1, 0.34); add(new THREE.BoxGeometry(Ln, 0.26, 0.07), mPlastic, x, BY + v, PCBZ - 0.035);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { pins.push({ x: x - Ln / 2 + 0.1 + i * 0.045, y: BY + v + s * 0.09, z: PCBZ - 0.072 }); pad(x - Ln / 2 + 0.1 + i * 0.045, v + s * 0.16, 0.022, 0.07, true); }
    if (cable) { add(rb(Ln + 0.14, 0.4, 0.022, 0.008), mSteel, x, BY + v, PCBZ - 0.085); add(rb(Ln * 0.8, 1.0, 0.016, 0.005), mFlex, x, BY + v - 0.62, PCBZ - 0.1, { cast: false }); } }
  many(new THREE.BoxGeometry(0.022, 0.07, 0.014), mGold, pins, { xk: 3 });
  // the small parts in rows beside what they serve: capacitors (tan, silver ends), resistors (black), coils (grey blocks)
  const small = (body, w = 0.062, h = 0.05, d = 0.042) => { const a = new THREE.BoxGeometry(w, h, d), b = new THREE.BoxGeometry(w * 0.32, h * 1.04, d * 1.05), c = b.clone(); b.translate(-w * 0.66, 0, 0); c.translate(w * 0.66, 0, 0); const col = (g, hex) => { const k = new THREE.Color(hex), n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) arr.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); }; col(a, body); col(b, 0xc4c7c9); col(c, 0xc4c7c9); return mergeGeometries([a, b, c]); };
  const caps = [], ress = [], coils = [], tants = [];
  for (let t = 0; t < (lazyLit ? 2800 : 9000) && caps.length + ress.length < (lazyLit ? 720 : 1250); t++) {
    const x = -BW / 2 + rnd() * BW, v = BV0 + rnd() * BH, horiz = rnd() > 0.5, n = 1 + Math.floor(rnd() * rnd() * 8), pitch = 0.078, list = rnd() > 0.42 ? caps : ress;
    const w = horiz ? 0.13 : n * pitch, h = horiz ? n * pitch : 0.13; if (!free(x, v, w + 0.04, h + 0.04)) continue; block(x, v, w + 0.03, h + 0.03);
    for (let i = 0; i < n; i++) { const ox = horiz ? 0 : (i - (n - 1) / 2) * pitch, ov = horiz ? (i - (n - 1) / 2) * pitch : 0; list.push({ x: x + ox, y: BY + v + ov, z: PCBZ - 0.021, rz: horiz ? 0 : Math.PI / 2 }); for (const s of [-1, 1]) pad(x + ox + (horiz ? s * 0.045 : 0), v + ov + (horiz ? 0 : s * 0.045), horiz ? 0.036 : 0.06, horiz ? 0.06 : 0.036); }
  }
  for (let t = 0; t < 900 && coils.length < 46; t++) { const x = -BW / 2 + rnd() * BW, v = BV0 + rnd() * BH, s = 0.12 + rnd() * 0.1; if (!free(x, v, s + 0.05, s + 0.05)) continue; block(x, v, s + 0.04, s + 0.04); (rnd() > 0.7 ? tants : coils).push({ x, y: BY + v, z: PCBZ - 0.04, sx: s / 0.16, sy: s / 0.16, rz: rnd() > 0.5 ? 0 : Math.PI / 2 }); pad(x, v, s + 0.03, s + 0.03); }
  many(small(0x9a8468), mParts, caps); many(small(0x121214), mParts, ress); many(small(0x45474b, 0.16, 0.16, 0.08), mParts, coils); many(small(0xb07a1c, 0.16, 0.1, 0.07), mParts, tants);
  // the board itself, cut round the camera, with its picture; its copper is what a pulse travels through
  const pulse = { uT: { value: 0 }, uAmt: { value: 0 }, uHot: { value: new THREE.Color(0xff6200) }, uAt: { value: new THREE.Vector2(...(([X, Y]) => [X / (BW * PPC), 1 - Y / (BH * PPC)])(px(SOC.x, SOC.y - BY))) } };
  const pulsing = (m) => { m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, pulse); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT, uAmt; uniform vec3 uHot; uniform vec2 uAt;')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef USE_BUMPMAP
        { float cu = texture2D(bumpMap, vBumpMapUv).r, r = distance(vBumpMapUv * vec2(1.45, 1.), uAt * vec2(1.45, 1.)), w = fract(r * 3.2 - uT * .55), p = smoothstep(.0, .12, w) * smoothstep(.34, .12, w);
          totalEmissiveRadiance += uHot * cu * (p * 2.4 + .03) * uAmt * smoothstep(1.3, .1, r); }
      #endif`); }; return m; };
  let boardX;
  { const sh = new THREE.Shape(); sh.moveTo(-BW / 2, BV0); sh.lineTo(BW / 2, BV0); sh.lineTo(BW / 2, BV0 + BH); sh.lineTo(-BW / 2, BV0 + BH); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(IX - 0.8, CV - 0.8); hole.lineTo(IX - 0.8, CV + 0.8); hole.lineTo(IX + 0.8, CV + 0.8); hole.lineTo(IX + 0.8, CV - 0.8); hole.closePath(); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (BW / 2 - p.getX(i)) / BW, (p.getY(i) - BV0) / BH);
    if (lazyLit) { boardX = xt(fastBoardDensity(BW, BH, 5, pads, bigs)); const bm = pulsing(M({ color: 0x0c1116, bumpMap: boardX, bumpScale: 1.4, metalness: 0.5, roughness: 0.38 })); litTasks.push(() => { const pic = boardPicture(BW, BH, 5, pads, bigs, labels); bm.color.set(0xffffff); bm.map = tex(pic, anisotropy); bm.needsUpdate = true; }); add(g, bm, 0, BY, PCBZ, { cast: false, xk: 0.5, xmap: boardX, parent: A.pcb }); }
    else { const pic = boardPicture(BW, BH, 5, pads, bigs, labels); boardX = xt(boardDensity(pic, 51)); add(g, pulsing(M({ map: tex(pic, anisotropy), bumpMap: boardX, bumpScale: 1.4, metalness: 0.5, roughness: 0.38 })), 0, BY, PCBZ, { cast: false, xk: 0.5, xmap: boardX, parent: A.pcb }); } }
  // tape, as there always is: amber over a joint, a copper patch over the power chips
  add(rb(1.3, 0.5, 0.006, 0.002), mKapton, 2.3, BY + 1.35, PCBZ - 0.11, { cast: false, rz: 0.06 }); add(rb(0.9, 0.9, 0.006, 0.002), mCopper, 0.48, BY - 1.22, PCBZ - 0.181, { cast: false });

  // ── cameras: a steel can, a barrel in steps with a toothed ring, glass
  cur = A.cams; lay = L.touch;
  const mCamPupil = M({ color: 0x1a1d33, metalness: 0.8, roughness: 0.1 });
  const camera = (x, y, s, z0) => { const g = new THREE.Group(); g.position.set(x, y, z0); g.scale.setScalar(s); cur.add(g); const P = { parent: g, xk: 1.5 };
    add(rb(1.5, 1.5, 0.3, 0.07), mCan, 0, 0, -0.15, P); add(rb(1.34, 1.34, 0.05, 0.02), mFrame2, 0, 0, -0.32, P); add(cyl(0.62, 0.1, 48), mFrame2, 0, 0, -0.38, P); add(cyl(0.52, 0.12, 48), mPlastic, 0, 0, -0.47, P);
    const teeth = []; for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; teeth.push({ x: Math.cos(a) * 0.57, y: Math.sin(a) * 0.57, z: -0.4, rz: a }); } many(new THREE.BoxGeometry(0.07, 0.035, 0.06), mSteel, teeth, { parent: g });
    add(cyl(0.4, 0.03, 40), mLens, 0, 0, -0.535, P); const ir = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 40), mFrame2); ir.position.z = -0.55; g.add(mark(ir, lay, 2, null)); add(cyl(0.13, 0.01, 24), mCamPupil, 0, 0, -0.553, P);
    for (const r of [0.5, 0.36, 0.2]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 40), mFrame2); t.position.z = -0.3; g.add(mark(t, lay, 2.4, null)); }   // the glass elements inside, as the scanner finds them
    add(rb(0.5, 1.1, 0.016, 0.005), mFlex, 0.2, -1.2, -0.02, { parent: g, cast: false }); return g; };
  camera(IX, IY + RY, 0.86, PCBZ + 0.06); camera(0, SY + SH / 2 - 0.42, 0.34, 0.16).rotation.y = Math.PI;
  // the lamp: a ceramic package with its yellow window, on a strip of board
  add(rb(1.0, 0.8, 0.04, 0.01), M({ color: 0x0c1410, metalness: 0.3, roughness: 0.5 }), IX, IY - RY, PCBZ - 0.02); add(rb(0.5, 0.5, 0.1, 0.02), mWhite, IX, IY - RY, PCBZ - 0.09); add(rb(0.3, 0.3, 0.02, 0.008), mLed, IX, IY - RY, PCBZ - 0.145, { cast: false });
  // earpiece, sensors, the keys' strip, contact springs
  cur = A.frame;
  add(rb(1.25, 0.34, 0.2, 0.04), mPlastic, -1.2, FH / 2 - 0.42, 0.02); add(rb(0.9, 0.2, 0.01, 0.004), mCan, -1.2, FH / 2 - 0.42, -0.085, { cast: false });
  add(rb(0.07, 3.6, 0.22, 0.02), mFlex, W / 2 - 0.36, 2.3, 0.02); for (const y of [3.4, 2.6, 1.0]) add(cyl(0.1, 0.05, 20), mSteel, W / 2 - 0.33, y, 0.02).rotation.y = Math.PI / 2;
  lay = L.air; const clips = []; for (const [x, y] of [[-3.05, FH / 2 - 0.45], [3.05, FH / 2 - 0.45], [3.12, 4.2], [-3.12, 3.1], [-3.0, -FH / 2 + 0.35], [3.0, -FH / 2 + 0.35], [2.1, FH / 2 - 0.4], [-0.2, FH / 2 - 0.38]]) clips.push({ x, y, z: -0.08, rz: rnd() * 3 });
  many(rb(0.22, 0.12, 0.09, 0.02), mGold, clips, { xk: 3 });
  // the aerials: thin copper laid along the top and the bottom of the frame
  for (const [y, s] of [[FH / 2 - 0.16, 1], [-FH / 2 + 0.16, -1]]) { const pts = [[-3.3, y - s * 1.4], [-3.36, y - s * 0.5], [-2.9, y], [0, y + s * 0.04], [2.9, y], [3.36, y - s * 0.5], [3.3, y - s * 1.0]].map(([x, yy]) => new THREE.Vector3(x, yy, -0.24)); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.042, 8), mCopper, 0, 0, 0, { cast: false, xk: 3 }); }
  lay = L.none;

  // ── lower board: USB-C in its steel shell, the speaker's box, the motor, two microphones
  cur = A.low;
  { const sw = 6.3, sh2 = 1.5, sy = -FH / 2 + 1.1, pd = [], bg = []; const g = new THREE.BoxGeometry(sw, sh2, 0.08);
    if (lazyLit) { const dx = xt(fastBoardDensity(sw, sh2, 9, pd, bg)); const lbm = pulsing(M({ color: 0x0c1116, bumpMap: dx, bumpScale: 1.4, metalness: 0.5, roughness: 0.38 })); litTasks.push(() => { const pic = boardPicture(sw, sh2, 9, pd, bg); lbm.color.set(0xffffff); lbm.map = tex(pic, anisotropy); lbm.needsUpdate = true; }); add(g, lbm, 0, sy, PCBZ + 0.04, { cast: false, xk: 0.5, xmap: dx, parent: A.pcb }); }
    else { const pic = boardPicture(sw, sh2, 9, pd, bg), dx = xt(boardDensity(pic, 77)); add(g, pulsing(M({ map: tex(pic, anisotropy), bumpMap: dx, bumpScale: 1.4, metalness: 0.5, roughness: 0.38 })), 0, sy, PCBZ + 0.04, { cast: false, xk: 0.5, xmap: dx, parent: A.pcb }); }
    lay = L.touch;
    add(rb(0.95, 0.8, 0.32, 0.12), mSteel, 0, -FH / 2 + 0.52, -0.03, { xk: 2 }); add(rb(0.74, 0.1, 0.2, 0.04), mPlastic, 0, -FH / 2 + 0.14, -0.03); many(new THREE.BoxGeometry(0.022, 0.3, 0.014), mGold, Array.from({ length: 12 }, (_, i) => ({ x: -0.3 + i * 0.055, y: -FH / 2 + 0.5, z: -0.03 })), { xk: 3 });
    add(rb(2.1, 1.3, 0.36, 0.09), mPlastic, -2.0, sy + 0.02, -0.12); add(rb(1.3, 0.8, 0.012, 0.004), mCan, -2.0, sy + 0.02, -0.305, { cast: false }); add(rb(1.9, 1.1, 0.02, 0.008), mRubber, -2.0, sy + 0.02, -0.298, { cast: false });
    for (const r of [0.42, 0.3]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 48), mCopper); t.scale.set(1.5, 1, 1); t.position.set(-2.0, sy + 0.02, -0.12); cur.add(mark(t, lay, 3, null)); }   // the speaker's coil
    for (const x of [-0.85, 1.2]) { add(rb(0.3, 0.22, 0.1, 0.02), mCan, x, -FH / 2 + 0.5, PCBZ - 0.05, { xk: 2 }); add(cyl(0.03, 0.004, 12), mPlastic, x, -FH / 2 + 0.5, PCBZ - 0.102, { cast: false }); }
    lay = L.none;
    add(cyl(0.48, 0.24, 40), mSteel, 2.25, sy + 0.05, -0.1, { xk: 1.6 }); add(cyl(0.3, 0.02, 30), mFrame2, 2.25, sy + 0.05, -0.225, { cast: false }); for (const r of [0.38, 0.26, 0.14]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 40), mCopper); t.position.set(2.25, sy + 0.05, -0.1); cur.add(mark(t, lay, 3, null)); }
    const sp = []; for (let i = 0; i < 90; i++) sp.push({ x: 0.7 + rnd() * 1.0, y: sy - 0.6 + rnd() * 1.2, z: PCBZ - 0.021, rz: rnd() > 0.5 ? 0 : Math.PI / 2 }); many(small(0x9a8468), mParts, sp); }
  // the long flat cable from board to board, the antenna leads with their gold snaps, screws
  cur = A.frame;
  add(rb(0.95, 9.9, 0.018, 0.006), mFlex, 2.35, -1.55, -0.292, { cast: false }); add(rb(1.05, 0.42, 0.022, 0.008), mSteel, 2.35, -6.3, -0.3);
  lay = L.air;
  for (const [pts0, col] of [[[[-2.95, BY - 1.9], [-3.02, 2.4], [-2.93, 1.2], [-2.93, -4.6], [-2.95, -5.9], [-2.6, -FH / 2 + 1.75]], 0xa8aaac], [[[-3.0, BY - 0.35 - 0.0], [-3.2, BY - 1.2], [-3.12, 2.3], [-3.08, -4.9], [-2.2, -FH / 2 + 1.9]], 0x1a1a1c]]) { const pts = pts0.map(([x, y]) => new THREE.Vector3(x, y, -0.2)); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.052, 8), M({ color: col, metalness: 0.5, roughness: 0.4 }), 0, 0, 0, { cast: false, xk: 2.4 }); for (const p of [pts[0], pts[pts.length - 1]]) add(cyl(0.085, 0.07, 20), mGold, p.x, p.y, -0.2, { xk: 3 }); }
  lay = L.none;
  { const pos = [[-3.12, FH / 2 - 0.42], [3.12, FH / 2 - 0.42], [-3.12, BY - 2.45], [3.12, BY - 2.45], [0.2, BY - 2.48], [-3.05, -FH / 2 + 1.95], [3.05, -FH / 2 + 1.95], [-3.1, -FH / 2 + 0.4], [3.1, -FH / 2 + 0.4], [3.2, 0], [-3.2, -1], [3.2, -3.6], [-3.2, 1.2], [1.0, FH / 2 - 0.4]];
    many(cyl(0.12, 0.05, 24), mSteel, pos.map(([x, y]) => ({ x, y, z: -0.13 })), { cast: true, xk: 4 }); const slots = []; pos.forEach(([x, y], i) => { const a = i * 0.7; slots.push({ x, y, z: -0.157, rz: a }, { x, y, z: -0.157, rz: a + Math.PI / 2 }); }); many(new THREE.BoxGeometry(0.15, 0.028, 0.012), mFrame, slots, { xk: 0 });
    many(cyl(0.17, 0.2, 24), mFrame2, pos.map(([x, y]) => ({ x, y, z: 0 })), { xk: 2 }); many(cyl(0.05, 0.34, 10), mSteel, pos.map(([x, y]) => ({ x, y, z: 0.02 })), { xk: 4 }); }

  // ── the die under the processor's mark
  const dieMat = new THREE.MeshBasicMaterial({ map: lazyLit ? null : tex(diePicture(), anisotropy), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const die = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.16), dieMat); die.rotation.y = Math.PI; die.position.set(SOC.x, SOC.y, SOC.z - 0.047); A.board.add(die);

  // Merge static meshes sharing (material, id, xk, xmap, castShadow) inside camera groups and rigid spatial cells
  // so exploded/apart rendering cuts draw calls ~40% while preserving exact parts[] spatial-cell grouping.
  const normGeo = (src, mat4) => {
    const g = src.index ? src.toNonIndexed() : src.clone();
    g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    return g;
  };
  const mergeGroup = (grp, byCell, exclude) => {
    const buckets = new Map();
    const invAnchor = new THREE.Matrix4(), rel = new THREE.Matrix4();
    for (const o of [...grp.children]) {
      if (!o.isMesh || o.isInstancedMesh || (exclude && exclude.has(o))) continue;
      const x = o.userData.x || {};
      const cell = byCell ? `${Math.round(o.position.x / 1.5)}_${Math.round(o.position.y / 1.45)}` : '';
      const key = `${cell}|${o.material.id}|${x.id || 0}|${x.k ?? 1}|${x.map ? x.map.id : ''}|${o.castShadow ? 1 : 0}`;
      let list = buckets.get(key);
      if (!list) { list = []; buckets.set(key, list); }
      list.push(o);
    }
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      const ref = list[0], ax = byCell ? ref.position.x : 0, ay = byCell ? ref.position.y : 0, az = byCell ? ref.position.z : 0;
      invAnchor.makeTranslation(-ax, -ay, -az);
      const geos = [];
      for (const o of list) { o.updateMatrix(); rel.multiplyMatrices(invAnchor, o.matrix); geos.push(normGeo(o.geometry, rel)); }
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) continue;
      const m = new THREE.Mesh(merged, ref.material);
      m.position.set(ax, ay, az);
      m.castShadow = ref.castShadow;
      m.receiveShadow = ref.receiveShadow;
      m.userData.x = ref.userData.x ? { ...ref.userData.x } : undefined;
      for (const o of list) { grp.remove(o); o.geometry.dispose(); }
      grp.add(m);
    }
  };
  for (const c of A.cams.children) if (c.isGroup) mergeGroup(c, false, null);
  const keepSeparate = new Set([soc, lid, die, etch]);
  for (const n of ['frame', 'low', 'board', 'battery']) mergeGroup(A[n], true, keepSeparate);

  const ensureDie = () => { if (dieReady) return; dieReady = true; dieMat.map = tex(diePicture(), anisotropy); dieMat.needsUpdate = true; };
  let litRunning = false, litIdx = 0;
  const stepLit = () => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    if (!dieReady) ensureDie();
    while (litIdx < litTasks.length) {
      litTasks[litIdx++]();
      if (typeof performance !== 'undefined' && performance.now() - t0 >= 3) break;
    }
    if (litIdx < litTasks.length) {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(stepLit, { timeout: 50 });
      else setTimeout(stepLit, 16);
    } else {
      litReady = true; litRunning = false; litTasks.length = 0;
    }
  };
  const ensureLit = () => { if (litReady || litRunning) return; litRunning = true; stepLit(); };
  return { group, A, mats, soc, lid, die, pulse, etch, ensureLit, ensureDie };
}
