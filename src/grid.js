// A direction of its own (/grid/, round 78), after the owner's picture of a studio's page in monospace on a grid (his verdict on the first
// try: "the grid is wrongly and uncreatively used, just bumping everything in the centre"; "I like the mono font vibe").
// The whole page is ONE grid of six columns, edge to edge, with its rules drawn. Nothing floats: everything stands in a cell.
//   the head      six cells: the name, the ways into the page, the order as a black cell
//   the middle    the handset stands in the two middle columns and stays in view while three rows pass beside it:
//                 the opening (the line and what the thing is, at the left; six pictures in cells of their own and the price, at the right),
//                 a grey list of the ways on (as the reference has it), and the demo: the handset plays the run, the steps are listed at
//                 the left with a block at the one that is on, and three cells at the right read out the time, the lines written, the points
//   the missions  a table on the same six columns: a picture cell, the name and sentence, the points, a cell to start
//   the leaders   a cell each, the place large; the last is open
//   security, the order   cells again; the order's key is a black cell as high as its row
// Type: monospace for everything; the look's sans, light and large, only for the few lines that are meant to be read first and for figures.
import { BUILD, MATH, ORDER, MISSIONS } from './content.js';
import { $, $$, clamp, still, REPO, dotPicture } from './kit.js';
import { MODES, onLook } from './look.js';
import { handset } from './handset.js';
import { boardData } from './sections/board.js';

const WHITE = MODES.find((m) => m.id === 'white'), fmt = (n) => Math.round(n).toLocaleString('en-US');
const ALL = MISSIONS.flatMap((k) => k.items.map((m) => ({ ...m, kind: k.kind }))).sort((a, b) => b.pts - a.pts);
// the run's moments, by its own clock (agent.js)
const STEPS = [[0.6, 'Home'], [5.4, 'You say it'], [9.0, 'Your agent takes it'], [9.7, 'It writes it'], [14.6, 'It builds it'], [16.6, 'It runs'], [22.6, 'It is on your Home'], [27.1, 'You share it'], [35.0, 'It is in the Store'], [40.8, 'Everyone’s apps arrive'], [47.3, 'Missions']];
const pic = (name) => `<canvas class="gr-pic" data-dots="${name}" aria-hidden="true"></canvas>`;

$('#g-top').innerHTML = `
  <nav class="gr-row gr-nav" aria-label="The page"><a class="gr-c" href="#g-top">violet</a><a class="gr-c" href="#g-demo">the demo</a><a class="gr-c" href="#g-missions">missions</a><a class="gr-c" href="#g-security">security</a><a class="gr-c" href="${REPO}" rel="noopener">source</a><a class="gr-c gr-black" href="/#order">order<b>$${ORDER.price}</b></a></nav>
  <section class="gr-mid">
    <div class="gr-c gr-say" style="grid-column:1/3;grid-row:1"><div><h1>Built different.</h1><p>The open-source phone your agent builds.</p></div>
      <dl><div><dt>system</dt><dd>Violet OS, open source, MIT</dd></div><div><dt>kernel</dt><dd>seL4, mathematically verified</dd></div><div><dt>phone</dt><dd>Moto G Play 2024 · 6.5 in · 5000 mAh</dd></div><div><dt>price</dt><dd>$${ORDER.price}, your drawing lasered on its back</dd></div></dl></div>
    <div class="gr-phone" style="grid-column:3/5;grid-row:1/4"><div class="gr-stick" id="g-phone"></div></div>
    <div class="gr-icons" style="grid-column:5/7;grid-row:1">${['music', 'camera', 'maps', 'store', 'settings', 'browser'].map((n) => `<span class="gr-c">${pic(n)}<small>${n}</small></span>`).join('')}<span class="gr-c gr-fig gr-acc"><b>$${ORDER.price}</b><small>with Violet OS installed</small></span></div>
    <div class="gr-c gr-grey gr-links" style="grid-column:1/3;grid-row:2"><a href="#g-demo">See the agent build an app</a><a href="#g-missions">Take a mission</a><a href="/laser/">Design your phone’s back</a><a href="/#order">Order the phone</a><a href="${REPO}" rel="noopener">Read the source</a></div>
    <div class="gr-c gr-fig" style="grid-column:5/7;grid-row:2"><b>${ALL.length}</b><small>missions are open · ${fmt(ALL.reduce((s, m) => s + m.pts, 0))} pt to earn</small></div>
    <div class="gr-c gr-steps" id="g-demo" style="grid-column:1/3;grid-row:3"><h2>Any app you want.</h2><p>Say what you want. The agent builds it and puts it on your Home.</p><ol>${STEPS.map(([t, name]) => `<li data-t="${t}"><i></i><span>${name}</span><em>${t.toFixed(1).padStart(4, '0')}</em></li>`).join('')}</ol></div>
    <div class="gr-reads" style="grid-column:5/7;grid-row:3"><div class="gr-c gr-fig"><b id="g-time">00.0</b><small>seconds</small></div><div class="gr-c gr-fig"><b id="g-lines">0</b><small>lines written</small></div><div class="gr-c gr-fig gr-black"><b id="g-pts">0</b><small>points earned</small></div></div>
  </section>
  <section class="gr-table" id="g-missions" aria-label="Missions">
    <div class="gr-row gr-thead"><div class="gr-c" style="grid-column:1/4"><h2>${BUILD.head}</h2></div><div class="gr-c" style="grid-column:4/6"><p>${BUILD.body}</p></div><a class="gr-c gr-grey gr-go" href="/missions/">all ${ALL.length}, to search</a></div>
    ${ALL.map((m) => `<a class="gr-row gr-tr" href="${REPO}" rel="noopener"><span class="gr-c gr-ico">${pic(m.dots)}<small>${m.kind}</small></span><span class="gr-c" style="grid-column:2/5"><b>${m.name}</b><small>${m.text}</small></span><span class="gr-c gr-pts"><b>${fmt(m.pts)}</b><small>pt</small></span><span class="gr-c gr-go">start</span></a>`).join('')}
  </section>
  <section class="gr-row gr-lead" aria-label="Leaders">${boardData.EX.slice(0, 5).map(([name, n], i) => `<div class="gr-c"><b>${i + 1}</b><span>${name}</span><small>${fmt(n * 25)} pt</small></div>`).join('')}<a class="gr-c gr-acc" href="#g-missions"><b>?</b><span>you</span><small>take a mission</small></a></section>
  <section class="gr-row gr-sec" id="g-security"><div class="gr-c" style="grid-column:1/7"><h2>${MATH.head}</h2><p>${MATH.body}</p></div>${MATH.cards.map((c) => `<div class="gr-c" style="grid-column:span 2"><b>${c.name}</b><small>${c.text}</small></div>`).join('')}</section>
  <section class="gr-row gr-order"><div class="gr-c gr-fig" style="grid-column:1/3"><b>$${ORDER.price}</b><small>${ORDER.head}</small></div><div class="gr-c gr-has" style="grid-column:3/6">${ORDER.has.map(([a, b]) => `<div><span>${a}</span><small>${b}</small></div>`).join('')}</div><a class="gr-c gr-black gr-go" href="/#order">order</a></section>
  <footer class="gr-row gr-foot"><span class="gr-c" style="grid-column:1/3">violet · open source · MIT</span><span class="gr-c" style="grid-column:3/6">the points, five of the missions and the names of the leaders are an example of how it could look</span><a class="gr-c" href="/">the first site</a></footer>`;
$$('canvas[data-dots]').forEach((cv) => dotPicture(cv, cv.dataset.dots, '--ink'));

// ── the handset: in its two columns, in view while the three rows pass; beside the demo it plays the run, and the cells read it out
const h = handset($('#stage'), { fix: (L) => ({ ...L, id: 'white', dark: false, mono: true, ground: '#ffffff', v: WHITE.v }) });
onLook((L) => { document.body.style.setProperty('--acc', L.accent); });
const box = $('#g-phone'), demo = $('#g-demo'), steps = $$('.gr-steps li'), tEl = $('#g-time'), lEl = $('#g-lines'), pEl = $('#g-pts');
let clock = 0.6, was = '';
h.onFrame = (time, dt) => { const r = box.getBoundingClientRect(), vh = innerHeight, d = demo.getBoundingClientRect(), playing = d.top < vh * 0.7 && d.bottom > vh * 0.3;
  if (playing && !still) { clock += dt; if (clock > 51.4) clock = 0.6; } else if (!playing) clock = 0.6;
  h.t = playing ? clock : 0.3;
  const fit = Math.min(0.86 * 22.9 / 16.4, (0.6 * r.width) / (7.5 * vh / 22.9)), sway = still || playing ? 0 : Math.sin(time * 0.4);
  h.pose = { x: ((r.left + r.width / 2 - innerWidth / 2) / vh) * 22.9, y: -((r.top + r.height / 2 - vh / 2) / vh) * 22.9, s: fit, ry: playing ? 0 : 0.3 + 0.12 * sway, rx: playing ? 0 : 0.03 };
  // the read-outs
  const t = h.t, key = `${t.toFixed(1)}|${playing}`; if (key === was) return; was = key;
  tEl.textContent = (playing ? t : 0).toFixed(1).padStart(4, '0'); lEl.textContent = fmt(176 * clamp((t - 9.7) / 4)); pEl.textContent = fmt(300 * clamp((t - 35.1) / 1.9));
  let on = -1; if (playing) STEPS.forEach(([at], i) => { if (t >= at) on = i; }); steps.forEach((li, i) => li.classList.toggle('on', i === on)); };
