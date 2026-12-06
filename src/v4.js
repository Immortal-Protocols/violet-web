// The kit identity (look › the website › kit; rounds 82 to 85): the truffle slide-through kept, and around it parts in one language, the
// one of the statement the owner called good ("Build your own apps, and have them on your phone in minutes."): a centred headline, a
// large grey sentence, and under it something to push through or a set of soft cards.
//   the statement   headline, a pictogram in blocks (the Mac, its cable, the phone), grey sentence
//   security        headline and sentence, then a slide-through of its three parts with the handset seen through standing in it: it stays
//                   where it is while the cards go by, and turns to what each is about (the whole handset, the chip, what the Shield
//                   watches). Round 85: the pictograms that stood here (a chip, a tick, a shield) are gone; the owner had asked for the
//                   x-ray, not for icons. Three ways to set it (ksec)
//   the kernel      its headline and sentence, and the two numbers of lines, very large (round 86)
//   where it is used  a row of cards to push through; the first holds the handset seen through, the others a field for a picture (round 86)
//   what it connects to  three wide cards: the Mac companion app (with the OS's own pairing screen), the reverse tether, community compute (round 86)
//   the back        headline, sentence, and the back's real editor (round 86)
//   missions        three columns of soft cards (a) · a slide-through of the three kinds, each kind's missions as rows (b) · every mission
//                   a card of its own in one row to push through (c)   (kmis)
//   built together  six cards (a) · the builders in one row to push through (b) · a list (c)   (ktog)
// The parts stand inside #v2, so the first slide-through, the questions and the header of the truffle identity stay as they are; that
// identity's own tables for security and missions are put away. Also here: the settings for the demo's own step pills (sarc, sp…).
import './v4.css';
import { BUILD, MISSIONS, CAN, MATH, KERNEL, USES, CONNECT, COMMONS } from './content.js';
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

registerLayouts('ksec', ['a', 'b', 'c']); registerLayouts('kmis', ['a', 'b', 'c']); registerLayouts('ktog', ['a', 'b', 'c']);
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
    <section class="k-part k-say k-math" id="k-math" aria-label="Security">
      <h2 class="k-h">${MATH.head}</h2>
      <p class="k-g">${MATH.body}</p>
    </section>
    <section class="v-swipe k-sec" id="k-sec" data-layout="ksec" aria-label="How it is secured"><canvas class="k-live" aria-hidden="true"></canvas><div class="k-secrow"></div></section>
    ${keys('ksec', 'security')}
    <section class="k-part k-kernel" id="k-kernel" aria-label="The kernel">
      <h2 class="k-h">${KERNEL.head}</h2>
      <p class="k-g">${KERNEL.body}</p>
      <div class="k-nums">${[['theirs', KERNEL.theirs], ['ours', KERNEL.ours]].map(([c, k]) => `<div class="${c}"><b>${k.label}</b><strong>${k.what}</strong><p>${k.note}</p></div>`).join('')}</div>
    </section>
    <section class="k-part k-uses" id="k-uses" aria-label="Where the kernel is used">
      <h2 class="k-h">${USES.head}</h2>
      <div class="v-swipe k-swipe narrow k-on" aria-label="${USES.head}"></div>
    </section>
    <section class="v-swipe k-swipe k-duo k-on" id="k-duo" aria-label="What it connects to"></section>
    <section class="k-part k-missions" id="k-missions" data-layout="kmis" aria-label="Missions">
      <h2 class="k-h">${BUILD.head}</h2>
      <p class="k-g small">${BUILD.body}</p>
      <div class="k-cols k-va">${kinds.map((k) => `<div class="k-col"><h3>${k.kind}</h3>${k.items.slice(0, 3).map((m, i) => mCard(m, i)).join('')}</div>`).join('')}</div>
      <div class="v-swipe k-swipe k-vb" aria-label="The missions by kind"></div>
      <div class="v-swipe k-swipe narrow k-vc" aria-label="Every mission"></div>
      <div class="k-foot"><a class="v-key quiet" href="/missions/">all missions</a><p class="k-note">The points and five of the missions are an example of how it could look.</p></div>
    </section>
    ${keys('kmis', 'missions')}
    <section class="k-part k-together" id="k-together" data-layout="ktog" aria-label="Built together">
      <h2 class="k-h">Built together.</h2>
      <p class="k-g small">Everyone who builds a part of Violet earns points for it.</p>
      <ol class="k-grid k-va">${lead.map((p, i) => `<li class="k-card k-who${i ? '' : ' first'}"><span class="k-ic"><canvas data-mark="${p.name}" data-s="45" aria-hidden="true"></canvas></span><span class="k-tx"><strong>${p.name}</strong><span class="k-pt">${fmt(p.pts)}<i>pt</i></span></span><span class="k-made">${plain(p.made)}</span></li>`).join('')}</ol>
      <div class="v-swipe k-swipe narrow k-vb" aria-label="The builders"></div>
      <ol class="k-list k-vc">${lead.map((p, i) => `<li${i ? '' : ' class="first"'}><canvas data-mark="${p.name}" data-s="35" aria-hidden="true"></canvas><strong>${p.name}</strong><span>${plain(p.made)}</span><b class="k-pt">${fmt(p.pts)}<i>pt</i></b></li>`).join('')}</ol>
      <div class="k-foot"><a class="v-key quiet" href="/missions/">the leaderboard</a><p class="k-note">The names and their points are an example of how it could look.</p></div>
    </section>
    ${keys('ktog', 'builders')}
    <section class="k-part k-laser" id="k-laser" aria-label="Design your phone's back">
      <h2 class="k-h">Design your phone’s back.</h2>
      <p class="k-g">Draw it, say it, or give a picture. A laser lightens the surface in that shape: you can see it, but you can’t feel it.</p>
      <div class="k-frame"><iframe src="about:blank" data-src="/laser/?embed=1" title="The laser editor: design your phone's back" loading="lazy"></iframe></div>
      <div class="k-foot"><a class="v-key quiet" href="/laser/">open it full screen</a></div>
    </section>`);

  // ── security: the cards carry the words; the handset seen through stands over the row and turns with its place
  const sec = $('#k-sec', root), live = $('.k-live', sec); let at3 = 0;
  swipe($('.k-secrow', sec), MATH.cards.map((c) => ({ name: c.name, h: c.name, p: c.text })), { len: () => 8, progress: true, onPlace: (f) => { at3 = f; }, card: (c) => `<div class="k-in"><h3>${c.h}</h3><p>${c.p}</p></div>` });
  let seenThrough = null, inView = false; const row = $('.v-row', sec);
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (seenThrough) seenThrough.idle = !inView; if (inView && !seenThrough && document.documentElement.dataset.web === 'kit') {
    // the black cards (c) show it light on dark; the others as the page is
    seenThrough = handset(live, { fix: (L) => (L.layouts.ksec === 'c' ? { ...L, ...MODES.find((m) => m.id === 'black'), ground: '#050505', layouts: L.layouts } : L) });
    seenThrough.onFrame = () => { const top = row.offsetTop, hgt = row.offsetHeight; if (live.dataset.at !== `${top} ${hgt}`) { live.dataset.at = `${top} ${hgt}`; live.style.top = `${top}px`; live.style.height = `${hgt}px`; }
      const i = clamp(Math.floor(at3), 0, 1), t = smooth(at3 - i), A = SEEN[i], B = SEEN[i + 1], P = {}; for (const k in A) P[k] = lerp(A[k], B[k], t); const [px, py, pk] = PLACE[sec.dataset.v] || PLACE.a, s = Math.min(P.s * pk, sec.dataset.v === 'b' ? 1.05 : 9), narrow = innerWidth < 821;
      seenThrough.pose = { scan: 1, xr: 0.7, s, x: (narrow ? 0 : px) - P.cx * s * 0.75, y: (narrow ? 2.2 : py) - P.cy * s * (sec.dataset.v === 'b' ? 0.25 : 1), ry: P.ry, rx: P.rx, band: P.band, focus: P.focus, pulse: P.pulse, alert: P.alert }; }; } }, { rootMargin: '200px' }).observe(sec);

  // ── where the kernel is used: a card a use. The first is the handset itself, seen through, its chip lit; the others wait for pictures
  swipe($('.k-uses .k-swipe', root), USES.list.map((u) => ({ name: u.name, u })), { cap: false, ctl: false, auto: false, card: (x, i) => `<div class="k-tall"><span class="k-ph">${i ? '' : '<canvas class="k-xr" aria-hidden="true"></canvas>'}</span><strong>${x.u.name}</strong><span class="k-txt">${x.u.text}</span></div>` });
  { const cv = $('.k-uses .k-xr', root); let hs = null; new IntersectionObserver(([e]) => { const on = e.isIntersecting && document.documentElement.dataset.web === 'kit'; if (hs) hs.idle = !on; else if (on) { hs = handset(cv); hs.onFrame = (time) => { hs.pose = { scan: 1, xr: 0.7, s: 0.94, ry: 0.42 + (still ? 0 : 0.1 * Math.sin(time * 0.5)), rx: 0.05, focus: 1, pulse: 1 }; }; } }, { rootMargin: '200px' }).observe(cv); }
  // ── what it connects to: the Mac companion app, the reverse tether, community compute; each with its three facts
  const duo = [{ name: 'Mac companion', ...CONNECT.mac, shot: '/screens/pair-code.png' }, { name: 'Reverse tether', ...CONNECT.tether }, { name: 'Community compute', ...COMMONS }];
  swipe($('#k-duo', root), duo, { cap: false, auto: false, card: (c) => `<div class="k-in"><h3>${c.head}</h3><p>${c.body}</p><dl>${c.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>${c.shot ? `<img class="k-shot" src="${c.shot}" alt="" loading="lazy" decoding="async">` : '<span class="k-ph"></span>'}` });
  // ── the back's editor is the real one; it is fetched when it comes near
  { const fr = $('.k-laser iframe', root); new IntersectionObserver(([e], io) => { if (e.isIntersecting && document.documentElement.dataset.web === 'kit') { fr.src = fr.dataset.src; io.disconnect(); } }, { rootMargin: '600px' }).observe(fr); }

  // ── missions and builders to push through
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
