// What follows the phone's demo in the three identities of round 80 (look › the website: grid, dark, truffle). The opening and the demo are
// the first site's own, untouched ("we already nailed the first part"); after them the old sections are put away and these stand:
//   the swipe-through   five large cards to push through (each the handset's screen playing its part of the run), one headline and one
//                       sentence under them, a pill that names the card that is on, a key to hold it (after truffle.net)
//   three tables        security, the missions with their points and the leaders, the questions: the part's name at the left, rows at the right
// Then the first site's order. How it all looks is the identity's doing (src/v2.css): the same parts in three sets of clothes.
// And the header of truffle.net for the dark and the truffle identity: once the opening is left, a dark bar with the name, the order key and a
// menu comes in at the head of the window and stays.
import './v2.css';
import { BUILD, MATH, CAN, FAQ, MISSIONS, ORDER } from './content.js';
import { $, $$, still, REPO, frame, OUT } from './kit.js';
import { screenPlayer } from './agent.js';
import { boardData } from './sections/board.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const SLIDES = [
  { name: 'Ask', t: [1.0, 9.2], h: CAN.cards[0].name, p: CAN.cards[0].text },
  { name: 'Build', t: [9.4, 22.6], h: CAN.cards[1].name, p: CAN.cards[1].text },
  { name: 'Share', t: [25.6, 39.6], h: 'Share it with everyone.', p: 'One press, and it is open source and in the Store. You earn points for it.' },
  { name: 'Store', t: [39.8, 47.0], h: CAN.cards[2].name, p: CAN.cards[2].text },
  { name: 'Missions', t: [47.0, 50.2], h: CAN.cards[3].name, p: CAN.cards[3].text },
];
// (round 81) the owner's four pictures, one for each of his four cards: [file, what of it is kept in view]. Photographs of others, placeholders
const PHOTOS = [['1.webp', '50% 50%', 'Ask'], ['2.png', '50% 84%; scale: 1.8', 'Build'], ['3.webp', '50% 50%', 'Store'], ['4.webp', '50% 50%', 'Missions']].map(([f, at, name], i) => ({ name, at, src: `/slides/${f}`, h: CAN.cards[i].name, p: CAN.cards[i].text }));
const ALL = MISSIONS.flatMap((k) => k.items.map((m) => ({ ...m, kind: k.kind }))).sort((a, b) => b.pts - a.pts);
const tr = (a, b) => `<div class="v-tr"><span class="v-th">${a}</span><span>${b}</span></div>`;
const two = (id, title, body, lead = '') => `<section class="v-two" id="v-${id}"><div class="v-left"><h2>${title}</h2>${lead}</div><div class="v-right">${body}</div></section>`;

export function mountV2(root) {
  if (!root) return;
  root.innerHTML = `
    <section class="v-swipe" id="v-demo" aria-label="What it does"></section>
    ${two('security', MATH.head, `<div class="v-table">${MATH.cards.map((c) => tr(c.name, c.text)).join('')}</div>`, `<p>${MATH.body}</p>`)}
    ${two('missions', BUILD.head, `<div class="v-table">${ALL.slice(0, 7).map((m) => `<a class="v-tr v-mi" href="${REPO}" rel="noopener"><span class="v-th">${m.name}</span><span class="v-k">${m.kind}</span><span class="v-pt">${fmt(m.pts)} pt</span><span class="v-go">start</span></a>`).join('')}</div>
        <p class="v-label">leaders</p><div class="v-table v-lead">${boardData.EX.slice(0, 5).map(([name, n], i) => `<div class="v-tr"><span class="v-k">${i + 1}</span><span class="v-th">${name}</span><span class="v-pt">${fmt(n * 25)} pt</span></div>`).join('')}</div><p class="v-note">The points, five of the missions and the names of the leaders are an example of how it could look.</p>`,
      `<p>${BUILD.body}</p><a class="v-key" href="/missions/">all ${ALL.length} missions</a>`)}
    ${two('questions', FAQ.head, `<div class="v-table v-faq">${FAQ.list.map(([q, a]) => `<details><summary>${q}<i aria-hidden="true"></i></summary><p>${a}</p></details>`).join('')}</div>`)}`;

  // the cards: the one that is on plays, then the next comes; a push, a press or the pill chooses another. With the owner's pictures
  // (round 81) a card is a picture and stays six seconds; without them it is the handset's screen playing its part of the run
  const cardsUp = (SL, photo) => { const sec = $('#v-demo', root); sec.classList.toggle('v-photos', photo);
    sec.innerHTML = `<div class="v-row">${SL.map((s, i) => `<figure class="v-card" data-i="${i}">${photo ? `<img src="${s.src}" alt="" decoding="async" style="object-position:${s.at}">` : '<canvas width="720" height="1600" aria-hidden="true"></canvas>'}</figure>`).join('')}</div>
      <div class="v-cap" aria-live="polite"><p class="v-n"></p><h2 class="v-h"></h2><p class="v-p"></p></div>
      <div class="v-ctl"><div class="v-pill" role="group" aria-label="Choose a card">${SL.map((s, i) => `<button type="button" data-i="${i}" aria-label="${s.name}"><span>${s.name}</span></button>`).join('')}</div><button type="button" class="v-pause" aria-pressed="false" aria-label="Hold the cards"><i></i><i></i></button></div>`;
    const row = $('.v-row', sec), cards = $$('.v-card', row), ctx = photo ? [] : cards.map((c) => c.firstChild.getContext('2d')), plays = photo ? [] : cards.map(() => screenPlayer()), keys = $$('.v-pill button', sec), pause = $('.v-pause', sec), hEl = $('.v-h', sec), pEl = $('.v-p', sec), nEl = $('.v-n', sec), len = (s) => (photo ? 6 : s.t[1] - s.t[0]);
    let cur = -1, clock = 0, hold = 0, paused = still, seen = false, byHand = 0, drawn = photo;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !drawn) { drawn = true; SL.forEach((s, i) => plays[i](ctx[i], (s.t[0] + s.t[1]) / 2)); } }, { threshold: 0.2 }).observe(row);
    const show = (i, move = true) => { i = (i + SL.length) % SL.length; if (i === cur) return; cur = i; clock = 0; hold = 0; cards.forEach((c, k) => c.classList.toggle('on', k === i)); keys.forEach((b, k) => { b.classList.toggle('on', k === i); b.style.removeProperty('--p'); }); hEl.textContent = SL[i].h; pEl.innerHTML = SL[i].p; nEl.textContent = `${String(i + 1).padStart(2, '0')} / ${String(SL.length).padStart(2, '0')}`;
      if (move && row.clientWidth) { byHand = performance.now() + 900; const c = cards[i]; row.scrollTo({ left: c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); } };
    show(0, false);
    keys.forEach((b, i) => b.addEventListener('click', () => show(i))); cards.forEach((c, i) => c.addEventListener('click', () => show(i)));
    pause.addEventListener('click', () => { paused = !paused; pause.setAttribute('aria-pressed', String(paused)); });
    let timer = 0; row.addEventListener('scroll', () => { if (performance.now() < byHand) return; clearTimeout(timer); timer = setTimeout(() => { const m = row.scrollLeft + row.clientWidth / 2; let best = 0, d = 1e9; cards.forEach((c, i) => { const x = Math.abs(c.offsetLeft + c.offsetWidth / 2 - m); if (x < d) { d = x; best = i; } }); show(best, false); }, 120); }, { passive: true });
    frame((time, dt) => { if (!seen || cur < 0 || !row.clientWidth) return; const s = SL[cur], L = len(s); if (!paused) { clock += dt; if (clock >= L) { clock = L; hold += dt; if (hold > (photo ? 0.1 : 1.4)) { show(cur + 1); return; } } }
      if (photo) keys[cur].style.setProperty('--p', (clock / L).toFixed(3)); else plays[cur](ctx[cur], s.t[0] + clock); }); };
  { const probe = new Image(); probe.onload = () => cardsUp(PHOTOS, true); probe.onerror = () => cardsUp(SLIDES, false); probe.src = PHOTOS[0].src; }

  // the header after truffle.net (dark and truffle): the bar comes when the opening is left; out of the order key's place if that is in view
  { const bar = document.createElement('div'); bar.className = 'v-bar'; bar.innerHTML = `<a class="v-mark" href="#top">violet</a><a class="v-key" href="#order">order <b>$${ORDER.price}</b></a><button type="button" class="v-menu" aria-expanded="false" aria-label="The parts of the page"><i></i><i></i><i></i></button><nav class="v-list" hidden>${[['agent', 'the demo'], ['v-demo', 'what it does'], ['v-security', 'security'], ['v-missions', 'missions'], ['v-questions', 'questions'], ['order', 'order']].map(([id, name]) => `<a href="#${id}" data-kit="#${id.replace('v-security', 'k-math').replace('v-missions', 'k-missions')}">${name}</a>`).join('')}</nav>`;
    document.body.append(bar); const menu = $('.v-menu', bar), list = $('.v-list', bar); let on = false;
    const wants = () => ['dark', 'truffle', 'kit'].includes(document.documentElement.dataset.web) && scrollY > innerHeight * 0.55;
    const set = () => { const want = wants(); if (want === on) return; on = want; bar.classList.toggle('on', on);
      if (on && !still) { const key = $('.ch-hero .key.buy'), r = key ? key.getBoundingClientRect() : null, b = bar.getBoundingClientRect(), from = r && r.width && r.bottom > 0 && r.top < innerHeight ? `inset(${Math.max(0, r.top - b.top)}px ${Math.max(0, b.right - r.right)}px ${Math.max(0, b.bottom - r.bottom)}px ${Math.max(0, r.left - b.left)}px round 4px)` : 'inset(0 44% 0 44% round 8px)';
        bar.animate([{ clipPath: from, opacity: 0.4 }, { clipPath: 'inset(0 0 0 0 round 8px)', opacity: 1 }], { duration: 420, easing: OUT }); }
      if (!on) { list.hidden = true; menu.setAttribute('aria-expanded', 'false'); } };
    addEventListener('scroll', set, { passive: true }); new MutationObserver(set).observe(document.documentElement, { attributes: true, attributeFilter: ['data-web'] }); set();
    menu.addEventListener('click', () => { const open = list.hidden; list.hidden = !open; menu.setAttribute('aria-expanded', String(open)); });
    list.addEventListener('click', (e) => { const a = e.target.closest('a[data-kit]'); if (a && document.documentElement.dataset.web === 'kit' && a.dataset.kit !== a.getAttribute('href')) { e.preventDefault(); location.hash = a.dataset.kit; } list.hidden = true; menu.setAttribute('aria-expanded', 'false'); }); }
}
