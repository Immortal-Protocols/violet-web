// Design your phone's back. Three ways to make the drawing (by hand with mirrors, by describing it, from a picture),
// one plate to see it on, and the laser writing it on the handset as it is made: a hand-drawn line is followed along
// its own path, a whole picture is written line by line from the top.
import { TW, TH, PLATE, mark, wordmark } from './model.js';
import { createBench } from './bench.js';
import { ground } from './ground.js';
import { onLook, lookPanel } from './look.js';
import { back2d } from './back2d.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mk = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return [c, c.getContext('2d', { willReadFrequently: false })]; };
const [art, ac] = mk(), [burn, bc] = mk(), [heat, hc] = mk(), [edit, ec] = mk();
const INK = '#eceae2', BURN = 0.62, MM = 69.8 / TW, CX = TW / 2, CY = 700;
function rand(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

if (new URLSearchParams(location.search).has('embed')) document.documentElement.classList.add('embed');   // shown in a frame inside the landing page
ground(); lookPanel();
const stage = $('#stage'), phone = createBench(stage, { orbit: true }); onLook((L) => phone.setAccent(L.pure));

// ── The laser ───────────────────────────────────────────────────────────────────────────────────────────────
const queue = []; let written = 0, spot = null, raster = null, dirty = true, plateDirty = true, warm = 0;
const read = { state: $('#r-state'), pos: $('#r-pos'), len: $('#r-len'), bar: $('#r-bar') };
function seg(c, a, b, w, style) { c.strokeStyle = style; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
function stepLaser(dt) {
  // cool what was just written
  hc.globalCompositeOperation = 'destination-out'; hc.fillStyle = `rgba(0,0,0,${clamp(dt * 5)})`; hc.fillRect(0, 0, TW, TH); hc.globalCompositeOperation = 'source-over';
  let busy = false;
  if (raster) {
    busy = true; let rows = Math.max(1, Math.round(raster.speed * dt)), y = raster.y;
    while (rows > 0 && y < TH) { const r = raster.span[y]; if (r) { bc.globalAlpha = BURN; bc.drawImage(art, 0, y, TW, 1, 0, y, TW, 1); bc.globalAlpha = 1; hc.fillStyle = 'rgba(255,110,40,0.9)'; hc.fillRect(r[0], y, r[1] - r[0], 1); written += (r[1] - r[0]) * MM; rows--; spot = [r[0] + (r[1] - r[0]) * (0.5 + 0.5 * Math.sin(y * 0.9)), y]; } y++; }
    raster.y = y; read.bar.style.transform = `scaleX(${(y / TH).toFixed(4)})`; if (y >= TH) { raster = null; } dirty = true;
  } else if (queue.length) {
    busy = true; let budget = (700 + queue.length * 500) * dt; const p = queue[0];
    while (budget > 0 && p.i < p.pts.length - 1) { const a = p.pts[p.i], b = p.pts[p.i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); seg(bc, a, b, p.w, mark(BURN)); seg(hc, a, b, p.w + 2, 'rgba(255,110,40,0.95)'); written += d * MM; budget -= Math.max(d, 0.5); p.i++; spot = b; dirty = true; }
    if (p.i >= p.pts.length - 1 && !p.live) queue.shift();
    read.bar.style.transform = 'scaleX(1)';
  }
  if (spot) phone.setLaser(spot[0] / TW, spot[1] / TH, busy);
  if (!busy && spot) { phone.setLaser(0, 0, false); }
  read.state.textContent = busy ? 'writing' : written > 0 ? 'done' : 'ready';
  if (spot) read.pos.textContent = `x ${(spot[0] * MM).toFixed(1).padStart(4, '0')} · y ${(spot[1] * MM).toFixed(1).padStart(5, '0')} mm`;
  read.len.textContent = `${Math.round(written).toLocaleString('en-US')} mm`;
}
function rasterAll() { // write the whole drawing from the top, only where there is something to write
  queue.length = 0; bc.clearRect(0, 0, TW, TH); const d = ac.getImageData(0, 0, TW, TH).data, span = new Array(TH); let n = 0;
  for (let y = 0; y < TH; y++) { let a = -1, b = -1; for (let x = 0; x < TW; x++) if (d[(y * TW + x) * 4 + 3] > 20) { if (a < 0) a = x; b = x; } if (a >= 0) { span[y] = [a, b + 1]; n++; } }
  if (still) { bc.globalAlpha = BURN; bc.drawImage(art, 0, 0); bc.globalAlpha = 1; dirty = true; return; }
  raster = { y: 0, span, speed: Math.max(160, n / 5.5) }; dirty = plateDirty = true;
}
function compose() { // what the handset's back shows: the plate, the drawing still to be written (faint), what is written, what is hot
  const c = phone.back.ctx; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = PLATE; c.fillRect(0, 0, TW, TH);
  c.globalAlpha = 0.13; c.drawImage(art, 0, 0); c.globalAlpha = 1; c.drawImage(burn, 0, 0); c.globalCompositeOperation = 'lighter'; c.drawImage(heat, 0, 0); c.globalCompositeOperation = 'source-over'; wordmark(c); phone.back.touch();
}

// ── History ────────────────────────────────────────────────────────────────────────────────────────────────
const past = [];
function keep() { const [c, x] = mk(); x.drawImage(art, 0, 0); past.push(c); if (past.length > 16) past.shift(); }
function settle() { queue.length = 0; raster = null; bc.clearRect(0, 0, TW, TH); bc.globalAlpha = BURN; bc.drawImage(art, 0, 0); bc.globalAlpha = 1; dirty = plateDirty = true; }
$('#undo').addEventListener('click', () => { const c = past.pop(); if (!c) return; ac.clearRect(0, 0, TW, TH); ac.drawImage(c, 0, 0); settle(); });
$('#clear').addEventListener('click', () => { keep(); ac.clearRect(0, 0, TW, TH); settle(); written = 0; });
$('#again').addEventListener('click', () => { written = 0; rasterAll(); });

// ── Draw: by hand, with mirrors ─────────────────────────────────────────────────────────────────────────────
const plate = $('#plate'), pc = plate.getContext('2d'); let geo = null, brush = 7, erase = false, sym = 2, stroke = null, hover = null, mode = 'draw';
const maps = () => sym === 1 ? [(p) => p] : sym === 2 ? [(p) => p, ([x, y]) => [TW - x, y]] : sym === 4 ? [(p) => p, ([x, y]) => [TW - x, y], ([x, y]) => [x, 2 * CY - y], ([x, y]) => [TW - x, 2 * CY - y]]
  : Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4, co = Math.cos(a), si = Math.sin(a); return ([x, y]) => [CX + (x - CX) * co - (y - CY) * si, CY + (x - CX) * si + (y - CY) * co]; });
function sizePlate() { const d = Math.min(devicePixelRatio || 1, 2), r = plate.getBoundingClientRect(); plate.width = Math.round(r.width * d); plate.height = Math.round(r.height * d); const hh = plate.height * 0.985, ww = hh * (7.5 / 16.4), k = ww / 7.5, b = 0.26 * k; geo = { d, x: (plate.width - ww) / 2 + b, y: (plate.height - hh) / 2 + b, w: ww - 2 * b, h: hh - 2 * b, hh }; plateDirty = true; }
new ResizeObserver(sizePlate).observe(plate);
const toArt = (e) => { const r = plate.getBoundingClientRect(); return [((e.clientX - r.left) * geo.d - geo.x) / geo.w * TW, ((e.clientY - r.top) * geo.d - geo.y) / geo.h * TH]; };
plate.addEventListener('pointerdown', (e) => {
  if (mode !== 'draw' && mode !== 'ask' && mode !== 'upload') return; plate.setPointerCapture(e.pointerId); keep(); const p = toArt(e), ms = maps();
  stroke = { last: p, paths: erase ? [] : ms.map((m, k) => ({ pts: [m(p)], i: 0, w: brush, live: true, m, hold: k > 0 })) };
  if (!erase) { queue.push(stroke.paths[0]); for (const pt of stroke.paths) { ac.fillStyle = INK; ac.beginPath(); ac.arc(pt.pts[0][0], pt.pts[0][1], brush / 2, 0, 7); ac.fill(); } }
  plateDirty = dirty = true;
});
plate.addEventListener('pointermove', (e) => {
  hover = toArt(e); plateDirty = true; if (!stroke) return;
  const many = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of many.length ? many : [e]) { const p = toArt(ev); if (Math.hypot(p[0] - stroke.last[0], p[1] - stroke.last[1]) < 1.6) continue;
    if (erase) { for (const m of maps()) { ac.globalCompositeOperation = bc.globalCompositeOperation = 'destination-out'; seg(ac, m(stroke.last), m(p), 26, '#000'); seg(bc, m(stroke.last), m(p), 26, '#000'); ac.globalCompositeOperation = bc.globalCompositeOperation = 'source-over'; } }
    else for (const pt of stroke.paths) { const q = pt.m(p); seg(ac, pt.pts[pt.pts.length - 1], q, brush, INK); pt.pts.push(q); }
    stroke.last = p; dirty = true; }
});
const lift = () => { if (!stroke) return; for (const pt of stroke.paths) { pt.live = false; if (pt.hold) queue.push(pt); } stroke = null; };
plate.addEventListener('pointerup', lift); plate.addEventListener('pointercancel', lift); plate.addEventListener('pointerleave', () => { hover = null; plateDirty = true; });
function drawPlate() {
  if (!geo) return; plateDirty = false; ec.globalAlpha = 1; ec.fillStyle = PLATE; ec.fillRect(0, 0, TW, TH); ec.globalAlpha = BURN; ec.drawImage(art, 0, 0); ec.globalAlpha = 1; wordmark(ec);
  pc.clearRect(0, 0, plate.width, plate.height); back2d(pc, plate.width / 2, plate.height / 2, geo.hh, edit, 1);
  const X = (x) => geo.x + (x / TW) * geo.w, Y = (y) => geo.y + (y / TH) * geo.h, hot = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ff4a00';
  if (mode === 'draw' && sym > 1) { pc.strokeStyle = hot; pc.globalAlpha = 0.55; pc.lineWidth = 1; pc.setLineDash([4 * geo.d, 6 * geo.d]); pc.beginPath(); pc.moveTo(X(CX), geo.y + geo.h * 0.03); pc.lineTo(X(CX), geo.y + geo.h * 0.97); if (sym > 2) { pc.moveTo(geo.x + geo.w * 0.04, Y(CY)); pc.lineTo(geo.x + geo.w * 0.96, Y(CY)); } pc.stroke(); pc.setLineDash([]); pc.globalAlpha = 1; }
  if (hover && mode === 'draw') { pc.strokeStyle = hot; pc.lineWidth = 1.5 * geo.d; for (const m of maps()) { const q = m(hover); pc.beginPath(); pc.arc(X(q[0]), Y(q[1]), Math.max(3, ((erase ? 26 : brush) / TW) * geo.w / 2), 0, 7); pc.stroke(); } }
}
const pick = (id, fn) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (fn(b.dataset.v, b) !== false) $$('button', $(id)).forEach((x) => x.setAttribute('aria-pressed', x === b)); plateDirty = true; });
pick('#size', (v) => { erase = v === 'erase'; if (!erase) brush = +v; }); pick('#sym', (v) => { sym = +v; });

// ── Ask: say what you want. A stand-in for the agent: it reads the words and draws from what it knows how to draw. ──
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
let tries = 0;
function ask(raw) { const words = raw.toLowerCase().trim(); if (!words) return; keep(); const kind = (READS.find(([re]) => re.test(words)) || [0, 'field'])[1], r = rand(hash(words) + tries++); ac.clearRect(0, 0, TW, TH); ac.save(); DRAW[kind](ac, r, words, raw.trim()); ac.restore(); ac.globalAlpha = 1; ac.globalCompositeOperation = 'source-over'; written = 0; rasterAll(); }
const prompt = $('#prompt'); $('#make').addEventListener('click', () => ask(prompt.value || prompt.placeholder));
prompt.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(prompt.value || prompt.placeholder); } });
['mountains under a full moon', 'waves', 'a circuit', 'orbits', 'a sun', 'a flower', 'my name: Ada'].forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => { prompt.value = t; ask(t); }); $('#ideas').append(b); });
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) { const mic = $('#mic'); mic.hidden = false; mic.addEventListener('click', () => { const rec = new SR(); rec.lang = 'en-US'; mic.textContent = 'listening'; rec.onresult = (e) => { prompt.value = e.results[0][0].transcript; ask(prompt.value); }; rec.onend = () => { mic.textContent = 'speak'; }; try { rec.start(); } catch { mic.textContent = 'speak'; } }); }

// ── Upload: a picture, turned into what a laser can write ───────────────────────────────────────────────────
let pic = null, style = 'halftone', invert = false, picMirror = false, scale = 1;
function fromPicture() {
  if (!pic) return; keep(); const bw = 480 * scale, bh = bw * (pic.height / pic.width), [t, tc] = mk(); tc.fillStyle = '#000'; tc.fillRect(0, 0, TW, TH); tc.drawImage(pic, CX - bw / 2, 770 - bh / 2, bw, bh);
  if (picMirror) { tc.save(); tc.translate(TW, 0); tc.scale(-1, 1); tc.drawImage(t, 0, 0, CX, TH, 0, 0, CX, TH); tc.restore(); }
  const d = tc.getImageData(0, 0, TW, TH).data, lum = (x, y) => { const i = ((y | 0) * TW + (x | 0)) * 4, v = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255; return invert ? 1 - v : v; };
  const x0 = Math.max(40, CX - bw / 2), x1 = Math.min(TW - 40, CX + bw / 2), y0 = Math.max(150, 770 - bh / 2), y1 = Math.min(1160, 770 + bh / 2);
  ac.clearRect(0, 0, TW, TH); ac.fillStyle = ac.strokeStyle = INK; ac.globalAlpha = 1;
  if (style === 'halftone') { const p = 7; for (let y = y0; y < y1; y += p) for (let x = x0 + ((Math.round((y - y0) / p) % 2) * p) / 2; x < x1; x += p) { const v = lum(x, y), rr = p * 0.62 * Math.pow(v, 0.9); if (rr > 0.45) { ac.beginPath(); ac.arc(x, y, rr, 0, 7); ac.fill(); } } }
  else if (style === 'lines') { for (let y = y0; y < y1; y += 6) { for (let x = x0; x < x1; x += 2) { const v = lum(x, y); if (v > 0.08) ac.fillRect(x, y - v * 2.4, 2, v * 4.8); } } }
  else { const im = ac.createImageData(TW, TH); for (let y = y0 | 0; y < y1; y++) for (let x = x0 | 0; x < x1; x++) if (lum(x, y) > 0.5) { const i = (y * TW + x) * 4; im.data[i] = 236; im.data[i + 1] = 234; im.data[i + 2] = 226; im.data[i + 3] = 255; } ac.putImageData(im, 0, 0); }
  written = 0; rasterAll();
}
function take(file) { if (!file || !file.type.startsWith('image/')) return; const im = new Image(); im.onload = () => { pic = im; fromPicture(); URL.revokeObjectURL(im.src); $('#drop span').textContent = file.name; }; im.src = URL.createObjectURL(file); }
const drop = $('#drop'); $('#file').addEventListener('change', (e) => take(e.target.files[0]));
for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); });
for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); if (ev === 'drop') take(e.dataTransfer.files[0]); });
pick('#style', (v) => { style = v; fromPicture(); });
$('#pic').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); if (b.dataset.v === 'invert') invert = on; else picMirror = on; fromPicture(); });
$('#scale').addEventListener('change', (e) => { scale = e.target.value / 100; fromPicture(); });

// ── The three ways, one at a time ──────────────────────────────────────────────────────────────────────────
$('#mode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; const bs = $$('button', $('#mode')); bs.forEach((x) => x.setAttribute('aria-selected', x === b)); $('#mode').style.setProperty('--i', bs.indexOf(b)); $$('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== mode; }); plateDirty = true; });

// ── Keep it ────────────────────────────────────────────────────────────────────────────────────────────────
$('#use').addEventListener('click', () => {
  const [c, x] = mk(); x.globalAlpha = BURN; x.drawImage(art, 0, 0); const t = $('#toast');
  try { localStorage.setItem('violet-back', c.toDataURL('image/png')); localStorage.setItem('violet-back-art', art.toDataURL('image/png')); t.innerHTML = 'kept. it is on your order now <a href="/#order">go to order</a>'; } catch { t.textContent = 'this drawing is too large to keep in the browser'; }
  t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => { t.hidden = true; }, 6000);
});

// ── The stage: the bench, the handset in its jig, the head over it (drag to look round) ─────────────────────
const size = () => { const r = stage.getBoundingClientRect(); phone.resize(r.width, r.height); };
new ResizeObserver(size).observe(stage); size();
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now;
  stepLaser(dt); if (dirty || raster || queue.length) warm = 1.4; else warm -= dt;   // keep drawing while what was written is still cooling
  if (warm > 0) { compose(); if (dirty) plateDirty = true; dirty = false; if (warm - dt <= 0 && !dirty) { hc.clearRect(0, 0, TW, TH); compose(); } }   // cooled: nothing of the glow is left
  if (plateDirty) drawPlate(); phone.frame(dt);
}
// begin with what was kept last time, or with a first drawing so the laser has something to write
document.fonts.ready.then(() => {
  let kept = null; try { kept = localStorage.getItem('violet-back-art'); } catch { /* nothing kept */ }
  if (kept) { const im = new Image(); im.onload = () => { ac.drawImage(im, 0, 0); rasterAll(); }; im.src = kept; } else { DRAW.mountains(ac, rand(11), 'mountains moon'); ac.globalAlpha = 1; ac.globalCompositeOperation = 'source-over'; rasterAll(); }
  requestAnimationFrame(tick);
});
