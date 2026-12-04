// "We need you.": the call that the section above leads to. One list that reads as a checklist: first what is built
// already (quiet: no container, --ink-3, a still dot picture, a small chip "built" with a tick, no action), then what is
// open to build (a container each; the whole row is the link). The first open row is the first with a fill, so the step
// from built to open is felt. A chip at the head counts both. Two layouts:
//   a  list   the dot picture, the name, the sentence at the golden section, what it belongs to on a chip, and a round
//             mark that fills while "build it" appears
//   d  list, the mark large   the round mark at the right is 56 px, with "be the one to build it" beside it, always
//             there on a desktop; under the pointer the mark fills with the accent from its middle and its arrow steps on
import './build.css';
import { BUILD } from '../content.js';
import { $$, css, dotPicture, dotFrames, REPO } from '../kit.js';

const LIST = BUILD.list, DONE = BUILD.done || [], LAST = LIST.length - 1;
const say = () => `<header class="build-say rise"><h2 class="build-h">${BUILD.head}</h2><p class="body">${BUILD.body}</p>${DONE.length ? `<span class="chip build-count">${DONE.length} built · ${LIST.length} open</span>` : ''}<div class="layouts" data-layouts="build"></div></header>`;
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
  return `${say()}<ul class="build-list${big ? ' build-big' : ''}">${done}${open}</ul>`;
}

export default {
  id: 'build',
  layouts: ['a', 'd'],
  mount(el, ctx) {
    // each layout is built once and kept, so its pictures are wired once
    const kept = {};
    ctx.onLayout((v) => {
      if (v !== 'd') v = 'a';
      if (!kept[v]) { const box = document.createElement('div'); box.className = 'build-wrap'; box.innerHTML = list(v === 'd'); kept[v] = box; el.replaceChildren(box); play(box); }
      else el.replaceChildren(kept[v]);
    });
    ctx.onLook(() => requestAnimationFrame(() => rests.forEach((draw) => draw())));
  },
};
