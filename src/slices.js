// The opening: a scanner's picture travelling down through a real head, cut by cut, and then (as if the handset stood
// right behind it) going on into the handset's processor: the brain's own shapes give way, place by place, to the
// chip's, with no fade of one whole picture into another and no change of size. The picture lies on the processor
// itself, at the processor's size, so that when the eye pulls back it is the chip on the board of the handset.
//   level: where the cut is in the head (0 the crown … 1 the eyes and the cerebellum);
//   melt:  how far the head has become the chip (0 … 1);
//   chip:  where the cut is in the chip (0 its floor plan … 3 the grid of solder balls the handset's own scan shows).
// The head is a real MRI study (the "MRbrain" set of the Stanford volume data archive, public domain, source:
// University of North Carolina), re-cut across and enlarged by tools/headatlas.py into 64 tiles on one sheet.
// It is written into the scan's picture as a plain image (fourth channel), with what is active in the second, so it
// takes the palette and the accent like everything else on the stage.
import * as THREE from 'three';
import { rand } from './model.js';

export const SIDE = 2.08;                    // the picture's side on the handset, in its measures (the chip in it is 1.25)
const LEVELS = 64, HG = 8, CHIP = 0.6;       // the chip's square is this part of the picture's side
const SV = 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const SF = `precision highp float; uniform sampler2D tHead, tChip; uniform float uLevel, uMelt, uChip, uAmt, uT, uReady; varying vec2 vP;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .55 + vn(p * 2.1 + 7.3) * .3 + vn(p * 4.3 + 1.7) * .15; }
float tile(sampler2D t, vec2 uv, float k, float g){ if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.; vec2 q = (vec2(mod(k, g), floor(k / g)) + clamp(uv, .003, .997)) / g; return texture2D(t, vec2(q.x, 1. - q.y)).r; }
float head1(vec2 uv){ float l = clamp(uLevel, 0., ${(LEVELS - 1).toFixed(1)}), k = floor(l); return mix(tile(tHead, uv, k, ${HG.toFixed(1)}), tile(tHead, uv, min(k + 1., ${(LEVELS - 1).toFixed(1)}), ${HG.toFixed(1)}), l - k); }
// the head's picture, drawn a little crisper than the sheet holds it, with the fine noise a scanner's picture has
float head(vec2 uv){ float c = head1(uv), e = .0034, n = (head1(uv + vec2(e, 0.)) + head1(uv - vec2(e, 0.)) + head1(uv + vec2(0., e)) + head1(uv - vec2(0., e))) * .25; c = max(0., c + (c - n) * 1.7);
  return c * (1. + (h21(floor(uv * 900.) + floor(uT * 12.)) - .5) * .09); }
float chip(vec2 uv){ float l = clamp(uChip, 0., 3.), k = floor(l); return mix(tile(tChip, uv, k, 2.), tile(tChip, uv, min(k + 1., 3.), 2.), smoothstep(.15, .85, l - k)); }
void main(){
  // p: -1 to 1 over the picture, the chip's (and the brain's) middle at 0; the brain's own half-sizes; the chip's
  vec2 p = vec2(-vP.x, vP.y) / ${(SIDE / 2).toFixed(3)}, hb = vec2(.56, .66); float hc = ${CHIP.toFixed(2)}, m = uMelt;
  // as it melts, the head's outline is drawn out toward the chip's square: its places are read through the map that lays a disc into a square
  vec2 u = p / mix(hb, vec2(hc), m), d = vec2(u.x * sqrt(max(0., 1. - u.y * u.y * .5)), u.y * sqrt(max(0., 1. - u.x * u.x * .5)));
  vec2 q = mix(u, d, m * (1. - smoothstep(1., 1.3, max(abs(u.x), abs(u.y))))) * hb, hu = vec2(.5 + q.x * .5, .615 - q.y * .5);         // where that is in the head's tile (its middle lies a little low in the tile)
  float out2 = 1. - smoothstep(.55, .92, m) * smoothstep(hc * .98, hc * 1.04, max(abs(p.x), abs(p.y)));   // as it ends, what of the head lies outside the chip goes
  float B = (1. - exp(-head(hu) * 5.4)) * out2;
  vec2 cu = vec2(.5 + p.x / hc * .5, .5 - p.y / hc * .5); float C = 1. - exp(-chip(cu) * 5.);
  // which is shown where: places change over one by one, those first where the two pictures are most alike, in an order that
  // also follows a slow grain, so there is neither a fade nor a wipe; the edge between them is a little liquid
  float o = fbm(p * 2.6 + 3.1) * .62 + abs(B - C) * .3 + length(u) * .1;
  float w = smoothstep(o - .05, o + .05, m * 1.32 - .12), fr = w * (1. - w) * 4.;
  vec2 fl = vec2(vn(p * 9. + uT * .2) - .5, vn(p * 9. + 31. - uT * .2) - .5) * .018 * fr;
  if (fr > .01) { B = (1. - exp(-head(hu + fl) * 5.4)) * out2; C = (1. - exp(-chip(cu + fl) * 5.)); }
  float I = mix(B, C, w);
  I *= mix(1., .82 + .36 * vn(p * 5. + uT * .6), fr * .6);
  // what is active in it: in the head, slow places in the tissue; in the chip, its core
  float tis = smoothstep(.22, .5, B) * smoothstep(.62, .12, length(u * vec2(1., .92) - vec2(0., .06)));
  vec2 sy = vec2(abs(u.x), u.y);                                                 // both halves of the brain light alike
  float actB = smoothstep(.5, .7, vn(sy * 3.1 + vec2(uT * .07, uLevel * .16)) * .62 + vn(sy * 6.4 - vec2(0., uT * .09)) * .38) * tis * smoothstep(.04, .14, abs(u.x));
  vec2 k = abs(cu - vec2(.4257)); float actC = smoothstep(.083, .079, max(k.x, k.y)) * (.6 + .4 * sin(uT * 1.6)) * C * (1. - smoothstep(1.2, 2.2, uChip));   // one of its cores: where the kernel runs
  float act = mix(actB, actC * .9, w);
  // inside the head nothing is quite empty: what lies behind the picture does not show through its dark places
  float sil = 1.; for (int j = 0; j < 3; j++) { float a2 = float(j) * 1.047 + .3; vec2 o2 = vec2(cos(a2), sin(a2)) * .04; sil = min(sil, max(head1(hu + o2), head1(hu - o2))); } I = max(I, smoothstep(.05, .16, sil) * .1 * (1. - w));
  gl_FragColor = vec4(0., I * act * .42 * uAmt * uReady, 0., I * uAmt * uReady); }`;

// The chip, drawn: four cuts through it on one sheet. 0 its floor plan (cores, memories, seas of logic, the ring of pads),
// 1 its wiring, 2 the fan of traces out to the package, 3 the package's grid of solder balls.
function chipSheet() {
  const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N * 2; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, N * 2, N * 2);
  const g = (v, a = 1) => `rgba(${v},${v},${v},${a})`, r = rand(680);
  const layer = (i, draw) => { c.save(); c.translate((i % 2) * N, Math.floor(i / 2) * N); c.beginPath(); c.rect(0, 0, N, N); c.clip(); draw(); c.restore(); };
  const rr = (x, y, w, h, rad) => { c.beginPath(); c.roundRect(x, y, w, h, rad); };
  const pack = () => { c.strokeStyle = g(150); c.lineWidth = 3; rr(10, 10, N - 20, N - 20, 34); c.stroke(); c.strokeStyle = g(70); c.lineWidth = 1.5; rr(26, 26, N - 52, N - 52, 24); c.stroke(); };
  const D0 = 150, D1 = N - 150, DW = D1 - D0;                                   // the die inside its package
  // the die's blocks: [x, y, w, h, kind] in the die's own tenths
  const BLK = [[0.3, 0.3, 2.3, 2.3, 'core'], [2.8, 0.3, 2.3, 2.3, 'core'], [0.3, 2.8, 2.3, 2.3, 'core'], [2.8, 2.8, 2.3, 2.3, 'core'], [5.4, 0.3, 1.15, 1.15, 'small'], [6.7, 0.3, 1.15, 1.15, 'small'], [5.4, 1.6, 1.15, 1.15, 'small'], [6.7, 1.6, 1.15, 1.15, 'small'],
    [8.1, 0.3, 1.6, 2.45, 'mem'], [5.4, 3.0, 4.3, 2.1, 'gpu'], [0.3, 5.4, 3.0, 1.9, 'mem'], [3.5, 5.4, 2.6, 1.9, 'sea'], [6.3, 5.4, 3.4, 1.9, 'mem'], [0.3, 7.6, 2.2, 2.1, 'rf'], [2.7, 7.6, 3.6, 2.1, 'sea'], [6.5, 7.6, 1.5, 2.1, 'mem'], [8.2, 7.6, 1.5, 2.1, 'rf']];
  const B = BLK.map(([x, y, w, h, kind]) => [D0 + x * DW / 10, D0 + y * DW / 10, w * DW / 10, h * DW / 10, kind]);
  layer(0, () => { pack(); c.fillStyle = g(26); c.fillRect(D0 - 22, D0 - 22, DW + 44, DW + 44); c.strokeStyle = g(120); c.lineWidth = 2; c.strokeRect(D0 - 22, D0 - 22, DW + 44, DW + 44);
    for (let i = 0; i < 46; i++) for (const s of [0, 1, 2, 3]) { const t = D0 - 14 + i * (DW + 28) / 45, a = s === 0 ? [t - 4, D0 - 18] : s === 1 ? [t - 4, D1 + 9] : s === 2 ? [D0 - 18, t - 4] : [D1 + 9, t - 4]; c.fillStyle = g(150); c.fillRect(a[0], a[1], 8, 8); }
    for (const [x, y, w, h, kind] of B) {
      c.fillStyle = g(kind === 'core' ? 74 : kind === 'small' ? 62 : kind === 'gpu' ? 56 : kind === 'mem' ? 46 : kind === 'rf' ? 40 : 34); c.fillRect(x, y, w, h); c.strokeStyle = g(132); c.lineWidth = 1.5; c.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
      if (kind === 'mem') { c.fillStyle = g(120, 0.5); for (let yy = y + 8; yy < y + h - 6; yy += 5) c.fillRect(x + 8, yy, w - 16, 2); c.fillStyle = g(0, 0.5); for (let xx = x + 8 + (w - 16) / 4; xx < x + w - 10; xx += (w - 16) / 4) c.fillRect(xx - 2, y + 6, 4, h - 12); }
      else if (kind === 'sea' || kind === 'gpu') { for (let k2 = 0; k2 < w * h / 26; k2++) { const v = 60 + r() * 120; c.fillStyle = g(v | 0, 0.55); c.fillRect(x + 5 + r() * (w - 14), y + 5 + r() * (h - 12), 2 + r() * 7, 2); } if (kind === 'gpu') { c.strokeStyle = g(110, 0.7); c.lineWidth = 1; for (let k2 = 1; k2 < 4; k2++) { c.beginPath(); c.moveTo(x + k2 * w / 4, y + 4); c.lineTo(x + k2 * w / 4, y + h - 4); c.stroke(); } } }
      else if (kind === 'rf') { c.strokeStyle = g(150, 0.8); c.lineWidth = 2; for (let k2 = 0; k2 < 2; k2++) for (let q = 0; q < 4; q++) { const s = 16 + q * 9, cx = x + w * (0.3 + k2 * 0.4), cy = y + h * 0.36; c.strokeRect(cx - s, cy - s, 2 * s, 2 * s); } c.fillStyle = g(110, 0.5); for (let yy = y + h * 0.72; yy < y + h - 8; yy += 6) c.fillRect(x + 8, yy, w - 16, 2); }
      else { const pad = kind === 'core' ? 14 : 8; c.strokeStyle = g(150, 0.7); c.lineWidth = 1.2; c.strokeRect(x + pad, y + pad, w - 2 * pad, h - 2 * pad); c.fillStyle = g(150, 0.45); for (let yy = y + pad + 6; yy < y + h - pad - 4; yy += kind === 'core' ? 7 : 5) c.fillRect(x + pad + 6, yy, (w - 2 * pad - 12) * (0.4 + r() * 0.6), 2);
        c.fillStyle = g(96); c.fillRect(x + w * 0.56, y + h * 0.56, w * 0.3, h * 0.3); c.fillStyle = g(0, 0.4); for (let yy = y + h * 0.58; yy < y + h * 0.85; yy += 4) c.fillRect(x + w * 0.57, yy, w * 0.28, 1.5); } } });
  layer(1, () => { pack(); c.fillStyle = g(18); c.fillRect(D0 - 22, D0 - 22, DW + 44, DW + 44); c.lineCap = 'butt';
    for (const [x, y, w, h] of B) { c.strokeStyle = g(80, 0.9); c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
    for (let i = 0; i < 520; i++) { const a = B[Math.floor(r() * B.length)], b = B[Math.floor(r() * B.length)]; if (a === b) continue; const x0 = a[0] + r() * a[2], y0 = a[1] + r() * a[3], x1 = b[0] + r() * b[2], y1 = b[1] + r() * b[3], s = Math.round(x0 / 6) * 6, t = Math.round(y1 / 6) * 6;
      c.strokeStyle = g(90 + (r() * 110 | 0), 0.55); c.lineWidth = r() < 0.12 ? 2.4 : 1.1; c.beginPath(); c.moveTo(s, Math.round(y0 / 6) * 6); c.lineTo(s, t); c.lineTo(Math.round(x1 / 6) * 6, t); c.stroke(); c.fillStyle = g(210, 0.8); c.fillRect(s - 2, t - 2, 4, 4); }
    c.strokeStyle = g(120, 0.5); c.lineWidth = 3; for (let i = 0; i <= 10; i++) { const t = D0 + i * DW / 10; c.beginPath(); c.moveTo(t, D0); c.lineTo(t, D1); c.moveTo(D0, t); c.lineTo(D1, t); c.stroke(); } });
  const BALLS = 21, bp = (N - 96) / (BALLS - 1), ball = (i, j) => [48 + i * bp, 48 + j * bp], hole = (i, j) => Math.abs(i - 10) < 4 && Math.abs(j - 10) < 4;
  layer(2, () => { pack(); c.fillStyle = g(14); c.fillRect(D0 - 22, D0 - 22, DW + 44, DW + 44); c.strokeStyle = g(96); c.lineWidth = 1.5; c.strokeRect(D0 - 22, D0 - 22, DW + 44, DW + 44);
    for (let i = 0; i < BALLS; i++) for (let j = 0; j < BALLS; j++) { if (hole(i, j) && (i + j) % 2) continue; const [x, y] = ball(i, j), dx = x - N / 2, dy = y - N / 2, ax = Math.abs(dx) > Math.abs(dy), e = ax ? [Math.sign(dx) * (DW / 2 + 14), Math.max(-DW / 2, Math.min(DW / 2, dy * 0.82))] : [Math.max(-DW / 2, Math.min(DW / 2, dx * 0.82)), Math.sign(dy) * (DW / 2 + 14)];
      c.strokeStyle = g(120 + (r() * 80 | 0), 0.6); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); const mx = ax ? N / 2 + e[0] + Math.sign(dx) * 26 : x, my = ax ? y : N / 2 + e[1] + Math.sign(dy) * 26; c.lineTo(mx, my); c.lineTo(N / 2 + e[0] * 0.6, N / 2 + e[1] * 0.6); c.stroke(); c.fillStyle = g(200, 0.8); c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } });
  layer(3, () => { pack(); for (let i = 0; i < BALLS; i++) for (let j = 0; j < BALLS; j++) { const [x, y] = ball(i, j), h = hole(i, j); if (h && (i + j) % 2) continue; const gr = c.createRadialGradient(x - 3, y - 3, 1, x, y, h ? 10 : 15); gr.addColorStop(0, g(255)); gr.addColorStop(0.55, g(170)); gr.addColorStop(1, g(40)); c.fillStyle = gr; c.beginPath(); c.arc(x, y, h ? 10 : 15, 0, 7); c.fill(); }
    c.strokeStyle = g(90); c.lineWidth = 1.5; c.strokeRect(D0 + 60, D0 + 60, DW - 120, DW - 120); for (let i = 0; i < 9; i++) for (const s of [0, 1]) { c.fillStyle = g(140); c.fillRect(120 + i * 96, s ? N - 34 : 24, 26, 10); } });
  const t = new THREE.CanvasTexture(cv); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; return t;
}

export function createSlices(preload = true) {
  const U = { tHead: { value: null }, tChip: { value: null }, uLevel: { value: 20 }, uMelt: { value: 0 }, uChip: { value: 0 }, uAmt: { value: 0 }, uT: { value: 0 }, uReady: { value: 0 } };
  const load = () => {
    if (U.tHead.value) return;
    const head = new THREE.TextureLoader().load('/scan/head.jpg', () => { U.uReady.value = 1; });
    head.generateMipmaps = false;
    head.minFilter = head.magFilter = THREE.LinearFilter;
    head.colorSpace = THREE.NoColorSpace;
    U.tHead.value = head;
    U.tChip.value = chipSheet();
  };
  if (preload) load();
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SV, fragmentShader: SF, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  const group = new THREE.Mesh(new THREE.PlaneGeometry(SIDE, SIDE), m); group.layers.set(1); group.visible = false;
  // level 0 … 1 through the head; when the page is at rest the cut drifts a little by itself, so the picture is alive
  return { group, get ready() { return U.uReady.value > 0; }, set({ level, melt, chip, amt, t, still }) {
    group.visible = amt > 0.004; if (!group.visible) return;
    load();
    U.uLevel.value = (level + (still ? 0 : 0.016 * Math.sin(t * 0.5) * (1 - melt))) * (LEVELS - 1); U.uMelt.value = melt; U.uChip.value = chip; U.uAmt.value = amt; U.uT.value = t;
  } };
}
