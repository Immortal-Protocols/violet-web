// The missions' own page (/missions/): a directory, as a store lists its apps. Every mission has the system's dot picture on a tile, its name,
// one sentence that says what it is, the points it brings and a key to start. They stand in their three kinds (apps, OS, security), the most
// points first; a pill chooses one kind; the mission with the most points stands large at the head. What is built already is listed last, quiet.
// Beside the directory (under it on a phone) the leaderboard is a list: place, who, how many missions, points; the last place is open.
// The words and the missions come from content.js; the people from the leaderboard section (an example, said so, with a key to how it is today).
// The page's ground is the landing page's: the sky as it stands behind the missions there, still, under the same veil and grain.
import { BUILD, MISSIONS } from './content.js';
import { $, $$, css, dotPicture, dotFrames, liquid, rise, still, REPO, OUT } from './kit.js';
import { ground } from './ground.js';
import { onLook, lookPanel } from './look.js';
import { sky } from './sky.js';
import { boardData } from './sections/board.js';

const { EX, MADE, face, ask, facesReady, faces, real } = boardData;
const fmt = (n) => Math.round(n).toLocaleString('en-US'), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ALL = MISSIONS.flatMap((k) => k.items), SUM = ALL.reduce((s, m) => s + m.pts, 0), TOP = ALL.reduce((a, b) => (b.pts > a.pts ? b : a)), DONE = BUILD.done || [];
const KEYS = ['All', ...MISSIONS.map((k) => k.kind)];

// ── the ground: the sky of the landing page, as far "flat" as it is behind the missions there, with the film's grain over it
{ const host = document.createElement('div'), grain = document.createElement('div'); host.className = 'mz-sky'; grain.className = 'mz-grain'; host.setAttribute('aria-hidden', 'true'); grain.setAttribute('aria-hidden', 'true'); document.body.prepend(host, grain);
  const air = sky(host), n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), d = im.data, r = () => (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
  for (let i = 0; i < d.length; i += 4) { const l = r() * 150; d[i] = 128 + l + r() * 46; d[i + 1] = 128 + l + r() * 30; d[i + 2] = 128 + l + r() * 52; d[i + 3] = 255; } c.putImageData(im, 0, 0); grain.style.setProperty('--grain-img', `url(${cv.toDataURL('image/png')})`);
  let g = 26; try { g = +(localStorage.getItem('violet-grain') ?? 26); } catch { /* private window */ } grain.style.setProperty('--g', (g / 100 * 0.8).toFixed(3));
  onLook((L) => { const on = L.layouts.wash === 'sky'; host.hidden = grain.hidden = !on; air.mode('abcdefghijklm_opqr'.indexOf(L.layouts.sky)); air.curve(L.layouts.curve === 'on'); air.move(false); air.after(0.7, 0); air.set(on); air.move(L.layouts.skymove !== 'off'); }); }
ground(); lookPanel(); onLook((L) => { document.documentElement.dataset.type = L.layouts.type; });   // (the look's type face, as the landing page sets it)
{ const bar = $('.bar'), set = () => bar.classList.toggle('over', scrollY > 8); addEventListener('scroll', set, { passive: true }); set(); }

// ── a dot picture on a tile: it stands whole and still, and plays once when its mission is pointed at or reached with the keyboard
const redraws = new Set();
function icon(cv) {
  const p = dotFrames(cv.dataset.dots); if (!p) return; const full = p.frames[0]; let timer = 0;   // (at rest: its first frame, the icon as it stands on Home)
  const draw = (fr = full) => { const s = Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (!s) return; if (cv.width !== s) cv.width = cv.height = s; const c = cv.getContext('2d'), q = s / p.grid; c.clearRect(0, 0, s, s); c.fillStyle = css(cv.dataset.ink || '--ink', cv);
    fr.forEach((row, y) => { for (let x = 0; x < p.grid; x++) if (row[x] === '#') { c.beginPath(); c.arc((x + 0.5) * q, (y + 0.5) * q, q * p.radius, 0, 7); c.fill(); } }); };
  new ResizeObserver(() => draw()).observe(cv); redraws.add(() => draw());
  cv.play = () => { if (still || p.frames.length < 2) return; clearTimeout(timer); let f = 1; const step = () => { if (f < p.frames.length) { draw(p.frames[f++]); timer = setTimeout(step, 1000 / p.fps); } else draw(); }; step(); };
}
onLook(() => requestAnimationFrame(() => redraws.forEach((fn) => fn())));

// ── the head: the owner's sentence, and the missions in three figures
$('#mz-body').innerHTML = BUILD.body;
$('#mz-facts').innerHTML = [[ALL.length, 'open missions'], [SUM, 'points to earn'], [DONE.length, 'completed']].map(([n, what], i) => `<li class="cbox rise" style="--d:${80 + i * 50}ms"><b data-n="${n}">${fmt(n)}</b><span>${what}</span></li>`).join('');

// ── the directory
const tile = (dots, cls = '', more = '') => `<span class="mz-tile${cls ? ' ' + cls : ''}"><canvas data-dots="${dots}"${more} aria-hidden="true"></canvas></span>`;
const row = (m, i) => `<li class="rise" style="--d:${Math.min(i, 6) * 30}ms"><a class="mz-row" href="${REPO}" rel="noopener">${tile(m.dots)}<div class="mz-what"><h3>${m.name}</h3><p>${m.text}</p></div><div class="mz-end"><span class="mz-pts"><b>${fmt(m.pts)}</b> pt</span><span class="key small quiet">start</span></div></a></li>`;
const group = (k) => `<section class="mz-kind" data-kind="${k.kind}"><header class="rise"><h2>${k.kind}</h2><p>${k.items.length} missions · ${fmt(k.items.reduce((s, m) => s + m.pts, 0))} pt</p></header><ul>${k.items.map(row).join('')}</ul></section>`;
const top = `<a class="mz-top rise" href="${REPO}" rel="noopener" data-kind="all"><span class="chip">most points</span><div class="mz-top-say"><h2>${TOP.name}</h2><p>${TOP.text}</p></div>${tile(TOP.dots, 'mz-tile-big', ' data-live')}<div class="mz-top-foot"><span class="mz-pts"><b>${fmt(TOP.pts)}</b> pt</span><span class="key hot">start</span></div></a>`;
const done = DONE.length ? `<section class="mz-kind mz-done" data-kind="all"><header class="rise"><h2>Completed</h2><p>${DONE.length} missions</p></header><ul>${DONE.map(([name, , dots], i) => `<li class="rise" style="--d:${Math.min(i, 6) * 30}ms"><div class="mz-was">${tile(dots, 'mz-tile-s')}<h3>${name}</h3><i class="mz-tick" role="img" aria-label="built"></i></div></li>`).join('')}</ul></section>` : '';
const main = $('#missions');
main.innerHTML = `<div class="mz-tools rise"><div class="mz-pill" role="group" aria-label="Kind of mission">${KEYS.map((k) => `<button type="button" class="chip">${k}</button>`).join('')}</div></div><div class="mz-list">${top}${MISSIONS.map(group).join('')}${done}</div>`;
$$('canvas[data-dots]', main).forEach((cv) => ('live' in cv.dataset ? dotPicture(cv, cv.dataset.dots, '--ink') : icon(cv)));

// the pill: one kind at a time, or all of them (then with the largest mission at the head and what is built at the foot)
{ const pill = $('.mz-pill', main), list = $('.mz-list', main), keys = $$('button', pill); let cur = 0;
  const pick = (i) => { if (i === cur) return; cur = i; const k = KEYS[i]; $$('[data-kind]', list).forEach((el) => { el.hidden = i ? el.dataset.kind !== k : false; }); if (i) list.dataset.one = '1'; else delete list.dataset.one; keys.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    if (!still) list.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: OUT }); };
  const set = liquid(pill, (i) => pick(i), { words: true }); keys.forEach((b, i) => { b.setAttribute('aria-pressed', String(!i)); b.addEventListener('click', () => { pick(i); set(i); }); }); requestAnimationFrame(() => set(0)); }

// a mission under the pointer (or reached with the keyboard): its picture plays once and its points are counted up from nothing
{ const runs = new WeakMap(), ROW = '.mz-row, .mz-top';
  const count = (b, ms = 520) => { if (!b || still) return; const n = +(b.dataset.n || (b.dataset.n = b.textContent.replace(/[^0-9]/g, ''))); if (!n) return; cancelAnimationFrame(runs.get(b) || 0); const t0 = performance.now();
    const step = (now) => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); b.textContent = fmt(n * e); if (k < 1) runs.set(b, requestAnimationFrame(step)); }; runs.set(b, requestAnimationFrame(step)); };
  const wake = (el) => { count(el.querySelector('.mz-pts b')); const cv = el.querySelector('canvas[data-dots]'); if (cv && cv.play) cv.play(); };
  main.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest(ROW); if (el && !el.contains(e.relatedTarget)) wake(el); });
  main.addEventListener('focusin', (e) => { const el = e.target.closest(ROW); if (el && el.matches(':focus-visible')) wake(el); });
  // the three figures at the head are counted up once, as the page opens
  requestAnimationFrame(() => $$('#mz-facts b').forEach((b, i) => setTimeout(() => count(b, 900), 160 + i * 60))); }

// ── the leaderboard, as a list
{ const side = $('#leaderboard'), lead = $('#mz-lead'); let demo = true;
  const people = () => (demo ? EX.slice(0, 8).map(([name, n], i) => { const m = (MADE[name] || [0]).length; return { name, pts: n * 25, sub: `${m} ${m === 1 ? 'mission' : 'missions'}`, photo: faces()[i] }; })
    : real().map(([name, n]) => ({ name, pts: n * 25, sub: `${fmt(n)} ${n === 1 ? 'commit' : 'commits'}`, url: 'https://github.com/' + encodeURIComponent(name) })));
  const avatar = (p) => { const f = face(p.name), n = p.photo, at = n ? esc(n.pos || '50% 24%') : ''; return n ? f.replace('class="board-face"', 'class="board-face board-photo"').replace('</i>', `<img src="${esc(n.src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" style="object-position:${at}${+n.zoom > 1 ? `;transform:scale(${+n.zoom});transform-origin:${at}` : ''}" onerror="this.remove()"></i>`) : f; };
  const who = (p, i) => { const inner = `<span class="mz-place${i ? '' : ' mz-first'}" aria-label="place ${i + 1}">${i + 1}</span>${avatar(p)}<div class="mz-name"><h3>${esc(p.name)}</h3><p>${esc(p.sub)}</p></div><span class="mz-pts"><b>${fmt(p.pts)}</b> pt</span>`; return `<li class="rise" style="--d:${Math.min(i, 8) * 30}ms">${p.url ? `<a class="mz-who" href="${p.url}" rel="noopener">${inner}</a>` : `<div class="mz-who">${inner}</div>`}</li>`; };
  const you = (n) => `<li class="rise" style="--d:${Math.min(n, 9) * 30}ms"><a class="mz-who mz-you" href="#missions"><span class="mz-place">${n}</span><i class="board-face board-plus" aria-hidden="true"></i><div class="mz-name"><h3>you?</h3><p>Take a mission and your name stands here.</p></div><span class="mz-pts"><b>0</b> pt</span></a></li>`;
  const fill = () => { const all = people();
    side.innerHTML = `<div class="mz-stick"><header class="mz-side-head rise"><h2>Leaderboard</h2><button type="button" class="chip mz-demo">${demo ? 'as it is today' : 'as it could look'}</button></header><ol class="mz-ranks">${all.map(who).join('')}${you(all.length + 1)}</ol><p class="mz-note rise">Everyone who builds a part of Violet earns points for it.${demo ? ' The names here are an example of how it could look.' : ''}</p></div>`;
    lead.innerHTML = `<span class="mz-faces">${all.slice(0, 3).map(avatar).join('')}</span><div class="mz-name"><h3>Leaderboard</h3><p>${esc(all[0].name)} leads with ${fmt(all[0].pts)} pt</p></div><i class="mz-chev" aria-hidden="true"></i>`; lead.hidden = false;
    $('.mz-demo', side).addEventListener('click', () => { demo = !demo; fill(); if (!demo) ask().then(() => { if (!demo) fill(); }); }); if (side.dataset.filled) $$('.rise', side).forEach((el) => el.classList.add('in')); else rise(side); side.dataset.filled = '1'; };   /* (they rise once; filled again, they stand) */
  facesReady.then(fill); }

rise(document);
