// Reverse tether: the Violet phone goes online through the phone you already have (the iPhone app "Violet Relay").
// The facts are the VioletOS repository's: no working mobile radio in the Violet phone yet; Violet Relay on the iPhone;
// your number and your plan stay as they are.
// In every layout the head stands alone (headline, sentence, one quiet row of keys); the picture has a large container
// of its own under it.
//   a  "the stream switches it on": the phone you have at the left (the page's line drawing), the Violet handset at the
//      right, seen through (the scanner's soft picture, xray.js). Fine lines of small dashes in the accent leave the
//      first phone, cross the gap, enter the handset at its edge and run on inside it, up its side to the radio (the
//      Wi-Fi and Bluetooth chip with its aerial sockets and clips: the system's layer "air" in inside.js). The radio
//      lights in the accent; then the screen comes on, and on it one large dot picture: a mast, its waves going out.
//   b  "it wakes up": the Violet handset alone, large. It begins as the faint scan, the apps of Home barely there. The
//      dashes come from the card's left edge (a soft chip: "the phone you have"), run to the radio, it lights, the
//      screen grows solid, and a banner in the system's manner comes down at its top: the mast, "online through your phone".
//   c  the round before's first layout, as it was: the two handsets standing together, a sheet of light through both.
// The dashes are drawn on a 2D canvas over the card, from the handset's own projection (phone.project), in the same
// frame the handset is drawn: they end at the part, wherever it stands. ?tether-at=3.2 holds a loop at that second.
import './tether.css';
import { $, $$, still, smooth, clamp, lerp, css, fit } from '../kit.js';
import { xrayView } from '../xray.js';
import { BY } from '../inside.js';
import { SW, SH, SY } from '../model.js';

const HEAD = 'Online through the phone you already have.';
const BODY = 'The Violet phone has no working mobile radio of its own yet. It goes online through the phone in your pocket.';
const FACTS = ['your number stays', 'your plan stays', 'violet relay, an iphone app'];
const SAY = 'Two phones: the phone you already have, and the Violet phone. A sheet of light goes from the first to the second.';
const PI = Math.PI, VW = 7.5, VH = 16.4, VD = 0.83, MW = 7.1, MH = 14.7, MD = 1.1;   // Violet's measures and the other phone's, in centimetres
const AT = (() => { try { const v = new URLSearchParams(location.search).get('tether-at'); return v === null || v === '' ? -1 : +v; } catch { return -1; } })();

// ── the words, in three registers, apart from the layout (any words in any layout). Kept in the address
//    (?tether-copy=b) and on the device, as the style of the globe is in source.js.
//    a  what it is, said plainly   b  what you gain   c  the shortest
const COPY = {
  a: [HEAD, BODY],
  b: ['No second contract.', 'Violet uses the internet of the phone in your pocket. Your number and your plan stay as they are.'],
  c: ['Bring your own signal.', 'The Violet phone goes online through your iPhone, with the app Violet Relay.'],
};
const CK = 'violet-tether-copy', known = (v) => Object.hasOwn(COPY, v || '');
let copy = (() => { let v = null; try { v = new URLSearchParams(location.search).get('tether-copy'); if (!known(v)) v = localStorage.getItem(CK); } catch { /* no store */ } return known(v) ? v : 'c'; })();
function setCopy(v) { if (!known(v)) return; copy = v; try { localStorage.setItem(CK, v); } catch { /* private window */ }
  try { const u = new URL(location.href); u.searchParams.set('tether-copy', v); history.replaceState(history.state, '', u); } catch { /* no history */ } }
const head = () => COPY[copy][0], body = () => COPY[copy][1];
const h2 = () => `<h2 data-h>${head()}</h2>`;
// the two switches: the layout (the loader fills it) and, beside it, the words
const keys = () => `<div class="tether-keys"><div class="layouts" data-layouts="tether"></div><div class="layouts tether-words" role="group" aria-label="Where the sentence stands"><span>words</span>${['foot', 'top', 'large'].map((k) => `<button type="button" data-words="${k}">${k}</button>`).join('')}</div><div class="layouts tether-copy" role="group" aria-label="Words of this section"><span>copy</span>${Object.keys(COPY).map((k) => `<button type="button" data-copy="${k}" aria-pressed="${k === copy}">${k}</button>`).join('')}</div></div>`;
const facts = `<ul class="tether-facts">${FACTS.map((f) => `<li class="chip">${f}</li>`).join('')}</ul>`;
const cv = (cls = '') => `<canvas class="tether-cv ${cls}" aria-hidden="true"></canvas>`;
// the head of the two new layouts: the headline, the sentence, and under them the keys in one row. Nothing else.
const alone = () => `<header class="sec-head tether-head rise">${h2()}<p class="body" data-b>${body()}</p>${keys()}</header>`;

const MARKUP = {
  a: () => `${alone()}
    <figure class="media tether-stage tether-s rise" role="img" aria-label="The phone you already have, and the Violet phone seen through. Fine lines go from the first into the second and on to its radio, which lights. Then its screen comes on and shows a mast sending.">
      ${cv('mine')}${cv('xr')}<canvas class="tether-flow" aria-hidden="true"></canvas>
      <span class="chip tether-tag" data-of="mine" aria-hidden="true">the phone you have</span><span class="chip tether-tag" data-of="violet" aria-hidden="true">violet</span>
    </figure>
    <div class="tether-under rise">${facts}</div>`,
  b: () => `${alone()}
    <figure class="media tether-stage tether-w rise" role="img" aria-label="The Violet phone seen through, its screen faint. Fine lines come in from the phone you have and run to its radio, which lights. The screen grows solid, and at its top it says: online through your phone.">
      ${cv('xr')}<canvas class="tether-flow" aria-hidden="true"></canvas>
      <span class="chip tether-from" aria-hidden="true">the phone you have</span>
    </figure>
    <div class="tether-under rise">${facts}</div>`,
  c: () => `<header class="sec-head keyed rise">${h2()}${keys()}</header>
    <figure class="media tether-a rise" role="img" aria-label="${SAY}">
      <div class="tether-pic">${cv()}<span class="chip tether-tag" data-of="mine" aria-hidden="true">your phone</span><span class="chip tether-tag" data-of="violet" aria-hidden="true">violet</span></div>
      <figcaption class="tether-say"><p class="tether-lead" data-b>${body()}</p>${facts}</figcaption>
    </figure>`,
};

// ── the mast: a dot picture on the system's grid of sixteen, drawn as its own are (round dots, 0.36 of the pitch).
//    '#' the mast, 'i' the near waves, 'o' the far ones. The waves go out: none, near, both, both, both, far.
const MAST = ['...o........o...', '..o..........o..', '.o...i....i...o.', '.o..i......i..o.', '.o..i..##..i..o.', '.o...i.##.i...o.', '..o....##....o..', '...o...##...o...',
  '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.....######.....', '................'];
const WAVES = [0, 1, 3, 3, 3, 3, 2, 0], BEAT = 0.3;
function mast(c, x, y, size, f, ink, hot) { const p = size / 16, r = p * 0.36;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const ch = MAST[j][i]; if (ch === '.' || (ch === 'i' && !(f & 1)) || (ch === 'o' && !(f & 2))) continue;
    c.fillStyle = ch === '#' ? ink : hot; c.beginPath(); c.arc(x + (i + 0.5) * p, y + (j + 0.5) * p, r, 0, 7); c.fill(); } }
// ── what the two layouts put on the handset's own screen (720 by 1600; the handset shows it in the look's colours:
//    dark → ink, light → paper, anything coloured → the accent). The system's ground, card and ink are Home's own.
const HOME = Object.assign(new Image(), { src: '/screens/home-many.png' }), S_GROUND = '#e0dfd9', S_INK = '#1c1b19', S_CARD = '#f3f2ee', S_HOT = '#ff6200', had = () => HOME.complete && HOME.naturalWidth > 0;
// a: the status bar as on Home, and under it nothing but the mast, large
// the line drawings (a): the status bar, the mast small in the middle, and under it five dots that fill as the power comes
function screenPower(sc, f, n) { sc.fillStyle = '#fff'; sc.fillRect(0, 0, 720, 1600); mast(sc, 360 - 150, 700 - 150, 300, f, n > 0 ? '#000' : '#6f6e69', S_HOT);
  for (let i = 0; i < 5; i++) { sc.fillStyle = i < n ? S_HOT : '#b4b3ad'; sc.beginPath(); sc.arc(360 + (i - 2) * 34, 880, 8, 0, 7); sc.fill(); } }
function screenMast(sc, f) { sc.fillStyle = S_GROUND; sc.fillRect(0, 0, 720, 1600); if (had()) sc.drawImage(HOME, 0, 0, 720, 62, 0, 0, 720, 62); mast(sc, 360 - 232, 716 - 232, 464, f, S_INK, S_HOT); }
// b: Home; when the connection stands (k: 0 to 1) Home moves down by a banner's height and the banner is there: the
//    mast, the words, and three dots of which one after another is lit (it runs)
function screenOnline(sc, k, f, run) { if (k <= 0.002 || !had()) return; const sh = 86 * k, y = 70 - 22 * (1 - k);
  sc.fillStyle = S_GROUND; sc.fillRect(0, 62, 720, 1538); sc.drawImage(HOME, 0, 62, 720, 1538, 0, 62 + sh, 720, 1538);
  sc.globalAlpha = k; sc.fillStyle = S_INK; sc.beginPath(); sc.roundRect(24, y, 672, 70, 35); sc.fill();
  mast(sc, 46, y + 8, 54, f, S_CARD, S_HOT); sc.fillStyle = S_CARD; sc.font = '400 31px "Space Grotesk Variable", sans-serif'; sc.textBaseline = 'middle'; sc.fillText('online through your phone', 118, y + 37);
  for (let i = 0; i < 3; i++) { sc.fillStyle = i === run ? S_HOT : '#77756f'; sc.beginPath(); sc.arc(622 + i * 18, y + 35, 4.6, 0, 7); sc.fill(); }
  sc.globalAlpha = 1; }

// ── the handset seen through, on a canvas, with two things the shared view does not give by itself: `pose` may light
//    parts (phone.sel) and draw on the screen (phone.onScreen) for this view only (both are taken back as soon as the
//    view is drawn), and `after(phone)` runs in the same frame, while phone.project still answers for this view.
function seeThrough(canvas, { pose, screens, after }) {
  const v = xrayView(canvas, { pose, screens }), real = v.ctx;
  v.ctx = { clearRect: (...a) => real.clearRect(...a), drawImage: (...a) => { real.drawImage(...a); v.phone.sel = null; v.phone.onScreen = null; after(v.phone); } };
  return v;
}
// the size the handset may have on its canvas: `want` (1 = 16.4 of the view's 22.9), less where the canvas is narrow
const sizeOn = (canvas, want) => Math.min(want, (0.8 * canvas.clientWidth) / (0.3275 * Math.max(1, canvas.clientHeight)));
// a loop's own time: it starts when the picture comes into sight; held by ?tether-at=; without motion it stands near its end
function clock(every, rest) { let t0 = 0, last = -9; return (t) => { if (t - last > 0.4 || t < last) t0 = t; last = t; return AT >= 0 ? AT : still ? rest : (t - t0) % every; }; }
// where the stream goes inside the handset (its own centimetres, seen from the front: x to the right, y up): in at the
// left edge a little above the middle, up the side past the battery to the aerial clip at the board's corner, and into
// the radio's chip (WCN3950 in inside.js: big(-2.5, -1.3) on the board whose middle is at BY)
const INSIDE = [[-VW / 2, 0.3, 0], [-3.3, 1.5, -0.1], [-3.2, BY - 1.6, -0.1], [-2.2, BY + 0.5, -0.1], [-0.8, BY + 0.92, -0.1]];   // round sixteen: on to the processor (SOC in inside.js)
// a smooth line through the anchors (Catmull-Rom) as points a few pixels apart: out = [x, y, length so far, …];
// returns the length at every anchor
function through(an, out) { out.length = 0; const n = an.length, marks = [0]; let L = 0, px = 0, py = 0;
  for (let i = 0; i < n - 1; i++) { const p0 = an[Math.max(0, i - 1)], p1 = an[i], p2 = an[i + 1], p3 = an[Math.min(n - 1, i + 2)], seg = Math.max(6, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 4));
    for (let k = i ? 1 : 0; k <= seg; k++) { const t = k / seg, t2 = t * t, t3 = t2 * t, q = (j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3), x = q(0), y = q(1);
      if (out.length) L += Math.hypot(x - px, y - py); out.push(x, y, L); px = x; py = y; }
    marks.push(L); }
  return marks; }
// the stream: five fine lines of small dashes along that line, apart by `wide(s)` pixels at the length s, as far as
// `head` (0 to 1 of the length), the dashes travelling (`phase` pixels); soft where they begin and at their front
const LANES = [-2, -1, 0, 1, 2], DASH = 4.5, PERIOD = 13;
function stream(c, pts, o) { const n = pts.length / 3, L = pts[pts.length - 1], front = L * o.head; if (o.a <= 0.004 || front <= 1) return;
  c.lineCap = 'round'; c.lineWidth = 1.5; c.strokeStyle = o.hot;
  for (const lane of LANES) { let j = 0;
    for (let s = (((o.phase + (lane + 2) * 5.2) % PERIOD) + PERIOD) % PERIOD; s < front; s += PERIOD) { while (j < n - 2 && pts[3 * (j + 1) + 2] < s) j++;
      const s0 = pts[3 * j + 2], s1 = pts[3 * j + 5], f = (s - s0) / (s1 - s0 || 1), dx = pts[3 * j + 3] - pts[3 * j], dy = pts[3 * j + 4] - pts[3 * j + 1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, w = lane * o.wide(s), x = pts[3 * j] + dx * f - uy * w, y = pts[3 * j + 1] + dy * f + ux * w;
      c.globalAlpha = o.a * clamp(s / o.soft) * clamp((front - s) / 46 + (o.head >= 0.999 ? 1 : 0)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + ux * DASH, y + uy * DASH); c.stroke(); } }
  c.globalAlpha = 1; }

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
  violet.sheet.group.children.forEach((o) => { if (o.isMesh && o.renderOrder === 0) o.visible = false; });   // seen from its face: no part of the inside hides another, so all of it is drawn and the light can go through it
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

// the two new layouts' times, in seconds of their loop: the stream leaves (go) and takes `run`; the radio lights (lit);
// the screen comes on (face); all of it goes back (off); `rest` is where a loop stands without motion
const TIME = { a: { every: 9.8, go: 0.5, run: 2.6, lit: 3.0, face: 3.7, off: 8.3, rest: 6.6 }, b: { every: 10.6, go: 0.6, run: 2.8, lit: 3.3, face: 4.0, off: 9.0, rest: 7.2 } };
const PICTURE = {
  // ── a: the stream switches it on
  a(el, views, off, look) {
    const T = TIME.a, flow = $('.tether-flow', el), fc = flow.getContext('2d'), tags = $$('.tether-tag', el), xcv = $('.tether-cv.xr', el), mcv = $('.tether-cv.mine', el), time = clock(T.every, T.rest), pts = [], src = { x: 0, y: 0, h: 300, foot: 0, ok: false };
    let u = 0, tt = 0, k = 0;
    picture(views, mcv, (M, root, { THREE }) => { const O = M.mine.group; root.add(O); root.rotation.set(0, 0, 0); O.position.set(0, 0, 0); O.rotation.set(0, PI + 0.34, 0);
      return { az: 0, el: 0.06, reach: () => corners(THREE, O, MW, MH, MD, []),
        tick(t, camera, canvas) { O.updateMatrixWorld(true); M.vl.set(0, 0); M.ml.set(2.3, k);   // its lines turn to the accent where the stream leaves it
          const a = onCanvas(THREE, O, -1.5, 1.1, 0, camera, canvas), top = onCanvas(THREE, O, 0, MH / 2, 0, camera, canvas), foot = onCanvas(THREE, O, 0, -MH / 2, 0, camera, canvas);
          src.x = canvas.offsetLeft + a[0]; src.y = canvas.offsetTop + a[1]; src.h = foot[1] - top[1]; src.foot = canvas.offsetLeft + foot[0]; src.ok = true; } }; });
    const v = seeThrough(xcv, {
      pose(t) { tt = t; u = time(t); const on = 1 - smooth((u - T.off) / 1.1), lit = smooth((u - T.lit) / 0.6) * on, f = u > T.face + 0.5 ? WAVES[Math.floor((u - T.face - 0.5) / BEAT) % WAVES.length] : 0;
        k = smooth((u - T.go) / 0.8) * on; if (lit > 0.004) v.phone.sel = [0, 4, lit, lit * 0.55]; v.phone.onScreen = (sc) => screenMast(sc, still ? 3 : f);
        return { s: sizeOn(xcv, 1), y: 0.7, ry: 0.2 + (still || AT >= 0 ? 0 : 0.05 * Math.sin(t * 0.23)), xr: 0.5, face: smooth((u - T.face) / 0.9) * on }; },
      screens: () => ['home-many'],
      after(phone) { const { w, h, d } = fit(flow); fc.setTransform(d, 0, 0, d, 0, 0); fc.clearRect(0, 0, w / d, h / d);
        const ox = xcv.offsetLeft, oy = xcv.offsetTop, P = ([x, y, z]) => { const p = phone.project(x, y, z); return [ox + p.x, oy + p.y]; }, foot = P([0, -VH / 2, 0]);
        if (src.ok) { tags[0].style.transform = `translateX(${src.foot.toFixed(1)}px) translateX(-50%)`; } tags[1].style.transform = `translateX(${foot[0].toFixed(1)}px) translateX(-50%)`;
        if (!src.ok) return; const inside = INSIDE.map(P), E = inside[0], A = [src.x, src.y], gap = E[0] - A[0];
        const marks = through([A, [A[0] + gap * 0.5, lerp(A[1], E[1], 0.5) - gap * 0.07], ...inside], pts), sE = marks[2], L = marks[marks.length - 1], W0 = src.h * 0.05;
        stream(fc, pts, { head: smooth((u - T.go) / T.run), a: k, phase: still || AT >= 0 ? 0 : 80 * Math.sin(tt * 1.15), hot: look.hot || css('--accent', el), soft: 60, wide: (s) => (s < sE ? lerp(W0, 4.2, smooth(s / sE)) : lerp(4.2, 0.5, (s - sE) / (L - sE))) }); },
    });
    off.push(() => v.remove()); return [mcv];
  },
  // ── b: it wakes up
  b(el, views, off, look) {
    const T = TIME.b, flow = $('.tether-flow', el), fc = flow.getContext('2d'), from = $('.tether-from', el), xcv = $('.tether-cv.xr', el), time = clock(T.every, T.rest), pts = [];
    let u = 0, tt = 0, k = 0;
    const v = seeThrough(xcv, {
      pose(t) { tt = t; u = time(t); const on = 1 - smooth((u - T.off) / 1.2), lit = smooth((u - T.lit) / 0.6) * on, face = smooth((u - T.face) / 1.2) * on, ban = smooth((u - T.face - 0.9) / 0.7) * on, beat = Math.max(0, Math.floor((u - T.face - 1.6) / BEAT));
        k = smooth((u - T.go) / 0.8) * on; if (lit > 0.004) v.phone.sel = [0, 4, lit, lit * 0.55]; v.phone.onScreen = (sc) => screenOnline(sc, ban, still ? 3 : WAVES[beat % WAVES.length], still ? 1 : Math.floor(beat / 2) % 3);
        return { s: sizeOn(xcv, 1.14), y: 0.2, ry: 0.16 + (still || AT >= 0 ? 0 : 0.05 * Math.sin(t * 0.23)), xr: lerp(0.5, 0.42, face), face: lerp(0.13, 1, face) }; },
      screens: () => ['home-many'],
      after(phone) { const { w, h, d } = fit(flow); fc.setTransform(d, 0, 0, d, 0, 0); fc.clearRect(0, 0, w / d, h / d);
        const ox = xcv.offsetLeft, oy = xcv.offsetTop, P = ([x, y, z]) => { const p = phone.project(x, y, z); return [ox + p.x, oy + p.y]; }, inside = INSIDE.map(P), E = inside[0];
        const A = [from.offsetLeft + from.offsetWidth + 12, from.offsetTop + from.offsetHeight / 2], gap = E[0] - A[0], marks = through([A, [A[0] + gap * 0.5, lerp(A[1], E[1], 0.5) - gap * 0.05], ...inside], pts), sE = marks[2], L = marks[marks.length - 1];
        stream(fc, pts, { head: smooth((u - T.go) / T.run), a: k, phase: still || AT >= 0 ? 0 : 80 * Math.sin(tt * 1.15), hot: look.hot || css('--accent', el), soft: 30, wide: (s) => (s < sE ? lerp(6, 4.2, smooth(s / sE)) : lerp(4.2, 0.5, (s - sE) / (L - sE))) }); },
    });
    off.push(() => v.remove()); return [];
  },
  // ── c: the two together. The phone you have stands behind and to the left, its back to us; Violet in front, its
  //       screen on. They turn a little, as one thing. The light goes through both, left to right.
  c(el, views, off) {
    const pic = $('.tether-pic', el), tags = $$('.tether-tag', el), SWAY = 0.09;
    return [picture(views, fill($('canvas', pic), off), (M, root, { THREE }) => {
      const V = M.violet.group, O = M.mine.group; root.add(V, O); root.rotation.set(0, 0, 0);
      V.position.set(3.5, 0, 2.6); V.rotation.set(0, -0.34, 0); O.position.set(-3.1, (MH - VH) / 2, -4.2); O.rotation.set(0, PI + 0.5, 0); M.violet.P.screen.mat.opacity = 0.12;   // the screen is thin glass, nearly clear; the mast and its dots are a sheet of their own on it (drawn at full strength)
      if (!M.mast) { const cvs = document.createElement('canvas'); cvs.width = 360; cvs.height = 800; const tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); mesh.position.set(0, SY, 0.52); mesh.renderOrder = 9; V.add(mesh); M.mast = { tex, c: cvs.getContext('2d') }; M.violet.over = (sc) => { sc.fillStyle = S_GROUND; sc.fillRect(0, 0, 720, 1600); }; M.home._drawn = false; }
      return { az: 0.1, el: 0.07,
        reach() { const out = []; for (const a of [-SWAY, 0, SWAY]) { root.rotation.y = a; corners(THREE, V, VW, VH, VD, out); corners(THREE, O, MW, MH, MD, out); } root.rotation.y = 0; return out; },
        tick(t, camera, canvas) { { const tc = t === null ? 5 : t % 9, pw = smooth((tc - 2.5) / 1.1) * (1 - smooth((tc - 8.0) / 0.8)), n = Math.round(pw * 5), f = pw > 0.95 ? WAVES[Math.floor((tc - 3.6) / BEAT) % WAVES.length] : pw > 0.5 ? 1 : 0, key = n * 10 + f;
            if (key !== M.pk) { M.pk = key; const c = M.mast.c, ink = css('--ink', el) || '#1c1b19', hot = css('--accent', el) || S_HOT; c.clearRect(0, 0, 360, 800); mast(c, 180 - 58, 340 - 58, 116, t === null ? 3 : f, n > 0 ? ink : 'rgba(120, 118, 112, 0.7)', hot); for (let i = 0; i < 5; i++) { c.fillStyle = i < n ? hot : 'rgba(120, 118, 112, 0.45)'; c.beginPath(); c.arc(180 + (i - 2) * 13, 416, 3, 0, 7); c.fill(); } M.mast.tex.needsUpdate = true; } }
          M.violet.paint(); root.rotation.y = t === null ? 0 : Math.sin(t * 0.21) * SWAY; root.updateMatrixWorld(true);
          const [u0, k0] = t === null ? [0, 0] : pass(t, 9, 0.6, 3.4), [u1, k1] = t === null ? [0, 0] : pass(t, 9, 4.6, 3.4), u = k1 > 0 ? 1 - u1 : u0, k = Math.max(k0, k1), at = -9.5 + u * 19; M.ml.set(at, k); M.vl.set(at, k);   // the light goes over to Violet, and back to the phone you have, again and again
          const at2 = [[O, MH], [V, VH]].map(([o, h]) => onCanvas(THREE, o, 0, -h / 2, 0, camera, canvas));   // each name stands under its handset, on the line of the three facts
          at2.forEach(([x], i) => { tags[i].style.transform = `translateX(${x.toFixed(1)}px) translateX(-50%)`; }); } };
    })];
  },
};
{ const c0 = PICTURE.c; PICTURE.c = (el, views, off) => { off.push(() => { if (bench) bench.pk = -1; }); return c0(el, views, off); }; }

// round sixteen: the owner's choice stands first: the two drawings with the light going between them (was c); the two
// stream layouts follow
{ const M0 = { ...MARKUP }, P0 = { ...PICTURE }; MARKUP.a = M0.c; MARKUP.b = M0.a; MARKUP.c = M0.b; PICTURE.a = P0.c; PICTURE.b = P0.a; PICTURE.c = P0.b; }

export default {
  id: 'tether',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    // where the sentence stands in the picture (kept; ?tether-words=): at its foot, at its top, or large
    { let wv = 'foot'; try { const v = new URLSearchParams(location.search).get('tether-words') || localStorage.getItem('violet-tether-words'); if (['foot', 'top', 'large'].includes(v)) wv = v; } catch { /* no store */ }
      const show = () => { el.dataset.words = wv; el.querySelectorAll('[data-words]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.words === wv))); };
      el.addEventListener('click', (e) => { const b = e.target.closest('button[data-words]'); if (!b) return; wv = b.dataset.words; try { localStorage.setItem('violet-tether-words', wv); } catch { /* private window */ } show(); });
      new MutationObserver(show).observe(el, { childList: true, subtree: true }); show(); }
    let drawn = [], off = [], cur = 'a'; const look = { hot: '' };
    ctx.onLook(() => requestAnimationFrame(() => { look.hot = css('--accent', el); }));   // the stream's colour, read again when the look changes
    ctx.onLayout((v) => {
      for (const c of drawn) ctx.views.remove(c); for (const f of off) f(); off = [];
      cur = v; el.innerHTML = MARKUP[v]();
      drawn = PICTURE[v](el, ctx.views, off, look);
    });
    // other words: put into the layout that stands (nothing is built again, so the pictures go on)
    el.addEventListener('click', (e) => { const b = e.target.closest('button[data-copy]'); if (!b || b.dataset.copy === copy) return; setCopy(b.dataset.copy);
      $$('[data-h]', el).forEach((n) => { n.textContent = head(); }); $$('[data-b]', el).forEach((n) => { n.textContent = body(); });
      $$('.tether-copy button', el).forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.copy === copy))); });
  },
};
