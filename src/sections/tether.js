// Reverse tether: the Violet phone goes online through the phone you already have (the iPhone app "Violet Relay").
// The facts are the VioletOS repository's: no working mobile radio in the Violet phone yet; Violet Relay on the iPhone;
// your number and your plan stay as they are.
// One picture for each layout, drawn the way the machines of "uses" are (the page's shared line drawings, see
// scenes.js and drawings.js): the Violet handset seen through with its screen live, and a plain phone of another make.
// What joins them is the scanner's own light: a soft sheet of it that goes through the phone you have and on into
// Violet, turning the lines it passes to the accent.
//   a  one very large card: the two handsets standing together, Violet in front; the sentence and three short facts
//      at the card's lower left
//   b  two tall plates side by side, a handset each, large; one pill ("violet relay") lies across the seam
//   c  everything centred: one handset in the middle of a wide card. It stands with its back to us, seen through,
//      without a network; the light comes from the phone that is cut by the card's edge; it turns its face to us, its
//      screen on, and a chip under it says so
// What moves is drawn by the shared renderer only while it is seen; without motion every picture stands in its last state.
import './tether.css';
import { $, $$, still, smooth } from '../kit.js';

const HEAD = 'Online through the phone you already have.';
const BODY = 'The Violet phone has no working mobile radio of its own yet. It goes online through the phone in your pocket.';
const FACTS = ['your number stays', 'your plan stays', 'violet relay, an iphone app'];
const SAY = 'Two phones: the phone you already have, and the Violet phone. A sheet of light goes from the first to the second.';
const PI = Math.PI, VW = 7.5, VH = 16.4, VD = 0.83, MW = 7.1, MH = 14.7, MD = 1.1;   // Violet's measures and the other phone's, in centimetres

// ── the words, in three registers, apart from the layout (any words in any layout). Kept in the address
//    (?tether-copy=b) and on the device, as the style of the globe is in source.js.
//    a  what it is, said plainly   b  what you gain   c  the shortest
const COPY = {
  a: [HEAD, BODY],
  b: ['No second contract.', 'Violet uses the internet of the phone in your pocket. Your number and your plan stay as they are.'],
  c: ['Bring your own signal.', 'The Violet phone goes online through your iPhone, with the app Violet Relay.'],
};
const CK = 'violet-tether-copy', known = (v) => Object.hasOwn(COPY, v || '');
let copy = (() => { let v = null; try { v = new URLSearchParams(location.search).get('tether-copy'); if (!known(v)) v = localStorage.getItem(CK); } catch { /* no store */ } return known(v) ? v : 'a'; })();
function setCopy(v) { if (!known(v)) return; copy = v; try { localStorage.setItem(CK, v); } catch { /* private window */ }
  try { const u = new URL(location.href); u.searchParams.set('tether-copy', v); history.replaceState(history.state, '', u); } catch { /* no history */ } }
const B_OWN = 'Violet Relay, an app for your iPhone, shares its connection with the Violet phone.';   // layout b's own sentence, with the plain words
const head = () => COPY[copy][0], body = (v) => (v === 'b' && copy === 'a' ? B_OWN : COPY[copy][1]);
const h2 = () => `<h2 data-h>${head()}</h2>`;
// the two switches: the layout (the loader fills it) and, under it, the words
const keys = () => `<div class="tether-keys"><div class="layouts" data-layouts="tether"></div><div class="layouts tether-copy" role="group" aria-label="Words of this section"><span>copy</span>${Object.keys(COPY).map((k) => `<button type="button" data-copy="${k}" aria-pressed="${k === copy}">${k}</button>`).join('')}</div></div>`;
const tags = (mine = 'your phone') => `<span class="chip tether-tag" data-of="mine" aria-hidden="true">${mine}</span><span class="chip tether-tag" data-of="violet" aria-hidden="true">violet</span>`;
const facts = `<ul class="tether-facts">${FACTS.map((f) => `<li class="chip">${f}</li>`).join('')}</ul>`;
const cv = (cls = '') => `<canvas class="tether-cv ${cls}" aria-hidden="true"></canvas>`;

const MARKUP = {
  a: () => `<header class="sec-head keyed rise">${h2()}${keys()}</header>
    <figure class="media tether-a rise" role="img" aria-label="${SAY}">
      <div class="tether-pic">${cv()}<span class="chip tether-tag" data-of="mine" aria-hidden="true">your phone</span><span class="chip tether-tag" data-of="violet" aria-hidden="true">violet</span></div>
      <figcaption class="tether-say"><p class="tether-lead" data-b>${body('a')}</p>${facts}</figcaption>
    </figure>`,
  b: () => `<header class="sec-head keyed rise">${h2()}${keys()}<p class="body" data-b>${body('b')}</p></header>
    <div class="tether-b rise" role="img" aria-label="${SAY}">
      <article class="media tether-plate">${cv('mine')}<div class="tether-text"><h3>The phone you have</h3><p>Your number and your plan stay where they are. Nothing new to sign, no second SIM.</p></div></article>
      <article class="media tether-plate">${cv('violet')}<div class="tether-text"><h3>The Violet phone</h3><p>It has no working mobile radio of its own yet, so it goes online through that phone.</p></div></article>
      <span class="tether-relay" aria-hidden="true"><i></i>violet relay</span>
    </div>`,
  c: () => `<header class="tether-mid rise">${h2()}<p class="body" data-b>${body('c')}</p></header>
    <figure class="media tether-c rise" role="img" aria-label="The Violet phone, seen through from the back, without a network. Light comes from a second phone at the edge; the Violet phone turns round, its screen on.">
      ${cv('far')}${cv('violet')}
      <span class="chip tether-status" aria-hidden="true"><b><i></i>no network</b><b><i></i>online through your phone</b></span>
    </figure>
    <div class="tether-under rise">${facts}${keys()}</div>`,
  // d: the two handsets large in one card, a pill under each that says which it is, one pill between them that says what passes
  d: () => `<header class="sec-head keyed rise">${h2()}${keys()}<p class="body" data-b>${body('d')}</p></header>
    <figure class="media tether-d rise" role="img" aria-label="${SAY}">
      <div class="tether-pic">${cv()}${tags('the phone you have')}<span class="tether-pass" aria-hidden="true">its internet<b>→</b></span></div>
    </figure>
    <div class="tether-under rise">${facts}</div>`,
  // e: three tall plates, one short line each: your phone alone; the two, the light passing; Violet, its screen on
  e: () => `<header class="sec-head keyed rise">${h2()}${keys()}<p class="body" data-b>${body('e')}</p></header>
    <div class="tether-e rise" role="img" aria-label="Three pictures. The phone you have. The same phone beside the Violet phone, light passing from the first to the second. The Violet phone, its screen on.">
      ${[['the phone you have', 'Keep your phone.', 'Your number and your plan stay.'], ['violet relay', 'Open Violet Relay.', 'An app on your iPhone. It shares the connection.'], ['violet', 'Violet is online.', 'Through the phone in your pocket.']].map(([c, a, b]) => `<article class="media tether-plate tether-step">${cv()}<span class="chip tether-what" aria-hidden="true">${c}</span><div class="tether-text"><h3>${a}</h3><p>${b}</p></div></article>`).join('')}
    </div>`,
  // f: the statement very large; the two handsets small, in a tall card beside it
  f: () => `<div class="tether-f">
      <header class="tether-fsay rise">${h2()}<p class="body" data-b>${body('f')}</p>${facts}${keys()}</header>
      <figure class="media tether-fcard rise" role="img" aria-label="${SAY}"><div class="tether-pic">${cv()}${tags('the phone you have')}</div></figure>
    </div>`,
};

// ── the two handsets, made once and shared by the three layouts; and the light that passes through them
let bench = null;
function models(tools) {
  if (bench) return bench;
  const { THREE, pen, DESK, hot } = tools;
  // the lines of a drawing once more, in the accent, seen only where the sheet of light is (uP: the sheet's plane, uW its softness)
  const light = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: hot }, uP: { value: new THREE.Vector4(1, 0, 0, 0) }, uW: { value: 1.4 }, uA: { value: 0 } },
    vertexShader: 'uniform vec4 uP; uniform float uW; varying float vB;\nvoid main(){ vec4 wp = modelMatrix * vec4(position, 1.); float x = (dot(wp.xyz, uP.xyz) - uP.w) / uW; vB = exp(-x * x); gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.)); gl_Position.z -= .0003 * gl_Position.w; }',
    fragmentShader: 'uniform vec3 uC; uniform float uA; varying float vB;\nvoid main(){ gl_FragColor = vec4(uC, vB * uA);\n#include <colorspace_fragment>\n}' });
  const lit = (group, mat) => { const found = [], made = []; group.traverse((o) => { if (o.isLineSegments2) found.push([o, o.geometry.attributes.instanceStart.data.array]); else if (o.isLineSegments) found.push([o, o.geometry.attributes.position.array]); });
    for (const [o, a] of found) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const l = new THREE.LineSegments(g, mat); l.renderOrder = o.renderOrder + 0.2; l.visible = false; o.parent.add(l); made.push(l); }
    return { mat, set(at, amt) { mat.uniforms.uP.value.w = at; mat.uniforms.uA.value = amt * 0.85; const on = amt > 0.004; for (const l of made) l.visible = on; } }; };
  const violet = tools.wireHandset(), mine = DESK.otherPhone(pen), home = Object.assign(new Image(), { src: '/screens/home-many.png' }); violet.show(home);
  violet.P.parts.scr.position.z += 0.04;   // the screen stands clear of the drawing's own sheet of glass, which would hide it seen from straight in front
  bench = { violet, mine, home, vl: lit(violet.group, light()), ml: lit(mine.group, light()),
    // a second pair, made when a layout shows the handsets twice (e)
    more() { return (bench.x ||= (() => { const v = tools.wireHandset(), m = DESK.otherPhone(pen); v.P.parts.scr.position.z += 0.04; return { violet: v, mine: m, vl: lit(v.group, light()), ml: lit(m.group, light()) }; })()); } };
  return bench;
}

// ── the camera: put where a set of points (pts), seen from one side (az round them, el above them), just fills a part of
//    the canvas (rect: left, top, right, bottom as parts of it; it may reach outside, then the picture is cut by the canvas)
function aim(THREE, camera, pts, az, el, rect, w, h, air = 0.03) {
  const V = THREE.Vector3, ce = Math.cos(el), f = new V(-ce * Math.sin(az), -Math.sin(el), -ce * Math.cos(az)), r = new V().crossVectors(f, new V(0, 1, 0)).normalize(), u = new V().crossVectors(r, f);
  const sw = Math.max(8, (rect[2] - rect[0]) * w), sh = Math.max(8, (rect[3] - rect[1]) * h), tv = Math.tan((camera.fov * PI) / 360) * (1 - 2 * air), th = (tv * sw) / sh, n = pts.length / 3, px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n);
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2]; px[i] = x * r.x + y * r.y + z * r.z; py[i] = x * u.x + y * u.y + z * u.z; pz[i] = x * f.x + y * f.y + z * f.z; lo = Math.min(lo, pz[i]); hi = Math.max(hi, pz[i]); }
  const z0 = (lo + hi) / 2; let cx = 0, cy = 0, D = 1;
  for (let k = 0; k < 7; k++) { D = 0; for (let i = 0; i < n; i++) D = Math.max(D, Math.max(Math.abs(px[i] - cx) / th, Math.abs(py[i] - cy) / tv) - (pz[i] - z0));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (let i = 0; i < n; i++) { const q = D + pz[i] - z0, x = (px[i] - cx) / q, y = (py[i] - cy) / q; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } cx += ((x0 + x1) / 2) * D; cy += ((y0 + y1) / 2) * D; }
  const C = new V().addScaledVector(r, cx).addScaledVector(u, cy).addScaledVector(f, z0); camera.up.copy(u); camera.position.copy(C).addScaledVector(f, -D); camera.lookAt(C); camera.near = Math.max(1, D * 0.05); camera.far = D * 4 + 400;
  camera.setViewOffset(sw, sh, -rect[0] * w, -rect[1] * h, w, h); camera.updateMatrixWorld(true);
}
// the part of its canvas a picture is given: --x0 --y0 --x1 --y1 in the style sheet (they change with the width of the page)
const rectOf = (el) => { const s = getComputedStyle(el), n = (k, d) => { const v = parseFloat(s.getPropertyValue(k)); return Number.isFinite(v) ? v : d; }; return [n('--x0', 0), n('--y0', 0), n('--x1', 1), n('--y1', 1)]; };

// A picture: a canvas, and what is drawn into it. make(models, root, tools) puts the handsets it wants on `root` and
// returns { az, el, reach(): the points the camera must hold, tick(t | null, camera, canvas) }.
function picture(views, canvas, make) {
  views.add(canvas, (view, tools) => { const { THREE } = tools, camera = new THREE.PerspectiveCamera(20, 1, 1, 4000);
    return { scene: new THREE.Scene(), camera, drawing: true, tick() {}, lazy() {
      const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root); const S = make(models(tools), root, tools); let key = '';
      return { scene, camera, tick(t) { const w = canvas.clientWidth, h = canvas.clientHeight, r = rectOf(canvas), k = `${w}|${h}|${r}`;
        if (k !== key) { key = k; aim(THREE, camera, S.reach(), S.az, S.el, r, w, h); }
        S.tick(still ? null : t, camera, canvas); } }; } }; });
  return canvas;
}
// A canvas that has the whole of a card. The shared renderer draws no larger than 2880 by 1900 pixels of the screen
// (1440 by 950 on a screen of double density): on a larger card the canvas is drawn at that size and enlarged to fit
// (canvas._s: by how much).
function fill(canvas, off) { const host = canvas.parentElement, lay = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, 2), s = Math.max(1, (w * d) / 2860, (h * d) / 1890); canvas._s = s; canvas.style.width = `${(w / s).toFixed(2)}px`; canvas.style.height = `${(h / s).toFixed(2)}px`; canvas.style.transform = s > 1 ? `scale(${s.toFixed(4)})` : ''; };
  const ro = new ResizeObserver(lay); ro.observe(host); lay(); off.push(() => ro.disconnect()); return canvas; }
// the eight corners of a box w by h by d that stands where `o` stands, pushed onto `out`
function corners(THREE, o, w, h, d, out) { const v = new THREE.Vector3(); o.updateWorldMatrix(true, false); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { v.set((x * w) / 2, (y * h) / 2, (z * d) / 2).applyMatrix4(o.matrixWorld); out.push(v.x, v.y, v.z); } return out; }
// where a point of a handset is on its canvas, in the page's pixels
function onCanvas(THREE, o, x, y, z, camera, canvas) { const v = new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld).project(camera); const k = canvas._s || 1; return [(v.x * 0.5 + 0.5) * canvas.clientWidth * k, (0.5 - v.y * 0.5) * canvas.clientHeight * k]; }
// the sheet of light: within a loop of `every` seconds it leaves at `from` and takes `takes`; 0 → 1 across, and how bright
const pass = (t, every, from, takes) => { const u = ((t % every) - from) / takes; return u <= 0 || u >= 1 ? [0, 0] : [u, smooth(u / 0.16) * smooth((1 - u) / 0.16)]; };

const PICTURE = {
  // ── a: the two together. The phone you have stands behind and to the left, its back to us; Violet in front, its
  //       screen on. They turn a little, as one thing. The light goes through both, left to right.
  a(el, views, off) {
    const pic = $('.tether-pic', el), tags = $$('.tether-tag', el), SWAY = 0.09;
    return [picture(views, fill($('canvas', pic), off), (M, root, { THREE }) => {
      const V = M.violet.group, O = M.mine.group; root.add(V, O); root.rotation.set(0, 0, 0);
      V.position.set(3.5, 0, 2.6); V.rotation.set(0, -0.34, 0); O.position.set(-3.1, (MH - VH) / 2, -4.2); O.rotation.set(0, PI + 0.5, 0); M.violet.P.screen.mat.opacity = 0.9;
      return { az: 0.1, el: 0.07,
        reach() { const out = []; for (const a of [-SWAY, 0, SWAY]) { root.rotation.y = a; corners(THREE, V, VW, VH, VD, out); corners(THREE, O, MW, MH, MD, out); } root.rotation.y = 0; return out; },
        tick(t, camera, canvas) { M.violet.paint(); root.rotation.y = t === null ? 0 : Math.sin(t * 0.21) * SWAY; root.updateMatrixWorld(true);
          const [u, k] = t === null ? [0, 0] : pass(t, 9, 1.2, 4.2), at = -9.5 + u * 19; M.ml.set(at, k); M.vl.set(at, k);
          const at2 = [[O, MH], [V, VH]].map(([o, h]) => onCanvas(THREE, o, 0, -h / 2, 0, camera, canvas));   // each name stands under its handset, on the line of the three facts
          at2.forEach(([x], i) => { tags[i].style.transform = `translateX(${x.toFixed(1)}px) translateX(-50%)`; }); } };
    })];
  },
  // ── b: a plate each. The phone you have turns slowly about its back; Violet about its face. The light leaves the
  //       first plate at its right edge, the pill's point lights, and it comes into the second at its left.
  b(el, views) {
    const dot = $('.tether-relay i', el), EVERY = 10, one = (which) => (M, root, { THREE }) => {
      const mine = which === 'mine', G = mine ? M.mine.group : M.violet.group, L = mine ? M.ml : M.vl, turn = (t) => (mine ? PI + 0.3 + 0.5 * Math.sin(t * 0.22) : -0.18 + 0.3 * Math.sin(t * 0.22 + 0.9)); root.add(G); root.rotation.set(0, 0, 0); G.position.set(0, 0, 0); M.violet.P.screen.mat.opacity = 0.9;
      return { az: 0, el: mine ? 0.1 : 0.06,
        reach() { const out = []; for (const a of mine ? [PI - 0.2, PI + 0.3, PI + 0.8] : [-0.48, -0.18, 0.12]) { G.rotation.set(0, a, 0); corners(THREE, G, mine ? MW : VW, mine ? MH : VH, mine ? MD : VD, out); } return out; },
        tick(t) { G.rotation.set(0, turn(t === null ? 0 : t), 0); if (!mine) M.violet.paint(); const [u, k] = t === null ? [0, 0] : pass(t, EVERY, mine ? 1 : 3.3, 2.2); L.set(-5.2 + u * 10.4, k);
          dot.style.opacity = t === null ? 1 : (0.28 + 0.72 * smooth(((t % EVERY) - 2.7) / 0.5) * (1 - smooth(((t % EVERY) - 5.6) / 1.2))).toFixed(3); } };
    };
    return [picture(views, $('.tether-cv.mine', el), one('mine')), picture(views, $('.tether-cv.violet', el), one('violet'))];
  },
  // ── c: one handset in the middle. A loop of thirteen seconds: it stands with its back to us, seen through, without a
  //       network; the light crosses the phone at the edge and then Violet; it turns its face to us, its screen on, and
  //       stays; then it turns back. `on` is how far it has turned.
  c(el, views, off) {
    const status = $('.tether-status', el), EVERY = 13, BACK = PI + 0.36, FACE = 2 * PI - 0.2, on = (t) => (t === null ? 1 : smooth(((t % EVERY) - 4.5) / 2.2) * (1 - smooth(((t % EVERY) - 10.8) / 2.2))); let was = null;
    return [picture(views, $('.tether-cv.far', el), (M, root, { THREE }) => { const O = M.mine.group; root.add(O); root.rotation.set(0, 0, 0); O.position.set(0, 0, 0); O.rotation.set(0, PI - 0.42, -0.05);
      return { az: 0, el: 0.05, reach: () => corners(THREE, O, MW, MH, MD, []), tick(t) { const [u, k] = t === null ? [0, 0] : pass(t, EVERY, 0.9, 1.7); M.ml.set(-4.4 + u * 8.8, k); } }; }),
    picture(views, fill($('.tether-cv.violet', el), off), (M, root, { THREE }) => { const V = M.violet.group; root.add(V); root.rotation.set(0, 0, 0); V.position.set(0, 0, 0); M.violet.P.screen.mat.opacity = 0.9;
      return { az: 0, el: 0.04,
        reach() { const out = []; for (let i = 0; i < 12; i++) { V.rotation.set(0, (i / 12) * PI, 0); corners(THREE, V, VW, VH, VD, out); } return out; },
        tick(t) { const k = on(t), [u, b] = t === null ? [0, 0] : pass(t, EVERY, 2.7, 1.9); V.rotation.set(0, BACK + (FACE - BACK) * k + (t === null ? 0 : 0.1 * Math.sin(t * 0.3)), 0); M.violet.paint(); M.vl.set(-5 + u * 10, b);
          const now = k > 0.6; if (now !== was) { was = now; status.classList.toggle('on', now); } } }; })];
  },
  // ── d: side by side and large, a clear gap between them. The phone you have at the left, its back to us; Violet at
  //       the right, its screen on. The light goes through the first, across the gap (where the pill is) and into the second.
  d(el, views, off) {
    const pic = $('.tether-pic', el), tags = $$('.tether-tag', el), mid = $('.tether-pass', el), SWAY = 0.05, X = 8.4;
    return [picture(views, fill($('canvas', pic), off), (M, root, { THREE }) => {
      const V = M.violet.group, O = M.mine.group; root.add(V, O); root.rotation.set(0, 0, 0);
      V.position.set(X, 0, 0); V.rotation.set(0, -0.3, 0); O.position.set(-X, (MH - VH) / 2, 0); O.rotation.set(0, PI + 0.3, 0); M.violet.P.screen.mat.opacity = 0.9;
      return { az: 0, el: 0.06,
        reach() { const out = []; for (const a of [-SWAY, 0, SWAY]) { root.rotation.y = a; corners(THREE, V, VW, VH, VD, out); corners(THREE, O, MW, MH, MD, out); } root.rotation.y = 0; return out; },
        tick(t, camera, canvas) { M.violet.paint(); root.rotation.y = t === null ? 0 : Math.sin(t * 0.21) * SWAY; root.updateMatrixWorld(true);
          const [u, k] = t === null ? [0, 0] : pass(t, 7.5, 0.8, 4), at = -X - 6 + u * (2 * X + 12); M.ml.set(at, k); M.vl.set(at, k);
          const a = onCanvas(THREE, O, 0, -MH / 2, 0, camera, canvas), b = onCanvas(THREE, V, 0, -VH / 2, 0, camera, canvas), c = onCanvas(THREE, root, 0, 0, 0, camera, canvas);
          tags[0].style.transform = `translateX(${a[0].toFixed(1)}px) translateX(-50%)`; tags[1].style.transform = `translateX(${b[0].toFixed(1)}px) translateX(-50%)`;
          mid.style.transform = `translate(${((a[0] + b[0]) / 2).toFixed(1)}px, ${c[1].toFixed(1)}px) translate(-50%, -50%)`; } };
    })];
  },
  // ── e: a plate for each step, one loop of nine seconds. The phone you have, alone. Then the two together, Violet's
  //       screen still dark, the light going from the first into the second. Then Violet alone, its screen on.
  e(el, views) {
    const cvs = $$('.tether-cv', el), EVERY = 9;
    return [picture(views, cvs[0], (M, root, { THREE }) => { const O = M.mine.group; root.add(O); root.rotation.set(0, 0, 0); O.position.set(0, 0, 0);
      return { az: 0, el: 0.1,
        reach() { const out = []; for (const a of [PI, PI + 0.3, PI + 0.6]) { O.rotation.set(0, a, 0); corners(THREE, O, MW, MH, MD, out); } return out; },
        tick(t) { O.rotation.set(0, PI + 0.3 + (t === null ? 0 : 0.3 * Math.sin(t * 0.22)), 0); M.ml.set(0, 0); } }; }),
    picture(views, cvs[1], (M, root, { THREE }) => { const x = M.more(), V = x.violet.group, O = x.mine.group; root.add(V, O); root.rotation.set(0, 0, 0);
      V.position.set(3.5, 0, 2.6); V.rotation.set(0, -0.34, 0); O.position.set(-3.1, (MH - VH) / 2, -4.2); O.rotation.set(0, PI + 0.5, 0);
      return { az: 0.1, el: 0.07,
        reach() { const out = []; for (const a of [-0.08, 0, 0.08]) { root.rotation.y = a; corners(THREE, V, VW, VH, VD, out); corners(THREE, O, MW, MH, MD, out); } root.rotation.y = 0; return out; },
        tick(t) { x.violet.P.screen.mat.opacity = 0; root.rotation.y = t === null ? 0 : Math.sin(t * 0.21) * 0.08; const [u, k] = t === null ? [0, 0] : pass(t, EVERY, 0.6, 3.6), at = -9.5 + u * 19; x.ml.set(at, k); x.vl.set(at, k); } }; }),
    picture(views, cvs[2], (M, root, { THREE }) => { const V = M.violet.group; root.add(V); root.rotation.set(0, 0, 0); V.position.set(0, 0, 0);
      return { az: 0, el: 0.06,
        reach() { const out = []; for (const a of [-0.48, -0.18, 0.12]) { V.rotation.set(0, a, 0); corners(THREE, V, VW, VH, VD, out); } return out; },
        tick(t) { M.violet.P.screen.mat.opacity = 0.9; V.rotation.set(0, -0.18 + (t === null ? 0 : 0.3 * Math.sin(t * 0.22 + 0.9)), 0); M.violet.paint(); const [u, k] = t === null ? [0, 0] : pass(t, EVERY, 4.4, 2.2); M.vl.set(-5.2 + u * 10.4, k); } }; })];
  },
};
PICTURE.f = PICTURE.a;   // f: the two together, as in a, small in its card

export default {
  id: 'tether',
  layouts: ['a', 'b', 'c', 'd', 'e', 'f'],
  mount(el, ctx) {
    let drawn = [], off = [], cur = 'a';
    ctx.onLayout((v) => {
      for (const c of drawn) ctx.views.remove(c); for (const f of off) f(); off = [];
      cur = v; el.innerHTML = MARKUP[v]();
      drawn = PICTURE[v](el, ctx.views, off);
    });
    // other words: put into the layout that stands (nothing is built again, so the pictures go on)
    el.addEventListener('click', (e) => { const b = e.target.closest('button[data-copy]'); if (!b || b.dataset.copy === copy) return; setCopy(b.dataset.copy);
      $$('[data-h]', el).forEach((n) => { n.textContent = head(); }); $$('[data-b]', el).forEach((n) => { n.textContent = body(cur); });
      $$('.tether-copy button', el).forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.copy === copy))); });
  },
};
