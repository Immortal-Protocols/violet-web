// Round 81: the missions and "built together" as a part of their own (look › the website › mix, pocket). The first site stays as it is
// around it (the owner: "the first section not changed, but just a new section for missions and built together, a more visually pleasing
// design"); only its two sections for missions and the leaderboard are put away while one of these is on.
//   mix     in the look's own colours and corners: one large two-tone sentence, the three kinds as soft cards with their block picture,
//           every mission a tile (picture, points, name, sentence, start), the builders as rows with their points counted out in blocks
//   pocket  the same parts in the language of analogue.co/pocket: black, centred, heavier and tighter type in two tones, the pictures as
//           pictograms without a box, hairlines in place of cards
import './v3.css';
import { BUILD, MISSIONS } from './content.js';
import { $, $$, css, still, REPO } from './kit.js';
import { onLook } from './look.js';
import { iconStyle, drawRows, frame, frames, fps, moves } from './pixels.js';
import { boardData } from './sections/board.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US'), plain = (s) => s.replace(/<[^>]+>/g, '');
const KINDS = MISSIONS.map((k) => ({ kind: k.kind, n: k.items.length, top: Math.max(...k.items.map((m) => m.pts)), dots: [...k.items].sort((a, b) => b.pts - a.pts)[0].dots }));
const ALL = MISSIONS.flatMap((k) => k.items.map((m) => ({ ...m, kind: k.kind })));
const BLOCK = 250;   // points a block of a builder's bar stands for

// a block picture on its canvas: as large as the canvas is set to be (a whole number of pixels a cell), in the ink of its place
export function paint(cv, i = 0) { const px = +cv.dataset.s, st = iconStyle(), d = Math.min(2, devicePixelRatio || 1); cv.style.width = cv.style.height = `${px}px`; if (cv.width !== px * d) cv.width = cv.height = px * d;
  const c = cv.getContext('2d'); c.clearRect(0, 0, px * d, px * d); c.fillStyle = css('--ti', cv) || css('--ink', cv); drawRows(c, frame(cv.dataset.px, i, st), 0, 0, px * d, st); }
const playing = new WeakMap();
export function play(cv) { const f = frames(cv.dataset.px); if (still || !moves() || !f || f.length < 2) return; clearTimeout(playing.get(cv)); let i = 1; const step = () => { if (!cv.isConnected) return; if (i < f.length) { paint(cv, i++); playing.set(cv, setTimeout(step, 1000 / fps(cv.dataset.px))); } else paint(cv, 0); }; step(); }

export function mountV3(root) {
  if (!root) return;
  const lead = boardData.EX.slice(0, 6).map(([name, n]) => ({ name, pts: n * 25, made: (boardData.MADE[name] || []).join(', ') }));
  root.innerHTML = `
    <section class="t-part" id="t-missions" aria-label="Missions">
      <p class="t-label">missions</p>
      <h2 class="t-say">${BUILD.head} <span>${plain(BUILD.body)}</span></h2>
      <div class="t-kinds" role="group" aria-label="The kinds of missions">${KINDS.map((k) => `<button type="button" class="t-kind" data-kind="${k.kind}" aria-pressed="false"><canvas data-px="${k.dots}" data-s="64" aria-hidden="true"></canvas><span><strong>${k.kind}</strong><em>${k.n} missions, up to ${fmt(k.top)} pt</em></span></button>`).join('')}</div>
      <div class="t-grid">${ALL.map((m) => `<a class="t-tile" href="${REPO}" rel="noopener" data-kind="${m.kind}"><span class="t-ic"><canvas data-px="${m.dots}" data-s="80" aria-hidden="true"></canvas></span><span class="t-pt">${fmt(m.pts)} pt</span><strong>${m.name}</strong><span class="t-tx">${m.text}</span><span class="t-go">start</span></a>`).join('')}</div>
      <div class="t-foot"><p class="t-note">The points and five of the missions are an example of how it could look.</p><a class="t-key" href="/missions/">all ${ALL.length} missions</a></div>
    </section>
    <section class="t-part" id="t-together" aria-label="Built together">
      <p class="t-label">leaderboard</p>
      <h2 class="t-say">Built together. <span>Everyone who builds a part of Violet earns points for it.</span></h2>
      <ol class="t-lead">${lead.map((p, i) => `<li><span class="t-n">${i + 1}</span><strong>${p.name}</strong><span class="t-made">${p.made}</span><i class="t-bar" style="--n:${Math.round(p.pts / BLOCK)}" aria-hidden="true"></i><span class="t-pt">${fmt(p.pts)} pt</span></li>`).join('')}</ol>
      <p class="t-note">The names and their points are an example of how it could look. A block is ${BLOCK} points.</p>
    </section>`;

  const pics = $$('canvas[data-px]', root), draw = () => pics.forEach((cv) => paint(cv));
  onLook(() => requestAnimationFrame(draw)); new MutationObserver(() => requestAnimationFrame(draw)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-web', 'data-icons'] });
  // the pointer over a tile or a kind: its picture plays once
  root.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('.t-tile, .t-kind'); if (el && !el.contains(e.relatedTarget)) { const cv = $('canvas[data-px]', el); if (cv) play(cv); } });
  // a kind chosen: the missions of the other kinds stand back (nothing moves); the same kind again shows all
  const kinds = $$('.t-kind', root), tiles = $$('.t-tile', root); let chosen = '';
  kinds.forEach((b) => b.addEventListener('click', () => { chosen = chosen === b.dataset.kind ? '' : b.dataset.kind; kinds.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.kind === chosen))); root.classList.toggle('picked', !!chosen); tiles.forEach((t) => t.classList.toggle('off', !!chosen && t.dataset.kind !== chosen)); requestAnimationFrame(draw); }));
  // the builders' blocks are counted out when the list comes into view, once
  const list = $('.t-lead', root); new IntersectionObserver(([e], io) => { if (e.isIntersecting) { list.classList.add('in'); io.disconnect(); } }, { threshold: 0.35 }).observe(list);
}
