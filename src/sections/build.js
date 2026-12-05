// "We need you.": the call that the section above leads to. One list that reads as a checklist: first what is built
// already (quiet: no container, --ink-3, a still dot picture, a small chip "built" with a tick, no action), then what is
// open to build (a container each; the whole row is the link). The first open row is the first with a fill, so the step
// from built to open is felt. A chip at the head counts both. Four layouts, all of them the checklist (built first and
// quiet, then open):
//   a  list   the dot picture, the name, the sentence at the golden section, what it belongs to on a chip, and a round
//             mark that fills while "build it" appears
//   b  two columns   at the left, at the golden section, what is built as a short quiet list with a tick at the right
//             of each (it stays in view while the right is read); at the right what is open, as large rows
//   c  cards   what is built as one row of small chips with ticks; under it what is open as large soft cards in a
//             grid: the dot picture, the name, the sentence, and at the foot the chip and a round key
//   d  list, the mark large   the round mark at the right is 56 px, with "be the one to build it" beside it, always
//             there on a desktop; under the pointer the mark fills with the accent from its middle; its arrow stays in the middle
import './build.css';
import { BUILD } from '../content.js';
import { $, $$, css, dotPicture, dotFrames, liquid, rise, REPO } from '../kit.js';
import { registerLayouts, layoutKeys } from '../look.js';
// on a phone (round 58): tabs: one kind at a time, chosen on a pill; stack: the three lists one under the other; swipe: the lists side by side (round 57)
registerLayouts('pbuild', ['tabs', 'stack', 'swipe']);

const LIST = BUILD.list, DONE = BUILD.done || [], LAST = LIST.length - 1;
const say = (count = false) => `<header class="build-say rise"><h2 class="build-h">${BUILD.head}</h2>${BUILD.body ? `<p class="body">${BUILD.body}</p>` : ''}${DONE.length && count ? `<span class="chip build-count">${DONE.length} built · ${LIST.length} open</span>` : ''}<div class="layouts" data-layouts="build"></div><div class="layouts named" data-layouts="pbuild" data-label="phone"></div></header>`;
const hot = (i) => (i === LAST ? ' build-hot' : ''), ink = (i) => (i === LAST ? '--on-accent' : '--ink');

// how far a picture's dots stand in from the edges of its 16 × 16 field (as a part of its width), so that a picture
// can be set with its dots, not its field, on an edge
function inset(name) {
  const p = dotFrames(name); if (!p) return { l: 0, r: 0, t: 0, b: 0 }; const g = p.grid, air = 0.5 - p.radius; let l = g, r = -1, t = g, b = -1;
  for (const f of p.frames) f.forEach((row, y) => { for (let x = 0; x < g; x++) if (row[x] === '#') { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } });
  return { l: (l + air) / g, r: (g - 1 - r + air) / g, t: (t + air) / g, b: (g - 1 - b + air) / g };
}
const pic = (name, on = '--ink', rest = false) => { const e = inset(name); return `<canvas class="build-pic" data-dots="${name}" data-ink="${on}"${rest ? ' data-rest' : ''} style="--el:${e.l.toFixed(4)};--er:${e.r.toFixed(4)};--et:${e.t.toFixed(4)};--eb:${e.b.toFixed(4)}" aria-hidden="true"></canvas>`; };
// a picture that is built already does not play: it stands whole, still
const rests = new Set();
function rest(cv) {
  const p = dotFrames(cv.dataset.dots); if (!p) return; const count = (fr) => fr.join('').split('#').length, full = p.frames.reduce((m, fr) => (count(fr) > count(m) ? fr : m), p.frames[0]);   // the frame with the most dots: the whole picture
  const draw = () => { const s = Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (!s) return; cv.width = cv.height = s; const c = cv.getContext('2d'), q = s / p.grid; c.fillStyle = css(cv.dataset.ink, cv);
    full.forEach((row, y) => { for (let x = 0; x < p.grid; x++) if (row[x] === '#') { c.beginPath(); c.arc((x + 0.5) * q, (y + 0.5) * q, q * p.radius, 0, 7); c.fill(); } }); };
  new ResizeObserver(draw).observe(cv); rests.add(draw);
}
const play = (root) => $$('canvas[data-dots]', root).forEach((cv) => ('rest' in cv.dataset ? rest(cv) : dotPicture(cv, cv.dataset.dots, cv.dataset.ink)));

function list(big) {
  const done = DONE.map(([name, what, dots, text], i) => `<li class="rise" style="--d:${i * 30}ms"><div class="build-row build-done">${pic(dots, '--ink-3', true)}<h3>${name}</h3><p>${text}</p><span class="chip">${what}</span><span class="build-take"><span class="chip build-built">built</span></span></div></li>`).join('');
  const open = LIST.map(([name, what, dots, text], i) => `<li class="rise${i ? '' : ' build-first'}" style="--d:${i * 40}ms"><a class="cbox build-row${hot(i)}" href="${REPO}" rel="noopener">${pic(dots, ink(i))}<h3>${name}</h3><p>${text}</p><span class="chip">${what}</span><span class="build-take"><i>${big ? 'be the one to build it' : 'build it'}</i><b class="build-mark"></b></span></a></li>`).join('');
  return `${say()}<ul class="build-list build-dones${big ? ' build-big' : ''}">${done}</ul><ul class="build-list build-opens${big ? ' build-big' : ''}">${open}</ul>`;
}

// b: two columns. Built: a short quiet list (the still picture, the name, a tick at the right). Open: large rows.
function cols() {
  const done = DONE.map(([name, , dots], i) => `<li class="build-was rise" style="--d:${i * 30}ms">${pic(dots, '--ink-3', true)}<span>${name}</span><i class="build-tick" aria-hidden="true"></i></li>`).join('');
  const open = LIST.map(([name, what, dots, text], i) => `<li class="rise" style="--d:${i * 40}ms"><a class="cbox build-go build-wide${hot(i)}" href="${REPO}" rel="noopener">${pic(dots, ink(i))}<div><h3>${name}</h3><p>${text}</p></div><span class="chip">${what}</span><b class="build-mark"></b></a></li>`).join('');
  return `${say(false)}<div class="build-cols"><div class="build-left"><span class="chip build-count rise">${DONE.length} built</span><ul class="build-short">${done}</ul></div><div class="build-right"><span class="chip build-count rise">${LIST.length} open</span><ul class="build-list">${open}</ul></div></div>`;
}
// c: cards. Built: one row of small chips with ticks. Open: a grid of large soft cards.
function cards() {
  const done = DONE.map(([name]) => `<li class="chip build-built">${name}</li>`).join('');
  const open = LIST.map(([name, what, dots, text], i) => `<li class="rise" style="--d:${i * 40}ms"><a class="cbox build-go build-card${hot(i)}" href="${REPO}" rel="noopener">${pic(dots, ink(i))}<h3>${name}</h3><p>${text}</p><span class="build-foot"><span class="chip">${what}</span><b class="build-mark"></b></span></a></li>`).join('');
  return `${say()}<ul class="build-chips rise">${done}</ul><ul class="build-grid">${open}</ul>`;
}
// on a phone, in every layout: one row of cards. The name, the sentence, and at the foot the dot picture and a round
// arrow. First what is open; then three that are built already, quieter and with a tick: so it is seen that such things get built.
function swipe() {
  const open = LIST.map(([name, , dots, text]) => `<li><a class="cbox build-sw" href="${REPO}" rel="noopener"><h3>${name}</h3><p>${text}</p><span class="build-swf">${pic(dots, '--ink')}<b class="build-arrow" aria-hidden="true"></b></span></a></li>`).join('');
  const done = DONE.slice(0, 3).map(([name, , dots, text]) => `<li><div class="cbox build-sw build-swd"><h3>${name}</h3><p>${text}</p><span class="build-swf">${pic(dots, '--ink-3', true)}<span class="chip build-built">built</span></span></div></li>`).join('');
  return `${say()}<ul class="build-swipe">${open}${done}</ul>`;
}
// e: missions. Only what each one is, and what it brings: the points at the right (the most first), and a key to begin.
// The points are a proposal made with this layout (nothing in the project sets them yet).
const POINTS = [800, 650, 700, 450, 600, 550, 500, 300];
function missions() {
  const all = LIST.map(([name, , dots], i) => ({ name, dots, pts: POINTS[i] ?? 300 })).sort((a, b) => b.pts - a.pts);
  return `${say()}<ol class="build-miss">${all.map((m, i) => `<li class="rise" style="--d:${i * 30}ms"><a class="cbox build-mi${i ? '' : ' build-mi-top'}" href="${REPO}" rel="noopener">${pic(m.dots, '--ink')}<h3>${m.name}</h3><span class="build-mi-p"><b>${m.pts}</b> pt</span><span class="key small${i ? '' : ' hot'}">start building</span></a></li>`).join('')}</ol>`;
}
// f: the missions as a grid of cards: the dot picture, the name, and on the foot its points and the key
function grid() {
  const all = LIST.map(([name, , dots], i) => ({ name, dots, pts: POINTS[i] ?? 300 })).sort((a, b) => b.pts - a.pts);
  return `${say()}<ol class="build-mgrid">${all.map((m, i) => `<li class="rise" style="--d:${i * 30}ms"><a class="cbox build-mc${i ? '' : ' build-mi-top'}" href="${REPO}" rel="noopener">${pic(m.dots, '--ink')}<h3>${m.name}</h3><span class="build-mc-f"><span class="build-mi-p"><b>${m.pts}</b> pt</span><span class="key small${i ? '' : ' hot'}">start building</span></span></a></li>`).join('')}</ol>`;
}
// The missions in three kinds (the owner: apps, OS, security), each a list: [name, dot picture, points]. The first three of
// each are shown where the lists are equal; all of them (five, four, three) where they are not. Five of these were added
// with this layout to fill the lists and are examples, not yet anything the project has opened: A messages app, Offline
// maps, A podcast app, Encrypted storage, Rules for what an app may do.
const KINDS = [
  { name: 'Apps', items: [['A camera app', 'camera', 450], ['A messages app', 'messages', 400], ['Whatever you want on it', 'build', 300], ['Offline maps', 'maps', 280], ['A podcast app', 'recorder', 250]] },
  { name: 'OS', items: [['Phone Internet on the Moto G Play', 'browser', 800], ['All eight cores', 'pixels', 700], ['Bluetooth on the Moto G Play', 'recorder', 650], ['Violet on more phones', 'compass', 500]] },
  { name: 'Security', items: [['Verified boot on the handset', 'settings', 600], ['Encrypted storage', 'files', 550], ['Rules for what an app may do', 'open', 450]] },
];
const kinds = (n) => KINDS.map((k, i) => ({ name: k.name, items: k.items.slice(0, Array.isArray(n) ? n[i] : n) }));
// every mission is asked for by its own key (the owner: "there should be a button for each that invites you to build it")
const trow = (m) => `<li><a class="cbox build-tr" href="${REPO}" rel="noopener">${pic(m[1], '--ink')}<h4>${m[0]}</h4><span class="build-mi-p"><b>${m[2]}</b> pt</span><span class="key small">build it</span></a></li>`;
// l: three lists of cards: on each the dot picture and the points on one line, the name, and a key as wide as the card
const tcard = (m) => `<li><a class="cbox build-lc" href="${REPO}" rel="noopener"><span class="build-lc-top">${pic(m[1], '--ink')}<span class="build-mi-p"><b>${m[2]}</b> pt</span></span><h4>${m[0]}</h4><span class="key small">start building</span></a></li>`;
const triCards = () => `${say()}<div class="build-tri build-tri-cards">${kinds(3).map((k, i) => `<section class="build-kind rise" style="--d:${i * 80}ms"><h3>${k.name}</h3><ul>${k.items.map(tcard).join('')}</ul></section>`).join('')}</div>`;
// n: three lists with the points first: the figure large at the left, the name, the key
const tpts = (m) => `<li><a class="cbox build-tr build-tp" href="${REPO}" rel="noopener"><span class="build-mi-p"><b>${m[2]}</b> pt</span><h4>${m[0]}</h4><span class="key small">build it</span></a></li>`;
const triPts = () => `${say()}<div class="build-tri build-tri-pts">${kinds([5, 4, 3]).map((k, i) => `<section class="build-kind rise" style="--d:${i * 80}ms"><h3>${k.name}</h3><ul>${k.items.map(tpts).join('')}</ul></section>`).join('')}</div>`;
// g: three lists side by side, a name over each; every mission a row of its own. i: the same with lists of different lengths.
const tri = (n) => () => `${say()}<div class="build-tri">${kinds(n).map((k, i) => `<section class="build-kind rise" style="--d:${i * 80}ms"><h3>${k.name}</h3><ul>${k.items.map(trow).join('')}</ul></section>`).join('')}</div>`;
// h: three containers side by side: each kind is one plate, its missions the rows in it, and at its foot the key to begin
const triBox = () => `${say()}<div class="build-tri build-tri-box">${kinds(3).map((k, i) => `<section class="cbox build-kind rise" style="--d:${i * 80}ms"><h3>${k.name}</h3><ul>${k.items.map(trow).join('')}</ul><div class="build-kind-foot"><a class="key small${i ? '' : ' hot'}" href="${REPO}" rel="noopener">start building</a></div></section>`).join('')}</div>`;
// j: another composition: three bands one under the other; in each the kind's name large at the left, its missions as three plates in a row
const bands = () => `${say()}<div class="build-bands">${kinds(3).map((k, i) => `<section class="cbox build-band rise" style="--d:${i * 80}ms"><h3>${k.name}</h3><ul>${k.items.map((m) => `<li><a class="build-bc" href="${REPO}" rel="noopener">${pic(m[1], '--ink')}<h4>${m[0]}</h4><span class="build-mi-p"><b>${m[2]}</b> pt</span></a></li>`).join('')}</ul></section>`).join('')}</div>`;
// k: another composition: one kind at a time, chosen on a pill that can be slid through; its missions as large rows with their key
const big = (m, i) => `<li><a class="cbox build-mi${i ? '' : ' build-mi-top'}" href="${REPO}" rel="noopener">${pic(m[1], '--ink')}<h3>${m[0]}</h3><span class="build-mi-p"><b>${m[2]}</b> pt</span><span class="key small${i ? '' : ' hot'}">start building</span></a></li>`;
const tabs = () => `${say()}<div class="build-tabs rise"><div class="build-pill">${KINDS.map((k) => `<button type="button" class="chip">${k.name}</button>`).join('')}</div></div><ol class="build-miss build-one">${KINDS[0].items.map(big).join('')}</ol>`;
// q (a phone, round 58): the same pill; under it the chosen kind's missions as the short rows of the lists (all of them: five, four, three)
const tabsRows = () => `${say()}<div class="build-tabs rise"><div class="build-pill">${KINDS.map((k) => `<button type="button" class="chip">${k.name}</button>`).join('')}</div></div><div class="build-kind build-one build-one-rows rise"><ul>${KINDS[0].items.map(trow).join('')}</ul></div>`;
function wireTabs(box) { const pill = $('.build-pill', box), listEl = $('.build-one ul', box) || $('.build-one', box); if (!pill || !listEl) return; const rows = listEl.tagName === 'UL' ? trow : big, keys = $$('button', pill), pick = (i) => { listEl.innerHTML = KINDS[i].items.map(rows).join(''); play(listEl); }, set = liquid(pill, (i) => pick(i), { words: true }); keys.forEach((b, i) => b.addEventListener('click', () => { pick(i); set(i); })); requestAnimationFrame(() => set(0)); }
const triAs = (cls) => () => tri(3)().replace('<div class="build-tri">', `<div class="build-tri ${cls}">`);
const make = { o: triAs('build-tri-big'), p: triAs('build-tri-swap'), q: tabsRows, a: () => list(false), b: cols, c: cards, d: () => list(true), m: swipe, e: missions, f: grid, g: tri(3), h: triBox, i: tri([5, 4, 3]), j: bands, k: tabs, l: triCards, n: triPts };

export default {
  id: 'build',
  layouts: ['g', 'o', 'p', 'i', 'l', 'n', 'h', 'k', 'e'],
  mount(el, ctx) {
    // each layout is built once and kept, so its pictures are wired once
    const kept = {};
    let desk = 'g', ph = 'tabs', shownV = '';
    const show = () => { let v = desk; if (innerWidth < 821 && document.documentElement.dataset.narrow !== 'before') v = ph === 'tabs' ? 'q' : 'g';
      if (!make[v]) v = 'a'; if (innerWidth < 821 && !'efghijklnopq'.includes(v)) v = 'm'; el.dataset.v = v; if (v === shownV) return false; shownV = v;
      if (!kept[v]) { const box = document.createElement('div'); box.className = 'build-wrap'; box.innerHTML = make[v](); kept[v] = box; el.replaceChildren(box); play(box); if (v === 'k' || v === 'q') wireTabs(box); }
      else el.replaceChildren(kept[v]);
      return true;
    };
    ctx.onLayout((v) => { desk = v; show(); });
    ctx.onLook((L) => { ph = L.layouts.pbuild || 'tabs'; if (show()) { layoutKeys(el); rise(el); } });
    ctx.onLook(() => requestAnimationFrame(() => rests.forEach((draw) => draw())));
    // a mission under the pointer (or reached with the keyboard): what it brings is counted up from nothing, so the points are felt as something to win
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ROW = '.build-tr, .build-lc, .build-mi, .build-mc, .build-bc', runs = new WeakMap();
    const count = (row) => { const b = row.querySelector('.build-mi-p b'); if (!b || calm) return; const n = +(b.dataset.n || (b.dataset.n = b.textContent.replace(/[^0-9]/g, ''))); if (!n) return; cancelAnimationFrame(runs.get(b) || 0); const t0 = performance.now();
      const step = (now) => { const k = Math.min(1, (now - t0) / 520), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(n * e).toLocaleString('en-US'); if (k < 1) runs.set(b, requestAnimationFrame(step)); }; runs.set(b, requestAnimationFrame(step)); };
    el.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const row = e.target.closest(ROW); if (row && !row.contains(e.relatedTarget)) count(row); });
    el.addEventListener('focusin', (e) => { const row = e.target.closest(ROW); if (row && row.matches(':focus-visible')) count(row); });
  },
};
