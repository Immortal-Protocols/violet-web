// Where our kernel is used, besides us: five machines drawn seen-through (ours, a quadcopter, a cross-domain guard,
// a satellite, a robot arm), each with its name and a sentence. Three ways of laying them out:
//   a  a strip of five tall plates; the one under the pointer is wider. Its words are one block that sits on the
//      plate's foot, the container's padding at its left, right and under it: a shut plate shows the name alone, the
//      open one the name and under it the sentence; the block grows upward and the drawing gives way
//   b  the four machines that are not ours, as four equal cards: the drawing, the name, the sentence
//   c  the words beside the picture: the five as a list of rows at the left (the one chosen is open, its sentence under
//      its name), and one large plate at the right with the chosen machine drawn large
// One scale of type (a name 20 to 24 px light, a sentence 15 px grey), one padding round the words and round every
// drawing (in a the container's own, in b and c that plus 8), 8 px between plates.
// Every drawing is framed for the seat it is in: the camera is put where the whole machine, through all of its
// movement, just fills the seat, and the canvas is kept at whole pixels so no line is scaled.
import './uses.css';
import { USES } from '../content.js';
import { $, $$, frame, rise } from '../kit.js';
import { buildPhone, W, H, D, R, SW, SH, SY, IX, IY, RY, RING, flat, rr } from '../model.js';
import { buildInside } from '../inside.js';
import { layoutKeys } from '../look.js';

const PI = Math.PI, LIST = USES.list, AIR = 0.03, span = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
// How each machine is looked at: from where (az round it, el above it, in radians), how it turns as time passes, the
// angles that turning goes through (or 'round'), and the moments of its own movement that the framing must hold.
// Not all of them go round: ours shows its back, the satellite drifts, the arm only works.
const SHOT = {
  phone: { az: 0.26, el: 0.16, turn: (t) => PI + 0.62 * Math.sin(t * 0.24), sweep: [PI - 0.62, PI + 0.62], times: [0] },
  heli: { az: 0.65, el: 0.46, turn: (t) => 0.5 + t * 0.2, sweep: 'round', times: span(0, 7, 12) },
  guard: { az: 0.65, el: 0.62, turn: (t) => 0.5 + t * 0.15, sweep: 'round', times: [0] },
  sat: { az: 0, el: 0.4, turn: (t) => 0.12 + 0.3 * Math.sin(t * 0.17), sweep: [-0.18, 0.42], times: span(0, 20.3, 10) },
  arm: { az: 0.65, el: 0.3, turn: () => 0.75, sweep: [0.75, 0.75], times: span(0, 88, 64) },
};
// what changes with the shape of the plate: in a tall one the flat machines are seen from higher up and the satellite stands on end
const KIND = { tall: { heli: { el: 0.95 }, guard: { el: 1.02 }, sat: { roll: -1.08 } } };

// ── the bench: one model of each machine, shared by every plate that shows it; a camera for each plate
let theBench = null;
function bench(views) {
  const { THREE, pen, DRAW, Sheet, veil } = views.tools, made = {}, sets = {}; let last = 0;
  // our own handset as a drawing, as scenes.js draws it (handsetSheet), but without the lid of the shield over the
  // processor: seen from the back that lid stands in front of the one part in the accent, and hid it
  function handset() {
    const P = buildPhone({ anisotropy: 1 }), I = buildInside({ anisotropy: 1 }), all = new THREE.Group(); all.add(P.group, I.group); all.updateMatrixWorld(true);
    const d = new Sheet(pen), m4 = new THREE.Matrix4(), out = new THREE.ExtrudeGeometry(rr(W, H, R), { depth: D, bevelEnabled: false, curveSegments: 16 }); out.translate(0, 0, -D / 2); d.add(out, { as: 'hull', th: 30 });
    d.add(flat(SW, SH, 0.62), { at: [0, SY, D / 2 + 0.012], as: 'hull' }); for (const dy of [RY, -RY]) d.add(new THREE.CylinderGeometry(RING, RING, 0.1, 36), { at: [IX, IY + dy, -D / 2 - 0.1], rot: [PI / 2, 0, 0], as: 'hull' });
    I.group.traverse((o) => { if (!o.isMesh || o === I.die || o === I.lid) return; const as = o === I.soc ? 'hot' : 'inner'; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); d.addAt(o.geometry, m4, as, 30); } else d.addAt(o.geometry, o.matrixWorld, as, 30); });
    d.done(); d.group.add(veil()); all.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) { for (const k of ['map', 'bumpMap', 'normalMap']) m[k]?.dispose?.(); m.dispose(); } if (o.geometry) o.geometry.dispose(); });
    return { group: d.group, tick() {} };
  }
  // points on a sphere, as directions; of a cloud of points, those that reach furthest in each direction (its hull, near enough)
  const dirs = (K) => (sets[K] ||= (() => { const a = new Float32Array(K * 3 + 18); a.set([1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1]); for (let i = 0; i < K; i++) { const y = 1 - (2 * (i + 0.5)) / K, r = Math.sqrt(1 - y * y), f = i * 2.39996323; a.set([Math.cos(f) * r, y, Math.sin(f) * r], 18 + i * 3); } return a; })());
  function furthest(a, K) {
    const n = Math.floor(a.length / 3); if (n <= K) return Float32Array.from(a); const D = dirs(K), m = D.length / 3, best = new Float32Array(m).fill(-Infinity), at = new Int32Array(m), step = Math.max(1, Math.ceil(n / 24000));
    for (let i = 0; i < n; i += step) { const x = a[3 * i], y = a[3 * i + 1], z = a[3 * i + 2]; for (let k = 0, j = 0; k < m; k++, j += 3) { const s = x * D[j] + y * D[j + 1] + z * D[j + 2]; if (s > best[k]) { best[k] = s; at[k] = i; } } }
    const set = [...new Set(at)], out = new Float32Array(set.length * 3); set.forEach((i, o) => { out[3 * o] = a[3 * i]; out[3 * o + 1] = a[3 * i + 1]; out[3 * o + 2] = a[3 * i + 2]; }); return out;
  }
  function build(name) {
    const m = name === 'phone' ? handset() : DRAW[name](pen), root = new THREE.Group(), scene = new THREE.Scene(), S = SHOT[name], lines = [], all = []; root.add(m.group); scene.add(root);
    m.group.traverse((o) => { const a = o.isLineSegments2 ? o.geometry.attributes.instanceStart.data.array : o.isLineSegments ? o.geometry.attributes.position.array : null; if (a && a.length) lines.push([o, furthest(a, 64)]); });
    // everywhere its lines get to, through its own movement
    for (const t of S.times) { m.tick(t); root.updateMatrixWorld(true); const one = [];
      for (const [o, p] of lines) { const e = o.matrixWorld.elements; for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; one.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); } }
      const f = S.times.length > 1 ? furthest(one, 128) : one; for (let i = 0; i < f.length; i++) all.push(f[i]); }
    const reach = furthest(all, 320); return { m, root, scene, reach };
  }
  const get = (name) => { if (made[name]) return made[name]; const now = performance.now(); if (now - last < 24) return null; made[name] = build(name); last = performance.now(); return made[name]; };   // one new model a frame at most
  // made ahead of being seen, one in each idle moment
  function warm(names) { const idle = window.requestIdleCallback || ((f) => setTimeout(f, 80)), next = () => { const n = names.find((x) => !made[x]); if (!n) return; get(n); idle(next, { timeout: 1200 }); }; idle(next, { timeout: 1200 }); }

  // what a plate shows: machine `name`, framed for a plate of that `kind`. Given to views.add(canvas, …).
  function shot(name, kind) {
    return (view) => {
      const S = { ...SHOT[name], ...((KIND[kind] || {})[name] || {}) }, camera = new THREE.PerspectiveCamera(22, 1, 1, 8000), V = THREE.Vector3;
      // the eye's own axes: toward the machine, to the right, up (the picture may be rolled)
      const ce = Math.cos(S.el), f = new V(-ce * Math.sin(S.az), -Math.sin(S.el), -ce * Math.cos(S.az)), r0 = new V().crossVectors(f, new V(0, 1, 0)).normalize(), u0 = new V().crossVectors(r0, f), roll = S.roll || 0;
      const R = r0.clone().multiplyScalar(Math.cos(roll)).addScaledVector(u0, Math.sin(roll)), U = u0.clone().multiplyScalar(Math.cos(roll)).addScaledVector(r0, -Math.sin(roll)), C = new V();
      let M = null, px = null, py = null, pz = null, aspect = 0, z0 = 0;
      // every place its lines get to, through every angle it turns to, as the eye sees it: across, up, away
      function reach() { const P = M.reach, n = P.length / 3, A = S.sweep === 'round' ? span(0, PI * 2, 37).slice(1) : S.sweep[0] === S.sweep[1] ? [S.sweep[0]] : span(S.sweep[0], S.sweep[1], 9); px = new Float32Array(n * A.length); py = new Float32Array(n * A.length); pz = new Float32Array(n * A.length); let o = 0, lo = Infinity, hi = -Infinity;
        for (const a of A) { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < n; i++, o++) { const x = P[3 * i] * c + P[3 * i + 2] * s, y = P[3 * i + 1], z = -P[3 * i] * s + P[3 * i + 2] * c; px[o] = x * R.x + y * R.y + z * R.z; py[o] = x * U.x + y * U.y + z * U.z; pz[o] = x * f.x + y * f.y + z * f.z; if (pz[o] < lo) lo = pz[o]; if (pz[o] > hi) hi = pz[o]; } } z0 = (lo + hi) / 2; }
      // the eye is put as near as keeps all of that inside the plate less its air, and moved until what it sees is centred
      function place() { const tv = Math.tan((camera.fov * PI) / 360) * (1 - 2 * AIR), th = tv * aspect, n = px.length; let cx = 0, cy = 0, D = 1;
        for (let k = 0; k < 7; k++) { D = 0; for (let i = 0; i < n; i++) { const d = Math.max(Math.abs(px[i] - cx) / th, Math.abs(py[i] - cy) / tv) - (pz[i] - z0); if (d > D) D = d; }
          let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (let i = 0; i < n; i++) { const w = D + pz[i] - z0, x = (px[i] - cx) / w, y = (py[i] - cy) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } cx += ((x0 + x1) / 2) * D; cy += ((y0 + y1) / 2) * D; }
        C.set(0, 0, 0).addScaledVector(R, cx).addScaledVector(U, cy).addScaledVector(f, z0); camera.up.copy(U); camera.position.copy(C).addScaledVector(f, -D); camera.lookAt(C); camera.near = Math.max(1, D * 0.05); camera.far = D * 4 + 400; camera.updateProjectionMatrix(); }
      return { scene: new THREE.Scene(), camera, drawing: true, tick(t) {
        if (!M) { M = get(name); if (!M) return; view.scene = M.scene; reach(); aspect = 0; }
        if (camera.aspect !== aspect) { aspect = camera.aspect; place(); }
        M.root.rotation.y = S.turn(t); M.m.tick(t);
        // a small picture is drawn with a lighter hand (the pens are shared: they are put back when it is drawn)
        const k = Math.min(1, Math.max(0, (Math.min(view.w, view.h) - 200) / 320)), was = pen.inner.opacity; pen.hull.linewidth *= 0.72 + 0.28 * k; pen.hotL.linewidth *= 0.8 + 0.2 * k; pen.inner.opacity = was * (0.62 + 0.38 * k); M.scene.onAfterRender = () => { pen.inner.opacity = was; };
      } };
    };
  }
  return { shot, warm };
}

// ── the canvases: each sits in a seat and is kept at the seat's size in whole pixels, at a whole pixel of the page
const MAXW = 1400, MAXH = 940, snap = (v) => { const d = Math.min(devicePixelRatio || 1, 2); return Math.round(v * d) / d - v; };   // what brings a place on the page to a whole pixel of the screen
function seatAll(el) { for (const s of $$('.uses-seat', el)) { const r = s.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; const w = Math.min(MAXW, Math.floor(r.width)), h = Math.min(MAXH, Math.floor(r.height)), x = snap(r.left + scrollX) + Math.floor((r.width - w) / 2), y = snap(r.top + scrollY) + Math.floor((r.height - h) / 2), k = `${w}|${h}|${x.toFixed(2)}|${y.toFixed(2)}`;
  if (s.dataset.k === k) continue; s.dataset.k = k; for (const c of s.children) { c.style.width = `${w}px`; c.style.height = `${h}px`; c.style.left = `${x.toFixed(2)}px`; c.style.top = `${y.toFixed(2)}px`; } } }

const BARS = matchMedia('(max-width: 1279px)');   // below this the strip of layout a is turned: five bars one under another (see uses.css)
const head = `<header class="sec-head keyed rise"><h2>${USES.head}</h2><div class="layouts" data-layouts="uses"></div></header>`;
const seat = (spec, kind, hidden = false) => `<canvas data-use="${spec}" data-kind="${kind}" aria-hidden="true"${hidden ? ' hidden' : ''}></canvas>`;
// The parts are the design system's (DESIGN-SYSTEM.md): a plate that holds a drawing is a .media.
const MARKUP = {
  a: () => `${head}<div class="uses-a rise">${LIST.filter((u) => u.spec !== 'phone').map((u, i) => `<article class="uses-plate media${i ? '' : ' on'}" data-i="${i}" tabindex="0"><div class="uses-seat">${seat(u.spec, BARS.matches ? 'bar' : 'tall')}</div><div class="uses-text"><h3>${u.name}</h3><div class="uses-open"><b class="uses-one" aria-hidden="true">${u.name}</b><p>${u.text}</p></div></div></article>`).join('')}</div>`,
  c: () => `${head}<div class="uses-c rise"><div class="uses-list">${LIST.map((u, i) => `<article class="uses-row cbox${i ? '' : ' on'}" data-i="${i}" tabindex="0"><h3>${u.name}</h3><p>${u.text}</p></article>`).join('')}</div><div class="uses-stage media"><div class="uses-seat">${seat(LIST[0].spec, 'stage')}</div></div></div>`,
  b: () => `${head}<div class="uses-b rise">${LIST.filter((u) => u.spec !== 'phone').map((u) => `<article class="uses-plate media"><div class="uses-seat">${seat(u.spec, 'card')}</div><h3>${u.name}</h3><p>${u.text}</p></article>`).join('')}</div>`,
};

export default {
  id: 'uses',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    const B = (theBench ||= bench(ctx.views)); let off = [], shown = false;
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { shown = true; io.disconnect(); B.warm([...new Set($$('canvas[data-use]', el).map((c) => c.dataset.use))]); } }, { rootMargin: '1400px' }).observe(el);
    const ro = new ResizeObserver(() => seatAll(el)); addEventListener('resize', () => seatAll(el)); el.addEventListener('transitionend', (e) => { if (e.propertyName === 'transform') seatAll(el); });

    let cur = null; BARS.addEventListener('change', () => { if (cur === 'a') { lay('a'); layoutKeys(el); rise(el); } });
    ctx.onLayout((v) => { lay(v); });
    function lay(v) {
      cur = v; for (const f of off) f(); off = []; for (const c of $$('canvas[data-use]', el)) ctx.views.remove(c); ro.disconnect();
      el.innerHTML = MARKUP[v]();
      for (const s of $$('.uses-seat', el)) ro.observe(s); seatAll(el);
      for (const c of $$('canvas[data-use]', el)) ctx.views.add(c, B.shot(c.dataset.use, c.dataset.kind));
      if (shown) B.warm([...new Set($$('canvas[data-use]', el).map((c) => c.dataset.use))]);

      if (v === 'a') {
        // the plate under the pointer (or tapped, or reached with the keyboard) is the wide one. While the widths change, the seats are measured before each picture is drawn.
        const plates = $$('.uses-plate', el), strip = $('.uses-a', el); let until = 0;
        // The words sit on the foot. What that needs is measured here, when the strip's width changes and never while a
        // plate moves: how high a name is set in a shut plate's width (h), on the open plate's (one), and the open block
        // (name and sentence). From these: how far the name rises as its plate opens (--dy: by what the block grows),
        // the room kept under the drawings of the shut plates (--ts: the tallest shut name, so the drawings stand on
        // one line) and under the open one's (--to). A name of one line is the same in both states (.uses-same).
        const words = plates.map((p) => [$('h3', p), $('.uses-one', p), $('.uses-open', p)]);
        const measure = () => { if (BARS.matches) return; const hs = words.map(([h, one, open]) => [h.offsetHeight, one.offsetHeight, open.offsetHeight]), ts = Math.max(...hs.map((x) => x[0]));
          plates.forEach((p, i) => { const [h, one, open] = hs[i]; p.style.setProperty('--dy', `${open - h}px`); p.style.setProperty('--to', `${Math.max(open, ts)}px`); p.classList.toggle('uses-same', Math.abs(h - one) < 2); });
          strip.style.setProperty('--ts', `${ts}px`); until = performance.now() + 900; };
        const mo = new ResizeObserver(measure); mo.observe(strip); off.push(() => mo.disconnect()); document.fonts?.ready.then(() => { if (strip.isConnected) measure(); });
        let cur = 0, hands = 0; const pick = (i) => { cur = i; plates.forEach((p, j) => p.classList.toggle('on', j === i)); until = performance.now() + 900; };
        // it plays through them by itself, one every three and a half seconds, while nobody's pointer is on the strip
        strip.addEventListener('pointerenter', () => { hands = 1; }); strip.addEventListener('pointerleave', () => { hands = 0; });
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { const timer = setInterval(() => { if (!strip.isConnected) return clearInterval(timer); const r = strip.getBoundingClientRect(); if (!hands && !BARS.matches && r.top < innerHeight && r.bottom > 0 && !document.hidden) pick((cur + 1) % plates.length); }, 3500); off.push(() => clearInterval(timer)); }
        plates.forEach((p, i) => { p.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(i); }); p.addEventListener('click', () => pick(i)); p.addEventListener('focus', () => pick(i)); });
        off.push(frame(() => { if (performance.now() < until) seatAll(el); }));
      }
      if (v === 'c') {
        // the row under the pointer (or tapped, or reached with the keyboard) is the open one, and its machine is the one
        // drawn: the new drawing comes over the old one, which is then taken away
        const rows = $$('.uses-row', el), st = $('.uses-stage .uses-seat', el), timers = []; let cur = 0;
        const pick = (i) => { if (i === cur) return; cur = i; rows.forEach((r, j) => r.classList.toggle('on', j === i));
          const old = [...st.children], c = document.createElement('canvas'); c.dataset.use = LIST[i].spec; c.dataset.kind = 'stage'; c.setAttribute('aria-hidden', 'true'); c.className = 'uses-in'; st.append(c); delete st.dataset.k; seatAll(el);
          ctx.views.add(c, B.shot(c.dataset.use, 'stage')); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.remove('uses-in')));
          for (const o of old) { o.classList.add('uses-out'); timers.push(setTimeout(() => { ctx.views.remove(o); o.remove(); }, 460)); } };
        rows.forEach((r, i) => { r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(i); }); r.addEventListener('click', () => pick(i)); r.addEventListener('focus', () => pick(i)); });
        off.push(() => timers.forEach(clearTimeout));
      }
    }
  },
};
