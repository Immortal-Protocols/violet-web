// "We need you.": eight things that are open to build, every one a link to the repository. Four layouts:
//   a  home      tiles like the phone's Home: the name at the top, its dot picture at the foot
//   b  sentence  one very large line that names one open thing at a time, its picture large beside it
//   c  rows      plain rows with a ring at the right that nobody has filled yet
//   d  strip     tall cards in one row that runs off the page, pulled sideways
import './build.css';
import { BUILD } from '../content.js';
import { $, $$, css, still, frame, seen, dotPicture, dotFrames, REPO } from '../kit.js';

const LIST = BUILD.list, LAST = LIST.length - 1;
// the names as short keys (layout b)
const KEYS = ['phone internet', 'bluetooth', 'all eight cores', 'a camera app', 'verified boot', 'community compute', 'more phones', 'whatever you want'];
const head = (body = true) => `<header class="sec-head keyed"><h2 class="build-h">${BUILD.head}</h2><div class="layouts" data-layouts="build"></div>${body ? `<p class="body">${BUILD.body}</p>` : ''}</header>`;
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
  <ul class="build-a">${LIST.map(([name, what, dots], i) => `<li class="rise" style="--d:${(i % 4) * 50}ms">${link(`build-tile${i === LAST ? ' build-hot' : ''}`)}><h3>${name}</h3><span class="print">${what}</span>${pic(dots, i === LAST ? '--on-accent' : '--ink')}</a></li>`).join('')}</ul>`;
}

// ── b: sentence
function sentence() {
  return `${head()}
  <div class="build-b">
    ${link('build-b-line')} aria-live="off"><span></span><span></span></a>
    <div class="build-b-side">
      <p class="print build-b-what"></p>
      <div class="build-b-keys">
        <div class="picks build-b-picks" role="group" aria-label="What is open to build">${LIST.map(([name], i) => `<button type="button" aria-pressed="false" aria-label="${name}" data-i="${i}">${KEYS[i]}</button>`).join('')}</div>
        ${link('key')}>open it on github</a>
      </div>
    </div>
    <canvas class="build-b-pic" aria-hidden="true"></canvas>
  </div>`;
}
function runSentence(root, ctx) {
  const line = $('.build-b-line', root), layers = $$('span', line), what = $('.build-b-what', root), keys = $$('.build-b-picks button', root), cv = $('.build-b-pic', root), c = cv.getContext('2d'), on = seen(root);
  let cur = -1, top = 0, since = 0, over = false, pin = -1, P = null, f = 0, wait = 0, size = 0, swap = 0;
  function draw() {
    const s = Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (!s || !P) return; if (s !== size) { cv.width = cv.height = size = s; }
    c.clearRect(0, 0, s, s); c.fillStyle = css('--ink', cv); const p = s / P.grid, r = p * P.radius, fr = P.frames[f];
    for (let y = 0; y < P.grid; y++) for (let x = 0; x < P.grid; x++) if (fr[y][x] === '#') { c.beginPath(); c.arc((x + 0.5) * p, (y + 0.5) * p, r, 0, 7); c.fill(); }
  }
  const picture = (i) => { P = dotFrames(LIST[i][2]); f = 0; wait = 0.35; cv.style.setProperty('--el', inset(LIST[i][2]).l.toFixed(4)); draw(); cv.classList.remove('build-out'); };
  function show(i, now) {
    if (i === cur) return; const first = cur < 0; cur = i; since = 0;
    const a = layers[top], b = layers[top = 1 - top]; b.textContent = LIST[i][0]; what.textContent = LIST[i][1]; a.setAttribute('aria-hidden', 'true'); b.removeAttribute('aria-hidden');
    keys.forEach((k, j) => k.setAttribute('aria-pressed', j === i));
    if (first || now || still) { a.className = 'build-gone'; b.className = 'build-here build-now'; picture(i); return; }
    a.className = 'build-gone'; b.className = 'build-below'; void b.offsetWidth; b.className = 'build-here';
    cv.classList.add('build-out'); clearTimeout(swap); swap = setTimeout(() => picture(i), 170);
  }
  show(0, true);
  // the keys: under the pointer a thing is held as long as the pointer stays; a tap holds it until it is tapped again
  keys.forEach((k, i) => {
    k.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { over = true; if (pin !== i) pin = -1; show(i); } });
    k.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { over = false; since = 0; } });
    k.addEventListener('focus', () => show(i));
    k.addEventListener('click', () => { pin = pin === i ? -1 : i; show(i); since = 0; });
  });
  frame((t, dt) => {
    if (!root.isConnected || !on()) return;
    // the picture plays as it does on the phone: through its frames, slowing to its rest
    if (P && P.frames.length > 1 && !still) { wait -= dt; if (wait <= 0) { const n = P.frames.length; f = (f + 1) % n; draw(); wait = f === 0 ? 2.6 : (1 / P.fps) * (1 + 2.2 * Math.pow(f / n, 3)); } }
    if (still || over || pin >= 0) return; since += dt; if (since >= 2.6) show((cur + 1) % LIST.length);
  });
  new ResizeObserver(draw).observe(cv); ctx.onLook(() => requestAnimationFrame(draw));
}

// ── c: rows
function rows() {
  return `${head()}
  <ul class="build-c">${LIST.map(([name, what, dots], i) => `<li class="rise" style="--d:${i * 35}ms">${link(`build-row${i === LAST ? ' build-hot' : ''}`)}>${pic(dots, i === LAST ? '--on-accent' : '--ink')}<h3>${name}</h3><span class="print">${what}</span><span class="build-take"><em>take it</em><i></i></span></a></li>`).join('')}</ul>`;
}

// ── d: strip
function strip() {
  return `${head()}
  <div class="build-d rise">
    <ul class="build-d-strip">${LIST.map(([name, what, dots], i) => `<li>${link(`build-card${i === LAST ? ' build-hot' : ''}`)} draggable="false">${pic(dots, i === LAST ? '--on-accent' : '--ink')}<h3>${name}</h3><span class="print">${what}</span></a></li>`).join('')}</ul>
    <div class="build-d-track" aria-hidden="true"><i></i></div>
  </div>`;
}
function runStrip(root) {
  const el = $('.build-d-strip', root), bar = $('.build-d-track i', root), cards = $$('li', el);
  // the fine line under the strip: how much of it is in view, and where
  const mark = () => { const all = el.scrollWidth, see = el.clientWidth, room = all - see; if (!all) return; bar.style.width = `${(100 * see / all).toFixed(2)}%`; bar.style.transform = `translateX(${(room > 0 ? (el.scrollLeft / room) * (all / see - 1) * 100 : 0).toFixed(2)}%)`; };
  el.addEventListener('scroll', mark, { passive: true }); new ResizeObserver(mark).observe(el); mark();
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
    const step = cards[1].offsetLeft - cards[0].offsetLeft, max = el.scrollWidth - el.clientWidth, aim = Math.min(max, Math.max(0, Math.round((el.scrollLeft - v * 220) / step) * step));
    el.scrollTo({ left: aim, behavior: still ? 'auto' : 'smooth' }); done = setTimeout(() => el.classList.remove('build-pull'), 700);
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  el.addEventListener('dragstart', (e) => e.preventDefault());
}

const MAKE = { a: home, b: sentence, c: rows, d: strip };

export default {
  id: 'build',
  layouts: ['a', 'b', 'c', 'd'],
  mount(el, ctx) {
    // each layout is built once and kept, so its pictures are wired once
    const kept = {};
    ctx.onLayout((v) => {
      if (!kept[v]) {
        const box = document.createElement('div'); box.className = 'build-wrap'; box.innerHTML = MAKE[v](); kept[v] = box; el.replaceChildren(box);
        play(box); if (v === 'b') runSentence(box, ctx); if (v === 'd') runStrip(box);
      } else el.replaceChildren(kept[v]);
    });
  },
};
