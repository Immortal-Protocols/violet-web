// Design your phone's back, in the page. One large calm picture and a few pills over or under it; no laser is shown.
// What is drawn simply is on the phone. A whole drawing (said, from a picture, a ready one) arrives by a short soft
// change: the old one fades as the new one comes, and the handset turns a few degrees once so the light slides over it.
// Three designs, the same tool in each (draw with a line width, erase, mirror; say it; a picture; the ready drawings;
// undo; start again; "use this back", which keeps the PNG under `violet-back`):
//   a  draw on the phone: one very large card with the handset in its middle, its back straight to the viewer. The
//      pointer or the finger draws on the back itself. The pills lie over the card.
//   b  two cards: at the left the back flat, to draw on; at the right the handset, turning very slowly. The ways and
//      the action in one row under the two.
//   c  choose first: the ready drawings as a row of tall cards with the handset at the right end; "your own" (and
//      draw, say it, a picture) opens the tool of a in place of the row.
// On a narrow screen every design is one column, and the pills lie under the picture, where the thumb is.
// The parts are built once; place() puts them where the design that is on wants them.
import './laser.css';
import { TW, TH, W as PW, H as PH, D as PD, FW, FH, R as PR, B as PB, PLATE, mark, RINGS, wordmark, rand } from '../model.js';
import { BACKS } from '../patterns.js';
import { $, $$, clamp, still, frame } from '../kit.js';

const INK = '#eceae2', BURN = 0.62, CX = TW / 2, CY = 700, TAU = Math.PI * 2;
const FADE = 0.5;                                   // seconds: a whole drawing coming as the one before goes
const SWAY = { a: 0.1, T: 1.1 };                    // the turn as it comes (6 degrees, there and back) and its seconds
const FOV = 22, IDLE = 2.6;                         // the camera; seconds after which a handset that was turned comes back
const SWING = { mid: -0.22, a: 0.4, T: 30 };        // b: the handset's slow turn to and fro
const REST = { mid: -0.3, a: 0.035, T: 18 };        // c: the handset at rest
const WAYS = [['draw', 'draw'], ['say', 'say it'], ['picture', 'a picture'], ['ready', 'drawings']];
const IDEAS = ['mountains under a full moon', 'waves', 'a circuit', 'orbits', 'a sun', 'a flower', 'my name: Ada'];
const mk = (w = TW, h = TH) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// the site's one ease, cubic-bezier(0.2, 0, 0, 1), for what is drawn on a canvas
const ease = (x) => { x = clamp(x); let s = x; for (let i = 0; i < 6; i++) { const d = 0.6 * (1 - s) * (1 - 3 * s) + 3 * s * s; if (Math.abs(d) < 1e-5) break; s = clamp(s - (0.6 * s * (1 - s) * (1 - s) + s * s * s - x) / d); } return 3 * s * s - 2 * s * s * s; };
const seg = (c, a, b, w, style) => { c.strokeStyle = style; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
const plain = (c) => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
const lenses = (c, px) => { for (const k of RINGS) { c.beginPath(); c.arc(k.x, k.y, k.r, 0, 7); c.fillStyle = 'rgba(6, 6, 7, 0.55)'; c.fill(); c.lineWidth = px; c.strokeStyle = mark(0.14); c.stroke(); } };
// the mirror's axes as a small sign: one line, a cross, a star
const axes = (n) => `<svg viewBox="0 0 20 20" aria-hidden="true">${Array.from({ length: n }, (_, k) => { const a = Math.PI / 2 + (k * Math.PI) / n, x = 6.5 * Math.cos(a), y = 6.5 * Math.sin(a); return `<line x1="${(10 - x).toFixed(2)}" y1="${(10 - y).toFixed(2)}" x2="${(10 + x).toFixed(2)}" y2="${(10 + y).toFixed(2)}"/>`; }).join('')}</svg>`;

// ── Say it: a stand-in for the agent. It reads the words and draws from what it knows how to draw. ──────────────
const pen = (c, a = 1, w = 2) => { c.strokeStyle = c.fillStyle = INK; c.globalAlpha = a; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; };
const DRAW = {
  mountains(c, r, words) {
    pen(c, 1, 2.2); if (/moon|night|star/.test(words)) { c.beginPath(); c.arc(400, 500, 62, 0, 7); c.stroke(); for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(70 + r() * 460, 380 + r() * 300, 0.8 + r() * 1.6, 0, 7); c.fill(); } }
    for (let l = 0; l < 4; l++) { const base = 780 + l * 95, amp = 250 - l * 42, ph = [r() * 9, r() * 9, r() * 9]; const yAt = (x) => base - amp * Math.pow(Math.abs(Math.sin(x * 0.006 + ph[0]) * 0.6 + Math.sin(x * 0.017 + ph[1]) * 0.3 + Math.sin(x * 0.045 + ph[2]) * 0.1), 1.3);
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(50, yAt(50)); for (let x = 50; x <= 550; x += 5) c.lineTo(x, yAt(x)); c.lineTo(550, 1160); c.lineTo(50, 1160); c.fill(); c.globalCompositeOperation = 'source-over';
      c.beginPath(); for (let x = 50; x <= 550; x += 5) x === 50 ? c.moveTo(x, yAt(x)) : c.lineTo(x, yAt(x)); c.stroke();
      c.globalAlpha = 0.5; c.lineWidth = 1; for (let x = 60; x <= 540; x += 12) { const y = yAt(x); c.beginPath(); c.moveTo(x, y + 8); c.lineTo(x - 14, y + 40 + r() * 50); c.stroke(); } pen(c, 1, 2.2); }
  },
  waves(c, r) { pen(c, 1, 2); for (let l = 0; l < 34; l++) { const y0 = 430 + l * 21, ph = r() * 9, am = 6 + 20 * Math.sin((l / 34) * Math.PI); c.beginPath(); for (let x = 60; x <= 540; x += 4) { const y = y0 + Math.sin(x * 0.03 + ph + l * 0.35) * am + Math.sin(x * 0.011 + l) * am * 0.6; x === 60 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); } },
  orbits(c, r) { pen(c, 1, 1.8); for (let i = 0; i < 9; i++) { c.save(); c.translate(CX, 760); c.rotate(-0.5 + i * 0.13 + r() * 0.05); c.globalAlpha = 0.45 + i * 0.06; const rx = 50 + i * 24, ry = 130 + i * 30; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.stroke(); const a = r() * 7; c.globalAlpha = 1; c.beginPath(); c.arc(Math.cos(a) * rx, Math.sin(a) * ry, 5, 0, 7); c.fill(); c.restore(); } c.beginPath(); c.arc(CX, 760, 16, 0, 7); c.fill(); },
  circuit(c, r) { pen(c, 1, 2); const g = 24, cx = 300, cy = 770; c.strokeRect(cx - 72, cy - 72, 144, 144); c.globalAlpha = 0.5; c.strokeRect(cx - 52, cy - 52, 104, 104); c.globalAlpha = 1;
    for (let i = 0; i < 44; i++) { const side = i % 4, o = -60 + Math.floor(r() * 6) * g; let x = side === 0 ? cx - 72 : side === 1 ? cx + 72 : cx + o, y = side < 2 ? cy + o : side === 2 ? cy - 72 : cy + 72, dx = side === 0 ? -1 : side === 1 ? 1 : 0, dy = side === 2 ? -1 : side === 3 ? 1 : 0; c.beginPath(); c.moveTo(x, y);
      for (let s = 0; s < 3 + r() * 5; s++) { const n = (1 + Math.floor(r() * 4)) * g; x += dx * n; y += dy * n; x = clamp(x, 70, 530); y = clamp(y, 440, 1130); c.lineTo(x, y); if (r() > 0.45) { const t = dx; dx = dy !== 0 ? (r() > 0.5 ? 1 : -1) : 0; dy = t !== 0 ? (r() > 0.5 ? 1 : -1) : 0; if (!dx && !dy) dx = 1; } } c.stroke(); c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); } },
  sun(c, r) { pen(c, 1, 2.2); c.beginPath(); c.arc(CX, 760, 92, 0, 7); c.stroke(); for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, l = 130 + (i % 2) * 60 + r() * 30; c.beginPath(); c.moveTo(CX + Math.cos(a) * 112, 760 + Math.sin(a) * 112); c.lineTo(CX + Math.cos(a) * l * 1.5, 760 + Math.sin(a) * l * 1.5); c.stroke(); } },
  flower(c, r) { pen(c, 1, 1.8); const k = 3 + Math.floor(r() * 5); for (let ring = 0; ring < 5; ring++) { c.globalAlpha = 1 - ring * 0.14; c.beginPath(); for (let t = 0; t <= Math.PI * 2 + 0.02; t += 0.012) { const rad = (210 - ring * 34) * Math.abs(Math.cos(k * t * 0.5 + ring * 0.2)) + 14; const x = CX + Math.cos(t) * rad, y = 770 + Math.sin(t) * rad; t === 0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); } },
  words(c, r, words, raw) { pen(c, 1, 2); const text = (raw.match(/["“']([^"”']+)["”']/) || raw.match(/(?:name|word|text|says?)\s*:?\s*(.+)$/i) || [0, raw])[1].trim().slice(0, 22); c.save(); c.translate(CX, 780); c.rotate(-Math.PI / 2); let size = 150; c.font = `300 ${size}px "Space Grotesk Variable", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; while (c.measureText(text).width > 660 && size > 40) { size -= 6; c.font = `300 ${size}px "Space Grotesk Variable", sans-serif`; } c.letterSpacing = '-4px'; c.fillText(text, 0, 0); c.restore(); },
  field(c, r) { pen(c, 1, 1.6); const f = [r() * 9, r() * 9, r() * 9, 0.004 + r() * 0.006]; for (let i = 0; i < 150; i++) { let x = 60 + r() * 480, y = 430 + r() * 700; c.globalAlpha = 0.4 + r() * 0.6; c.beginPath(); c.moveTo(x, y); for (let s = 0; s < 46; s++) { const a = Math.sin(x * f[3] + f[0]) * 2.2 + Math.cos(y * f[3] * 1.4 + f[1]) * 2.2 + Math.sin((x + y) * 0.003 + f[2]); x += Math.cos(a) * 6; y += Math.sin(a) * 6; if (x < 56 || x > 544 || y < 420 || y > 1140) break; c.lineTo(x, y); } c.stroke(); } },
};
const READS = [[/mountain|hill|peak|ridge|alps|moon/, 'mountains'], [/wave|sea|ocean|water|surf/, 'waves'], [/orbit|planet|space|galaxy|ring/, 'orbits'], [/circuit|chip|tech|board|grid|kernel/, 'circuit'], [/sun|ray|shine/, 'sun'], [/flower|plant|petal|bloom|rose/, 'flower'], [/["“']|name|word|text|says?\b/, 'words']];

const MARKUP = (head, body) => `
  <header class="sec-head keyed"><h2>${head}</h2><div class="layouts" data-layouts="laser"></div><p class="body">${body}</p></header>
  <div class="laser-lay">
    <div class="laser-shelf">
      <div class="laser-row" role="group" aria-label="drawings">
        <button type="button" class="media laser-card laser-own" data-i="-1" aria-pressed="false"><span class="laser-back"><i class="laser-plus" aria-hidden="true"></i></span><span class="chip">your own</span></button>
        ${BACKS.map((b, i) => `<button type="button" class="media laser-card" data-i="${i}" aria-pressed="false"><span class="laser-back"><canvas width="384" height="838" aria-hidden="true"></canvas></span><span class="chip">${b.name}</span></button>`).join('')}
      </div>
    </div>
    <div class="laser-sfoot">
      <div class="laser-cways" role="group" aria-label="make your own">${WAYS.slice(0, 3).map(([m, n]) => `<button type="button" data-m="${m}">${n}</button>`).join('')}</div>
      <div class="laser-paddles"><button type="button" class="paddle back" data-go="-1" aria-label="earlier drawings" disabled></button><button type="button" class="paddle" data-go="1" aria-label="more drawings"></button></div>
    </div>
    <div class="media laser-stage">
      <canvas class="laser-plate" aria-label="the back of the phone: draw on it" hidden></canvas>
      <div class="laser-hit" aria-label="the back of the phone: draw on it"></div>
      <div class="laser-tl"><button type="button" class="key small laser-glass laser-backkey" data-back hidden>drawings</button><button type="button" class="key small laser-glass" data-turn aria-pressed="false">turn</button></div>
      <div class="laser-tr"><button type="button" class="key small laser-glass" data-undo disabled>undo</button><button type="button" class="key small laser-glass" data-clear>start again</button></div>
      <div class="laser-foot"></div>
    </div>
    <div class="media laser-phone"><p class="chip laser-tip">drag to turn</p></div>
    <div class="laser-under"><div class="laser-slot"></div></div>
  </div>`;
// the parts that are moved: the handset's view, the tools of drawing, what belongs to the other ways, the four ways, the action
const PARTS = () => `
  <canvas class="laser-cv" role="img" aria-label="The Violet phone seen from its back, with your drawing on it."></canvas>
  <div class="laser-tools laser-glass">
    <div class="laser-col" role="group" aria-label="line"><p class="laser-cap">line</p>
      <button type="button" class="laser-b" data-line="3" aria-pressed="false" aria-label="fine"><i style="--d:4px"></i></button>
      <button type="button" class="laser-b" data-line="7" aria-pressed="true" aria-label="medium"><i style="--d:8px"></i></button>
      <button type="button" class="laser-b" data-line="16" aria-pressed="false" aria-label="bold"><i style="--d:14px"></i></button>
      <button type="button" class="laser-b" data-line="erase" aria-pressed="false">erase</button>
    </div>
    <div class="laser-col" role="group" aria-label="mirror"><p class="laser-cap">mirror</p>
      <button type="button" class="laser-b" data-sym="1" aria-pressed="false">off</button>
      <button type="button" class="laser-b" data-sym="2" aria-pressed="true" aria-label="two sides" title="two sides">${axes(1)}</button>
      <button type="button" class="laser-b" data-sym="4" aria-pressed="false" aria-label="four sides" title="four sides">${axes(2)}</button>
      <button type="button" class="laser-b" data-sym="8" aria-pressed="false" aria-label="radial" title="radial">${axes(4)}</button>
    </div>
  </div>
  <div class="laser-trays" hidden>
    <div class="laser-pane laser-say" data-pane="say" hidden>
      <div class="laser-strip laser-ideas">${IDEAS.slice(1).map((t) => `<button type="button" class="chip">${t}</button>`).join('')}</div>
      <div class="laser-ask laser-glass"><input class="laser-field" type="text" placeholder="${IDEAS[0]}" aria-label="say what you want on it" spellcheck="false" autocomplete="off" enterkeyhint="go"><button type="button" class="key small quiet" data-mic hidden>speak</button><button type="button" class="key small" data-make>make it</button></div>
    </div>
    <div class="laser-pane laser-pic" data-pane="picture" hidden>
      <div class="laser-strip" data-pick="style" role="group" aria-label="how it is drawn">
        <button type="button" class="chip" data-v="halftone" aria-pressed="true">dots</button><button type="button" class="chip" data-v="lines" aria-pressed="false">lines</button><button type="button" class="chip laser-apart" data-v="invert" aria-pressed="false">invert</button>
      </div>
      <label class="laser-drop laser-glass"><input type="file" accept="image/*"><span>drop a picture here, or choose one</span></label>
    </div>
    <div class="laser-pane laser-ready" data-pane="ready" hidden>
      <div class="laser-tiles laser-glass" role="group" aria-label="drawings">${BACKS.map((b, i) => `<button type="button" class="laser-tile" data-i="${i}" aria-pressed="false" aria-label="${b.name}" title="${b.name}"><canvas width="96" height="210" aria-hidden="true"></canvas></button>`).join('')}</div>
    </div>
  </div>
  <div class="laser-ways laser-glass" role="tablist" aria-label="how to make it"><i aria-hidden="true"></i>${WAYS.map(([m, n], i) => `<button type="button" role="tab" data-m="${m}" aria-selected="${i === 0}">${n}</button>`).join('')}</div>
  <div class="laser-act"><p class="chip laser-note" role="status"></p><button type="button" class="key hot" data-use>use this back</button></div>`;

export default {
  id: 'laser',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    const head = $('h2', el)?.textContent.trim() || 'Design your phone’s back.';
    const body = $('.sec-head .body', el)?.textContent.trim() || 'Draw it, say it, or give a picture. A laser lightens the surface in that shape: you can see it, but you can’t feel it.';
    el.innerHTML = MARKUP(head, body);
    const lay = $('.laser-lay', el), stage = $('.laser-stage', el), side = $('.laser-phone', el), under = $('.laser-under', el), slot = $('.laser-slot', el), foot = $('.laser-foot', el), hit = $('.laser-hit', el), plate = $('.laser-plate', el);
    const parts = document.createElement('div'); parts.innerHTML = PARTS();
    const cv = $('.laser-cv', parts), tools = $('.laser-tools', parts), trays = $('.laser-trays', parts), ways = $('.laser-ways', parts), act = $('.laser-act', parts), tabs = $$('button', ways);
    const turnKey = $('[data-turn]', el), backKey = $('[data-back]', el), undo = $('[data-undo]', el), note = $('.laser-note', act), mq = matchMedia('(max-width: 900px)');

    // ── The drawing. Two layers: `base` is a drawing as it will look (a ready drawing, or one kept earlier); `ink`
    //    is what is drawn over it by hand, from words or from a picture, solid, shown as light as the mark is.
    //    `shown` is the back as it is; `was` the back as it was before a whole drawing came; `out` what the handset
    //    shows (the one going into the other); `lined` is `out` with the mirror's axes and the brush, for the back
    //    that is drawn on.
    const [base, bx] = mk(), [ink, ix] = mk(), [shown, sx] = mk(), [was, wx] = mk(), [out, ox] = mk(), [lined, lx] = mk();
    let variant = 'a', mode = 'draw', role = 'stage', toolOpen = false, turnOn = false;
    let dirty = true, plateDirty = true, backDirty = true, guided = false, fade = null, sway = null, tpx = 2.5;
    let chosen = -1, hasBase = false, brush = 7, erase = false, sym = 2, stroke = null, hover = null;
    const now = () => performance.now() / 1000;
    const marks = (c) => { c.globalAlpha = 1; c.drawImage(base, 0, 0); c.globalAlpha = BURN; c.drawImage(ink, 0, 0); c.globalAlpha = 1; };
    const maps = () => sym === 1 ? [(p) => p] : sym === 2 ? [(p) => p, ([x, y]) => [TW - x, y]] : sym === 4 ? [(p) => p, ([x, y]) => [TW - x, y], ([x, y]) => [x, 2 * CY - y], ([x, y]) => [TW - x, 2 * CY - y]]
      : Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4, co = Math.cos(a), si = Math.sin(a); return ([x, y]) => [CX + (x - CX) * co - (y - CY) * si, CY + (x - CX) * si + (y - CY) * co]; });
    // the helps of drawing: the mirror's axes, and a ring where the brush is and where its mirrors are (px: one pixel of the screen, in the drawing's measures)
    function guide(c, px, lines) {
      c.save(); plain(c);
      if (lines && sym > 1) { c.strokeStyle = mark(0.2); c.lineWidth = px; c.setLineDash([3 * px, 7 * px]); c.beginPath(); c.moveTo(CX, TH * 0.03); c.lineTo(CX, TH * 0.97); if (sym > 2) { c.moveTo(TW * 0.04, CY); c.lineTo(TW * 0.96, CY); } c.stroke(); c.setLineDash([]); }
      if (hover) { c.strokeStyle = mark(0.6); c.lineWidth = px; for (const m of maps()) { const q = m(hover); c.beginPath(); c.arc(q[0], q[1], Math.max(3 * px, (erase ? 26 : brush) / 2), 0, 7); c.stroke(); } }
      c.restore();
    }
    const drawing = () => mode === 'draw' && (role !== 'stage' || !turnOn) && (variant !== 'c' || toolOpen);
    function compose(t) {
      dirty = false; plain(sx); sx.fillStyle = PLATE; sx.fillRect(0, 0, TW, TH); marks(sx); wordmark(sx);
      plain(ox);
      if (fade) { const u = (t - fade.t0) / FADE; ox.drawImage(was, 0, 0); ox.globalAlpha = ease(u); ox.drawImage(shown, 0, 0); ox.globalAlpha = 1; if (u >= 1) fade = null; else dirty = true; }
      else ox.drawImage(shown, 0, 0);
      guided = role === 'stage' && drawing() && (!!hover || !!stroke);
      if (guided) { plain(lx); lx.drawImage(out, 0, 0); guide(lx, tpx, true); }
      backDirty = plateDirty = true;
    }
    // what the back shows now is kept, and what comes is let in softly (call it after the change: `out` still holds the back as it was)
    const soft = (turn) => { dirty = true; if (still) return; plain(wx); wx.drawImage(out, 0, 0); fade = { t0: now() }; if (turn) sway = { t0: now() }; };
    // a whole drawing set at once
    function whole(make) { keep(); if (dirty) compose(now()); make(); for (const c of [bx, ix]) plain(c); soft(true); }

    // ── History, and the action ─────────────────────────────────────────────────────────────────────────────────
    const past = [];
    const say = (text) => { note.textContent = text; note.classList.toggle('laser-on', !!text); };
    function keep() { const [c, x] = mk(); x.drawImage(ink, 0, 0); let b = null; if (hasBase) { b = mk()[0]; b.getContext('2d').drawImage(base, 0, 0); } past.push({ ink: c, base: b, chosen }); if (past.length > 12) past.shift(); undo.disabled = false; say(''); }
    const cards = $$('.laser-card', el), tiles = $$('.laser-tile', parts);
    const pressed = () => { tiles.forEach((b, i) => b.setAttribute('aria-pressed', i === chosen)); cards.forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === chosen)); };
    const wipe = () => { ix.clearRect(0, 0, TW, TH); bx.clearRect(0, 0, TW, TH); hasBase = false; chosen = -1; };
    undo.addEventListener('click', () => { const s = past.pop(); if (!s) return; if (dirty) compose(now()); ix.clearRect(0, 0, TW, TH); ix.drawImage(s.ink, 0, 0); bx.clearRect(0, 0, TW, TH); hasBase = !!s.base; if (s.base) bx.drawImage(s.base, 0, 0); chosen = s.chosen; pressed(); undo.disabled = !past.length; say(''); soft(false); });
    $('[data-clear]', el).addEventListener('click', () => { keep(); if (dirty) compose(now()); wipe(); pressed(); soft(false); });
    $('[data-use]', act).addEventListener('click', () => {
      const [c, x] = mk(); marks(x);
      try { localStorage.setItem('violet-back', c.toDataURL('image/png')); say('it will be on the phone you order'); } catch { say('this drawing is too large to keep in this browser'); return; }
      try { const i = ctx.phone.addDesign(c); ctx.phone.setDesign(i, { user: true }); } catch { /* the handset of the story is not there */ }
    });

    // ── Draw: by hand, with mirrors. On the handset itself (a ray from the pointer through the view's camera onto
    //    the plane of the back, read as a place on the drawing), or on the flat back of design b. ─────────────────
    let G = null;   // the view's camera and the back's mesh, once the view is made
    function onBack(e) {
      if (!G) return null; const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return null;
      G.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); G.rc.setFromCamera(G.ndc, G.camera);
      const ray = G.ray.copy(G.rc.ray).applyMatrix4(G.inv.copy(G.back.matrixWorld).invert()); if (ray.direction.z < 1e-6) return null;   // the back is seen from behind: its outside looks along -z
      const k = -ray.origin.z / ray.direction.z; if (k <= 0) return null;
      const x = ray.origin.x + k * ray.direction.x, y = ray.origin.y + k * ray.direction.y, ax = Math.abs(x), ay = Math.abs(y), hw = FW / 2, hh = FH / 2, rr = PR - PB;
      if (ax > hw || ay > hh || (ax > hw - rr && ay > hh - rr && Math.hypot(ax - hw + rr, ay - hh + rr) > rr)) return null;
      return [((hw - x) / FW) * TW, ((hh - y) / FH) * TH];    // the back's own uv, in the drawing's 640 × 1456
    }
    let geo = null; const pc = plate.getContext('2d');
    // the flat back's canvas is the back's outline (75 : 164); the drawing lies on its flat part, a little inside
    function sizePlate() { const d = Math.min(devicePixelRatio || 1, 2), w = plate.clientWidth, h = plate.clientHeight; if (!w || !h) return; plate.width = Math.round(w * d); plate.height = Math.round(h * d); const ex = (0.24 / 7.5) * plate.width, ey = (0.24 / 16.4) * plate.height; geo = { d, x: ex, y: ey, w: plate.width - 2 * ex, h: plate.height - 2 * ey }; plateDirty = true; }
    new ResizeObserver(sizePlate).observe(plate);
    const onPlate = (e) => { if (!geo) return null; const r = plate.getBoundingClientRect(); return [(((e.clientX - r.left) / r.width) * plate.width - geo.x) / geo.w * TW, (((e.clientY - r.top) / r.height) * plate.height - geo.y) / geo.h * TH]; };
    function drawPlate() {
      if (!geo) return; plateDirty = false; const c = pc, s = geo.w / TW, px = geo.d / s;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, plate.width, plate.height);
      c.save(); c.beginPath(); c.roundRect(geo.x, geo.y, geo.w, geo.h, (0.78 / 7.02) * geo.w); c.clip(); c.setTransform(s, 0, 0, geo.h / TH, geo.x, geo.y);
      c.drawImage(out, 0, 0); if (drawing()) guide(c, px, true); lenses(c, px); c.restore();
    }
    const rub = (a, b) => { for (const c of [ix, bx]) { c.globalCompositeOperation = 'destination-out'; seg(c, a, b, 26, '#000'); c.globalCompositeOperation = 'source-over'; } };
    const dab = (p) => { for (const m of stroke.ms) { const q = m(p); if (erase) rub(q, q); else { ix.fillStyle = INK; ix.beginPath(); ix.arc(q[0], q[1], brush / 2, 0, 7); ix.fill(); } } };
    function hand(target, at) {
      target.addEventListener('pointerdown', (e) => {
        if (!drawing() || e.button > 0) return; const p = at(e); if (!p) return; e.preventDefault();
        try { target.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be held */ }
        keep(); if (fade) { fade = null; compose(now()); } stroke = { last: p, ms: maps() }; hover = p; dab(p); dirty = true;
      });
      target.addEventListener('pointermove', (e) => {
        if (!drawing()) return; const many = stroke && e.getCoalescedEvents ? e.getCoalescedEvents() : [];
        for (const ev of many.length ? many : [e]) { const p = at(ev); hover = p; if (!stroke) continue;
          if (!p) { stroke.last = null; continue; } if (!stroke.last) { stroke.last = p; dab(p); continue; }
          if (Math.hypot(p[0] - stroke.last[0], p[1] - stroke.last[1]) < 1.6) continue;
          for (const m of stroke.ms) { const a = m(stroke.last), b = m(p); if (erase) rub(a, b); else seg(ix, a, b, brush, INK); } stroke.last = p; }
        dirty = true;
      });
      const lift = (e) => { stroke = null; if (e.pointerType !== 'mouse') hover = null; dirty = true; };
      target.addEventListener('pointerup', lift); target.addEventListener('pointercancel', lift); target.addEventListener('pointerleave', () => { if (!stroke) hover = null; dirty = true; });
    }
    hand(hit, onBack); hand(plate, onPlate);
    tools.addEventListener('click', (e) => { const b = e.target.closest('.laser-b'); if (!b) return;
      if (b.dataset.sym) sym = +b.dataset.sym; else { erase = b.dataset.line === 'erase'; if (!erase) brush = +b.dataset.line; }
      $$('.laser-b', b.parentNode).forEach((x) => x.setAttribute('aria-pressed', x === b)); dirty = true; });

    // ── Say it ─────────────────────────────────────────────────────────────────────────────────────────────────
    const field = $('.laser-field', parts); let tries = 0;
    function ask(raw) { const words = raw.toLowerCase().trim(); if (!words) return; const kind = (READS.find(([re]) => re.test(words)) || [0, 'field'])[1], r = rand(hash(words) + tries++);
      whole(() => { wipe(); ix.save(); DRAW[kind](ix, r, words, raw.trim()); ix.restore(); }); pressed(); }
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ask(field.value || field.placeholder); } });
    $('[data-make]', parts).addEventListener('click', () => ask(field.value || field.placeholder));
    $('.laser-ideas', parts).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; field.value = b.textContent; ask(b.textContent); });
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) { const mic = $('[data-mic]', parts); mic.hidden = false; mic.addEventListener('click', () => { const rec = new SR(); rec.lang = 'en-US'; mic.textContent = 'listening'; rec.onresult = (e) => { field.value = e.results[0][0].transcript; ask(field.value); }; rec.onend = () => { mic.textContent = 'speak'; }; try { rec.start(); } catch { mic.textContent = 'speak'; } }); }

    // ── A picture, turned into marks: dots that grow with the light, or lines that swell with it ───────────────
    let pic = null, style = 'halftone', invert = false; const drop = $('.laser-drop', parts);
    function fromPicture() {
      if (!pic) return;
      whole(() => {
        const bw = 480, bh = bw * (pic.height / pic.width), [, tc] = mk(); tc.fillStyle = '#000'; tc.fillRect(0, 0, TW, TH); tc.drawImage(pic, CX - bw / 2, 770 - bh / 2, bw, bh);
        const d = tc.getImageData(0, 0, TW, TH).data, lum = (x, y) => { const i = ((y | 0) * TW + (x | 0)) * 4, v = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255; return invert ? 1 - v : v; };
        const x0 = Math.max(40, CX - bw / 2), x1 = Math.min(TW - 40, CX + bw / 2), y0 = Math.max(150, 770 - bh / 2), y1 = Math.min(1160, 770 + bh / 2);
        wipe(); ix.fillStyle = ix.strokeStyle = INK; ix.globalAlpha = 1;
        if (style === 'halftone') { const p = 7; for (let y = y0; y < y1; y += p) for (let x = x0 + ((Math.round((y - y0) / p) % 2) * p) / 2; x < x1; x += p) { const v = lum(x, y), rr = p * 0.62 * Math.pow(v, 0.9); if (rr > 0.45) { ix.beginPath(); ix.arc(x, y, rr, 0, 7); ix.fill(); } } }
        else for (let y = y0; y < y1; y += 6) for (let x = x0; x < x1; x += 2) { const v = lum(x, y); if (v > 0.08) ix.fillRect(x, y - v * 2.4, 2, v * 4.8); }
      }); pressed();
    }
    function take(file) { if (!file || !file.type.startsWith('image/')) return; const im = new Image(); im.onload = () => { pic = im; fromPicture(); URL.revokeObjectURL(im.src); $('span', drop).textContent = file.name; }; im.src = URL.createObjectURL(file); }
    $('input', drop).addEventListener('change', (e) => take(e.target.files[0]));
    // a picture may be let fall anywhere on the card while this way is on
    for (const ev of ['dragenter', 'dragover']) stage.addEventListener(ev, (e) => { if (mode !== 'picture') return; e.preventDefault(); drop.classList.add('laser-over'); });
    for (const ev of ['dragleave', 'drop']) stage.addEventListener(ev, (e) => { if (mode !== 'picture') return; e.preventDefault(); drop.classList.remove('laser-over'); if (ev === 'drop') take(e.dataTransfer.files[0]); });
    $('[data-pick="style"]', parts).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.v === 'invert') { invert = !invert; b.setAttribute('aria-pressed', invert); } else { style = b.dataset.v; $$('button:not(.laser-apart)', e.currentTarget).forEach((x) => x.setAttribute('aria-pressed', x === b)); } fromPicture(); });

    // ── The ready drawings: as small tiles over the foot of the card (a, b) and as tall cards in a row (c). Each is
    //    drawn once, one a frame, when either is first wanted. ──────────────────────────────────────────────────
    const row = $('.laser-row', el), ready = cards.filter((b) => +b.dataset.i >= 0); let thumbs = 0, thumbing = false;
    function thumb(i) { const [t, tc] = mk(), [half, hc] = mk(TW / 2, TH / 2); tc.fillStyle = PLATE; tc.fillRect(0, 0, TW, TH); tc.save(); BACKS[i].draw(tc); tc.restore(); plain(tc); wordmark(tc); lenses(tc, 1.5);
      hc.imageSmoothingQuality = 'high'; hc.drawImage(t, 0, 0, TW / 2, TH / 2);
      for (const [b, from] of [[tiles[i], half], [ready[i], t]]) { const cvs = $('canvas', b), c = cvs.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(from, 0, 0, cvs.width, cvs.height); b.classList.add('laser-drawn'); } }
    function makeThumbs() { if (thumbing || thumbs >= BACKS.length) return; thumbing = true; document.fonts.ready.then(() => { const stop = frame(() => { thumb(thumbs++); if (thumbs >= BACKS.length) { thumbing = false; stop(); } }); }); }
    const choose = (i) => { whole(() => { wipe(); bx.save(); BACKS[i].draw(bx); bx.restore(); hasBase = true; chosen = i; }); pressed(); };
    // a row that is moved sideways: by the wheel or the finger as it is, by dragging with the mouse, by the arrow keys
    function sideways(box) { let d = null;
      box.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button > 0) return; d = { x: e.clientX, s: box.scrollLeft, moved: false }; });
      addEventListener('pointermove', (e) => { if (!d) return; const dx = e.clientX - d.x; if (!d.moved && Math.abs(dx) < 6) return; d.moved = true; box.classList.add('laser-pulled'); box.scrollLeft = d.s - dx; });
      addEventListener('pointerup', () => { if (!d) return; if (d.moved) { box.classList.remove('laser-pulled'); box.dataset.moved = '1'; setTimeout(() => { delete box.dataset.moved; }, 0); } d = null; });
      box.addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); const one = box.firstElementChild; box.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * ((one?.offsetWidth || 200) + 8), behavior: still ? 'auto' : 'smooth' }); }); }
    const strip = $('.laser-tiles', parts); sideways(strip); sideways(row);
    strip.addEventListener('click', (e) => { const b = e.target.closest('.laser-tile'); if (b && !strip.dataset.moved) choose(+b.dataset.i); });
    row.addEventListener('click', (e) => { const b = e.target.closest('.laser-card'); if (!b || row.dataset.moved) return; const i = +b.dataset.i; if (i < 0) openTool('draw', true); else choose(i); });
    const pads = $$('.paddle', el), ends = () => { pads[0].disabled = row.scrollLeft < 4; pads[1].disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 4; };
    row.addEventListener('scroll', ends, { passive: true }); new ResizeObserver(ends).observe(row);
    $('.laser-paddles', el).addEventListener('click', (e) => { const b = e.target.closest('.paddle'); if (b) row.scrollBy({ left: +b.dataset.go * (cards[0].offsetWidth + 8), behavior: still ? 'auto' : 'smooth' }); });
    $('.laser-cways', el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) openTool(b.dataset.m, false); });
    backKey.addEventListener('click', () => { toolOpen = false; place(); });
    // c: the tool comes in place of the row. "your own" begins on an empty back when a ready drawing was on it
    function openTool(m, fresh) { if (fresh && chosen >= 0) { keep(); if (dirty) compose(now()); wipe(); pressed(); soft(false); } toolOpen = true; mode = m; place(); if (m === 'say') field.focus({ preventScroll: true }); }

    // ── The ways, and where everything lies ─────────────────────────────────────────────────────────────────────
    const goal = { t: 40, b: 96, s: 150 }, cur = { t: 40, b: 96, s: 150 }; let snap = true;   // what the handset keeps clear of in its card: above, below, at the sides
    function measure() {
      const narrow = mq.matches, k = lay.dataset.k, h = stage.clientHeight, over = foot.childElementCount ? h - foot.offsetTop : 0;
      if (role === 'stage') { goal.t = narrow ? 60 : clamp(h * 0.055, 24, 44); goal.b = narrow ? 20 : over + 20; goal.s = narrow ? 16 : 150; }
      else { goal.t = goal.b = Math.round(side.clientHeight * 0.085); goal.s = 24; }
      if (k === 'b') { const t = narrow ? 60 : 64, b = narrow ? 20 : 64, open = !narrow && !trays.hidden ? over + 16 : b; stage.style.setProperty('--pt', `${t}px`); stage.style.setProperty('--pb', `${b}px`); stage.style.setProperty('--pk', clamp((h - t - open) / Math.max(1, h - t - b), 0.3, 1).toFixed(4)); }
    }
    function place() {
      const narrow = mq.matches, k = variant === 'c' ? (toolOpen ? 'tool' : 'shelf') : variant, on = k === 'a' || k === 'tool'; lay.dataset.k = k;
      if (variant === 'c' && mode === 'ready') mode = 'draw';
      role = on ? 'stage' : k === 'b' ? 'swing' : 'rest'; const home = on ? stage : side; if (cv.parentNode !== home) { home.prepend(cv); snap = true; }
      (narrow ? slot : stage).append(tools); (narrow ? slot : foot).append(trays); (narrow || k === 'b' ? under : foot).append(ways); (k === 'shelf' ? lay : narrow || k === 'b' ? under : stage).append(act);
      // what is on
      tabs.forEach((x) => x.setAttribute('aria-selected', x.dataset.m === mode)); ways.style.setProperty('--i', WAYS.findIndex(([m]) => m === mode)); ways.style.setProperty('--n', variant === 'c' ? 3 : 4); tabs[3].hidden = variant === 'c';
      tools.hidden = mode !== 'draw'; trays.hidden = mode === 'draw'; $$('[data-pane]', trays).forEach((p) => { p.hidden = p.dataset.pane !== mode; });
      if (mode !== 'draw') turnOn = false; turnKey.hidden = !(on && mode === 'draw'); turnKey.setAttribute('aria-pressed', turnOn); backKey.hidden = variant !== 'c';
      plate.hidden = k !== 'b'; hit.hidden = !(on && mode === 'draw' && !turnOn); stage.toggleAttribute('data-drag', on && !drawing()); stage.dataset.mode = mode;
      if (k === 'shelf' || mode === 'ready') makeThumbs(); if (k === 'b') sizePlate();
      hover = null; stroke = null; dirty = true; pressed(); measure(); ends();
    }
    ways.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.dataset.m === mode) return; mode = b.dataset.m; place(); if (mode === 'say' && !mq.matches) field.focus({ preventScroll: true }); });
    turnKey.addEventListener('click', () => { turnOn = !turnOn; place(); });
    mq.addEventListener('change', place); new ResizeObserver(measure).observe(stage); new ResizeObserver(measure).observe(side); new ResizeObserver(measure).observe(foot);

    // ── The handset in calm light. In a it stands straight, its back to the viewer, and is drawn on; with "turn" on
    //    (or in another way than drawing) it is turned by dragging. In b it turns very slowly to and fro; in c it rests. ──
    const turn = { yaw: 0, vel: 0, drag: null, idle: 9, home: false }; let pose = 0, hitWas = '';
    const free = () => role !== 'stage' || !drawing();
    cv.addEventListener('pointerdown', (e) => { if (e.button > 0 || !free()) return; try { cv.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be held */ } turn.drag = { x: e.clientX, t: performance.now() }; turn.vel = 0; turn.home = false; cv.parentNode.classList.add('laser-held'); });
    cv.addEventListener('pointermove', (e) => { const d = turn.drag; if (!d) return; const t = performance.now(), dx = (e.clientX - d.x) * 0.008, dt = Math.max(4, t - d.t) / 1000; turn.yaw += dx; turn.vel = turn.vel * 0.4 + (dx / dt) * 0.6; d.x = e.clientX; d.t = t; });
    const release = (e) => { const d = turn.drag; if (!d) return; turn.drag = null; turn.idle = 0; stage.classList.remove('laser-held'); side.classList.remove('laser-held'); if (still || e.type === 'pointercancel' || performance.now() - d.t > 90) turn.vel = 0; turn.vel = clamp(turn.vel, -12, 12); };
    cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
    ctx.views.add(cv, (view, T) => ({ scene: new T.THREE.Scene(), camera: T.cam(FOV, 0, 0, 60), tick() {}, lazy() {
      const THREE = T.THREE, scene = T.lit(), [key, rim, sky] = scene.children, hs = T.handset(0), tan = Math.tan((FOV * Math.PI) / 360), camera = T.cam(FOV, 0, 0, 60), v3 = new THREE.Vector3();
      // calm light: little of the studio's lamps in the reflections, one broad light from the front left, a soft one from everywhere
      scene.environmentIntensity = 0.3; key.color.set(0xffffff); key.intensity = 1.7; key.position.set(-10, 9, 26); rim.intensity = 0.5; sky.intensity = 0.9;
      const m = hs.P.parts.back.material; m.roughness = 0.66; m.clearcoat = 0.16; m.clearcoatRoughness = 0.6; m.envMapIntensity = 0.7; m.needsUpdate = true;
      hs.show(Object.assign(new Image(), { src: '/screens/home-dark.png' })); scene.add(hs.group); hs.setBack(out); snap = true;
      G = { camera, back: hs.P.parts.back, rc: new THREE.Raycaster(), ndc: new THREE.Vector2(), inv: new THREE.Matrix4(), ray: new THREE.Ray() };
      return { scene, camera, tick(t, dt) {
        // the handset fills what the pills leave free of its card, and moves softly when that changes
        const w = cv.clientWidth || 1, h = cv.clientHeight || 1, e = snap || still ? 1 : 1 - Math.exp(-dt / 0.14); for (const k of ['t', 'b', 's']) cur[k] += (goal[k] - cur[k]) * e;
        const ah = Math.max(60, h - cur.t - cur.b), aw = Math.max(40, w - 2 * cur.s), vis = Math.max((PH * h) / ah, ((PW + 0.5) * h) / aw), z = vis / (2 * tan), cy = ((cur.t - cur.b) / 2) * (vis / h);
        camera.position.set(0, cy, z); camera.lookAt(0, cy, 0); tpx = (TH * vis) / (FH * h);
        if (turn.drag) turn.idle = 0;
        else { turn.idle += dt; const rest = Math.round(turn.yaw / TAU) * TAU; if (!free() || (turn.idle > IDLE && !(role === 'stage' && turnOn))) turn.home = true;
          if (turn.home && still) { turn.yaw = rest; turn.vel = 0; turn.home = false; } else if (turn.home) { turn.vel += (-20 * (turn.yaw - rest) - 9 * turn.vel) * dt; if (Math.abs(turn.yaw - rest) < 4e-4 && Math.abs(turn.vel) < 4e-3) { turn.yaw = rest; turn.vel = 0; turn.home = false; turn.idle = 0; } } else turn.vel *= Math.exp(-dt / 0.33);
          turn.yaw += turn.vel * dt; }
        const P = role === 'swing' ? SWING : role === 'rest' ? REST : null, want = P ? P.mid + P.a * Math.sin((t * TAU) / P.T) : 0; pose += (want - pose) * (snap || still ? 1 : 1 - Math.exp(-dt / 0.5)); snap = false;
        // as a whole drawing comes, the handset turns a little, once, and back: the light goes over the marks
        let sw = 0; if (sway) { const u = (now() - sway.t0) / SWAY.T; if (u >= 1) sway = null; else sw = SWAY.a * Math.sin(Math.PI * u) ** 2; }
        hs.group.rotation.set(P ? 0.035 : 0, Math.PI + pose + turn.yaw + sw, 0);
        // where the back is in the card: there the pointer draws (and a finger beside it still moves the page)
        if (role === 'stage' && !hit.hidden) { hs.group.updateMatrixWorld(); camera.updateMatrixWorld(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
          for (const a of [-1, 1]) for (const b of [-1, 1]) { v3.set((a * PW) / 2, (b * PH) / 2, -PD / 2).applyMatrix4(hs.group.matrixWorld).project(camera); const x = ((v3.x + 1) / 2) * w, y = ((1 - v3.y) / 2) * h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
          const r = [x0, y0, x1 - x0, y1 - y0].map(Math.round); if (r.join() !== hitWas) { hitWas = r.join(); hit.style.transform = `translate(${r[0]}px, ${r[1]}px)`; hit.style.width = `${r[2]}px`; hit.style.height = `${r[3]}px`; } }
        if (backDirty) { backDirty = false; hs.setBack(guided ? lined : out); } hs.paint();
      } };
    } }));

    // ── One loop: what changed is drawn again; a drawing that is coming goes on coming ───────────────────────────
    frame(() => { if (dirty) compose(now()); if (plateDirty && lay.dataset.k === 'b') drawPlate(); });
    // the design is chosen with the layout keys; what is on the back stays
    ctx.onLayout((v) => { variant = v; toolOpen = false; if (v === 'c' && mode !== 'draw') mode = 'draw'; place(); });
    // begin with what was kept last time, or with a first drawing. It is simply there.
    document.fonts.ready.then(() => {
      const first = () => { DRAW.mountains(ix, rand(11), 'mountains moon'); plain(ix); dirty = true; };
      let kept = null; try { kept = localStorage.getItem('violet-back'); } catch { /* nothing kept */ }
      if (kept) { const im = new Image(); im.onload = () => { bx.drawImage(im, 0, 0, TW, TH); hasBase = true; dirty = true; }; im.onerror = first; im.src = kept; } else first();
    });
  },
};
