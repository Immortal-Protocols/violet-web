// What Violet connects to: the Mac companion app (a place for a film of it) and reverse tether (two phones that
// overlap; the overlap is the connection). Three layouts:
//   a  two bands, one under the other: the film at the left of its words, the phones at the right of theirs
//   b  two columns side by side: the figure in a plate, the words under it, the facts on shared lines
//   c  both headlines in a row; the one that is on shows its figure large, its words beside it. The scroll turns from the first to the second.
import './connect.css';
import { CONNECT } from '../content.js';
import { $, $$, smooth, lerp, still, css, frame, seen, fit, progress } from '../kit.js';

const M = CONNECT.mac, T = CONNECT.tether, TAU = Math.PI * 2;
const keys = '<div class="layouts" data-layouts="connect"></div>';
const facts = (list) => `<ul class="connect-rows">${list.map(([a, b]) => `<li><span><b>${a}</b> ${b}</span><i></i></li>`).join('')}</ul>`;
const words = (X) => `<div class="connect-words"><p class="body">${X.body}</p>${facts(X.facts)}</div>`;
// the film of the companion app; until there is one, a plate with a window drawn in a few lines and a line of print
const film = () => `<figure class="connect-film">${M.film ? `<video src="${M.film}" muted playsinline loop preload="metadata" aria-label="A film of the Mac companion app"></video>` : '<canvas aria-hidden="true"></canvas><figcaption class="print">a film of the companion app goes here</figcaption>'}</figure>`;
const pair = () => `<figure class="connect-pair"><canvas role="img" aria-label="Two phones that overlap: the phone you have, and Violet. Its signal crosses to Violet."></canvas><figcaption class="print"><span>the phone you have</span><span>violet</span></figcaption></figure>`;

const inks = (el) => ({ ink: css('--ink', el), ink2: css('--ink-2', el), ink3: css('--ink-3', el), hot: css('--accent', el), onHot: css('--on-accent', el) });
// a 2D canvas drawn while it is seen; when nothing may move, only when its size or the colours change
function paper(cv, ctx, off, draw, moves = true) {
  const g = cv.getContext('2d'), on = seen(cv, '120px'); let C = inks(cv), dirty = true;
  off.push(ctx.onLook(() => { C = inks(cv); dirty = true; }));
  const ro = new ResizeObserver(() => { dirty = true; }); ro.observe(cv); off.push(() => ro.disconnect());
  off.push(frame((t, dt) => { if ((!on() || still || !moves) && !dirty) return; const f = fit(cv); if (!f.w || !f.h) return; dirty = false;
    g.setTransform(f.d, 0, 0, f.d, 0, 0); g.clearRect(0, 0, f.w, f.h); draw(g, on() ? dt : 0, C, f.w / f.d, f.h / f.d); }));
}

// the window of an app, in a few fine lines: its frame, the three lights, a sidebar, a list. Nothing of the real app is pretended.
function drawWindow(cv, ctx, off) {
  paper(cv, ctx, off, (g, dt, C, W, H) => {
    const w = Math.round(Math.min(W * 0.58, H * 1.08)), h = Math.round(w / 1.56), x = Math.round((W - w) / 2) + 0.5, y = Math.round((H - h) / 2 - H * 0.025) + 0.5, bar = Math.round(h * 0.09), side = Math.round(w * 0.26), r = Math.max(6, w * 0.022), u = w / 100;
    g.lineWidth = 1; g.lineCap = 'round'; g.strokeStyle = C.ink3;
    g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke();
    g.beginPath(); for (let i = 0; i < 3; i++) { const cx = x + bar * 0.62 + i * bar * 0.46; g.moveTo(cx + bar * 0.12, y + bar / 2); g.arc(cx, y + bar / 2, bar * 0.12, 0, TAU); }
    g.moveTo(x + side, y); g.lineTo(x + side, y + h); g.moveTo(x + side, y + bar); g.lineTo(x + w, y + bar); g.stroke();
    // the sidebar: five short lines; the list: five rows, a small ring and a line in each, a hairline between them
    g.globalAlpha = 0.7; g.beginPath();
    for (let i = 0; i < 5; i++) { const yy = Math.round(y + bar + (i + 1) * h * 0.105) + 0.5; g.moveTo(x + 4 * u, yy); g.lineTo(x + 4 * u + [13, 9, 15, 11, 7][i] * u, yy); }
    const rows = 5, top = y + bar, rh = (h - bar) / rows;
    for (let i = 0; i < rows; i++) { const yy = Math.round(top + (i + 0.5) * rh) + 0.5, x1 = x + side + 5 * u; g.moveTo(x1 + 1.5 * u, yy); g.arc(x1, yy, 1.5 * u, 0, TAU); g.moveTo(x1 + 5 * u, yy); g.lineTo(x1 + 5 * u + [30, 22, 36, 18, 27][i] * u, yy);
      if (i) { const ys = Math.round(top + i * rh) + 0.5; g.moveTo(x + side, ys); g.lineTo(x + w, ys); } }
    g.stroke(); g.globalAlpha = 1;
  }, false);
}

// two phones in the handset's proportions (75 : 164), overlapping by a fifth of their width, Violet a little lower so
// that they read as two. The overlap is filled: that is the connection. The phone you have carries four signal discs;
// one after another they cross and light on Violet.
const LOOP = 7.6, DROP = 0.075;
function drawPair(cv, ctx, off) {
  let clock = 0;
  paper(cv, ctx, off, (g, dt, C, W, H) => {
    clock += dt; const h = (H - 2) / (1 + DROP), w = h * 75 / 164, x0 = Math.round((W - 1.8 * w) / 2) + 0.5, y0 = 1, yb = y0 + Math.round(h * DROP), r = w * 0.136, xb = x0 + Math.round(0.8 * w), u = clock % LOOP;
    const A = () => { g.beginPath(); g.roundRect(x0, y0, w, h, r); }, B = () => { g.beginPath(); g.roundRect(xb, yb, w, h, r); };
    const lap = () => { g.save(); A(); g.clip(); B(); g.clip(); };
    lap(); g.fillStyle = C.hot; g.fillRect(0, 0, W, H); g.restore();
    g.lineWidth = Math.max(1, Math.min(1.5, w / 150)); g.strokeStyle = C.ink; A(); g.stroke(); B(); g.stroke();
    const dr = Math.max(2, w * 0.036), pitch = w * 0.132, cy = y0 + h / 2, cv2 = yb + h / 2, gone = still ? 0 : smooth((u - LOOP + 1.1) / 0.8);
    for (let j = 0; j < 4; j++) {
      const xa = x0 + 0.4 * w + (j - 1.5) * pitch, xv = xa + (xb - x0) + 0.2 * w, p = still ? 1 : smooth((u - 0.6 - (3 - j) * 0.62) / 1.7);
      const disc = (x, y, fill, a = 1) => { g.globalAlpha = a; g.fillStyle = fill; g.beginPath(); g.arc(x, y, dr, 0, TAU); g.fill(); g.globalAlpha = 1; };
      disc(xa, cy, C.ink);                                                                         // on the phone you have: always there
      g.strokeStyle = C.ink3; g.lineWidth = 1; g.beginPath(); g.arc(xv, cv2, dr - 0.5, 0, TAU); g.stroke();   // its place on Violet
      if (p >= 1) disc(xv, cv2, C.ink, 1 - gone);                                                       // arrived: lit
      else if (p > 0) { const x = lerp(xa, xv, p), y = lerp(cy, cv2, p); disc(x, y, C.ink); lap(); disc(x, y, C.onHot); g.restore(); }   // crossing
    }
  });
}

// what is in a section once its markup is there: the window or the film, the two phones
function wire(el, ctx, off) {
  $$('.connect-film canvas', el).forEach((cv) => drawWindow(cv, ctx, off));
  $$('.connect-pair canvas', el).forEach((cv) => drawPair(cv, ctx, off));
  $$('.connect-film video', el).forEach((v) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !still && getComputedStyle(v.closest('.connect-pane') || v).visibility !== 'hidden') v.play().catch(() => {}); else v.pause(); }, { threshold: 0.25 }); io.observe(v); off.push(() => { io.disconnect(); v.pause(); }); });
}

const LAYOUT = {
  a(el) {
    el.innerHTML = `<div class="connect-a">
      <div class="connect-band"><div class="connect-top"><h2>${M.head}</h2>${keys}</div><div class="connect-fig">${film()}</div>${words(M)}</div>
      <div class="connect-band flip"><div class="connect-top"><h2>${T.head}</h2></div><div class="connect-fig">${pair()}</div>${words(T)}</div>
    </div>`;
  },
  b(el) {
    el.innerHTML = `<div class="connect-b">
      <div class="connect-fig">${film()}</div><div class="connect-fig plate">${pair()}</div>
      <div class="connect-top"><h2>${M.head}</h2>${keys.replace('layouts', 'layouts m')}</div><div class="connect-top"><h2>${T.head}</h2>${keys.replace('layouts', 'layouts d')}</div>
      <p class="body">${M.body}</p><p class="body">${T.body}</p>
      ${facts(M.facts)}${facts(T.facts)}
    </div>`;
  },
  c(el, ctx, off) {
    el.innerHTML = `<div class="connect-c">
      <div class="connect-heads">${[M, T].map((X, k) => `<h2><button type="button" data-k="${k}" aria-pressed="${!k}">${X.head}</button></h2>`).join('')}${keys}</div>
      <div class="connect-stage">
        <div class="connect-pane on"><div class="connect-fig">${film()}</div>${words(M)}</div>
        <div class="connect-pane"><div class="connect-fig">${pair()}</div>${words(T)}</div>
      </div>
    </div>`;
    // the scroll through the section turns from the Mac to the tether; a headline, pressed, goes to its place in the scroll
    const heads = $$('.connect-heads button', el), panes = $$('.connect-pane', el), film0 = $('video', el); let cur = 0;
    const show = (k) => { cur = k; heads.forEach((b, j) => b.setAttribute('aria-pressed', j === k)); panes.forEach((p, j) => p.classList.toggle('on', j === k)); if (film0) { if (k === 0 && !still) film0.play().catch(() => {}); else film0.pause(); } };
    off.push(frame(() => { const k = progress(el) < 0.5 ? 0 : 1; if (k !== cur) show(k); }));
    heads.forEach((b, k) => b.addEventListener('click', () => scrollTo({ top: el.getBoundingClientRect().top + scrollY + (k ? 0.8 : 0.2) * (el.offsetHeight - innerHeight), behavior: still ? 'auto' : 'smooth' })));
  },
};

export default {
  id: 'connect',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    let off = [];
    ctx.onLayout((v) => { off.forEach((f) => f()); off = []; LAYOUT[v](el, ctx, off); wire(el, ctx, off); });
  },
};
