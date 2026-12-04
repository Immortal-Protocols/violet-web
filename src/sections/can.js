// What you can do with it: one large rounded card for each thing, each with the handset doing that thing, its own
// screen on its face. A card that comes into view opens seen through (the scanner's picture of xray.js) and within
// half a second stands there solid, its screen plain to read; it stays so. Every card has a screen of its own and a
// framing of its own (written in can.css), so the five are plainly five things. The fifth is Lastbook: an app that is
// on the phone (what is said of it is what the phone system's notes say, faceplate/docs/research/maps-analysis.md: an
// offline survival library whose map set is what Maps shows: help, water, supplies, food, with no network).
// Four layouts, all moved through sideways:
//   a  row          wide cards in one row from the page's left margin: the words at the upper left in the first third,
//                   the handset on the second third; two paddles under the row at its right end
//   b  centre       an endless row: the card in view stands in the middle with cards at both its sides, and the row
//                   goes round both ways without an end; the neighbours are a little smaller and dimmer (by how far
//                   they are from the middle, transform and opacity only); under the row a pill of chips naming the cards
//   c  close        wide cards from the left margin, the handset very close; under the row's left end the control:
//                   a pill of dots, the one in view drawn out to a bar, and two round paddles beside it
//   d  tall         tall narrow cards from the left margin; the words at the top of a card, the handset large under
//                   them; under the row the pill of dots at the left and the paddles at the right
// The five pictures are made once and kept: each is a "stage" (a canvas of the scanner's view that fills its card), and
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
import { $, $$, clamp, smooth, lerp, still, frame, dotPicture, liquid } from '../kit.js';
import { xrayView } from '../xray.js';

// Lastbook's card is written here (content.js has the other four)
const LASTBOOK = { id: 'lastbook', name: 'Lastbook, and what is not here yet.', text: 'Apps you find nowhere else are easy to make here. No restrictions, no developer account, no review.' };
const CARDS = [...CAN.cards, LASTBOOK], PW = 7.5, PH = 16.4;
// the scanner's view: its eye stands 46 from the handset and sees 28 degrees, so the view is 22.9 high. The handset
// is PH high and PW wide.
const EYE = 46, VIEW = 2 * EYE * Math.tan((28 * Math.PI) / 360);
const Q = new URLSearchParams(location.search), HOLD = parseFloat(Q.get('can-at')), qn = (n, d) => (Q.has(n) ? parseFloat(Q.get(n)) : d);
const SAY = { agent: 'The Violet phone, from its right side. Its power key is pressed twice, the edge of its screen lights, and the agent answers.',
  build: 'The Violet phone, from the front. On its screen an app is asked for, written, built and put on Home.',
  store: `The Violet phone, with the store on its screen. Apps from the store: ${MAKE.store.map(([, n, by]) => `${n} by ${by}`).join(', ')}.`,
  os: 'The Violet phone, its screen changing: the music player, the settings, the lock screen, Home in the dark.',
  lastbook: 'The Violet phone with Lastbook’s map on its screen: streets, a river, round markers that count the places, and under the map the keys all, help, water, supplies and food.' };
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
    const NAMES = ['music-player', 'updates-verifying', 'lock-screen', 'home-dark'], TURN = [-0.2, -0.07, 0.07, -0.07], EACH = 2.8, cv = $('canvas', stage), at = live(stage, cv, 0.16, 4.4); let t0 = 0, last = -9, i = 0, j = 1, f = 0;
    return xrayView(cv, {
      pose(t, dt) { if (t - last > 0.4 || t < last) t0 = t; last = t; const u = still ? 0 : (t - t0) / EACH; i = Math.floor(u) % NAMES.length; j = (i + 1) % NAMES.length; f = (u % 1) * EACH; return at(t, dt, lerp(TURN[i], TURN[j], smooth((f - (EACH - 1.1)) / 1.1))); },
      screens: () => mix(NAMES[i], NAMES[j], (f - (EACH - 0.6)) / 0.6),
    });
  },
  // ── Lastbook: its map on the handset (the still of Maps), the handset turned a little the other way
  lastbook(stage) { const cv = $('canvas', stage), at = live(stage, cv, SWAY, 5.6); return xrayView(cv, { pose: (t, dt) => at(t, dt, 0.14), screens: () => ['maps-dark'] }); },
};
// Lastbook's map is a dark picture of little contrast, and the handset's screen is shown in the page's two colours
// (model.js: dark takes one, light the other), in which its streets were lost. So before it is shown its ground is
// taken to black and what stands on it is made 3.3 times as light: the streets are fine lines, the markers solid,
// the words plain. (Two fills of the screen's canvas when the picture is put on it; the still itself is as it is.)
const lift = (sc) => { for (const [op, v] of [['lighten', 'rgb(41, 39, 37)'], ['difference', 'rgb(41, 39, 37)'], ['color-dodge', 'rgb(223, 223, 223)']]) { sc.globalCompositeOperation = op; sc.fillStyle = v; sc.fillRect(0, 0, 720, 1600); } sc.globalCompositeOperation = 'source-over'; };
// the key's place on the agent's stage: the stroke, and a ring for each press
const KEY = '<div class="can-key"><i></i><svg viewBox="-50 -50 100 100"><circle r="50"/><circle r="50"/></svg></div>';
// a short name for each card, for the chips that are its controls
const SHORT = { agent: 'agent', build: 'apps', store: 'store', os: 'your os', lastbook: 'lastbook' };

const words = (c) => `<div class="can-words"><h3>${c.name}</h3><p>${c.text}</p></div>`;
const slot = (c) => `<div class="can-vis" data-slot="${c.id}" role="img" aria-label="${SAY[c.id]}"></div>`;
const card = (c) => `<article class="can-card media" data-id="${c.id}">${slot(c)}${words(c)}</article>`;
const row = () => `<div class="can-row" tabindex="0" role="group" aria-label="What you can do with it: five cards. The arrow keys move them.">${CARDS.map(card).join('')}</div>`;
const pad = (d) => `<button type="button" class="paddle${d < 0 ? ' back' : ''}" aria-label="${d < 0 ? 'the card before' : 'the next card'}" data-d="${d}"></button>`;
// the pill's dark mark is put under the chosen name (the pill's own style moves it there)
const slides = new WeakMap();
const slide = (keys, cur) => { const box = keys[0] && keys[0].closest('.can-pill'); if (box && slides.has(box) && cur >= 0) slides.get(box)(cur); };
const chips = (cls) => `<div class="can-chips ${cls}">${CARDS.map((c) => `<button type="button" class="chip" aria-pressed="false">${SHORT[c.id]}</button>`).join('')}</div>`;
// the pill of dots: one for each place the row stops at (made when the row is measured); the one in view is drawn out to a bar
const dots = '<div class="can-dots" role="group" aria-label="where the row is"></div>';

const BUILD = {
  a: () => `${row()}<div class="can-nav"><div class="can-pads">${pad(-1)}${pad(1)}</div></div>`,
  b: () => `${row()}<div class="can-nav">${chips('can-pill')}</div>`,
  c: () => `${row()}<div class="can-nav">${dots}<div class="can-pads">${pad(-1)}${pad(1)}</div></div>`,
  d: () => `${row()}<div class="can-nav">${dots}<div class="can-pads">${pad(-1)}${pad(1)}</div></div>`,
};

// A row of cards moved sideways (scroll-snap; a mouse can take it and pull it; the arrow keys move it; a finger moves it
// as it moves any page). The paddles, the chips and the dots follow the scroll.
//   The first card starts on the page's left margin; a card is in view when most of it is on the page. (This is the row
//   of a, c and d. b's row is endless: see wireLoop.)
// The row is measured when its size changes, never while it moves: a scroll reads one number (how far the row has been
// moved) and writes transforms and opacities.
const DOT = 8, BAR = 28, DGAP = 8;
function wireRow(body, off) {
  const row = $('.can-row', body), cards = $$('.can-card', row), stages = cards.map((c) => $('.can-stage', c)), pads = $$('.paddle', body), keys = $$('.can-chips button', body), dotBox = $('.can-dots', body);
  let raf = 0, G = null, marks = [], was = [];
  function measure() {
    const W = row.clientWidth, M = Math.max(0, row.scrollWidth - W), w = cards[0].offsetWidth, cs = getComputedStyle(row), gap = parseFloat(cs.columnGap) || 8, m = parseFloat(cs.paddingLeft) || 0, lefts = cards.map((c) => c.offsetLeft);
    const stops = lefts.map((l) => clamp(l - lefts[0], 0, M)), uniq = stops.filter((s, i) => !i || s - stops[i - 1] > 2);
    G = { W, M, w, gap, m, lefts, stops, uniq };
    if (dotBox && marks.length !== uniq.length) {
      dotBox.innerHTML = uniq.map((s) => `<button type="button" aria-label="go to: ${SHORT[CARDS[stops.findIndex((x) => Math.abs(x - s) <= 2)].id]}"><i></i><i></i><i></i></button>`).join(''); dotBox.style.width = `${(uniq.length - 1) * (DOT + DGAP) + BAR}px`;
      marks = $$('button', dotBox).map((b, i) => { b.addEventListener('click', () => to(G.uniq[i])); return [b, ...$$('i', b)]; });
    }
    mark();
  }
  function mark() { raf = 0; if (!G) return; const { W, M, w, gap, m, lefts, uniq } = G, x = row.scrollLeft; let cur = -1;
    lefts.forEach((l, i) => { const a = l - x, on = Math.min(a + w, W - m) - Math.max(a, m) > w * 0.7; if (on && cur < 0) cur = i; if (was[i] !== on) { was[i] = on; cards[i].classList.toggle('on', on); stages[i].canOn = on; } });
    keys.forEach((b, i) => b.setAttribute('aria-pressed', i === cur)); slide(keys, cur);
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
  keys.forEach((b, i) => b.addEventListener('click', () => to(G.stops[i]))); { const box = keys[0] && keys[0].closest('.can-pill'); if (box) slides.set(box, liquid(box, (i) => row.scrollTo({ left: G.stops[i], behavior: 'auto' }))); }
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

// b: an endless row. One number says where the row is: `pos`, counted in cards (0: the first card stands in the middle;
// it goes on past the last card to the first again, and back the other way, without an end). Each card's place is
// worked out from it, the nearest way round (−N/2 … N/2 cards from the middle), and written as a transform; what is on
// a card is dimmed by the same measure. Nothing is copied: the cards go round themselves. A card changes sides N/2 cards
// from the middle, which is off the page (and so that it is never seen to happen on a very wide screen, a card is
// faded out over the last half card before that place).
//   pulled (mouse, finger or pen): the row follows the pointer; let go, it goes on with the speed it had and comes to
//   rest on a card. The wheel or two fingers sideways: it follows, and comes to rest when they stop. The arrow keys,
//   the chips, a press on a card at the side: it goes there the nearest way round.
//   Coming to rest: 420 ms on cubic-bezier(0.2, 0, 0, 1), begun at the speed the row has (so nothing halts on letting
//   go). Without motion it is there at once.
// The row is measured when its size changes, never while it moves; a frame in which it moves writes five transforms.
// A stage is drawn only when its card is on the page or half a card from coming in (canNear), so a card that comes in
// already has its picture.
function bezier(x1, y1, x2, y2) { const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let s = x; for (let i = 0; i < 8; i++) { const f = ((ax * s + bx) * s + cx) * s - x, d = (3 * ax * s + 2 * bx) * s + cx; if (Math.abs(f) < 1e-5 || Math.abs(d) < 1e-6) break; s -= f / d; } return ((ay * s + by) * s + cy) * s; }; }
const EASE = bezier(0.2, 0, 0, 1), REST = 0.42;
function wireLoop(body, off, { small = 0, dim = 0 } = {}) {
  const row = $('.can-row', body), cards = $$('.can-card', row), stages = cards.map((c) => $('.can-stage', c)), parts = cards.map((c) => [...c.children]), keys = $$('.can-chips button', body), N = cards.length;
  const wrote = cards.map(() => ({ t: '', o: '', f: '', far: null, on: null }));
  let W = 0, w = 0, pitch = 1, pos = 0, vel = 0, aim = 0, anim = null, dirty = true, shown = false, cur = -1;
  const round = (d) => d - N * Math.round(d / N);   // the nearest way round
  function measure() { W = row.clientWidth; w = cards[0].offsetWidth || 1; pitch = w + (parseFloat(getComputedStyle(row).columnGap) || 8); draw(); }
  function draw() { dirty = false; const reach = W / 2 / pitch + 0.5; let near = 0, best = 9;   // reach: how many cards from the middle a card's near edge is still on the page
    const ds = cards.map((c, i) => { const d = round(i - pos); if (Math.abs(d) < best) { best = Math.abs(d); near = i; } return d; });
    cards.forEach((c, i) => { const d = ds[i], n = Math.abs(d), was = wrote[i], far = n > reach + 0.5, st = stages[i]; st.canNear = shown && !far; st.canOn = i === near;
      if (st.canNear && n > reach && st.canK < 1) { st.canK = 1; st.canDirty = Math.max(st.canDirty, 2); }   // one that waits beside the page is made solid there, so it comes in ready
      if (far !== was.far) { was.far = far; c.classList.toggle('can-far', far); } if (i === near !== was.on) { was.on = i === near; c.classList.toggle('on', was.on); } if (far) return;
      const t = `translate3d(${(d * pitch - Math.sign(d) * w * small * (n < 1 ? (n * n) / 2 : n - 0.5)).toFixed(1)}px, 0, 0) scale(${(1 - small * Math.min(1, n)).toFixed(4)})`, o = (1 - dim * Math.min(1, n)).toFixed(3), f = clamp((N / 2 - n) * 2).toFixed(3);
      if (t !== was.t) { was.t = t; c.style.transform = t; } if (o !== was.o) { was.o = o; for (const p of parts[i]) p.style.opacity = o; } if (f !== was.f) { was.f = f; c.style.opacity = f; } });
    if (near !== cur) { cur = near; keys.forEach((b, i) => b.setAttribute('aria-pressed', i === cur)); slide(keys, cur); } }
  // to a place (a whole number: a card in the middle), from where the row is and at the speed it has
  function go(to, v0 = vel) { aim = to; if (still) { pos = to; vel = 0; anim = null; dirty = true; return; } const D = to - pos; if (Math.abs(D) < 0.0005 && Math.abs(v0) < 0.01) { pos = to; vel = 0; anim = null; dirty = true; return; }
    anim = { from: pos, D, v0, t: 0, T: REST + 0.06 * Math.max(0, Math.abs(D) - 1) }; }
  const stop = frame((t, dt) => {
    if (anim) { const a = anim; a.t += dt; const u = Math.min(1, a.t / a.T), p = u >= 1 ? a.from + a.D : a.from + a.D * EASE(u) + a.v0 * a.T * u * (1 - u) ** 3; vel = dt > 0 ? (p - pos) / dt : 0; pos = p; dirty = true;
      if (u >= 1) { anim = null; vel = 0; const k = N * Math.floor(pos / N); pos -= k; aim -= k; } }
    if (dirty) draw(); });
  const at = () => (anim ? aim : Math.round(pos)), step = (d) => go(at() + d), to = (i) => go(i + N * Math.round((pos - i) / N));
  keys.forEach((b, i) => b.addEventListener('click', () => to(i))); { const box = keys[0] && keys[0].closest('.can-pill'); if (box) slides.set(box, liquid(box, (i) => to(i))); }
  row.addEventListener('keydown', (e) => { const k = { ArrowRight: () => step(1), ArrowLeft: () => step(-1), Home: () => to(0), End: () => to(N - 1) }[e.key]; if (k) { e.preventDefault(); k(); } });
  // pulled: the row is taken where it is (also on its way), follows the pointer, and is let go with the pointer's speed
  let drag = null, pulled = 0;
  const down = (e) => { if (e.button || drag) return; drag = { id: e.pointerId, x: e.clientX, pos, from: at(), moved: false, v: 0, lx: e.clientX, lt: e.timeStamp }; if (anim) { anim = null; vel = 0; } };
  const move = (e) => { if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) { if (Math.abs(e.clientX - drag.x) < 5) return; drag.moved = true; drag.x = drag.lx = e.clientX; drag.lt = e.timeStamp; row.classList.add('can-pulled'); getSelection()?.removeAllRanges(); try { row.setPointerCapture(drag.id); } catch {} return; }
    const dt = Math.max(1, e.timeStamp - drag.lt); drag.v = lerp(drag.v, (e.clientX - drag.lx) / dt, 0.5); drag.lx = e.clientX; drag.lt = e.timeStamp; pos = drag.pos - (e.clientX - drag.x) / pitch; dirty = true; };
  const up = (e) => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; row.classList.remove('can-pulled');
    if (!d.moved) { if (Math.abs(pos - Math.round(pos)) > 0.0005) go(Math.round(pos), 0); return; }
    pulled = e.timeStamp; const v = e.type === 'pointercancel' || e.timeStamp - d.lt > 90 ? 0 : clamp((-d.v * 1000) / pitch, -12, 12);   // cards a second
    // where it would come to with that speed; a short quick pull, or a slow one of a fifth of a card, is enough for the next card
    const moved = pos - d.pos, way = Math.sign(moved); let t = Math.round(pos + clamp(v * 0.2, -2.4, 2.4)); if (t === d.from && ((Math.abs(v) > 0.5 && Math.sign(v) === way) || (Math.abs(moved) > 0.2 && Math.sign(v) !== -way))) t += way; go(t, v); };
  row.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  row.addEventListener('dragstart', (e) => e.preventDefault());
  // the wheel, or two fingers on a trackpad, sideways: the row follows; when it stops (or what is left of a swipe has
  // all but run out) the row comes to rest on a card, the next one that way if it was moved at all. The rest of that
  // swipe's run-out is then let pass. Up and down is left to the page.
  let wheelT = 0, from = null, card = 0, peak = 0, last = 0, seen = 0, spent = false;
  const rest = () => { clearTimeout(wheelT); if (from === null) return; const moved = pos - from; let t = Math.round(pos); if (t === card && Math.abs(moved) > 0.1) t += Math.sign(moved); from = null; go(t, 0); };
  const wheel = (e) => { const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? W : 1, dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k, a = Math.abs(dx); if (a <= Math.abs(e.shiftKey ? 0 : e.deltaY * k)) return; e.preventDefault(); if (drag) return;
    if (spent) { if (e.timeStamp - seen < 140 && a <= last + 2) { seen = e.timeStamp; last = a; return; } spent = false; } seen = e.timeStamp;
    if (from === null) { card = at(); from = pos; peak = 0; anim = null; vel = 0; } peak = Math.max(peak, a); last = a; pos += dx / pitch; dirty = true; clearTimeout(wheelT);
    if (peak > 30 && a < 4) { spent = true; rest(); } else wheelT = setTimeout(rest, 110); };
  row.addEventListener('wheel', wheel, { passive: false });
  // a card at the side: pressed, it comes to the middle
  cards.forEach((c, i) => c.addEventListener('click', (e) => { if (i !== cur && e.timeStamp - pulled > 60) to(i); }));
  const io = new IntersectionObserver(([e]) => { shown = e.isIntersecting; dirty = true; }, { rootMargin: '200px' }); io.observe(row);
  const ro = new ResizeObserver(measure); ro.observe(row); measure();
  off.push(() => { stop(); io.disconnect(); ro.disconnect(); clearTimeout(wheelT); stages.forEach((st) => { st.canNear = false; }); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
}

const WIRE = {
  a: (body, off) => wireRow(body, off),
  b: (body, off) => wireLoop(body, off, { small: 0.07, dim: 0.32 }),
  c: (body, off) => wireRow(body, off),
  d: (body, off) => wireRow(body, off),
};

export default {
  id: 'can',
  layouts: ['a', 'b', 'c', 'd'],
  mount(el, ctx) {
    el.innerHTML = `<div class="sec-head keyed"><h2>${CAN.head}</h2><div class="layouts" data-layouts="can"></div><div class="layouts can-size" role="group" aria-label="Size of the words in the cards"><span>text</span>${['s', 'm', 'l', 'xl'].map((z) => `<button type="button" data-size="${z}">${z}</button>`).join('')}</div></div><div class="can-body"></div>`;
    // the size of the words in the cards, to try (kept; ?can-size=)
    { let size = 'm'; try { const q = new URLSearchParams(location.search).get('can-size') || localStorage.getItem('violet-can-size'); if (['s', 'm', 'l', 'xl'].includes(q)) size = q; } catch { /* no store */ }
      const row = el.querySelector('.can-size'), set = () => { el.dataset.size = size; row.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.size === size))); };
      row.addEventListener('click', (e) => { const b = e.target.closest('button[data-size]'); if (!b) return; size = b.dataset.size; try { localStorage.setItem('violet-can-size', size); } catch { /* private window */ } set(); }); set(); }
    const body = $('.can-body', el); let off = [];
    // the five pictures, and the rows of apps that stand under the store's words in a wide card of the row: made once, moved from layout to layout
    const pics = Object.fromEntries(CARDS.map((c) => { const st = document.createElement('div'); st.className = 'can-stage'; st.setAttribute('aria-hidden', 'true'); st.innerHTML = `<canvas class="can-cv"></canvas>${c.id === 'agent' ? KEY : ''}`; return [c.id, st]; }));
    const views = Object.fromEntries(CARDS.map((c) => [c.id, PICTURE[c.id](pics[c.id])]));
    // the one handset draws the views in turn: as each begins, it is told whether its screen's picture is to be lifted
    for (const [id, v] of Object.entries(views)) { const pose = v.pose; v.pose = (t, dt) => { v.phone.onScreen = id === 'lastbook' ? lift : null; return pose(t, dt); }; }
    // Rationing. xray.js draws every view whose `seen` is true, each frame, with the one handset. Here `seen` is made
    // to answer "is it on the page, and is it its turn": always while a stage opens or has changed (canDirty frames),
    // and for the stages whose cards are in view two a frame at most, in turn. The rest keep their last picture.
    // (in the endless row a stage is also drawn when its card is about to come in: canNear, set by wireLoop)
    const list = CARDS.map((c) => { const st = pics[c.id], v = views[c.id]; st.canReal = false; st.canNear = false; st.canGo = false; st.canDirty = 3;
      Object.defineProperty(v, 'seen', { configurable: true, get: () => (st.canReal || st.canNear) && st.canGo, set: (x) => { st.canReal = !!x; } }); return st; });
    const dirty = (n = 3) => list.forEach((st) => { st.canDirty = n; }); let turn = 0;
    frame(() => { const live = []; for (const st of list) { const cv = st.firstChild; st.canGo = false; if (!(st.canReal || st.canNear) || !st.isConnected) continue;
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
