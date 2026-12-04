// "We need you.": the call that the section above leads to. Eight things that are open to build; with every name
// stands the one sentence that says what it is. Four layouts:
//   a  list   a container each, full width: its dot picture, the name, the sentence at the golden section, what it
//             belongs to on a chip, and a round mark that fills while "build it" appears; the whole row is the link
//   b  tiles  four by two, like the phone's Home: the name and its sentence at the top, its dot picture at the foot
//   c  call   the headline very large; the eight names as a cloud of large pills; the one under the pointer (or
//             tapped) is read out under the cloud, with its dot picture; one key
//   d  list, the mark large   a, with the round mark at the right 56 px, an arrow in it, and beside it, always there on
//             a desktop, "be the one to build it" (lit in the accent with the mark, under the pointer)
import './build.css';
import { BUILD } from '../content.js';
import { $, $$, still, dotPicture, dotFrames, REPO, OUT } from '../kit.js';

const LIST = BUILD.list, LAST = LIST.length - 1;
const say = (cls = '') => `<header class="build-say ${cls} rise"><h2 class="build-h">${BUILD.head}</h2><p class="body">${BUILD.body}</p><div class="layouts" data-layouts="build"></div></header>`;
const link = (cls) => `<a class="${cls}" href="${REPO}" rel="noopener"`;
const hot = (i) => (i === LAST ? ' build-hot' : ''), ink = (i) => (i === LAST ? '--on-accent' : '--ink');

// how far a picture's dots stand in from the edges of its 16 × 16 field (as a part of its width), so that a picture
// can be set with its dots, not its field, on an edge
function inset(name) {
  const p = dotFrames(name); if (!p) return { l: 0, r: 0, t: 0, b: 0 }; const g = p.grid, air = 0.5 - p.radius; let l = g, r = -1, t = g, b = -1;
  for (const f of p.frames) f.forEach((row, y) => { for (let x = 0; x < g; x++) if (row[x] === '#') { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } });
  return { l: (l + air) / g, r: (g - 1 - r + air) / g, t: (t + air) / g, b: (g - 1 - b + air) / g };
}
const pic = (name, on = '--ink') => { const e = inset(name); return `<canvas class="build-pic" data-dots="${name}" data-ink="${on}" style="--el:${e.l.toFixed(4)};--er:${e.r.toFixed(4)};--et:${e.t.toFixed(4)};--eb:${e.b.toFixed(4)}" aria-hidden="true"></canvas>`; };
const play = (root) => $$('canvas[data-dots]', root).forEach((cv) => dotPicture(cv, cv.dataset.dots, cv.dataset.ink));

// ── a: list (d: the same, with the large mark and its words)
function list(big) {
  return `${say()}
  <ul class="build-list${big ? ' build-big' : ''}">${LIST.map(([name, what, dots, text], i) => `<li class="rise" style="--d:${i * 40}ms">${link(`cbox build-row${hot(i)}`)}>${pic(dots, ink(i))}<h3>${name}</h3><p>${text}</p><span class="chip">${what}</span><span class="build-take"><i>${big ? 'be the one to build it' : 'build it'}</i><b class="build-mark"></b></span></a></li>`).join('')}</ul>`;
}

// ── b: tiles
function tiles() {
  return `${say()}
  <ul class="build-tiles">${LIST.map(([name, what, dots, text], i) => `<li class="rise" style="--d:${(i % 4) * 50}ms">${link(`cbox build-tile${hot(i)}`)}><h3>${name}</h3><p>${text}</p><span class="build-foot"><span class="chip">${what}</span>${pic(dots, ink(i))}</span></a></li>`).join('')}</ul>`;
}

// ── c: the call
function call() {
  return `${say('build-call')}
  <div class="build-cloud rise" role="group" aria-label="What is open to build">${LIST.map(([name], i) => `<button type="button" class="build-pill" aria-pressed="${!i}">${name}</button>`).join('')}</div>
  <div class="cbox build-read rise" aria-live="polite"><div class="build-pics">${LIST.map(([, , dots]) => pic(dots)).join('')}</div><p></p><span class="chip"></span></div>
  <div class="build-go rise">${link('key hot')}>open the repo on github</a></div>`;
}
function runCall(root) {
  const pills = $$('.build-pill', root), pics = $$('.build-pics canvas', root), p = $('.build-read p', root), chip = $('.build-read .chip', root); let cur = -1;
  const pick = (i) => { if (i === cur) return; const first = cur < 0; cur = i;
    pills.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); pics.forEach((c, j) => c.classList.toggle('on', j === i)); p.textContent = LIST[i][3]; chip.textContent = LIST[i][1];
    if (!first && !still && p.animate) p.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: OUT }); };
  // under the pointer, tapped, or reached with the keyboard
  pills.forEach((b, i) => { b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(i); }); b.addEventListener('click', () => pick(i)); b.addEventListener('focus', () => pick(i)); });
  pick(0);
}

const MAKE = { a: () => list(false), b: tiles, c: call, d: () => list(true) };

export default {
  id: 'build',
  layouts: ['a', 'b', 'c', 'd'],
  mount(el, ctx) {
    // each layout is built once and kept, so its pictures are wired once
    const kept = {};
    ctx.onLayout((v) => {
      if (!MAKE[v]) v = 'a';
      if (!kept[v]) {
        const box = document.createElement('div'); box.className = 'build-wrap'; box.innerHTML = MAKE[v](); kept[v] = box; el.replaceChildren(box);
        play(box); if (v === 'c') runCall(box);
      } else el.replaceChildren(kept[v]);
    });
  },
};
