// The missions' own page (/missions/), as a tool (round 75; the first one, round 74, was a centred page to look at: "this should be a super
// functional tool"). One list of every mission, and three ways to get to the one you want:
//   search   a field over the list ("/" goes to it); every word must be in the name, the sentence or the kind; what matched is marked; a match
//            in the name comes first; arrow keys go through the results, Enter starts the one that is marked, Escape empties the field
//   narrow   kind, status (open, completed, all) and points, each with the number of missions it would leave: in a rail at the left, as a row
//            of chips on a narrow page
//   sort     most points, fewest points, name, kind
// What is asked for is kept in the address, so a search can be sent to somebody. Every open mission has two keys: "start" (the repository)
// and "copy prompt" (the mission as a sentence to give to an AI: the owner's "point your AI at our repo", made a press).
// The leaders stand small at the foot of the rail, as five lines, with the way to the leaderboard on the landing page.
import { BUILD, MISSIONS } from './content.js';
import { $, $$, css, REPO, still } from './kit.js';
import { ground } from './ground.js';
import { onLook, lookPanel } from './look.js';
import { sky } from './sky.js';
import { iconStyle, drawRows, hollow, frame, frames, fps, moves } from './pixels.js';
import { boardData } from './sections/board.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US'), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ── the ground: the sky of the landing page, as far "flat" as it is behind the missions there, with the film's grain over it
{ const host = document.createElement('div'), grain = document.createElement('div'); host.className = 'mz-sky'; grain.className = 'mz-grain'; host.setAttribute('aria-hidden', 'true'); grain.setAttribute('aria-hidden', 'true'); document.body.prepend(host, grain);
  const air = sky(host), n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), d = im.data, r = () => (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
  for (let i = 0; i < d.length; i += 4) { const l = r() * 150; d[i] = 128 + l + r() * 46; d[i + 1] = 128 + l + r() * 30; d[i + 2] = 128 + l + r() * 52; d[i + 3] = 255; } c.putImageData(im, 0, 0); grain.style.setProperty('--grain-img', `url(${cv.toDataURL('image/png')})`);
  let g = 26; try { g = +(localStorage.getItem('violet-grain') ?? 26); } catch { /* private window */ } grain.style.setProperty('--g', (g / 100 * 0.8).toFixed(3));
  onLook((L) => { const on = L.layouts.wash === 'sky'; host.hidden = grain.hidden = !on; air.mode('abcdefghijklm_opqr'.indexOf(L.layouts.sky)); air.curve(L.layouts.curve === 'on'); air.move(false); air.after(0.7, 0); air.set(on); air.move(L.layouts.skymove !== 'off'); }); }
ground(); lookPanel(); onLook((L) => { document.documentElement.dataset.type = L.layouts.type; });
{ const bar = $('.bar'), set = () => bar.classList.toggle('over', scrollY > 8); addEventListener('scroll', set, { passive: true }); set(); }

// ── what there is: the open missions, and what is built already (its kinds put under the three: apps, security, and everything else the OS)
const DONE = BUILD.done || [], KINDS = MISSIONS.map((k) => k.kind);
const ITEMS = [...MISSIONS.flatMap((k) => k.items.map((m) => ({ ...m, kind: k.kind, done: false }))), ...DONE.map(([name, what, dots, text]) => ({ name, dots, text, pts: 0, kind: what === 'apps' ? 'Apps' : what === 'security' ? 'Security' : 'OS', done: true }))];
ITEMS.forEach((m, i) => { m.i = i; m.hay = `${m.name} ${m.text} ${m.kind}`.toLowerCase(); });
const RANGES = [['500', '500 and more', (p) => p >= 500], ['300', '300 to 499', (p) => p >= 300 && p < 500], ['0', 'under 300', (p) => p < 300]], STATUS = [['open', 'open'], ['done', 'completed'], ['all', 'all']];
const SORT = { pts: (a, b) => a.done - b.done || b.pts - a.pts, low: (a, b) => a.done - b.done || a.pts - b.pts, name: (a, b) => a.name.localeCompare(b.name), kind: (a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.done - b.done || b.pts - a.pts };

// ── what is asked for: kept in the address
const S = { q: '', kinds: new Set(), status: 'open', pts: new Set(), sort: 'pts', cur: -1 };
{ const u = new URLSearchParams(location.search); S.q = (u.get('q') || '').slice(0, 80); for (const k of (u.get('kind') || '').split(',')) { const v = KINDS.find((x) => x.toLowerCase() === k.toLowerCase()); if (v) S.kinds.add(v); }
  if (STATUS.some(([v]) => v === u.get('status'))) S.status = u.get('status'); for (const p of (u.get('points') || '').split(',')) if (RANGES.some(([v]) => v === p)) S.pts.add(p); if (SORT[u.get('sort')]) S.sort = u.get('sort'); }
const keep = () => { const u = new URLSearchParams(); if (S.q.trim()) u.set('q', S.q.trim()); if (S.kinds.size) u.set('kind', [...S.kinds].join(',').toLowerCase()); if (S.status !== 'open') u.set('status', S.status); if (S.pts.size) u.set('points', [...S.pts].join(',')); if (S.sort !== 'pts') u.set('sort', S.sort); const q = u.toString(); history.replaceState(null, '', q ? `?${q}` : location.pathname); };
const words = () => S.q.toLowerCase().split(/\s+/).filter(Boolean);
// does a mission pass what is asked for (skip: leave one group out, to count what a choice in that group would give)
const pass = (m, skip) => { if (!words().every((w) => m.hay.includes(w))) return false; if (skip !== 'status' && S.status !== 'all' && (S.status === 'done') !== m.done) return false; if (skip !== 'kind' && S.kinds.size && !S.kinds.has(m.kind)) return false;
  if (skip !== 'pts' && S.pts.size && (m.done || ![...S.pts].some((id) => RANGES.find((r) => r[0] === id)[2](m.pts)))) return false; return true; };
const narrowed = () => S.kinds.size || S.pts.size || S.status !== 'open' || S.q.trim();

// ── the pictures: in the look's way of drawing (blocks first), on whole pixels
function paint(cv, i = 0) { const st = iconStyle(), px = st === 'bold' || st === 'line' ? 27 : 32, d = Math.min(2, devicePixelRatio || 1); cv.style.width = cv.style.height = `${px}px`; if (cv.width !== px * d) cv.width = cv.height = px * d; const c = cv.getContext('2d'); c.clearRect(0, 0, px * d, px * d); c.fillStyle = css('--ink', cv); drawRows(c, frame(cv.dataset.px, i, st), 0, 0, px * d, st); }
// a picture plays once through when its mission is pointed at (in the ways of drawing that move)
const playing = new WeakMap();
function play(cv) { const f = frames(cv.dataset.px); if (still || !moves() || !f || f.length < 2) return; clearTimeout(playing.get(cv)); let i = 1; const step = () => { if (!cv.isConnected) return; if (i < f.length) { paint(cv, i++); playing.set(cv, setTimeout(step, 1000 / fps(cv.dataset.px))); } else paint(cv, 0); }; step(); }
const GLASS = ['.####....', '#....#...', '#....#...', '#....#...', '#....#...', '.####....', '.....##..', '......##.', '.......##'];
const glass = () => { const cv = $('#mz-glass'), st = iconStyle(), d = Math.min(2, devicePixelRatio || 1); cv.width = cv.height = 18 * d; const c = cv.getContext('2d'); c.fillStyle = css('--ink', cv); drawRows(c, st === 'line' ? hollow(GLASS, 2) : GLASS, 0, 0, 18 * d, st === 'line' || st === 'dots' ? 'block' : st); };

// ── the page
$('#mz-lede').innerHTML = BUILD.body;
const list = $('#mz-list'), count = $('#mz-count'), none = $('#mz-none'), field = $('#mz-q'), sortEl = $('#mz-sort');
list.insertAdjacentHTML('beforebegin', '<div class="mz-cols" aria-hidden="true"><span>mission</span><span>kind</span><span>points</span><span></span></div>');
field.value = S.q; sortEl.value = S.sort;
// a text with what was searched for marked in it
const marked = (s) => { const w = words().map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); if (!w.length) return esc(s); return s.split(new RegExp(`(${w.join('|')})`, 'gi')).map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join(''); };
const row = (m, n) => `<li><article class="mz-row${m.done ? ' mz-built' : ''}${n === S.cur ? ' cur' : ''}" data-n="${n}"><span class="mz-tile"><canvas data-px="${m.dots}" aria-hidden="true"></canvas></span><div class="mz-what"><h3>${marked(m.name)}</h3><p>${marked(m.text)}</p></div><span class="mz-kind">${m.kind}</span>${m.done
  ? '<span class="mz-pts mz-donep">built</span><span class="mz-acts"><i class="mz-tick" role="img" aria-label="built"></i></span>'
  : `<span class="mz-pts"><b>${fmt(m.pts)}</b> pt</span><span class="mz-acts"><button type="button" class="key small quiet mz-copy" data-i="${m.i}">copy prompt</button><a class="key small quiet mz-start" href="${REPO}" rel="noopener">start</a></span>`}</article></li>`;
const fkey = (g, v, label, n, on) => `<button type="button" class="mz-f" data-g="${g}" data-v="${v}" aria-pressed="${on}"${n || on ? '' : ' data-none'}><span>${label}</span><i>${n}</i></button>`;
let shown = [];
function render() {
  // the rail and the chips: each choice with the number of missions it would leave
  const groups = `<div class="mz-group"><h2>kind</h2>${KINDS.map((k) => fkey('kind', k, k, ITEMS.filter((m) => m.kind === k && pass(m, 'kind')).length, S.kinds.has(k))).join('')}</div>`
    + `<div class="mz-group"><h2>status</h2>${STATUS.map(([v, label]) => fkey('status', v, label, ITEMS.filter((m) => (v === 'all' || (v === 'done') === m.done) && pass(m, 'status')).length, S.status === v)).join('')}</div>`
    + `<div class="mz-group"><h2>points</h2>${RANGES.map(([v, label, fn]) => fkey('pts', v, label, ITEMS.filter((m) => !m.done && fn(m.pts) && pass(m, 'pts')).length, S.pts.has(v))).join('')}</div>`;
  $('#mz-filters').innerHTML = groups; $('#mz-chips').innerHTML = groups;
  const w = words(), inName = (m) => (w.length && w.every((x) => m.name.toLowerCase().includes(x)) ? 0 : 1);
  shown = ITEMS.filter((m) => pass(m)).sort((a, b) => inName(a) - inName(b) || SORT[S.sort](a, b)); if (S.cur >= shown.length) S.cur = shown.length - 1;
  list.innerHTML = shown.map(row).join(''); $$('canvas[data-px]', list).forEach((cv) => paint(cv));
  const sum = shown.reduce((s, m) => s + m.pts, 0); count.innerHTML = `<b>${shown.length}</b> ${shown.length === 1 ? 'mission' : 'missions'}${sum ? ` · ${fmt(sum)} pt to earn` : ''}${narrowed() ? ' <button type="button" class="mz-clear">clear</button>' : ''}`;
  none.hidden = shown.length > 0; list.hidden = !shown.length; $('.mz-cols').hidden = !shown.length; if (!shown.length) none.innerHTML = `<h2>Nothing matches${S.q.trim() ? ` “${esc(S.q.trim())}”` : ''}.</h2><p>Try another word, or take the filters away.</p><button type="button" class="key small quiet mz-clear">clear</button>`;
  keep();
}
const clear = () => { S.q = ''; field.value = ''; S.kinds.clear(); S.pts.clear(); S.status = 'open'; S.cur = -1; render(); };
const mark = (n) => { S.cur = Math.max(-1, Math.min(shown.length - 1, n)); $$('.mz-row', list).forEach((el, i) => el.classList.toggle('cur', i === S.cur)); const el = $('.mz-row.cur', list); if (el) el.scrollIntoView({ block: 'nearest' }); };

field.addEventListener('input', () => { S.q = field.value; S.cur = field.value.trim() ? 0 : -1; render(); });
field.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); mark(S.cur + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); mark(S.cur - 1); } else if (e.key === 'Enter') { const a = $('.mz-row.cur .mz-start', list); if (a) a.click(); } else if (e.key === 'Escape') { if (field.value) { field.value = ''; S.q = ''; S.cur = -1; render(); } else field.blur(); } });
addEventListener('keydown', (e) => { if (e.key === '/' && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) { e.preventDefault(); field.focus(); field.select(); } });
sortEl.addEventListener('change', () => { S.sort = sortEl.value; render(); });
document.addEventListener('click', (e) => {
  const f = e.target.closest('.mz-f'); if (f) { const { g, v } = f.dataset; if (g === 'status') S.status = v; else { const set = g === 'kind' ? S.kinds : S.pts; if (set.has(v)) set.delete(v); else set.add(v); } S.cur = -1; render(); return; }
  if (e.target.closest('.mz-clear')) { clear(); field.focus({ preventScroll: true }); return; }
  const cp = e.target.closest('.mz-copy'); if (cp) { const m = ITEMS[+cp.dataset.i], text = `Work on this Violet OS mission: ${m.name}. ${m.text} The repository is ${REPO} . Read its README first, then give me a plan before you write code.`;
    const said = (t) => { cp.textContent = t; cp.classList.add('said'); setTimeout(() => { cp.textContent = 'copy prompt'; cp.classList.remove('said'); }, 1500); };
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => said('copied'), () => { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* not allowed */ } ta.remove(); said(ok ? 'copied' : 'not copied'); }); } });

// ── the leaders: five lines (the example of the landing page's leaderboard; the footer says that it is one)
{ const top = boardData.EX.slice(0, 5); $('#mz-leaders').innerHTML = `<h2>leaders</h2><ol>${top.map(([name, n], i) => `<li><span>${i + 1}</span><b>${esc(name)}</b><i>${fmt(n * 25)} pt</i></li>`).join('')}</ol><a class="mz-more" href="/#board">the leaderboard</a>`; }

onLook(() => requestAnimationFrame(() => { glass(); $$('canvas[data-px]', list).forEach((cv) => paint(cv)); }));
list.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const row = e.target.closest('.mz-row'); if (row && !row.contains(e.relatedTarget)) { const cv = row.querySelector('canvas[data-px]'); if (cv) play(cv); } });
render(); glass();
