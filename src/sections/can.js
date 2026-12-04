// What you can do with it: one large rounded card for each thing, each with the lit handset doing that thing.
// Three layouts (after the feature cards on Apple's iPhone pages, as quiet as oem.care):
//   a  row            the cards in one row that is moved sideways; under it a line of chips naming them and two round paddles
//   b  grid           two by two, the picture in the upper part of each card, its words under it
//   c  one at a time  four containers at the left, the one that is on open with its sentence; one large card at the right
// The parts are the design system's (DESIGN-SYSTEM.md): a card is a .media, a container a .cbox, with .chip and .paddle.
// The four pictures are made once and kept: a layout only gives each canvas a new place. Each is drawn only while seen.
//
// The agent's loop (8 s; ?can-at=1.3 in the link holds it at that second, to set a film of a hand over it):
//   0.00  rest on Home, the eye near the power key
//   1.10  first press: the key goes in over 110 ms, comes back over 110 ms; a ring leaves it at 1.21
//   1.46  second press, the same; its ring at 1.57
//   1.72  the edge of the screen lights (200 ms): the agent listens
//   2.00  the eye goes from the key to the whole screen (1.4 s)
//   3.70  the agent speaks (200 ms)
//   5.10  the handset turns toward the viewer (0.9 s); at 5.20 the agent's own screen comes (250 ms)
//   7.00  back: Home returns (300 ms), the handset turns back and the eye returns to the key (0.9 s)
import './can.css';
import { CAN, MAKE } from '../content.js';
import { $, $$, clamp, smooth, lerp, still, frame, dotPicture } from '../kit.js';

const CARDS = CAN.cards, N = CARDS.length, FOV = 24, TAN = Math.tan((FOV * Math.PI) / 360), PW = 7.5, PH = 16.4, PD = 0.83;
const HOLD = parseFloat(new URLSearchParams(location.search).get('can-at'));
const SAY = { agent: 'The Violet phone from its right side. Its power key is pressed twice, the edge of the screen lights, and the agent answers.',
  build: 'The Violet phone from the front. On its screen an app is asked for, written, built and put on Home.',
  store: `The Violet phone with the store on its screen, and beside it apps from the store: ${MAKE.store.map(([, n, by]) => `${n} by ${by}`).join(', ')}.`,
  os: 'The Violet phone, its screen changing: Home in the dark, the lock screen, the music player, the map.' };
export const AGENT = { loop: 8, press: [1.1, 1.46], down: 0.11, travel: 0.035, ring: 0.45, listen: 1.72, eye: [2.0, 1.4], speak: 3.7, turn: [5.1, 0.9], app: 5.2, back: 7.0 };

// how wide the handset is when it is turned
const wide = (ry) => PW * Math.abs(Math.cos(ry)) + PD * Math.abs(Math.sin(ry));
let epoch = 0;   // goes up whenever the places of things may have changed (a new layout, a new size, the fonts)

// The part of a canvas that is free for the handset: inside the card's padding, clear of the words where they lie over
// the picture and of the rows of apps. foot: the picture ends at the card's own foot, so the handset may be cut there.
function zoneOf(cv) {
  const vis = cv.parentElement, card = vis.closest('.can-card') || vis, r = cv.getBoundingClientRect(), w = r.width, h = r.height, p = parseFloat(getComputedStyle(vis).paddingTop) || 20, gap = p * 0.8;
  const Z = { l: p, t: p, r: w - p, b: h - p, foot: true, w, h, p, rows: null };
  if (card.getBoundingClientRect().bottom - r.bottom > 2) { Z.b = h - p * 0.2; Z.foot = false; }
  const words = $('.can-words', card); if (words && Z.foot) { const q = words.getBoundingClientRect(); if (q.width && q.top < r.bottom && q.bottom > r.top) Z.l = q.right - r.left + p * 1.3; }
  const rows = $('.can-apps', vis); if (rows && rows.offsetWidth) { const q = rows.getBoundingClientRect(); if (q.left + q.width / 2 > r.left + w / 2) { Z.r = q.left - r.left - gap; Z.rows = rows; } else { Z.l = Math.max(Z.l, q.right - r.left + gap); rows.style.right = ''; } }
  if (Z.r - Z.l < 40) { Z.l = p; Z.r = w - p; } if (Z.b - Z.t < 40) { Z.t = p; Z.b = h - p; }
  return Z;
}

// what every picture has: the lit scene, the handset, a camera that looks straight at it, and the free part of its canvas
function rig(cv, T) {
  const scene = T.lit(); scene.environmentIntensity = 0.75; const hs = T.handset(2); scene.add(hs.group);
  const camera = T.cam(FOV, 0, 0, 44); let Z = null, stamp = '';
  return { scene, camera, hs,
    zone() { const k = `${cv.clientWidth}x${cv.clientHeight}|${epoch}`; if (k !== stamp || !Z) { stamp = k; Z = zoneOf(cv); } return Z; },
    // where the camera stands so that the place (x, y, z) of the scene is at the pixel (px, py) of the canvas, at s pixels to a centimetre
    at(s, x, y, z, px, py, out) { const zc = Z.h / s / (2 * TAN), k = (s * zc) / (zc - z); return out.set(x - (px - Z.w / 2) / k, y + (py - Z.h / 2) / k, zc); },
    // the size at which the handset stands whole in the free part, turned by ry, with `room` centimetres kept free beside it
    whole(ry, room = 0) { return Math.max(1, Math.min((Z.r - Z.l) / ((wide(ry) + room) * 1.05), (Z.b - Z.t) / (PH * (1.02 + 0.06 * Math.abs(Math.sin(ry)))))); } };
}
// stills on the handset's screen, one fading into the next: put(a) shows still a; put(a, b, k) shows b over a at k
function stills(hs, names) {
  const ims = names.map((n) => Object.assign(new Image(), { src: `/screens/${n}.png` })), ok = (i) => i.complete && i.naturalWidth > 0, S = hs.P.screen; let was = '';
  return (a, b = a, k = 0) => { k = Math.round(clamp(k) * 40) / 40; if (k >= 1) { a = b; k = 0; } const id = `${a}|${k ? b : a}|${k}`; if (id === was || !ok(ims[a]) || (k && !ok(ims[b]))) return;
    S.ctx.globalAlpha = 1; S.ctx.drawImage(ims[a], 0, 0, 720, 1600); if (k) { S.ctx.globalAlpha = k; S.ctx.drawImage(ims[b], 0, 0, 720, 1600); S.ctx.globalAlpha = 1; } S.tex.needsUpdate = true; was = id; };
}
// a picture is made when it is first seen
const later = (make) => (view, T) => ({ scene: new T.THREE.Scene(), camera: T.cam(FOV, 0, 0, 44), tick() {}, lazy: () => make(view, T) });

const PICTURE = {
  // ── the agent: the power key twice, the edge of the screen, the agent's answer
  agent: (cv, ctx) => later((view, T) => {
    const { THREE } = T, R = rig(cv, T), { hs, camera } = R, put = stills(hs, ['home-many', 'agent-edge-listening', 'agent-edge-speaking', 'agent-app-talking']), A = AGENT;
    const RX = 0.03, RY0 = -0.86, RY1 = -0.3, ROOM = 2.8, key = hs.P.parts.power, kx0 = key.position.x, K = new THREE.Vector3(), e = new THREE.Euler(), near = new THREE.Vector3(), far = new THREE.Vector3();
    const REACH = (PW / 2 + (PD / 2) * Math.tan(-RY0) + PW / 2) * Math.cos(RY0) * 1.06;   // from the handset's left outline to the key, as seen
    // the key a little lighter than the edge it is in, and a lamp at the right for that edge, so that the key is seen
    key.material = key.material.clone(); key.material.color.set(0x58585e); key.material.metalness = 0.35; key.material.roughness = 0.34;
    const lamp = new THREE.DirectionalLight(0xffffff, 2.2); lamp.position.set(16, 5, 12); R.scene.add(lamp);
    // the rings that leave the key: fine, flat on the handset's side, in the accent; one for each press
    const SEG = 72, hot = T.hotM.clone(); hot.transparent = true; hot.side = THREE.DoubleSide; hot.depthWrite = false;
    const rings = A.press.map(() => { const g = new THREE.BufferGeometry(), pos = new Float32Array((SEG + 1) * 6), idx = []; for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, hot.clone()); m.frustumCulled = false; m.visible = false; m.position.set(PW / 2 + 0.05, key.position.y, 0); m.rotation.y = Math.PI / 2; hs.group.add(m); return { m, pos, g }; });
    ctx.onLook((L) => rings.forEach((r) => r.m.material.color.set(L.accent)));
    const ring = (r, u, th) => { if (u <= 0 || u >= 1) { r.m.visible = false; return; } const o = 1 - (1 - u) ** 3, rad = lerp(0.24, 1.55, o), a = rad - th / 2, b = rad + th / 2;
      for (let i = 0; i <= SEG; i++) { const an = (i / SEG) * Math.PI * 2, c = Math.cos(an), s = Math.sin(an); r.pos.set([c * a * 0.62, s * a, 0, c * b * 0.62, s * b, 0], i * 6); }   // longer along the key than across it
      r.g.attributes.position.needsUpdate = true; r.m.material.opacity = (1 - u) ** 1.5; r.m.visible = true; };
    const press = (u, t0) => smooth((u - t0) / A.down) * (1 - smooth((u - t0 - A.down) / A.down)), fade = (u, t0, d) => (u - t0) / d;
    let t0 = 0, last = -9; const spot = cv.canKey = { u: 0, x: 0, y: 0, size: 0 };
    return { scene: R.scene, camera, tick(t) {
      if (t - last > 0.4 || t < last) t0 = t; last = t; const u = HOLD >= 0 ? HOLD % A.loop : still ? 6.4 : (t - t0) % A.loop, Z = R.zone();
      // the key and its rings
      key.position.x = kx0 - A.travel * (press(u, A.press[0]) + press(u, A.press[1]));
      // the screen
      if (u < A.speak) put(0, 1, fade(u, A.listen, 0.2)); else if (u < A.app) put(1, 2, fade(u, A.speak, 0.2)); else if (u < A.back) put(2, 3, fade(u, A.app, 0.25)); else put(3, 0, fade(u, A.back, 0.3));
      // the handset turns toward the viewer for the agent's own screen, and back
      const home = 1 - smooth((u - A.back) / 0.9), turned = smooth((u - A.turn[0]) / A.turn[1]) * home, out = smooth((u - A.eye[0]) / A.eye[1]) * home;
      hs.group.rotation.set(RX, lerp(RY0, RY1, turned), 0);
      // the eye: near the key (the handset's head whole, its foot cut by the card's own foot), then the whole handset with room at its right
      const s0 = R.whole(RY1, ROOM), zw = Z.r - Z.l, sN = Math.min(s0 * 1.5, zw / (REACH + ROOM)), kx = Z.l + REACH * sN + (zw - (REACH + ROOM) * sN) / 2, zN = Z.h / sN / (2 * TAN);
      K.set(PW / 2 + 0.03, key.position.y, 0).applyEuler(e.set(RX, RY0, 0)); const mag = zN / (zN - K.z), ky = Z.t + (PH / 2 - key.position.y) * sN * mag; R.at(sN, K.x, K.y, K.z, kx, ky, near); R.at(s0, 0, 0, 0, (Z.l + Z.r) / 2 - (ROOM * s0) / 2, (Z.t + Z.b) / 2, far);
      const eye = Z.foot ? out : 1; camera.position.lerpVectors(near, far, eye);   // where the words are under the picture the handset stays whole
      const th = 1.6 / lerp(sN, s0, eye); rings.forEach((r, i) => ring(r, (u - A.press[i] - A.down) / A.ring, th));
      // where the key is in the canvas while it is pressed, as parts of its width and height, and how many pixels a centimetre is there (for the film of a hand)
      const m0 = far.z / (far.z - K.z); spot.u = u; spot.x = Z.foot ? kx / Z.w : 0.5 + ((K.x - far.x) * s0 * m0) / Z.w; spot.y = Z.foot ? ky / Z.h : 0.5 - ((K.y - far.y) * s0 * m0) / Z.h; spot.size = Z.foot ? sN * mag : s0 * m0;
    } };
  }),
  // ── any app: the film of one being made, on the handset seen from the front
  build: (cv) => later((view, T) => {
    const R = rig(cv, T), { hs, camera } = R, put = stills(hs, ['home-many']), v = new T.THREE.Vector3();
    const film = Object.assign(document.createElement('video'), { muted: true, playsInline: true, loop: true, preload: 'auto', src: '/film/build.mp4' }); let on = true, shown = false;
    const sync = () => { if (on && !still) film.play().catch(() => {}); else film.pause(); };
    new IntersectionObserver(([en]) => { on = en.isIntersecting; sync(); }).observe(cv); document.addEventListener('visibilitychange', () => { if (document.hidden) film.pause(); else sync(); });
    if (still) film.addEventListener('loadedmetadata', () => { film.currentTime = 15.6; }, { once: true });
    sync();
    return { scene: R.scene, camera, tick(t) { const Z = R.zone(), ry = -0.06 + Math.sin(t * 0.35) * 0.05; hs.group.rotation.set(0.02, ry, 0);
      camera.position.copy(R.at(R.whole(0.11), 0, 0, 0, (Z.l + Z.r) / 2, (Z.t + Z.b) / 2, v));
      if (film.readyState > 1) { if (!shown) { hs.show(film); shown = true; } hs.paint(); } else put(0); } };
  }),
  // ── the store: its screen on the handset, turned the other way, toward the rows of apps
  store: (cv) => later((view, T) => {
    const R = rig(cv, T), { hs, camera } = R, put = stills(hs, ['store']), v = new T.THREE.Vector3();
    let was = null, s = 1, x = 0;
    return { scene: R.scene, camera, tick(t) { const Z = R.zone(), ry = 0.28 + Math.sin(t * 0.3) * 0.035; hs.group.rotation.set(0.02, ry, 0);
      if (Z !== was) { was = Z; s = R.whole(0.32); x = (Z.l + Z.r) / 2;
        // the rows at its right: the handset and the rows stand together in the middle of the card
        if (Z.rows) { const rw = Z.rows.offsetWidth, gap = Z.p * (Z.w < 420 ? 0.8 : 1.5), inner = Z.w - 2 * Z.p; s = Math.max(1, Math.min((inner - rw - gap) / (wide(0.32) * 1.05), (Z.b - Z.t) / (PH * 1.04))); const pw = wide(0.32) * s * 1.05, side = Math.max(0, (inner - pw - gap - rw) / 2); x = Z.p + side + pw / 2; Z.rows.style.right = `${Math.round(Z.p + side)}px`; } }
      camera.position.copy(R.at(s, 0, 0, 0, x, (Z.t + Z.b) / 2, v)); put(0); } };
  }),
  // ── your own OS: its screens one after another, the handset turning a few degrees with each
  os: (cv) => later((view, T) => {
    const R = rig(cv, T), { hs, camera } = R, NAMES = ['home-dark', 'lock-screen', 'music-player', 'maps-dark'], TURN = [-0.2, -0.07, 0.07, -0.07], EACH = 2.8, put = stills(hs, NAMES), v = new T.THREE.Vector3(); let t0 = 0, last = -9;
    return { scene: R.scene, camera, tick(t) { if (t - last > 0.4 || t < last) t0 = t; last = t; const Z = R.zone(), u = (t - t0) / EACH, i = Math.floor(u) % NAMES.length, j = (i + 1) % NAMES.length, f = (u % 1) * EACH;
      put(i, j, (f - (EACH - 0.6)) / 0.6); hs.group.rotation.set(0.02, lerp(TURN[i], TURN[j], smooth((f - (EACH - 1.1)) / 1.1)), 0);
      camera.position.copy(R.at(R.whole(0.2), 0, 0, 0, (Z.l + Z.r) / 2, (Z.t + Z.b) / 2, v)); } };
  }),
};

// the short name of each card, for the chips under the row
const CHIP = { agent: 'an agent', build: 'any app', store: 'an open store', os: 'your own OS' };
const words = (c) => `<div class="can-words"><h3>${c.name}</h3><p>${c.text}</p></div>`;
const slot = (c) => `<div class="can-vis" data-slot="${c.id}" role="img" aria-label="${SAY[c.id]}"></div>`;
const card = (c) => `<article class="can-card media" data-id="${c.id}">${slot(c)}${words(c)}</article>`;

const BUILD = {
  a: () => `<div class="can-rail"><div class="can-row" tabindex="0" role="group" aria-label="What you can do with it: four cards. The arrow keys move them.">${CARDS.map(card).join('')}</div>
    <div class="can-nav"><div class="can-chips">${CARDS.map((c, i) => `<button type="button" class="chip" aria-pressed="${!i}" aria-label="${c.name}" data-i="${i}">${CHIP[c.id]}</button>`).join('')}</div>
      <div class="can-pads"><button type="button" class="paddle back" aria-label="the card before" data-d="-1"></button><button type="button" class="paddle" aria-label="the next card" data-d="1"></button></div></div></div>`,
  b: () => `<div class="can-grid">${CARDS.map(card).join('')}</div>`,
  c: () => `<div class="can-one"><ul class="can-list">${CARDS.map((c, i) => `<li class="cbox"><button type="button" data-i="${i}" aria-expanded="false" aria-controls="can-fold-${c.id}">${c.name}</button><div class="can-fold" id="can-fold-${c.id}"><div><p>${c.text}</p></div></div></li>`).join('')}</ul>
    <div class="can-card can-stage media">${CARDS.map(slot).join('')}</div></div>`,
};

const WIRE = {
  // the row: the paddles and the chips follow the scroll; a chip or a card that is not in front brings its card to the
  // margin; a mouse can take the row and pull it; the arrow keys move it. A finger moves it as it moves any page.
  a(body, off) {
    const row = $('.can-row', body), cards = $$('.can-card', row), strip = $('.can-chips', body), chips = $$('.chip', strip), pads = $$('.paddle', body); let cur = -1, raf = 0;
    const max = () => row.scrollWidth - row.clientWidth, stops = () => { const m = max(); return cards.map((c) => Math.min(c.offsetLeft - cards[0].offsetLeft, m)); };
    const at = () => { const x = row.scrollLeft, S = stops(); let k = 0; S.forEach((s, i) => { if (Math.abs(s - x) < Math.abs(S[k] - x)) k = i; }); return k; };
    // the line of chips, where it is longer than its place: the chip that is on is brought to the middle; an end that has more is faded
    const more = () => { const x = strip.scrollLeft, m = strip.scrollWidth - strip.clientWidth; strip.dataset.more = m < 2 ? '' : `${x > 2 ? 'l' : ''}${x < m - 2 ? 'r' : ''}`; };
    const mark = () => { raf = 0; const k = at(), x = row.scrollLeft; if (k !== cur) { const first = cur < 0; cur = k; chips.forEach((c, i) => c.setAttribute('aria-pressed', i === k));
        const c = chips[k]; strip.scrollTo({ left: c.offsetLeft - (strip.clientWidth - c.offsetWidth) / 2, behavior: still || first ? 'auto' : 'smooth' }); }
      pads[0].disabled = x <= 2; pads[1].disabled = x >= max() - 2; more(); };
    const to = (left) => row.scrollTo({ left, behavior: still ? 'auto' : 'smooth' });
    const step = (d) => { const x = row.scrollLeft, S = stops(), next = d > 0 ? S.find((s) => s > x + 2) : [...S].reverse().find((s) => s < x - 2); if (next !== undefined) to(next); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(mark); };
    row.addEventListener('scroll', onScroll, { passive: true }); strip.addEventListener('scroll', more, { passive: true });
    pads.forEach((b) => b.addEventListener('click', () => step(+b.dataset.d))); chips.forEach((c) => c.addEventListener('click', () => to(stops()[+c.dataset.i])));
    row.addEventListener('keydown', (e) => { const k = { ArrowRight: () => step(1), ArrowLeft: () => step(-1), Home: () => to(0), End: () => to(max()) }[e.key]; if (k) { e.preventDefault(); k(); } });
    // pulled with a mouse: the row follows the pointer; let go, it goes on to the nearest card in the way it was moving
    let drag = null, settle = 0, pulled = 0;
    const free = () => { clearTimeout(settle); row.classList.remove('can-pulled'); };
    const down = (e) => { if (e.pointerType !== 'mouse' || e.button) return; drag = { x: e.clientX, left: row.scrollLeft, moved: false, v: 0, lx: e.clientX, lt: e.timeStamp }; };
    const move = (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) < 5) return; if (!drag.moved) { drag.moved = true; clearTimeout(settle); row.classList.add('can-pulled'); getSelection()?.removeAllRanges(); }
      const dt = Math.max(1, e.timeStamp - drag.lt); drag.v = lerp(drag.v, (e.clientX - drag.lx) / dt, 0.5); drag.lx = e.clientX; drag.lt = e.timeStamp; row.scrollLeft = drag.left - dx; };
    const up = (e) => { if (!drag) return; const d = drag; drag = null; if (!d.moved) return; pulled = e.timeStamp; const x = clamp(row.scrollLeft - d.v * 220, 0, max()), S = stops(); let k = 0; S.forEach((s, i) => { if (Math.abs(s - x) < Math.abs(S[k] - x)) k = i; });
      to(S[k]); settle = setTimeout(free, 700); };
    row.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); row.addEventListener('scrollend', () => { if (!drag) free(); });
    row.addEventListener('dragstart', (e) => e.preventDefault());
    // a card that shows at the edge: pressed, it comes to the front
    cards.forEach((c, i) => c.addEventListener('click', (e) => { if (i !== cur && e.timeStamp - pulled > 60) to(stops()[i]); }));
    const ro = new ResizeObserver(mark); ro.observe(row); ro.observe(strip); mark();
    off.push(() => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(settle); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
  },
  b() {},
  // one at a time: the container that is on is open with its sentence, its picture is in the card; it goes on by itself until one is pressed
  c(body, off) {
    const items = $$('.can-list li', body), keys = $$('.can-list button', body), slots = $$('.can-stage .can-vis', body), timers = slots.map(() => 0); let cur = -1, auto = !still, clock = 0, on = false;
    const show = (k) => { if (k === cur) return; const was = cur; cur = k; clock = 0;
      items.forEach((li, i) => { li.classList.toggle('on', i === k); keys[i].setAttribute('aria-expanded', i === k); });
      slots.forEach((s, i) => { clearTimeout(timers[i]); if (i === k) { s.classList.add('shown'); if (was < 0) s.classList.add('on'); else { void s.offsetWidth; s.classList.add('on'); } } else { s.classList.remove('on'); if (i === was && !still) timers[i] = setTimeout(() => s.classList.remove('shown'), 340); else s.classList.remove('shown'); } }); };
    keys.forEach((b) => b.addEventListener('click', () => { auto = false; show(+b.dataset.i); }));
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { threshold: 0.35 }); io.observe($('.can-stage', body));
    off.push(frame((t, dt) => { if (!auto || !on || document.hidden) return; clock += dt; if (clock >= AGENT.loop) show((cur + 1) % N); }), () => { io.disconnect(); timers.forEach(clearTimeout); });
    show(0);
  },
};

export default {
  id: 'can',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    el.innerHTML = `<div class="sec-head keyed"><h2>${CAN.head}</h2><div class="layouts" data-layouts="can"></div><p class="body">${CAN.body}</p></div><div class="can-body"></div>`;
    const body = $('.can-body', el); let off = [];
    // the four pictures, and the rows of apps that stand beside the store's handset: made once, moved from layout to layout
    const pics = Object.fromEntries(CARDS.map((c) => { const cv = document.createElement('canvas'); cv.className = 'can-cv'; cv.setAttribute('aria-hidden', 'true'); ctx.views.add(cv, PICTURE[c.id](cv, ctx)); return [c.id, cv]; }));
    const apps = document.createElement('div'); apps.className = 'can-apps'; apps.setAttribute('aria-hidden', 'true');
    apps.innerHTML = `<p class="print"><span>in the store</span><span>have it</span></p><ul>${MAKE.store.map(([icon, name, by, n]) => `<li><canvas data-dots="${icon}"></canvas><b>${name}</b><span>by ${by}</span><em>${n.toLocaleString('en-US')}</em></li>`).join('')}</ul>`;
    let dotted = false;
    const again = () => { epoch++; }; new ResizeObserver(again).observe(el); document.fonts.ready.then(again);
    ctx.onLayout((v) => {
      off.forEach((f) => f()); off = []; Object.values(pics).forEach((cv) => cv.remove()); apps.remove();
      body.innerHTML = BUILD[v]();
      $$('.can-vis', body).forEach((s) => { s.append(pics[s.dataset.slot]); if (s.dataset.slot === 'store') s.append(apps); });
      if (!dotted) { dotted = true; $$('canvas[data-dots]', apps).forEach((c) => dotPicture(c, c.dataset.dots, '--ink')); }
      WIRE[v](body, off); again();
    });
  },
};
