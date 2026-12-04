// What you can do with it: one large rounded card for each thing, each with the handset doing that thing. The handset
// is seen through, as a scanner sees it (the soft picture of xray.js), with the system's own screen live on its face.
// It stands whole in its card, with air round it. Three layouts:
//   a  row            the cards in one row that is moved sideways (after the feature cards on Apple's iPhone pages): in a
//                     card the name and the sentence at the upper left, in the first third; the handset on the line of
//                     the second third, 70 % of the card high; under the row two round paddles at its right end. The
//                     cards that only show at the edge are dimmed (their plate stays, what is on it goes back)
//   b  one and three  one wide card on top (the agent, 21 : 9), three equal cards under it, 8 px apart; the words inside
//                     at the upper left; the wide card's handset stands over the middle card's
//   c  tall cards     four tall cards (3 : 5) in one row, very round (after yuriroga.com): the words in the upper third,
//                     the handset standing in the lower two; on a phone a row to swipe
// The parts are the design system's (DESIGN-SYSTEM.md): a card is a .media, with .paddle.
// The four pictures are made once and kept: each is a "stage" (a canvas of the scanner's view, the handset in its
// middle), and a layout only gives each stage a new place. All stages of a layout have one size in whole pixels, so
// the handsets are one size and the one handset that is drawn for all of them is not made anew for each.
//
// The agent's loop (8 s; ?can-at=1.3 in the link holds it at that second, to set a film of a hand over it). The power
// key cannot be seen in this look: its place is shown by a short stroke in the accent along the edge, and a press by
// a fine ring that goes out from there. Both lie over the canvas.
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
// fills FILL of a stage's height; a stage is SHAPE times as wide as it is high.
const EYE = 46, VIEW = 2 * EYE * Math.tan((28 * Math.PI) / 360), FILL = 0.82, SHAPE = 0.66, S = (FILL * VIEW) / PH;
const HOLD = parseFloat(new URLSearchParams(location.search).get('can-at'));
const SAY = { agent: 'The Violet phone, seen through, from its right side. Its power key is pressed twice, the edge of its screen lights, and the agent answers.',
  build: 'The Violet phone, seen through, from the front. On its screen an app is asked for, written, built and put on Home.',
  store: `The Violet phone, seen through, with the store on its screen. Apps from the store: ${MAKE.store.map(([, n, by]) => `${n} by ${by}`).join(', ')}.`,
  os: 'The Violet phone, seen through, its screen changing: Home in the dark, the lock screen, the music player, the map.' };
export const AGENT = { loop: 8, press: [1.1, 1.46], down: 0.11, ring: 0.55, listen: 1.72, speak: 3.7, turn: [5.1, 0.9], app: 5.2, back: 7.0 };

// Where the handset stands in a card's picture. In a wide card the picture is the whole card and the words lie over it
// (over): the handset keeps clear of the card's padding and of the words, is as high as the part of the card's height
// that the layout names (--can-tall), and stands at the place across the card that the layout names (--can-cx). In a
// card that is a column the picture is under the words: the handset stands in its middle, the card's padding under it.
function zoneOf(vis) {
  const card = vis.closest('.can-card') || vis, r = vis.getBoundingClientRect(), w = r.width, h = r.height, cs = getComputedStyle(vis), p = parseFloat(cs.paddingLeft) || 24, num = (n) => parseFloat(cs.getPropertyValue(n)) || 0;
  const over = card.getBoundingClientRect().height - h < 2, Z = { w, h, p, over, l: p, r: w - p, t: over ? p : 0, b: h - p };
  const words = over && $('.can-words', card); if (words) { const q = words.getBoundingClientRect(); if (q.width && q.right - r.left < w * 0.6) Z.l = q.right - r.left + p; }
  const tall = num('--can-tall'), cx = num('--can-cx');
  Z.cap = tall ? tall * h : Infinity; Z.x = cx ? cx * w : (Z.l + Z.r) / 2; Z.y = over ? h / 2 : (Z.t + Z.b) / 2;
  return Z;
}
// the stages of a layout: one size for all (the largest at which the handset stands whole in every card), each at its card's place
function stand(body, pics) {
  const viss = $$('.can-vis', body); if (!viss.length) return; const Zs = viss.map(zoneOf), ph = Math.floor(Math.min(...Zs.map((Z) => Math.min(Z.cap, (Z.b - Z.t) / 1.02, (Z.r - Z.l) / 0.5)))); if (!(ph > 8)) return;
  const ch = Math.round(ph / FILL), cw = Math.round(ch * SHAPE);
  viss.forEach((vis, i) => { const Z = Zs[i], st = pics[vis.dataset.slot], half = ph * 0.25, x = Math.max(Z.l + half, Math.min(Z.x, Z.r - half));
    Object.assign(st.style, { width: `${cw}px`, height: `${ch}px`, left: `${Math.round(x - cw / 2)}px`, top: `${Math.round(Z.y - ch / 2)}px` }); st.style.setProperty('--cm', `${((ch * S) / VIEW).toFixed(2)}px`); st.classList.toggle('over', Z.over); });
}

// stills on the handset's screen, one going into the next: [a] or [a, b, how far]
const mix = (a, b, k) => (k <= 0 ? [a] : k >= 1 ? [b] : [a, b, k]);
const pose = (ry, rx = 0.02) => ({ s: S, x: 0, y: 0, rx, ry });
const PICTURE = {
  // ── the agent: the power key twice, the edge of the screen, the agent's answer
  agent(stage) {
    const cv = $('canvas', stage), key = $('.can-key', stage), bar = $('i', key), rings = $$('circle', key), A = AGENT, RX = 0.03, RY0 = -0.7, RY1 = -0.26, KX = PW / 2 + 0.06, KY = 1.25;
    const press = (u, t0) => smooth((u - t0) / A.down) * (1 - smooth((u - t0 - A.down) / A.down)), on = rings.map(() => false);
    let t0 = 0, last = -9, u = 0, lit0 = -1; const spot = stage.canKey = { u: 0, x: 0, y: 0, size: 0 };
    return xrayView(cv, {
      pose(t) {
        if (t - last > 0.4 || t < last) t0 = t; last = t; u = HOLD >= 0 ? HOLD % A.loop : still ? 6.4 : (t - t0) % A.loop;
        // the handset turns toward the viewer for the agent's own screen, and back; it keeps one size and one place
        const ry = lerp(RY0, RY1, smooth((u - A.turn[0]) / A.turn[1]) * (1 - smooth((u - A.back) / 0.9)));
        // where the key is in the stage: the handset is turned (ry), made the stage's size, tipped (rx), and seen by the scanner's eye
        const z0 = -KX * Math.sin(ry) * S, y0 = KY * S, y = y0 * Math.cos(RX) - z0 * Math.sin(RX), m = EYE / (EYE - (y0 * Math.sin(RX) + z0 * Math.cos(RX))), w = cv.clientWidth, h = cv.clientHeight;
        const kx = 0.5 + (KX * Math.cos(ry) * S * m) / (VIEW * SHAPE), ky = 0.5 - (y * m) / VIEW; key.style.transform = `translate(${(kx * w).toFixed(1)}px, ${(ky * h).toFixed(1)}px)`;
        // its stroke: there from a little before the first press until the agent listens, going in with each press. Its rings.
        const p = press(u, A.press[0]) + press(u, A.press[1]), lit = smooth((u - A.press[0] + 0.3) / 0.25) * (1 - smooth((u - A.listen) / 0.5)), o = lit * (0.6 + 0.4 * Math.min(1, p));
        if (o !== lit0) { lit0 = o; bar.style.opacity = o.toFixed(3); } if (o > 0) bar.style.transform = `translateX(${(-2 * p).toFixed(2)}px)`;
        rings.forEach((c, i) => { const q = (u - A.press[i] - A.down) / A.ring; if (q <= 0 || q >= 1) { if (on[i]) { on[i] = false; c.style.opacity = 0; } return; } on[i] = true;
          c.style.transform = `scale(${lerp(0.13, 1, 1 - (1 - q) ** 3).toFixed(3)})`; c.style.opacity = ((1 - q) ** 1.5).toFixed(3); });
        // where the key is, as parts of the stage's width and height, and how many pixels a centimetre is there (for the film of a hand)
        spot.u = u; spot.x = kx; spot.y = ky; spot.size = (S * m * h) / VIEW;
        return pose(ry, RX);
      },
      screens() { const k = (t0, d) => (u - t0) / d;
        return u < A.speak ? mix('home-many', 'agent-edge-listening', k(A.listen, 0.2)) : u < A.app ? mix('agent-edge-listening', 'agent-edge-speaking', k(A.speak, 0.2)) : u < A.back ? mix('agent-edge-speaking', 'agent-app-talking', k(A.app, 0.25)) : mix('agent-app-talking', 'home-many', k(A.back, 0.3)); },
    });
  },
  // ── any app: the film of one being made, on the handset seen from the front
  build: (stage) => xrayView($('canvas', stage), { pose: (t) => pose(-0.08 + Math.sin(t * 0.35) * 0.05), screens: () => [still ? 'home-many' : 'build.mp4'] }),
  // ── the store: its screen on the handset, turned a little toward the rows of apps where they stand beside it
  store: (stage) => xrayView($('canvas', stage), { pose: (t) => pose((stage.classList.contains('over') ? -0.2 : 0.12) + Math.sin(t * 0.3) * 0.035), screens: () => ['store'] }),
  // ── your own OS: its screens one after another, the handset turning a few degrees with each
  os(stage) {
    const NAMES = ['home-dark', 'lock-screen', 'music-player', 'maps-dark'], TURN = [-0.2, -0.07, 0.07, -0.07], EACH = 2.8; let t0 = 0, last = -9, i = 0, j = 1, f = 0;
    return xrayView($('canvas', stage), {
      pose(t) { if (t - last > 0.4 || t < last) t0 = t; last = t; const u = still ? 0 : (t - t0) / EACH; i = Math.floor(u) % NAMES.length; j = (i + 1) % NAMES.length; f = (u % 1) * EACH; return pose(lerp(TURN[i], TURN[j], smooth((f - (EACH - 1.1)) / 1.1))); },
      screens: () => mix(NAMES[i], NAMES[j], (f - (EACH - 0.6)) / 0.6),
    });
  },
};
// the key's place on the agent's stage: the stroke, and a ring for each press
const KEY = '<div class="can-key"><i></i><svg viewBox="-50 -50 100 100"><circle r="50"/><circle r="50"/></svg></div>';

const words = (c) => `<div class="can-words"><h3>${c.name}</h3><p>${c.text}</p></div>`;
const slot = (c) => `<div class="can-vis" data-slot="${c.id}" role="img" aria-label="${SAY[c.id]}"></div>`;
const card = (c, cls = '') => `<article class="can-card media${cls}" data-id="${c.id}">${words(c)}${slot(c)}</article>`;
const PADS = '<div class="can-pads"><button type="button" class="paddle back" aria-label="the card before" data-d="-1"></button><button type="button" class="paddle" aria-label="the next card" data-d="1"></button></div>';

const BUILD = {
  a: () => `<div class="can-row" tabindex="0" role="group" aria-label="What you can do with it: four cards. The arrow keys move them.">${CARDS.map((c) => card(c)).join('')}</div>
    <div class="can-nav">${PADS}</div>`,
  b: () => `<div class="can-grid">${CARDS.map((c, i) => card(c, i ? '' : ' can-wide')).join('')}</div>`,
  c: () => `<div class="can-tall">${CARDS.map((c) => card(c)).join('')}</div>`,
};

const WIRE = {
  // the row: the paddles follow the scroll; a card that is wholly on the page (or nearly) is at full strength, one that
  // only shows at the edge is dimmed and, pressed, comes to the front; a mouse can take the row and pull it; the arrow
  // keys move it. A finger moves it as it moves any page. The first card starts on the page's left margin, the last
  // one ends on its right margin, over the paddles.
  a(body, off) {
    const row = $('.can-row', body), cards = $$('.can-card', row), pads = $$('.paddle', body); let raf = 0;
    const max = () => row.scrollWidth - row.clientWidth, stop = (c) => Math.min(c.offsetLeft - cards[0].offsetLeft, max()), stops = () => [...new Set(cards.map(stop))];
    const mark = () => { raf = 0; const x = row.scrollLeft, q = row.getBoundingClientRect(), m = parseFloat(getComputedStyle(row).paddingLeft) || 0, l = q.left + m, r = q.right - m;
      for (const c of cards) { const b = c.getBoundingClientRect(); c.classList.toggle('on', Math.min(b.right, r) - Math.max(b.left, l) > b.width * 0.7); }
      pads[0].disabled = x <= 2; pads[1].disabled = x >= max() - 2; };
    const to = (left) => row.scrollTo({ left, behavior: still ? 'auto' : 'smooth' });
    const step = (d) => { const x = row.scrollLeft, S = stops(), next = d > 0 ? S.find((s) => s > x + 2) : [...S].reverse().find((s) => s < x - 2); if (next !== undefined) to(next); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(mark); };
    row.addEventListener('scroll', onScroll, { passive: true });
    pads.forEach((b) => b.addEventListener('click', () => step(+b.dataset.d)));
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
    cards.forEach((c) => c.addEventListener('click', (e) => { if (!c.classList.contains('on') && e.timeStamp - pulled > 60) to(stop(c)); }));
    const ro = new ResizeObserver(mark); ro.observe(row); mark();
    off.push(() => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(settle); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
  },
  b() {},
  c() {},
};

export default {
  id: 'can',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    el.innerHTML = `<div class="sec-head keyed"><h2>${CAN.head}</h2><div class="layouts" data-layouts="can"></div><p class="body">${CAN.body}</p></div><div class="can-body"></div>`;
    const body = $('.can-body', el); let off = [];
    // the four pictures, and the rows of apps that stand under the store's words in a wide card of the row: made once, moved from layout to layout
    const pics = Object.fromEntries(CARDS.map((c) => { const st = document.createElement('div'); st.className = 'can-stage'; st.setAttribute('aria-hidden', 'true'); st.innerHTML = `<canvas class="can-cv"></canvas>${c.id === 'agent' ? KEY : ''}`; return [c.id, st]; }));
    const views = Object.fromEntries(CARDS.map((c) => [c.id, PICTURE[c.id](pics[c.id])]));
    // the one handset that is drawn for every stage stops a film whenever another stage takes its screen: while the
    // card of the film is seen the film is started again after each frame, and it rests while the card is away
    if (!still) frame(() => { const f = views.build.phone.film('build.mp4'); if (!f) return; if (views.build.seen && !document.hidden) { if (f.paused) f.play().catch(() => {}); } else if (!f.paused) f.pause(); });
    const apps = document.createElement('ul'); apps.className = 'can-apps'; apps.setAttribute('aria-hidden', 'true');
    apps.innerHTML = MAKE.store.map(([icon, name, by, n]) => `<li><b>${name}</b><span>by ${by} · ${n.toLocaleString('en-US')}</span><canvas data-dots="${icon}"></canvas></li>`).join('');
    let dotted = false;
    const again = () => stand(body, pics); new ResizeObserver(again).observe(el); document.fonts.ready.then(again);
    ctx.onLayout((v) => {
      off.forEach((f) => f()); off = []; Object.values(pics).forEach((cv) => cv.remove()); apps.remove();
      body.innerHTML = BUILD[v]();
      $$('.can-vis', body).forEach((s) => { s.append(pics[s.dataset.slot]); if (v === 'a' && s.dataset.slot === 'store') s.closest('.can-card').append(apps); });
      if (!dotted) { dotted = true; $$('canvas[data-dots]', apps).forEach((c) => dotPicture(c, c.dataset.dots, '--ink')); }
      WIRE[v](body, off); again();
    });
  },
};
