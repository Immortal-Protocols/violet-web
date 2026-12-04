// Design your phone's back, in the page. At the left the tool, in soft containers: the way of making the drawing
// (by hand with mirrors, by saying it, from a picture, or one of the ready drawings), what belongs to that way, and a
// foot row with the one action. At the right one large card with the handset, its back to the viewer, in calm light.
// What is made is written onto the back by the laser, and there are three ways of showing that (the section's layouts;
// the tool and the card are the same in all three):
//   a  raster: the spot goes left to right in fast passes, line after line from the top, as an engraver does
//   b  trace:  the spot follows the drawing's own lines at an even speed, with the light off while it jumps
//   c  cure:   no spot; the whole drawing comes up at once, as a print develops, while the handset turns a little
// In each the light is only a hair-thin point on the surface with a short tail that cools, and the mark it leaves is a
// change of the surface that stays. Nothing comes from above.
// The tool's logic (mirrors, the drawings made from words, a picture turned into dots or lines) is the laser page's.
import './laser.css';
import { TW, TH, FH, H as PH, PLATE, mark, RINGS, wordmark, rand } from '../model.js';
import { BACKS } from '../patterns.js';
import { $, $$, clamp, lerp, still, frame } from '../kit.js';

const INK = '#eceae2', BURN = 0.62, CX = TW / 2, CY = 700;
const MM = TH / (FH * 10);                          // one millimetre of the back, in the drawing's measures
const COOL = 0.25, HEAD = 3.5 * MM, HALO = 10 * MM; // seconds the after-glow takes to cool; the bright piece at the spot; the reach of its faint light on the plate
const FADE = 0.3;                                   // seconds: the drawing that was there going, as a new one is begun
const RASTER = { T: 2.4, N: 28, ramp: 0.16 };       // a: the whole back in T seconds and N passes; the part of the job in which it gets up to speed, and slows at the end
const TRACE = { bands: 36, lit: 2.2, most: 3.8, gap: 12 * MM, hop: [0.028, 0.00007, 0.09], pace: 1500, late: 0.3 };   // b: bands; seconds of light; the longest job; a gap passed with the light on; a jump (seconds, more per measure, at most); by hand: the spot's pace, and how late it may get
const CURE = { T: 1.8, ghost: 0.45, hand: 0.3, turn: 0.105, turnT: 2.4 };   // c: seconds to come up; the ghost (the marks at about a fifth of the accent); a hand-drawn mark's time; the turn (6 degrees) and its seconds
const LAG = 0.045;                                  // a, by hand: how far behind the finger the spot lays the mark
const FOV = 22, REST = -0.3, FILL = 0.88;           // the camera; the handset's turn at rest; how much of the card's height it takes
const DRIFT = 0.035, DRIFT_T = 18;                  // at rest the handset turns 4 degrees in 9 s and back, so the light moves over the marks
const AW = TW / 4, AH = TH / 4;                     // the small copy a drawing is read from (where it holds something)
const WAYS = [['draw', 'draw'], ['say', 'say it'], ['picture', 'a picture'], ['ready', 'drawings']];
const IDEAS = ['mountains under a full moon', 'waves', 'a circuit', 'orbits', 'a sun', 'a flower', 'my name: Ada'];
const mk = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return [c, c.getContext('2d')]; };
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// the site's one ease, cubic-bezier(0.2, 0, 0, 1), for what is drawn on a canvas
const ease = (x) => { x = clamp(x); let s = x; for (let i = 0; i < 6; i++) { const d = 0.6 * (1 - s) * (1 - 3 * s) + 3 * s * s; if (Math.abs(d) < 1e-5) break; s = clamp(s - (0.6 * s * (1 - s) * (1 - s) + s * s * s - x) / d); } return 3 * s * s - 2 * s * s * s; };
// how far a job is after the part u of its time: it gets up to speed over the first part `r`, runs evenly, and slows over the last
const pace = (u, r) => { u = clamp(u); const S = (x) => x * x * x - (x * x * x * x) / 2; return u < r ? (r * S(u / r)) / (1 - r) : u > 1 - r ? 1 - (r * S((1 - u) / r)) / (1 - r) : (u - r / 2) / (1 - r); };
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
  <header class="sec-head keyed"><h2>${head}</h2><div class="layouts" data-layouts="laser"></div><p class="body">${body}</p></header>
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
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    const head = $('h2', el)?.textContent.trim() || 'Design your phone’s back.';
    const body = $('.sec-head .body', el)?.textContent.trim() || 'Draw it, say it, or give a picture. A laser lightens the surface in that shape: you can see it, but you can’t feel it.';
    el.innerHTML = MARKUP(head, body);

    // ── The drawing. Two layers: `base` is a drawing as it will look (a ready drawing, or one kept earlier); `ink`
    //    is what is drawn over it by hand, from words or from a picture, solid, shown as light as the laser makes it.
    const [base, bx] = mk(), [ink, ix] = mk(), [shown, sx] = mk(), [was, wx] = mk(), [out, ox] = mk(), [glow, gx] = mk();
    // the writing: `rev` is where the spot has been (there the new drawing is seen), `heat` the same but cooling,
    // `ember` the new drawing in the accent (what glows of it is where the heat is), `hot` those two together
    const [rev, rx] = mk(), [heat, hx] = mk(), [ember, ex] = mk(), [hot, tx] = mk();
    const small = Object.assign(document.createElement('canvas'), { width: AW, height: AH }), ax = small.getContext('2d', { willReadFrequently: true });
    for (const c of [rx, hx]) c.fillStyle = '#fff';
    let mode = 'draw', dirty = true, plateDirty = true, backDirty = true, glowDirty = true, glowLit = false;
    let began = still, chosen = -1, hasBase = false, accent = [255, 98, 0], kpx = 2.8;
    let variant = 'a', job = null, sway = null, busy = false, trails = [], pend = [], credit = 0, tints = [], lastT = performance.now() / 1000;
    let heatT = -9, heatTau = COOL / 2.5, heatGain = 1, heatOf = 'job', heatOn = false, ghosting = false;
    const marks = (c) => { c.globalAlpha = 1; c.drawImage(base, 0, 0); c.globalAlpha = BURN; c.drawImage(ink, 0, 0); c.globalAlpha = 1; };
    const plain = (c) => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
    // what the handset's back shows: the plate, the drawing (while one is written: only where it has been written, and what was there before going), the name at the foot
    function compose() {
      dirty = false; plain(sx); sx.clearRect(0, 0, TW, TH);
      if (began) {
        marks(sx);
        if (job) {
          sx.globalCompositeOperation = 'destination-in';
          if (job.kind === 'c') { sx.globalAlpha = job.dev; sx.fillStyle = '#000'; sx.fillRect(0, 0, TW, TH); } else sx.drawImage(rev, 0, 0);
          if (job.old > 0.004) { sx.globalCompositeOperation = 'destination-over'; sx.globalAlpha = job.old; sx.drawImage(was, 0, 0); }
        } else {
          sx.globalCompositeOperation = 'destination-out';
          for (const s of pend) for (const [a, b] of s.segs) seg(sx, a, b, s.w + 2, '#000');     // what the spot has not yet reached
          if (ghosting && heatOn) sx.drawImage(heat, 0, 0);                                    // c: a mark by hand comes up as its ghost goes
        }
        plain(sx);
      }
      ox.globalAlpha = 1; ox.fillStyle = PLATE; ox.fillRect(0, 0, TW, TH); ox.drawImage(shown, 0, 0); wordmark(ox); backDirty = true;
    }
    // the new drawing as light: what it adds to the plate, in the accent; and a small copy of it to read where it holds something
    function embers() {
      plain(ex); ex.fillStyle = PLATE; ex.fillRect(0, 0, TW, TH); marks(ex); ex.globalCompositeOperation = 'difference'; ex.fillStyle = PLATE; ex.fillRect(0, 0, TW, TH);
      ax.imageSmoothingQuality = 'high'; ax.drawImage(ember, 0, 0, AW, AH);
      ex.globalCompositeOperation = 'multiply'; ex.fillStyle = `rgb(${accent})`; ex.fillRect(0, 0, TW, TH); plain(ex);
    }
    // the light of the laser, kept apart from the drawing (the back shines with it): the fresh marks still warm, the
    // spot's faint light on the plate round it, the tail cooling behind the spot, the hair-thin bright piece at the spot
    const rgba = (a, m = 0) => `rgba(${accent.map((v) => Math.round(v + (255 - v) * m))}, ${a.toFixed(3)})`;
    function light(now) {
      plain(gx); gx.fillStyle = '#000'; gx.fillRect(0, 0, TW, TH); gx.globalCompositeOperation = 'lighter';
      if (job && job.kind === 'c') { gx.globalAlpha = job.wash; gx.fillStyle = rgba(1); gx.fillRect(0, 0, TW, TH); gx.globalAlpha = job.ghost; gx.drawImage(ember, 0, 0); gx.globalAlpha = 1; }
      if (heatOn) {
        plain(tx); tx.clearRect(0, 0, TW, TH);
        if (heatOf === 'job') { tx.drawImage(ember, 0, 0); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(heat, 0, 0); }
        else { tx.drawImage(heat, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = rgba(1); tx.fillRect(0, 0, TW, TH); }
        gx.globalAlpha = heatGain; gx.drawImage(hot, 0, 0); gx.globalAlpha = 1;
      }
      const n = tints.reduce((k, t) => k + (t.a > 0.004), 0);
      for (const t of tints) { if (t.a <= 0.004) continue; const g = gx.createRadialGradient(t.x, t.y, 0, t.x, t.y, HALO); g.addColorStop(0, rgba((0.06 * t.a) / Math.sqrt(n))); g.addColorStop(1, rgba(0)); gx.fillStyle = g; gx.fillRect(t.x - HALO, t.y - HALO, 2 * HALO, 2 * HALO); }
      const w = Math.max(1.5, 1.15 * kpx); gx.lineCap = 'butt'; gx.lineJoin = 'round';
      for (const tr of trails) {
        gx.lineWidth = w;
        for (let i = 1; i < tr.length; i++) { const p = tr[i], age = now - p.t; if (p.gap || age >= COOL) continue; const o = tr[i - 1];
          gx.strokeStyle = rgba(Math.pow(1 - age / COOL, 1.6), 0.85 * clamp(1 - age / 0.03)); gx.beginPath(); gx.moveTo(o.x, o.y); gx.lineTo(p.x, p.y); gx.stroke(); }
        if (tr.head > 0.01 && tr.length) { let i = tr.length - 1, left = HEAD; gx.strokeStyle = rgba(tr.head, 0.9); gx.lineWidth = Math.max(2, 1.7 * kpx); gx.lineCap = 'round'; gx.beginPath(); gx.moveTo(tr[i].x, tr[i].y);
          while (i > 0 && !tr[i].gap && left > 0) { const p = tr[i], o = tr[i - 1], d = Math.hypot(p.x - o.x, p.y - o.y), k = d > left ? left / d : 1; gx.lineTo(p.x + (o.x - p.x) * k, p.y + (o.y - p.y) * k); left -= d; i--; }
          gx.stroke(); gx.lineCap = 'butt'; }
      }
      plain(gx); glowDirty = true;
    }
    const settle = () => { job = null; pend = []; dirty = plateDirty = true; };

    // ── The spot's way over a whole drawing: runs (the light on, from x0 to x1 in the band y0..y1, at the height y(x))
    //    with their places in the job (q0..q1); between two runs the light is off.
    const read = () => ax.getImageData(0, 0, AW, AH).data, K = TW / AW;
    // a: every pass goes the whole width of what there is to write, the passes one under the other
    function raster() {
      const d = read(); let c0 = AW, c1 = -1, r0 = AH, r1 = -1;
      for (let r = 0; r < AH; r++) for (let c = 0; c < AW; c++) if (d[(r * AW + c) * 4] > 8) { if (c < c0) c0 = c; if (c > c1) c1 = c; if (r < r0) r0 = r; if (r > r1) r1 = r; }
      if (c1 < 0) return { runs: [], T: FADE };
      const top = Math.max(0, r0 * K - MM), foot = Math.min(TH, (r1 + 1) * K + MM), x0 = Math.max(0, c0 * K - 2 * MM), x1 = Math.min(TW, (c1 + 1) * K + 2 * MM);
      const n = Math.max(6, Math.round(((foot - top) / TH) * RASTER.N)), T = clamp((RASTER.T * n) / RASTER.N, 1.4, RASTER.T);
      return { T, runs: Array.from({ length: n }, (_, k) => { const y0 = Math.round(top + (k * (foot - top)) / n), y1 = Math.round(top + ((k + 1) * (foot - top)) / n), y = (y0 + y1) / 2; return { x0, x1, y0, y1, y: () => y, q0: k, q1: k + 1, end: true }; }) };
    }
    // b: band by band; in each the stretches that hold something, the spot at the height where most of it lies, one band to the right and the next back to the left
    function trace() {
      const d = read(), B = TRACE.bands, runs = [], gap = Math.round(TRACE.gap / K);
      const soft = (a) => a.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(a.length - 1, i + 3); j++) { s += a[j]; n++; } return s / n; });
      for (let b = 0; b < B; b++) { const r0 = Math.round((b * AH) / B), r1 = Math.round(((b + 1) * AH) / B), cy = new Float32Array(AW).fill(-1), row = [];
        for (let c = 0; c < AW; c++) { let s = 0, m = 0; for (let r = r0; r < r1; r++) { const v = d[(r * AW + c) * 4]; if (v > 8) { s += v; m += v * (r + 0.5); } } if (s) cy[c] = m / s; }
        for (let c = 0; c < AW;) { if (cy[c] < 0) { c++; continue; } let e = c; for (let n = c + 1, g = 0; n < AW && g <= gap; n++) { if (cy[n] < 0) g++; else { e = n; g = 0; } } row.push([c, e]); c = e + 1; }
        if (b % 2) row.reverse();
        row.forEach(([c0, c1], i) => { let ys = Array.from(cy.subarray(c0, c1 + 1));
          for (let a = 0; a < ys.length; a++) if (ys[a] < 0) { let n = a; while (ys[n] < 0) n++; for (let j = a; j < n; j++) ys[j] = lerp(ys[a - 1], ys[n], (j - a + 1) / (n - a + 1)); a = n; }
          ys = soft(soft(ys)); const y = (x) => { const u = clamp(x / K - c0 - 0.5, 0, ys.length - 1), a = Math.floor(u), z = Math.min(ys.length - 1, a + 1); return lerp(ys[a], ys[z], u - a) * K; };
          runs.push({ x0: (b % 2 ? c1 + 1 : c0) * K, x1: (b % 2 ? c0 : c1 + 1) * K, y0: r0 * K, y1: r1 * K, y, end: i === row.length - 1 }); }); }
      const [h0, h1, hMost] = TRACE.hop, v = clamp(runs.reduce((n, r) => n + Math.abs(r.x1 - r.x0), 0) / TRACE.lit, 2400, 12000); let q = 0, prev = null;
      for (const r of runs) { if (prev) q += Math.min(hMost, h0 + h1 * Math.hypot(r.x0 - prev.x1, r.y(r.x0) - prev.y(prev.x1))); r.q0 = q; q += Math.max(0.03, Math.abs(r.x1 - r.x0) / v); r.q1 = q; prev = r; }
      if (q > TRACE.most) { const k = TRACE.most / q; for (const r of runs) { r.q0 *= k; r.q1 *= k; } q = TRACE.most; }
      return { runs, T: Math.max(FADE, q) };
    }
    // a new drawing is begun in the way that is chosen; `was` holds what the back showed until now
    function start(now = performance.now() / 1000) {
      plain(rx); plain(hx); rx.clearRect(0, 0, TW, TH); hx.clearRect(0, 0, TW, TH); embers();
      trails = [[]]; pend = []; credit = 0; heatOf = 'job'; heatOn = ghosting = false; heatTau = COOL / 2.5; heatGain = 0.8; heatT = -9; dirty = true; turn.home = true;
      if (variant === 'c') { job = { kind: 'c', t0: now, T: CURE.T, old: 1, dev: 0, ghost: 0, wash: 0 }; sway = { t0: now }; return; }
      const { runs, T } = variant === 'a' ? raster() : trace(), Q = runs.length ? runs[runs.length - 1].q1 : 0;
      job = { kind: variant, t0: now, tl: now, T, runs, Q, i: 0, q: 0, old: 1, at: variant === 'a' ? (t) => Q * pace(t / T, RASTER.ramp) : (t) => t };
    }
    // the job goes on: what the spot passed since the last picture is written (seen, and warm), and its way is kept for the tail
    function advance(now) {
      const t = now - job.t0; job.old = 1 - ease(t / FADE); dirty = true;
      if (job.kind === 'c') { const u = t / job.T; if (u >= 1) return settle(); job.dev = ease((u - 0.3) / 0.7); job.ghost = CURE.ghost * ease(u / 0.3) * (1 - ease((u - 0.4) / 0.6)); job.wash = 0.02 * Math.sin(Math.PI * u) ** 2; return; }
      const R = job.runs, q0 = job.q, q1 = Math.min(job.Q, job.at(t)), tr = trails[0]; let lit = false;
      while (job.i < R.length && R[job.i].q0 < q1) { const r = R[job.i], d = r.q1 - r.q0, f0 = clamp((q0 - r.q0) / d), f1 = clamp((q1 - r.q0) / d);
        if (f1 > f0) { const xa = lerp(r.x0, r.x1, f0), xb = lerp(r.x0, r.x1, f1), l = Math.min(xa, xb) - 1, wd = Math.abs(xb - xa) + 2, n = Math.max(1, Math.ceil(Math.abs(xb - xa) / 14));
          rx.fillRect(l, r.y0, wd, r.y1 - r.y0); hx.fillRect(l, r.y0, wd, r.y1 - r.y0); heatT = now; heatOn = true;
          for (let j = f0 > 0 ? 1 : 0; j <= n; j++) { const f = lerp(f0, f1, j / n), x = lerp(r.x0, r.x1, f); tr.push({ x, y: r.y(x), t: lerp(job.tl, now, q1 > q0 ? clamp((r.q0 + f * d - q0) / (q1 - q0)) : 1), gap: j === 0 }); } }
        if (f1 >= 1) { if (r.end) rx.fillRect(0, r.y0, TW, r.y1 - r.y0); job.i++; } else { lit = true; break; } }
      job.q = q1; job.tl = now; tr.head = lit ? clamp(t / 0.08) : 0; job.lit = lit;
      if (q1 >= job.Q && t >= FADE) { tr.head = 0; settle(); }
    }
    // a whole drawing set at once
    function whole(make) {
      keep(); if (dirty) compose(); plain(wx); wx.clearRect(0, 0, TW, TH); wx.drawImage(shown, 0, 0); make(); for (const c of [bx, ix]) plain(c);
      began = true; plateDirty = dirty = true; if (still) { settle(); return; } start();
    }
    // by hand: a piece of a line (once for each mirror). In a and b it waits for the spot; in c it comes up by itself
    function put(segs, len, first) {
      if (still) return; const now = performance.now() / 1000;
      if (heatOf !== 'hand') { plain(hx); hx.clearRect(0, 0, TW, TH); trails = []; heatOf = 'hand'; }
      ghosting = variant === 'c'; heatTau = ghosting ? CURE.hand : COOL / 2.5; heatGain = ghosting ? 0.2 : 0.55;
      if (ghosting) { for (const [a, b] of segs) seg(hx, a, b, brush, '#fff'); heatT = now; heatOn = true; } else pend.push({ segs, len, first, t: now, w: brush });
    }
    const lay = (s, t) => { s.segs.forEach(([a, b], k) => { const tr = trails[k] || (trails[k] = []); if (s.first || !tr.length) tr.push({ x: a[0], y: a[1], t, gap: true }); tr.push({ x: b[0], y: b[1], t, gap: false }); seg(hx, a, b, s.w, '#fff'); }); heatT = t; heatOn = true; dirty = true; };
    function follow(now, dt) {
      let n = 0;
      if (variant === 'b') { credit += Math.max(TRACE.pace, pend.reduce((l, s) => l + s.len, 0) / TRACE.late) * dt; let c = credit; while (n < pend.length && pend[n].len <= c) c -= pend[n++].len; }
      else while (n < pend.length && now - pend[n].t >= LAG) n++;
      for (let j = 0; j < n; j++) { const s = pend.shift(); credit = Math.max(0, credit - s.len); lay(s, now - dt * (1 - (j + 1) / n)); }
      if (!pend.length) credit = 0;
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
      if (!geo || e.button > 0) return; try { plate.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be held */ } keep(); if (job) settle(); began = true; const p = toArt(e), ms = maps(); stroke = { last: p, ms }; hover = p; turn.home = true;
      if (erase) for (const m of ms) rub(m(p), m(p));
      else { ix.fillStyle = INK; put(ms.map((m) => { const q = m(p); ix.beginPath(); ix.arc(q[0], q[1], brush / 2, 0, 7); ix.fill(); return [q, q]; }), 0, true); }
      dirty = plateDirty = true;
    });
    plate.addEventListener('pointermove', (e) => {
      if (!geo) return; hover = toArt(e); plateDirty = true; if (!stroke) return;
      const many = e.getCoalescedEvents ? e.getCoalescedEvents() : []; let moved = false;
      for (const ev of many.length ? many : [e]) { const p = toArt(ev), far = Math.hypot(p[0] - stroke.last[0], p[1] - stroke.last[1]); if (far < 1.6) continue;
        const segs = stroke.ms.map((m) => [m(stroke.last), m(p)]); for (const [a, b] of segs) { if (erase) rub(a, b); else seg(ix, a, b, brush, INK); } if (!erase) put(segs, far, false); stroke.last = p; moved = true; }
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
    const cv = $('.laser-cv', el), card = $('.laser-phone', el), turn = { yaw: 0, vel: 0, drag: null, idle: 9, home: false }, drift = { k: 1, ph: 0 };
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
        const w = cv.clientWidth || 1, h = cv.clientHeight || 1, tall = w / h < 1, vis = Math.max(PH / (tall ? 0.8 : FILL), 9.2 / (w / h)), z = vis / (2 * tan), low = tall ? -0.035 * vis : 0; camera.position.set(0, low, z); camera.lookAt(0, low, 0); kpx = (TH / FH) / (h / vis);
        if (turn.drag) turn.idle = 0;
        else { turn.idle += dt; if (turn.idle > 2.6 && !still) turn.home = true; const rest = Math.round(turn.yaw / (2 * Math.PI)) * 2 * Math.PI;
          if (turn.home && still) { turn.yaw = rest; turn.vel = 0; turn.home = false; } else if (turn.home) { turn.vel += (-20 * (turn.yaw - rest) - 9 * turn.vel) * dt; if (Math.abs(turn.yaw - rest) < 4e-4 && Math.abs(turn.vel) < 4e-3) { turn.yaw = rest; turn.vel = 0; turn.home = false; turn.idle = 0; } } else turn.vel *= Math.exp(-dt / 0.33);
          turn.yaw += turn.vel * dt; }
        // at rest it turns very slowly to and fro; while something is written it holds still, and for a drawing that comes up at once (c) it turns once a little and back, so the light goes over the fresh marks
        let sw = 0; if (sway) { const u = (performance.now() / 1000 - sway.t0) / CURE.turnT; if (u >= 1) sway = null; else sw = CURE.turn * Math.sin(Math.PI * u) ** 2; }
        if (!still) { drift.k += ((busy ? 0 : 1) - drift.k) * (1 - Math.exp(-dt / 0.7)); drift.ph += (dt * 2 * Math.PI) / DRIFT_T; }
        hs.group.rotation.set(0.035, Math.PI + REST + turn.yaw + DRIFT * Math.sin(drift.ph) * drift.k + sw, 0);
        if (backDirty) { backDirty = false; hs.setBack(out); } if (glowDirty) { glowDirty = false; tex.needsUpdate = true; } hs.paint();
      } };
    } }));
    ctx.onLook((L) => { const n = parseInt((L.accent || '#ff6200').slice(1), 16); accent = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; });

    // ── One loop: the writing goes on, what is warm cools, what changed is drawn again ───────────────────────────
    frame(() => {
      const now = performance.now() / 1000, dt = Math.min(0.1, now - lastT); lastT = now; let live = false;
      if (job) { advance(now); live = true; }
      if (pend.length) { follow(now, dt); live = true; }
      if (heatOn) { if (now - heatT > 6 * heatTau) { heatOn = false; plain(hx); hx.clearRect(0, 0, TW, TH); } else { hx.globalCompositeOperation = 'destination-out'; hx.globalAlpha = 1 - Math.exp(-dt / heatTau); hx.fillRect(0, 0, TW, TH); plain(hx); live = true; } if (ghosting) dirty = true; }
      // the tails: what has cooled is dropped; the bright piece is there while the spot is at work
      const at = [];
      trails.forEach((tr, k) => { while (tr.length > 1 && now - tr[1].t > COOL) tr.shift(); const p = tr[tr.length - 1]; if (!p) return; if (!job) tr.head = heatOf === 'hand' ? clamp(1 - (now - p.t) / 0.09) : 0; if (tr.head > 0.01) at[k] = p; if (now - p.t < COOL) live = true; });
      // its faint light on the plate follows the spot softly, so it does not jump from line to line
      const e = 1 - Math.exp(-dt / (heatOf === 'job' ? 0.14 : 0.05)), f = 1 - Math.exp(-dt / 0.09);
      for (let k = 0; k < Math.max(tints.length, at.length); k++) { const p = at[k], t = tints[k] || (tints[k] = { x: 0, y: 0, a: 0 }); if (p) { if (t.a < 0.02) { t.x = p.x; t.y = p.y; } else { t.x += (p.x - t.x) * e; t.y += (p.y - t.y) * e; } } t.a += ((p ? 1 : 0) - t.a) * f; if (t.a > 0.004) live = true; else t.a = 0; }
      busy = live || !!stroke;
      if (live || glowLit) { light(now); glowLit = live; }
      if (dirty) compose(); if (plateDirty && mode === 'draw') drawPlate();
    });
    // begin with what was kept last time, or with a first drawing; it is written when the handset is first really seen
    const begin = () => { if (began) return; began = true; plain(wx); wx.clearRect(0, 0, TW, TH); start(); };
    // the way of writing is chosen with the layout keys; when it is changed, what is on the back is written again in the new way
    let chose = false; ctx.onLayout((v) => { variant = v; if (chose && began && !still) { if (dirty) compose(); plain(wx); wx.clearRect(0, 0, TW, TH); wx.drawImage(shown, 0, 0); start(); } chose = true; });
    document.fonts.ready.then(() => {
      const first = () => { DRAW.mountains(ix, rand(11), 'mountains moon'); ix.globalAlpha = 1; ix.globalCompositeOperation = 'source-over'; dirty = plateDirty = true; };
      const ready = () => { if (still) return; new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); begin(); } }, { threshold: 0.45 }).observe(card); };
      let kept = null; try { kept = localStorage.getItem('violet-back'); } catch { /* nothing kept */ }
      if (kept) { const im = new Image(); im.onload = () => { bx.drawImage(im, 0, 0, TW, TH); hasBase = true; dirty = plateDirty = true; ready(); }; im.onerror = () => { first(); ready(); }; im.src = kept; } else { first(); ready(); }
    });
  },
};
