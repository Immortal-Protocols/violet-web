// "We need you.": eight things that are open to build, every one a link to the repository. Two layouts:
//   a  home   tiles like the phone's Home: the name at the top, its dot picture at the foot
//   b  strip  tall cards in one row that runs off the page; under it chips that name the cards, and two paddles
import './build.css';
import { BUILD } from '../content.js';
import { $, $$, clamp, still, dotPicture, dotFrames, REPO } from '../kit.js';

const LIST = BUILD.list, LAST = LIST.length - 1;
// the names as short chips (the strip)
const KEYS = ['phone internet', 'bluetooth', 'all eight cores', 'a camera app', 'verified boot', 'community compute', 'more phones', 'whatever you want'];
const head = () => `<header class="sec-head keyed"><h2 class="build-h">${BUILD.head}</h2><div class="layouts" data-layouts="build"></div><p class="body">${BUILD.body}</p></header>`;
const link = (cls) => `<a class="${cls}" href="${REPO}" rel="noopener"`;

// how far a picture's dots stand in from the edges of its 16 × 16 field (as a part of its width), so that a picture
// can be set with its dots, not its field, on an edge
function inset(name) {
  const p = dotFrames(name); if (!p) return { l: 0, r: 0, t: 0, b: 0 }; const g = p.grid, air = 0.5 - p.radius; let l = g, r = -1, t = g, b = -1;
  for (const f of p.frames) f.forEach((row, y) => { for (let x = 0; x < g; x++) if (row[x] === '#') { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } });
  return { l: (l + air) / g, r: (g - 1 - r + air) / g, t: (t + air) / g, b: (g - 1 - b + air) / g };
}
const pic = (name, on = '--ink') => { const e = inset(name); return `<canvas class="build-pic" data-dots="${name}" data-ink="${on}" style="--el:${e.l.toFixed(4)};--er:${e.r.toFixed(4)};--et:${e.t.toFixed(4)};--eb:${e.b.toFixed(4)}" aria-hidden="true"></canvas>`; };
const play = (root) => $$('canvas[data-dots]', root).forEach((cv) => dotPicture(cv, cv.dataset.dots, cv.dataset.ink));

// ── a: home
function home() {
  return `${head()}
  <ul class="build-a">${LIST.map(([name, what, dots], i) => `<li class="rise" style="--d:${(i % 4) * 50}ms">${link(`cbox build-tile${i === LAST ? ' build-hot' : ''}`)}><h3>${name}</h3><span class="print">${what}</span>${pic(dots, i === LAST ? '--on-accent' : '--ink')}</a></li>`).join('')}</ul>`;
}

// ── b: strip
function strip() {
  return `${head()}
  <div class="build-b rise">
    <ul class="build-strip" tabindex="0" aria-label="What is open to build">${LIST.map(([name, what, dots], i) => `<li>${link(`media build-card${i === LAST ? ' build-hot' : ''}`)} draggable="false">${pic(dots, i === LAST ? '--on-accent' : '--ink')}<h3>${name}</h3><span class="print">${what}</span></a></li>`).join('')}</ul>
    <div class="build-foot">
      <div class="build-chips" role="group" aria-label="Go to a card">${LIST.map(([name], i) => `<button type="button" class="chip" aria-label="${name}" data-i="${i}">${KEYS[i]}</button>`).join('')}</div>
      <div class="build-pads"><button type="button" class="paddle back" aria-label="back"></button><button type="button" class="paddle" aria-label="on"></button></div>
    </div>
  </div>`;
}
function runStrip(root) {
  const el = $('.build-strip', root), cards = $$('li', el), chips = $$('.build-chips .chip', root), [back, on] = $$('.paddle', root);
  const step = () => cards[1].offsetLeft - cards[0].offsetLeft, max = () => el.scrollWidth - el.clientWidth;
  const go = (left) => el.scrollTo({ left: clamp(left, 0, max()), behavior: still ? 'auto' : 'smooth' });
  // the chips of the cards that stand whole in the row are on; a paddle with nowhere to go is off
  const mark = () => {
    const l = el.scrollLeft, w = el.clientWidth; if (!w) return;
    cards.forEach((c, i) => { const a = c.offsetLeft - l, lit = a >= -2 && a + c.offsetWidth <= w + 2; chips[i].classList.toggle('on', lit); if (lit) chips[i].setAttribute('aria-current', 'true'); else chips[i].removeAttribute('aria-current'); });
    back.disabled = l <= 1; on.disabled = l >= max() - 1;
  };
  el.addEventListener('scroll', mark, { passive: true }); new ResizeObserver(mark).observe(el); mark();
  // a chip goes to its card; a paddle goes one card on or back; so do the arrow keys
  const move = (d) => { const at = el.scrollLeft / step(); go((d > 0 ? Math.floor(at + 0.02) + 1 : Math.ceil(at - 0.02) - 1) * step()); };
  chips.forEach((c, i) => c.addEventListener('click', () => go(i * step())));
  back.addEventListener('click', () => move(-1)); on.addEventListener('click', () => move(1));
  el.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); move(d); });
  // pulled with the pointer: it follows the hand, and on release goes on to the card's edge nearest to where it was heading
  let down = false, moved = false, x0 = 0, s0 = 0, lx = 0, lt = 0, v = 0, done = 0;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = false; x0 = lx = e.clientX; lt = e.timeStamp; s0 = el.scrollLeft; v = 0; });
  addEventListener('pointermove', (e) => {
    if (!down) return; const dx = e.clientX - x0; if (!moved && Math.abs(dx) < 5) return;
    if (!moved) { moved = true; clearTimeout(done); el.classList.add('build-pull'); }
    el.scrollLeft = s0 - dx; const dt = e.timeStamp - lt; if (dt > 0) v = 0.7 * v + 0.3 * ((e.clientX - lx) / dt); lx = e.clientX; lt = e.timeStamp;
  });
  const up = () => {
    if (!down) return; down = false; if (!moved) return;
    go(Math.round((el.scrollLeft - v * 220) / step()) * step()); done = setTimeout(() => el.classList.remove('build-pull'), 700);
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  el.addEventListener('dragstart', (e) => e.preventDefault());
}

const MAKE = { a: home, b: strip };

export default {
  id: 'build',
  layouts: ['a', 'b'],
  mount(el, ctx) {
    // each layout is built once and kept, so its pictures are wired once
    const kept = {};
    ctx.onLayout((v) => {
      if (!kept[v]) {
        const box = document.createElement('div'); box.className = 'build-wrap'; box.innerHTML = MAKE[v](); kept[v] = box; el.replaceChildren(box);
        play(box); if (v === 'b') runStrip(box);
      } else el.replaceChildren(kept[v]);
    });
  },
};
