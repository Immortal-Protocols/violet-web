// The leaderboard: the people who built it, in the order of their commits. It stands right under "We need you.".
// Praise by position and size, never by prizes: who has written the most stands first and largest; the commits are a
// figure and a bar; what somebody built are chips; the last place is open: "you?", with a key to the open parts.
// The names come from GitHub (the same question source.js asks, kept under the same key for the visit, so it is asked
// once). Today two people have written it, so, as in the section above, an example of how it could look is the default
// (made-up names, and a plain note says so) and a quiet key switches to how it is today. Nobody's photograph is shown:
// each has a mark of dots made from their name.
// Layouts, both one ranked list:
//   a  table                fixed columns (name, built, commits); the commits are a bar chart on one axis. The first row is
//                           the strongest (ink reversed, its bar in the accent), the next two a step darker than the rest
//   b  the row is the bar   each row is filled from the left as far as its commits reach (measured on the first); the first row large
import './board.css';
import { registerLayouts, layoutKeys } from '../look.js';
// how a person's card is set (b, c, d are new; a is the first one): the look menu's way of choosing, so a link can too: ?card=c
// how large the section's heading is (and the one of "Next missions."): 1 a little smaller than it was, 2 and 3 each a step smaller again; 0 as it was
registerLayouts('heading', ['1', '2', '3', '0']);
/* (round 49: one way to set a card, e; photographs; the word "Leaderboard" as a title: those three settings are gone) */
// what stands for a person: a photograph (placeholders: black-and-white heads kept in public/people, which is not in the
// repository; where a picture is missing the mark of dots shows) or the mark of dots alone

// how layouts e and f say that they are a leaderboard: "title": the word itself, large, at the head of the row of cards, with one line
// about the points beside it; "line": one small line under the heading (round 44; the owner: not clear enough)

// The photographs are placeholders to judge the cards by: portraits of well-known engineers, named in public/people/list.json
// ([{ who, src, pos }], src the picture's address on Wikimedia). That folder is not in the repository, so a build made from the
// repository has no list and shows the marks of dots: nobody is shown as a contributor who is not one.
let FACES = []; const facesReady = fetch('/people/list.json').then((r) => (r.ok ? r.json() : [])).then((l) => { FACES = Array.isArray(l) ? l : []; }).catch(() => { FACES = []; });
import { $, css, rise, liquid } from '../kit.js';

const GH = 'https://api.github.com', ASK = GH + '/repos/Immortal-Protocols/VioletOS/contributors?per_page=100', KEY = 'violet-gh3:' + ASK.slice(GH.length);
// as GitHub had them on 4 Dec 2026; they stand until the answer comes
let REAL = [['nskpaun', 538], ['wonderdawg', 9]], asked = null;
// the same shape source.js keeps: { n, top: [[login, commits] …], left }
const ask = () => (asked = asked || (() => { let old = null;
  try { old = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (old && Date.now() - old.t < 6e5) return Promise.resolve(old.d); } catch { /* no store */ }
  return fetch(ASK, { headers: { Accept: 'application/vnd.github+json' } }).then((r) => (r.ok ? r.json().then((j) => { const men = Array.isArray(j) ? j.filter((c) => c && c.login && c.type !== 'Bot') : [];
    return men.length ? { n: men.length, top: men.slice(0, 5).map((c) => [String(c.login), +c.contributions || 0]), left: +(r.headers.get('X-RateLimit-Remaining') || 0) } : null; }) : null))
    .then((d) => { if (d == null) return old ? old.d : null; try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d })); } catch { /* full */ } return d; }).catch(() => (old ? old.d : null)); })()
  .then((d) => { if (d && Array.isArray(d.top) && d.top.length) REAL = d.top; }));

// how it could look when many build it: made up, and said so beside it. name, commits, what they built, first commit
// (the first three are the three of the globe above)
const EX = [['emre.k', 212, ['kernel', 'radio'], 'mar 2026'], ['maya-r', 148, ['agent', 'apps'], 'apr 2026'], ['anika.s', 97, ['security'], 'may 2026'], ['tobi-w', 74, ['apps'], 'may 2026'],
  ['lucia.m', 61, ['hardware'], 'jun 2026'], ['kenji-o', 48, ['radio'], 'jun 2026'], ['sam.ade', 39, ['apps', 'agent'], 'jul 2026'], ['ines-p', 31, ['kernel'], 'aug 2026'], ['hao.l', 26, ['security'], 'aug 2026'], ['nora-v', 19, ['apps'], 'sep 2026'],
  ['dmitri.z', 14], ['priya-n', 12], ['olu.b', 11], ['jonas-h', 9], ['mei.t', 8], ['rafa-c', 7], ['zoe.k', 6], ['amir-f', 5], ['lena.w', 4], ['theo-b', 4], ['yuki.s', 3], ['carl-o', 3], ['ada.n', 2], ['finn-r', 2], ['ivo.d', 1], ['suri-m', 1]];
let demo = true;
const people = () => (demo ? EX.map(([name, n, areas, first]) => ({ name, n, areas, first })) : REAL.map(([name, n]) => ({ name, n, url: 'https://github.com/' + encodeURIComponent(name) })));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), fmt = (n) => Math.round(n).toLocaleString('en-US'), commits = (n) => (n === 1 ? 'commit' : 'commits');
// a mark of dots from a name (five by five, the same left and right), in a soft circle: in place of a photograph
function face(name) {
  let h = 2166136261; for (const c of name) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0; let dots = '';
  const dot = (x, y) => `<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.34"/>`;
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if ((h >> (y * 3 + x)) & 1 || (x === 2 && y === 2)) { dots += dot(x, y); if (x < 2) dots += dot(4 - x, y); }
  return `<i class="board-face" aria-hidden="true"><svg viewBox="0 0 5 5">${dots}</svg></i>`;
}
const PH = (name) => { const i = EX.findIndex((x) => x[0] === name); return demo && i >= 0 && i < FACES.length ? FACES[i] : null; };
const pic = (p) => { const n = PH(p.name), f = face(p.name); return n ? f.replace('class="board-face"', 'class="board-face board-photo"').replace('</i>', `<img src="${esc(n.src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" style="object-position:${esc(n.pos || '50% 24%')}${+n.zoom > 1 ? `;transform:scale(${+n.zoom});transform-origin:${esc(n.pos || '50% 24%')}` : ''}" onerror="this.remove()"></i>`) : f; };
const chips = (p) => (p.areas ? `<span class="board-chips">${p.areas.map((a) => `<span class="chip">${a}</span>`).join('')}</span>` : '');
const since = (p) => (p.first ? `<span class="board-since">first commit ${p.first}</span>` : '');
// a fine bar: how far the commits reach, measured on the first
const bar = (p, max) => `<span class="board-bar" aria-hidden="true"><i style="--s:${(p.n / max).toFixed(4)}"></i></span>`;
const fig = (p) => `<span class="board-fig"><b>${fmt(p.n)}</b> ${commits(p.n)}</span>`;
// a place that is somebody's: a link to their GitHub profile when they are real
const wrap = (p, cls, inner, style = '') => (p.url ? `<a class="${cls}" href="${p.url}" rel="noopener"${style}>${inner}</a>` : `<div class="${cls}"${style}>${inner}</div>`);
// the open place at the end
const you = (cls) => `<a class="cbox board-you ${cls}" href="#build"><i class="board-face board-plus" aria-hidden="true"></i><b>you?</b><span class="board-ask">Take one of the open parts and your name stands here.</span><span class="key hot small">be on it</span></a>`;

// what each of the example's first eight would have built (made up with them), and the points it brought
const MADE = { 'emre.k': ['Phone internet', 'Bluetooth'], 'maya-r': ['The camera app', 'Agent voices'], 'anika.s': ['Verified boot'], 'tobi-w': ['A podcast app', 'A reader'], 'lucia.m': ['Violet on a second phone'], 'kenji-o': ['Wi-Fi calling'], 'sam.ade': ['A chess app', 'Share sheets'], 'ines-p': ['All eight cores'] };
// a card says who, what they built (each thing its own small plate) and their points: no place number (the owner: "points, their image, name, and what they have built, that's it")
const made = (p) => MADE[p.name] || [`${fmt(p.n)} ${commits(p.n)}`], built = (p) => `<ul class="board-built">${made(p).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
const points = (p) => p.n * 25;
// a person as a card: the mark of dots large (in place of a photograph), the name, what they built, the points
// (layouts e and f say that it is a leaderboard: each card carries its place, on a small round plate at its upper left; the first one's is in the accent)
let plainRank = false;
const person = (p, i) => wrap(p, 'media board-card', `${typeof i === 'number' ? (plainRank ? `<span class="board-rank${i ? '' : ' board-rank1'}" aria-label="place ${i + 1}">${i + 1}</span>` : `<span class="board-rank${i < 3 ? ` board-rank${i + 1} board-top3` : ''}" aria-label="place ${i + 1}">${i < 3 ? ['1st', '2nd', '3rd'][i] : i + 1}</span>`) : ''}${pic(p)}<div class="board-txt"><h3>${esc(p.name)}</h3>${built(p)}<span class="board-pts"><b>${fmt(points(p))}</b> pt</span></div>`);
const yours = () => `<a class="media board-card board-yours" href="#build"><i class="board-face board-plus" aria-hidden="true"></i><div class="board-txt"><h3>you?</h3><span class="board-made">Take a mission and your card stands here.</span><span class="board-pts"><b>0</b> pt</span></div></a>`;
const liq = (n) => `<div class="board-liq" role="group" aria-label="Choose a person">${Array.from({ length: n }, (_, i) => `<button type="button" aria-label="${i + 1}"></button>`).join('')}</div>`;
const pad = (d) => `<button type="button" class="paddle${d < 0 ? ' back' : ''}" aria-label="${d < 0 ? 'the one before' : 'the next one'}" data-d="${d}"></button>`;
// round 63: the people after the third, small: the mark or photograph, the name, the points, the place
const mini = (p, i) => wrap(p, 'cbox board-mini', `${pic(p)}<h3>${esc(p.name)}</h3><span class="board-pts"><b>${fmt(points(p))}</b> pt</span><span class="board-place">${i + 1}</span>`);
const rest = (all, from) => `<div class="board-rest rise" style="--d:320ms">${all.slice(from).map((p, k) => mini(p, from + k)).join('')}<a class="cbox board-mini board-yours" href="#build"><i class="board-face board-plus" aria-hidden="true"></i><h3>you?</h3><span class="board-pts"><b>0</b> pt</span><span class="board-place">${all.length + 1}</span></a></div>`;
// one of the first three as a wide card: the picture at the left, at the right the place, the name, the points and what they built
const wide = (p, i) => wrap(p, `media board-wide board-wide${i + 1} rise`, `${pic(p)}<div class="board-wide-txt"><span class="board-medal board-medal${i + 1}">${['1st', '2nd', '3rd'][i]}</span><h3>${esc(p.name)}</h3><span class="board-pts"><b>${fmt(points(p))}</b> pt</span>${built(p)}</div>`, ` style="--d:${i * 110}ms"`);
const stand = (q) => { const all = people().slice(0, 8); return `<div class="board-pod${q ? ' board-pod-q' : ''}">${[0, 1, 2].map((i) => `<div class="board-pod-col board-pod${i + 1} rise" style="--d:${[140, 0, 260][i]}ms">${person(all[i], q ? i : undefined)}${q ? '' : `<div class="board-step"><b>${i + 1}</b><span class="board-pts"><b>${fmt(points(all[i]))}</b> pt</span></div>`}</div>`).join('')}</div>${rest(all, 3)}`; };
const body = {
  // p: a winners' stand. The first in the middle on the highest step, the second at the left, the third at the right; each step carries its place and the points
  p: () => stand(false),
  // q: the same three without the steps: three cards of three heights, standing on one line, the first in the middle the tallest
  q: () => stand(true),
  // r: by size alone: the first as one wide card, the second and third as two under it, everyone else small under those
  r() { const all = people().slice(0, 8); return `<div class="board-pyr">${wide(all[0], 0)}<div class="board-pyr2">${wide(all[1], 1)}${wide(all[2], 2)}</div></div>${rest(all, 3)}`; },
  // f: the first in the middle, the second at the left, the third at the right, and so on outward: it begins on the first
  // and can be pushed either way without end (the row is laid three times; at rest it steps back into its middle copy)
  f() { const all = people().slice(0, 9), left = all.filter((_, i) => i % 2 === 1).reverse(), right = all.filter((_, i) => i && i % 2 === 0), seq = [...left, all[0], ...right], one = seq.map((p) => person(p, all.indexOf(p))).join('');
    return `<div class="board-row board-mid board-loop" data-n="${seq.length}" data-first="${left.length}">${one}${one}${one}</div><div class="board-nav">${pad(-1)}${liq(seq.length)}${pad(1)}</div>`; },
  // d: one person at a time, large, in the middle; the next ones look in from the sides; arrows and dots under the row
  d() { const all = people().slice(0, 8); return `<div class="board-row board-mid">${all.map(person).join('')}${yours(all.length + 1)}</div><div class="board-nav">${pad(-1)}${liq(all.length + 1)}${pad(1)}</div>`; },
  // e: a row of smaller cards, several in view, pushed along with the arrows
  e() { const all = people().slice(0, 10); return `<div class="board-row board-many">${all.map(person).join('')}${yours(all.length + 1)}</div><div class="board-nav"><div class="board-pads">${pad(-1)}${pad(1)}</div></div>`; },
  // h: e as it was before it became a flight of steps (kept as a layout of its own: the owner does not want a variant replaced by its next version)
  h() { plainRank = true; const out = body.e(); plainRank = false; return out; },
  // c: the list of the round of 5 Dec: narrow, a screen high. Each row: the place, the mark and the name; what they built; the points
  c() { const all = people().slice(0, 8);
    const row = (p, i) => `<li class="rise" style="--d:${i * 30}ms">${wrap(p, `cbox board-pr${i < 3 ? ` board-p${i + 1}` : ''}`, `<span class="board-place">${i + 1}</span>${face(p.name)}<h3>${esc(p.name)}</h3><span class="board-made">${esc(made(p).join(', '))}</span><span class="board-pts"><b>${fmt(points(p))}</b> pt</span>`)}</li>`;
    return `<ol class="board-ranks">${all.map(row).join('')}<li class="rise"><a class="cbox board-pr board-yours" href="#build"><span class="board-place">${all.length + 1}</span><i class="board-face board-plus" aria-hidden="true"></i><h3>you?</h3><span class="board-made">Take a mission and your name stands here.</span><span class="board-pts"><b>0</b> pt</span></a></li></ol>`; },
  // g: after e, the row of smaller cards with their faces, and it goes by itself: slowly to the left, without end (the row is
  // laid twice); it waits while a pointer is over it or a finger on it, and can be pushed by hand
  g() { const all = people().slice(0, 12), one = all.map(person).join(''); return `<div class="board-row board-many board-auto" data-n="${all.length}">${one}${one}</div><div class="board-nav"><div class="board-pads">${pad(-1)}${pad(1)}</div></div>`; },
  // a: a table. The columns stand in a quiet line of words; each row is a container; the commits are bars on one axis
  a() { const all = people().slice(0, 10), max = all[0].n, bare = !all.some((p) => p.areas);
    const row = (p, i) => `<li class="rise" style="--d:${i * 30}ms">${wrap(p, `cbox board-tr board-tr${Math.min(i, 3) > 2 ? 2 : i ? 1 : 0}`, `${face(p.name)}<h3>${esc(p.name)}</h3>${chips(p) || '<span></span>'}<b class="board-num">${fmt(p.n)}</b><span class="board-col" aria-hidden="true"><i style="--s:${(p.n / max).toFixed(4)}"></i></span>`)}</li>`;
    return `<div class="board-table${bare ? ' board-bare' : ''}"><div class="board-cols rise" aria-hidden="true"><span>name</span><span>built</span><span>commits</span></div><ol class="board-lines">${all.map(row).join('')}</ol></div><div class="board-end rise">${you('board-open')}</div>`; },
  // b: one list; each row is its own bar
  b() { const all = people().slice(0, 10), max = all[0].n, sum = people().reduce((s, p) => s + p.n, 0);
    const row = (p, i) => `<li class="rise" style="--d:${i * 30}ms">${wrap(p, `cbox board-line${i ? '' : ' board-first'}`, `<i class="board-fill" style="--s:${(p.n / max).toFixed(4)}" aria-hidden="true"></i>${face(p.name)}<h3>${esc(p.name)}</h3>${chips(p)}${since(p)}<span class="board-share">${Math.max(1, Math.round((100 * p.n) / sum))} % of all commits</span>${fig(p)}`)}</li>`;
    return `<ol class="board-lines">${all.map(row).join('')}</ol><div class="board-end rise">${you('board-line')}</div>`; },
};
const HEAD = `<header class="board-say rise"><h2 class="board-h">Top contributors.</h2><p class="body">Everyone who builds a part of Violet earns points for it.</p>
  <div class="board-mode"><button type="button" class="chip board-demo"></button><span class="board-note">an example of how it could look</span></div><div class="layouts" data-layouts="board"></div><div class="layouts" data-layouts="pboard" data-label="phone"></div><div class="layouts named" data-layouts="boardname" data-label="title"></div><div class="layouts" data-layouts="heading" data-label="heading"></div></header>`;
// the section's heading: "Built together." or "Leaderboard." (round 63: the owner wants to see both)
registerLayouts('boardname', ['built', 'leaderboard']); let nameV = 'built';
// on a phone the section has its own choice among its layouts, f first (round 58; the owner: "for mobile, layout F is probably the best")
registerLayouts('pboard', ['f', 'e', 'h', 'd']);

export default {
  id: 'board',
  layouts: ['p', 'q', 'r', 'e', 'f', 'h', 'd'],
  mount(el, ctx) {
    // grain over the portraits, as film has it (one tile of specks, made once): so they are not flat
    { const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), a = im.data;
      for (let i = 0; i < a.length; i += 4) { const g = (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2, v = Math.max(0, Math.min(255, 128 + g * 150)); a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; } c.putImageData(im, 0, 0); el.style.setProperty('--pgrain', `url(${cv.toDataURL('image/png')})`); }
    let cur = 'a'; el.dataset.card = 'e'; el.dataset.faces = 'photos'; el.dataset.lead = 'title'; ctx.onLook((L) => { document.documentElement.dataset.heading = L.layouts.heading || '1'; });
    const wire = () => { const row = $('.board-row', el); if (!row) return; const cards = [...row.children], dots = [...el.querySelectorAll('.board-dots i')], pads = [...el.querySelectorAll('.paddle')], mid = row.classList.contains('board-mid'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, pill = $('.board-liq', el), loopN = row.classList.contains('board-loop') ? +row.dataset.n : 0; let on = -1, setLiq = null;
      const mark = () => { const m = row.scrollLeft + (mid ? row.clientWidth / 2 : cards[0].offsetWidth / 2 + parseFloat(getComputedStyle(row).paddingLeft)); let best = 0, d = 1e9; cards.forEach((c, i) => { const x = Math.abs(c.offsetLeft + c.offsetWidth / 2 - m); if (x < d) { d = x; best = i; } }); if (best !== on) { on = best; cards.forEach((c, j) => c.classList.toggle('on', j === best)); dots.forEach((x, j) => x.classList.toggle('on', j === best)); if (setLiq) setLiq(loopN ? best % loopN : best); } const loop = row.classList.contains('board-loop'); pads[0].disabled = !loop && row.scrollLeft < 4; pads[1].disabled = !loop && row.scrollLeft > row.scrollWidth - row.clientWidth - 4; };
      const to = (i, fast) => { const c = cards[Math.max(0, Math.min(cards.length - 1, i))]; row.scrollTo({ left: mid ? c.offsetLeft + c.offsetWidth / 2 - row.clientWidth / 2 : c.offsetLeft - parseFloat(getComputedStyle(row).paddingLeft), behavior: calm || fast ? 'auto' : 'smooth' }); };
      // the pill under the cards: its mark stands on the person shown, and can be slid along to go through them
      if (pill) { const keys = [...pill.querySelectorAll('button')], go = (i, fast) => to(loopN ? loopN + i : i, fast); setLiq = liquid(pill, (i, drag) => go(i, drag)); keys.forEach((b, i) => b.addEventListener('click', () => go(i))); }
      if (row.classList.contains('board-auto') && !calm) { const n = +row.dataset.n, span = () => cards[n].offsetLeft - cards[0].offsetLeft; let pos = 0, hold = 0, seen = false, last = 0; const stop = (ms) => { hold = performance.now() + ms; };
        for (const ev of ['pointerdown', 'wheel', 'touchstart', 'keydown']) row.addEventListener(ev, () => stop(2600), { passive: true });
        row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') stop(1e9); }); row.addEventListener('pointerleave', () => stop(500)); pads.forEach((b) => b.addEventListener('click', () => stop(2600)));
        new IntersectionObserver((es) => { seen = es[0].isIntersecting; }).observe(row);
        const step = (now) => { if (!row.isConnected) return; requestAnimationFrame(step); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!seen) return; if (now < hold) { pos = row.scrollLeft; return; } const w = span(); pos += dt * 36; if (w > 0 && pos >= w) pos -= w; row.scrollLeft = pos; };
        requestAnimationFrame(step); }
      // the endless row: it begins on the first of its middle copy; whenever it has come to rest in another copy it is set back by one copy's width
      if (row.classList.contains('board-loop')) { const n = +row.dataset.n, first = +row.dataset.first, span = () => cards[n].offsetLeft - cards[0].offsetLeft, home = () => { const c = cards[n + first]; row.scrollLeft = c.offsetLeft + c.offsetWidth / 2 - row.clientWidth / 2; }; let timer = 0;
        requestAnimationFrame(() => { row.style.scrollSnapType = 'none'; home(); row.style.scrollSnapType = ''; mark(); });
        row.addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(() => { if (on < 0) return; const copy = Math.floor(on / n); if (copy !== 1) { row.style.scrollSnapType = 'none'; row.style.scrollBehavior = 'auto'; row.scrollLeft += (1 - copy) * span(); row.style.scrollSnapType = ''; row.style.scrollBehavior = ''; mark(); } }, 140); }, { passive: true }); }
      row.addEventListener('scroll', mark, { passive: true }); new ResizeObserver(mark).observe(row); mark(); pads.forEach((b) => b.addEventListener('click', () => to(on + +b.dataset.d * (mid ? 1 : 2)))); if (mid) cards.forEach((c, i) => c.addEventListener('click', (e) => { if (i !== on) { e.preventDefault(); to(i); } })); };
    const fill = () => { const box = $('.board-body', el); if (!box) return; box.innerHTML = (body[cur] || body.a)(); wire(); $('.board-demo', el).textContent = demo ? 'as it is today' : 'as it could look'; $('.board-note', el).hidden = !demo; rise(el); };
    let desk = 'e', ph = 'f', shownV = '';
    const render = (v) => { cur = body[v] ? v : 'a'; el.innerHTML = `<div class="board-${'defghpqr'.includes(cur) ? 'x' + (cur === 'f' ? 'd' : 'ghpqr'.includes(cur) ? 'e' : cur) : cur}">${'defghpqr'.includes(cur) ? HEAD.replace('Top contributors.', nameV === 'leaderboard' ? 'Leaderboard.' : 'Built together.').replace('<p class="body">Everyone who builds a part of Violet earns points for it.</p>', '') : HEAD}<div class="board-body"></div></div>`; fill();
      facesReady.then(() => { if (FACES.length && el.isConnected && !el.dataset.faced) { el.dataset.faced = '1'; fill(); } });
      $('.board-demo', el).addEventListener('click', () => { demo = !demo; fill(); if (!demo) ask().then(() => { if (!demo) fill(); }); }); };
    const show = () => { const v = innerWidth < 821 && document.documentElement.dataset.narrow !== 'before' ? ph : desk; el.dataset.v = v; if (v === shownV) return false; shownV = v; render(v); return true; };
    ctx.onLayout((v) => { desk = v; show(); });
    ctx.onLook((L) => { ph = L.layouts.pboard || 'f'; const n = L.layouts.boardname || 'built'; if (n !== nameV) { nameV = n; shownV = ''; } if (show()) { layoutKeys(el); rise(el); } });
    // "be on it" goes to the open parts
    // a look whose accent is its ink (the lilac one): the leader's bar is then drawn in the ground's colour
    ctx.onLook(() => { el.toggleAttribute('data-mono', css('--accent', el) === css('--ink', el)); });
    el.addEventListener('click', (e) => { const a = e.target.closest('a[href="#build"]'), to = document.getElementById('build'); if (!a || !to) return; e.preventDefault(); to.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
  },
};
