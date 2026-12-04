// Design your phone's back, in the page. At the left the tool, in soft containers: the way of making the drawing
// (by hand with mirrors, by saying it, from a picture, or one of the ready drawings), what belongs to that way, and a
// foot row with the one action. At the right one large card with the handset, its back to the viewer, in calm light.
// What is made shows on the back at once. The laser is only ever a small soft point of light on the surface where a
// line is being drawn, or one fine line that goes down the back when a whole drawing is set. Nothing comes from above.
// The tool's logic (mirrors, the drawings made from words, a picture turned into dots or lines) is the laser page's.
import './laser.css';
import { TW, TH, FH, H as PH, PLATE, mark, RINGS, wordmark, rand } from '../model.js';
import { BACKS } from '../patterns.js';
import { $, $$, clamp, still, frame } from '../kit.js';

const INK = '#eceae2', BURN = 0.62, CX = TW / 2, CY = 700;
const WRITE = 1.4, SPOT = 0.3;                      // seconds: a whole drawing being written; the point of light fading
const FOV = 22, REST = -0.3, FILL = 0.8;            // the camera; the handset's turn at rest; how much of the card's height it takes
const WAYS = [['draw', 'draw'], ['say', 'say it'], ['picture', 'a picture'], ['ready', 'drawings']];
const IDEAS = ['mountains under a full moon', 'waves', 'a circuit', 'orbits', 'a sun', 'a flower', 'my name: Ada'];
const mk = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return [c, c.getContext('2d')]; };
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// the site's one ease, cubic-bezier(0.2, 0, 0, 1), for what is drawn on a canvas
const ease = (x) => { x = clamp(x); let s = x; for (let i = 0; i < 6; i++) { const d = 0.6 * (1 - s) * (1 - 3 * s) + 3 * s * s; if (Math.abs(d) < 1e-5) break; s = clamp(s - (0.6 * s * (1 - s) * (1 - s) + s * s * s - x) / d); } return 3 * s * s - 2 * s * s * s; };
const seg = (c, a, b, w, style) => { c.strokeStyle = style; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };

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
  <header class="sec-head"><h2>${head}</h2><p class="body">${body}</p></header>
  <div class="laser-row">
    <div class="laser-tool">
      <div class="cbox laser-ways" role="tablist" aria-label="how to make it"><i aria-hidden="true"></i>${WAYS.map(([m, n], i) => `<button type="button" role="tab" data-m="${m}" aria-selected="${i === 0}">${n}</button>`).join('')}</div>
      <div class="cbox laser-pane">
        <div class="laser-draw" data-pane="draw">
          <div class="laser-set">
            <div class="laser-group"><p class="laser-cap">line</p>
              <div class="laser-line" role="group" aria-label="line">
                <button type="button" class="laser-dot" data-v="3" aria-pressed="false" aria-label="fine"><i style="--d:4px"></i></button>
                <button type="button" class="laser-dot" data-v="7" aria-pressed="true" aria-label="medium"><i style="--d:8px"></i></button>
                <button type="button" class="laser-dot" data-v="16" aria-pressed="false" aria-label="bold"><i style="--d:14px"></i></button>
                <button type="button" class="chip" data-v="erase" aria-pressed="false">erase</button>
              </div></div>
            <div class="laser-group"><p class="laser-cap">mirror</p>
              <div class="laser-chips" data-pick="sym" role="group" aria-label="mirror">
                <button type="button" class="chip" data-v="1" aria-pressed="false">off</button><button type="button" class="chip" data-v="2" aria-pressed="true">2</button><button type="button" class="chip" data-v="4" aria-pressed="false">4</button><button type="button" class="chip" data-v="8" aria-pressed="false">radial</button>
              </div></div>
            <p class="laser-hint">it shows on the phone as you draw</p>
          </div>
          <canvas class="laser-plate" aria-label="the back of the phone: draw on it"></canvas>
        </div>
        <div class="laser-say" data-pane="say" hidden>
          <textarea class="laser-field" rows="1" placeholder="${IDEAS[0]}" aria-label="say what you want on it" spellcheck="false"></textarea>
          <div class="laser-go"><button type="button" class="key small quiet" data-make>make it</button><button type="button" class="key small quiet" data-mic hidden>speak</button></div>
          <div class="laser-chips laser-ideas">${IDEAS.map((t) => `<button type="button" class="chip">${t}</button>`).join('')}</div>
        </div>
        <div class="laser-pic" data-pane="picture" hidden>
          <label class="laser-drop"><input type="file" accept="image/*"><span>drop a picture here, or choose one</span></label>
          <div class="laser-chips" data-pick="style" role="group" aria-label="how it is lasered">
            <button type="button" class="chip" data-v="halftone" aria-pressed="true">dots</button><button type="button" class="chip" data-v="lines" aria-pressed="false">lines</button><button type="button" class="chip laser-apart" data-v="invert" aria-pressed="false">invert</button>
          </div>
        </div>
        <div class="laser-ready" data-pane="ready" hidden>
          <div class="laser-tiles" role="group" aria-label="drawings">${BACKS.map((b, i) => `<button type="button" class="laser-tile" data-i="${i}" aria-pressed="false" aria-label="${b.name}"><canvas aria-hidden="true"></canvas></button>`).join('')}</div>
          <p class="laser-name" aria-live="polite"></p>
        </div>
      </div>
      <div class="cbox laser-foot">
        <div class="laser-keys"><button type="button" class="key quiet" data-undo disabled>undo</button><button type="button" class="key quiet" data-clear>start again</button><button type="button" class="key hot" data-use>use this back</button></div>
        <p class="laser-note" role="status"></p>
      </div>
    </div>
    <div class="media laser-phone"><canvas class="laser-cv" role="img" aria-label="The Violet phone seen from its back, with your drawing on it. Drag to turn it."></canvas><p class="chip laser-tip">drag to turn</p></div>
  </div>`;

export default {
  id: 'laser',
  mount(el, ctx) {
    const head = $('h2', el)?.textContent.trim() || 'Design your phone’s back.';
    const body = $('.sec-head .body', el)?.textContent.trim() || 'Draw it, say it, or give a picture. A laser lightens the surface in that shape: you can see it, but you can’t feel it.';
    el.innerHTML = MARKUP(head, body);

    // ── The drawing. Two layers: `base` is a drawing as it will look (a ready drawing, or one kept earlier); `ink`
    //    is what is drawn over it by hand, from words or from a picture, solid, shown as light as the laser makes it.
    const [base, bx] = mk(), [ink, ix] = mk(), [shown, sx] = mk(), [was, wx] = mk(), [out, ox] = mk(), [glow, gx] = mk();
    let mode = 'draw', dirty = true, plateDirty = true, backDirty = true, glowDirty = true, glowLit = false;
    let wipe = null, spots = [], began = still, chosen = -1, hasBase = false, accent = [255, 98, 0], kpx = 2.8;
    const marks = (c) => { c.globalAlpha = 1; c.drawImage(base, 0, 0); c.globalAlpha = BURN; c.drawImage(ink, 0, 0); c.globalAlpha = 1; };
    // what the handset's back shows: the plate, the drawing (while a whole one is written: the new above the line, the old below), the name at the foot
    function compose(now = performance.now() / 1000) {
      dirty = false; sx.clearRect(0, 0, TW, TH);
      if (!began) { /* nothing is written before the handset is seen */ } else if (wipe) { const y = wipe.y; if (y > 0) { sx.save(); sx.beginPath(); sx.rect(0, 0, TW, y); sx.clip(); marks(sx); sx.restore(); } if (y < TH) sx.drawImage(was, 0, y, TW, TH - y, 0, y, TW, TH - y); } else marks(sx);
      ox.globalAlpha = 1; ox.fillStyle = PLATE; ox.fillRect(0, 0, TW, TH); ox.drawImage(shown, 0, 0);
      for (const s of spots) { const a = clamp(1 - (now - s.t) / SPOT); if (a > 0) { ox.globalAlpha = a; ox.beginPath(); ox.arc(s.x, s.y, 3 * kpx, 0, 7); ox.fill(); } }   // under the point of light the mark is not yet seen, so the light keeps its colour
      ox.globalAlpha = 1; wordmark(ox); backDirty = true;
    }
    // the light of the laser, kept apart from the drawing (the back shines with it): the point where a line is being drawn, the line a whole drawing is written behind
    const rgba = (a) => `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, ${a.toFixed(3)})`;
    function light(now) {
      gx.globalAlpha = 1; gx.fillStyle = '#000'; gx.fillRect(0, 0, TW, TH);
      if (wipe) { const u = (now - wipe.t0) / WRITE, a = 0.6 * clamp(u / 0.04) * clamp((1 - u) / 0.16), w = Math.max(1.5, 1.5 * kpx); gx.fillStyle = rgba(a); gx.fillRect(0, wipe.y - w / 2, TW, w); }
      for (const s of spots) { const a = clamp(1 - (now - s.t) / SPOT); if (a <= 0) continue; const r = 3 * kpx, g = gx.createRadialGradient(s.x, s.y, r * 0.6, s.x, s.y, r * 2); g.addColorStop(0, rgba(0.4 * a)); g.addColorStop(1, rgba(0));
        gx.fillStyle = g; gx.beginPath(); gx.arc(s.x, s.y, r * 2, 0, 7); gx.fill(); gx.fillStyle = rgba(a); gx.beginPath(); gx.arc(s.x, s.y, r, 0, 7); gx.fill(); }
      glowDirty = true;
    }
    const settle = () => { wipe = null; dirty = plateDirty = true; };
    // a whole drawing set at once: it is written from the top down behind one fine line
    function whole(make) {
      keep(); if (dirty) compose(); wx.clearRect(0, 0, TW, TH); wx.drawImage(shown, 0, 0); make(); for (const c of [bx, ix]) { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      spots = []; began = true; plateDirty = dirty = true; if (still) { wipe = null; return; } wipe = { t0: performance.now() / 1000, y: 0 }; turn.home = true;
    }

    // ── History, and the foot row ───────────────────────────────────────────────────────────────────────────────
    const past = [], undo = $('[data-undo]', el), note = $('.laser-note', el), foot = $('.laser-foot', el);
    const say = (text) => { note.textContent = text; foot.classList.toggle('laser-said', !!text); };
    function keep() { const [c, x] = mk(); x.drawImage(ink, 0, 0); let b = null; if (hasBase) { b = mk()[0]; b.getContext('2d').drawImage(base, 0, 0); } past.push({ ink: c, base: b, chosen }); if (past.length > 12) past.shift(); undo.disabled = false; say(''); }
    const pressed = () => { $$('.laser-tile', el).forEach((b, i) => b.setAttribute('aria-pressed', i === chosen)); $('.laser-name', el).textContent = chosen >= 0 ? BACKS[chosen].name : ''; };
    undo.addEventListener('click', () => { const s = past.pop(); if (!s) return; ix.clearRect(0, 0, TW, TH); ix.drawImage(s.ink, 0, 0); bx.clearRect(0, 0, TW, TH); hasBase = !!s.base; if (s.base) bx.drawImage(s.base, 0, 0); chosen = s.chosen; pressed(); undo.disabled = !past.length; say(''); settle(); });
    $('[data-clear]', el).addEventListener('click', () => { keep(); ix.clearRect(0, 0, TW, TH); bx.clearRect(0, 0, TW, TH); hasBase = false; chosen = -1; pressed(); settle(); });
    $('[data-use]', el).addEventListener('click', () => {
      const [c, x] = mk(); marks(x);
      try { localStorage.setItem('violet-back', c.toDataURL('image/png')); say('it will be on the phone you order'); } catch { say('this drawing is too large to keep in this browser'); return; }
      try { const i = ctx.phone.addDesign(c); ctx.phone.setDesign(i, { user: true }); } catch { /* the handset of the story is not there */ }
    });

    // ── Draw: by hand, with mirrors ────────────────────────────────────────────────────────────────────────────
    const plate = $('.laser-plate', el), pc = plate.getContext('2d'); let geo = null, brush = 7, erase = false, sym = 2, stroke = null, hover = null;
    const maps = () => sym === 1 ? [(p) => p] : sym === 2 ? [(p) => p, ([x, y]) => [TW - x, y]] : sym === 4 ? [(p) => p, ([x, y]) => [TW - x, y], ([x, y]) => [x, 2 * CY - y], ([x, y]) => [TW - x, 2 * CY - y]]
      : Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4, co = Math.cos(a), si = Math.sin(a); return ([x, y]) => [CX + (x - CX) * co - (y - CY) * si, CY + (x - CX) * si + (y - CY) * co]; });
    // the canvas is the back's outline (75 : 164); the drawing lies on its flat part, a little inside
    function sizePlate() { const d = Math.min(devicePixelRatio || 1, 2), r = plate.getBoundingClientRect(); if (!r.width || !r.height) return; plate.width = Math.round(r.width * d); plate.height = Math.round(r.height * d); const ex = (0.24 / 7.5) * plate.width, ey = (0.24 / 16.4) * plate.height; geo = { d, x: ex, y: ey, w: plate.width - 2 * ex, h: plate.height - 2 * ey }; plateDirty = true; }
    new ResizeObserver(sizePlate).observe(plate);
    const toArt = (e) => { const r = plate.getBoundingClientRect(); return [((e.clientX - r.left) * geo.d - geo.x) / geo.w * TW, ((e.clientY - r.top) * geo.d - geo.y) / geo.h * TH]; };
    const rub = (a, b) => { for (const c of [ix, bx]) { c.globalCompositeOperation = 'destination-out'; seg(c, a, b, 26, '#000'); c.globalCompositeOperation = 'source-over'; } };
    plate.addEventListener('pointerdown', (e) => {
      if (!geo || e.button > 0) return; try { plate.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be held */ } keep(); wipe = null; began = true; const p = toArt(e), ms = maps(), now = performance.now() / 1000; stroke = { last: p, ms }; hover = p; turn.home = true;
      if (erase) { for (const m of ms) rub(m(p), m(p)); spots = []; }
      else { ix.fillStyle = INK; spots = ms.map((m) => { const q = m(p); ix.beginPath(); ix.arc(q[0], q[1], brush / 2, 0, 7); ix.fill(); return { x: q[0], y: q[1], t: now }; }); }
      dirty = plateDirty = true;
    });
    plate.addEventListener('pointermove', (e) => {
      if (!geo) return; hover = toArt(e); plateDirty = true; if (!stroke) return;
      const many = e.getCoalescedEvents ? e.getCoalescedEvents() : [], now = performance.now() / 1000; let moved = false;
      for (const ev of many.length ? many : [e]) { const p = toArt(ev); if (Math.hypot(p[0] - stroke.last[0], p[1] - stroke.last[1]) < 1.6) continue;
        for (const m of stroke.ms) { const a = m(stroke.last), b = m(p); if (erase) rub(a, b); else seg(ix, a, b, brush, INK); } stroke.last = p; moved = true; }
      if (moved && !erase) stroke.ms.forEach((m, k) => { const q = m(stroke.last); spots[k] = { x: q[0], y: q[1], t: now }; });
      if (moved) dirty = true;
    });
    const lift = (e) => { stroke = null; if (e.pointerType !== 'mouse') hover = null; plateDirty = true; };
    plate.addEventListener('pointerup', lift); plate.addEventListener('pointercancel', lift); plate.addEventListener('pointerleave', () => { if (!stroke) hover = null; plateDirty = true; });
    function drawPlate() {
      if (!geo) return; plateDirty = false; const c = pc, s = geo.w / TW, px = geo.d / s;   // px: one pixel of the screen, in the drawing's measures
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, plate.width, plate.height);
      c.save(); c.beginPath(); c.roundRect(geo.x, geo.y, geo.w, geo.h, (0.78 / 7.02) * geo.w); c.clip(); c.setTransform(s, 0, 0, geo.h / TH, geo.x, geo.y);
      marks(c);
      if (sym > 1) { c.strokeStyle = mark(0.2); c.lineWidth = px; c.setLineDash([3 * px, 7 * px]); c.beginPath(); c.moveTo(CX, TH * 0.03); c.lineTo(CX, TH * 0.97); if (sym > 2) { c.moveTo(TW * 0.04, CY); c.lineTo(TW * 0.96, CY); } c.stroke(); c.setLineDash([]); }
      wordmark(c);
      for (const k of RINGS) { c.beginPath(); c.arc(k.x, k.y, k.r, 0, 7); c.fillStyle = 'rgba(6, 6, 7, 0.55)'; c.fill(); c.lineWidth = px; c.strokeStyle = mark(0.14); c.stroke(); }
      if (hover) { c.strokeStyle = mark(0.6); c.lineWidth = px; for (const m of maps()) { const q = m(hover); c.beginPath(); c.arc(q[0], q[1], Math.max(3 * px, (erase ? 26 : brush) / 2), 0, 7); c.stroke(); } }
      c.restore();
    }
    $('.laser-line', el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; erase = b.dataset.v === 'erase'; if (!erase) brush = +b.dataset.v; $$('button', e.currentTarget).forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    $('[data-pick="sym"]', el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; sym = +b.dataset.v; $$('button', e.currentTarget).forEach((x) => x.setAttribute('aria-pressed', x === b)); plateDirty = true; });

    // ── Say it ─────────────────────────────────────────────────────────────────────────────────────────────────
    const field = $('.laser-field', el); let tries = 0;
    const grow = () => { field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`; };
    function ask(raw) { const words = raw.toLowerCase().trim(); if (!words) return; const kind = (READS.find(([re]) => re.test(words)) || [0, 'field'])[1], r = rand(hash(words) + tries++);
      whole(() => { bx.clearRect(0, 0, TW, TH); hasBase = false; chosen = -1; ix.clearRect(0, 0, TW, TH); ix.save(); DRAW[kind](ix, r, words, raw.trim()); ix.restore(); }); pressed(); }
    field.addEventListener('input', grow);
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(field.value || field.placeholder); } });
    $('[data-make]', el).addEventListener('click', () => ask(field.value || field.placeholder));
    $('.laser-ideas', el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; field.value = b.textContent; grow(); ask(b.textContent); });
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) { const mic = $('[data-mic]', el); mic.hidden = false; mic.addEventListener('click', () => { const rec = new SR(); rec.lang = 'en-US'; mic.textContent = 'listening'; rec.onresult = (e) => { field.value = e.results[0][0].transcript; grow(); ask(field.value); }; rec.onend = () => { mic.textContent = 'speak'; }; try { rec.start(); } catch { mic.textContent = 'speak'; } }); }

    // ── A picture, turned into what a laser can write: dots that grow with the light, or lines that swell with it ──
    let pic = null, style = 'halftone', invert = false; const drop = $('.laser-drop', el);
    function fromPicture() {
      if (!pic) return;
      whole(() => {
        const bw = 480, bh = bw * (pic.height / pic.width), [t, tc] = mk(); tc.fillStyle = '#000'; tc.fillRect(0, 0, TW, TH); tc.drawImage(pic, CX - bw / 2, 770 - bh / 2, bw, bh);
        const d = tc.getImageData(0, 0, TW, TH).data, lum = (x, y) => { const i = ((y | 0) * TW + (x | 0)) * 4, v = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255; return invert ? 1 - v : v; };
        const x0 = Math.max(40, CX - bw / 2), x1 = Math.min(TW - 40, CX + bw / 2), y0 = Math.max(150, 770 - bh / 2), y1 = Math.min(1160, 770 + bh / 2);
        bx.clearRect(0, 0, TW, TH); hasBase = false; chosen = -1; ix.clearRect(0, 0, TW, TH); ix.fillStyle = ix.strokeStyle = INK; ix.globalAlpha = 1;
        if (style === 'halftone') { const p = 7; for (let y = y0; y < y1; y += p) for (let x = x0 + ((Math.round((y - y0) / p) % 2) * p) / 2; x < x1; x += p) { const v = lum(x, y), rr = p * 0.62 * Math.pow(v, 0.9); if (rr > 0.45) { ix.beginPath(); ix.arc(x, y, rr, 0, 7); ix.fill(); } } }
        else for (let y = y0; y < y1; y += 6) for (let x = x0; x < x1; x += 2) { const v = lum(x, y); if (v > 0.08) ix.fillRect(x, y - v * 2.4, 2, v * 4.8); }
      }); pressed();
    }
    function take(file) { if (!file || !file.type.startsWith('image/')) return; const im = new Image(); im.onload = () => { pic = im; fromPicture(); URL.revokeObjectURL(im.src); $('span', drop).textContent = file.name; }; im.src = URL.createObjectURL(file); }
    $('input', drop).addEventListener('change', (e) => take(e.target.files[0]));
    for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('laser-over'); });
    for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('laser-over'); if (ev === 'drop') take(e.dataTransfer.files[0]); });
    $('[data-pick="style"]', el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.v === 'invert') { invert = !invert; b.setAttribute('aria-pressed', invert); } else { style = b.dataset.v; $$('button:not(.laser-apart)', e.currentTarget).forEach((x) => x.setAttribute('aria-pressed', x === b)); } fromPicture(); });

    // ── The ready drawings: small tiles, each drawn once when the tiles are first shown ─────────────────────────
    const tiles = $$('.laser-tile', el); let thumbs = 0, thumbing = false;
    function thumb(i) { const cv = $('canvas', tiles[i]), d = Math.min(devicePixelRatio || 1, 2), w = Math.max(2, Math.round(cv.clientWidth * d)), h = Math.max(2, Math.round(cv.clientHeight * d)), [t, tc] = mk(), half = document.createElement('canvas'); half.width = TW / 2; half.height = TH / 2;
      tc.fillStyle = PLATE; tc.fillRect(0, 0, TW, TH); tc.save(); BACKS[i].draw(tc); tc.restore(); wordmark(tc); const hc = half.getContext('2d'); hc.imageSmoothingQuality = 'high'; hc.drawImage(t, 0, 0, TW / 2, TH / 2);
      cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(half, 0, 0, w, h); tiles[i].classList.add('laser-drawn'); }
    function makeThumbs() { if (thumbing || thumbs >= BACKS.length) return; thumbing = true; document.fonts.ready.then(() => { const stop = frame(() => { if (mode !== 'ready') { thumbing = false; return stop(); } thumb(thumbs++); if (thumbs >= BACKS.length) { thumbing = false; stop(); } }); }); }
    $('.laser-tiles', el).addEventListener('click', (e) => { const b = e.target.closest('.laser-tile'); if (!b) return; const i = +b.dataset.i;
      whole(() => { ix.clearRect(0, 0, TW, TH); bx.clearRect(0, 0, TW, TH); bx.save(); BACKS[i].draw(bx); bx.restore(); hasBase = true; chosen = i; }); pressed(); });

    // ── The four ways, one at a time ───────────────────────────────────────────────────────────────────────────
    const ways = $('.laser-ways', el), tabs = $$('button', ways);
    ways.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.dataset.m === mode) return; mode = b.dataset.m; tabs.forEach((x) => x.setAttribute('aria-selected', x === b)); ways.style.setProperty('--i', tabs.indexOf(b));
      $$('[data-pane]', el).forEach((p) => { p.hidden = p.dataset.pane !== mode; }); if (mode === 'draw') { sizePlate(); plateDirty = true; } if (mode === 'ready') makeThumbs(); if (mode === 'say') grow(); });

    // ── The handset: its back to the viewer, a slight turn, calm light. It is turned by dragging and comes back. ──
    const cv = $('.laser-cv', el), card = $('.laser-phone', el), turn = { yaw: 0, vel: 0, drag: null, idle: 9, home: false };
    cv.addEventListener('pointerdown', (e) => { if (e.button > 0) return; try { cv.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be held */ } turn.drag = { x: e.clientX, t: performance.now() }; turn.vel = 0; turn.home = false; card.classList.add('laser-held'); });
    cv.addEventListener('pointermove', (e) => { const d = turn.drag; if (!d) return; const now = performance.now(), dx = (e.clientX - d.x) * 0.008, dt = Math.max(4, now - d.t) / 1000; turn.yaw += dx; turn.vel = turn.vel * 0.4 + (dx / dt) * 0.6; d.x = e.clientX; d.t = now; });
    const release = (e) => { const d = turn.drag; if (!d) return; turn.drag = null; turn.idle = 0; card.classList.remove('laser-held'); if (still || e.type === 'pointercancel' || performance.now() - d.t > 90) turn.vel = 0; turn.vel = clamp(turn.vel, -12, 12); };
    cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
    ctx.views.add(cv, (view, T) => ({ scene: new T.THREE.Scene(), camera: T.cam(FOV, 0, 0, 60), tick() {}, lazy() {
      const scene = T.lit(), [key, rim, sky] = scene.children, hs = T.handset(0), tan = Math.tan((FOV * Math.PI) / 360), camera = T.cam(FOV, 0, 0, 60);
      // calm light: little of the studio's lamps in the reflections, one broad light from the front left, a soft one from everywhere
      scene.environmentIntensity = 0.3; key.color.set(0xffffff); key.intensity = 1.7; key.position.set(-10, 9, 26); rim.intensity = 0.5; sky.intensity = 0.9;
      const m = hs.P.parts.back.material, tex = new T.THREE.CanvasTexture(glow); tex.colorSpace = T.THREE.SRGBColorSpace; tex.anisotropy = hs.P.back.tex.anisotropy;
      m.roughness = 0.66; m.clearcoat = 0.16; m.clearcoatRoughness = 0.6; m.envMapIntensity = 0.7; m.emissive.set(0xffffff); m.emissiveMap = tex; m.emissiveIntensity = 1.5; m.needsUpdate = true;
      const home = Object.assign(new Image(), { src: '/screens/home-dark.png' }); hs.show(home);
      scene.add(hs.group); hs.setBack(out);
      return { scene, camera, tick(t, dt) {
        // in a wide card the handset takes four fifths of the height; in an upright one a little less, and it stands a little higher, clear of the chip at the foot
        const w = cv.clientWidth || 1, h = cv.clientHeight || 1, tall = w / h < 1, vis = Math.max(PH / (tall ? 0.74 : FILL), 9.6 / (w / h)), z = vis / (2 * tan), low = tall ? -0.035 * vis : 0; camera.position.set(0, low, z); camera.lookAt(0, low, 0); kpx = (TH / FH) / (h / vis);
        if (turn.drag) turn.idle = 0;
        else { turn.idle += dt; if (turn.idle > 2.6 && !still) turn.home = true; const rest = Math.round(turn.yaw / (2 * Math.PI)) * 2 * Math.PI;
          if (turn.home && still) { turn.yaw = rest; turn.vel = 0; turn.home = false; } else if (turn.home) { turn.vel += (-20 * (turn.yaw - rest) - 9 * turn.vel) * dt; if (Math.abs(turn.yaw - rest) < 4e-4 && Math.abs(turn.vel) < 4e-3) { turn.yaw = rest; turn.vel = 0; turn.home = false; turn.idle = 0; } } else turn.vel *= Math.exp(-dt / 0.33);
          turn.yaw += turn.vel * dt; }
        hs.group.rotation.set(0.035, Math.PI + REST + turn.yaw + 0.05 * Math.sin(t * 0.3), 0);
        if (backDirty) { backDirty = false; hs.setBack(out); } if (glowDirty) { glowDirty = false; tex.needsUpdate = true; } hs.paint();
      } };
    } }));
    ctx.onLook((L) => { const n = parseInt((L.accent || '#ff6200').slice(1), 16); accent = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; });

    // ── One loop: the writing goes on, the light fades, what changed is drawn again ─────────────────────────────
    frame(() => {
      const now = performance.now() / 1000;
      if (wipe) { const u = (now - wipe.t0) / WRITE; if (u >= 1) wipe = null; else wipe.y = Math.round(ease(u) * TH); dirty = true; }
      const lit = !!wipe || spots.some((s) => now - s.t < SPOT); if (lit || glowLit) { light(now); glowLit = lit; dirty = true; if (!lit) spots = []; }
      if (dirty) compose(now); if (plateDirty && mode === 'draw') drawPlate();
    });
    // begin with what was kept last time, or with a first drawing; it is written when the handset is first really seen
    const begin = () => { if (began) return; began = true; if (dirty) compose(); wx.clearRect(0, 0, TW, TH); wipe = { t0: performance.now() / 1000, y: 0 }; dirty = true; };
    document.fonts.ready.then(() => {
      const first = () => { DRAW.mountains(ix, rand(11), 'mountains moon'); ix.globalAlpha = 1; ix.globalCompositeOperation = 'source-over'; dirty = plateDirty = true; };
      const ready = () => { if (still) return; new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); begin(); } }, { threshold: 0.45 }).observe(card); };
      let kept = null; try { kept = localStorage.getItem('violet-back'); } catch { /* nothing kept */ }
      if (kept) { const im = new Image(); im.onload = () => { bx.drawImage(im, 0, 0, TW, TH); hasBase = true; dirty = plateDirty = true; ready(); }; im.onerror = () => { first(); ready(); }; im.src = kept; } else { first(); ready(); }
    });
  },
};
