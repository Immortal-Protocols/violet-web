// What you can do with it: one large rounded card for each thing, each with the handset doing that thing. The handset
// is seen through, as a scanner sees it (the soft picture of xray.js), with the system's own screen live on its face.
// It is always turning a little, it is larger than its card (the card's edge cuts it), and it starts wholly seen
// through: when its card is the one in view, the scan goes back and the screen comes to be read. Five layouts, all
// moved through sideways:
//   a  row          the cards in one row from the page's left margin (after the feature cards on Apple's iPhone pages):
//                   the words at the upper left in the first third, the handset on the second third, cut by the card's
//                   foot; two paddles under the row at its right end
//   b  centre       the card in view stands in the middle and is whole; its neighbours are smaller and dimmed (by how
//                   far they are from the middle); under the row, in the middle, a pill of chips naming the cards
//   c  one          one very large container (after security's layout d): the handset large in it; at its foot the
//                   name, the sentence (a block of one height) and a pill of choices; a choice changes the handset
//   d  close        wide cards in the middle, the handset very close (only the top of its screen is in the card);
//                   under the row a paddle, a thin pill that shows how far, a paddle
//   e  tall         tall narrow cards, the one in view in the middle; the words at the top of a card, the handset
//                   under them; under the row the chips at the left and the paddles at the right
// The four pictures are made once and kept: each is a "stage" (a canvas of the scanner's view that fills its card), and
// a layout only gives each stage a new place. Where the handset stands in a card is written in can.css (--f how high it
// is as a part of the card's height, --cx --cy its middle, --ry --rz a turn). All cards of a layout have one size, so
// the one handset that is drawn for all of them is not made anew for each.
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
// is PH high and PW wide.
const EYE = 46, VIEW = 2 * EYE * Math.tan((28 * Math.PI) / 360);
const Q = new URLSearchParams(location.search), HOLD = parseFloat(Q.get('can-at')), qn = (n, d) => (Q.has(n) ? parseFloat(Q.get(n)) : d);
const SAY = { agent: 'The Violet phone, seen through, from its right side. Its power key is pressed twice, the edge of its screen lights, and the agent answers.',
  build: 'The Violet phone, seen through, from the front. On its screen an app is asked for, written, built and put on Home.',
  store: `The Violet phone, seen through, with the store on its screen. Apps from the store: ${MAKE.store.map(([, n, by]) => `${n} by ${by}`).join(', ')}.`,
  os: 'The Violet phone, seen through, its screen changing: Home in the dark, the lock screen, the music player, the map.' };
export const AGENT = { loop: 8, press: [1.1, 1.46], down: 0.11, ring: 0.55, listen: 1.72, speak: 3.7, turn: [5.1, 0.9], app: 5.2, back: 7.0 };

// The handset in a stage, at every moment: where it stands (the card's own measures, from can.css), its slow turning
// to and fro (SWAY about its own turn, once in 9 s, with a little nodding), and how far it is seen through. A stage
// whose card is the one in view (stage.canOn) clears over CLEAR seconds, after a short wait: the scan round the screen
// goes back from XR[0] to XR[1] and the screen comes on. Without motion it stands still and is clear at once.
// (XR[1] is for the dark looks; on a light ground the scan is drawn in ink over a light screen, so it goes back further:
// XR_LIGHT. ?can-xr0= and ?can-xr1= in the link try other strengths.)
const SWAY = 0.22, CLEAR = 1.7, XR = [qn('can-xr0', 0.85), qn('can-xr1', 0.16)], XR_LIGHT = qn('can-xr1', 0.07), FACE = [0, 1], FRAME0 = { f: 0.8, cx: 0.5, cy: 0.5, ry: 0, rz: 0 };
let DARK = true;
function live(stage, cv, sway = SWAY, ph = 0) {
  let cm = 0; stage.canK = -0.3;
  return (t, dt, ry, rx = 0.03) => {
    const F = stage.canFrame || FRAME0, w = cv.clientWidth || 1, h = cv.clientHeight || 1;
    stage.canK = still ? 1 : clamp(stage.canK + (stage.canOn ? dt / CLEAR : -dt / 0.8), -0.3, 1); const e = smooth(stage.canK);
    const s = (F.f * VIEW) / PH, x = (F.cx - 0.5) * VIEW * (w / h), y = (0.5 - F.cy) * VIEW, a = still ? 0 : (t * Math.PI * 2) / 9 + ph;
    const c = (h * s) / VIEW; if (Math.abs(c - cm) > 0.01) { cm = c; stage.style.setProperty('--cm', `${c.toFixed(2)}px`); }
    // seen from the eye in the middle of the view, a handset that stands to one side is turned toward it again
    return { s, x, y, rz: F.rz, ry: ry + F.ry - Math.atan(x / EYE) + (still ? 0 : Math.sin(a) * sway), rx: rx + (still ? 0 : Math.sin(a * 0.62 + 1) * 0.05 * (sway / SWAY)), xr: lerp(XR[0], DARK ? XR[1] : XR_LIGHT, e), face: lerp(FACE[0], FACE[1], e) };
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
    const NAMES = ['home-dark', 'lock-screen', 'music-player', 'maps-dark'], TURN = [-0.2, -0.07, 0.07, -0.07], EACH = 2.8, cv = $('canvas', stage), at = live(stage, cv, 0.16, 4.4); let t0 = 0, last = -9, i = 0, j = 1, f = 0;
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

const BUILD = {
  a: () => `${row()}<div class="can-nav"><div class="can-pads">${pad(-1)}${pad(1)}</div></div>`,
  b: () => `${row()}<div class="can-nav">${chips('can-pill')}</div>`,
  c: () => `<div class="can-one media" role="group" aria-label="What you can do with it: four things, chosen with the keys at its foot.">${CARDS.map(slot).join('')}
      <div class="can-foot"><div class="can-texts">${CARDS.map((c) => `<div class="can-text"><h3>${c.name}</h3><p>${c.text}</p></div>`).join('')}</div>${chips('can-pill')}</div></div>`,
  d: () => `${row()}<div class="can-nav">${pad(-1)}<div class="can-prog" aria-hidden="true"><i></i></div>${pad(1)}</div>`,
  e: () => `${row()}<div class="can-nav">${chips('')}<div class="can-pads">${pad(-1)}${pad(1)}</div></div>`,
};

// A row of cards moved sideways. The paddles, the chips and the thin pill follow the scroll. The card in view is at
// full strength and its handset clears; the others are dimmed and, pressed, come to the front. A mouse can take the
// row and pull it; the arrow keys move it; a finger moves it as it moves any page.
//   from the left (a): the first card starts on the page's left margin; a card is in view when most of it is on the page
//   centre: the card in view is the one nearest the middle; with `small`, a card is made smaller by how far it is from
//   the middle (transform only), and drawn in toward it so that the gaps between the cards stay one size
function wireRow(body, off, { centre = false, small = 0 } = {}) {
  const row = $('.can-row', body), cards = $$('.can-card', row), stages = cards.map((c) => $('.can-stage', c)), pads = $$('.paddle', body), keys = $$('.can-chips button', body), prog = $('.can-prog i', body); let raf = 0;
  const max = () => row.scrollWidth - row.clientWidth, stop = (c) => clamp(centre ? c.offsetLeft + c.offsetWidth / 2 - row.clientWidth / 2 : c.offsetLeft - cards[0].offsetLeft, 0, max()), stops = () => [...new Set(cards.map(stop))];
  const mark = () => { raf = 0; const x = row.scrollLeft, M = max(); let cur = -1;
    if (centre) { const mid = x + row.clientWidth / 2, gap = parseFloat(getComputedStyle(row).columnGap) || 8; let near = 1e9;
      cards.forEach((c, i) => { const w = c.offsetWidth, d = (c.offsetLeft + w / 2 - mid) / (w + gap), n = Math.abs(d); if (n < near) { near = n; cur = i; }
        if (small) c.style.transform = `translateX(${(-Math.sign(d) * w * small * (n < 1 ? (n * n) / 2 : n - 0.5)).toFixed(1)}px) scale(${(1 - small * Math.min(1, n)).toFixed(4)})`; });
      cards.forEach((c, i) => c.classList.toggle('on', i === cur));
    } else { const q = row.getBoundingClientRect(), m = parseFloat(getComputedStyle(row).paddingLeft) || 0, l = q.left + m, r = q.right - m;
      cards.forEach((c, i) => { const b = c.getBoundingClientRect(), on = Math.min(b.right, r) - Math.max(b.left, l) > b.width * 0.7; c.classList.toggle('on', on); if (on && cur < 0) cur = i; }); }
    cards.forEach((c, i) => { stages[i].canOn = c.classList.contains('on'); });
    keys.forEach((b, i) => b.setAttribute('aria-pressed', i === cur));
    if (prog) prog.style.transform = `translateX(${(M > 0 ? (x / M) * 300 : 0).toFixed(2)}%)`;
    if (pads.length) { pads[0].disabled = x <= 2; pads[1].disabled = x >= M - 2; } };
  const to = (left) => row.scrollTo({ left, behavior: still ? 'auto' : 'smooth' });
  const step = (d) => { const x = row.scrollLeft, S = stops(), next = d > 0 ? S.find((s) => s > x + 2) : [...S].reverse().find((s) => s < x - 2); if (next !== undefined) to(next); };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(mark); };
  row.addEventListener('scroll', onScroll, { passive: true });
  pads.forEach((b) => b.addEventListener('click', () => step(+b.dataset.d)));
  keys.forEach((b, i) => b.addEventListener('click', () => to(stop(cards[i]))));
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
  // a card that is not the one in view: pressed, it comes to the front
  cards.forEach((c) => c.addEventListener('click', (e) => { if (!c.classList.contains('on') && e.timeStamp - pulled > 60) to(stop(c)); }));
  const ro = new ResizeObserver(mark); ro.observe(row); mark();
  off.push(() => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(settle); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
}

const WIRE = {
  a: (body, off) => wireRow(body, off),
  b: (body, off) => wireRow(body, off, { centre: true, small: 0.16 }),
  // one container: a choice in the pill brings its handset (the one before goes out under it) and its words; the
  // words lie in one block that is as high as the longest of them, so nothing moves. The arrow keys go through the choices.
  c(body, off) {
    const one = $('.can-one', body), viss = $$('.can-vis', one), texts = $$('.can-text', one), keys = $$('.can-chips button', one), timers = []; let cur = -1;
    const show = (i) => { if (i === cur || !viss[i]) return; const old = viss[cur]; cur = i;
      viss.forEach((v, j) => { const st = $('.can-stage', v); st.canOn = j === i; if (j === i) st.canK = -0.3; });
      viss[i].classList.add('show'); void viss[i].offsetWidth; viss[i].classList.add('on');
      if (old) { old.classList.remove('on'); timers.push(setTimeout(() => { if (!old.classList.contains('on')) old.classList.remove('show'); }, still ? 0 : 520)); }
      texts.forEach((x, j) => { x.classList.toggle('on', j === i); x.setAttribute('aria-hidden', j !== i); }); keys.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); };
    keys.forEach((b, i) => b.addEventListener('click', () => show(i)));
    one.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = clamp(cur + d, 0, keys.length - 1); e.preventDefault(); show(i); keys[i].focus(); });
    show(0); off.push(() => timers.forEach(clearTimeout));
  },
  d: (body, off) => wireRow(body, off, { centre: true }),
  e: (body, off) => wireRow(body, off, { centre: true }),
};

export default {
  id: 'can',
  layouts: ['a', 'b', 'c', 'd', 'e'],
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
    // where the handset stands in each card: read from can.css, again whenever the page's measure changes
    const again = () => $$('.can-vis', body).forEach((vis) => { const cs = getComputedStyle(vis), n = (p, d) => { const v = parseFloat(cs.getPropertyValue(p)); return Number.isFinite(v) ? v : d; };
      pics[vis.dataset.slot].canFrame = { f: n('--f', 0.8), cx: n('--cx', 0.5), cy: n('--cy', 0.5), ry: n('--ry', 0), rz: n('--rz', 0) }; });
    new ResizeObserver(again).observe(el); ctx.onLook((L) => { DARK = !!L.dark; });
    ctx.onLayout((v) => {
      off.forEach((f) => f()); off = []; Object.values(pics).forEach((st) => { st.remove(); st.canOn = false; st.canK = -0.3; }); apps.remove();
      body.innerHTML = BUILD[v]();
      $$('.can-vis', body).forEach((s) => { s.append(pics[s.dataset.slot]); if (v === 'a' && s.dataset.slot === 'store') s.closest('.can-card').append(apps); });
      if (!dotted) { dotted = true; $$('canvas[data-dots]', apps).forEach((c) => dotPicture(c, c.dataset.dots, '--ink')); }
      WIRE[v](body, off); again();
    });
  },
};
