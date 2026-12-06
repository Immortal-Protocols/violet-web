// A direction of its own (/slides/, round 77), after truffle.net (the owner: "one version more like truffle: slide-through sections and
// over it a headline with subtext. I also like how the buy button up top turns into the menu bar"). Its own structure, not the first
// site's sections in other clothes:
//   the opening   the handset alone on white, the name small over it, the order key and one line under it
//   the bar       the order key, when it reaches the head of the window, becomes a dark bar that stays: the name, the key, a menu
//   the demo      five large cards to push through (each the handset's screen playing its part of the run on a soft field), one
//                 headline and one sentence under them, a pill that names the card that is on, a key to hold it
//   inside        the handset seen through on a soft field; a key takes it apart
//   the rest      two columns with hairlines: the name of the part at the left, a table at the right (security, the missions with their
//                 points and the leaders, the questions, the order)
// Type: the look's sans for everything read, monospace small capitals for keys and for what is counted.
import { BUILD, MATH, CAN, ORDER, FAQ, MISSIONS } from './content.js';
import { $, $$, clamp, still, REPO, frame, OUT } from './kit.js';
import { MODES, onLook } from './look.js';
import { handset } from './handset.js';
import { screenPlayer } from './agent.js';
import { boardData } from './sections/board.js';

const WHITE = MODES.find((m) => m.id === 'white'), fmt = (n) => Math.round(n).toLocaleString('en-US');
const SLIDES = [
  { name: 'Ask', t: [1.0, 9.2], h: CAN.cards[0].name, p: CAN.cards[0].text, bg: 'linear-gradient(165deg, #eceeef 0%, #d3dade 100%)' },
  { name: 'Build', t: [9.4, 22.6], h: CAN.cards[1].name, p: CAN.cards[1].text, bg: 'linear-gradient(165deg, #efeeeb 0%, #dcd9d2 100%)' },
  { name: 'Share', t: [25.6, 39.6], h: 'Share it with everyone.', p: 'One press, and it is open source and in the Store. You earn points for it.', bg: 'linear-gradient(165deg, color-mix(in srgb, var(--acc) 9%, #f1efee) 0%, color-mix(in srgb, var(--acc) 22%, #e3dfdd) 100%)' },
  { name: 'Store', t: [39.8, 47.0], h: CAN.cards[2].name, p: CAN.cards[2].text, bg: 'linear-gradient(165deg, #e8eef2 0%, #c9d8e2 100%)' },
  { name: 'Missions', t: [47.0, 50.2], h: CAN.cards[3].name, p: CAN.cards[3].text, bg: 'linear-gradient(165deg, #e9efe4 0%, #cfdcc4 100%)' },
];
const ALL = MISSIONS.flatMap((k) => k.items.map((m) => ({ ...m, kind: k.kind }))).sort((a, b) => b.pts - a.pts);
const tr = (a, b) => `<div class="sl-tr"><span class="sl-th">${a}</span><span>${b}</span></div>`;
const two = (id, title, body, lead = '') => `<section class="sl-two" id="sl-${id}"><div class="sl-left"><h2>${title}</h2>${lead}</div><div class="sl-right">${body}</div></section>`;

$('#top').innerHTML = `
  <section class="sl-hero" id="sl-open"><p class="sl-word">violet</p><h1>Built different.</h1><div class="sl-buy"><a class="sl-key" id="sl-herokey" href="/#order">order <b>$${ORDER.price}</b></a><p>The open-source phone your agent builds.</p></div></section>
  <section class="sl-slides" id="sl-demo" aria-label="What it does"><div class="sl-row" id="sl-row">${SLIDES.map((s, i) => `<figure class="sl-card" data-i="${i}" style="--bg:${s.bg}"><canvas width="720" height="1600" aria-hidden="true"></canvas></figure>`).join('')}</div>
    <div class="sl-cap" aria-live="polite"><h2 id="sl-h"></h2><p id="sl-p"></p></div>
    <div class="sl-ctl"><div class="sl-pill" role="group" aria-label="Choose a card">${SLIDES.map((s, i) => `<button type="button" data-i="${i}" aria-label="${s.name}"><span>${s.name}</span></button>`).join('')}</div><button type="button" class="sl-pause" aria-pressed="false" aria-label="Hold the cards"><i></i><i></i></button></div></section>
  <section class="sl-inside" id="sl-inside" aria-label="Inside"><button type="button" class="sl-key sl-light" id="sl-apart" aria-pressed="false">see inside</button></section>
  ${two('security', MATH.head, `<div class="sl-table">${MATH.cards.map((c) => tr(c.name, c.text)).join('')}</div>`, `<p>${MATH.body}</p>`)}
  ${two('missions', BUILD.head, `<div class="sl-table">${ALL.slice(0, 7).map((m) => `<a class="sl-tr sl-mi" href="${REPO}" rel="noopener"><span class="sl-th">${m.name}</span><span class="sl-k">${m.kind}</span><span class="sl-pt">${fmt(m.pts)} pt</span><span class="sl-go">start</span></a>`).join('')}</div>
      <p class="sl-label">leaders</p><div class="sl-table sl-lead">${boardData.EX.slice(0, 5).map(([name, n], i) => `<div class="sl-tr"><span class="sl-k">${i + 1}</span><span class="sl-th">${name}</span><span class="sl-pt">${fmt(n * 25)} pt</span></div>`).join('')}</div><p class="sl-note">The points, five of the missions and the names of the leaders are an example of how it could look.</p>`,
    `<p>${BUILD.body}</p><a class="sl-key" href="/missions/">all ${ALL.length} missions</a>`)}
  ${two('questions', FAQ.head, `<div class="sl-table sl-faq">${FAQ.list.map(([q, a]) => `<details><summary>${q}<i aria-hidden="true"></i></summary><p>${a}</p></details>`).join('')}</div>`)}
  ${two('order', ORDER.head, `<div class="sl-table">${ORDER.has.map(([a, b]) => tr(a, b)).join('')}</div>`, `<p class="sl-price">$${ORDER.price}</p><a class="sl-key" href="/#order">order <b>$${ORDER.price}</b></a>`)}
  <footer class="sl-foot"><span>violet</span><a href="${REPO}" rel="noopener">github</a><a href="/missions/">missions</a><a href="/laser/">design your back</a><a href="/">the first site</a><span>open source · MIT</span></footer>`;

// ── the handset: in the opening, and seen through in "inside"; it goes with the page like anything else on it
const h = handset($('#stage'), { fix: (L) => ({ ...L, id: 'white', dark: false, mono: true, ground: '#ffffff', v: WHITE.v }) });
onLook((L) => { document.documentElement.dataset.type = L.layouts.type; document.body.style.setProperty('--acc', L.accent); });
const hero = $('#sl-open'), inside = $('#sl-inside'), apart = $('#sl-apart'); let ex = 0;
apart.addEventListener('click', () => { ex = ex ? 0 : 1; apart.setAttribute('aria-pressed', String(!!ex)); apart.textContent = ex ? 'put it together' : 'see inside'; });
h.onFrame = (time) => { const vh = innerHeight, narrow = innerWidth < 821, at = (el) => { const r = el.getBoundingClientRect(); return -((r.top + r.height / 2) - vh / 2) / vh * 22.9; }, yh = at(hero), yi = at(inside), sway = still ? 0 : Math.sin(time * 0.45);
  h.t = 0.3;
  h.pose = Math.abs(yh) < Math.abs(yi) ? { y: yh - 0.4, s: narrow ? 0.62 : 0.74, ry: 0.32 + 0.12 * sway, rx: 0.03 } : { y: yi + 0.6, s: narrow ? 0.66 : 0.8, ry: 0.5 + 0.2 * sway, scan: 1, xr: 0.6, ex }; };

// ── the order key becomes the bar: when it reaches the head of the window the bar takes its place and opens to its width
{ const bar = $('#sl-bar'), key = $('#sl-herokey'), menu = $('.sl-menu', bar), list = $('#sl-list'); let on = false;
  list.innerHTML = [['demo', 'what it does'], ['inside', 'inside'], ['security', 'security'], ['missions', 'missions'], ['questions', 'questions'], ['order', 'order']].map(([id, name]) => `<a href="#sl-${id}">${name}</a>`).join('');
  const set = () => { const r = key.getBoundingClientRect(), want = r.top <= 18; if (want === on) return; on = want; bar.classList.toggle('on', on); key.style.visibility = on ? 'hidden' : '';
    if (on && !still) { const b = bar.getBoundingClientRect(); bar.animate([{ clipPath: `inset(${Math.max(0, r.top - b.top)}px ${Math.max(0, b.right - r.right)}px ${Math.max(0, b.bottom - r.bottom)}px ${Math.max(0, r.left - b.left)}px round 4px)` }, { clipPath: 'inset(0 0 0 0 round 8px)' }], { duration: 420, easing: OUT }); }
    if (!on) { list.hidden = true; menu.setAttribute('aria-expanded', 'false'); } };
  addEventListener('scroll', set, { passive: true }); addEventListener('resize', set); set();
  menu.addEventListener('click', () => { const open = list.hidden; list.hidden = !open; menu.setAttribute('aria-expanded', String(open)); });
  list.addEventListener('click', () => { list.hidden = true; menu.setAttribute('aria-expanded', 'false'); }); }

// ── the demo as cards: the one that is on plays its part of the run, then the next comes; a push, a press or the pill chooses another
{ const row = $('#sl-row'), cards = $$('.sl-card', row), ctx = cards.map((c) => c.firstChild.getContext('2d')), plays = cards.map(() => screenPlayer()), keys = $$('.sl-pill button'), pause = $('.sl-pause'), hEl = $('#sl-h'), pEl = $('#sl-p');
  let cur = -1, clock = 0, hold = 0, paused = still, seen = false, byHand = 0;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.25 }).observe(row);
  const show = (i, move = true) => { i = (i + SLIDES.length) % SLIDES.length; if (i === cur) return; cur = i; clock = SLIDES[i].t[0]; hold = 0; cards.forEach((c, k) => c.classList.toggle('on', k === i)); keys.forEach((b, k) => b.classList.toggle('on', k === i)); hEl.textContent = SLIDES[i].h; pEl.innerHTML = SLIDES[i].p;
    if (move) { byHand = performance.now() + 900; const c = cards[i]; row.scrollTo({ left: c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); } };
  SLIDES.forEach((s, i) => plays[i](ctx[i], (s.t[0] + s.t[1]) / 2)); show(0, false);
  keys.forEach((b, i) => b.addEventListener('click', () => show(i))); cards.forEach((c, i) => c.addEventListener('click', () => show(i)));
  pause.addEventListener('click', () => { paused = !paused; pause.setAttribute('aria-pressed', String(paused)); });
  // pushed by hand: the card nearest the middle is the one that is on
  let timer = 0; row.addEventListener('scroll', () => { if (performance.now() < byHand) return; clearTimeout(timer); timer = setTimeout(() => { const m = row.scrollLeft + row.clientWidth / 2; let best = 0, d = 1e9; cards.forEach((c, i) => { const x = Math.abs(c.offsetLeft + c.offsetWidth / 2 - m); if (x < d) { d = x; best = i; } }); show(best, false); }, 120); }, { passive: true });
  frame((time, dt) => { if (!seen || cur < 0) return; const s = SLIDES[cur]; if (!paused) { clock += dt; if (clock >= s.t[1]) { clock = s.t[1]; hold += dt; if (hold > 1.4) { show(cur + 1); return; } } } plays[cur](ctx[cur], clock); }); }
