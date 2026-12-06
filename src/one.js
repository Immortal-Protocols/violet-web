// "Phone all the way" (/one/; rounds 77, 81 and 82). One handset for the whole page; the whole demo is the page's spine: every stage of it
// is one screen of scroll, and the handset plays that stage as the page comes to it. (The owner: "the best approach might still be a full
// demo all along the way … the ladder for the stages … a text that smoothly blurs in as headline; and the phone zooms around, moves".)
// The ways to set the words (the setting "way"; a link: ?way=arc):
//   left    one headline and one sentence at the left, coming out of a blur; the ladder of the stages at the right
//   alt     the same words on alternating sides, the handset on the other one
//   pills   the stages are pills at the right; the one that is on opens and carries the words
//   arc     the headlines stand on a dial and turn with the page: the one that is on lies level with its sentence, the others fan away
//           above and below, small; a ruler of ticks runs along the dial. Where it stands (arcat), which way it bends (arcdir), how much
//           (arcbend) and what stands on it (arcset: large words, small monospace, pills) are settings
//   big     very large words at the left, coming out of a blur word by word; nothing else
//   box     (round 84) on a ground with a surface (a matte sheet, a ruled room with depth, moving blocks; dark tones or a light technical
//           blue; film grain): a box follows the part of the handset that matters, as a recognising eye would, a second box carries the
//           words, typed; the handset is lit differently from stage to stage, a pool of light passing over it (src/field.js, src/onebox.js)
//   run     one running text in large type that goes by as the page is read, its words turning dark as they are reached (after
//           bam-works.com and the Opal Tadpole page), with the system's block pictures set into it; at the left with the handset large at
//           the right, or (runat: centre) in the middle under the handset
// After the owner's words of 6 Dec, late: the handset no longer jumps to a stage's pose when the stage changes ("it flips through it …
// the phone should be one smooth arcing motion through the whole thing"): its pose is read off the page's place, with every step between
// two stages, and it turns one way through the whole page. The ground is a setting (ground); so is whether the page comes to rest on a
// stage (hold). The side key is pressed twice again before the agent listens, and the handset is seen through for the security stage.
// (Round 82's weave and ad are gone: "we don't need to think about weave and ad". They are in the tag round-82.)
import { BUILD, MATH, ORDER } from './content.js';
import { $, $$, clamp, smooth, lerp, still, css } from './kit.js';
import { ground } from './ground.js';
import { onLook, lookPanel, registerLayouts, layoutKeys, MODES } from './look.js';
import { handset, backdrop } from './handset.js';
import { drawRows, still as rowsOf } from './pixels.js';
import { field, TONES } from './field.js';
import { boxWay } from './onebox.js';

registerLayouts('way', ['left', 'alt', 'pills', 'arc', 'big', 'run', 'box']);
registerLayouts('bg', ['matte', 'room', 'blocks']); registerLayouts('tone', ['dark', 'graphite', 'navy', 'blue']); registerLayouts('fgrain', ['film', 'fine', 'heavy', 'off']); registerLayouts('boxlook', ['line', 'glass']); registerLayouts('lit', ['moving', 'even']);
registerLayouts('ground', ['auto', 'look', 'white', 'paper', 'black']); registerLayouts('hold', ['rest', 'free']);
registerLayouts('arcat', ['centre', 'right', 'left']); registerLayouts('arcdir', ['out', 'in']); registerLayouts('arcbend', ['strong', 'mid', 'soft']); registerLayouts('arcset', ['text', 'mono', 'pills']);
registerLayouts('runat', ['left', 'centre']);
registerLayouts('pfont', ['sans', 'mono']); registerLayouts('psize', ['m', 's', 'l', 'xl']); registerLayouts('plook', ['glass', 'solid', 'line', 'block']); registerLayouts('ptext', ['2', '1', '3']);

// the run's own clock (agent.js): 1.35 and 1.85 the side key is pressed · 2.3 the agent opens · 5.4 the wish is said · 9.7 the agent writes ·
// 15.3 built · 16.6 the game · 22.6 Home with the new app · 27 its menu · 29.3 the Store · 35 "Add to the Store" · 40.8 the others' apps ·
// 47.3 Missions · 50.2 the end
// cam: how the handset stands for the stage (s how near, y up or down so a part of the screen is in the middle, ry its turn: it goes one way
// round through the whole page, once to its back and on to its face again). The words say what one gets (the owner: "talk about the
// benefits"); "100 times faster than iOS and Android" is his figure
const T = 6.2832;
const CH = [
  { id: 'phone', nav: 'the phone', h: 'Built different.', p: 'The open-source phone your agent builds.', key: ['order · $199', '/#order', 'hot'], t: [0, 0.5], cam: { s: 0.98, ry: 0.42, rx: 0.03 } },
  { id: 'ask', nav: 'any app', h: 'Any app you want.', p: 'Press the side key twice and say it.', t: [0.6, 8.6], cam: { s: 1.26, y: 1.2, ry: 0.3 }, ico: 'messages', side: true },
  { id: 'write', nav: 'your agent', h: 'Your agent writes it.', p: 'The coding agent you already use, on your Mac.', t: [8.6, 14.6], cam: { s: 1.36, y: -0.9, ry: 0.2 }, ico: 'notes' },
  { id: 'build', nav: 'in seconds', h: 'Built in seconds.', p: 'It compiles 100 times faster than iOS and Android.', t: [14.6, 21.4], cam: { s: 1.16, ry: 0.1 }, ico: 'build' },
  { id: 'home', nav: 'in minutes', h: 'Yours in minutes.', p: 'From asking for it to using it.', t: [21.4, 25.2], cam: { s: 1.3, y: -2.2, ry: 0.02 }, ico: 'pixels' },
  { id: 'share', nav: 'share it', h: 'Share it with everyone.', p: 'One press makes it open source and puts it in the Store.', t: [25.2, 35.0], cam: { s: 1.3, y: -2.0, ry: -0.06 }, ico: 'globe' },
  { id: 'points', nav: 'earn points', h: 'Contribute and earn points.', p: 'Build a part of Violet and earn points for it.', t: [35.0, 40.6], cam: { s: 1.2, y: 0.8, ry: -0.14 }, ico: 'trail' },
  { id: 'store', nav: 'free apps', h: 'Get every app others build.', big: 'Unlimited free software.', p: 'Whatever they make, you can have.', t: [40.6, 47.0], cam: { s: 1.24, y: -0.4, ry: -0.22 }, ico: 'store' },
  { id: 'missions', nav: 'missions', h: BUILD.head, p: BUILD.body, key: ['all missions', '/missions/', 'quiet'], t: [47.0, 50.2], cam: { s: 1.3, y: -1.0, ry: -0.3 }, ico: 'compass' },
  { id: 'math', nav: 'security', h: MATH.head, p: MATH.body, t: [50.2, 50.2], cam: { s: 1.05, ry: -0.5, scan: 1, xr: 0.6 }, ico: 'files' },
  { id: 'back', nav: 'your back', h: 'Design your phone’s back.', p: 'Draw it, say it, or give a picture, and a laser marks it into the back.', key: ['design it', '/laser/', 'quiet'], t: [50.2, 50.2], cam: { s: 1.02, ry: -T / 2 + 0.36, rx: 0.04 } },
  { id: 'order', nav: 'order', h: ORDER.head, p: `$${ORDER.price}. ${ORDER.has.map((x) => x[0]).join(', ')}.`, key: ['order · $199', '/#order', 'hot'], t: [0.2, 0.2], cam: { s: 0.98, ry: -T + 0.34, rx: 0.03 } },
];
// for the way "box": where the words' box stands (parts of the window's width and height), the part of the handset the other box is on and
// its name, and how the handset stands there (over cam: bolder angles, nearer and farther; it stands at the other side of the words)
const BOX = { phone: [[0.64, 0.36], 'all', 'Violet phone', { s: 0.86, ry: 0.55, rx: 0.16, rz: -0.07 }], ask: [[0.66, 0.26], 'agent', 'Agent', { s: 1.22, y: 0.9, rx: 0.04, rz: 0.03 }], write: [[0.07, 0.3], 'code', 'Code', { s: 1.5, y: -2.6, rx: -0.06, rz: -0.04 }],
  build: [[0.66, 0.5], 'game', 'Game', { s: 1.12, rx: 0.1, rz: 0.06 }], home: [[0.07, 0.5], 'screen', 'Home', { s: 1.3, y: -1.2, rx: -0.04, rz: -0.03 }], share: [[0.66, 0.3], 'add', 'Add to the Store', { s: 1.42, y: -1.9, rx: 0.02, rz: 0.04 }],
  points: [[0.07, 0.34], 'screen', 'Points', { s: 1.18, y: 0.6, rx: 0.08 }], store: [[0.66, 0.52], 'list', 'Store', { s: 1.22, y: -0.3, rx: -0.03, rz: 0.03 }], missions: [[0.07, 0.3], 'row', 'Mission', { s: 1.4, y: 1.6, rx: 0.05, rz: -0.03 }],
  math: [[0.66, 0.36], 'chip', 'Chip', { s: 1.12, rx: 0.1, rz: 0.05 }], back: [[0.07, 0.42], 'all', 'Your back', { s: 0.98, rx: 0.1, rz: -0.05 }], order: [[0.66, 0.4], 'all', '$199', { s: 0.9, rx: 0.12, rz: 0.05 }] };
CH.forEach((c) => { const [say, part, pname, b] = BOX[c.id]; Object.assign(c, { say, part, pname, b: { ...b, xo: say[0] < 0.5 ? 2.3 : -2.3 } }); });
const N = CH.length, plain = (s) => s.replace(/<[^>]+>/g, '');
const words = (s) => s.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
const key = (c) => (c.key ? `<a class="key ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : '');

ground(); backdrop(0.55); lookPanel();
{ const bar = $('.bar'), set = () => bar.classList.toggle('over', scrollY > 8); addEventListener('scroll', set, { passive: true }); set(); }

// the page: a screen of scroll for every stage; the words stand fixed and change with the stage (the running text is in the stage's own
// screen and goes by with it)
const sets = [['way', 'way'], ['ground', 'ground', 'flat'], ['bg', 'ground', 'box'], ['tone', 'tone', 'box'], ['fgrain', 'grain', 'box'], ['lit', 'light', 'box'], ['boxlook', 'boxes', 'box'], ['pfont', 'type', 'box'], ['hold', 'scroll'], ['arcat', 'arc: place', 'arc'], ['arcdir', 'bends', 'arc'], ['arcbend', 'bend', 'arc'], ['arcset', 'set as', 'arc'], ['runat', 'text', 'run'], ['pfont', 'pills: type', 'pill'], ['psize', 'size', 'pill'], ['plook', 'look', 'pill'], ['ptext', 'texts', 'pill']];
$('#one').innerHTML = CH.map((c) => `<section class="one-ch" id="ch-${c.id}" aria-label="${c.nav}">
    <p class="one-run">${words(c.h)}${c.ico ? ` <canvas class="w one-ic" data-px="${c.ico}" width="64" height="64" aria-hidden="true"></canvas>` : ''} ${words(plain(c.p))}${c.key ? ` <a class="key w ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : ''}</p></section>`).join('')
  + `<div class="one-caps">${CH.map((c, i) => { const h = c.big ? `<span class="h-std">${words(c.h)}</span><span class="h-big">${words(c.big)}</span>` : words(c.h); return `<div class="one-say" data-i="${i}" data-side="${i % 2 ? 'r' : 'l'}">${i ? `<h2>${h}</h2>` : `<h1>${h}</h1>`}<p>${c.p}</p>${key(c)}</div>`; }).join('')}</div>`
  + `<div class="one-arc">${Array.from({ length: (N - 1) * 4 + 1 }, (_, j) => `<span class="arc-tk${j % 4 ? ' minor' : ''}" data-d="${j / 4}"><i></i></span>`).join('')}${CH.map((c, i) => `<div class="arc-it" data-i="${i}"><div class="arc-in"><a href="#ch-${c.id}"><h2>${c.h}</h2></a><div class="arc-more"><p>${c.p}</p>${key(c)}</div></div></div>`).join('')}</div>`
  + '<div class="one-box" id="one-box"></div>'
  + `<ol class="one-pills">${CH.map((c, i) => `<li data-i="${i}"><a href="#ch-${c.id}"><b>${c.nav}</b><span><strong>${c.h}</strong><em>${plain(c.p)}</em></span></a></li>`).join('')}</ol>`
  + `<div class="one-set" id="one-set"><button type="button" class="one-set-key" aria-expanded="true">settings</button>${sets.map(([k, name, only]) => `<div class="layouts named${only ? ` only-${only}` : ''}" data-layouts="${k}" data-label="${name}"></div>`).join('')}</div>`;
$('#one-nav').innerHTML = `<ol>${CH.map((c) => `<li><a href="#ch-${c.id}"><span>${c.nav}</span><i></i></a></li>`).join('')}</ol>`;
$('#one-blocks').innerHTML = CH.map(() => '<i></i>').join('');
const secs = $$('.one-ch'), links = $$('#one-nav a'), blocks = $$('#one-blocks i'), says = $$('.one-say'), pills = $$('.one-pills li');
// the settings can be put away (and stay away); a link with ?set=0 opens the page without them
{ const box = $('#one-set'), k = $('.one-set-key', box), q = new URLSearchParams(location.search).get('set'); let open = q ? q !== '0' : false; try { if (!q && localStorage.getItem('violet-one-set') === '1') open = true; } catch { /* private window */ }
  const put = () => { box.classList.toggle('shut', !open); k.setAttribute('aria-expanded', String(open)); k.textContent = open ? 'fewer settings' : 'more settings'; }; put();
  k.addEventListener('click', () => { open = !open; put(); try { localStorage.setItem('violet-one-set', open ? '1' : '0'); } catch { /* private window */ } }); }

// ── the ground: the look's own (everything the look menu says: its colours, its sky, its studio grounds), or a flat one of this page:
// white, paper, black. "auto" is white for the running text and the look's own for the rest. A flat ground's colours are set on the
// body, so the look's own stay what they are for every other page; the handset takes the same ground
const PAPER = { ground: '#ece5d3', box: '#e2dac6', box2: '#d8cfb9', key: '#cdc4ad', ink: '#1a1611', ink2: '#4c4539', ink3: '#7c7464', line: '#cbc2ab', tile: '#e2dac6', onTile: '#1a1611' };
const FLAT = { white: MODES.find((m) => m.id === 'white'), paper: { ...MODES.find((m) => m.id === 'paper'), v: PAPER }, black: MODES.find((m) => m.id === 'black') };
// the way "box" has grounds of its own (src/field.js): the page's colours go with their tone (light ink on the dark ones, dark ink on the blue)
const toneMode = (t) => { const tn = TONES[t] || TONES.dark; return tn.light ? { ...FLAT.white, mono: false, v: { ...FLAT.white.v, ground: tn.base, ink: '#0b1a21', ink2: '#33474f', ink3: '#5f747c', box: '#b8d1da', box2: '#acc7d1', key: '#a1bec8', line: '#a8c3cc', tile: '#b8d1da', onTile: '#0b1a21' } } : { ...FLAT.black, v: { ...FLAT.black.v, ground: tn.base } }; };
const flatOf = (lay) => (lay.way === 'box' ? toneMode(lay.tone) : FLAT[lay.ground === 'auto' ? (lay.way === 'run' ? 'white' : '') : lay.ground] || null);
// (the handset's own screen takes its tint from the ground it is given: on the dark tones of "box" it is given plain black, so a navy ground does not turn its screen blue)
const fix = (L) => { const m = flatOf(L.layouts); return m ? { ...L, ...m, ground: L.layouts.way === 'box' && m.dark ? FLAT.black.v.ground : m.v.ground, layouts: L.layouts } : L; };
let setKeys = [];
function groundOf(lay) { const m = flatOf(lay), b = document.body.style, d = document.documentElement; setKeys.forEach((k) => b.removeProperty(k)); setKeys = [];
  if (!m) { delete d.dataset.og; d.style.removeProperty('--og'); return; }
  const set = (k, v) => { b.setProperty(k, v); setKeys.push(k); }; for (const [k, v] of Object.entries(m.v)) set('--' + k.replace(/[A-Z0-9]/g, (c) => '-' + c.toLowerCase()), v);
  const n = parseInt(m.v.ink.slice(1), 16), c = `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`; set('--soft', `rgba(${c}, 0.05)`); set('--soft-2', `rgba(${c}, 0.09)`);
  d.dataset.og = m.dark ? 'dark' : 'light'; d.style.setProperty('--og', m.v.ground); }

// the block pictures in the running text
function block(cv) { const rows = rowsOf(cv.dataset.px, 'block'); if (!rows) return; const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = css('--ink', cv) || '#000'; drawRows(c, rows, 0, 0, cv.height, 'block'); }
const runIcons = $$('.one-ic'), drawBlocks = () => runIcons.forEach(block);

// ── arc: where every headline and every tick stands for a place of the page (pos: 0 the first stage … N-1 the last, with every step between)
const arcItems = $$('.arc-it'), arcIn = $$('.arc-in'), ticks = $$('.arc-tk');
const ARCX = { centre: -4.6, right: -2.4, left: 5.7 }, BEND = { strong: 1, mid: 2.5, soft: 5.5 }, SET = { text: { gap: 66, k: 0.44, o: 0.56, nb: 10 }, mono: { gap: 46, k: 0.78, o: 0.5, nb: 12 }, pills: { gap: 58, k: 0.82, o: 0.7, nb: 22 } };   // gap: from one to the next along the dial · k, o: how small and how faint the others are · nb: half a neighbour's height
let way = 'left', lay = {}, arcAt = '', runAt = '', sizes = [];
function measure() { sizes = arcIn.map((el) => ({ h: el.firstElementChild.offsetHeight, more: el.lastElementChild.offsetHeight })); }
addEventListener('resize', () => { arcAt = runAt = ''; measure(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { arcAt = ''; measure(); });
function arc(pos) { const W = innerWidth, H = innerHeight, at = `${pos.toFixed(4)} ${W} ${H}`; if (at === arcAt) return; arcAt = at;
  const set = SET[lay.arcset] || SET.text, out = lay.arcdir !== 'in', pillsOn = lay.arcset === 'pills', R0 = clamp(H * 0.4, 290, 440), R = R0 * (BEND[lay.arcbend] || 1), cy = H / 2;
  // ax: where the level headline begins. In the middle it is a dial's width from the handset; at the right and the left it is a place of the window
  const ax = lay.arcat === 'right' ? W * 0.62 : lay.arcat === 'left' ? Math.max(96, W * 0.075) : W / 2 + ARCX.centre * H / 22.9 + R0, cx = out ? ax - R : ax + R;
  const near = Math.round(pos), nearK = 1 - smooth(clamp(Math.abs(pos - near) / 0.5)), hNow = pillsOn ? arcIn[near].offsetHeight : (sizes[near] || { h: 110 }).h, more = pillsOn ? 0 : (sizes[near] || { more: 90 }).more;
  // the headline that is on needs room: half its height above, half of it and its sentence below; the neighbours stand off by that much (along the dial)
  const up = Math.max(8, lerp(24, hNow / 2 + 24 + set.nb - set.gap, nearK)), down = Math.max(8, lerp(24, hNow / 2 + more + (more ? 30 : 24) + set.nb - set.gap, nearK));
  const th = (d) => clamp((d * set.gap + (d < 0 ? -up : down) * smooth(Math.min(Math.abs(d), 1))) / R, -1.25, 1.25) * 57.2958;
  const fade = (a) => (a > 3.7 ? 0 : 1 - smooth(clamp((a - 2.4) / 1.3)));
  const put = (d, r) => (out ? `translate(${cx.toFixed(1)}px, ${cy}px) rotate(${th(d).toFixed(3)}deg) translateX(${r.toFixed(1)}px)` : `translate(${cx.toFixed(1)}px, ${cy}px) rotate(${(-th(d)).toFixed(3)}deg) translateX(${(-2 * R + r).toFixed(1)}px)`);
  arcItems.forEach((el, k) => { const d = k - pos, a = Math.abs(d), o = fade(a) * lerp(1, set.o, smooth(clamp(a / 0.8))), s = el.style; if (o <= 0.01) { s.visibility = 'hidden'; return; }
    s.visibility = 'visible'; s.opacity = o.toFixed(3); s.setProperty('--near', (1 - smooth(clamp(a / 0.42))).toFixed(3)); s.transform = `${put(d, R)} scale(${lerp(1, set.k, smooth(Math.min(a, 1))).toFixed(4)})`; el.classList.toggle('here', a < 0.5); });
  ticks.forEach((el) => { const d = +el.dataset.d - pos, a = Math.abs(d), o = fade(a), s = el.style; if (o <= 0.01) { s.visibility = 'hidden'; return; } const nk = 1 - smooth(clamp(a / 0.5));
    s.visibility = 'visible'; s.opacity = (o * (el.classList.contains('minor') ? 0.5 : lerp(0.8, 1, nk))).toFixed(3); s.transform = put(d, R - 24); if (!el.classList.contains('minor')) { el.firstChild.style.transform = `scaleX(${(1 + 2.4 * nk).toFixed(3)})`; el.classList.toggle('here', nk > 0.5); } }); }

// ── run: the words of the running text turn dark as the page reaches them (a paragraph's share of the way past the reading line). In the
// middle the text is read in the lower half of the window, under the handset: a paragraph is gone before it would reach it
const runs = $$('.one-run').map((p) => ({ p, w: $$('.w', p), n: 0, o: '' }));
function run(i) { const H = innerHeight, mid = lay.runat === 'centre', at = `${Math.round(scrollY)} ${H} ${i} ${mid}`; if (at === runAt) return; runAt = at; const line = H * (mid ? 0.94 : 0.62);
  runs.forEach((r, k) => { const b = r.p.getBoundingClientRect(), n = b.top > H ? 0 : b.bottom < 0 ? r.w.length : Math.round(clamp((line - b.top) / Math.max(1, b.height)) * r.w.length);
    if (n !== r.n) { for (let j = Math.min(n, r.n); j < Math.max(n, r.n); j++) r.w[j].classList.toggle('lit', j < n); r.n = n; } secs[k].classList.toggle('past', !mid && k < i);
    const o = mid ? clamp((b.top - H * 0.6) / (H * 0.07)).toFixed(2) : ''; if (o !== r.o) { r.o = o; r.p.style.opacity = o; r.p.style.visibility = o === '0.00' ? 'hidden' : ''; } }); }

const air = field(), box = boxWay($('#one-box'), CH, { project: (x, y, z) => h.phone.project(x, y, z) }); addEventListener('resize', () => box.resize());
layoutKeys(document);
onLook((L) => { const d = document.documentElement.dataset; lay = L.layouts; way = lay.way || 'left'; d.type = lay.type; for (const k of ['way', 'hold', 'arcat', 'arcdir', 'arcbend', 'arcset', 'runat', 'pfont', 'psize', 'plook', 'ptext', 'boxlook']) d[k] = lay[k]; groundOf(lay); air.set({ on: way === 'box', mode: lay.bg, tone: lay.tone, grain: lay.fgrain, accent: L.accent }); box.reset(); requestAnimationFrame(drawBlocks); arcAt = runAt = ''; measure(); });

// ── the handset. Its pose is read off the page's place: between two stages it is between their poses (eased at both), so it goes with
// the page and never jumps. stand: where it stands for a way: x; how near at most; how much of the stage's up and down it takes; its height
const stand = () => (way === 'box' ? [0, 1.6, 1] : way === 'arc' ? [ARCX[lay.arcat] ?? ARCX.centre, 1.2, 0.55] : way === 'run' ? (lay.runat === 'centre' ? [0, 0.7, 0.15, 3.7] : [6.4, 1.62, 1, 0, 1.18]) : way === 'big' ? [6.9, 1.3, 1] : way === 'pills' ? [-3.4, 9, 1] : [0.7, 9, 1]);
const DEF = { s: 1, y: 0, ry: 0, rx: 0, rz: 0, xo: 0, scan: 0, xr: 1 }, camOf = (k, p) => { const c = CH[clamp(k, 0, N - 1)]; return (way === 'box' ? c.b[p] : undefined) ?? c.cam[p] ?? DEF[p]; };
function camAt(pos) { const i = clamp(Math.floor(pos), 0, N - 2), t = smooth(pos - i), out = {}; for (const p in DEF) out[p] = lerp(camOf(i, p), camOf(i + 1, p), t); return out; }
// the side key, pressed twice before the agent listens (the run's clock: 1.35 and 1.85; the handset goes back to its place by 2.6)
const dip = (t, a) => { const u = Math.sin(clamp((t - a) / 0.44) * Math.PI); return u * u; }, settle = (x) => { if (x <= 0) return 0; const g = (tau) => 1 - (1 + x / tau) * Math.exp(-x / tau); return 0.7 * g(0.36) + 0.3 * g(1.2); };
const h = handset($('#stage'), { fix });
let on = -1, clock = 0;
h.onFrame = (time, dt) => {
  const H = innerHeight, narrow = innerWidth < 821, mid = H * (way === 'run' && lay.runat === 'centre' && !narrow ? 0.86 : 0.5);
  // the stage under the middle of the window, and the page's place with every step between (0 … N-1)
  let i = 0, top = 0, hh = H; for (let k = 0; k < secs.length; k++) { const r = secs[k].getBoundingClientRect(); if (r.top <= mid) { i = k; top = r.top; hh = r.height; } }
  const pos = clamp(i + (mid - top) / Math.max(1, hh) - 0.5, 0, N - 1), c = CH[i], len = c.t[1] - c.t[0];
  if (i !== on) { on = i; clock = c.t[0]; [links, says, pills].forEach((list) => list.forEach((x, k) => x.classList.toggle('on', k === i))); blocks.forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('was', k < i); }); document.documentElement.dataset.ch = c.id; }
  // the handset plays the stage once (a long one a little faster), then waits at its end
  if (len > 0 && clock < c.t[1]) clock = Math.min(c.t[1], clock + (still ? len : dt * (len / clamp(len, 2.4, 7))));
  h.t = clock;
  if (way === 'arc' && !narrow) arc(pos); else if (way === 'run') run(i);
  const C = camAt(pos), [x0, nearMax, yk, y0 = 0, zoom = 1] = stand(), sway = still ? 0 : 0.03 * Math.sin(time * 0.6);
  const j = clamp(Math.floor(pos), 0, N - 2), x = way === 'alt' ? lerp(j % 2 ? -4 : 4, j % 2 ? 4 : -4, smooth(pos - j)) : x0;
  let P = narrow ? { ...C, x: 0, y: (way === 'run' ? 5.2 : 2.8) + C.y * (way === 'run' ? 0.2 : 0.5), s: Math.min(way === 'run' ? 0.58 : 0.95, C.s * (way === 'run' ? 0.5 : 0.68)), ry: C.ry + sway }
    : { ...C, x: x + C.xo, y: y0 + C.y * yk, s: Math.min(C.s * zoom, nearMax), ry: C.ry + sway };
  delete P.xo;
  // the side key: the handset turns its edge to the reader and comes near, the key goes in twice, then it goes back
  let press = 0; if (c.side && !still && clock < 4.4) { const n = 1 - settle(clock - 2.6), zs = narrow ? 1.3 : 1.42; press = Math.max(dip(clock, 1.35), dip(clock, 1.85));
    P = { ...P, s: lerp(P.s, zs, n), ry: lerp(P.ry, -0.62, n), x: lerp(P.x, P.x + (narrow ? 2.6 : 1.2) - 3.05 * zs * 0.62, n), y: lerp(P.y, P.y - 1.25 * zs * (narrow ? 0.4 : 0.8), n) }; }
  // the way "box": the ground's light and the handset's go round with the page (a pool of light passes over the handset, the room's
  // reflections turn, it is lit more and less); the box is on the side key while that is pressed, then on the stage's part
  if (way === 'box') { const moving = lay.lit !== 'even', a = pos * 0.7 + 2.6; air.frame(time, pos, 0.5 + 0.36 * Math.cos(a), 0.55 + 0.3 * Math.sin(a));
    h.phone.light = moving ? 'sweep' : 'studio'; if (moving) { h.phone.lightAt = 0.5 + 0.4 * Math.sin(pos * 1.3 + 0.4); P.light = 0.82 + 0.3 * Math.sin(pos * 1.9 + 1); P.env = pos * 0.6; }
    const keyOn = c.side && clock < 2.75; box.frame(i, dt, keyOn ? 'key' : c.part, keyOn ? 'Side key' : c.pname); }
  else if (h.phone.light !== (lay.light || 'studio')) h.phone.light = lay.light || 'studio';
  h.phone.press(press); h.pose = P;
};
