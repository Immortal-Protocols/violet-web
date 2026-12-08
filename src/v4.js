// The kit identity (look › the website › kit; rounds 82 to 85): the truffle slide-through kept, and around it parts in one language, the
// one of the statement the owner called good ("Build your own apps, and have them on your phone in minutes."): a centred headline, a
// large grey sentence, and under it something to push through or a set of soft cards.
//   the statement   headline, a pictogram in blocks (the Mac, its cable, the phone), grey sentence
//   security        headline and sentence, then a slide-through of its three parts with the handset seen through standing in it: it stays
//                   where it is while the cards go by, and turns to what each is about (the whole handset, the chip, what the Shield
//                   watches). Round 85: the pictograms that stood here (a chip, a tick, a shield) are gone; the owner had asked for the
//                   x-ray, not for icons. Three ways to set it (ksec)
//   the rest        one slide-through of five wide cards (round 87): the kernel and its two numbers, where it runs (the handset seen
//                   through), the Mac companion app, the reverse tether, community compute. The back's editor is not on this page
//   the order       the first site's own, moved between the builders and security while this identity is on
// Round 87, the owner's order: the demo, missions, builders, the order, security, the rest, the questions.
//   missions        three columns of soft cards (a) · a slide-through of the three kinds, each kind's missions as rows (b) · every mission
//                   a card of its own in one row to push through (c)   (kmis)
//   built together  six cards (a) · the builders in one row to push through (b) · a list (c)   (ktog)
// The parts stand inside #v2, so the first slide-through, the questions and the header of the truffle identity stay as they are; that
// identity's own tables for security and missions are put away. Also here: the settings for the demo's own step pills (sarc, sp…).
import './v4.css';
import { BUILD, MISSIONS, CAN } from './content.js';
import { $, $$, css, still, smooth, lerp, clamp, REPO } from './kit.js';
import { onLook, registerLayouts, layoutKeys, MODES } from './look.js';
import { swipe } from './swipe.js';
import { drawRows, frames, fps, moves } from './pixels.js';
import { paint } from './v3.js';
import { boardData } from './sections/board.js';
import { handset } from './handset.js';
import { SOC } from './inside.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US'), plain = (s) => s.replace(/<[^>]+>/g, '');
// the statement's pictogram in blocks (rows of '#' and '.'; a block is as large as the canvas says)
const ROWS = {
  mac: ['......................', '......................', '......................', '......................', '..##################..', '..##################..', '..##..............##..', '..##..............##..', '..##..............##..', '..##..............##..', '..##..............##..', '..##..............##..', '..##..............##..', '..##################..', '..##################..', '######################', '######################', '.####################.'],
  phone: ['.########.', '##########', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##......##', '##########', '####..####', '##########', '.########.'],
};
function pic(cv) { const rows = ROWS[cv.dataset.rows], p = +cv.dataset.p, d = Math.min(2, devicePixelRatio || 1), w = rows[0].length * p, h = rows.length * p; cv.style.width = `${w}px`; cv.style.height = `${h}px`; cv.width = w * d; cv.height = h * d;
  const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = css('--vi', cv) || '#0a0a0a'; drawRows(c, rows, 0, 0, h * d, 'block'); }
// a builder's mark: five by five blocks, mirrored, made of the name (the same name gives the same mark)
function mark(name) { let h = 2166136261; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; const rows = [];
  for (let j = 0; j < 5; j++) { let half = ''; for (let i = 0; i < 3; i++) { half += (h >>> (j * 3 + i)) & 1 ? '#' : '.'; } rows.push(half + half[1] + half[0]); } if (!rows.join('').includes('#')) rows[2] = '#####'; return rows; }
function markUp(cv) { const s = +cv.dataset.s; if (!cv.offsetParent && cv.width) return; const rows = mark(cv.dataset.mark), d = Math.min(2, devicePixelRatio || 1); cv.style.width = cv.style.height = `${s}px`; cv.width = cv.height = s * d; const c = cv.getContext('2d'); c.clearRect(0, 0, s * d, s * d); c.fillStyle = css('--vi', cv) || '#0a0a0a'; drawRows(c, rows, 0, 0, s * d, 'block'); }

// a mission's picture stands on its fullest frame (some begin as a single block), and plays once under the pointer
const fullest = (name) => { const f = frames(name); if (!f) return 0; let best = 0, most = -1; f.forEach((rows, i) => { const n = rows.join('').split('#').length; if (n > most) { most = n; best = i; } }); return best; };
const playing = new WeakMap();
function play(cv) { const f = frames(cv.dataset.px); if (still || !moves() || !f || f.length < 2) return; clearTimeout(playing.get(cv)); let i = 0; const step = () => { if (!cv.isConnected) return; if (i < f.length) { paint(cv, i++); playing.set(cv, setTimeout(step, 1000 / fps(cv.dataset.px))); } else paint(cv, fullest(cv.dataset.px)); }; step(); }

registerLayouts('kmiss', ['d', 'a', 'b', 'c']); registerLayouts('kpeople', ['d', 'a', 'b', 'c']);
// the demo's own step pills on the first site and on this identity (the owner: "an option there where the pills are arced … and all these
// different pill designs … I also want to be able to control for the old variant"): whether they stand on an arc, their look, size and type
registerLayouts('sarc', ['off', 'out', 'in']); registerLayouts('splook', ['glass', 'solid', 'line', 'block']); registerLayouts('spsize', ['m', 's', 'l', 'xl']); registerLayouts('spfont', ['sans', 'mono']);
onLook((L) => { const d = document.documentElement.dataset; for (const k of ['sarc', 'splook', 'spsize', 'spfont']) d[k] = L.layouts[k]; });

// security's three cards: how the handset seen through stands for each (the whole of it, a band of light passing through · near the chip,
// its die lit · from the other side, with what the Shield marks)
const SEEN = [{ s: 1, ry: 0.5, rx: 0.06, band: 1, focus: 0, pulse: 0, alert: 0, cx: 0, cy: 0 }, { s: 2.15, ry: 0.16, rx: 0.02, band: 0, focus: 1, pulse: 1, alert: 0, cx: SOC.x, cy: SOC.y }, { s: 1.04, ry: -0.46, rx: 0.05, band: 0, focus: 0, pulse: 0, alert: 1, cx: 0, cy: 0 }];
const PLACE = { a: [0, 0, 0.92], b: [0, 1.5, 0.72], c: [5.4, 0, 0.9] };   // for a way of setting it: where the handset stands in the row (x, y) and how large

const mCard = (m, i, cls = '') => `<a class="k-card${cls}${i ? '' : ' first'}" href="${REPO}" rel="noopener"><span class="k-ic"><canvas data-px="${m.dots}" data-s="48" aria-hidden="true"></canvas></span><span class="k-tx"><strong>${m.name}</strong><span class="k-pt">${fmt(m.pts)}<i>pt</i></span></span><span class="v-key">start</span></a>`;
const keys = (k, name) => `<div class="k-keys"><div class="layouts" data-layouts="${k}" data-label="${name}"></div></div>`;

export function mountV4(root) {
  const at = root && $('#v-missions', root); if (!at) return;
  const lead = boardData.EX.slice(0, 6).map(([name, n]) => ({ name, pts: n * 25, made: (boardData.MADE[name] || []).join(', ') }));
  const kinds = MISSIONS.map((k) => ({ ...k, items: [...k.items].sort((a, b) => b.pts - a.pts) })), all = kinds.flatMap((k) => k.items.map((m) => ({ ...m, kind: k.kind }))).sort((a, b) => b.pts - a.pts);
  // the statement stands before the swipe-through, the rest after it
  $('#v-demo', root).insertAdjacentHTML('beforebegin', `
    <section class="k-part k-say" id="k-say" aria-label="What Violet is">
      <h2 class="k-h">${CAN.head}</h2>
      <div class="k-pic" aria-hidden="true"><canvas data-rows="mac" data-p="6"></canvas><i class="k-cable"></i><canvas data-rows="phone" data-p="6"></canvas></div>
      <p class="k-g">${CAN.body} ${CAN.cards[0].text}</p>
    </section>`);
  at.insertAdjacentHTML('afterend', `
    <section class="k-part k-missions" id="k-missions" data-layout="kmiss" aria-label="Missions">
      <h2 class="k-h">${BUILD.head}</h2>
      <p class="k-g small">${BUILD.body}</p>
      <div class="k-cols k-va">${kinds.map((k) => `<div class="k-col"><h3>${k.kind}</h3>${k.items.slice(0, 3).map((m, i) => mCard(m, i)).join('')}</div>`).join('')}</div>
      <div class="v-swipe k-swipe k-vd" aria-label="The missions, one a card"></div>
      <div class="v-swipe k-swipe k-vb" aria-label="The missions by kind"></div>
      <div class="v-swipe k-swipe narrow k-vc" aria-label="Every mission"></div>
      <div class="k-foot"><a class="v-key quiet" href="/missions/">all missions</a><p class="k-note">The points and five of the missions are an example of how it could look.</p></div>
    </section>
    ${keys('kmiss', 'missions')}
    <section class="k-part k-together" id="k-together" data-layout="kpeople" aria-label="Built together">
      <h2 class="k-h">Built together.</h2>
      <p class="k-g small">Everyone who builds a part of Violet earns points for it.</p>
      <ol class="k-grid k-va">${lead.map((p, i) => `<li class="k-card k-who${i ? '' : ' first'}"><span class="k-ic"><canvas data-mark="${p.name}" data-s="45" aria-hidden="true"></canvas></span><span class="k-tx"><strong>${p.name}</strong><span class="k-pt">${fmt(p.pts)}<i>pt</i></span></span><span class="k-made">${plain(p.made)}</span></li>`).join('')}</ol>
      <div class="v-swipe k-swipe narrow k-vd" aria-label="The builders, with their portraits"></div>
      <div class="v-swipe k-swipe narrow k-vb" aria-label="The builders"></div>
      <ol class="k-list k-vc">${lead.map((p, i) => `<li${i ? '' : ' class="first"'}><canvas data-mark="${p.name}" data-s="35" aria-hidden="true"></canvas><strong>${p.name}</strong><span>${plain(p.made)}</span><b class="k-pt">${fmt(p.pts)}<i>pt</i></b></li>`).join('')}</ol>
      <div class="k-foot"><a class="v-key quiet" href="/missions/">the leaderboard</a><p class="k-note">The names and their points are an example of how it could look.</p></div>
    </section>
    ${keys('kpeople', 'builders')}
    <div class="k-slot" id="k-order"></div>
    <div class="k-slot" id="k-kernel-slot"></div>
    <div class="k-slot" id="k-duo-slot"></div>`);
  // the first site's own order, security and "what it connects to" stand in this page's order while this identity is on (and where they
  // were otherwise): they are moved, not made again, so their pictures are the real ones
  { const moves = [['#order', '#k-order'], ['#kernel', '#k-kernel-slot'], ['#duo', '#k-duo-slot']].map(([a, b]) => { const el = $(a), slot = $(b, root), home = document.createComment(a); if (el) el.before(home); return { el, slot, home }; }).filter((m) => m.el && m.slot);
    const place = () => { const kit = document.documentElement.dataset.web === 'kit'; for (const m of moves) { if (kit && m.el.parentNode !== m.slot) m.slot.append(m.el); else if (!kit && m.el.parentNode === m.slot) m.home.after(m.el); } };
    place(); new MutationObserver(place).observe(document.documentElement, { attributes: true, attributeFilter: ['data-web'] }); }



  // ── missions and builders to push through
  // d (round 88): a mission a wide card, the words at the left and its block picture large at the right, as the cards of the first slide-through
  // and of security are · the builders with their portraits (the leaderboard's own placeholders, public/people/list.json), one a card
  swipe($('.k-missions .k-vd', root), all.slice(0, 7).map((m) => ({ name: m.name, m })), { cap: false, ctl: false, auto: false, card: (x) => `<div class="k-in"><h3>${x.m.name}</h3><p>${x.m.text}</p><div class="k-go"><span class="k-pt">${fmt(x.m.pts)}<i>pt</i></span><a class="v-key" href="${REPO}" rel="noopener">start</a></div></div><span class="k-bigpx"><canvas data-px="${x.m.dots}" data-s="208" aria-hidden="true"></canvas></span>` });
  boardData.facesReady.then(() => { const F = boardData.faces(), who = boardData.EX.slice(0, 8).map(([name, n], i) => ({ name, pts: n * 25, made: (boardData.MADE[name] || []).join(', '), f: F[i] }));
    swipe($('.k-together .k-vd', root), who.map((p2) => ({ name: p2.name, p: p2 })), { cap: false, ctl: false, auto: false, card: (x) => `<div class="k-tall k-face"><span class="k-ph">${x.p.f ? `<img src="${x.p.f.src}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" style="object-position:${x.p.f.pos || '50% 28%'}${x.p.f.zoom ? `;scale:${x.p.f.zoom}` : ''}">` : ''}</span><span class="k-pt">${fmt(x.p.pts)}<i>pt</i></span><strong>${x.p.name}</strong><span class="k-txt">${plain(x.p.made)}</span></div>` }); });
  swipe($('.k-missions .k-vb', root), kinds.map((k) => ({ name: k.kind, k })), { cap: false, auto: false, card: (x) => `<h3 class="k-kind">${x.k.kind}</h3><div class="k-rows">${x.k.items.map((m, i) => mCard(m, i, ' k-rowc')).join('')}</div>` });
  swipe($('.k-missions .k-vc', root), all.map((m) => ({ name: m.name, m })), { cap: false, ctl: false, auto: false, card: (x) => `<a class="k-tall" href="${REPO}" rel="noopener"><canvas data-px="${x.m.dots}" data-s="80" aria-hidden="true"></canvas><span class="k-pt">${fmt(x.m.pts)}<i>pt</i></span><strong>${x.m.name}</strong><span class="k-txt">${x.m.text}</span><span class="v-key">start</span></a>` });
  swipe($('.k-together .k-vb', root), lead.map((p) => ({ name: p.name, p })), { cap: false, ctl: false, auto: false, card: (x) => `<div class="k-tall"><canvas data-mark="${x.p.name}" data-s="80" aria-hidden="true"></canvas><span class="k-pt">${fmt(x.p.pts)}<i>pt</i></span><strong>${x.p.name}</strong><span class="k-txt">${plain(x.p.made)}</span></div>` });
  layoutKeys(root);

  const pics = $$('canvas[data-rows]', root), marks = $$('canvas[data-mark]', root), icons = $$('.k-part canvas[data-px]', root);
  const draw = () => { if (document.documentElement.dataset.web !== 'kit') return; pics.forEach(pic); marks.forEach(markUp); icons.forEach((cv) => paint(cv, fullest(cv.dataset.px))); };
  onLook(() => requestAnimationFrame(draw)); new MutationObserver(() => requestAnimationFrame(draw)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-web', 'data-icons'] }); addEventListener('resize', () => requestAnimationFrame(draw));
  // the pointer over a mission: its picture plays once
  root.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('.k-card, .k-tall'); if (el && !el.contains(e.relatedTarget)) { const cv = $('canvas[data-px]', el); if (cv) play(cv); } });
}
