// "Phone all the way" (/one/; rounds 77, 81 and 82). One handset for the whole page; the whole demo is the page's spine: every stage of it
// is one screen of scroll (the page comes to rest on a stage), and on arriving there the handset plays that stage and goes to where it
// shows best: it comes nearer, turns, moves to the part of its screen that matters. (The owner: "the best approach might still be a full
// demo all along the way … on the right the ladder for the stages that you can smoothly tap on, in a mono font; on the left a text that
// smoothly blurs in as headline; and the phone zooms around, moves".)
// The ways to set the words (the setting "way"; a link: ?way=arc):
//   left    one headline and one sentence at the left, coming out of a blur; the ladder of the stages at the right
//   alt     the same words on alternating sides, the handset on the other one
//   pills   on a dark studio ground: the stages are pills at the right; the one that is on opens and carries the words
// and the owner's five of round 82 ("the whole page is the demo of the phone … for this to work everything has to look super sexy"):
//   arc     the headlines stand on a dial around the handset and turn with the page: the one that is on lies level at the handset's right
//           with its sentence, the others fan away above and below, small; a ruler of ticks runs along the dial ("kind of radial")
//   big     very large words at the left, coming out of a blur word by word; the handset at the right
//   run     white; one running text at the left in large type that goes by as the page is read, its words turning dark as they are
//           reached (after bam-works.com and the Opal Tadpole page), with the system's block pictures set into it; the handset at the right
//   weave   white; the headline in very large type across the window, the handset standing in it: one line passes behind it, the other
//           in front of it (and turns light where it lies on the handset); the lines come from two sides and the handset goes through
//   ad      a printed advertisement of forty years ago: paper, the headline in black bars, a one-bit plate (the owner's reference pictures
//           as stand-ins for the skit pictures he will make: public/slides/ad/, not in the repository; without them a block picture)
import { BUILD, MATH, CAN, ORDER } from './content.js';
import { $, $$, clamp, smooth, lerp, still, css } from './kit.js';
import { ground } from './ground.js';
import { onLook, lookPanel, registerLayouts, layoutKeys, MODES } from './look.js';
import { handset, backdrop } from './handset.js';
import { drawRows, still as rowsOf } from './pixels.js';

registerLayouts('way', ['left', 'alt', 'pills', 'arc', 'big', 'run', 'weave', 'ad']); registerLayouts('pfont', ['sans', 'mono']); registerLayouts('psize', ['m', 's', 'l', 'xl']); registerLayouts('plook', ['glass', 'solid', 'line', 'block']);

// the run's own clock (agent.js): 5.4 the wish is said · 9.7 the agent writes · 15.3 built · 16.6 the game · 22.6 Home with the new app ·
// 27 its menu · 29.3 the Store · 35 "Add to the Store" · 40.8 the others' apps · 47.3 Missions · 50.2 the end
// cam: how the handset stands for the stage (s how near, y up or down so a part of the screen is in the middle, ry a turn)
// big: other words for the very large setting · ico: the block picture set into the running text · plate: the advertisement's picture
// (a file of public/slides/ad/, or px: one of the system's block pictures)
const CH = [
  { id: 'phone', nav: 'the phone', h: 'Built different.', p: 'The open-source phone your agent builds.', key: ['order · $199', '/#order', 'hot'], t: [0, 0.5], cam: { s: 0.98, ry: 0.4, rx: 0.03 }, plate: 'hold' },
  { id: 'ask', nav: 'ask', h: 'Any app you want.', p: 'Say what you want. The agent builds it and puts it on your Home.', t: [0.6, 8.6], cam: { s: 1.3, y: 1.6, ry: -0.1 }, ico: 'messages', plate: 'hands' },
  { id: 'write', nav: 'it writes', h: 'It writes it.', p: 'With the coding agent you already use, on your Mac.', t: [8.6, 14.6], cam: { s: 1.46, y: -1.2, ry: 0.12 }, ico: 'notes', plate: 'mouse' },
  { id: 'build', nav: 'it builds', h: 'It builds it.', p: 'In seconds, not hours.', t: [14.6, 21.4], cam: { s: 1.14, ry: -0.14 }, ico: 'build', plate: 'make' },
  { id: 'home', nav: 'on your phone', h: 'It is on your phone.', p: 'Checked, installed, with its own tile on Home.', t: [21.4, 25.2], cam: { s: 1.5, y: -4.2, ry: 0.1 }, ico: 'pixels', plate: 'inside' },
  { id: 'share', nav: 'share', h: 'Share it with everyone.', p: 'One press, and it is open source and in the Store.', t: [25.2, 35.0], cam: { s: 1.38, y: -3.0, ry: -0.12 }, ico: 'globe', plate: 'give' },
  { id: 'points', nav: 'earn points', h: 'Contribute and earn points.', p: 'Everyone who builds a part of Violet earns points for it.', t: [35.0, 40.6], cam: { s: 1.2, y: 1.2, ry: 0.1 }, ico: 'trail', px: 'trail' },
  { id: 'store', nav: 'everyone’s apps', h: 'Get every app others build.', big: 'Unlimited free software.', p: CAN.cards[2].text, t: [40.6, 47.0], cam: { s: 1.26, y: -0.6, ry: -0.1 }, ico: 'store', px: 'store' },
  { id: 'missions', nav: 'missions', h: BUILD.head, p: BUILD.body, key: ['all missions', '/missions/', 'quiet'], t: [47.0, 50.2], cam: { s: 1.4, y: -1.4, ry: 0.08 }, ico: 'compass', plate: 'panel' },
  { id: 'math', nav: 'secured by math', h: MATH.head, p: MATH.body, t: [50.2, 50.2], cam: { s: 1.05, ry: 0.5, scan: 1, xr: 0.6 }, ico: 'files', plate: 'cut' },
  { id: 'back', nav: 'your back', h: 'Design your phone’s back.', p: 'Draw it, say it, or give a picture. A laser lightens the surface in that shape: you can see it, but you can’t feel it.', key: ['design it', '/laser/', 'quiet'], t: [50.2, 50.2], cam: { s: 1.02, ry: Math.PI + 0.36, rx: 0.04 }, px: 'pixels' },
  { id: 'order', nav: 'order', h: ORDER.head, p: `$${ORDER.price}. ${ORDER.has.map((x) => x[0]).join(', ')}.`, key: ['order · $199', '/#order', 'hot'], t: [0.2, 0.2], cam: { s: 0.98, ry: -0.34, rx: 0.03 }, plate: 'hold' },
];
const N = CH.length, plain = (s) => s.replace(/<[^>]+>/g, ''), no = (i) => String(i + 1).padStart(2, '0');
const words = (s) => s.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
const key = (c) => (c.key ? `<a class="key ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : '');
// a headline in lines of about the same length: two for the weave, as many as it takes for the advertisement's bars
function lines(s, n) { const w = s.split(' '), goal = s.length / n, out = []; let cur = '';
  for (const x of w) { const next = cur ? `${cur} ${x}` : x; if (cur && out.length < n - 1 && Math.abs(next.length - goal) > Math.abs(cur.length - goal)) { out.push(cur); cur = x; } else cur = next; } out.push(cur); return out; }

ground(); backdrop(0.55); lookPanel();
{ const bar = $('.bar'), set = () => bar.classList.toggle('over', scrollY > 8); addEventListener('scroll', set, { passive: true }); set(); }

// the page: a screen of scroll for every stage (the page rests on a stage); the words stand fixed and change with the stage. For the
// running text and the weave the words are in the stage's own screen and go by with it
$('#one').innerHTML = CH.map((c, i) => { const [a, b] = lines(c.h, 2).length > 1 ? lines(c.h, 2) : [c.h, ''];
  return `<section class="one-ch" id="ch-${c.id}" aria-label="${c.nav}">
    <p class="one-run">${words(c.h)}${c.ico ? ` <canvas class="w one-ic" data-px="${c.ico}" width="64" height="64" aria-hidden="true"></canvas>` : ''} ${words(plain(c.p))}${c.key ? ` <a class="key w ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : ''}</p>
    <div class="one-wv"><h2 aria-label="${c.h}"><span class="wv-a" aria-hidden="true">${a}</span><span class="wv-b" aria-hidden="true">${b}</span></h2><div class="wv-more"><p>${c.p}</p>${key(c)}</div></div></section>`; }).join('')
  + `<div class="one-caps">${CH.map((c, i) => { const h = c.big ? `<span class="h-std">${words(c.h)}</span><span class="h-big">${words(c.big)}</span>` : words(c.h); return `<div class="one-say" data-i="${i}" data-side="${i % 2 ? 'r' : 'l'}">${i ? `<h2>${h}</h2>` : `<h1>${h}</h1>`}<p>${c.p}</p>${key(c)}</div>`; }).join('')}</div>`
  + `<div class="one-arc">${Array.from({ length: (N - 1) * 4 + 1 }, (_, j) => `<span class="arc-tk${j % 4 ? ' minor' : ''}" data-d="${j / 4}"><i></i></span>`).join('')}${CH.map((c, i) => `<div class="arc-it" data-i="${i}"><div class="arc-in"><a href="#ch-${c.id}"><h2>${c.h}</h2></a><div class="arc-more"><p>${c.p}</p>${key(c)}</div></div></div>`).join('')}</div>`
  + `<div class="one-ad">${CH.map((c, i) => `<div class="ad-pg" data-i="${i}"><p class="ad-no">violet · no. ${no(i)} of ${N} · ${c.nav}</p><h2 class="ad-head" aria-label="${c.h}">${lines(c.h, Math.max(2, Math.ceil(c.h.length / 12))).map((l, k) => `<span class="ad-bar" style="--i:${k}" aria-hidden="true">${l}</span>`).join('')}</h2>
      <figure class="ad-plate">${c.plate ? `<img src="/slides/ad/${c.plate}.png" alt="" decoding="async" data-px="${c.px || c.ico || 'pixels'}">` : `<canvas data-px="${c.px || 'pixels'}" aria-hidden="true"></canvas>`}</figure><p class="ad-copy">${c.p}</p>${key(c)}</div>`).join('')}</div>`
  + `<ol class="one-pills">${CH.map((c, i) => `<li data-i="${i}"><a href="#ch-${c.id}"><b>${c.nav}</b><span><strong>${c.h}</strong>${plain(c.p)}</span></a></li>`).join('')}</ol>`
  + '<div class="one-set"><div class="layouts named" data-layouts="way" data-label="way"></div><div class="layouts named one-pset" data-layouts="pfont" data-label="pills: type"></div><div class="layouts named one-pset" data-layouts="psize" data-label="size"></div><div class="layouts named one-pset" data-layouts="plook" data-label="look"></div></div>';
$('#one-nav').innerHTML = `<ol>${CH.map((c) => `<li><a href="#ch-${c.id}"><span>${c.nav}</span><i></i></a></li>`).join('')}</ol>`;
$('#one-blocks').innerHTML = CH.map(() => '<i></i>').join('');
const secs = $$('.one-ch'), links = $$('#one-nav a'), blocks = $$('#one-blocks i'), says = $$('.one-say'), pills = $$('.one-pills li'), pages = $$('.ad-pg');

// ── the ground of a way: the page's own, or white (run, weave), or paper (ad). The colours are set on the body, so the look's own stay
// what they are for every other page; the handset takes the same ground
const PAPER = { ground: '#ece5d3', box: '#e2dac6', box2: '#d8cfb9', key: '#cdc4ad', ink: '#1a1611', ink2: '#4c4539', ink3: '#7c7464', line: '#cbc2ab', tile: '#e2dac6', onTile: '#1a1611' };
const LIGHT = { run: MODES.find((m) => m.id === 'white'), weave: MODES.find((m) => m.id === 'white'), ad: { ...MODES.find((m) => m.id === 'paper'), v: PAPER } };
const fix = (L) => { const m = LIGHT[L.layouts.way]; return m ? { ...L, ...m, ground: m.v.ground, layouts: L.layouts } : L; };
let way = 'left', setKeys = [];
function groundOf(w) { const m = LIGHT[w], b = document.body.style, d = document.documentElement; setKeys.forEach((k) => b.removeProperty(k)); setKeys = [];
  if (!m) { delete d.dataset.og; d.style.removeProperty('--og'); return; }
  const set = (k, v) => { b.setProperty(k, v); setKeys.push(k); }; for (const [k, v] of Object.entries(m.v)) set('--' + k.replace(/[A-Z0-9]/g, (c) => '-' + c.toLowerCase()), v);
  const n = parseInt(m.v.ink.slice(1), 16), c = `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`; set('--soft', `rgba(${c}, 0.05)`); set('--soft-2', `rgba(${c}, 0.09)`);
  d.dataset.og = 'light'; d.style.setProperty('--og', m.v.ground); }

// the block pictures: in the running text, and where the advertisement has no plate (or its plate is not there)
function block(cv, size) { const rows = rowsOf(cv.dataset.px, 'block'); if (!rows) return; const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = css('--ink', cv) || '#000'; const s = size || cv.height; drawRows(c, rows, (cv.width - s) / 2, (cv.height - s) / 2, s, 'block'); }
const runIcons = $$('.one-ic'), drawBlocks = () => { runIcons.forEach((cv) => block(cv)); $$('.ad-plate canvas').forEach((cv) => { cv.width = 432; cv.height = 324; block(cv, 224); }); };
$$('.ad-plate img').forEach((img) => img.addEventListener('error', () => { const cv = document.createElement('canvas'); cv.dataset.px = img.dataset.px; cv.setAttribute('aria-hidden', 'true'); img.replaceWith(cv); drawBlocks(); }, { once: true }));


// ── arc: where every headline and every tick stands for a place of the page (pos: 0 the first stage … N-1 the last, with every step between)
const arcItems = $$('.arc-it'), arcIn = $$('.arc-in'), ticks = $$('.arc-tk'), STEP = 10.5, ARCX = -4.6;
let arcAt = '', sizes = [];
function measure() { sizes = arcIn.map((el) => ({ h: el.firstElementChild.offsetHeight, more: el.lastElementChild.offsetHeight })); }
addEventListener('resize', () => { arcAt = runAt = wvAt = ''; measure(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { arcAt = ''; measure(); });
function arc(pos) { const W = innerWidth, H = innerHeight, at = `${pos.toFixed(4)} ${W} ${H}`; if (at === arcAt) return; arcAt = at;
  const cx = W / 2 + ARCX * H / 22.9, cy = H / 2, R = clamp(H * 0.4, 290, 440), near = Math.round(pos), sz = sizes[near] || { h: 110, more: 90 }, nearK = 1 - smooth(clamp(Math.abs(pos - near) / 0.5));
  // the headline that is on needs room: half its height above, half of it and its sentence below; the neighbours stand off by that much
  const deg = (px) => Math.asin(clamp(px / R, 0, 0.92)) * 57.2958, up = Math.max(4, lerp(6, deg(sz.h / 2 + 34) - STEP, nearK)), down = Math.max(4, lerp(6, deg(sz.h / 2 + sz.more + 44) - STEP, nearK));
  const th = (d) => d * STEP + (d < 0 ? -up : down) * smooth(Math.min(Math.abs(d), 1));
  const fade = (a) => (a > 3.7 ? 0 : 1 - smooth(clamp((a - 2.4) / 1.3)));
  arcItems.forEach((el, k) => { const d = k - pos, a = Math.abs(d), o = fade(a) * lerp(1, 0.56, smooth(clamp(a / 0.8))), s = el.style; if (o <= 0.01) { s.visibility = 'hidden'; return; }
    s.visibility = 'visible'; s.opacity = o.toFixed(3); s.setProperty('--near', (1 - smooth(clamp(a / 0.42))).toFixed(3)); s.transform = `translate(${cx.toFixed(1)}px, ${cy}px) rotate(${th(d).toFixed(3)}deg) translateX(${R}px) scale(${lerp(1, 0.44, smooth(Math.min(a, 1))).toFixed(4)})`; el.classList.toggle('here', a < 0.5); });
  ticks.forEach((el) => { const d = +el.dataset.d - pos, a = Math.abs(d), o = fade(a), s = el.style; if (o <= 0.01) { s.visibility = 'hidden'; return; } const nk = 1 - smooth(clamp(a / 0.5));
    s.visibility = 'visible'; s.opacity = (o * (el.classList.contains('minor') ? 0.5 : lerp(0.8, 1, nk))).toFixed(3); s.transform = `translate(${cx.toFixed(1)}px, ${cy}px) rotate(${th(d).toFixed(3)}deg) translateX(${R - 24}px)`; if (!el.classList.contains('minor')) { el.firstChild.style.transform = `scaleX(${(1 + 2.4 * nk).toFixed(3)})`; el.classList.toggle('here', nk > 0.5); } }); }

// ── run: the words of the running text turn dark as the page reaches them (a paragraph's share of the way past the reading line)
const runs = $$('.one-run').map((p) => ({ p, w: $$('.w', p), n: 0 })); let runAt = '';
function run(i) { const H = innerHeight, at = `${Math.round(scrollY)} ${H} ${i}`; if (at === runAt) return; runAt = at; const line = H * 0.62;
  runs.forEach((r, k) => { const b = r.p.getBoundingClientRect(), n = b.top > H ? 0 : b.bottom < 0 ? r.w.length : Math.round(clamp((line - b.top) / Math.max(1, b.height)) * r.w.length);
    if (n !== r.n) { for (let j = Math.min(n, r.n); j < Math.max(n, r.n); j++) r.w[j].classList.toggle('lit', j < n); r.n = n; } secs[k].classList.toggle('past', k < i); }); }

// ── weave: the two lines of a headline come from two sides as their screen comes, and stand over each other when the page rests on it
const wv = $$('.one-wv').map((el) => ({ el, a: $('.wv-a', el), b: $('.wv-b', el) })); let wvAt = '';
function weave() { const H = innerHeight, at = `${Math.round(scrollY * 2)} ${H}`; if (at === wvAt) return; wvAt = at;
  wv.forEach((x, k) => { const r = secs[k].getBoundingClientRect(), d = (r.top + r.height / 2 - H / 2) / H; if (Math.abs(d) > 1.3) return; const v = still ? 0 : d * 7; x.a.style.transform = `translate3d(${v.toFixed(2)}vw, 0, 0)`; x.b.style.transform = `translate3d(${(-v).toFixed(2)}vw, 0, 0)`; }); }

layoutKeys(document);
onLook((L) => { const d = document.documentElement.dataset; d.type = L.layouts.type; way = L.layouts.way || 'left'; d.way = way; d.pfont = L.layouts.pfont; d.psize = L.layouts.psize; d.plook = L.layouts.plook; groundOf(way); requestAnimationFrame(drawBlocks); arcAt = runAt = wvAt = ''; measure(); fitWeave(); });

// the weave's headline is as large as the window lets it be: its longer line six tenths of the window wide, the two lines together no
// higher than three tenths of it (the handset stands above them)
function fitWeave() { if (way !== 'weave') return; const W = innerWidth, H = innerHeight, narrow = W < 821, target = W * (narrow ? 0.88 : 0.62);
  wv.forEach((x) => { const w = Math.max(...[x.a, x.b].map((el) => { el.style.fontSize = '100px'; return el.offsetWidth; })), n = x.b.textContent ? 2 : 1, fs = Math.min(target / Math.max(1, w) * 100, H * (narrow ? 0.2 : 0.29) / (n * 0.86), W * (narrow ? 0.2 : 0.13));
    x.a.style.fontSize = x.b.style.fontSize = `${fs.toFixed(1)}px`; }); }
addEventListener('resize', fitWeave); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWeave);

// where the handset stands for a way: x; how near at most; how much of the stage's up and down it takes
const STAND = { left: [0.7, 9, 1], pills: [-3.4, 9, 1], arc: [ARCX, 1.2, 0.55], big: [6.9, 1.3, 1], run: [7.0, 1.3, 1], weave: [0, 0.78, 0.2, 3.0], ad: [5.0, 1.24, 0.8] };
const h = handset($('#stage'), { fix });
let on = -1, clock = 0;
h.onFrame = (time, dt) => {
  // the stage under the middle of the window
  const mid = innerHeight * 0.5; let i = 0; for (let k = 0; k < secs.length; k++) if (secs[k].getBoundingClientRect().top <= mid) i = k;
  const c = CH[i], narrow = innerWidth < 821, len = c.t[1] - c.t[0];
  if (i !== on) { on = i; clock = c.t[0]; [links, says, pills, pages].forEach((list) => list.forEach((x, k) => x.classList.toggle('on', k === i))); blocks.forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('was', k < i); }); document.documentElement.dataset.ch = c.id; }
  // the handset plays the stage once (a long one a little faster), then waits at its end
  if (len > 0 && clock < c.t[1]) clock = Math.min(c.t[1], clock + (still ? len : dt * (len / clamp(len, 2.4, 7))));
  h.t = clock;
  if (way === 'arc' && !narrow) arc(clamp(scrollY / innerHeight, 0, N - 1)); else if (way === 'run') run(i); else if (way === 'weave') weave();
  // where it stands: beside the words (to the other side of them where they alternate); nearer and moved as the stage asks
  const [x, near, yk, y0 = 0] = way === 'alt' ? [(i % 2 ? -1 : 1) * 4.0, 9, 1] : STAND[way] || STAND.left, sway = still ? 0 : 0.04 * Math.sin(time * 0.6);
  const small = way === 'run' || way === 'weave';   /* (narrow windows: these two keep the handset small at the head, their words under it) */
  h.pose = narrow ? { ...c.cam, x: 0, y: (small ? (way === 'run' ? 5.2 : 4.6) : 2.8) + (c.cam.y || 0) * (small ? 0.2 : 0.5), s: Math.min(small ? 0.58 : 0.95, (c.cam.s || 1) * (small ? 0.5 : 0.68)), ry: (c.cam.ry || 0) + sway }
    : { ...c.cam, x, y: y0 + (c.cam.y || 0) * yk, s: Math.min(c.cam.s || 1, near), ry: (c.cam.ry || 0) + sway };
};
