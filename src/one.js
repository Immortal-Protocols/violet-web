// A direction of its own (round 77; the owner: "the full website is just the phone, everything explained in the demo of the thing").
// One handset stays in the middle of the window for the whole page. The page is a row of chapters; each chapter is shown on the handset:
// its screen plays that part of the run (how far is the scroll's doing: the reader drives the demo), or the handset turns, is seen
// through, shows its back. Beside it stand only one line and one sentence per chapter (at the left, kept in view while the chapter
// lasts), the list of the chapters in small monospace with a block at the one that is on (at the right; a press goes there), and a row
// of blocks at the foot that fills as the page is read. Nothing else: no cards, no sections of their own.
import { BUILD, MATH, CAN, ORDER } from './content.js';
import { $, $$, clamp, lerp, smooth } from './kit.js';
import { ground } from './ground.js';
import { onLook, lookPanel } from './look.js';
import { handset, backdrop } from './handset.js';

// what the handset's screen shows is the run's own clock (agent.js): 0 Home · 5.4 the wish is said · 9.7 the agent writes · 16.6 the game ·
// 22.6 Home with the new app · 27 its menu · 29.3 the Store · 35 "Add to the Store" · 40.8 the others' apps · 47.3 Missions · 50.2 the end
const CH = [
  { id: 'phone', nav: 'the phone', h: 'Built different.', p: 'The open-source phone your agent builds.', key: ['order · $199', '/#order', 'hot'], vh: 100, t: [0, 0.6], pose: { s: 0.98, ry: 0.4, rx: 0.03 } },
  { id: 'ask', nav: 'any app you want', h: 'Any app you want.', p: 'Say what you want. The agent builds it and puts it on your Home.', vh: 280, t: [0.6, 23.4], pose: { s: 1.14 } },
  { id: 'share', nav: 'share it', h: 'Share it with everyone.', p: 'One press, and it is open source and in the Store. You earn points for it.', vh: 200, t: [23.4, 40.6], pose: { s: 1.14 } },
  { id: 'store', nav: 'everyone’s apps', h: 'Get every app others build.', p: CAN.cards[2].text, vh: 110, t: [40.6, 47.0], pose: { s: 1.14 } },
  { id: 'missions', nav: 'missions', h: BUILD.head, p: BUILD.body, key: ['all missions', '/missions/', 'quiet'], vh: 120, t: [47.0, 50.2], pose: { s: 1.14 } },
  { id: 'math', nav: 'secured by math', h: MATH.head, p: MATH.body, more: MATH.cards.map((c) => c.name), vh: 130, t: [50.2, 50.2], pose: { s: 1.04, ry: 0.5, scan: 1, xr: 0.6 } },
  { id: 'back', nav: 'your back', h: 'Design your phone’s back.', p: 'Draw it, say it, or give a picture. A laser lightens the surface in that shape: you can see it, but you can’t feel it.', key: ['design it', '/laser/', 'quiet'], vh: 120, t: [50.2, 50.2], pose: { s: 1.02, ry: Math.PI + 0.36, rx: 0.04 } },
  { id: 'order', nav: 'order', h: ORDER.head, p: `$${ORDER.price}. ${ORDER.has.map((x) => x[0]).join(', ')}.`, key: ['order · $199', '/#order', 'hot'], vh: 110, t: [0.2, 0.2], pose: { s: 0.98, ry: -0.34, rx: 0.03 } },
];

ground(); backdrop(0.55); lookPanel(); onLook((L) => { document.documentElement.dataset.type = L.layouts.type; });
{ const bar = $('.bar'), set = () => bar.classList.toggle('over', scrollY > 8); addEventListener('scroll', set, { passive: true }); set(); }

// the chapters: each a stretch of the page as long as it needs; its words stay in view while it lasts
$('#one').innerHTML = CH.map((c, i) => `<section class="one-ch" id="ch-${c.id}" style="height:${c.vh}vh" aria-label="${c.nav}"><div class="one-say">${i ? `<h2>${c.h}</h2>` : `<h1>${c.h}</h1>`}<p>${c.p}</p>${c.more ? `<ul class="one-more">${c.more.map((m) => `<li>${m}</li>`).join('')}</ul>` : ''}${c.key ? `<a class="key ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : ''}</div></section>`).join('');
$('#one-nav').innerHTML = `<ol>${CH.map((c) => `<li><a href="#ch-${c.id}"><i></i>${c.nav}</a></li>`).join('')}</ol>`;
$('#one-blocks').innerHTML = CH.map(() => '<i></i>').join('');
const secs = $$('.one-ch'), links = $$('#one-nav a'), blocks = $$('#one-blocks i');

const h = handset($('#stage'));
let on = -1;
h.onFrame = () => {
  // which chapter is under the middle of the window, and how far through it
  const mid = innerHeight * (innerWidth < 821 ? 0.92 : 0.64); let i = 0, u = 0;   /* (a chapter is on from the moment its words come into view from below) */ for (let k = 0; k < secs.length; k++) { const r = secs[k].getBoundingClientRect(); if (r.top <= mid) { i = k; u = clamp((mid - r.top) / r.height); } }
  const c = CH[i], narrow = innerWidth < 821;
  h.t = lerp(c.t[0], c.t[1], u);
  // the handset: in the middle (higher, and smaller, on a narrow window, where the words stand under it); it sways a little while the opening lasts
  h.pose = { ...c.pose, x: narrow ? 0 : 0.6, y: narrow ? 2.6 : 0, s: (c.pose.s || 1) * (narrow ? 0.7 : 1) };
  if (i !== on) { on = i; links.forEach((a, k) => a.classList.toggle('on', k === i)); secs.forEach((x, k) => x.classList.toggle('on', k === i)); document.documentElement.dataset.ch = c.id; }
  blocks.forEach((b, k) => { const f = k < i ? 1 : k === i ? smooth(u) : 0; b.style.setProperty('--f', f.toFixed(3)); b.classList.toggle('on', k === i); });
};
