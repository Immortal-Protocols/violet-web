// Round 82, direction one (look › the website › kit): the truffle slide-through kept, and around it parts in the language of the owner's
// three pictures of 6 Dec:
//   a statement    after analogue.co/pocket: a centred headline, a pictogram in blocks (the Mac, its cable, the phone), a large grey paragraph
//   security       the same language in three columns: pictogram, name in black, sentence in grey
//   missions       after the first truffle page ("Complete a mission."): centred headline and sentence, three columns (Apps, OS, Security)
//                  of soft cards: block picture, name, the points large and light, a start key; the first of a column in the accent
//   built together the same card for a builder: a block mark made of the name, the name, the points large and light, what they built
// with small monospace labels over hairlines (the grid of it). The parts stand inside #v2, so the swipe-through, the questions and the
// header of the truffle identity stay as they are; the truffle identity's own tables for security and missions are put away.
import './v4.css';
import { BUILD, MISSIONS, CAN, MATH } from './content.js';
import { $, $$, css, still, REPO } from './kit.js';
import { onLook, registerLayouts, layoutKeys } from './look.js';
import { swipe } from './swipe.js';
import { drawRows, frames, fps, moves } from './pixels.js';
import { paint } from './v3.js';
import { boardData } from './sections/board.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US'), plain = (s) => s.replace(/<[^>]+>/g, '');
// pictograms in blocks, drawn for this page (rows of '#' and '.'; a block is as large as the canvas says)
const ROWS = {
  mac: ['......................', '......................', '......................', '......................', '..##################..', '..##################..', '..##..............##..', '..##..............##..', '..##..............##..', '..##..............##..', '..##..............##..', '..##..............##..', '..##..............##..', '..##################..', '..##################..', '######################', '######################', '.####################.'],
  phone: ['.########.', '##########', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##########', '####..####', '##########', '.########.'],
  chip: ['...#..#..#..#...', '...#..#..#..#...', '..############..', '###..........###', '..#..........#..', '..#..######..#..', '###..######..###', '..#..######..#..', '..#..######..#..', '###..######..###', '..#..######..#..', '..#..........#..', '###..........###', '..############..', '...#..#..#..#...', '...#..#..#..#...'],
  proof: ['################', '################', '##............##', '##............##', '##.........##.##', '##........##..##', '##.......##...##', '##.##...##....##', '##..##.##.....##', '##...###......##', '##....#.......##', '##............##', '##............##', '################', '################', '................'],
  shield: ['................', '.######..######.', '.##############.', '.##############.', '.##########.###.', '.#########.####.', '.###.####.#####.', '.####.##.######.', '..####..######..', '..############..', '...##########...', '...##########...', '....########....', '.....######.....', '......####......', '.......##.......'],
};
function pic(cv) { const rows = ROWS[cv.dataset.rows], p = Math.round(parseFloat(css('--kpx', cv))) || +cv.dataset.p, d = Math.min(2, devicePixelRatio || 1), w = rows[0].length * p, h = rows.length * p; cv.style.width = `${w}px`; cv.style.height = `${h}px`; cv.width = w * d; cv.height = h * d;
  const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = css('--kp', cv) || css('--vi', cv) || '#0a0a0a'; drawRows(c, rows, 0, 0, h * d, 'block'); }
// a builder's mark: five by five blocks, mirrored, made of the name (the same name gives the same mark)
function mark(name) { let h = 2166136261; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; const rows = [];
  for (let j = 0; j < 5; j++) { let half = ''; for (let i = 0; i < 3; i++) { half += (h >>> (j * 3 + i)) & 1 ? '#' : '.'; } rows.push(half + half[1] + half[0]); } if (!rows.join('').includes('#')) rows[2] = '#####'; return rows; }
function markUp(cv) { const rows = mark(cv.dataset.mark), s = +cv.dataset.s, d = Math.min(2, devicePixelRatio || 1); cv.style.width = cv.style.height = `${s}px`; cv.width = cv.height = s * d; const c = cv.getContext('2d'); c.clearRect(0, 0, s * d, s * d); c.fillStyle = css('--vi', cv) || '#0a0a0a'; drawRows(c, rows, 0, 0, s * d, 'block'); }

// a mission's picture stands on its fullest frame (some begin as a single block), and plays once under the pointer
const fullest = (name) => { const f = frames(name); if (!f) return 0; let best = 0, most = -1; f.forEach((rows, i) => { const n = rows.join('').split('#').length; if (n > most) { most = n; best = i; } }); return best; };
const playing = new WeakMap();
function play(cv) { const f = frames(cv.dataset.px); if (still || !moves() || !f || f.length < 2) return; clearTimeout(playing.get(cv)); let i = 0; const step = () => { if (!cv.isConnected) return; if (i < f.length) { paint(cv, i++); playing.set(cv, setTimeout(step, 1000 / fps(cv.dataset.px))); } else paint(cv, fullest(cv.dataset.px)); }; step(); }
const PICS = ['chip', 'proof', 'shield'];
registerLayouts('ksec', ['a', 'b', 'c']);
// the demo's own step pills on the first site and on this identity (the owner: "an option there where the pills are arced … and all these
// different pill designs … I also want to be able to control for the old variant"): whether they stand on an arc, their look, size and type
registerLayouts('sarc', ['off', 'out', 'in']); registerLayouts('splook', ['glass', 'solid', 'line', 'block']); registerLayouts('spsize', ['m', 's', 'l', 'xl']); registerLayouts('spfont', ['sans', 'mono']);
onLook((L) => { const d = document.documentElement.dataset; for (const k of ['sarc', 'splook', 'spsize', 'spfont']) d[k] = L.layouts[k]; });

export function mountV4(root) {
  const at = root && $('#v-missions', root); if (!at) return;
  const lead = boardData.EX.slice(0, 6).map(([name, n]) => ({ name, pts: n * 25, made: (boardData.MADE[name] || []).join(', ') }));
  // the statement stands before the swipe-through, the rest after it
  $('#v-demo', root).insertAdjacentHTML('beforebegin', `
    <section class="k-part k-say" id="k-say" aria-label="What Violet is">
      <h2 class="k-h">${CAN.head}</h2>
      <div class="k-pic" aria-hidden="true"><canvas data-rows="mac" data-p="6"></canvas><i class="k-cable"></i><canvas data-rows="phone" data-p="6"></canvas></div>
      <p class="k-g">${CAN.body} ${CAN.cards[0].text}</p>
    </section>`);
  // security: the statement's language again (headline, pictograms, grey sentence), then a slide-through of its three parts. Three ways
  // to set that (ksec): a  wide cards with a large pictogram, the words under the row · b  three narrower cards in view, the words in the
  // card · c  wide black cards, the words large at the left in the card, the pictogram at the right
  at.insertAdjacentHTML('afterend', `
    <section class="k-part k-say k-math" id="k-math" aria-label="Security">
      <h2 class="k-h">${MATH.head}</h2>
      <div class="k-pic three" aria-hidden="true">${PICS.map((n) => `<canvas data-rows="${n}" data-p="5"></canvas>`).join('<i class="k-cable"></i>')}</div>
      <p class="k-g">${MATH.body}</p>
    </section>
    <section class="v-swipe k-sec" id="k-sec" data-layout="ksec" aria-label="How it is secured"></section>
    <div class="k-keys"><div class="layouts" data-layouts="ksec" data-label="security"></div></div>
    <section class="k-part k-missions" id="k-missions" aria-label="Missions">
      <h2 class="k-h">${BUILD.head}</h2>
      <p class="k-g small">${BUILD.body}</p>
      <div class="k-cols">${MISSIONS.map((k) => `<div class="k-col"><h3>${k.kind}</h3>${[...k.items].sort((a, b) => b.pts - a.pts).slice(0, 3).map((m, i) => `<a class="k-card${i ? '' : ' first'}" href="${REPO}" rel="noopener"><span class="k-ic"><canvas data-px="${m.dots}" data-s="48" aria-hidden="true"></canvas></span><span class="k-tx"><strong>${m.name}</strong><span class="k-pt">${fmt(m.pts)}<i>pt</i></span></span><span class="v-key">start</span></a>`).join('')}</div>`).join('')}</div>
      <div class="k-foot"><a class="v-key quiet" href="/missions/">all missions</a><p class="k-note">The points and five of the missions are an example of how it could look.</p></div>
    </section>
    <section class="k-part k-together" id="k-together" aria-label="Built together">
      <h2 class="k-h">Built together.</h2>
      <p class="k-g small">Everyone who builds a part of Violet earns points for it.</p>
      <ol class="k-grid">${lead.map((p, i) => `<li class="k-card k-who${i ? '' : ' first'}"><span class="k-ic"><canvas data-mark="${p.name}" data-s="45" aria-hidden="true"></canvas></span><span class="k-tx"><strong>${p.name}</strong><span class="k-pt">${fmt(p.pts)}<i>pt</i></span></span><span class="k-made">${plain(p.made)}</span></li>`).join('')}</ol>
      <div class="k-foot"><a class="v-key quiet" href="/missions/">the leaderboard</a><p class="k-note">The names and their points are an example of how it could look.</p></div>
    </section>`);
  swipe($('#k-sec', root), MATH.cards.map((c, i) => ({ name: c.name, h: c.name, p: c.text, pic: PICS[i] })), { len: () => 7, progress: true,
    card: (c) => `<canvas class="k-big" data-rows="${c.pic}" aria-hidden="true"></canvas><div class="k-in"><h3>${c.h}</h3><p>${c.p}</p></div>` });
  layoutKeys(root);

  const pics = $$('canvas[data-rows]', root), marks = $$('canvas[data-mark]', root), icons = $$('.k-part canvas[data-px]', root);
  const draw = () => { if (document.documentElement.dataset.web !== 'kit') return; pics.forEach(pic); marks.forEach(markUp); icons.forEach((cv) => paint(cv, fullest(cv.dataset.px))); };
  onLook(() => requestAnimationFrame(draw)); new MutationObserver(() => requestAnimationFrame(draw)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-web', 'data-icons'] }); addEventListener('resize', () => requestAnimationFrame(draw));
  // the pointer over a mission: its picture plays once
  root.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('.k-card'); if (el && !el.contains(e.relatedTarget)) { const cv = $('canvas[data-px]', el); if (cv) play(cv); } });
}
