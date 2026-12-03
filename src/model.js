// The outside of the handset, as parts that any scene can use (the stage, the laser bench, the small views):
// the Moto G Play 2024 (164 × 75 × 8.3 mm, 6.5 in, 720 × 1600), modelled in code from its published measures.
// Lengths are centimetres; the face looks along +z, the back along −z.
import * as THREE from 'three';

export const W = 7.5, H = 16.4, D = 0.83, R = 1.05, B = 0.26;
export const FW = W - 2 * B, FH = H - 2 * B;                               // the flat of the front and back
export const SW = FW - 0.24, SH = SW / 0.45, SY = (FH - SH) / 2 - 0.3;    // the screen
export const IX = FW / 2 - 1.62, IY = FH / 2 - 2.62, RING = 0.74, RY = 0.98; // the camera bump and its two rings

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

// ── The drawings for the back. Light marks on the dark plate: the surface lightened, nothing raised.
export const TW = 600, TH = 1312, PLATE = '#18181a';
export const mark = (a) => `rgba(236, 234, 226, ${a})`;
export const DESIGNS = [
  { id: 'halftone', name: 'Halftone', draw(c) {
    const pitch = 15, cx = TW / 2, cy = 640, rad = 232; c.fillStyle = mark(0.5);
    for (let y = cy - rad; y <= cy + rad; y += pitch) for (let x = cx - rad; x <= cx + rad; x += pitch) {
      const dx = (x - cx) / rad, dy = (y - cy) / rad, d2 = dx * dx + dy * dy; if (d2 > 1) continue;
      const nz = Math.sqrt(1 - d2), sh = Math.max(0, -0.52 * dx - 0.58 * dy + 0.63 * nz);
      const r = pitch * 0.5 * Math.pow(sh, 0.85); if (r > 0.5) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    } } },
  { id: 'ridges', name: 'Ridges', draw(c) {
    const rnd = rand(7); c.lineWidth = 1.6; c.strokeStyle = mark(0.5); c.fillStyle = PLATE;
    for (let l = 0; l < 44; l++) {
      const y0 = 330 + l * 15, ph = [rnd() * 9, rnd() * 9, rnd() * 9], am = 26 + rnd() * 52;
      const yAt = (x) => { const u = (x - TW / 2) / 118, env = Math.exp(-u * u) * (0.55 + 0.45 * Math.sin(l * 0.21 + 1)); return y0 - env * am * Math.abs(Math.sin(x * 0.045 + ph[0]) + 0.6 * Math.sin(x * 0.11 + ph[1]) + 0.3 * Math.sin(x * 0.23 + ph[2])); };
      c.beginPath(); for (let x = 60; x <= TW - 60; x += 4) x === 60 ? c.moveTo(x, yAt(x)) : c.lineTo(x, yAt(x));
      c.lineTo(TW - 60, y0 + 16); c.lineTo(60, y0 + 16); c.closePath(); c.fill();
      c.beginPath(); for (let x = 60; x <= TW - 60; x += 4) x === 60 ? c.moveTo(x, yAt(x)) : c.lineTo(x, yAt(x)); c.stroke();
    } } },
  { id: 'plan', name: 'Plan', draw(c) {
    c.lineWidth = 1; const g = 30;
    for (let x = 60; x <= TW - 60; x += g) { c.strokeStyle = mark(((x - 60) / g) % 4 ? 0.1 : 0.26); c.beginPath(); c.moveTo(x, 330); c.lineTo(x, 1110); c.stroke(); }
    for (let y = 330; y <= 1110; y += g) { c.strokeStyle = mark(((y - 330) / g) % 4 ? 0.1 : 0.26); c.beginPath(); c.moveTo(60, y); c.lineTo(TW - 60, y); c.stroke(); }
    c.strokeStyle = mark(0.6); c.lineWidth = 1.6;
    c.beginPath(); c.arc(TW / 2, 720, 180, 0, 7); c.stroke(); c.beginPath(); c.arc(TW / 2, 720, 60, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(TW / 2 - 220, 720); c.lineTo(TW / 2 + 220, 720); c.moveTo(TW / 2, 500); c.lineTo(TW / 2, 940); c.stroke();
    c.beginPath(); c.moveTo(120, 900); c.lineTo(480, 540); c.stroke();
    c.fillStyle = mark(0.6); c.font = '500 17px "Geist Mono Variable", monospace';
    c.fillText('75.0', TW - 104, 318); c.fillText('r 180', TW / 2 + 132, 596); c.fillText('seL4', TW / 2 - 22, 318);
  } },
  { id: 'orbit', name: 'Orbit', draw(c) {
    const cx = TW / 2, cy = 700; c.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) {
      c.save(); c.translate(cx, cy); c.rotate(-0.5 + i * 0.13); c.strokeStyle = mark(0.2 + i * 0.045);
      const rx = 60 + i * 24, ry = 150 + i * 30; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.stroke();
      const a = i * 1.7; c.fillStyle = mark(0.7); c.beginPath(); c.arc(Math.cos(a) * rx, Math.sin(a) * ry, 4.5, 0, 7); c.fill(); c.restore();
    } } },
];
export function wordmark(c) { c.fillStyle = mark(0.42); c.font = '500 30px "Space Grotesk Variable", sans-serif'; c.textAlign = 'center'; c.letterSpacing = '-1px'; c.fillText('violet', TW / 2, 1222); c.textAlign = 'left'; }
export function drawDesign(d) {
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d');
  c.fillStyle = PLATE; c.fillRect(0, 0, TW, TH); c.save(); c.translate(0, 70); d.draw(c); c.restore(); wordmark(c);
  return cv;
}

// The studio: soft boxes that exist only in the reflections.
export function studio(renderer) {
  const st = new THREE.Scene(), lamp = (w, h, i, x, y, z, tint = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint[0] * i, tint[1] * i, tint[2] * i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
  lamp(34, 12, 5, 0, 24, 6); lamp(3.2, 30, 9, -20, 2, 8); lamp(2.2, 26, 12, 18, 0, -10, [0.9, 0.95, 1]); lamp(12, 2.4, 3, 5, -18, 8, [1, 0.93, 0.85]); lamp(50, 50, 0.16, 0, 0, -30); lamp(8, 8, 2.2, 0, 4, 30);
  const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(st, 0.035).texture; pm.dispose(); return tex;
}

// The outside. Returns the group and what a scene needs to reach: the two pictures (screen, back), the materials that
// are the shell (so a scene can turn them to glass), and the shell's geometry.
export function buildPhone({ anisotropy = 8 } = {}) {
  const group = new THREE.Group(), solid = [], shell = [];
  const std = (o, Cls = THREE.MeshStandardMaterial, list = solid) => { const m = new Cls({ transparent: true, ...o }); list.push(m); return m; };
  const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };
  const bodyG = new THREE.ExtrudeGeometry(rr(FW, FH, R - B), { depth: D - 2 * B, bevelEnabled: true, bevelThickness: B, bevelSize: B, bevelSegments: 10, curveSegments: 28 });
  bodyG.translate(0, 0, -(D - 2 * B) / 2);
  const body = mesh(bodyG, std({ color: 0x1b1b1e, metalness: 0.7, roughness: 0.34 }, THREE.MeshStandardMaterial, shell));
  const glass = mesh(flat(FW, FH, R - B), std({ color: 0x030304, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }, THREE.MeshPhysicalMaterial), false); glass.position.z = D / 2 + 0.002;

  // the screen: one picture, drawn by whoever owns the scene
  const scv = document.createElement('canvas'); scv.width = 720; scv.height = 1600; const sc = scv.getContext('2d'); sc.fillStyle = '#0b0b0b'; sc.fillRect(0, 0, 720, 1600);
  const screenTex = new THREE.CanvasTexture(scv); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = anisotropy;
  const scrM = new THREE.MeshBasicMaterial({ map: screenTex, color: 0xe4e4e4, toneMapped: false, transparent: true });
  const scr = new THREE.Mesh(flat(SW, SH, 0.62), scrM); scr.position.set(0, SY, D / 2 + 0.005);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), new THREE.MeshBasicMaterial({ color: 0x020202, transparent: true })); hole.position.set(0, SY + SH / 2 - 0.42, D / 2 + 0.008);
  const ear = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.045), new THREE.MeshBasicMaterial({ color: 0x141416, transparent: true })); ear.position.set(0, FH / 2 - 0.09, D / 2 + 0.004);
  group.add(scr, hole, ear);

  // the back, with its drawing
  const work = document.createElement('canvas'); work.width = TW; work.height = TH; const wc = work.getContext('2d'); wc.fillStyle = PLATE; wc.fillRect(0, 0, TW, TH);
  const backTex = new THREE.CanvasTexture(work); backTex.colorSpace = THREE.SRGBColorSpace; backTex.anisotropy = anisotropy;
  const back = mesh(flat(FW, FH, R - B), std({ color: 0xffffff, map: backTex, metalness: 0.12, roughness: 0.72 }, THREE.MeshStandardMaterial, shell), false); back.rotation.y = Math.PI; back.position.z = -D / 2 - 0.002;
  const islG = new THREE.ExtrudeGeometry(rr(2.3, 4.1, 0.92), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.22, bevelSegments: 8, curveSegments: 20 });
  const island = mesh(islG, std({ color: 0x19191b, metalness: 0.15, roughness: 0.68 }, THREE.MeshStandardMaterial, shell)); island.rotation.y = Math.PI; island.position.set(IX, IY, -D / 2);
  const lensM = std({ color: 0x030304, metalness: 0.2, roughness: 0.04, clearcoat: 1 }, THREE.MeshPhysicalMaterial, shell), rimM = std({ color: 0x77777c, metalness: 1, roughness: 0.28 });
  for (const dy of [RY, -RY]) {
    const lens = mesh(new THREE.CylinderGeometry(RING, RING, 0.08, 44), lensM); lens.rotation.x = Math.PI / 2; lens.position.set(IX, IY + dy, -D / 2 - 0.14);
    const rim = mesh(new THREE.TorusGeometry(RING + 0.02, 0.04, 10, 52), rimM); rim.position.set(IX, IY + dy, -D / 2 - 0.185);
  }
  const lamp = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 28), std({ color: 0xded8c8, metalness: 0, roughness: 0.45 }, THREE.MeshStandardMaterial, shell), false); lamp.rotation.x = Math.PI / 2; lamp.position.set(IX, IY - RY, -D / 2 - 0.19);
  const eye = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 28), std({ color: 0x0c0c10, metalness: 0.6, roughness: 0.15 }, THREE.MeshStandardMaterial, shell), false); eye.rotation.x = Math.PI / 2; eye.position.set(IX, IY + RY, -D / 2 - 0.185);
  const dark = std({ color: 0x030303, metalness: 0, roughness: 0.9 }), keyM = std({ color: 0x222226, metalness: 0.7, roughness: 0.3 });
  const usb = mesh(new THREE.BoxGeometry(0.86, 0.08, 0.27), dark, false); usb.position.set(0, -H / 2 + 0.03, 0);
  const vol = mesh(new THREE.BoxGeometry(0.1, 2.1, 0.26), keyM); vol.position.set(W / 2 + 0.01, 3.4, 0);
  const pow = mesh(new THREE.BoxGeometry(0.07, 1.25, 0.3), keyM); pow.position.set(W / 2, 1.0, 0);
  for (let i = 0; i < 5; i++) { const h = mesh(new THREE.BoxGeometry(0.11, 0.08, 0.11), dark, false); h.position.set(1.5 + i * 0.24, -H / 2 + 0.035, 0); }

  return { group, solid, shell, bodyG, islG, parts: { body, glass, back, island, scr, hole, ear },
    screen: { canvas: scv, ctx: sc, tex: screenTex, mat: scrM }, back: { canvas: work, ctx: wc, tex: backTex, touch() { backTex.needsUpdate = true; } } };
}
