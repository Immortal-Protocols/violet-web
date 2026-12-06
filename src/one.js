// "Phone all the way" (/one/; rounds 77 and 81). One handset for the whole page; the whole demo is the page's spine: every stage of it is
// one screen of scroll (the page comes to rest on a stage), and on arriving there the handset plays that stage and goes to where it shows
// best: it comes nearer, turns, moves to the part of its screen that matters. (The owner: "the best approach might still be a full demo
// all along the way … on the right the ladder for the stages that you can smoothly tap on, in a mono font; on the left a text that smoothly
// blurs in as headline; and the phone zooms around, moves".)
// Three ways to set the words (the setting "way"; a link: ?way=alt):
//   left    one headline and one sentence at the left, coming out of a blur; the ladder of the stages at the right
//   alt     the same words on alternating sides, the handset on the other one
//   pills   on a dark studio ground: the stages are pills at the right; the one that is on opens and carries the words. Their type face,
//           their size and their look are settings (pfont, psize, plook)
import { BUILD, MATH, CAN, ORDER } from './content.js';
import { $, $$, clamp, still } from './kit.js';
import { ground } from './ground.js';
import { onLook, lookPanel, registerLayouts, layoutKeys } from './look.js';
import { handset, backdrop } from './handset.js';

registerLayouts('way', ['left', 'alt', 'pills']); registerLayouts('pfont', ['sans', 'mono']); registerLayouts('psize', ['m', 's', 'l', 'xl']); registerLayouts('plook', ['glass', 'solid', 'line', 'block']);

// the run's own clock (agent.js): 5.4 the wish is said · 9.7 the agent writes · 15.3 built · 16.6 the game · 22.6 Home with the new app ·
// 27 its menu · 29.3 the Store · 35 "Add to the Store" · 40.8 the others' apps · 47.3 Missions · 50.2 the end
// cam: how the handset stands for the stage (s how near, y up or down so a part of the screen is in the middle, ry a turn)
const CH = [
  { id: 'phone', nav: 'the phone', h: 'Built different.', p: 'The open-source phone your agent builds.', key: ['order · $199', '/#order', 'hot'], t: [0, 0.5], cam: { s: 0.98, ry: 0.4, rx: 0.03 } },
  { id: 'ask', nav: 'ask', h: 'Any app you want.', p: 'Say what you want. The agent builds it and puts it on your Home.', t: [0.6, 8.6], cam: { s: 1.3, y: 1.6, ry: -0.1 } },
  { id: 'write', nav: 'it writes', h: 'It writes it.', p: 'With the coding agent you already use, on your Mac.', t: [8.6, 14.6], cam: { s: 1.46, y: -1.2, ry: 0.12 } },
  { id: 'build', nav: 'it builds', h: 'It builds it.', p: 'In seconds, not hours.', t: [14.6, 21.4], cam: { s: 1.14, ry: -0.14 } },
  { id: 'home', nav: 'on your phone', h: 'It is on your phone.', p: 'Checked, installed, with its own tile on Home.', t: [21.4, 25.2], cam: { s: 1.5, y: -4.2, ry: 0.1 } },
  { id: 'share', nav: 'share', h: 'Share it with everyone.', p: 'One press, and it is open source and in the Store.', t: [25.2, 35.0], cam: { s: 1.38, y: -3.0, ry: -0.12 } },
  { id: 'points', nav: 'earn points', h: 'Contribute and earn points.', p: 'Everyone who builds a part of Violet earns points for it.', t: [35.0, 40.6], cam: { s: 1.2, y: 1.2, ry: 0.1 } },
  { id: 'store', nav: 'everyone’s apps', h: 'Get every app others build.', p: CAN.cards[2].text, t: [40.6, 47.0], cam: { s: 1.26, y: -0.6, ry: -0.1 } },
  { id: 'missions', nav: 'missions', h: BUILD.head, p: BUILD.body, key: ['all missions', '/missions/', 'quiet'], t: [47.0, 50.2], cam: { s: 1.4, y: -1.4, ry: 0.08 } },
  { id: 'math', nav: 'secured by math', h: MATH.head, p: MATH.body, t: [50.2, 50.2], cam: { s: 1.05, ry: 0.5, scan: 1, xr: 0.6 } },
  { id: 'back', nav: 'your back', h: 'Design your phone’s back.', p: 'Draw it, say it, or give a picture. A laser lightens the surface in that shape: you can see it, but you can’t feel it.', key: ['design it', '/laser/', 'quiet'], t: [50.2, 50.2], cam: { s: 1.02, ry: Math.PI + 0.36, rx: 0.04 } },
  { id: 'order', nav: 'order', h: ORDER.head, p: `$${ORDER.price}. ${ORDER.has.map((x) => x[0]).join(', ')}.`, key: ['order · $199', '/#order', 'hot'], t: [0.2, 0.2], cam: { s: 0.98, ry: -0.34, rx: 0.03 } },
];

ground(); backdrop(0.55); lookPanel();
{ const bar = $('.bar'), set = () => bar.classList.toggle('over', scrollY > 8); addEventListener('scroll', set, { passive: true }); set(); }

// the page: a screen of scroll for every stage (the page rests on a stage); the words stand fixed and change with the stage
$('#one').innerHTML = CH.map((c) => `<section class="one-ch" id="ch-${c.id}" aria-label="${c.nav}"></section>`).join('')
  + `<div class="one-caps">${CH.map((c, i) => `<div class="one-say" data-i="${i}" data-side="${i % 2 ? 'r' : 'l'}">${i ? `<h2>${c.h}</h2>` : `<h1>${c.h}</h1>`}<p>${c.p}</p>${c.key ? `<a class="key ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : ''}</div>`).join('')}</div>`
  + `<ol class="one-pills">${CH.map((c, i) => `<li data-i="${i}"><a href="#ch-${c.id}"><b>${c.nav}</b><span><strong>${c.h}</strong>${c.p.replace(/<[^>]+>/g, '')}</span></a></li>`).join('')}</ol>`
  + '<div class="one-set"><div class="layouts named" data-layouts="way" data-label="way"></div><div class="layouts named one-pset" data-layouts="pfont" data-label="pills: type"></div><div class="layouts named one-pset" data-layouts="psize" data-label="size"></div><div class="layouts named one-pset" data-layouts="plook" data-label="look"></div></div>';
$('#one-nav').innerHTML = `<ol>${CH.map((c) => `<li><a href="#ch-${c.id}"><span>${c.nav}</span><i></i></a></li>`).join('')}</ol>`;
$('#one-blocks').innerHTML = CH.map(() => '<i></i>').join('');
const secs = $$('.one-ch'), links = $$('#one-nav a'), blocks = $$('#one-blocks i'), says = $$('.one-say'), pills = $$('.one-pills li');
layoutKeys(document);
let way = 'left';
onLook((L) => { const d = document.documentElement.dataset; d.type = L.layouts.type; way = L.layouts.way || 'left'; d.way = way; d.pfont = L.layouts.pfont; d.psize = L.layouts.psize; d.plook = L.layouts.plook; });

const h = handset($('#stage'));
let on = -1, clock = 0;
h.onFrame = (time, dt) => {
  // the stage under the middle of the window
  const mid = innerHeight * 0.5; let i = 0; for (let k = 0; k < secs.length; k++) if (secs[k].getBoundingClientRect().top <= mid) i = k;
  const c = CH[i], narrow = innerWidth < 821, len = c.t[1] - c.t[0];
  if (i !== on) { on = i; clock = c.t[0]; links.forEach((a, k) => a.classList.toggle('on', k === i)); says.forEach((x, k) => x.classList.toggle('on', k === i)); pills.forEach((x, k) => x.classList.toggle('on', k === i)); blocks.forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('was', k < i); }); document.documentElement.dataset.ch = c.id; }
  // the handset plays the stage once (a long one a little faster), then waits at its end
  if (len > 0 && clock < c.t[1]) clock = Math.min(c.t[1], clock + (still ? len : dt * (len / clamp(len, 2.4, 7))));
  h.t = clock;
  // where it stands: beside the words (to the other side of them where they alternate; at the left of the pills); nearer and moved as the stage asks
  const side = way === 'alt' ? (i % 2 ? -1 : 1) * 4.0 : way === 'pills' ? -3.4 : 0.7, sway = still ? 0 : 0.04 * Math.sin(time * 0.6);
  h.pose = narrow ? { ...c.cam, x: 0, y: 2.8 + (c.cam.y || 0) * 0.5, s: Math.min(0.95, (c.cam.s || 1) * 0.68), ry: (c.cam.ry || 0) + sway }
    : { ...c.cam, x: side, y: c.cam.y || 0, ry: (c.cam.ry || 0) + sway };
};
