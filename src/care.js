// A direction of its own (/care/, round 77), toward oem.care (the owner: "at least some sections and the first flow, something in that
// direction"; no gradient on the type). Everything is a pill or a circle on a pale ground:
//   the head       pills at the left and right of the window (the ways into the site, the order), the mark of blocks in the middle
//   the opening    the handset in a large circle; a small note in the accent at the upper left (what is open), one at the lower right (who leads)
//   the statement  the owner's two sentences, very large and light, with "read more" in grey after them; under it one grey pill with a plus
//   the demo       a wide rounded field with the handset's screen playing the run, and beside it a circle with the Store
//   the missions   a cloud of pills: every mission one, as large as its points; a dot says its kind
// The handset in the circle is the real one (the stage is cut to the circle and goes with it).
import { BUILD, CAN, MISSIONS, ORDER } from './content.js';
import { $, $$, still, REPO, frame } from './kit.js';
import { MODES, onLook } from './look.js';
import { handset } from './handset.js';
import { screenPlayer } from './agent.js';
import { drawRows, still as picture, iconStyle } from './pixels.js';
import { boardData } from './sections/board.js';

const WHITE = MODES.find((m) => m.id === 'white'), fmt = (n) => Math.round(n).toLocaleString('en-US');
const ALL = MISSIONS.flatMap((k) => k.items.map((m) => ({ ...m, kind: k.kind }))), lead = boardData.EX[0];
const size = (pts) => (17 + ((pts - 250) / 550) * 17).toFixed(1);

$('#cr').innerHTML = `
  <header class="cr-head"><nav class="cr-pills"><a href="/one/">the phone</a><a href="/missions/">missions</a><a href="${REPO}" rel="noopener">source</a></nav><a class="cr-mark" href="#cr" aria-label="Violet"><canvas id="cr-mark" width="54" height="54"></canvas></a><nav class="cr-pills cr-right"><a href="/laser/">your back</a><a href="/#order">order</a><a href="/#order">$${ORDER.price}</a></nav></header>
  <section class="cr-open" aria-label="Violet phone"><div class="cr-orb" id="cr-orb"></div>
    <a class="cr-note cr-note-a" href="/missions/"><i></i><span><small>open source · MIT</small>${ALL.length} missions are open</span></a>
    <a class="cr-note cr-note-b" href="/#board"><i></i><span><small>leaderboard · an example</small>${lead[0]} leads with ${fmt(lead[1] * 25)} pt</span></a></section>
  <section class="cr-say"><h1>${CAN.body} ${CAN.head} <a href="/one/">Read more</a></h1><a class="cr-btn" href="#cr-demo"><span>see it build</span><i></i></a></section>
  <section class="cr-demo" id="cr-demo" aria-label="The agent builds an app"><figure class="cr-wide"><canvas id="cr-run" width="720" height="1600" aria-hidden="true"></canvas><figcaption><b>${CAN.cards[1].name}</b> ${CAN.cards[1].text}</figcaption></figure>
    <figure class="cr-round"><div><canvas id="cr-store" width="720" height="1600" aria-hidden="true"></canvas></div><figcaption><b>${CAN.cards[2].name}</b> ${CAN.cards[2].text}</figcaption></figure></section>
  <section class="cr-miss" aria-label="Missions"><h2>${BUILD.head}</h2><p>${BUILD.body}</p>
    <div class="cr-cloud">${ALL.map((m) => `<a class="cr-m" data-k="${m.kind}" href="${REPO}" rel="noopener" style="--fs:${size(m.pts)}px"><i></i>${m.name}<b>${fmt(m.pts)}</b></a>`).join('')}</div>
    <div class="cr-key">${MISSIONS.map((k) => `<span data-k="${k.kind}"><i></i>${k.kind}</span>`).join('')}<a class="cr-btn" href="/missions/"><span>all missions</span><i></i></a></div></section>
  <footer class="cr-foot"><span>violet</span><span>open source · MIT</span><a href="/">the first site</a><span>the points, five of the missions and the leader are an example</span></footer>`;

// ── the handset in the circle: the stage is cut to the circle and goes with it
const stage = $('#stage'), orb = $('#cr-orb');
const h = handset(stage, { fix: (L) => ({ ...L, id: 'white', dark: false, mono: true, ground: '#fafafa', v: WHITE.v }) });
onLook((L) => { document.documentElement.dataset.type = L.layouts.type; document.body.style.setProperty('--acc', L.accent);
  const cv = $('#cr-mark'), c = cv.getContext('2d'); c.clearRect(0, 0, 54, 54); c.fillStyle = '#0a0a0a'; const st = iconStyle(); drawRows(c, picture('pixels', st === 'dots' ? 'block' : st), 0, 0, 54, st === 'dots' ? 'block' : st); });
h.onFrame = (time) => { const r = orb.getBoundingClientRect(), vh = innerHeight, cx = r.left + r.width / 2, cy = r.top + r.height / 2, sway = still ? 0 : Math.sin(time * 0.4);
  stage.style.clipPath = `circle(${(r.width / 2).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
  h.t = 0.3; h.pose = { x: ((cx - innerWidth / 2) / vh) * 22.9, y: -((cy - vh / 2) / vh) * 22.9 - 2.2 * (r.width / vh), s: (0.96 * r.width / vh) * (22.9 / 16.4), ry: 0.34 + 0.14 * sway, rx: 0.05 }; };

// ── the two pictures of the demo: the run from the wish to the game, and the Store filling
{ const a = $('#cr-run'), b = $('#cr-store'), pa = screenPlayer(), pb = screenPlayer(), ca = a.getContext('2d'), cb = b.getContext('2d'); let ta = 1, tb = 38.5, seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.1 }).observe($('#cr-demo')); pa(ca, 12); pb(cb, 44);
  frame((time, dt) => { if (!seen || still) return; ta += dt; if (ta > 23.5) ta = 1; tb += dt; if (tb > 47) tb = 38.5; pa(ca, ta); pb(cb, tb); }); }
