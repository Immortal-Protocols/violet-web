// What you can do with it: one large rounded card for each thing, each with the handset doing that thing, its own
// screen on its face. A card that comes into view opens seen through (the scanner's picture of xray.js) and within
// half a second stands there solid, its screen plain to read; it stays so. Every card has a screen of its own and a
// framing of its own (written in can.css), so the four are plainly four things. Four layouts, all moved through sideways:
//   a  row          wide cards in one row from the page's left margin: the words at the upper left in the first third,
//                   the handset on the second third; two paddles under the row at its right end
//   b  centre       the card in view stands in the middle; its neighbours are a little smaller and dimmer (by how far
//                   they are from the middle, transform and opacity only); under the row a pill of chips naming the cards
//   c  close        wide cards from the left margin, the handset very close; under the row's left end the control:
//                   a pill of dots, the one in view drawn out to a bar, and two round paddles beside it
//   d  tall         tall narrow cards from the left margin; the words at the top of a card, the handset large under
//                   them; under the row the pill of dots at the left and the paddles at the right
// The four pictures are made once and kept: each is a "stage" (a canvas of the scanner's view that fills its card), and
// a layout only gives each stage a new place. Where the handset stands in a card is written in can.css (--f how high it
// is as a part of the card's height, --cx --cy its middle, --ry --rz a turn).
// One handset is drawn for all the stages (xray.js), so drawing is rationed here: a stage is drawn while it opens, when
// something about it changed, and while its card is in view (two such a frame at most, in turn). The others keep the
// picture they have. ?can-scan=1 in the link keeps the handset seen through (to compare).
//
// The agent's loop (8 s; ?can-at=1.3 in the link holds it at that second, to set a film of a hand over it). The power
// key's place is shown by a short stroke in the accent along the edge, and a press by a fine ring that goes out from
// there. Both lie over the canvas.
//   0.00  rest on Home, the handset turned so that its right edge is toward the eye
//   0.80  the stroke at the key comes
//   1.10  first press: the stroke goes in over 110 ms, comes back over 110 ms; a ring leaves it at 1.21
//   1.46  second press, the same; its ring at 1.57
//   1.72  the edge of the screen lights (200 ms): the agent listens; the stroke goes
//   3.70  the agent speaks (200 ms)
//   5.10  the handset turns toward the viewer (0.9 s); at 5.20 the agent's own screen comes (250 ms)
//   7.00  back: Home returns (300 ms), the handset turns back (0.9 s)
import './can.css';
import { CAN, MAKE } from '../content.js';
import { $, $$, clamp, smooth, lerp, still, frame, dotPicture } from '../kit.js';
import { xrayView } from '../xray.js';

const CARDS = CAN.cards, PW = 7.5, PH = 16.4;
// the scanner's view: its eye stands 46 from the handset and sees 28 degrees, so the view is 22.9 high. The handset
// is PH high and PW wide.
const EYE = 46, VIEW = 2 * EYE * Math.tan((28 * Math.PI) / 360);
const Q = new URLSearchParams(location.search), HOLD = parseFloat(Q.get('can-at')), qn = (n, d) => (Q.has(n) ? parseFloat(Q.get(n)) : d);
const SAY = { agent: 'The Violet phone, from its right side. Its power key is pressed twice, the edge of its screen lights, and the agent answers.',
  build: 'The Violet phone, from the front. On its screen an app is asked for, written, built and put on Home.',
  store: `The Violet phone, with the store on its screen. Apps from the store: ${MAKE.store.map(([, n, by]) => `${n} by ${by}`).join(', ')}.`,
  os: 'The Violet phone, its screen changing: the music player, the map, the lock screen, Home in the dark.' };
export const AGENT = { loop: 8, press: [1.1, 1.46], down: 0.11, ring: 0.55, listen: 1.72, speak: 3.7, turn: [5.1, 0.9], app: 5.2, back: 7.0 };

// The handset in a stage, at every moment: where it stands (the card's own measures, from can.css), its slow turning
// to and fro (SWAY about its own turn, once in 9 s, with a little nodding; on a clock of its own that stands while the
// stage is not drawn, so it goes on from where it was), and how it is drawn. It opens seen through (scan 1, no screen)
// and over CLEAR seconds becomes the solid handset (scan 0), whose screen is plain. Without motion it is solid at once.
const SWAY = 0.22, CLEAR = 0.45, SCAN = qn('can-scan', 0), XR = [qn('can-xr0', 0.85), qn('can-xr1', 0.16)], XR_LIGHT = qn('can-xr1', 0.07), FACE = [0, qn('can-scan', 0) > 0.5 ? 1 : 0], FRAME0 = { f: 0.8, cx: 0.5, cy: 0.5, ry: 0, rz: 0 };
let DARK = true; const LIGHT = qn('can-light', 0.2), RIM = qn('can-rim', 0.4), ENV = qn('can-env', 0);
function live(stage, cv, sway = SWAY, ph = 0) {
  let cm = 0, lt = 0, own = 0; stage.canK = 0;
  return (t, dt, ry, rx = 0.03) => {
    const F = stage.canFrame || FRAME0, w = cv.clientWidth || 1, h = cv.clientHeight || 1, now = performance.now(), d = Math.min(0.1, (now - lt) / 1000); lt = now; own += d;
    stage.canK = still ? 1 : clamp(stage.canK + d / CLEAR); const e = smooth(stage.canK);
    const s = (F.f * VIEW) / PH, x = (F.cx - 0.5) * VIEW * (w / h), y = (0.5 - F.cy) * VIEW, a = still ? 0 : (own * Math.PI * 2) / 9 + ph;
    const c = (h * s) / VIEW; if (Math.abs(c - cm) > 0.01) { cm = c; stage.style.setProperty('--cm', `${c.toFixed(2)}px`); }
    // seen from the eye in the middle of the view, a handset that stands to one side is turned toward it again
    return { s, x, y, rz: F.rz, ry: ry + F.ry - Math.atan(x / EYE) + (still ? 0 : Math.sin(a) * sway), rx: rx + (still ? 0 : Math.sin(a * 0.62 + 1) * 0.05 * (sway / SWAY)), light: LIGHT, rim: RIM, env: ENV, scan: lerp(1, SCAN, e), xr: lerp(XR[0], DARK ? XR[1] : XR_LIGHT, e), face: lerp(FACE[0], FACE[1], e) };
  };
}

// stills on the handset's screen, one going into the next: [a] or [a, b, how far]
const mix = (a, b, k) => (k <= 0 ? [a] : k >= 1 ? [b] : [a, b, k]);
const PICTURE = {
  // ── the agent: the power key twice, the edge of the screen, the agent's answer
  agent(stage) {
    const cv = $('canvas', stage), key = $('.can-key', stage), bar = $('i', key), rings = $$('circle', key), A = AGENT, RY0 = -0.7, RY1 = -0.26, KX = PW / 2 + 0.06, KY = 1.25, at = live(stage, cv, 0.1);
    const press = (u, t0) => smooth((u - t0) / A.down) * (1 - smooth((u - t0 - A.down) / A.down)), on = rings.map(() => false);
    let t0 = 0, last = -9, u = 0, lit0 = -1; const spot = stage.canKey = { u: 0, x: 0, y: 0, size: 0 };
    return xrayView(cv, {
      pose(t, dt) {
        if (t - last > 0.4 || t < last) t0 = t; last = t; u = HOLD >= 0 ? HOLD % A.loop : still ? 6.4 : (t - t0) % A.loop;
        // the handset turns toward the viewer for the agent's own screen, and back; it keeps one size and one place
        const P = at(t, dt, lerp(RY0, RY1, smooth((u - A.turn[0]) / A.turn[1]) * (1 - smooth((u - A.back) / 0.9)))), w = cv.clientWidth, h = cv.clientHeight;
        // where the key is in the stage: the handset is turned (ry), leant (rz), tipped (rx), made its size, put in its place, and seen by the scanner's eye
        const x0 = KX * Math.cos(P.ry), z0 = -KX * Math.sin(P.ry), x1 = x0 * Math.cos(P.rz) - KY * Math.sin(P.rz), y1 = x0 * Math.sin(P.rz) + KY * Math.cos(P.rz), y2 = y1 * Math.cos(P.rx) - z0 * Math.sin(P.rx), z2 = y1 * Math.sin(P.rx) + z0 * Math.cos(P.rx);
        const m = EYE / (EYE - P.s * z2), px = (m * h) / VIEW, kx = w / 2 + (P.x + P.s * x1) * px, ky = h / 2 - (P.y + P.s * y2) * px; key.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
        // its stroke: there from a little before the first press until the agent listens, going in with each press. Its rings.
        const p = press(u, A.press[0]) + press(u, A.press[1]), lit = smooth((u - A.press[0] + 0.3) / 0.25) * (1 - smooth((u - A.listen) / 0.5)), o = lit * (0.6 + 0.4 * Math.min(1, p));
        if (o !== lit0) { lit0 = o; bar.style.opacity = o.toFixed(3); } if (o > 0) bar.style.transform = `translateX(${(-2 * p).toFixed(2)}px)`;
        rings.forEach((c, i) => { const q = (u - A.press[i] - A.down) / A.ring; if (q <= 0 || q >= 1) { if (on[i]) { on[i] = false; c.style.opacity = 0; } return; } on[i] = true;
          c.style.transform = `scale(${lerp(0.13, 1, 1 - (1 - q) ** 3).toFixed(3)})`; c.style.opacity = ((1 - q) ** 1.5).toFixed(3); });
        // where the key is, as parts of the stage's width and height, and how many pixels a centimetre is there (for the film of a hand)
        spot.u = u; spot.x = kx / w; spot.y = ky / h; spot.size = P.s * px;
        return P;
      },
      screens() { const k = (t0, d) => (u - t0) / d;
        return u < A.speak ? mix('home-many', 'agent-edge-listening', k(A.listen, 0.2)) : u < A.app ? mix('agent-edge-listening', 'agent-edge-speaking', k(A.speak, 0.2)) : u < A.back ? mix('agent-edge-speaking', 'agent-app-talking', k(A.app, 0.25)) : mix('agent-app-talking', 'home-many', k(A.back, 0.3)); },
    });
  },
  // ── any app: the film of one being made, on the handset seen nearly from the front
  build(stage) { const cv = $('canvas', stage), at = live(stage, cv, SWAY, 1.3); return xrayView(cv, { pose: (t, dt) => at(t, dt, -0.1), screens: () => [still ? 'home-many' : 'build.mp4'] }); },
  // ── the store: its screen on the handset
  store(stage) { const cv = $('canvas', stage), at = live(stage, cv, SWAY, 2.9); return xrayView(cv, { pose: (t, dt) => at(t, dt, -0.16), screens: () => ['store'] }); },
  // ── your own OS: its screens one after another, the handset turning a few degrees with each
  os(stage) {
    const NAMES = ['music-player', 'maps-dark', 'lock-screen', 'home-dark'], TURN = [-0.2, -0.07, 0.07, -0.07], EACH = 2.8, cv = $('canvas', stage), at = live(stage, cv, 0.16, 4.4); let t0 = 0, last = -9, i = 0, j = 1, f = 0;
    return xrayView(cv, {
      pose(t, dt) { if (t - last > 0.4 || t < last) t0 = t; last = t; const u = still ? 0 : (t - t0) / EACH; i = Math.floor(u) % NAMES.length; j = (i + 1) % NAMES.length; f = (u % 1) * EACH; return at(t, dt, lerp(TURN[i], TURN[j], smooth((f - (EACH - 1.1)) / 1.1))); },
      screens: () => mix(NAMES[i], NAMES[j], (f - (EACH - 0.6)) / 0.6),
    });
  },
};
// the key's place on the agent's stage: the stroke, and a ring for each press
const KEY = '<div class="can-key"><i></i><svg viewBox="-50 -50 100 100"><circle r="50"/><circle r="50"/></svg></div>';
// a short name for each card, for the chips that are its controls
const SHORT = { agent: 'agent', build: 'apps', store: 'store', os: 'your os' };

const words = (c) => `<div class="can-words"><h3>${c.name}</h3><p>${c.text}</p></div>`;
const slot = (c) => `<div class="can-vis" data-slot="${c.id}" role="img" aria-label="${SAY[c.id]}"></div>`;
const card = (c) => `<article class="can-card media" data-id="${c.id}">${slot(c)}${words(c)}</article>`;
const row = () => `<div class="can-row" tabindex="0" role="group" aria-label="What you can do with it: four cards. The arrow keys move them.">${CARDS.map(card).join('')}</div>`;
const pad = (d) => `<button type="button" class="paddle${d < 0 ? ' back' : ''}" aria-label="${d < 0 ? 'the card before' : 'the next card'}" data-d="${d}"></button>`;
const chips = (cls) => `<div class="can-chips ${cls}">${CARDS.map((c) => `<button type="button" class="chip" aria-pressed="false">${SHORT[c.id]}</button>`).join('')}</div>`;
// the pill of dots: one for each place the row stops at (made when the row is measured); the one in view is drawn out to a bar
const dots = '<div class="can-dots" role="group" aria-label="where the row is"></div>';

const BUILD = {
  a: () => `${row()}<div class="can-nav"><div class="can-pads">${pad(-1)}${pad(1)}</div></div>`,
  b: () => `${row()}<div class="can-nav">${chips('can-pill')}</div>`,
  c: () => `${row()}<div class="can-nav">${dots}${pad(-1)}${pad(1)}</div>`,
  d: () => `${row()}<div class="can-nav">${dots}<div class="can-pads">${pad(-1)}${pad(1)}</div></div>`,
};

// A row of cards moved sideways (scroll-snap; a mouse can take it and pull it; the arrow keys move it; a finger moves it
// as it moves any page). The paddles, the chips and the dots follow the scroll.
//   from the left (a, c, d): the first card starts on the page's left margin; a card is in view when most of it is on the page
//   centre (b): the card in view is the one nearest the middle; a card is made smaller and dimmer by how far it is from
//   the middle, and drawn in toward it so that the gaps between the cards stay one size
// The row is measured when its size changes, never while it moves: a scroll reads one number (how far the row has been
// moved) and writes transforms and opacities.
const DOT = 8, BAR = 28, DGAP = 8;
function wireRow(body, off, { centre = false, small = 0, dim = 0 } = {}) {
  const row = $('.can-row', body), cards = $$('.can-card', row), stages = cards.map((c) => $('.can-stage', c)), pads = $$('.paddle', body), keys = $$('.can-chips button', body), dotBox = $('.can-dots', body);
  let raf = 0, G = null, marks = [], was = [];
  function measure() {
    const W = row.clientWidth, M = Math.max(0, row.scrollWidth - W), w = cards[0].offsetWidth, cs = getComputedStyle(row), gap = parseFloat(cs.columnGap) || 8, m = parseFloat(cs.paddingLeft) || 0, lefts = cards.map((c) => c.offsetLeft);
    const stops = lefts.map((l) => clamp(centre ? l + w / 2 - W / 2 : l - lefts[0], 0, M)), uniq = stops.filter((s, i) => !i || s - stops[i - 1] > 2);
    G = { W, M, w, gap, m, lefts, stops, uniq };
    if (dotBox && marks.length !== uniq.length) {
      dotBox.innerHTML = uniq.map((s) => `<button type="button" aria-label="go to: ${SHORT[CARDS[stops.findIndex((x) => Math.abs(x - s) <= 2)].id]}"><i></i><i></i><i></i></button>`).join(''); dotBox.style.width = `${(uniq.length - 1) * (DOT + DGAP) + BAR}px`;
      marks = $$('button', dotBox).map((b, i) => { b.addEventListener('click', () => to(G.uniq[i])); return [b, ...$$('i', b)]; });
    }
    mark();
  }
  function mark() { raf = 0; if (!G) return; const { W, M, w, gap, m, lefts, uniq } = G, x = row.scrollLeft; let cur = -1;
    if (centre) { const mid = x + W / 2; let near = 1e9;
      lefts.forEach((l, i) => { const d = (l + w / 2 - mid) / (w + gap), n = Math.abs(d), c = cards[i]; if (n < near) { near = n; cur = i; }
        if (small) c.style.transform = `translate3d(${(-Math.sign(d) * w * small * (n < 1 ? (n * n) / 2 : n - 0.5)).toFixed(1)}px, 0, 0) scale(${(1 - small * Math.min(1, n)).toFixed(4)})`;
        if (dim) c.style.setProperty('--o', (1 - dim * Math.min(1, n)).toFixed(3)); });
      cards.forEach((c, i) => { if (was[i] !== (i === cur)) { was[i] = i === cur; c.classList.toggle('on', was[i]); stages[i].canOn = was[i]; } });
    } else lefts.forEach((l, i) => { const a = l - x, on = Math.min(a + w, W - m) - Math.max(a, m) > w * 0.7; if (on && cur < 0) cur = i; if (was[i] !== on) { was[i] = on; cards[i].classList.toggle('on', on); stages[i].canOn = on; } });
    keys.forEach((b, i) => b.setAttribute('aria-pressed', i === cur));
    // the dots: how far between two stops the row is; the nearer a dot, the longer it is drawn and the darker
    if (marks.length) { let k = 0; while (k < uniq.length - 2 && x > uniq[k + 1]) k++; const p = uniq.length > 1 ? k + clamp((x - uniq[k]) / (uniq[k + 1] - uniq[k])) : 0; let at = 0;
      marks.forEach(([b, , mid2, end], i) => { const a = clamp(1 - Math.abs(p - i)), len = DOT + (BAR - DOT) * a; b.style.transform = `translate3d(${at.toFixed(2)}px, 0, 0)`; b.style.opacity = (0.3 + 0.7 * a).toFixed(3);
        mid2.style.transform = `scaleX(${(len - DOT).toFixed(2)})`; end.style.transform = `translate3d(${(len - DOT).toFixed(2)}px, 0, 0)`; b.setAttribute('aria-current', a > 0.5); at += len + DGAP; }); }
    if (pads.length) { pads[0].disabled = x <= 2; pads[1].disabled = x >= M - 2; } }
  const to = (left) => row.scrollTo({ left, behavior: still ? 'auto' : 'smooth' });
  const step = (d) => { const x = row.scrollLeft, S = G.uniq, next = d > 0 ? S.find((s) => s > x + 2) : [...S].reverse().find((s) => s < x - 2); if (next !== undefined) to(next); };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(mark); };
  row.addEventListener('scroll', onScroll, { passive: true });
  pads.forEach((b) => b.addEventListener('click', () => step(+b.dataset.d)));
  keys.forEach((b, i) => b.addEventListener('click', () => to(G.stops[i])));
  row.addEventListener('keydown', (e) => { const k = { ArrowRight: () => step(1), ArrowLeft: () => step(-1), Home: () => to(0), End: () => to(G.M) }[e.key]; if (k) { e.preventDefault(); k(); } });
  // pulled with a mouse: the row follows the pointer; let go, it goes on to the nearest stop in the way it was moving.
  // The row's own snapping is off while it is held and until it has come to rest (a snap that came back while it was
  // still on its way made it jump).
  let drag = null, settle = 0, pulled = 0;
  const free = () => { clearTimeout(settle); row.classList.remove('can-pulled'); };
  const down = (e) => { if (e.pointerType !== 'mouse' || e.button) return; drag = { x: e.clientX, left: row.scrollLeft, moved: false, v: 0, lx: e.clientX, lt: e.timeStamp }; };
  const move = (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) < 5) return; if (!drag.moved) { drag.moved = true; clearTimeout(settle); row.classList.add('can-pulled'); getSelection()?.removeAllRanges(); }
    const dt = Math.max(1, e.timeStamp - drag.lt); drag.v = lerp(drag.v, (e.clientX - drag.lx) / dt, 0.5); drag.lx = e.clientX; drag.lt = e.timeStamp; row.scrollLeft = drag.left - dx; };
  const up = (e) => { if (!drag) return; const d = drag; drag = null; if (!d.moved) return; pulled = e.timeStamp; const x = clamp(row.scrollLeft - d.v * 220, 0, G.M), S = G.uniq; let k = 0; S.forEach((s, i) => { if (Math.abs(s - x) < Math.abs(S[k] - x)) k = i; });
    if (Math.abs(S[k] - row.scrollLeft) < 1) return free(); to(S[k]); settle = setTimeout(free, 'onscrollend' in window ? 2400 : 900); };
  const rest = () => { if (!drag) free(); };
  row.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); row.addEventListener('scrollend', rest);
  row.addEventListener('dragstart', (e) => e.preventDefault());
  // a card that is not the one in view: pressed, it comes to the front
  cards.forEach((c, i) => c.addEventListener('click', (e) => { if (!c.classList.contains('on') && e.timeStamp - pulled > 60) to(G.stops[i]); }));
  const ro = new ResizeObserver(measure); ro.observe(row); measure();
  off.push(() => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(settle); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
}

const WIRE = {
  a: (body, off) => wireRow(body, off),
  b: (body, off) => wireRow(body, off, { centre: true, small: 0.07, dim: 0.32 }),
  c: (body, off) => wireRow(body, off),
  d: (body, off) => wireRow(body, off),
};

export default {
  id: 'can',
  layouts: ['a', 'b', 'c', 'd'],
  mount(el, ctx) {
    el.innerHTML = `<div class="sec-head keyed"><h2>${CAN.head}</h2><div class="layouts" data-layouts="can"></div><p class="body">${CAN.body}</p></div><div class="can-body"></div>`;
    const body = $('.can-body', el); let off = [];
    // the four pictures, and the rows of apps that stand under the store's words in a wide card of the row: made once, moved from layout to layout
    const pics = Object.fromEntries(CARDS.map((c) => { const st = document.createElement('div'); st.className = 'can-stage'; st.setAttribute('aria-hidden', 'true'); st.innerHTML = `<canvas class="can-cv"></canvas>${c.id === 'agent' ? KEY : ''}`; return [c.id, st]; }));
    const views = Object.fromEntries(CARDS.map((c) => [c.id, PICTURE[c.id](pics[c.id])]));
    // Rationing. xray.js draws every view whose `seen` is true, each frame, with the one handset. Here `seen` is made
    // to answer "is it on the page, and is it its turn": always while a stage opens or has changed (canDirty frames),
    // and for the stages whose cards are in view two a frame at most, in turn. The rest keep their last picture.
    const list = CARDS.map((c) => { const st = pics[c.id], v = views[c.id]; st.canReal = false; st.canGo = false; st.canDirty = 3;
      Object.defineProperty(v, 'seen', { configurable: true, get: () => st.canReal && st.canGo, set: (x) => { st.canReal = !!x; } }); return st; });
    const dirty = (n = 3) => list.forEach((st) => { st.canDirty = n; }); let turn = 0;
    frame(() => { const live = []; for (const st of list) { const cv = st.firstChild; st.canGo = false; if (!st.canReal || !st.isConnected) continue;
        const d = Math.min(devicePixelRatio || 1, 2); if (st.canK < 1 || st.canDirty > 0 || cv.width !== Math.round(cv.clientWidth * d)) { st.canGo = true; if (st.canDirty > 0) st.canDirty--; } else if (st.canOn && !still) live.push(st); }
      turn++; live.forEach((st, i) => { if (live.length <= 2 || (i + turn) % live.length < 2) st.canGo = true; }); });
    // the film of an app being made plays while its card is on the page, and rests while it is away
    if (!still) frame(() => { const f = views.build.phone.film('build.mp4'); if (!f) return; if (pics.build.canReal && pics.build.canOn && !document.hidden) { if (f.paused) f.play().catch(() => {}); } else if (!f.paused) f.pause(); });
    const apps = document.createElement('ul'); apps.className = 'can-apps'; apps.setAttribute('aria-hidden', 'true');
    apps.innerHTML = MAKE.store.map(([icon, name, by, n]) => `<li><b>${name}</b><span>by ${by} · ${n.toLocaleString('en-US')}</span><canvas data-dots="${icon}"></canvas></li>`).join('');
    let dotted = false;
    // where the handset stands in each card: read from can.css, again whenever the page's measure changes
    const again = () => { $$('.can-vis', body).forEach((vis) => { const cs = getComputedStyle(vis), n = (p, d) => { const v = parseFloat(cs.getPropertyValue(p)); return Number.isFinite(v) ? v : d; };
      pics[vis.dataset.slot].canFrame = { f: n('--f', 0.8), cx: n('--cx', 0.5), cy: n('--cy', 0.5), ry: n('--ry', 0), rz: n('--rz', 0) }; }); dirty(); };
    new ResizeObserver(again).observe(el); ctx.onLook((L) => { DARK = !!L.dark; dirty(8); });
    ctx.onLayout((v) => {
      off.forEach((f) => f()); off = []; Object.values(pics).forEach((st) => { st.remove(); st.canOn = false; }); apps.remove();
      body.innerHTML = BUILD[v]();
      $$('.can-vis', body).forEach((s) => { s.append(pics[s.dataset.slot]); if (v === 'a' && s.dataset.slot === 'store') s.closest('.can-card').append(apps); });
      if (!dotted) { dotted = true; $$('canvas[data-dots]', apps).forEach((c) => dotPicture(c, c.dataset.dots, '--ink')); }
      WIRE[v](body, off); again();
    });
  },
};
