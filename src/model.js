// The outside of the handset, as parts that any scene can use (the stage, the laser, the small views): a rebuild of the
// Moto G Play 2024 from its published measures and pictures (164 × 75 × 8.3 mm, 6.5 in, 720 × 1600). The back is one
// moulded surface: the camera's island rises out of it at the corner and carries two rings (camera above, lamp below).
// The drawing on the back covers all of it, the island too. Lengths are centimetres; the face looks along +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const W = 7.5, H = 16.4, D = 0.83, R = 1.02, B = 0.24;
export const FW = W - 2 * B, FH = H - 2 * B;                               // the flat of the front and back
export const SW = FW - 0.24, SH = SW / 0.45, SY = (FH - SH) / 2 - 0.28;   // the screen: a small border above, a chin below
export const RING = 0.75, IX = FW / 2 - 1.3, IY = H / 2 - 2.345, RY = 0.885; // the two rings on the island
const ISL = { x0: FW / 2 - 3.12, y0: FH / 2 - 4.44, r: 0.8, h: 0.1, slope: 0.36 };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export function rr(w, h, r, x0 = 0, y0 = 0) {
  const s = new THREE.Shape(), x = x0 - w / 2, y = y0 - h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
export function flat(w, h, r, seg = 24) {
  const g = new THREE.ShapeGeometry(rr(w, h, r), seg), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
  return g;
}
export function rand(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const sdRR = (x, y, cx, cy, ex, ey, r) => { const qx = Math.abs(x - cx) - ex + r, qy = Math.abs(y - cy) - ey + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
// how far the island stands out of the back at a place
export function islandH(x, y) {
  const far = 2, d = sdRR(x, y, (ISL.x0 + FW / 2 + far) / 2, (ISL.y0 + FH / 2 + far) / 2, (FW / 2 + far - ISL.x0) / 2, (FH / 2 + far - ISL.y0) / 2, ISL.r);
  const edge = -sdRR(x, y, 0, 0, FW / 2, FH / 2, R - B);
  return ISL.h * smooth(-d / ISL.slope) * smooth(edge / 0.34);
}
// the back as one surface: a grid drawn in to the rounded outline, raised where the island is
function backGeometry(nx = 48, ny = 108) {
  const hw = FW / 2, hh = FH / 2, r = R - B, pos = new Float32Array((nx + 1) * (ny + 1) * 3), uv = new Float32Array((nx + 1) * (ny + 1) * 2), idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    let x = -hw + (FW * i) / nx, y = -hh + (FH * j) / ny; const ax = Math.abs(x), ay = Math.abs(y), cx = hw - r, cy = hh - r;
    if (ax > cx && ay > cy) { const dx = ax - cx, dy = ay - cy, d = Math.hypot(dx, dy); if (d > r) { x = Math.sign(x) * (cx + (dx / d) * r); y = Math.sign(y) * (cy + (dy / d) * r); } }
    const k = j * (nx + 1) + i; pos.set([x, y, -islandH(x, y)], k * 3); uv.set([(hw - x) / FW, (y + hh) / FH], k * 2);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ── The drawings for the back. Light marks on the dark plate: the surface lightened, nothing raised. Each covers the
//    whole back, edge to edge, and knows where the two rings are so it can run round them.
export const TW = 640, TH = 1456, PLATE = '#18181a';
export const mark = (a) => `rgba(236, 234, 226, ${a})`;
const px = (x, y) => [((FW / 2 - x) / FW) * TW, ((FH / 2 - y) / FH) * TH];
export const RINGS = [px(IX, IY + RY), px(IX, IY - RY)].map(([x, y]) => ({ x, y, r: (RING / FW) * TW }));
function field(seed) {   // smooth noise in two sizes
  const r = rand(seed), G = 64, v = new Float32Array(G * G).map(() => r());
  const at = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy), g = (a, b) => v[(((b % G) + G) % G) * G + (((a % G) + G) % G)]; return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - w) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * w; };
  return (x, y) => at(x, y) * 0.68 + at(x * 2.3 + 9.1, y * 2.3 + 4.7) * 0.32;
}
function aroundRings(c, a = 0.5, n = 3, step = 13) { c.strokeStyle = mark(a); c.lineWidth = 1.5; for (const k of RINGS) for (let i = 0; i < n; i++) { c.beginPath(); c.arc(k.x, k.y, k.r + 11 + i * step, 0, 7); c.stroke(); } }
export const DESIGNS = [
  { id: 'ridges', name: 'Ridges', draw(c) {
    const rnd = rand(7), n = field(3); c.lineWidth = 1.6; c.strokeStyle = mark(0.52); c.fillStyle = PLATE;
    for (let l = 0; l < 86; l++) {
      const y0 = 46 + l * 16.4, ph = [rnd() * 9, rnd() * 9, rnd() * 9], cx = TW * (0.5 + 0.3 * Math.sin(l * 0.085 + 0.6)), wd = 96 + 70 * n(l * 0.09, 2), am = 22 + 58 * n(l * 0.13, 7);
      const yAt = (x) => { const u = (x - cx) / wd; return y0 - Math.exp(-u * u) * am * Math.abs(Math.sin(x * 0.045 + ph[0]) + 0.6 * Math.sin(x * 0.11 + ph[1]) + 0.3 * Math.sin(x * 0.23 + ph[2])) - 3 * Math.sin(x * 0.02 + ph[1]); };
      c.beginPath(); for (let x = -4; x <= TW + 4; x += 4) x === -4 ? c.moveTo(x, yAt(x)) : c.lineTo(x, yAt(x)); c.lineTo(TW + 4, y0 + 18); c.lineTo(-4, y0 + 18); c.closePath(); c.fill();
      c.beginPath(); for (let x = -4; x <= TW + 4; x += 4) x === -4 ? c.moveTo(x, yAt(x)) : c.lineTo(x, yAt(x)); c.stroke();
    } } },
  { id: 'halftone', name: 'Halftone', draw(c) {
    const pitch = 15, cx = TW * 0.52, cy = TH * 0.54, rad = TW * 0.64, n = field(11); c.fillStyle = mark(0.52);
    for (let j = 0; j * pitch * 0.866 < TH + pitch; j++) for (let i = -1; i * pitch < TW + pitch; i++) {
      const x = i * pitch + (j % 2 ? pitch / 2 : 0), y = j * pitch * 0.866, dx = (x - cx) / rad, dy = (y - cy) / rad, d2 = dx * dx + dy * dy;
      const ball = d2 < 1 ? Math.max(0, -0.52 * dx - 0.58 * dy + 0.63 * Math.sqrt(1 - d2)) : 0, air = 0.03 + 0.1 * n(x / 130, y / 130) * (d2 < 1 ? 0.4 : 1) + (d2 >= 1 ? 0.16 * Math.exp(-(Math.sqrt(d2) - 1) * 4) : 0);
      const r = pitch * 0.5 * Math.pow(Math.max(ball, air), 0.85); if (r > 0.5) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    } } },
  { id: 'contour', name: 'Contour', draw(c) {
    const n = field(5), s = 8, gw = Math.ceil(TW / s) + 1, gh = Math.ceil(TH / s) + 1, v = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { let h = n((i * s) / 150, (j * s) / 150) * 1.25; for (const k of RINGS) h += 0.5 * Math.exp(-(((i * s - k.x) ** 2 + (j * s - k.y) ** 2) / (k.r * k.r * 2.4))); v[j * gw + i] = h; }
    const cut = (a, b, L) => (L - a) / (b - a);
    for (let L = 0.1, li = 0; L < 1.75; L += 0.05, li++) { c.strokeStyle = mark(li % 4 === 0 ? 0.62 : 0.3); c.lineWidth = li % 4 === 0 ? 1.7 : 1.1; c.beginPath();
      for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) { const a = v[j * gw + i], b = v[j * gw + i + 1], d = v[(j + 1) * gw + i], e = v[(j + 1) * gw + i + 1], p = [];
        if ((a < L) !== (b < L)) p.push([i + cut(a, b, L), j]); if ((b < L) !== (e < L)) p.push([i + 1, j + cut(b, e, L)]); if ((d < L) !== (e < L)) p.push([i + cut(d, e, L), j + 1]); if ((a < L) !== (d < L)) p.push([i, j + cut(a, d, L)]);
        for (let k = 0; k + 1 < p.length; k += 2) { c.moveTo(p[k][0] * s, p[k][1] * s); c.lineTo(p[k + 1][0] * s, p[k + 1][1] * s); } }
      c.stroke(); } } },
  { id: 'plan', name: 'Plan', draw(c) {
    const g = 32; c.lineWidth = 1;
    for (let x = 0, i = 0; x <= TW; x += g, i++) { c.strokeStyle = mark(i % 5 ? 0.09 : 0.24); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, TH); c.stroke(); }
    for (let y = 16, i = 0; y <= TH; y += g, i++) { c.strokeStyle = mark(i % 5 ? 0.09 : 0.24); c.beginPath(); c.moveTo(0, y); c.lineTo(TW, y); c.stroke(); }
    c.strokeStyle = mark(0.6); c.fillStyle = mark(0.6); c.lineWidth = 1.6; const cx = TW / 2, cy = TH * 0.56;
    for (const r of [64, 196, 300]) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); }
    c.beginPath(); c.moveTo(0, cy); c.lineTo(TW, cy); c.moveTo(cx, 0); c.lineTo(cx, TH); c.moveTo(cx - 300, cy + 300); c.lineTo(cx + 300, cy - 300); c.stroke();
    c.setLineDash([3, 7]); c.beginPath(); c.arc(cx, cy, 250, 0, 7); c.moveTo(RINGS[0].x, RINGS[0].y); c.lineTo(cx, cy); c.stroke(); c.setLineDash([]);
    for (let y = 16; y < TH; y += 8) { const big = Math.round((y - 16) / 8) % 5 === 0; c.fillRect(0, y, big ? 16 : 8, 1.4); c.fillRect(TW - (big ? 16 : 8), y, big ? 16 : 8, 1.4); }
    aroundRings(c, 0.6, 2, 16); for (const k of RINGS) { c.beginPath(); c.moveTo(k.x - k.r - 40, k.y); c.lineTo(k.x + k.r + 40, k.y); c.moveTo(k.x, k.y - k.r - 40); c.lineTo(k.x, k.y + k.r + 40); c.stroke(); }
    c.font = '500 17px "Geist Mono Variable", monospace'; c.fillText('75.0', TW - 78, 40); c.fillText('164.0', 24, TH - 150); c.fillText('r 196', cx + 146, cy - 140); c.fillText('seL4', cx + 10, cy - 12); c.fillText('⌀ 15.0', RINGS[0].x + RINGS[0].r + 46, RINGS[0].y - 8);
  } },
  { id: 'circuit', name: 'Circuit', draw(c) {
    const rnd = rand(31), g = 16, snap = (v) => Math.round(v / g) * g, free = (x, y) => RINGS.every((k) => Math.hypot(x - k.x, y - k.y) > k.r + 44);
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let b = 0; b < 150; b++) {
      let x = snap(rnd() * TW), y = snap(rnd() * TH), dir = Math.floor(rnd() * 8); const n = 1 + Math.floor(rnd() * rnd() * 7), pts = [[x, y]];
      for (let s = 0; s < 2 + Math.floor(rnd() * 4); s++) { const len = snap(40 + rnd() * 220), a = (dir * Math.PI) / 4; x += Math.round(Math.cos(a)) * len; y += Math.round(Math.sin(a)) * len; pts.push([x, y]); dir = (dir + (rnd() > 0.5 ? 1 : 7)) % 8; }
      if (!pts.every(([X, Y]) => free(X, Y))) continue;
      for (let k = 0; k < n; k++) { c.strokeStyle = mark(k === 0 ? 0.6 : 0.34); c.lineWidth = k === 0 ? 1.8 : 1.3; c.beginPath(); pts.forEach(([X, Y], i) => (i ? c.lineTo(X + k * 5, Y + k * 5) : c.moveTo(X + k * 5, Y + k * 5))); c.stroke(); }
      for (const [X, Y] of [pts[0], pts[pts.length - 1]]) { c.fillStyle = mark(0.7); c.beginPath(); c.arc(X, Y, 4.6, 0, 7); c.fill(); c.fillStyle = PLATE; c.beginPath(); c.arc(X, Y, 1.9, 0, 7); c.fill(); }
    }
    c.strokeStyle = mark(0.6); c.fillStyle = mark(0.6); c.lineWidth = 1.6; const cx = snap(TW / 2), cy = snap(TH * 0.55), q = 88; c.fillStyle = PLATE; c.fillRect(cx - q - 30, cy - q - 30, 2 * q + 60, 2 * q + 60); c.strokeRect(cx - q, cy - q, 2 * q, 2 * q); c.strokeRect(cx - q + 14, cy - q + 14, 2 * q - 28, 2 * q - 28);
    c.fillStyle = mark(0.6); for (let i = 0; i < 12; i++) for (const s of [0, 1, 2, 3]) { const t = -q + 14 + i * ((2 * q - 28) / 11); c.fillRect(cx + (s < 2 ? t - 2 : s === 2 ? -q - 22 : q + 6), cy + (s === 0 ? -q - 22 : s === 1 ? q + 6 : t - 2), s < 2 ? 4 : 16, s < 2 ? 16 : 4); }
    c.font = '500 19px "Geist Mono Variable", monospace'; c.fillText('seL4', cx - 24, cy + 6); aroundRings(c, 0.55, 3, 11);
  } },
  { id: 'orbit', name: 'Orbit', draw(c) {
    const cx = TW * 0.5, cy = TH * 0.55; c.lineWidth = 1.4;
    for (let i = 0; i < 17; i++) {
      c.save(); c.translate(cx, cy); c.rotate(-0.62 + i * 0.085); c.strokeStyle = mark(0.18 + i * 0.026);
      const rx = 38 + i * 30, ry = 120 + i * 58; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.stroke();
      const a = i * 1.7; c.fillStyle = mark(0.75); c.beginPath(); c.arc(Math.cos(a) * rx, Math.sin(a) * ry, 4.5, 0, 7); c.fill(); c.restore();
    }
    c.fillStyle = mark(0.7); c.beginPath(); c.arc(cx, cy, 11, 0, 7); c.fill();
  } },
];
export const MARK = { on: true };
export const SCREEN = { k: 1, soft: false };   // (soft, round 98: the grade's steps made gentle, see uSoft)   // (round 97) how many times 720 × 1600 the screen's picture is drawn at: a page that shows the handset large sets 2 before it is made   // (a page may leave the word off the back: MARK.on = false before the handset is made)
export function wordmark(c) { if (!MARK.on) return; c.save(); c.fillStyle = PLATE; c.fillRect(TW / 2 - 70, TH - 118, 140, 46); c.fillStyle = mark(0.5); c.font = '500 31px "Space Grotesk Variable", sans-serif'; c.textAlign = 'center'; c.letterSpacing = '-1px'; c.fillText('violet', TW / 2, TH - 84); c.restore(); }
export function drawDesign(d) {
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d');
  c.fillStyle = PLATE; c.fillRect(0, 0, TW, TH); c.save(); d.draw(c); c.restore(); wordmark(c);
  return cv;
}

// ── The studio: soft boxes that exist only in the reflections. Each fades to its edge, as a lit cloth does.
export function studio(renderer) {
  const st = new THREE.Scene();
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#9a9a9a'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const strip = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#000'); g.addColorStop(0.18, '#fff'); g.addColorStop(0.82, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.3, 'rgba(0,0,0,0)'); h.addColorStop(0.7, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = h; x.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
  const lamp = (map, w, h, i, x, y, z, tint = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(tint[0] * i, tint[1] * i, tint[2] * i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
  lamp(soft, 46, 24, 7, 0, 28, 10);                              // the big cloth overhead
  lamp(soft, 26, 34, 4.2, -26, 6, 16, [1, 0.97, 0.93]);          // key, left of the camera
  lamp(strip, 3.4, 40, 16, 22, 2, 9);                            // a tall strip on the right that draws the edge
  lamp(strip, 2.6, 36, 22, -19, 0, -15, [0.9, 0.95, 1]);         // two strips behind, for the rim
  lamp(strip, 2.6, 36, 18, 21, 3, -14, [1, 0.95, 0.9]);
  lamp(soft, 30, 8, 1.6, 4, -22, 8, [1, 0.93, 0.85]);            // a little from the floor
  lamp(soft, 60, 60, 0.22, 0, 0, -34); lamp(soft, 14, 14, 1.6, 0, 6, 34);
  const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(st, 0.02).texture; pm.dispose(); return tex;
}

// fine grain for the moulded plastic: a normal map of small soft pits
function grainMap() {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), r = rand(99), h = new Float32Array(n * n).map(() => r());
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = h[j * n + ((i + 1) % n)] - h[j * n + ((i + n - 1) % n)], b = h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i], k = (j * n + i) * 4; im.data[k] = 128 + a * 46; im.data[k + 1] = 128 + b * 46; im.data[k + 2] = 255; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 58); return t;
}
function lensPicture(lamp) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), ring = (r, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); };
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, '#0a0a0c'); g.addColorStop(0.7, '#050506'); g.addColorStop(1, '#101012'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  ring(118, 3, '#2a2a2e'); ring(96, 1.5, '#1c1c20');
  if (lamp) { for (let r = 30; r < 92; r += 7) ring(r, 1.2, 'rgba(255,255,255,0.07)'); x.fillStyle = '#d8cfa6'; x.beginPath(); x.roundRect(104, 104, 48, 48, 9); x.fill(); x.fillStyle = '#f1e9c4'; x.beginPath(); x.roundRect(114, 114, 28, 28, 5); x.fill(); ring(44, 2, '#3a3a3e'); }
  else { ring(78, 12, '#0e0e11'); ring(62, 2, '#34343a'); const l = x.createRadialGradient(112, 108, 4, 128, 128, 56); l.addColorStop(0, '#3d4a86'); l.addColorStop(0.35, '#1a1f3d'); l.addColorStop(0.75, '#08090f'); l.addColorStop(1, '#020203'); x.fillStyle = l; x.beginPath(); x.arc(128, 128, 56, 0, 7); x.fill(); ring(36, 1.5, 'rgba(120,140,220,0.25)'); x.fillStyle = '#010102'; x.beginPath(); x.arc(128, 128, 20, 0, 7); x.fill(); x.fillStyle = 'rgba(190,205,255,0.5)'; x.beginPath(); x.ellipse(106, 100, 9, 5, -0.7, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// The outside. Three groups (frame, cover, display) so a scene can take the handset apart; the materials that are the
// shell (so a scene can turn them to glass); the two pictures (screen, back).
export function buildPhone({ anisotropy = 8 } = {}) {
  const group = new THREE.Group(), frame = new THREE.Group(), cover = new THREE.Group(), rings = new THREE.Group(), display = new THREE.Group(), solid = [], shell = []; group.add(frame, cover, rings, display);
  const std = (o, Cls = THREE.MeshStandardMaterial, list = solid) => { const m = new Cls({ transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...o }); list.push(m); return m; };
  const mesh = (g, m, parent = frame, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
  const lathe = (pts, seg = 72) => { const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg); g.rotateX(-Math.PI / 2); return g; };   // height runs out of the back
  const grain = grainMap();

  // frame: the moulded body with its keys and openings
  const bodyG = new THREE.ExtrudeGeometry(rr(FW, FH, R - B), { depth: D - 2 * B, bevelEnabled: true, bevelThickness: B, bevelSize: B, bevelSegments: 6, curveSegments: 20 }); bodyG.translate(0, 0, -(D - 2 * B) / 2);
  const body = mesh(bodyG, std({ color: 0x1a1a1d, metalness: 0.55, roughness: 0.36, normalMap: grain, normalScale: new THREE.Vector2(0.1, 0.1) }, THREE.MeshStandardMaterial, shell));
  const dark = std({ color: 0x020202, metalness: 0, roughness: 0.9 }), keyM = std({ color: 0x232327, metalness: 0.7, roughness: 0.28 });
  const slotGeos = [];
  const slot = (w, h, x, y, top) => { const g = new THREE.ShapeGeometry(rr(w, h, h / 2), 8); g.rotateX(top ? -Math.PI / 2 : Math.PI / 2); g.translate(x, (top ? 1 : -1) * (H / 2 + 0.002), 0); slotGeos.push(g); };
  slot(0.9, 0.3, 0, 0); for (let i = 0; i < 3; i++) slot(0.42, 0.12, 1.55 + i * 0.52, 0); slot(0.09, 0.09, -1.5, 0);       // USB-C, speaker, microphone
  slot(0.4, 0.4, -1.85, 0, true); slot(0.08, 0.08, 1.7, 0, true);                                                       // headphone socket, second microphone
  mesh(mergeGeometries(slotGeos, false), dark, frame, false);
  for (const g of slotGeos) g.dispose();
  const keys = {};   // the two keys on the right edge: a scene can press them (move them a little along x)
  { const k = (len, y, out) => { const g = new THREE.ExtrudeGeometry(rr(0.2, len, 0.1), { depth: out, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3 }); const o = mesh(g, keyM); o.rotation.y = Math.PI / 2; o.position.set(W / 2 - 0.012, y, 0); return o; };
    keys.volume = k(2.15, 3.55, 0.045); keys.power = k(1.2, 1.25, 0.02);
    const tray = mesh(new THREE.ShapeGeometry(rr(0.26, 1.7, 0.13), 8), std({ color: 0x141416, metalness: 0.5, roughness: 0.5 }), frame, false); tray.rotation.y = -Math.PI / 2; tray.position.set(-W / 2 - 0.002, 4.3, 0); }

  // display: the glass, the picture under it, the camera's hole, and the glass's own reflections over the picture
  const glass = mesh(flat(FW, FH, R - B), std({ color: 0x030304, metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 }, THREE.MeshPhysicalMaterial), display, false); glass.position.z = D / 2 + 0.002;
  const scv = document.createElement('canvas'), scK = Math.max(1, Math.min(2, SCREEN.k || 1)); scv.width = 720 * scK; scv.height = 1600 * scK; const sc = scv.getContext('2d'); if (scK !== 1) sc.scale(scK, scK);   /* (everything drawn into it keeps the measure 720 × 1600) */ sc.fillStyle = '#0b0b0b'; sc.fillRect(0, 0, 720, 1600);
  const screenTex = new THREE.CanvasTexture(scv); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = anisotropy;
  const scrM = new THREE.MeshBasicMaterial({ map: screenTex, color: 0xe4e4e4, toneMapped: false, transparent: true });
  // The system's screens are shown in the colours of the page's look: what is dark in the picture takes one colour, what is
  // light another, what is coloured the accent. Which is ground and which is ink depends on whether the picture shown is a
  // light screen or a dark one (tone() looks, now and then).
  const toneOne = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); toneOne.needsUpdate = true;   // (until the phone has looked: a light picture)
  const scrU = { uScrInk: { value: new THREE.Color(0x0b0b0b) }, uScrPaper: { value: new THREE.Color(0xe4e4e4) }, uTone: { value: toneOne }, uScrAcc: { value: new THREE.Color(0xff6200) }, uScrOn: { value: 0 }, uShade: { value: 0 }, uPoolY: { value: 0.7 }, uThG: { value: new THREE.Color(0) }, uThB: { value: new THREE.Color(0) }, uThI: { value: new THREE.Color(0xffffff) }, uThI2: { value: new THREE.Color(0xffffff) }, uThS: { value: 0 }, uThOn: { value: 0 }, uSoft: { value: SCREEN.soft ? 1 : 0 } };
  scrM.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, scrU); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uScrInk, uScrPaper, uScrAcc, uThG, uThB, uThI, uThI2; uniform float uScrOn, uShade, uPoolY, uThOn, uSoft, uThS; uniform sampler2D uTone;\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
    if (uScrOn > .5) { vec3 c0 = diffuseColor.rgb; float l = dot(c0, vec3(.3, .59, .11)), sat = max(c0.r, max(c0.g, c0.b)) - min(c0.r, min(c0.g, c0.b));
      float lt = step(.5, texture2D(uTone, vec2(.5)).r);                                    // a light picture (1) or a dark one (0): the phone keeps that in a texture of one point
      vec3 t = mix(mix(uScrPaper, uScrInk, lt), mix(uScrInk, uScrPaper, lt), smoothstep(.015, .74, l)); if (uThOn > .5) t = mix(mix(uThG, uThB, smoothstep(.014, .034, l)), mix(uThI2, uThI, mix(1., smoothstep(.56, .78, l), uThS)), mix(smoothstep(.05, .3, l), clamp((pow(l, .4545) - .3) / .5, 0., 1.), uSoft));   /* (uSoft, round 98: ink by how much of the point the letter covers, so a letter keeps its weight and its edge stays soft; the hard step made half-covered points full ink) */   /* (round 80: what is lighter than a widget is ink, whole: the widgets' colour is not in the text and the pictures) */   // (round 76) a grade of the screen's own: the dark screens' ground, their widgets (a step lighter in the picture), their ink
      t = mix(t, uScrAcc, mix(smoothstep(.16, .4, sat), smoothstep(.06, .72, sat), uSoft)); diffuseColor.rgb = mix(c0, t, uScrOn); }
    if (uShade > .001) { float d = abs(vMapUv.y - uPoolY); diffuseColor.rgb *= mix(1., .08, smoothstep(.2, .74, d) * uShade); }`); };   // (round 75: the pool of light)
  let seenN = 0, lookNow = null, rawOn = false, themeNow = null;
  const lookUp = () => { if (!lookNow) return; const L = lookNow, g = new THREE.Color(L.ground), ink = new THREE.Color(L.v.ink), paper = g.clone().convertLinearToSRGB().lerp((L.dark ? ink.clone() : new THREE.Color('#ffffff')).convertLinearToSRGB(), L.dark ? 0.1 : 0.45).convertSRGBToLinear();
    scrU.uScrAcc.value.set(L.accent); scrU.uScrOn.value = rawOn && !themeNow ? 0 : 1; scrU.uScrPaper.value.copy(paper); scrU.uScrInk.value.copy(ink); scrU.uThOn.value = themeNow ? 1 : 0; if (themeNow) { scrU.uThG.value.set(themeNow.paper); scrU.uThB.value.set(themeNow.box || themeNow.paper); scrU.uThI.value.set(themeNow.ink); scrU.uThI2.value.set(themeNow.ink2 || themeNow.ink); scrU.uThS.value = themeNow.ink2 ? 1 : 0;   /* (round 191: a second, soft ink: what the dark picture draws in its grey ink) */ scrU.uScrInk.value.set(themeNow.paper); scrU.uScrPaper.value.set(themeNow.ink);   /* (the system's screens here are dark pictures: what is dark in them takes the grade's ground, what is light its ink) */ scrU.uScrAcc.value.set(themeNow.acc); } };   /* (round 75: a grade of the screen's own: ground, ink, accent) */
  const scr = new THREE.Mesh(flat(SW, SH, 0.62), scrM); scr.position.set(0, SY, D / 2 + 0.005);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.17, 28), new THREE.MeshBasicMaterial({ color: 0x020202, transparent: true })); hole.position.set(0, SY + SH / 2 - 0.42, D / 2 + 0.008);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.075, 20), new THREE.MeshBasicMaterial({ color: 0x0c1022, transparent: true })); eye.position.set(0, SY + SH / 2 - 0.42, D / 2 + 0.009);
  const ear = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.04), new THREE.MeshBasicMaterial({ color: 0x101012, transparent: true })); ear.position.set(0, FH / 2 - 0.07, D / 2 + 0.004);
  const shineM = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const shine = new THREE.Mesh(flat(SW, SH, 0.62), shineM); shine.position.set(0, SY, D / 2 + 0.011);
  display.add(scr, hole, eye, ear, shine);

  // cover: the back with its drawing, the island's two rings
  const work = document.createElement('canvas'); work.width = TW; work.height = TH; const wc = work.getContext('2d'); wc.fillStyle = PLATE; wc.fillRect(0, 0, TW, TH);
  const backTex = new THREE.CanvasTexture(work); backTex.colorSpace = THREE.SRGBColorSpace; backTex.anisotropy = anisotropy;
  const backG = backGeometry();
  const back = mesh(backG, std({ color: 0xffffff, map: backTex, metalness: 0.1, roughness: 0.54, envMapIntensity: 0.8, clearcoat: 0.38, clearcoatRoughness: 0.3, normalMap: grain, normalScale: new THREE.Vector2(0.16, 0.16), sheen: 0.22, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x8a8a90) }, THREE.MeshPhysicalMaterial, shell), cover, false); back.position.z = -D / 2 - 0.002;
  const rimM = std({ color: 0x3a3a3f, metalness: 1, roughness: 0.24 }), glassM = std({ color: 0xffffff, metalness: 0, roughness: 0.03, clearcoat: 1 }, THREE.MeshPhysicalMaterial, shell);
  const z0 = -D / 2 - ISL.h;
  for (const [dy, lamp] of [[RY, false], [-RY, true]]) {
    const rim = mesh(lathe([[RING - 0.16, 0], [RING - 0.16, 0.05], [RING - 0.12, 0.085], [RING - 0.03, 0.085], [RING, 0.05], [RING, 0]]), rimM, rings); rim.position.set(IX, IY + dy, z0);
    const g = new THREE.CircleGeometry(RING - 0.16, 56); g.rotateY(Math.PI); const m = glassM.clone(); m.map = lensPicture(lamp); m.color.set(0xffffff); shell.push(m); const eyeM = mesh(g, m, rings, false); eyeM.position.set(IX, IY + dy, z0 - 0.05);
  }
  // the small print beside the rings, as it is on the handset
  { const c = document.createElement('canvas'); c.width = 512; c.height = 48; const x = c.getContext('2d'); x.fillStyle = 'rgba(205,205,210,0.55)'; x.font = '500 30px "Space Grotesk Variable", sans-serif'; x.textBaseline = 'middle'; x.fillText('50MP  |  QUAD PIXEL', 6, 25); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy;
    const g = new THREE.PlaneGeometry(2.15, 0.2); g.rotateY(Math.PI); const o = new THREE.Mesh(g, std({ map: t, color: 0xffffff, metalness: 0, roughness: 0.7, depthWrite: false }, THREE.MeshStandardMaterial, shell)); o.rotation.z = -Math.PI / 2; o.position.set(IX - RING - 0.36, IY, z0 - 0.003); rings.add(o); }

  return { group, solid, shell, bodyG, backG, parts: { frame, cover, rings, display, body, glass, back, scr, hole, eye, ear, shine, power: keys.power, volume: keys.volume },
    screen: { canvas: scv, ctx: sc, tex: screenTex, mat: scrM, soft(v) { scrU.uSoft.value = v ? 1 : 0; }, neg() { const lum = (c) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; return scrU.uScrOn.value > 0.5 && (scrU.uThOn.value > 0.5 ? lum(scrU.uThG.value) > lum(scrU.uThI.value) : lum(scrU.uScrPaper.value) > lum(scrU.uScrInk.value)); },   /* (whether a dark picture's dark comes out light here: a picture that must stay as it is has to be given as its negative) */ look(L) { lookNow = L; lookUp(); }, theme(t) { themeNow = t || null; lookUp(); }, shade(a, y) { scrU.uShade.value = a; scrU.uPoolY.value = y; },
      // raw(true): the picture in its own colours (the agent's run is drawn in the system's own; it is not taken into the page's look)
      raw(v) { if (v === rawOn) return; rawOn = v; scrU.uScrOn.value = v && !themeNow ? 0 : lookNow ? 1 : 0; scrM.color.set(v ? 0xffffff : 0xe4e4e4); },
      toneDue(each) { if (rawOn) return false; return !(seenN++ % 24) || !!each; },   // whether it is time to look (never while the picture keeps its own colours: its tone is not used then)
      toneTex(t) { scrU.uTone.value = t; } }, back: { canvas: work, ctx: wc, tex: backTex, touch() { backTex.needsUpdate = true; } } };
}
