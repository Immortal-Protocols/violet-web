// Community compute: people lend each other computing power, so the agent that builds your apps can run on the
// community's machines, not only on your own Mac.
// THIS IS A PLAN. It is not in the VioletOS repository yet. The page says so with one small chip ("planned") and a
// note by every picture that it shows an example. When it is built: set PLANNED to false (the chip and the notes go)
// and put real figures where the examples are. No number here is a fact.
// Layouts (they differ in idea):
//   a  one large card: a calm field of small round machines; "your build" goes from one to the next, each lighting
//      as it is reached; three facts in soft boxes under it (what you give, what you get, what stays private)
//   b  two columns: the statement and a key at the left; at the right a tall card with a list of example jobs,
//      each moving through machines until it is built
//   c  the sentence set very large with a pill in it that shows an example count; three picture cards under it
// What moves is transform or opacity, runs only while the section is seen, and stands still for reduced motion.
import './compute.css';
import { $, $$, still, frame, seen, REPO } from '../kit.js';

const PLANNED = true;
const HEAD = 'A computer made of everyone’s.';
const BODY = `${PLANNED ? 'The plan: people' : 'People'} lend each other computing power, so the agent that builds your apps can run on the community’s machines as well as on your own Mac.`;
const FACTS = [
  ['What you give', 'Time on your Mac while you are not using it.'],
  ['What you get', 'Your apps are built even while your own Mac is asleep or busy.'],
  ['What stays private', PLANNED ? 'Your work is to travel encrypted, as it does between your phone and your Mac today.' : 'Your work travels encrypted, as it does between your phone and your Mac.'],
];
const JOBS = ['a recipe book', 'a chess clock', 'a tide table', 'a packing list', 'a plant diary', 'a bus timetable', 'a training log', 'a reading list'];
const MACS = ['a mac mini', 'a macbook pro', 'a mac studio', 'an imac', 'a macbook air'];
const STEPS = 12;

const keys = '<div class="layouts" data-layouts="compute"></div>';
const chip = PLANNED ? '<span class="chip compute-plan">planned</span>' : '';
const note = (text = 'an example') => (PLANNED ? `<span class="compute-note">${text}</span>` : '');
const tag = (text) => `<div class="compute-tag">${chip}${note(text)}</div>`;
const facts = (cls) => FACTS.map(([a, b]) => `<article class="cbox ${cls}"><h3>${a}</h3><p>${b}</p></article>`).join('');
const dots = (n) => Array.from({ length: n }, () => '<i></i>').join('');
const sw = '<span class="compute-sw"><i></i></span>';

const MARKUP = {
  a: () => `<header class="sec-head keyed rise"><h2>${HEAD}</h2>${keys}<p class="body">${BODY}</p></header>
    <figure class="media compute-card rise" role="img" aria-label="Many small machines. Your build goes from one to the next.">
      ${tag('an example of how a build would travel')}
      <div class="compute-field" aria-hidden="true"></div>
      <span class="chip compute-build" aria-hidden="true">your build</span>
    </figure>
    <div class="compute-facts rise">${facts('compute-fact')}</div>`,
  b: () => `<div class="compute-cols">
      <header class="compute-say rise"><h2>${HEAD}</h2><p class="body">${BODY}</p>
        <div class="compute-act"><a class="key" href="${REPO}" rel="noopener">lend your mac</a>${chip}</div>${keys}</header>
      <figure class="media compute-list rise" role="img" aria-label="A list of apps being built, each on somebody's machine.">
        ${tag('example jobs, on example machines')}
        <ul aria-hidden="true">${Array.from({ length: 5 }, () => `<li class="compute-job"><b></b><span class="chip"></span><span class="compute-dots">${dots(STEPS)}</span></li>`).join('')}</ul>
      </figure>
    </div>`,
  c: () => `<header class="compute-big rise"><h2>${HEAD} <span class="compute-count"><i></i><b>212</b> machines${PLANNED ? ' · an example' : ''}</span></h2>
      <div class="compute-under"><p class="body">${BODY}</p><div class="compute-right">${chip}${keys}</div></div></header>
    <div class="compute-three rise">
      <article class="media compute-pic"><div class="compute-seat" aria-hidden="true"><div class="compute-mac"><div>${sw}</div><b></b><u></u></div></div><h3>${FACTS[0][0]}</h3><p>${FACTS[0][1]}</p></article>
      <article class="media compute-pic"><div class="compute-seat" aria-hidden="true"><div class="compute-mini">${dots(24)}</div></div><h3>${FACTS[1][0]}</h3><p>${FACTS[1][1]}</p></article>
      <article class="media compute-pic"><div class="compute-seat" aria-hidden="true"><div class="compute-way"><i></i><b></b><i></i></div></div><h3>${FACTS[2][0]}</h3><p>${FACTS[2][1]}</p></article>
    </div>`,
};

// a small steady source of chance, the same on every visit
const rnd = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ── a: the field. As many machines as the card has room for; the build goes rightward from one to another.
function field(el, off) {
  const box = $('.compute-field', el), pill = $('.compute-build', el), on = seen(box, '80px'), R = rnd(7); let cols = 0, rows = 0, nodes = [], c = 0, r = 0, wait = 0, trail = [];
  function lay() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const pitch = w < 500 ? 36 : 44, nc = Math.max(4, Math.floor(w / pitch)), nr = Math.max(3, Math.floor(h / pitch)); if (nc === cols && nr === rows) return;
    cols = nc; rows = nr; box.style.setProperty('--cols', cols); box.innerHTML = dots(cols * rows); nodes = $$('i', box); trail = []; c = -1; wait = 0; if (still) rest();
  }
  const at = (cc, rr) => nodes[rr * cols + cc];
  function put(n, quick) { const a = box.getBoundingClientRect(), b = n.getBoundingClientRect(), m = pill.parentElement.getBoundingClientRect(); pill.style.transition = quick ? 'none' : ''; pill.style.transform = `translate(${(b.left + b.width / 2 - m.left).toFixed(1)}px, ${(b.top + b.height / 2 - m.top - a.height / rows / 2).toFixed(1)}px) translate(-50%, -50%)`; }
  function step() {
    const fresh = c < 0 || c >= cols - 2;
    if (fresh) { for (const n of trail) n.className = ''; trail = []; c = 1 + Math.floor(R() * 2); r = 1 + Math.floor(R() * Math.max(1, rows - 2)); }
    else { c += 2 + Math.floor(R() * 3); r = Math.max(1, Math.min(rows - 1, r + Math.floor(R() * 5) - 2)); if (c > cols - 1) c = cols - 1; }
    for (const n of trail) n.className = 'was'; const n = at(c, r); if (!n) return; n.className = 'hot'; trail.push(n);
    if (fresh) { pill.style.opacity = 0; put(n, true); requestAnimationFrame(() => requestAnimationFrame(() => { pill.style.transition = ''; pill.style.opacity = 1; })); } else put(n, false);
  }
  // without motion: one build, standing, with the way it came
  function rest() { const way = [[2, 2], [5, 1], [8, 3], [11, 2]].filter(([x, y]) => x < cols && y < rows); way.forEach(([x, y], i) => { at(x, y).className = i === way.length - 1 ? 'hot' : 'was'; }); const last = way[way.length - 1]; if (last) { put(at(last[0], last[1]), true); pill.style.opacity = 1; } }
  const ro = new ResizeObserver(lay); ro.observe(box); off.push(() => ro.disconnect()); lay();
  if (!still) off.push(frame((t, dt) => { if (!on() || !nodes.length) return; wait -= dt; if (wait > 0) return; wait = 1.25; step(); }));
}

// ── b: the list. Every job goes through machines (its chip says which) until it is built, then another takes its row.
function list(el, off) {
  const rows = $$('.compute-job', el), on = seen($('.compute-list', el), '80px'), R = rnd(21); let next = 0;
  const S = rows.map((li, i) => ({ li, name: $('b', li), chip: $('.chip', li), d: $$('.compute-dots i', li), p: 0, v: 0, mac: -1, lit: -1, hold: 0, gone: 0, k: i }));
  function show(s) { const n = Math.min(STEPS, Math.floor(s.p)); if (n !== s.lit) { s.lit = n; s.d.forEach((x, j) => x.classList.toggle('on', j < n)); }
    const done = s.p >= STEPS, m = done ? -2 : Math.floor(s.p / 4); if (m !== s.mac) { s.mac = m; s.chip.textContent = done ? 'built' : `on ${MACS[(s.k * 2 + m + s.job) % MACS.length]}`; s.chip.classList.toggle('on', done); } }
  function start(s, p) { s.job = next; s.name.textContent = JOBS[next++ % JOBS.length]; s.p = p; s.v = 0.55 + R() * 0.7; s.mac = -1; s.lit = -1; s.hold = 0; s.gone = 0; show(s); }
  S.forEach((s, i) => start(s, [9.2, 5.4, 12, 2.3, 7.1][i]));
  if (still) return;
  off.push(frame((t, dt) => { if (!on()) return; for (const s of S) {
    if (s.gone > 0) { s.gone -= dt; if (s.gone <= 0) { start(s, 0); s.li.classList.remove('out'); } continue; }
    if (s.p >= STEPS) { s.hold += dt; if (s.hold > 2.2) { s.gone = 0.5; s.li.classList.add('out'); } continue; }
    s.p = Math.min(STEPS, s.p + s.v * dt); show(s); } }));
}

// ── c: the example count, moving a little now and then (its width is kept: the figures are tabular)
function count(el, off) {
  const b = $('.compute-count b', el), on = seen(b, '80px'), R = rnd(3); let n = 212, wait = 2; if (still) return;
  off.push(frame((t, dt) => { if (!on()) return; wait -= dt; if (wait > 0) return; wait = 1.6 + R() * 2.2; n = Math.max(184, Math.min(248, n + Math.floor(R() * 7) - 3)); b.textContent = n; }));
}

export default {
  id: 'compute',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    let off = [];
    new IntersectionObserver(([e]) => el.classList.toggle('compute-run', e.isIntersecting && !still), { rootMargin: '80px' }).observe(el);
    ctx.onLayout((v) => {
      for (const f of off) f(); off = [];
      el.innerHTML = MARKUP[v]();
      if (v === 'a') field(el, off); else if (v === 'b') list(el, off); else count(el, off);
    });
  },
};
