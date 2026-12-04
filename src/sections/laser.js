// Design your phone's back, in the page: a tool. The back is large, the tools stand at fixed places at its edges and
// there is one action. Four ways, one at a time (choose · draw · say it · a picture); the tool bar (line widths, erase,
// mirror, undo, clear; for a picture: dots, lines, invert) belongs to "draw" and "a picture" only.
//   a  a workbench: one very large container, the phone in its middle as large as the height allows, the ways as a pill
//      at the top, the tool rail at the phone's left, the way's own thing (the drawings as a strip of thumbnails, the
//      field, the drop area) at the right, the action at the lower right
//   b  two phones: at the left the back flat and exact, to work on; at the right the lit handset turning slowly with the
//      same drawing (drag it to turn it); every control in one bar under the two
//   c  a configurator: the phone fills the left third of one container; the rest is one calm panel that changes with
//      the way (large tiles · large tools · a large field · a drop area)
// What is drawn is light marks on the dark plate, as it will be engraved; a stroke is on the back at once. While
// mirror is on its axis shows as a faint line; the brush and the eraser show their size as a ring under the pointer.
// The handset's view is a box of its own in the phone's proportions, never above 940 px tall: the shared renderer
// holds at most 2880 × 1900 pixels, and a larger view was drawn at one size and shown at another, stretched.
import './laser.css';
import { TW, TH, W as PW, H as PH, FW, FH, R as PR, B as PB, PLATE, mark, RINGS, wordmark, rand } from '../model.js';
import { BACKS } from '../patterns.js';
import { $, $$, clamp, still, frame } from '../kit.js';

const INK = '#eceae2', BURN = 0.62, CX = TW / 2, CY = 700, TAU = Math.PI * 2, ERASE = 40;
const FADE = 0.5;                                   // seconds: a whole drawing coming as the one before goes
const SWAY = { a: 0.1, T: 1.1 };                    // the turn as it comes (6 degrees, there and back) and its seconds
const SWING = { mid: -0.3, a: 0.42, T: 30 };        // b: the lit handset's slow turn to and fro
const FOV = 22, IDLE = 2.6;                         // the camera; seconds after which a handset that was turned comes back
const WAYS = [['choose', 'choose', 'Pick one of the drawings.'], ['draw', 'draw', 'Draw on the back yourself.'], ['say', 'say it', 'Describe it in a few words.'], ['picture', 'a picture', 'Give a picture. It becomes dots or lines.']];
const IDEAS = ['mountains under a full moon', 'waves', 'a circuit', 'orbits', 'a sun', 'a flower', 'my name: Ada'];
const HEAD = 'Design your phone’s back.', BODY = 'Pick a drawing, draw one, describe one or give a picture. It is engraved on the back of the phone you order.';
const KEEP = 'keep this back', KEPT = 'kept for your order', LARGE = 'too large to keep here', DROP = 'drop a picture here, or choose one';
const mk = (w = TW, h = TH) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// the site's one ease, cubic-bezier(0.2, 0, 0, 1), for what is drawn on a canvas
const ease = (x) => { x = clamp(x); let s = x; for (let i = 0; i < 6; i++) { const d = 0.6 * (1 - s) * (1 - 3 * s) + 3 * s * s; if (Math.abs(d) < 1e-5) break; s = clamp(s - (0.6 * s * (1 - s) * (1 - s) + s * s * s - x) / d); } return 3 * s * s - 2 * s * s * s; };
const seg = (c, a, b, w, style) => { c.strokeStyle = style; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
const plain = (c) => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
const lenses = (c, px) => { for (const k of RINGS) { c.beginPath(); c.arc(k.x, k.y, k.r, 0, 7); c.fillStyle = 'rgba(6, 6, 7, 0.55)'; c.fill(); c.lineWidth = px; c.strokeStyle = mark(0.14); c.stroke(); } };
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
// the mirror's axes as a small sign: one line, a cross, a star
const axes = (n) => `<svg viewBox="0 0 20 20" aria-hidden="true">${Array.from({ length: n }, (_, k) => { const a = Math.PI / 2 + (k * Math.PI) / n, x = 6.5 * Math.cos(a), y = 6.5 * Math.sin(a); return `<line x1="${(10 - x).toFixed(2)}" y1="${(10 - y).toFixed(2)}" x2="${(10 + x).toFixed(2)}" y2="${(10 + y).toFixed(2)}"/>`; }).join('')}</svg>`;
const tool = (attr, inner, on = false, label = '') => `<button type="button" class="laser-b" ${attr} aria-pressed="${on}"${label ? ` aria-label="${label}" title="${label}"` : ''}>${inner}</button>`;

const MARKUP = `
  <header class="sec-head keyed"><h2>${HEAD}</h2><div class="layouts" data-layouts="laser"></div><p class="body">${BODY}</p></header>
  <div class="laser-lay" data-mode="choose">
    <div class="laser-stage">
      <div class="laser-ph"><canvas class="laser-cv" role="img" aria-label="The Violet phone seen from its back, with your drawing on it."></canvas></div>
      <canvas class="laser-plate" role="img" aria-label="The back of the Violet phone, flat, with your drawing on it."></canvas>
    </div>
    <div class="laser-live"><p class="chip laser-tip">drag to turn</p></div>
    <div class="laser-ctl">
      <div class="laser-ways" role="tablist" aria-label="how to make it"><i aria-hidden="true"></i>${WAYS.map(([m, n], i) => `<button type="button" role="tab" data-m="${m}" aria-selected="${i === 0}">${n}</button>`).join('')}</div>
      <div class="laser-tools" role="toolbar" aria-label="tools">
        <div class="laser-grp" data-for="draw" role="group" aria-label="line"><span class="laser-cap">line</span>
          ${tool('data-line="3"', '<i style="--d:4px"></i>', false, 'fine')}${tool('data-line="7"', '<i style="--d:8px"></i>', true, 'medium')}${tool('data-line="16"', '<i style="--d:14px"></i>', false, 'bold')}${tool('data-line="erase"', 'erase')}
        </div>
        <div class="laser-grp" data-for="draw" role="group" aria-label="mirror"><span class="laser-cap">mirror</span>
          ${tool('data-sym="1"', 'off')}${tool('data-sym="2"', axes(1), true, 'two sides')}${tool('data-sym="4"', axes(2), false, 'four sides')}${tool('data-sym="8"', axes(4), false, 'all round')}
        </div>
        <div class="laser-grp" data-for="picture" role="group" aria-label="how the picture is drawn"><span class="laser-cap">drawn as</span>
          ${tool('data-style="halftone"', 'dots', true)}${tool('data-style="lines"', 'lines')}${tool('data-invert', 'invert')}
        </div>
        <div class="laser-grp" role="group" aria-label="steps"><span class="laser-cap">steps</span>
          <button type="button" class="laser-b" data-undo disabled>undo</button><button type="button" class="laser-b" data-clear>clear</button>
        </div>
      </div>
      <div class="laser-panel">
        <div class="laser-pane" data-pane="choose"><div class="laser-tiles" role="group" aria-label="drawings">${BACKS.map((b, i) => `<button type="button" class="laser-tile" data-i="${i}" aria-pressed="false" aria-label="${b.name}" title="${b.name}"><canvas width="224" height="510" aria-hidden="true"></canvas></button>`).join('')}</div></div>
        <div class="laser-pane" data-pane="say">
          <div class="laser-ask"><input class="laser-field" type="text" placeholder="${IDEAS[0]}" aria-label="say what you want on it" spellcheck="false" autocomplete="off" enterkeyhint="go"><span class="laser-askkeys"><button type="button" class="key small quiet" data-mic hidden>speak</button><button type="button" class="key small" data-make>make it</button></span></div>
          <div class="laser-ideas" role="group" aria-label="ideas">${IDEAS.slice(1).map((t) => `<button type="button" class="chip">${t}</button>`).join('')}</div>
        </div>
        <div class="laser-pane" data-pane="picture"><label class="laser-drop"><input type="file" accept="image/*"><span>${DROP}</span></label><p class="laser-line">it stays in your browser</p></div>
      </div>
      <p class="laser-hint"></p>
      <div class="laser-act"><p class="laser-note" role="status"></p><button type="button" class="key big" data-use>${KEEP}</button></div>
    </div>
  </div>`;

export default {
  id: 'laser',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    el.innerHTML = MARKUP;
    const lay = $('.laser-lay', el), stage = $('.laser-stage', el), live = $('.laser-live', el), ph = $('.laser-ph', el), cv = $('.laser-cv', el), plate = $('.laser-plate', el);
    const ways = $('.laser-ways', el), tabs = $$('button', ways), panes = $$('.laser-pane', el), tools = $('.laser-tools', el), hint = $('.laser-hint', el), note = $('.laser-note', el), useKey = $('[data-use]', el);
    const field = $('.laser-field', el), strip = $('.laser-tiles', el), tiles = $$('.laser-tile', el), undoKey = $('[data-undo]', el), drop = $('.laser-drop', el), mq = matchMedia('(max-width: 900px)');

    // ── The drawing. `base` is a drawing as it will look (a ready one, or one kept earlier); `ink` is what is drawn
    //    over it by hand, from words or from a picture. `shown` is the back as it is; `was` the back before a whole
    //    drawing came; `out` what the back shows (the one going into the other); `lined` is `out` with the mirror's
    //    axes and the ring of the brush, for the handset that is drawn on.
    const [base, bx] = mk(), [ink, ix] = mk(), [shown, sx] = mk(), [was, wx] = mk(), [out, ox] = mk(), [lined, lx] = mk();
    let variant = 'a', mode = 'choose', dirty = true, backDirty = true, plateDirty = true, guided = false, fade = null, sway = null, snap = true, tpx = 2.5;
    let chosen = -1, hasBase = false, brush = 7, erase = false, sym = 2, stroke = null, hover = null;
    const now = () => performance.now() / 1000, flat = () => variant === 'b', drawing = () => mode === 'draw';
    const marks = (c) => { c.globalAlpha = 1; c.drawImage(base, 0, 0); c.globalAlpha = BURN; c.drawImage(ink, 0, 0); c.globalAlpha = 1; };
    const maps = () => sym === 1 ? [(p) => p] : sym === 2 ? [(p) => p, ([x, y]) => [TW - x, y]] : sym === 4 ? [(p) => p, ([x, y]) => [TW - x, y], ([x, y]) => [x, 2 * CY - y], ([x, y]) => [TW - x, 2 * CY - y]]
      : Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4, co = Math.cos(a), si = Math.sin(a); return ([x, y]) => [CX + (x - CX) * co - (y - CY) * si, CY + (x - CX) * si + (y - CY) * co]; });
    // the helps of drawing: the mirror's axes as faint lines while it is on, and a ring as large as the brush or the
    // eraser where the pointer is and where its mirrors are (px: one pixel of the screen, in the drawing's measures)
    function guide(c, px) {
      c.save(); plain(c);
      if (sym > 1) { c.strokeStyle = mark(0.26); c.lineWidth = px; c.beginPath(); c.moveTo(CX, TH * 0.03); c.lineTo(CX, TH * 0.97); if (sym > 2) { c.moveTo(TW * 0.04, CY); c.lineTo(TW * 0.96, CY); }
        if (sym > 4) for (const s of [-1, 1]) { c.moveTo(CX - 290, CY - s * 290); c.lineTo(CX + 290, CY + s * 290); } c.stroke(); }
      if (hover) { const r = Math.max(3 * px, (erase ? ERASE : brush) / 2), ms = maps(); c.lineWidth = px * 1.25; ms.forEach((m, k) => { const q = m(hover); c.strokeStyle = mark(k ? 0.4 : 0.9); c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.stroke(); }); }
      c.restore();
    }
    function compose(t) {
      dirty = false; plain(sx); sx.fillStyle = PLATE; sx.fillRect(0, 0, TW, TH); marks(sx); wordmark(sx);
      plain(ox);
      if (fade) { const u = (t - fade.t0) / FADE; ox.drawImage(was, 0, 0); ox.globalAlpha = ease(u); ox.drawImage(shown, 0, 0); ox.globalAlpha = 1; if (u >= 1) fade = null; else dirty = true; }
      else ox.drawImage(shown, 0, 0);
      guided = drawing() && !flat(); if (guided) { plain(lx); lx.drawImage(out, 0, 0); guide(lx, tpx); }
      backDirty = plateDirty = true;
    }
    // what the back shows now is kept, and what comes is let in softly
    const soft = (turn) => { dirty = true; if (still) return; plain(wx); wx.drawImage(out, 0, 0); fade = { t0: now() }; if (turn) sway = { t0: now() }; };
    const say = (text) => { note.textContent = text; useKey.textContent = text || KEEP; useKey.classList.toggle('laser-kept', text === KEPT); };
    const pressed = () => tiles.forEach((b, i) => b.setAttribute('aria-pressed', i === chosen));
    const wipe = () => { ix.clearRect(0, 0, TW, TH); bx.clearRect(0, 0, TW, TH); hasBase = false; chosen = -1; };

    // ── Steps back, and the action
    const past = [];
    function keep() { const [c, x] = mk(); x.drawImage(ink, 0, 0); let b = null; if (hasBase) { b = mk()[0]; b.getContext('2d').drawImage(base, 0, 0); } past.push({ ink: c, base: b, chosen }); if (past.length > 10) past.shift(); undoKey.disabled = false; say(''); }
    // a whole drawing set at once
    function whole(make, turn = true) { keep(); if (dirty) compose(now()); make(); for (const c of [bx, ix]) plain(c); soft(turn); pressed(); }
    const choose = (i) => whole(() => { wipe(); bx.save(); BACKS[i].draw(bx); bx.restore(); hasBase = true; chosen = i; });
    undoKey.addEventListener('click', () => { const s = past.pop(); if (!s) return; if (dirty) compose(now()); ix.clearRect(0, 0, TW, TH); ix.drawImage(s.ink, 0, 0); bx.clearRect(0, 0, TW, TH); hasBase = !!s.base; if (s.base) bx.drawImage(s.base, 0, 0); chosen = s.chosen; pressed(); undoKey.disabled = !past.length; say(''); soft(false); });
    $('[data-clear]', el).addEventListener('click', () => whole(wipe, false));
    useKey.addEventListener('click', () => {
      const [c, x] = mk(); marks(x);
      try { localStorage.setItem('violet-back', c.toDataURL('image/png')); say(KEPT); } catch { say(LARGE); return; }
      try { const i = ctx.phone.addDesign(c); ctx.phone.setDesign(i, { user: true }); } catch { /* the handset of the story is not there */ }
    });

    // ── Draw, by hand, with mirrors. On the handset itself (a ray from the pointer through the view's camera onto
    //    the plane of the back, read as a place on the drawing), or on the flat back of b.
    let G = null;   // the view's camera and the back's mesh, once the view is made
    function onBack(e) {
      if (!G) return null; const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return null;
      G.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); G.rc.setFromCamera(G.ndc, G.camera);
      const ray = G.ray.copy(G.rc.ray).applyMatrix4(G.inv.copy(G.back.matrixWorld).invert()); if (ray.direction.z < 1e-6) return null;
      const k = -ray.origin.z / ray.direction.z; if (k <= 0) return null;
      const x = ray.origin.x + k * ray.direction.x, y = ray.origin.y + k * ray.direction.y, ax = Math.abs(x), ay = Math.abs(y), hw = FW / 2, hh = FH / 2, rr = PR - PB;
      if (ax > hw || ay > hh || (ax > hw - rr && ay > hh - rr && Math.hypot(ax - hw + rr, ay - hh + rr) > rr)) return null;
      return [((hw - x) / FW) * TW, ((hh - y) / FH) * TH];
    }
    // the flat back's canvas is the phone's outline (75 : 164) at the pixels of the screen; the drawing lies on its flat part, a little inside
    let geo = null; const pc = plate.getContext('2d');
    function sizePlate() { const d = Math.min(devicePixelRatio || 1, 3), w = plate.clientWidth, h = plate.clientHeight; if (!w || !h) return; plate.width = Math.round(w * d); plate.height = Math.round(h * d); const ex = (PB / PW) * plate.width, ey = (PB / PH) * plate.height; geo = { d, x: ex, y: ey, w: plate.width - 2 * ex, h: plate.height - 2 * ey }; plateDirty = true; }
    new ResizeObserver(sizePlate).observe(plate);
    const onPlate = (e) => { if (!geo) return null; const r = plate.getBoundingClientRect(), x = (((e.clientX - r.left) / r.width) * plate.width - geo.x) / geo.w * TW, y = (((e.clientY - r.top) / r.height) * plate.height - geo.y) / geo.h * TH; return x < 0 || y < 0 || x > TW || y > TH ? null : [x, y]; };
    function drawPlate() {
      if (!geo) return; plateDirty = false; const c = pc, s = geo.w / TW, px = geo.d / s;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, plate.width, plate.height);
      c.fillStyle = '#0b0b0c'; c.beginPath(); c.roundRect(0, 0, plate.width, plate.height, (PR / PW) * plate.width); c.fill();     // the phone's edge
      c.save(); c.beginPath(); c.roundRect(geo.x, geo.y, geo.w, geo.h, ((PR - PB) / FW) * geo.w); c.clip(); c.setTransform(s, 0, 0, geo.h / TH, geo.x, geo.y);
      c.imageSmoothingQuality = 'high'; c.drawImage(out, 0, 0); if (drawing()) guide(c, px); lenses(c, px); c.restore();
    }
    const rub = (a, b) => { for (const c of [ix, bx]) { c.globalCompositeOperation = 'destination-out'; seg(c, a, b, ERASE, '#000'); c.globalCompositeOperation = 'source-over'; } };
    const dab = (p) => { for (const m of stroke.ms) { const q = m(p); if (erase) rub(q, q); else { ix.fillStyle = INK; ix.beginPath(); ix.arc(q[0], q[1], brush / 2, 0, 7); ix.fill(); } } };
    function hand(target, at, can) {
      target.addEventListener('pointerdown', (e) => {
        if (!can() || e.button > 0) return; const p = at(e); if (!p) return; e.preventDefault();
        try { target.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be held */ }
        keep(); if (fade) { fade = null; compose(now()); } if (chosen >= 0) { chosen = -1; pressed(); }
        stroke = { last: p, ms: maps() }; hover = p; dab(p); dirty = true;
      });
      target.addEventListener('pointermove', (e) => {
        if (!can()) return; const many = stroke && e.getCoalescedEvents ? e.getCoalescedEvents() : [];
        for (const ev of many.length ? many : [e]) { const p = at(ev); hover = p; if (!stroke) continue;
          if (!p) { stroke.last = null; continue; } if (!stroke.last) { stroke.last = p; dab(p); continue; }
          if (Math.hypot(p[0] - stroke.last[0], p[1] - stroke.last[1]) < 1.6) continue;
          for (const m of stroke.ms) { const a = m(stroke.last), b = m(p); if (erase) rub(a, b); else seg(ix, a, b, brush, INK); } stroke.last = p; }
        dirty = true;
      });
      const lift = (e) => { stroke = null; if (e.pointerType !== 'mouse') hover = null; dirty = true; };
      target.addEventListener('pointerup', lift); target.addEventListener('pointercancel', lift); target.addEventListener('pointerleave', () => { if (!stroke) { hover = null; dirty = true; } });
    }
    hand(cv, onBack, () => drawing() && !flat()); hand(plate, onPlate, drawing);
    tools.addEventListener('click', (e) => { const b = e.target.closest('.laser-b'); if (!b) return; const d = b.dataset;
      if ('undo' in d || 'clear' in d) return;
      if ('invert' in d) { invert = !invert; b.setAttribute('aria-pressed', invert); fromPicture(); return; }
      if (d.style) { style = d.style; $$('[data-style]', tools).forEach((x) => x.setAttribute('aria-pressed', x === b)); fromPicture(); return; }
      if (d.sym) sym = +d.sym; else { erase = d.line === 'erase'; if (!erase) brush = +d.line; }
      $$('.laser-b', b.parentNode).forEach((x) => x.setAttribute('aria-pressed', x === b)); dirty = true; });

    // ── Say it: one field. Its ideas pass as its placeholder while it is empty, and stand under it as chips.
    let tries = 0, idea = 0;
    function ask(raw) { const words = raw.toLowerCase().trim(); if (!words) return; const kind = (READS.find(([re]) => re.test(words)) || [0, 'field'])[1], r = rand(hash(words) + tries++);
      whole(() => { wipe(); ix.save(); DRAW[kind](ix, r, words, raw.trim()); ix.restore(); }); }
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ask(field.value || field.placeholder); } });
    $('[data-make]', el).addEventListener('click', () => ask(field.value || field.placeholder));
    $('.laser-ideas', el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; field.value = b.textContent; ask(b.textContent); });
    if (!still) setInterval(() => { if (mode !== 'say' || field.value || document.hidden) return; idea = (idea + 1) % IDEAS.length; field.placeholder = IDEAS[idea]; }, 3200);
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) { const mic = $('[data-mic]', el); mic.hidden = false; mic.addEventListener('click', () => { const rec = new SR(); rec.lang = 'en-US'; mic.textContent = 'listening'; rec.onresult = (e) => { field.value = e.results[0][0].transcript; ask(field.value); }; rec.onend = () => { mic.textContent = 'speak'; }; try { rec.start(); } catch { mic.textContent = 'speak'; } }); }

    // ── A picture, turned into marks: dots that grow with the light, or lines that swell with it. It is read here and goes nowhere.
    let pic = null, style = 'halftone', invert = false;
    function fromPicture() {
      if (!pic) return;
      whole(() => {
        const bw = 480, bh = bw * (pic.height / pic.width), [, tc] = mk(); tc.fillStyle = '#000'; tc.fillRect(0, 0, TW, TH); tc.drawImage(pic, CX - bw / 2, 770 - bh / 2, bw, bh);
        const d = tc.getImageData(0, 0, TW, TH).data, lum = (x, y) => { const i = ((y | 0) * TW + (x | 0)) * 4, v = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255; return invert ? 1 - v : v; };
        const x0 = Math.max(40, CX - bw / 2), x1 = Math.min(TW - 40, CX + bw / 2), y0 = Math.max(150, 770 - bh / 2), y1 = Math.min(1160, 770 + bh / 2);
        wipe(); ix.fillStyle = ix.strokeStyle = INK; ix.globalAlpha = 1;
        if (style === 'halftone') { const p = 7; for (let y = y0; y < y1; y += p) for (let x = x0 + ((Math.round((y - y0) / p) % 2) * p) / 2; x < x1; x += p) { const rr = p * 0.62 * Math.pow(lum(x, y), 0.9); if (rr > 0.45) { ix.beginPath(); ix.arc(x, y, rr, 0, 7); ix.fill(); } } }
        else for (let y = y0; y < y1; y += 6) for (let x = x0; x < x1; x += 2) { const v = lum(x, y); if (v > 0.08) ix.fillRect(x, y - v * 2.4, 2, v * 4.8); }
      });
    }
    function take(file) { if (!file || !file.type.startsWith('image/')) return; const im = new Image(); im.onload = () => { pic = im; fromPicture(); URL.revokeObjectURL(im.src); $('span', drop).textContent = file.name; }; im.src = URL.createObjectURL(file); }
    $('input', drop).addEventListener('change', (e) => { take(e.target.files[0]); e.target.value = ''; });
    // a picture may be let fall anywhere on the tool while this way is on
    for (const ev of ['dragenter', 'dragover']) lay.addEventListener(ev, (e) => { if (mode !== 'picture') return; e.preventDefault(); drop.classList.add('laser-over'); });
    for (const ev of ['dragleave', 'drop']) lay.addEventListener(ev, (e) => { if (mode !== 'picture') return; e.preventDefault(); drop.classList.remove('laser-over'); if (ev === 'drop') take(e.dataTransfer.files[0]); });

    // ── The ready drawings as small backs. Each is drawn once, one a frame.
    const small = (to, draw) => { const [t, tc] = mk(), c = to.getContext('2d'); tc.fillStyle = PLATE; tc.fillRect(0, 0, TW, TH); tc.save(); draw(tc); tc.restore(); plain(tc); wordmark(tc); lenses(tc, 1.5); c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, to.width, to.height); to.parentNode.classList.add('laser-drawn'); };
    document.fonts.ready.then(() => { let i = 0; const stop = frame(() => { small($('canvas', tiles[i]), (c) => BACKS[i].draw(c)); if (++i >= BACKS.length) stop(); }); });
    { let d = null;   // where they stand in one row (b, a phone) the row is moved by the wheel or the finger as it is, and by dragging with the mouse
      strip.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button > 0) return; d = { x: e.clientX, s: strip.scrollLeft, moved: false }; });
      addEventListener('pointermove', (e) => { if (!d) return; const dx = e.clientX - d.x; if (!d.moved && Math.abs(dx) < 6) return; d.moved = true; strip.scrollLeft = d.s - dx; });
      addEventListener('pointerup', () => { if (!d) return; if (d.moved) { strip.dataset.moved = '1'; setTimeout(() => { delete strip.dataset.moved; }, 0); } d = null; });
      strip.addEventListener('click', (e) => { const b = e.target.closest('.laser-tile'); if (b && !strip.dataset.moved) choose(+b.dataset.i); }); }

    // ── The ways, and where the handset is. Only what belongs to the way that is on is shown.
    function place() {
      const i = WAYS.findIndex(([k]) => k === mode), home = flat() ? live : stage; if (ph.parentNode !== home) { home.prepend(ph); snap = true; }
      lay.dataset.mode = mode; ways.style.setProperty('--i', i); tabs.forEach((x, k) => x.setAttribute('aria-selected', k === i));
      panes.forEach((p) => { const on = p.dataset.pane === mode; p.toggleAttribute('data-on', on); p.inert = !on; });
      $$('.laser-grp', tools).forEach((g) => { g.hidden = !!g.dataset.for && g.dataset.for !== mode; });
      hint.textContent = WAYS[i][2]; ph.toggleAttribute('data-draw', drawing() && !flat()); ph.toggleAttribute('data-turn', flat()); plate.toggleAttribute('data-draw', drawing());
      hover = null; stroke = null; dirty = true; if (flat()) sizePlate();
    }
    function setMode(m, focus) { mode = m; place(); if (focus && m === 'say' && !mq.matches) field.focus({ preventScroll: true }); }
    ways.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.m !== mode) setMode(b.dataset.m, true); });

    // ── The handset in calm light, its back to the viewer. In a and c it stands straight and is drawn on; in b it is
    //    the lit one that turns slowly to and fro and is turned by dragging. Its view is a box in the phone's own
    //    proportions: the camera always shows the same height of the scene, so the phone is as tall as its box says.
    const turn = { yaw: 0, vel: 0, drag: null, idle: 9 }; let pose = 0;
    cv.addEventListener('pointerdown', (e) => { if (e.button > 0 || !flat()) return; try { cv.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be held */ } turn.drag = { x: e.clientX, t: performance.now() }; turn.vel = 0; ph.classList.add('laser-held'); });
    cv.addEventListener('pointermove', (e) => { const d = turn.drag; if (!d) return; const t = performance.now(), dx = (e.clientX - d.x) * 0.008, dt = Math.max(4, t - d.t) / 1000; turn.yaw += dx; turn.vel = turn.vel * 0.4 + (dx / dt) * 0.6; d.x = e.clientX; d.t = t; });
    const release = (e) => { const d = turn.drag; if (!d) return; turn.drag = null; turn.idle = 0; ph.classList.remove('laser-held'); if (still || e.type === 'pointercancel' || performance.now() - d.t > 90) turn.vel = 0; turn.vel = clamp(turn.vel, -10, 10); };
    cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
    ctx.views.add(cv, (view, T) => ({ scene: new T.THREE.Scene(), camera: T.cam(FOV, 0, 0, 60), tick() {}, lazy() {
      const THREE = T.THREE, scene = T.lit(), [key, rim, sky] = scene.children, hs = T.handset(0), tan = Math.tan((FOV * Math.PI) / 360), camera = T.cam(FOV, 0, 0, 60);
      scene.environmentIntensity = 0.3; key.color.set(0xffffff); key.intensity = 1.7; key.position.set(-10, 9, 26); rim.intensity = 0.5; sky.intensity = 0.9;
      const m = hs.P.parts.back.material; m.roughness = 0.66; m.clearcoat = 0.16; m.clearcoatRoughness = 0.6; m.envMapIntensity = 0.7; m.needsUpdate = true;
      hs.show(Object.assign(new Image(), { src: '/screens/home-dark.png' })); scene.add(hs.group); hs.setBack(out);
      G = { camera, back: hs.P.parts.back, rc: new THREE.Raycaster(), ndc: new THREE.Vector2(), inv: new THREE.Matrix4(), ray: new THREE.Ray() };
      let wasLined = false;
      return { scene, camera, tick(t, dt) {
        const lit = flat(), room = lit ? 1.1 : 1.03, e = snap || still ? 1 : 1 - Math.exp(-dt / 0.4);
        camera.position.set(0, 0, (PH * room) / (2 * tan)); camera.lookAt(0, 0, 0); tpx = (TH * PH * room) / (FH * (cv.clientHeight || 1));
        // b: turned by dragging; let go, it runs out, and after a while it comes back to its slow turn
        if (!lit) { turn.yaw = turn.vel = 0; } else if (turn.drag) turn.idle = 0;
        else { turn.idle += dt; turn.vel *= Math.exp(-dt / 0.33); turn.yaw += turn.vel * dt; if (turn.idle > IDLE) { const rest = Math.round(turn.yaw / TAU) * TAU; turn.yaw += (rest - turn.yaw) * (still ? 1 : 1 - Math.exp(-dt / 0.6)); } }
        const want = lit ? SWING.mid + (still ? 0 : SWING.a * Math.sin((t * TAU) / SWING.T)) : 0; pose += (want - pose) * e; snap = false;
        // as a whole drawing comes, the handset turns a little, once, and back: the light goes over the marks
        let sw = 0; if (sway) { const u = (now() - sway.t0) / SWAY.T; if (u >= 1) sway = null; else sw = SWAY.a * Math.sin(Math.PI * u) ** 2; }
        hs.group.rotation.set(lit ? 0.03 : 0, Math.PI + pose + turn.yaw + sw, 0); hs.group.updateMatrixWorld(); camera.updateMatrixWorld();
        if (backDirty || wasLined !== guided) { backDirty = false; wasLined = guided; hs.setBack(guided ? lined : out); } hs.paint();
      } };
    } }));

    frame(() => { if (dirty) compose(now()); if (plateDirty && flat()) drawPlate(); });
    ctx.onLayout((v) => { variant = v; place(); });
    mq.addEventListener('change', place);
    // begin with what was kept last time, or with the first of the drawings. It is simply there.
    document.fonts.ready.then(() => {
      const first = () => { bx.save(); BACKS[0].draw(bx); bx.restore(); plain(bx); hasBase = true; chosen = 0; pressed(); dirty = true; };
      let kept = null; try { kept = localStorage.getItem('violet-back'); } catch { /* nothing kept */ }
      if (kept) { const im = new Image(); im.onload = () => { bx.drawImage(im, 0, 0, TW, TH); hasBase = true; dirty = true; }; im.onerror = first; im.src = kept; } else first();
    });
  },
};
