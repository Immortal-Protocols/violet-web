// The leaderboard: the people who built it, in the order of their commits. It stands right under "We need you.".
// Praise by position and size, never by prizes: who has written the most stands first and largest; the commits are a
// figure and a fine bar; what somebody built are chips; the last place is open: "you?", with a key to the open parts.
// The names come from GitHub (the same question source.js asks, kept under the same key for the visit, so it is asked
// once). Today two people have written it, so, as in the section above, an example of how it could look is the default
// (made-up names, and a plain note says so) and a quiet key switches to how it is today. Nobody's photograph is shown:
// each has a mark of dots made from their name.
// Layouts:
//   a  podium   the first three in a soft card each, standing on one line, the first widest and tallest; the others as
//               a compact list under them
//   b  list     one ranked list of soft rows; each row is its own bar (filled as far as its commits reach, measured on
//               the first), the first row large
//   c  wall     the first three written large; under them everybody else as a pill, its size by the commits
import './board.css';
import { $, rise } from '../kit.js';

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

// how it could look when many build it: made up, and said so beside it. name, commits, what they built, first commit, weeks in a row
// (the first three are the three of the globe above)
const EX = [['emre.k', 212, ['kernel', 'radio'], 'mar 2026', 31], ['maya-r', 148, ['agent', 'apps'], 'apr 2026', 22], ['anika.s', 97, ['security'], 'may 2026', 17], ['tobi-w', 74, ['apps'], 'may 2026', 12],
  ['lucia.m', 61, ['hardware'], 'jun 2026', 9], ['kenji-o', 48, ['radio'], 'jun 2026', 11], ['sam.ade', 39, ['apps', 'agent'], 'jul 2026', 6], ['ines-p', 31, ['kernel'], 'aug 2026', 8], ['hao.l', 26, ['security'], 'aug 2026', 4], ['nora-v', 19, ['apps'], 'sep 2026', 5],
  ['dmitri.z', 14], ['priya-n', 12], ['olu.b', 11], ['jonas-h', 9], ['mei.t', 8], ['rafa-c', 7], ['zoe.k', 6], ['amir-f', 5], ['lena.w', 4], ['theo-b', 4], ['yuki.s', 3], ['carl-o', 3], ['ada.n', 2], ['finn-r', 2], ['ivo.d', 1], ['suri-m', 1]];
let demo = true;
const people = () => (demo ? EX.map(([name, n, areas, first, weeks]) => ({ name, n, areas, first, weeks })) : REAL.map(([name, n]) => ({ name, n, url: 'https://github.com/' + encodeURIComponent(name) })));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), fmt = (n) => Math.round(n).toLocaleString('en-US'), commits = (n) => (n === 1 ? 'commit' : 'commits');
// a mark of dots from a name (five by five, the same left and right), in a soft circle: in place of a photograph
function face(name) {
  let h = 2166136261; for (const c of name) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0; let dots = '';
  const dot = (x, y) => `<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.34"/>`;
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if ((h >> (y * 3 + x)) & 1 || (x === 2 && y === 2)) { dots += dot(x, y); if (x < 2) dots += dot(4 - x, y); }
  return `<i class="board-face" aria-hidden="true"><svg viewBox="0 0 5 5">${dots}</svg></i>`;
}
const chips = (p) => (p.areas ? `<span class="board-chips">${p.areas.map((a) => `<span class="chip">${a}</span>`).join('')}</span>` : '');
const since = (p) => (p.first ? `<span class="board-since">first commit ${p.first} · ${p.weeks} weeks in a row</span>` : '');
// a fine bar: how far the commits reach, measured on the first
const bar = (p, max) => `<span class="board-bar" aria-hidden="true"><i style="--s:${(p.n / max).toFixed(4)}"></i></span>`;
const fig = (p) => `<span class="board-fig"><b>${fmt(p.n)}</b> ${commits(p.n)}</span>`;
// a place that is somebody's: a link to their GitHub profile when they are real
const wrap = (p, cls, inner, style = '') => (p.url ? `<a class="${cls}" href="${p.url}" rel="noopener"${style}>${inner}</a>` : `<div class="${cls}"${style}>${inner}</div>`);
// the open place at the end
const you = (cls) => `<a class="cbox board-you ${cls}" href="#build"><i class="board-face board-plus" aria-hidden="true"></i><b>you?</b><span class="board-ask">Take one of the open parts and your name stands here.</span><span class="key hot small">be on it</span></a>`;

const body = {
  // a: the podium, and the others as a compact list
  a() { const all = people(), max = all[0].n, top = all.slice(0, 3), rest = all.slice(3, 10), open = top.length < 3;
    const card = (p, i) => `<li class="rise" style="--d:${i * 60}ms">${wrap(p, `cbox board-card board-p${i}`, `<span class="board-head">${face(p.name)}${chips(p)}</span><h3>${esc(p.name)}</h3>${fig(p)}${bar(p, max)}${since(p)}`)}</li>`;
    const row = (p, i) => `<li class="rise" style="--d:${i * 30}ms">${wrap(p, 'cbox board-row', `${face(p.name)}<h3>${esc(p.name)}</h3>${chips(p)}${bar(p, max)}${fig(p)}`)}</li>`;
    return `<ol class="board-podium" data-n="${top.length + (open ? 1 : 0)}">${top.map(card).join('')}${open ? `<li class="rise" style="--d:${top.length * 60}ms">${you(`board-card board-p${top.length}`)}</li>` : ''}</ol>`
      + (rest.length ? `<ol class="board-list">${rest.map(row).join('')}</ol>` : '') + (open ? '' : `<div class="board-end rise">${you('board-row')}</div>`); },
  // b: one list; each row is its own bar
  b() { const all = people().slice(0, 10), max = all[0].n, sum = people().reduce((s, p) => s + p.n, 0);
    const row = (p, i) => `<li class="rise" style="--d:${i * 30}ms">${wrap(p, `cbox board-line${i ? '' : ' board-first'}`, `<i class="board-fill" style="--s:${(p.n / max).toFixed(4)}" aria-hidden="true"></i>${face(p.name)}<h3>${esc(p.name)}</h3>${chips(p)}${since(p)}<span class="board-share">${Math.max(1, Math.round((100 * p.n) / sum))} % of all commits</span>${fig(p)}`)}</li>`;
    return `<ol class="board-lines">${all.map(row).join('')}</ol><div class="board-end rise">${you('board-line')}</div>`; },
  // c: the first three written large, everybody else a pill sized by their commits
  c() { const all = people(), top = all.slice(0, 3), rest = all.slice(3), size = (n) => (n >= 40 ? 3 : n >= 15 ? 2 : n >= 5 ? 1 : 0);
    const big = (p, i) => `<li class="rise" style="--d:${i * 60}ms">${wrap(p, `board-big board-b${i}`, `<h3>${esc(p.name)}</h3><span class="board-under">${fig(p)}${p.first ? `<span class="board-since">since ${p.first}</span>` : ''}${chips(p)}</span>`)}</li>`;
    const pill = (p) => `<li>${wrap(p, `board-pill board-s${size(p.n)}`, `${esc(p.name)}<i>${fmt(p.n)}</i>`)}</li>`;
    return `<ol class="board-bigs">${top.map(big).join('')}</ol><ul class="board-wall rise">${rest.map(pill).join('')}<li><a class="board-pill board-s${rest.length ? 2 : 3} board-open" href="#build">you?<i>be on it</i></a></li></ul>`; },
};
const HEAD = `<header class="board-say rise"><h2 class="board-h">The people who built it.</h2><p class="body">Everyone who has written a part of Violet, in the order of their commits.</p>
  <div class="board-mode"><button type="button" class="chip board-demo"></button><span class="board-note">an example of how it could look</span></div><div class="layouts" data-layouts="board"></div></header>`;

export default {
  id: 'board',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    let cur = 'a';
    const fill = () => { const box = $('.board-body', el); if (!box) return; box.innerHTML = (body[cur] || body.a)(); $('.board-demo', el).textContent = demo ? 'as it is today' : 'as it could look'; $('.board-note', el).hidden = !demo; rise(el); };
    ctx.onLayout((v) => { cur = body[v] ? v : 'a'; el.innerHTML = `<div class="board-${cur}">${HEAD}<div class="board-body"></div></div>`; fill();
      $('.board-demo', el).addEventListener('click', () => { demo = !demo; fill(); if (!demo) ask().then(() => { if (!demo) fill(); }); }); });
    // "be on it" goes to the open parts
    el.addEventListener('click', (e) => { const a = e.target.closest('a[href="#build"]'), to = document.getElementById('build'); if (!a || !to) return; e.preventDefault(); to.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
  },
};
