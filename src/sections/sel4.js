// The kernel's size. Ours, printed at fifty lines a page, is a booklet two centimetres thick; the kernel under other
// phones, printed the same way, is a stack of paper sixty metres high. Both are drawn in line (see drawings.js): a line
// of code is a stroke, paper is drawn by its edges, and what is proven is in the accent.
//   a  pull back: a pinned view. It opens on the top page of our booklet and follows the scroll back and up the stack.
//   b  the plate: one wide box; our booklet near at the left, the same booklet at the foot of the stack at the right.
//   c  to one scale, flat: hairlines on a 2D canvas; one square of ours beside 3,000 of theirs, and ours magnified.
import './sel4.css';
import { KERNEL } from '../content.js';
import { $, $$, clamp, smooth, still, css, frame, seen } from '../kit.js';

const O = KERNEL.ours, T = KERNEL.theirs, fmt = (n) => Math.round(n).toLocaleString('en-US');
// words of this section's own (small print)
const W = {
  ours: 'printed at 50 lines a page: 200 pages, a booklet 2 cm thick', theirs: 'printed the same way: 600,000 pages, a stack of paper 60 metres high',
  tag: 'ours, 2 cm', cut: 'on to 60 m', near: 'our booklet', far: 'the same booklet, beside the other kernel', mag: 'ours, magnified', cells: '3,000 squares the size of ours',
};
const head = () => `<div class="sec-head keyed"><h2>${KERNEL.head}</h2><div class="layouts" data-layouts="sel4"></div><p class="body">${KERNEL.body}</p></div>`;
const fig = (k, cls = '') => { const K = KERNEL[k]; return `<div class="sel4-fig sel4-${k} ${cls}"><p class="sel4-n">${K.label}</p><p class="sel4-what">${K.what}</p><p class="sel4-note">${K.note}</p>
  <p class="print sel4-fact">${W[k]}</p><p class="print sel4-proven">proven <b>${k === 'ours' ? O.label : '0'}</b></p></div>`; };

// ── the measures of the drawing, in centimetres: an A4 page, fifty lines on it, a booklet of 200 pages, a stack of 600,000
const PI = Math.PI, HW = 10.5, HD = 14.85, THICK = 2, TALL = 6000, LINES = 50, PAGES = 200;
const X0 = -HW + 3.9, CW = 0.205, Z0 = -HD + 2.4, LP = (2 * HD - 4.8) / LINES;      // where the code begins on a page, a character's width, the first line, the lines' pitch
const TH0 = (28 * PI) / 180, RV = [Math.cos(TH0), 0, -Math.sin(TH0)], CV = [Math.sin(TH0), 0, Math.cos(TH0)];   // the side the stack is seen from: to the right in the picture, towards the eye
const PSI = TH0 - 0.2, BK = [-27 * RV[0] + 32 * CV[0], 0, -27 * RV[2] + 32 * CV[2]];                            // how our booklet lies at the stack's foot, and where
const bk = (x, z) => [BK[0] + x * Math.cos(PSI) + z * Math.sin(PSI), BK[2] - x * Math.sin(PSI) + z * Math.cos(PSI)];   // a place on the booklet, on the ground
// page edges are drawn at every scale: every second edge, every fourth, every eighth… each edge belongs to the coarsest of
// these pitches it falls on, and a pitch too fine to be told apart on the screen fades into the paper's tone
const levelOf = (k) => { let l = 0; while (l < 19 && !(k & 1)) { k >>= 1; l++; } return l; };

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// a page of code as it looks from too far to read: fifty lines, each a row of words (from column, to column), indented as code is
function codePage(seed, n = LINES) {
  const R = rng(seed * 7919 + 101), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), lines = [];
  const words = (col, k, lo, hi, max = 72) => { const t = []; for (let i = 0; i < k && col < max - 2; i++) { const w = Math.min(ri(lo, hi), max - col); t.push([col, col + w]); col += w + 1; } return t; };
  let ind = seed % 3 ? 1 + (seed % 2) : 0;
  while (lines.length < n) {
    const c = ind * 4, x = R();
    if (ind === 0) { if (R() < 0.75) lines.push(words(0, ri(5, 10), 2, 7, 66)); const s = words(0, ri(3, 5), 4, 11, 58), e = s[s.length - 1][1]; s.push([e + 1, e + 2]); lines.push(s); ind = 1; }
    else if (x < 0.14) { ind--; lines.push([[ind * 4, ind * 4 + 1]]); }                                                        // a block closes
    else if (x < 0.3 && ind < 4) { const s = [[c, c + ri(2, 5)], ...words(c + 6, ri(1, 3), 3, 12, 60)], e = s[s.length - 1][1]; s.push([e + 1, e + 2]); lines.push(s); ind++; }   // a block opens
    else if (x < 0.4) lines.push(words(c, ri(3, 8), 2, 8, 70));                                                                // a comment
    else if (x < 0.52) lines.push([[c, c + 6], ...words(c + 7, ri(1, 2), 2, 9)]);                                              // return …
    else if (x < 0.74) lines.push([[c, c + ri(8, 26)]]);                                                                       // a call
    else lines.push(words(c, ri(3, 6), 1, 10, 64));                                                                            // an assignment
  }
  return lines.slice(0, n);
}

// ── the drawing: our booklet and the stack, in one scene. Everything fine is merged: one object per class of line.
function world(tools, inkC, hotC) {
  const { THREE, pen, Sheet } = tools, own = [], keep = (x) => { own.push(x); return x; };
  const scene = new THREE.Scene(), res = { value: new THREE.Vector2(1, 1) }, blur = { value: 1 };
  const geo = (attrs) => { const g = keep(new THREE.BufferGeometry()); for (const [n, a, k] of attrs) g.setAttribute(n, new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), k)); return g; };
  const shader = (o) => keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o }));
  const END = '\n#include <colorspace_fragment>\n}';
  // a pen of one colour, and paper's tone on a face
  const flat = (color, opacity, side = THREE.FrontSide) => shader({ side, uniforms: { uColor: { value: color }, uOpacity: { value: opacity } },
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform vec3 uColor; uniform float uOpacity; void main() { gl_FragColor = vec4(uColor, uOpacity);${END}` });
  // how far apart on the screen two lines one pitch apart are, at this place
  const APART = `float apart(vec4 mv, vec4 c0, vec3 step) { vec4 c1 = projectionMatrix * (mv + vec4(mat3(modelViewMatrix) * step, 0.0)); return length((c1.xy / c1.w - c0.xy / c0.w) * 0.5 * uRes); }`;

  // page edges: every line knows its pitch, and is drawn as strongly as it can be told from its neighbours
  const edgeM = shader({ uniforms: { uRes: res, uBlur: blur, uColor: { value: inkC }, uOpacity: { value: 0.4 }, uLo: { value: 1.1 }, uHi: { value: 3.8 } },
    vertexShader: `attribute float aPitch; attribute float aA; uniform vec2 uRes; uniform float uLo, uHi, uBlur; varying float vA; ${APART}
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vA = aA * smoothstep(uLo, uHi, apart(mv, gl_Position, vec3(0.0, aPitch, 0.0)) / uBlur); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vA; void main() { gl_FragColor = vec4(uColor, uOpacity * vA);${END}` });
  function edges(ranges, jit, seed, put) {
    const R = rng(seed), P = [], A = [], Q = [];
    for (const [k0, k1, lv] of ranges) for (let st = 1 << lv, k = Math.ceil(k0 / st) * st; k < k1; k += st) { if (!k) continue; const q = 0.01 * (1 << levelOf(k)), a = 0.5 + 0.5 * R();
      for (const s of put(k * 0.01, (R() - 0.5) * 2 * jit, (R() - 0.5) * 2 * jit)) { P.push(...s); A.push(a, a); Q.push(q, q); } }
    const o = new THREE.LineSegments(geo([['position', P, 3], ['aA', A, 1], ['aPitch', Q, 1]]), edgeM); o.renderOrder = 7; o.frustumCulled = false; return o;
  }
  const tones = [], tone = (quads, k) => { const P = []; for (const [a, b, c, d] of quads) P.push(...a, ...b, ...c, ...a, ...c, ...d); const m = new THREE.Mesh(geo([['position', P, 3]]), flat(inkC, 0.1 * k, THREE.DoubleSide)); m.renderOrder = 6; m.frustumCulled = false; tones.push([m.material, k]); return m; };

  // code: every word of every line is a stroke; a stroke knows where it comes in the reading, and is in the accent once the proof has passed it
  const codeM = (axis, inkA) => shader({ uniforms: { uRes: res, uInk: { value: inkC }, uHot: { value: hotC }, uInkA: { value: inkA }, uCursor: { value: -1 }, uFade: { value: 1 }, uAxis: { value: new THREE.Vector3(...axis) } },
    vertexShader: `attribute float aSeq; attribute float aKind; uniform vec2 uRes; uniform vec3 uAxis; varying float vSeq, vKind, vL; ${APART}
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vL = smoothstep(0.7, 2.2, apart(mv, gl_Position, uAxis)); vSeq = aSeq; vKind = aKind; }`,
    fragmentShader: `uniform vec3 uInk, uHot; uniform float uInkA, uCursor, uFade; varying float vSeq, vKind, vL;
      void main() { float pr = step(vSeq, uCursor); gl_FragColor = vec4(mix(uInk, uHot, pr), mix(mix(uInkA, 1.0, pr), pr, vKind) * vL * uFade);${END}` });
  // when the lines of a page are too near each other to be told apart, the page takes their tone
  const pageM = (color, opacity) => shader({ side: THREE.DoubleSide, uniforms: { uColor: { value: color }, uOpacity: { value: opacity } },
    vertexShader: 'varying float vZ; void main() { vZ = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vZ; void main() { float px = ${LP.toFixed(4)} / max(length(vec2(dFdx(vZ), dFdy(vZ))), 1e-6); gl_FragColor = vec4(uColor, uOpacity * (1.0 - smoothstep(0.7, 2.2, px)));${END}` });
  const CAP = LINES * 22 + 8;
  function page(mat, fill) {
    const g = geo([['position', new Float32Array(CAP * 6), 3], ['aSeq', new Float32Array(CAP * 2), 1], ['aKind', new Float32Array(CAP * 2), 1]]), o = new THREE.LineSegments(g, mat); o.renderOrder = 8; o.frustumCulled = false;
    const P = g.attributes.position.array, S = g.attributes.aSeq.array, K = g.attributes.aKind.array, grp = new THREE.Group(); grp.add(o);
    const f = new THREE.Mesh(geo([['position', [-HW, 0, -HD, -HW, 0, HD, HW, 0, HD, -HW, 0, -HD, HW, 0, HD, HW, 0, -HD], 3]]), fill); f.renderOrder = 6; f.position.y = 0.002; grp.add(f);
    return { group: grp, mat, set(no) {
      let n = 0; const seg = (x0, z0, x1, z1, s0, s1, kind = 0) => { if (n >= CAP) return; P.set([x0, 0.004, z0, x1, 0.004, z1], n * 6); S.set([s0, s1], n * 2); K.set([kind, kind], n * 2); n++; };
      const lines = codePage(no + 1), first = no * LINES + 1;
      seg(X0, -HD + 1.25, X0 + (9 + (no % 7)) * CW, -HD + 1.25, 1e6, 1e6); seg(8.57 - String(no + 1).length * CW, HD - 1.2, 8.57, HD - 1.2, 1e6, 1e6);          // the file's name over the page, the page's number under it
      lines.forEach((ws, i) => { const z = Z0 + (i + 0.5) * LP, d = String(first + i).length; seg(-HW + 3.3 - d * CW, z, -HW + 3.3, z, i, i);                    // the line's number
        for (const [a, b] of ws) seg(X0 + a * CW, z, X0 + b * CW, z, i + 0.06 + 0.9 * (a / 72), i + 0.06 + 0.9 * (b / 72));
        seg(9.22, z - 0.03, 9.35, z + 0.12, i + 1, i + 1, 1); seg(9.35, z + 0.12, 9.68, z - 0.2, i + 1, i + 1, 1); });                                           // the mark at the right, when it is proven
      g.setDrawRange(0, n * 2); for (const k of ['position', 'aSeq', 'aKind']) g.attributes[k].needsUpdate = true; } };
  }

  // ── the stack: its outline by the sheet (heavier, with its hidden lines removed), its page edges on the two faces that are seen, the top page
  const far = new THREE.Group(), near = new THREE.Group(); scene.add(far, near);
  const S = new Sheet(pen); S.add(new THREE.BoxGeometry(2 * HW, TALL, 2 * HD), { at: [0, TALL / 2, 0], as: 'hull' }); S.done(); far.add(S.group);
  far.add(edges([[1, 8000, 0], [8000, 40000, 2], [40000, 150000, 4], [150000, TALL * 100, 5]], 0.11, 7, (y, j1, j2) => [[-HW + j1, y, HD, HW + j1, y, HD], [HW, y, HD + j2, HW, y, -HD + j2]]));
  far.add(tone([[[-HW, 0, HD], [HW, 0, HD], [HW, TALL, HD], [-HW, TALL, HD]]], 1), tone([[[HW, 0, HD], [HW, 0, -HD], [HW, TALL, -HD], [HW, TALL, HD]]], 0.5));
  const top = page(codeM([0, 0, LP], 0.5), pageM(inkC, 0.12)); top.group.position.y = TALL; top.set(3); far.add(top.group);
  // the rule beside it: a line a little off its right edge, a tick every metre, a longer one every ten
  { const P = [], Kk = [], x = HW, z = -HD, add = (y0, y1, o0, o1, gap, pitch) => { P.push(x, y0, z, x, y1, z); Kk.push(gap, o0, pitch, gap, o1, pitch); };
    add(0, TALL, 0, 0, 1, 0); for (let i = 0; i <= 60; i++) add(i * 100, i * 100, 0, i % 10 === 0 ? 13 : i % 5 === 0 ? 7 : 4, 1, i % 10 === 0 ? 0 : i % 5 === 0 ? 500 : 100);
    const m = shader({ uniforms: { uRes: res, uBlur: blur, uColor: { value: inkC }, uOpacity: { value: 0.62 }, uGap: { value: 14 }, uD: { value: 1 } },
      vertexShader: `attribute vec3 aK; uniform vec2 uRes; uniform float uGap, uD, uBlur; varying float vA; ${APART}
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vec4 c = projectionMatrix * mv; vA = aK.z > 0.0 ? smoothstep(5.0, 11.0, apart(mv, c, vec3(0.0, aK.z, 0.0)) / uD / (0.8 + 0.2 * uBlur)) : 1.0; c.x += aK.x * (uGap + aK.y) * uD * 2.0 / uRes.x * c.w; gl_Position = c; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vA; void main() { gl_FragColor = vec4(uColor, uOpacity * vA);${END}` });
    const o = new THREE.LineSegments(geo([['position', P, 3], ['aK', Kk, 3]]), m); o.renderOrder = 8; o.frustumCulled = false; far.add(o); far.userData.rule = m; far.userData.ruleObj = o; }
  // the ground under both: one line across, through the stack's foot
  const ground = new THREE.LineSegments(geo([['position', [-RV[0], 0, -RV[2], RV[0], 0, RV[2]], 3]]), flat(inkC, 0.3)); ground.renderOrder = 5.5; ground.visible = false; scene.add(ground);

  // ── our booklet: outlined in the accent by the sheet; its 200 page edges on the three sides that are cut; the top page, and the proof going down it
  const B = new Sheet(pen, [BK[0], 0, BK[2]], [0, PSI, 0]); B.add(new THREE.BoxGeometry(2 * HW, THICK, 2 * HD), { at: [0, THICK / 2, 0], as: 'hot' }); B.done(); near.add(B.group);
  B.group.traverse((o) => { if (o.material === pen.hotF) o.visible = false; });
  const w3 = (x, y, z) => { const [X, Z] = bk(x, z); return [X, y, Z]; };
  near.add(edges([[1, PAGES, 0]], 0.025, 11, (y, j1, j2) => [[...w3(-HW + j1, y, HD), ...w3(HW + j1, y, HD)], [...w3(HW, y, HD + j2), ...w3(HW, y, -HD + j2)], [...w3(-HW + j1, y, -HD), ...w3(HW + j1, y, -HD)]]));
  near.add(tone([[w3(-HW, 0, HD), w3(HW, 0, HD), w3(HW, THICK, HD), w3(-HW, THICK, HD)], [w3(-HW, 0, -HD), w3(HW, 0, -HD), w3(HW, THICK, -HD), w3(-HW, THICK, -HD)]], 1), tone([[w3(HW, 0, HD), w3(HW, 0, -HD), w3(HW, THICK, -HD), w3(HW, THICK, HD)]], 0.5));
  const ours = page(codeM([0, 0, LP], 0.52), pageM(hotC, 0.3)); ours.group.position.set(BK[0], THICK, BK[2]); ours.group.rotation.y = PSI; near.add(ours.group);
  // how it is bound: a strip down the left, a post near each end; and the mark that goes down the page
  { const P = [], x = -HW + 1.3; P.push(x, 0.004, -HD, x, 0.004, HD);
    for (const z of [-HD + 5.2, HD - 5.2]) { for (let i = 0; i < 20; i++) { const a = (i / 20) * PI * 2, b = ((i + 1) / 20) * PI * 2; P.push(-HW + 0.66 + Math.cos(a) * 0.27, 0.004, z + Math.sin(a) * 0.27, -HW + 0.66 + Math.cos(b) * 0.27, 0.004, z + Math.sin(b) * 0.27); } P.push(-HW + 0.5, 0.004, z, -HW + 0.82, 0.004, z); }
    const o = new THREE.LineSegments(geo([['position', P, 3]]), flat(hotC, 0.8)); o.renderOrder = 8; ours.group.add(o); }
  const mark = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.24, 0.24).rotateX(-PI / 2)), flat(hotC, 1, THREE.DoubleSide)); mark.renderOrder = 8; mark.position.set(-HW + 2.1, 0.006, Z0); ours.group.add(mark);

  // the proof: eleven lines a second down the page, then the next page
  const RATE = 11, IN = 0.4, RUN = LINES / RATE, HOLD = 0.9, OUT = 0.3, CYC = IN + RUN + HOLD + OUT; let no = -1, cursor = 0;
  function proof(t) {
    const n = still ? 0 : Math.floor(t / CYC) % PAGES, u = still ? IN + 31.4 / RATE : t % CYC; if (n !== no) { no = n; ours.set(n); }
    cursor = clamp((u - IN) * RATE, 0, LINES); const fade = u < IN ? smooth(u / IN) : 1 - smooth((u - IN - RUN - HOLD) / OUT);
    ours.mat.uniforms.uCursor.value = cursor; ours.mat.uniforms.uFade.value = fade; mark.position.z = Z0 + (Math.min(cursor, LINES - 1) + 0.5) * LP; mark.material.uniforms.uOpacity.value = fade * (1 - smooth((cursor - LINES + 0.6) / 0.6)) * smooth(cursor * 4 + 0.4);
    return { page: n + 1, cursor };
  }
  proof(0);
  // on a light ground a line weighs more than on a dark one
  const look = (light) => { edgeM.uniforms.uOpacity.value = light ? 0.5 : 0.4; for (const [m, k] of tones) m.uniforms.uOpacity.value = (light ? 0.075 : 0.1) * k; for (const pg of [top, ours]) pg.mat.uniforms.uInkA.value = light ? 0.66 : 0.52; };
  return { scene, far, near, ground, res, blur, edgeM, proof, look, rule: far.userData.rule, ruleObj: far.userData.ruleObj,
    dispose() { for (const x of own) x.dispose(); scene.traverse((o) => { if (o.geometry && !own.includes(o.geometry)) o.geometry.dispose(); }); } };
}

// a curve through points that never overshoots and comes to rest at both ends: one value of the eye's path
function path(xs, ys) {
  const n = xs.length, h = [], d = [], m = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return (x) => { let i = 0; while (i < n - 2 && x > xs[i + 1]) i++; const t = clamp((x - xs[i]) / h[i]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1]; };
}
// where the eye is: it looks at T from D away, PH above it and TH round it; T is seen at (sx, sy) from the middle of the view, in parts of its width and height
function aim(cam, view, THREE, q) {
  const cp = Math.cos(q.ph), D = q.D; cam.position.set(q.x + D * cp * Math.sin(q.th), q.y + D * Math.sin(q.ph), q.z + D * cp * Math.cos(q.th)); cam.up.set(0, 1, 0); cam.lookAt(q.x, q.y, q.z);
  cam.near = Math.max(0.5, D * 0.03); cam.far = Math.max(D * 30, cam.position.length() + 600);
  const w = view.w || 2, h = view.h || 1; cam.setViewOffset(w, h, -q.sx * w, -q.sy * h, w, h); cam.updateMatrixWorld();
}

// the drawing's two colours, read from the section (it may stand on another ground)
function pens2(tools, el) { const ink = new tools.THREE.Color(), hot = new tools.THREE.Color(), set = () => { ink.set(css('--ink', el) || '#f2f1ec'); hot.set(css('--accent', el) || '#ff6200'); }; set(); return { ink, hot, set }; }
const win = (s, a, b) => smooth((s - a) / (b - a));
const bkAt = (x, y, z) => { const [X, Z] = bk(x, z); return [X, y, Z]; };
const CORNERS = [[-HW, HD], [HW, HD], [HW, -HD], [-HW, -HD]];

// ── a: pull back
function pullBack(el, ctx) {
  el.classList.add('tall');
  el.innerHTML = `<div class="sel4-top">${head()}</div>
    <div class="view sel4-view">
      <canvas class="sel4-cv" role="img" aria-label="Our kernel, printed, is a booklet two centimetres thick. The kernel under other phones, printed the same way, is a stack of paper sixty metres high."></canvas>
      <div class="sel4-marks" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map((i) => `<span class="sel4-tick print">${i * 10} m</span>`).join('')}
        <p class="sel4-count print"><b>10,000</b> lines<i></i></p><p class="sel4-tag print"><i></i>${W.tag}</p><p class="sel4-page print">page <b>1</b> of 200</p></div>
      <div class="sel4-words">${fig('ours')}${fig('theirs')}</div>
    </div>
    <div class="sel4-room"></div>`;
  const cv = $('.sel4-cv', el), room = $('.sel4-room', el), ticks = $$('.sel4-tick', el), count = $('.sel4-count', el), countB = $('b', count), tag = $('.sel4-tag', el), pageEl = $('.sel4-page', el), pageB = $('b', pageEl), fo = $('.sel4-ours', el), ft = $('.sel4-theirs', el);
  let wd = null, pen2 = null, L = null;
  ctx.views.add(cv, (view, tools) => {
    const { THREE } = tools, camera = tools.cam(24, 0, 0, 100), v = new THREE.Vector3(); pen2 = pens2(tools, el);
    const at = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * cv.clientWidth, (0.5 - v.y * 0.5) * cv.clientHeight, v.z]; };
    // the eye's path, one curve: where on the scroll, what is looked at, from how far, from how high, from which side, and where in the view that stands
    const build = (narrow, aspect) => { const k = narrow ? 1 : Math.max(1, 1.45 / aspect), sx = 1 / 6, pc = bk(0.4, 0.6);
      const K = narrow ? [ // on a phone the words stand over the foot of the view, so what is looked at stands higher
        [0.00, pc[0], THICK, pc[1], 154, 1.03, PSI + 0.17, 0.03, -0.15],
        [0.16, -5, 5, 22, 400, 0.44, TH0 + 0.03, 0.06, -0.05],
        [0.30, 0, 70, 0, 860, 0.11, TH0 + 0.01, 0.13, 0.12],
        [0.44, 0, 1000, 0, 2300, 0.05, TH0, 0.13, 0.0],
        [0.71, 0, 4900, 0, 2300, 0.05, TH0, 0.13, 0.0],
        [0.84, 0, 5950, 0, 1150, 0.16, TH0 - 0.01, 0.13, -0.12],
        [1.00, 0, TALL, 0, 660, 1.33, TH0 - 0.04, 0.13, -0.355]]
        : [ // s    x      y      z      D        high  side        across  down
        [0.00, pc[0], THICK, pc[1], 93 * k, 1.03, PSI + 0.17, 0.172, 0.012],
        [0.16, -5, 5, 22, 215 * k, 0.44, TH0 + 0.03, sx * 0.94, 0.1],
        [0.30, 0, 70, 0, 800 * k, 0.11, TH0 + 0.01, sx, 0.22],
        [0.44, 0, 1000, 0, 2500 * k, 0.05, TH0, sx, 0.0],
        [0.71, 0, 4900, 0, 2500 * k, 0.05, TH0, sx, 0.0],
        [0.84, 0, 5950, 0, 1120 * k, 0.16, TH0 - 0.01, sx, -0.06],
        [1.00, 0, TALL, 0, 640 * k, 1.33, TH0 - 0.04, sx, -0.2]];
      const xs = K.map((r) => r[0]), f = [1, 2, 3, 4, 5, 6, 7, 8].map((j) => path(xs, K.map((r) => (j === 4 ? Math.log(r[j]) : r[j]))));
      return (s) => ({ x: f[0](s), y: f[1](s), z: f[2](s), D: Math.exp(f[3](s)), ph: f[4](s), th: f[5](s), sx: f[6](s), sy: f[7](s) }); };
    let pose = null, was = '', ps = -1, lastY = 0, lastD = 0, shownN = '', shownP = 0;
    return { scene: new THREE.Scene(), camera, drawing: true, tick() {}, lazy() {
      wd = world(tools, pen2.ink, pen2.hot); wd.look(L && !L.dark);
      return { scene: wd.scene, camera, tick(t, dt) {
        const cw = cv.clientWidth, ch = cv.clientHeight, narrow = cw < 700, key = `${narrow}${Math.round((cw / ch) * 20)}`; if (key !== was) { was = key; pose = build(narrow, cw / ch); }
        const r = room.getBoundingClientRect(), p = clamp((innerHeight - r.top) / Math.max(1, r.height)); ps = ps < 0 ? p : ps + (p - ps) * (1 - Math.exp(-dt / 0.07)); if (Math.abs(p - ps) < 2e-5) ps = p;
        const s = clamp(ps / 0.94), q = pose(s); aim(camera, view, THREE, q);
        // what crosses the screen fast cannot be told apart either: while the eye travels, fine lines give way to the paper's tone
        const f = view.h / 2 / Math.tan((12 * PI) / 180), sp = (Math.abs(q.y - lastY) * f) / q.D + Math.abs(Math.log(q.D / (lastD || q.D))) * view.h * 0.5; lastY = q.y; lastD = q.D;
        const b = 1 + sp / 2.2; wd.blur.value = b > wd.blur.value ? b : wd.blur.value + (b - wd.blur.value) * (1 - Math.exp(-dt / 0.16));
        wd.res.value.set(view.w, view.h); wd.rule.uniforms.uD.value = view.w / cw; wd.rule.uniforms.uOpacity.value = 0.62 * win(s, 0.17, 0.26);
        const pr = wd.proof(t); if (pr.page !== shownP) { shownP = pr.page; pageB.textContent = pr.page; }
        // the words: ours while the booklet is near, theirs when the whole stack is seen
        fo.style.opacity = 1 - win(s, 0.1, 0.18); ft.style.opacity = win(s, 0.9, 0.985);
        // the heights, beside the rule (one that would stand on another is left out)
        let prev = -99; for (let i = 5; i >= 0; i--) { const a = at(HW, (i + 1) * 1000, -HD), on = a[2] < 1 && a[1] > 12 && a[1] < ch - 12 && Math.abs(a[1] - prev) > 17; if (on) prev = a[1];
          ticks[i].style.opacity = on ? win(s, 0.2, 0.26) * clamp((a[1] - 12) / 30) * clamp((ch - 12 - a[1]) / 30) : 0; if (on) ticks[i].style.transform = `translate3d(${(a[0] + 34).toFixed(1)}px, ${a[1].toFixed(1)}px, 0) translateY(-50%)`; }
        // the count, at the height the eye is at
        const n = Math.max(O.n, Math.min(T.n, Math.round((q.y * 5000) / 50) * 50)), txt = fmt(n); if (txt !== shownN) { shownN = txt; countB.textContent = txt; }
        const c = at(-HW, q.y, HD); count.style.opacity = win(s, 0.25, 0.31) * (1 - win(s, 0.86, 0.92)); count.style.transform = `translate3d(${(c[0] - 12).toFixed(1)}px, ${c[1].toFixed(1)}px, 0) translate(-100%, -50%)`;
        // our booklet's name, once it is small; the page's number, while it is near
        const B4 = CORNERS.map(([x, z]) => at(...bkAt(x, THICK, z))), bx = Math.min(...B4.map((a) => a[0])), y0 = Math.min(...B4.map((a) => a[1])), y1 = Math.max(...B4.map((a) => a[1])), by = (y0 + y1) / 2, inView = by > 0 && by < ch - 8 && B4[0][2] < 1;
        tag.style.opacity = inView ? Math.max(win(s, 0.22, 0.28) * (1 - win(s, 0.36, 0.42)), win(s, 0.93, 0.99)) : 0; tag.style.transform = `translate3d(${(bx - 8).toFixed(1)}px, ${by.toFixed(1)}px, 0) translate(-100%, -50%)`;
        const lo = at(...bkAt(HW, 0, HD)); pageEl.style.opacity = 1 - win(s, 0.04, 0.11); pageEl.style.transform = `translate3d(${lo[0].toFixed(1)}px, ${(lo[1] + 12).toFixed(1)}px, 0) translateX(-100%)`;
      } }; } };
  });
  const offLook = ctx.onLook((l) => { L = l; pen2?.set(); wd?.look(!l.dark); });
  return () => { offLook(); ctx.views.remove(cv); wd?.dispose(); el.classList.remove('tall'); };
}

// ── b: the plate. Two views of one drawing in one box: our booklet near, and the same booklet where it lies, at the stack's foot.
function plate(el, ctx) {
  el.innerHTML = `${head()}
    <div class="sel4-plate">
      <div class="sel4-part sel4-near"><canvas role="img" aria-label="Our kernel, printed: a booklet of 200 pages, two centimetres thick. The lines on its top page are being proven, one after another."></canvas><p class="print sel4-cap">${W.near}</p></div>
      ${fig('ours')}
      <div class="sel4-part sel4-far"><canvas role="img" aria-label="The same booklet at the foot of the other kernel, printed: a stack of paper sixty metres high, of which the box shows the first twenty-two."></canvas>
        <div class="sel4-marks" aria-hidden="true">${[1, 2].map((i) => `<span class="sel4-tick print">${i * 10} m</span>`).join('')}<span class="sel4-tick print">${W.cut}</span><p class="sel4-tag print">${W.tag}</p></div><p class="print sel4-cap">${W.far}</p></div>
      ${fig('theirs')}
    </div>`;
  const [c1, c2] = $$('.sel4-part canvas', el), ticks = $$('.sel4-tick', el), tag = $('.sel4-tag', el);
  let wd = null, pen2 = null, L = null, T3 = null;
  const make = (tools) => { if (!wd) { pen2 = pens2(tools, el); wd = world(tools, pen2.ink, pen2.hot); wd.look(L && !L.dark); T3 = tools.THREE; } return wd; };
  const common = (view, cvs) => { wd.res.value.set(view.w, view.h); wd.blur.value = 1; wd.rule.uniforms.uD.value = view.w / cvs.clientWidth; wd.rule.uniforms.uOpacity.value = 0.62; };
  // near: the booklet alone, from a little above, a little round its open side
  ctx.views.add(c1, (view, tools) => { const camera = tools.cam(24, 0, 0, 100), c = bk(0, 0);
    return { scene: new tools.THREE.Scene(), camera, drawing: true, tick() {}, lazy() { make(tools); return { scene: wd.scene, camera, tick(t) {
      const a = view.w / Math.max(1, view.h), D = 138 * Math.max(1, 0.68 / a); wd.far.visible = wd.ground.visible = false; common(view, c1); wd.proof(t);
      aim(camera, view, T3, { x: c[0], y: 1, z: c[1], D, ph: 0.74 + 0.012 * Math.sin(t * 0.21), th: PSI + 0.5 + 0.03 * Math.sin(t * 0.16), sx: 0, sy: 0.03 }); } }; } }; });
  // far: level with the ground, from sixty metres off; the stack stands on the golden section of the box and leaves it by the top
  ctx.views.add(c2, (view, tools) => { const camera = tools.cam(24, 0, 0, 100), v = new tools.THREE.Vector3(), at = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * c2.clientWidth, (0.5 - v.y * 0.5) * c2.clientHeight]; };
    return { scene: new tools.THREE.Scene(), camera, drawing: true, tick() {}, lazy() { make(tools); return { scene: wd.scene, camera, tick(t) {
      const a = view.w / Math.max(1, view.h), narrow = a < 0.95; wd.far.visible = wd.ground.visible = true; wd.ground.scale.setScalar(narrow ? 380 : 560); common(view, c2); wd.proof(t);
      aim(camera, view, T3, { x: 0, y: 0, z: 0, D: 6100 * (1 + 0.004 * Math.sin(t * 0.13)), ph: 0.03, th: TH0 + 0.012 * Math.sin(t * 0.17), sx: narrow ? -0.1 : 0.382 - 0.5, sy: 0.385 });
      for (let i = 0; i < 2; i++) { const p = at(HW, (i + 1) * 1000, -HD); ticks[i].style.opacity = 1; ticks[i].style.transform = `translate3d(${(p[0] + 34).toFixed(1)}px, ${p[1].toFixed(1)}px, 0) translateY(-50%)`; }
      const e = at(HW, 0, -HD); ticks[2].style.opacity = 1; ticks[2].style.transform = `translate3d(${(e[0] + 34).toFixed(1)}px, 18px, 0)`;
      const B4 = CORNERS.map(([x, z]) => at(...bkAt(x, THICK, z))), bx = Math.min(...B4.map((p) => p[0])), g0 = at(0, 0, 0); tag.style.opacity = 1; tag.style.transform = `translate3d(${(bx - 9).toFixed(1)}px, ${(g0[1] - 5).toFixed(1)}px, 0) translate(-100%, -100%)`; } }; } }; });
  const offLook = ctx.onLook((l) => { L = l; pen2?.set(); wd?.look(!l.dark); });
  return () => { offLook(); ctx.views.remove(c1); ctx.views.remove(c2); wd?.dispose(); };
}

// ── c: to one scale, flat. Hairlines of one device pixel on a 2D canvas, everything on one grid.
function flat(el, ctx) {
  el.innerHTML = `${head()}
    <div class="sel4-flat">
      <div class="sel4-pic"><canvas role="img" aria-label="To one scale: one small square for our kernel, and beside it 3,000 squares of the same size for the kernel under other phones. Our square is shown again, larger, with each of its 10,000 lines as a stroke."></canvas>
        <p class="print sel4-c1">${W.mag}</p><p class="print sel4-c2">${W.cells}</p></div>
      <div class="sel4-figs">${fig('ours')}${fig('theirs')}</div>
    </div>`;
  const box = $('.sel4-flat', el), pic = $('.sel4-pic', el), cv = $('canvas', el), c = cv.getContext('2d'), proven = $('.sel4-ours .sel4-proven', el);
  proven.innerHTML = `proven <b>0</b> of ${O.label}`; const pb = $('b', proven);
  // the 10,000 lines in the order they are read, page after page: each a start and an end, in parts of a column's width
  const ST = new Float32Array(20000); for (let pg = 0; pg < PAGES; pg++) codePage(pg + 1).forEach((ws, i) => { const k = (pg * 50 + i) * 2; ST[k] = Math.min(ws[0][0], 16) / 72; ST[k + 1] = Math.max(ws[ws.length - 1][1], ws[0][0] + 14) / 72; });
  let G = null, done = 0, shown = -1, C = {}, t0 = -1;
  function lay() {
    const d = Math.min(devicePixelRatio || 1, 3), cw = pic.clientWidth, m = parseFloat(getComputedStyle(el).paddingLeft) || 16, Wc = cw - 2 * m, wide = cw >= 760, px = (v) => Math.round(v * d);
    const q = wide ? clamp(Math.floor((0.382 * Wc - 56) / 200), 2, 3) : 1, Q = Math.max(2, px(q)), s = wide ? 5 * Q : px(5), nl = Math.round((0.72 * s + 1) / 2), cell = 2 * nl - 1;         // the row pitch of the strokes, a square's pitch, its hatching, its size
    let Qm = wide ? Q : Math.max(2, Math.floor((px(Wc) - 3) / 203)); if (!wide && Qm > 4 && Qm % 2) Qm--;
    const fine = Qm >= 4 && Qm % 2 === 0, rows = fine ? 400 : 200, P = fine ? Qm / 2 : Qm, colw = fine ? 8 * Qm : 4 * Qm, span = (rows - 1) * P;      // the larger view: where a screen is fine enough, 25 columns of 400 lines; else 50 of 200
    const g = wide ? Math.round(21 * s - 3 - span / 2) : 2 * Qm, F = 3 + 2 * g + span;                                                                          // the room inside its frame, and the frame
    const Hc = 49 * s + cell; let x0, xo, y0 = 0, fx = px(m), fy, R, yL = 0, xL = 0;
    if (wide) { fy = Hc - F; R = 28; const xg = px(m + 0.382 * Wc); x0 = Math.max(px(m + 0.618 * Wc), px(cw) - Math.round(54.5 * s)); xo = x0 - Math.round((x0 - xg) / s) * s; yL = y0 + R * s + cell + 1; }
    else { R = 30; fy = Hc + px(30); xL = fx + Math.floor((F - 1) / 2); xo = xL - (cell - 1) / 2; x0 = xo + Math.round((px(m + 0.618 * Wc) - xo) / s) * s; }
    const H = Math.max(Hc, fy + F), Wp = px(cw); cv.style.height = `${H / d}px`; if (cv.width !== Wp || cv.height !== H) { cv.width = Wp; cv.height = H; }
    G = { d, Q, s, nl, cell, g, F, fx, fy, x0, xo, y0, R, yL, xL, H, Wp, wide, rows, P, colw, len: fine ? colw - Qm : 3 * Qm };
    box.style.setProperty('--x0', `${x0 / d - m}px`); box.style.setProperty('--c1y', `${(fy + F) / d + 10}px`); box.style.setProperty('--h', `${H / d}px`); box.style.setProperty('--c2x', `${wide ? x0 / d - m : 0}px`); box.style.setProperty('--c2y', `${wide ? Hc / d + 10 : 0}px`);
    // the canvas must begin on a whole device pixel, or its hairlines are smeared
    cv.style.transform = ''; const r = cv.getBoundingClientRect(), fr = (v) => Math.round(v * d) / d - v; cv.style.transform = `translate(${fr(r.left + scrollX).toFixed(3)}px, ${fr(r.top + scrollY).toFixed(3)}px)`;
  }
  const stroke = (i) => { const col = Math.floor(i / G.rows), row = i % G.rows, a = Math.round(ST[i * 2] * G.len * 1.8), b = Math.min(G.len, Math.max(a + 2, Math.round(ST[i * 2 + 1] * G.len))); return [G.fx + 1 + G.g + col * G.colw + a, G.fy + 1 + G.g + row * G.P, b - a]; };
  function draw() {
    if (!G) return; const { s, nl, cell, F, fx, fy, x0, xo, y0, R, Wp, H } = G; c.clearRect(0, 0, Wp, H);
    // theirs: 3,000 squares, hatched
    c.fillStyle = C.ink; c.globalAlpha = C.cells; for (let row = 0; row < 50; row++) for (let col = 0; col < 60; col++) { const x = x0 + col * s; if (x >= Wp) break; for (let l = 0; l < nl; l++) c.fillRect(x, y0 + row * s + 2 * l, cell, 1); }
    // the frame of the larger view and the line that leads to it from ours
    c.fillStyle = C.ink3; c.globalAlpha = 1; c.fillRect(fx, fy, F, 1); c.fillRect(fx, fy + F - 1, F, 1); c.fillRect(fx, fy, 1, F); c.fillRect(fx + F - 1, fy, 1, F);
    if (G.wide) c.fillRect(fx + F, G.yL, xo + cell - fx - F, 1); else c.fillRect(G.xL, y0 + R * s + cell + 2, 1, fy - (y0 + R * s + cell + 2));
    // ours: one square, in the accent
    c.fillStyle = C.hot; for (let l = 0; l < nl; l++) c.fillRect(xo, y0 + R * s + 2 * l, cell, 1);
    // its 10,000 lines
    c.fillStyle = C.ink; c.globalAlpha = C.strokes; for (let i = done; i < 10000; i++) { const [x, y, w] = stroke(i); c.fillRect(x, y, w, 1); }
    c.fillStyle = C.hot; c.globalAlpha = 1; for (let i = 0; i < done; i++) { const [x, y, w] = stroke(i); c.fillRect(x, y, w, 1); }
  }
  const on = seen(cv, '0px');
  const stop = frame((t) => {
    if (!G || !on()) { if (done >= 10000 && !on()) t0 = -2; return; }
    if (t0 === -2) { t0 = -1; done = 0; draw(); } if (t0 < 0) t0 = t;
    const to = still ? 10000 : Math.min(10000, Math.floor((t - t0 - 0.5) * 230)); if (to <= done) return;
    c.globalAlpha = 1; c.fillStyle = C.hot; for (let i = done; i < to; i++) { const [x, y, w] = stroke(i); c.clearRect(x, y, w, 1); c.fillRect(x, y, w, 1); } done = to;
    const n = fmt(done); if (n !== shown) { shown = n; pb.textContent = n; }
  });
  const ro = new ResizeObserver(() => { lay(); draw(); }); ro.observe(pic);
  const offLook = ctx.onLook((l) => { C = { ink: css('--ink', el), ink3: css('--ink-3', el), hot: css('--accent', el), cells: l.dark ? 0.32 : 0.46, strokes: l.dark ? 0.44 : 0.58 }; draw(); });
  return () => { stop(); ro.disconnect(); offLook(); };
}

export default {
  id: 'sel4', layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    let off = null;
    ctx.onLayout((v) => { off?.(); el.classList.remove('tall'); off = (v === 'b' ? plate : v === 'c' ? flat : pullBack)(el, ctx); });
  },
};
