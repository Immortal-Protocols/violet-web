// Design your phone's back, in the page: one tool in one large widget, agent first.
// The widget holds everything: the back of the phone, large, as the surface that is drawn on; one field to say what you
// want (the agent draws it); one slim pill of tools to work by hand; the ready drawings in a drawer that one key opens;
// one quiet line that says what happened, and the one action, "keep this back", at the upper right.
//   a  the back alone, as tall as the widget; the tools as a pill over it, the field as a soft pill floating on its
//      lower part; the rest shows when the pointer or the focus is in the widget (in the code and the CSS: lay c)
//   b  the back in the middle, the field as a dock across the foot, the tools as a pill at the back's left (lay a)
//   c  the back at the left, a narrow column at the right with what you asked and what was drawn (small bubbles with
//      small backs you can go back to) and the field at its foot; the tools as a pill over the back (lay b)
// While a line is drawn a point of light stands where the pen is, a few embers leave it, and the new line glows for a
// moment before it settles: all of it on one small canvas over the back, drawn only while a line is drawn or cooling,
// and not at all for reduced motion.
// The tools, all in the pill: draw, erase, the line's three widths (one key, it goes round), mirror (one key, it goes
// round: off, two sides, four sides, all round), undo, clear, add a picture; with a picture there, dots or lines and
// invert. What is said: a stand-in reads the words and draws from what it knows; the line says so.
// What is drawn is light marks on the dark plate, as it will be engraved; a stroke is on the back at once. While
// mirror is on its axis shows as a faint line; the brush and the eraser show their size as a ring under the pointer.
// The handset's view is a box of 75 : 164, the phone's own outline, never above 940 px tall: the shared renderer
// holds at most 2880 × 1900 pixels, and a larger view was drawn at one size and shown at another, stretched.
import './laser.css';
import { ORDER } from '../content.js';
const ORDER_PRICE = ORDER.price;
import { TW, TH, H as PH, FW, FH, R as PR, B as PB, PLATE, mark, RINGS, wordmark, rand } from '../model.js';
import { BACKS } from '../patterns.js';
import { $, $$, clamp, still, frame, smooth } from '../kit.js';

const INK = '#eceae2', BURN = 0.62, CX = TW / 2, CY = 700;
const FADE = 0.5;                                   // seconds: a whole drawing coming as the one before goes
const SWAY = { a: 0.1, T: 1.1 };                    // the turn as it comes (6 degrees, there and back) and its seconds
const FOV = 22, ROOM = 1.03, AXIS = 1.6;            // the camera; the air round the phone in its view; seconds the axis shows after mirror is set
const IDEAS = ['mountains under a full moon', 'waves', 'a circuit', 'orbits', 'a sun', 'a flower', 'my name: Ada'], CHIPS = ['waves', 'orbits', 'a circuit'];
const HEAD = 'Design your phone’s back.', BODY = 'Say what you want or draw it yourself, and it is engraved on the back of the phone you order.';
const KEEP = 'order', KEPT = 'order', LARGE = 'too large to keep here';
const NOTE = 'a stand‑in drew this. the agent is not connected on this page yet.', EMPTY = 'Ask for a drawing below. Each one is listed here, so you can go back to it.';
const WIDTHS = [[3, 'fine', 0.3, 16], [7, 'medium', 0.57, 40], [16, 'bold', 1, 72]];          // the brush, its name, its dot in the key, the eraser
const MIRRORS = [[1, 'off', 1], [2, 'two sides', 1], [4, 'four sides', 2]];
const RADIALS = [0, 6, 8, 12, 16];   // the radial tool: what is drawn is drawn so many times round the middle
const MOD = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'ctrl ';
const mk = (w = TW, h = TH) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// the site's one ease, cubic-bezier(0.2, 0, 0, 1), for what is drawn on a canvas
const ease = (x) => { x = clamp(x); let s = x; for (let i = 0; i < 6; i++) { const d = 0.6 * (1 - s) * (1 - 3 * s) + 3 * s * s; if (Math.abs(d) < 1e-5) break; s = clamp(s - (0.6 * s * (1 - s) * (1 - s) + s * s * s - x) / d); } return 3 * s * s - 2 * s * s * s; };
const seg = (c, a, b, w, style) => { c.strokeStyle = style; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
const plain = (c) => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
const lenses = (c, px) => { for (const k of RINGS) { c.beginPath(); c.arc(k.x, k.y, k.r, 0, 7); c.fillStyle = 'rgba(6, 6, 7, 0.55)'; c.fill(); c.lineWidth = px; c.strokeStyle = mark(0.14); c.stroke(); } };
// ── What is said: a stand-in for the agent. It reads the words and draws from what it knows how to draw. ─────────
let FINE = 1;   // "finer": the same drawing in thinner lines
const pen = (c, a = 1, w = 2) => { c.strokeStyle = c.fillStyle = INK; c.globalAlpha = a; c.lineWidth = w * FINE; c.lineCap = 'round'; c.lineJoin = 'round'; };
const DRAW = {
  mountains(c, r, words) {
    pen(c, 1, 2.2); if (/moon|night|star/.test(words)) { c.beginPath(); c.arc(400, 500, 62, 0, 7); c.stroke(); for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(70 + r() * 460, 380 + r() * 300, 0.8 + r() * 1.6, 0, 7); c.fill(); } }
    for (let l = 0; l < 4; l++) { const base = 780 + l * 95, amp = 250 - l * 42, ph = [r() * 9, r() * 9, r() * 9]; const yAt = (x) => base - amp * Math.pow(Math.abs(Math.sin(x * 0.006 + ph[0]) * 0.6 + Math.sin(x * 0.017 + ph[1]) * 0.3 + Math.sin(x * 0.045 + ph[2]) * 0.1), 1.3);
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(50, yAt(50)); for (let x = 50; x <= 550; x += 5) c.lineTo(x, yAt(x)); c.lineTo(550, 1160); c.lineTo(50, 1160); c.fill(); c.globalCompositeOperation = 'source-over';
      c.beginPath(); for (let x = 50; x <= 550; x += 5) x === 50 ? c.moveTo(x, yAt(x)) : c.lineTo(x, yAt(x)); c.stroke();
      c.globalAlpha = 0.5; c.lineWidth = FINE; for (let x = 60; x <= 540; x += 12) { const y = yAt(x); c.beginPath(); c.moveTo(x, y + 8); c.lineTo(x - 14, y + 40 + r() * 50); c.stroke(); } pen(c, 1, 2.2); }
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

// ── The signs on the keys: drawn here, in one line of 1.5 px with round ends, on a field of 20
const svg = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`;
// the mirror's axes: one line, a cross, a star
// figures made by rule, each set down with one drag: the drag's start is the middle, its length the size. Every one is a
// list of lines (each a list of points) about 0, 0 with the size 1.
const TAU = Math.PI * 2, ring = (r, n = 96) => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]);
const SHAPES = [
  ['hand', 'by hand', '<path d="M4 13c2-6 4-6 6-1s4 4 6-3"/>', null],
  ['rings', 'rings', '<circle cx="10" cy="10" r="2.4"/><circle cx="10" cy="10" r="5"/><circle cx="10" cy="10" r="7.6"/>', () => [0.2, 0.4, 0.6, 0.8, 1].map((r) => ring(r))],
  ['spiral', 'spiral', '<path d="M10 10c0-1.4 2-1.4 2 0 0 2.6-4 2.6-4 0 0-4 6-4 6 0 0 5.2-8 5.2-8 0"/>', () => [Array.from({ length: 361 }, (_, i) => { const a = (i / 360) * TAU * 6, r = i / 360; return [r * Math.cos(a), r * Math.sin(a)]; })]],
  ['rays', 'rays', '<path d="M10 2.6v3.6M10 13.8v3.6M2.6 10h3.6M13.8 10h3.6M4.8 4.8l2.5 2.5M12.7 12.7l2.5 2.5M15.2 4.8l-2.5 2.5M7.3 12.7l-2.5 2.5"/>', () => Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * TAU, r0 = i % 2 ? 0.34 : 0.16; return [[r0 * Math.cos(a), r0 * Math.sin(a)], [Math.cos(a), Math.sin(a)]]; })],
  ['rose', 'rose', '<path d="M10 10c-3-6 3-6 0 0 6-3 6 3 0 0 3 6-3 6 0 0-6 3-6-3 0 0"/>', () => [Array.from({ length: 721 }, (_, i) => { const a = (i / 720) * TAU, r = Math.cos(6 * a); return [r * Math.cos(a), r * Math.sin(a)]; }), ring(1)]],
  ['waves', 'waves', '<path d="M3 7c2.3-2.4 4.7 2.4 7 0s4.700-2.400 7 0M3 13c2.300-2.400 4.700 2.400 7 0s4.700-2.400 7 0"/>', () => Array.from({ length: 9 }, (_, k) => Array.from({ length: 121 }, (_, i) => { const x = -1 + (i / 120) * 2, y = -0.8 + k * 0.2; return [x, y + 0.07 * Math.sin(x * 9 + k * 0.7) * (1 - 0.5 * Math.abs(x))]; }))],
  ['web', 'lissajous', '<path d="M4 10c0-8 12-8 12 0s-12 8-12 0c0-4 12-4 12 0s-12 4-12 0"/>', () => [Array.from({ length: 721 }, (_, i) => { const a = (i / 720) * TAU; return [Math.sin(3 * a + 0.5), Math.sin(4 * a)]; })]],
];
const axes = (n) => svg(Array.from({ length: n }, (_, k) => { const a = Math.PI / 2 + (k * Math.PI) / n, x = 6.5 * Math.cos(a), y = 6.5 * Math.sin(a); return `<path d="M${(10 - x).toFixed(2)} ${(10 - y).toFixed(2)}L${(10 + x).toFixed(2)} ${(10 + y).toFixed(2)}"/>`; }).join(''));
const SIGN = {
  draw: svg('<path d="M4 16l.9-3.6 8.7-8.7a1.9 1.9 0 0 1 2.7 2.7l-8.7 8.7L4 16z"/><path d="M12.2 5.1l2.7 2.7"/>'),
  erase: svg('<path d="M9 16.2 4.3 11.5a1.5 1.5 0 0 1 0-2.1l5.5-5.5a1.5 1.5 0 0 1 2.1 0l3.8 3.8a1.5 1.5 0 0 1 0 2.1l-6.2 6.4"/><path d="M7 6.8l6.2 6.2"/><path d="M7.5 16.2H16"/>'),
  undo: svg('<path d="M7.5 4.5 4 8l3.5 3.5"/><path d="M4 8h7.5a4 4 0 0 1 0 8H8.5"/>'),
  clear: svg('<path d="M4 6h12"/><path d="M8 6V4.2h4V6"/><path d="M5.6 6l.7 9.8h7.4l.7-9.8"/>'),
  pic: svg('<rect x="3" y="4" width="14" height="12" rx="2.5"/><circle cx="7.3" cy="8" r="1.2"/><path d="M3.4 13.6l3.8-3.4 3.3 3 2.2-1.9 3.9 3.3"/>'),
  dots: svg(`<g class="laser-f">${[5, 10, 15].map((y, j) => [5, 10, 15].map((x, i) => `<circle cx="${x}" cy="${y}" r="${(0.7 + 0.42 * (i + j)).toFixed(2)}"/>`).join('')).join('')}</g>`),
  lines: svg([6, 10, 14].map((y) => `<path d="M3.5 ${y}c2.2-1.6 4.3 1.6 6.5 0s4.3-1.6 6.5 0"/>`).join('')),
  invert: svg('<circle cx="10" cy="10" r="6.5"/><path class="laser-f" d="M10 3.5a6.5 6.5 0 0 1 0 13z"/>'),
  send: svg('<path d="M10 15.5v-11"/><path d="M5.5 9 10 4.5 14.5 9"/>'),
  mic: svg('<rect x="7.6" y="3" width="4.8" height="9" rx="2.4"/><path d="M5 9.6a5 5 0 0 0 10 0"/><path d="M10 14.6V17"/>'),
  tick: svg('<path d="M5 10.4l3.3 3.3L15 6.9"/>'),
};
// ── the signs on the tools: drawn finely on a field of 32, as the site's machines are (one thin line, a soft fill
//    where a part has a body, one small part in the accent). The mirror's and the zoom's change with their state.
const drawn0 = (d) => `<svg class="laser-fine" viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
const LISS = Array.from({ length: 241 }, (_, i) => { const a = (i / 240) * Math.PI * 2; return `${i ? 'L' : 'M'}${(16 + 11 * Math.sin(3 * a + 0.6)).toFixed(2)} ${(16 + 11 * Math.sin(4 * a)).toFixed(2)}`; }).join('');
const ICON = {
  draw: drawn0('<g transform="rotate(42 16 16)"><path d="M12.2 7h7.600v14.500L16 28.500l-3.800-7z"/><path d="M14.730 7v14.500M17.270 7v14.500"/><path d="M12.200 21.500q1.270-1.500 2.530 0 1.270-1.500 2.540 0 1.270-1.500 2.530 0"/><path d="M12.200 7V5a1.700 1.700 0 0 1 1.700-1.700h4.200A1.700 1.700 0 0 1 19.800 5v2"/><path d="M12.200 5.200h7.600"/><path class="a" d="M14.700 26.100h2.600L16 28.500z"/></g>'),
  erase: drawn0('<g transform="rotate(-32 16 15)"><path class="f" d="M5 12.200A2.200 2.200 0 0 1 7.200 10H14v10H7.200A2.200 2.200 0 0 1 5 17.800z"/><rect x="5" y="10" width="22" height="10" rx="2.200"/><path d="M14 10v10M16.400 10v10"/></g><path d="M8 27.500h16"/>'),
  mirror: (n) => drawn0(`<path d="M16 4v24" stroke-dasharray="1.600 2.400"/>${n > 2 ? '<path d="M4 16h24" stroke-dasharray="1.600 2.400"/>' : ''}<path d="M12.500 9 5 23h7.500z"/><path class="f" d="M19.500 9 27 23h-7.500z"/><path d="M19.500 9 27 23h-7.500z"/>`),
  radial: drawn0(`<circle cx="16" cy="16" r="11.500"/>${Array.from({ length: 12 }, (_, k) => { const a = (k * Math.PI) / 6, c = Math.cos(a), q = Math.sin(a); return `<path d="M${(16 + 9.6 * c).toFixed(2)} ${(16 + 9.6 * q).toFixed(2)}L${(16 + 11.5 * c).toFixed(2)} ${(16 + 11.5 * q).toFixed(2)}"/>`; }).join('')}${Array.from({ length: 6 }, (_, k) => { const a = (k * Math.PI) / 3 - Math.PI / 2, c = Math.cos(a), q = Math.sin(a); return `<path d="M${(16 + 3.4 * c).toFixed(2)} ${(16 + 3.4 * q).toFixed(2)}L${(16 + 7.6 * c).toFixed(2)} ${(16 + 7.6 * q).toFixed(2)}"/>`; }).join('')}<circle class="a" cx="16" cy="16" r="1.700"/>`),
  shape: drawn0(`<path d="${LISS}"/>`),
  undo: drawn0('<path d="M11.500 7.500 6 13l5.500 5.500"/><path d="M6 13h12.500a6.500 6.500 0 0 1 0 13H14"/>'),
  clear: drawn0('<path d="M6 9h20"/><path d="M12.500 9V6.300h7V9"/><path class="f" d="M8.300 9h15.400l-1 15.300a1.800 1.800 0 0 1-1.800 1.700h-9.800a1.800 1.800 0 0 1-1.800-1.700z"/><path d="M8.300 9l1 15.300a1.800 1.800 0 0 0 1.800 1.700h9.800a1.800 1.800 0 0 0 1.800-1.700l1-15.300"/><path d="M13 13v9M16 13v9M19 13v9"/>'),
  zoom: (more) => drawn0(`<circle class="f" cx="14" cy="14" r="8.500"/><circle cx="14" cy="14" r="8.500"/><path d="M10.500 14h7${more ? 'M14 10.500v7' : ''}"/><path d="M20.300 20.300 27 27"/>`),
  pic: drawn0('<rect x="4.500" y="6.500" width="23" height="19" rx="3"/><circle class="a" cx="11" cy="12.500" r="1.900"/><path d="M5 22.500l6.500-6 5 4.700 3.500-3 7 6"/>'),
};
const key = (k, inner, label, tip = label, more = '') => `<button type="button" class="laser-t${more}" data-k="${k}" aria-label="${label}" data-tip="${tip}">${inner}</button>`;

const MARKUP = `
  <header class="sec-head keyed"><h2>${HEAD}</h2><div class="layouts laser-set" data-k="head" role="group" aria-label="Where the words stand"><span>words</span><button type="button" data-set="head" data-to="left">left</button><button type="button" data-set="head" data-to="centre">centre</button></div><div class="layouts laser-set" data-k="win" role="group" aria-label="How wide the window is"><span>window</span><button type="button" data-set="win" data-to="full">full</button><button type="button" data-set="win" data-to="narrow">narrow</button></div><p class="body">${BODY}</p></header>
  <div class="laser-w" data-lay="s">
    <div class="laser-stage">
      <div class="laser-ph"><canvas class="laser-cv" role="img" aria-label="The Violet phone seen from its back, with your drawing on it."></canvas><canvas class="laser-fx" aria-hidden="true"></canvas></div>
      <div class="laser-pill" role="toolbar" aria-label="tools">
        ${key('draw', '', 'draw', 'draw · b')}${key('erase', '', 'erase', 'erase · e')}
        ${key('width', '<i></i>', 'line', 'line')}${key('mirror', '', 'mirror')}${key('radial', '', 'radial')}${key('shape', '', 'pattern')}
        ${key('undo', '', 'undo', `undo · ${MOD}z`)}${key('clear', '', 'clear')}
        ${key('zoom', '', 'zoom', 'zoom')}${key('pic', '', 'add a picture', 'add a picture')}${key('style', '', 'picture')}${key('invert', SIGN.invert, 'invert the picture')}
      </div>
    </div>
    <aside class="laser-side">
      <div class="laser-tabs"><button type="button" data-tab="agent" aria-pressed="true">agent</button><button type="button" data-lib aria-expanded="false" aria-controls="laser-lib">community designs</button></div>
      <div class="laser-talk">
        <ol class="laser-log" aria-label="what you asked for and what was drawn"></ol>
        <p class="laser-empty">${EMPTY}</p>
        <div class="laser-dock">
          <div class="laser-chips" role="group"></div>
          <form class="laser-ask">
            <button type="button" class="laser-t" data-mic aria-label="speak" data-tip="speak" aria-pressed="false" hidden>${SIGN.mic}</button>
            <span class="laser-fw"><input class="laser-field" type="text" placeholder="${IDEAS[0]}" aria-label="say what you want on the back" spellcheck="false" autocomplete="off" enterkeyhint="send"><span class="laser-hints" aria-hidden="true"><i class="on">${IDEAS[0]}</i><i></i></span></span>
            <button type="submit" class="laser-t laser-send" aria-label="send" data-tip="send">${SIGN.send}</button>
          </form>
        </div>
      </div>
      <div class="laser-lib" id="laser-lib" inert><div><div class="laser-tiles" role="group" aria-label="community designs">${BACKS.map((b, i) => `<button type="button" class="laser-tile" data-i="${i}" aria-pressed="false" aria-label="${b.name}"><canvas width="224" height="510" aria-hidden="true"></canvas></button>`).join('')}</div></div></div>
      <div class="laser-foot"><p class="laser-status" role="status"></p><div class="laser-right"><button type="button" class="laser-keep" data-use>${SIGN.tick}<span>${KEEP}</span><b>$${ORDER_PRICE}</b></button><div class="laser-buy" hidden><p><b>Violet phone</b><span>with this back</span></p><p class="laser-buy-sum">$${ORDER_PRICE}</p><a class="key hot" href="#order" data-go>proceed</a></div></div></div>
    </aside>
    <input class="laser-file" type="file" accept="image/*" tabindex="-1" aria-hidden="true">
  </div>`;

export default {
  id: 'laser',
  layouts: ['a'],
  mount(el, ctx) {
    el.innerHTML = MARKUP;
    const w = $('.laser-w', el), ph = $('.laser-ph', el), cv = $('.laser-cv', el), pill = $('.laser-pill', el), status = $('.laser-status', el), useKey = $('[data-use]', el);
    const libKey = $('[data-lib]', el), lib = $('.laser-lib', el), tiles = $$('.laser-tile', el), log = $('.laser-log', el), dock = $('.laser-dock', el), chips = $('.laser-chips', el), form = $('.laser-ask', el), field = $('.laser-field', el), file = $('.laser-file', el);
    const K = Object.fromEntries($$('[data-k]', pill).map((b) => [b.dataset.k, b])), fine = matchMedia('(hover: hover) and (pointer: fine)');

    // ── The drawing. `base` is a drawing as it will look (a ready one, or one kept earlier); `ink` is what is drawn
    //    over it by hand, from words or from a picture. `shown` is the back as it is; `was` the back before a whole
    //    drawing came; `out` what the back shows (the one going into the other); `lined` is `out` with the mirror's
    //    axes and the ring of the brush, for the handset while a tool is in the hand.
    const [base, bx] = mk(), [ink, ix] = mk(), [shown, sx] = mk(), [was, wx] = mk(), [out, ox] = mk(), [lined, lx] = mk();
    let dirty = true, backDirty = true, guided = false, fade = null, sway = null, tpx = 2.5, axis = 0;
    let chosen = -1, hasBase = false, tool = fine.matches ? 'draw' : null, wi = 1, mi = 1, stroke = null, hover = null;
    let made = null, cur = 0;   // what the agent made last, while it is what the back shows; and which of the listed ones that is
    let si = 0, ri = 0, grown = 1, afterSet = () => {};
    // two settings of the section: where its words stand, and how wide the window is (kept; ?laser-head=, ?laser-win=)
    { const st = { head: 'left', win: 'full' }, ok = { head: ['left', 'centre'], win: ['narrow', 'full'] }; try { const q = new URLSearchParams(location.search); for (const k of Object.keys(st)) { const v = q.get(`laser-${k}`) || localStorage.getItem(`violet-laser3-${k}`); if (ok[k].includes(v)) st[k] = v; } } catch { /* no store */ }
      const show = () => { for (const k of Object.keys(st)) el.dataset[k] = st[k]; el.querySelectorAll('[data-set]').forEach((b) => b.setAttribute('aria-pressed', String(st[b.dataset.set] === b.dataset.to))); };
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-set]'); if (!b) return; st[b.dataset.set] = b.dataset.to; try { localStorage.setItem(`violet-laser3-${b.dataset.set}`, b.dataset.to); } catch { /* private window */ } show(); dirty = true; afterSet(); }); show(); }
    // nearer to the back: three steps by the key (or a pinch); when near, two fingers or the wheel move it about
    const ZOOMS = [1, 1.7, 2.6]; let zi = 0, zx = 0, zy = 0;
    const zoomed = () => { const z = ZOOMS[zi], mx = ((z - 1) * ph.clientWidth) / 2, my = ((z - 1) * ph.clientHeight) / 2; zx = Math.max(-mx, Math.min(mx, zx)); zy = Math.max(-my, Math.min(my, zy)); ph.style.transform = z === 1 ? '' : `translate(${zx.toFixed(1)}px, ${zy.toFixed(1)}px) scale(${z})`; w.toggleAttribute('data-zoom', z > 1); };
    ph.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); const to = Math.max(0, Math.min(ZOOMS.length - 1, zi + (e.deltaY < 0 ? 1 : -1))); if (to !== zi && Math.abs(e.deltaY) > 4) { zi = to; zoomed(); tools(); } return; } if (ZOOMS[zi] === 1) return; e.preventDefault(); zx -= e.deltaX; zy -= e.deltaY; zoomed(); }, { passive: false });
    const now = () => performance.now() / 1000, size = () => WIDTHS[wi][tool === 'erase' ? 3 : 0], sym = () => MIRRORS[mi][0];
    const marks = (c) => { c.globalAlpha = 1; c.drawImage(base, 0, 0); c.globalAlpha = BURN; c.drawImage(ink, 0, 0); c.globalAlpha = 1; };
    // where a point is drawn: itself and its mirrors; with the radial tool on, all of these so many times round the middle
    const maps = () => { const m4 = sym(), n = RADIALS[ri], base = m4 === 1 ? [(p) => p] : m4 === 2 || n ? [(p) => p, ([x, y]) => [TW - x, y]] : [(p) => p, ([x, y]) => [TW - x, y], ([x, y]) => [x, 2 * CY - y], ([x, y]) => [TW - x, 2 * CY - y]];
      if (!n) return base; const out = []; for (let k = 0; k < n; k++) { const a = (k * TAU) / n, co = Math.cos(a), sn = Math.sin(a); for (const m of base) out.push((p) => { const [x, y] = m(p); return [CX + (x - CX) * co - (y - CY) * sn, CY + (x - CX) * sn + (y - CY) * co]; }); } return out; };
    // the helps of drawing: the mirror's axes as faint lines (while the pointer is on the back, for a moment after
    // mirror is set, and always where there is no pointer to hover with), and a ring as large as the brush or the
    // eraser where the pointer is and where its mirrors are (px: one pixel of the screen, in the drawing's measures)
    function guide(c, px, t) {
      const s = sym(); c.save(); plain(c);
      { const n = RADIALS[ri]; if (n && (hover || stroke || t < axis || (tool && !fine.matches))) { c.strokeStyle = mark(0.2); c.lineWidth = px; c.beginPath(); for (let k = 0; k < n; k++) { const a = (k * TAU) / n - Math.PI / 2; c.moveTo(CX, CY); c.lineTo(CX + 290 * Math.cos(a), CY + 290 * Math.sin(a)); } c.stroke(); } }
      if (s > 1 && (hover || stroke || t < axis || (tool && !fine.matches))) { c.strokeStyle = mark(0.26); c.lineWidth = px; c.beginPath(); c.moveTo(CX, TH * 0.03); c.lineTo(CX, TH * 0.97); if (s > 2) { c.moveTo(TW * 0.04, CY); c.lineTo(TW * 0.96, CY); }
        if (s > 4) for (const d of [-1, 1]) { c.moveTo(CX - 290, CY - d * 290); c.lineTo(CX + 290, CY + d * 290); } c.stroke(); }
      if (hover && tool) { const r = Math.max(3 * px, size() / 2), ms = maps(); c.lineWidth = px * 1.25; ms.forEach((m, k) => { const q = m(hover); c.strokeStyle = mark(k ? 0.4 : 0.9); c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.stroke(); }); }
      c.restore();
    }
    function compose(t) {
      dirty = false; plain(sx); sx.fillStyle = PLATE; sx.fillRect(0, 0, TW, TH); marks(sx); wordmark(sx);
      plain(ox);
      if (fade) { const u = (t - fade.t0) / FADE; ox.drawImage(was, 0, 0); ox.globalAlpha = ease(u); ox.drawImage(shown, 0, 0); ox.globalAlpha = 1; if (u >= 1) fade = null; else dirty = true; }
      else ox.drawImage(shown, 0, 0);
      guided = !!tool || t < axis; if (guided) { plain(lx); lx.drawImage(out, 0, 0); guide(lx, tpx, t); }
      backDirty = true;
    }
    // what the back shows now is kept, and what comes is let in softly
    const soft = (turn) => { dirty = true; if (still) return; plain(wx); wx.drawImage(out, 0, 0); fade = { t0: now() }; if (turn) sway = { t0: now() }; };
    const say = (text = '') => { status.textContent = text; };
    const kept = (on) => { useKey.classList.toggle('laser-kept', on); $('span', useKey).textContent = on ? KEPT : KEEP; };
    const tip = (b, label, t = label) => { b.dataset.tip = t; b.setAttribute('aria-label', label); };
    const wipe = () => { ix.clearRect(0, 0, TW, TH); bx.clearRect(0, 0, TW, TH); hasBase = false; chosen = -1; };
    // the keys of the pill as they stand
    function tools() {
      K.draw.setAttribute('aria-pressed', tool === 'draw'); K.erase.setAttribute('aria-pressed', tool === 'erase');
      K.width.style.setProperty('--s', WIDTHS[wi][2]); tip(K.width, `line: ${WIDTHS[wi][1]}`);
      K.zoom.innerHTML = svg(`<circle cx="9" cy="9" r="5"/><path d="M13 13l4 4"/>${zi < ZOOMS.length - 1 ? '<path d="M9 7v4M7 9h4"/>' : '<path d="M7 9h4"/>'}`); K.zoom.classList.toggle('laser-off', zi === 0); tip(K.zoom, `zoom: ${ZOOMS[zi]}×`);
      K.shape.classList.toggle('laser-off', si === 0); tip(K.shape, `pattern: ${SHAPES[si][1]}`);
      K.mirror.innerHTML = axes(MIRRORS[mi][2]); K.mirror.classList.toggle('laser-off', mi === 0); tip(K.mirror, `mirror: ${MIRRORS[mi][1]}`);
      for (const k of ['draw', 'erase', 'radial', 'shape', 'undo', 'clear', 'pic']) if (!K[k].firstChild) K[k].innerHTML = ICON[k];
      K.mirror.innerHTML = ICON.mirror(sym()); K.zoom.innerHTML = ICON.zoom(zi < ZOOMS.length - 1); K.shape.classList.toggle('laser-off', si === 0); K.radial.classList.toggle('laser-off', ri === 0); tip(K.radial, ri ? `radial: ${RADIALS[ri]} times round` : 'radial: off');
      K.style.hidden = K.invert.hidden = !pic; K.style.innerHTML = style === 'halftone' ? SIGN.dots : SIGN.lines; tip(K.style, `picture as ${style === 'halftone' ? 'dots' : 'lines'}`); K.invert.setAttribute('aria-pressed', invert);
      tip(K.pic, pic ? 'another picture' : 'add a picture'); pill.toggleAttribute('data-pic', !!pic);
      if (tool) ph.dataset.tool = tool; else { delete ph.dataset.tool; hover = null; ph.removeAttribute('data-over'); } dirty = true;
    }
    // what follows from what the back shows: which small back is the one on it, what may be undone, what the chips offer
    function refresh() {
      tiles.forEach((b, i) => b.setAttribute('aria-pressed', i === chosen)); $$('.laser-shot', log).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.e === cur));
      K.undo.disabled = !past.length; w.toggleAttribute('data-talked', log.children.length > 0);
      const list = made ? ['another', ...(made.kind !== 'words' && made.k > 0.4 ? ['finer'] : []), ...(made.mirror ? [] : ['mirror it'])] : CHIPS, k = (made ? '+' : '') + list.join('|');
      if (k !== chips.dataset.k) { chips.dataset.k = k; chips.setAttribute('aria-label', made ? 'what next' : 'ideas'); chips.innerHTML = list.map((t) => `<button type="button" class="chip"${made ? ' data-next' : ''}>${t}</button>`).join(''); }
    }

    // ── Steps back, and the action
    const past = [];
    function keep() { const [c, x] = mk(); x.drawImage(ink, 0, 0); let b = null; if (hasBase) { b = mk()[0]; b.getContext('2d').drawImage(base, 0, 0); } past.push({ ink: c, base: b, chosen, made, cur }); if (past.length > 12) past.shift(); made = null; cur = 0; kept(false); }
    // a whole drawing set at once
    function whole(make, turn = true) { keep(); if (dirty) compose(now()); make(); for (const c of [bx, ix]) plain(c); soft(turn); refresh(); }
    const choose = (i) => { whole(() => { wipe(); bx.save(); BACKS[i].draw(bx); bx.restore(); hasBase = true; chosen = i; }); say(BACKS[i].name.toLowerCase()); };
    function undo() { const s = past.pop(); if (!s) return; if (dirty) compose(now()); ix.clearRect(0, 0, TW, TH); ix.drawImage(s.ink, 0, 0); bx.clearRect(0, 0, TW, TH); hasBase = !!s.base; if (s.base) bx.drawImage(s.base, 0, 0); ({ chosen, made, cur } = s); kept(false); say('one step back'); soft(false); refresh(); }
    const buy = $('.laser-buy', el); $('[data-go]', buy).addEventListener('click', (e) => { e.preventDefault(); buy.hidden = true; document.getElementById('order')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); });
    addEventListener('pointerdown', (e) => { if (!buy.hidden && !buy.contains(e.target) && !useKey.contains(e.target)) buy.hidden = true; }, true);
    useKey.addEventListener('click', () => { buy.hidden = !buy.hidden;
      const [c, x] = mk(); marks(x);
      try { localStorage.setItem('violet-back', c.toDataURL('image/png')); kept(true); say(''); } catch { say(LARGE); return; }
      try { const i = ctx.phone.addDesign(c); ctx.phone.setDesign(i, { user: true }); } catch { /* the handset of the story is not there */ }
    });

    // ── By hand, with mirrors, on the handset itself: a ray from the pointer through the view's camera onto the plane
    //    of the back, read as a place on the drawing.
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
    // ── The laser. `hot` are the pieces of line just written (where they are on the screen, how wide, when); `sparks`
    //    the embers. Both are young for less than half a second; the canvas is drawn only while there are any.
    const fx = $('.laser-fx', el), fc = fx.getContext('2d'), hot = [], sparks = [], HOT = 0.4, STEPS = 10, COOL = '150, 186, 235'; let fxOn = false, acc = '255, 122, 60', warm = '255, 176, 120';
    const toScreen = (p) => { G.v.set(FW / 2 - (p[0] / TW) * FW, FH / 2 - (p[1] / TH) * FH, 0).applyMatrix4(G.back.matrixWorld).project(G.camera); return [((G.v.x + 1) / 2) * ph.clientWidth, ((1 - G.v.y) / 2) * ph.clientHeight]; };
    const burn = (a, b, erase, wd) => { if (still || !G) return; const t = now(), A = toScreen(a), B = toScreen(b), dx = B[0] - A[0], dy = B[1] - A[1]; hot.push({ a: A, b: B, w: wd / tpx, t, erase }); if (hot.length > 1200) hot.shift();
      for (let i = erase ? (Math.random() < 0.25 ? 1 : 0) : 1 + (Math.random() < 0.4 ? 1 : 0); i > 0 && sparks.length < 140; i--) { const an = Math.atan2(-dy, -dx || 1e-3) + (Math.random() - 0.5) * 2.8, v = 26 + Math.random() * 120; sparks.push({ x: B[0], y: B[1], vx: Math.cos(an) * v, vy: Math.sin(an) * v, t, life: 0.13 + Math.random() * 0.12, erase }); } };
    function laser(t) {
      if (still) return; const live = stroke && hover && G;
      while (hot.length && t - hot[0].t > HOT) hot.shift();
      for (let i = sparks.length - 1; i >= 0; i--) if (t - sparks[i].t > sparks[i].life) sparks.splice(i, 1);
      if (!live && !hot.length && !sparks.length) { if (fxOn) { fxOn = false; fc.setTransform(1, 0, 0, 1, 0, 0); fc.clearRect(0, 0, fx.width, fx.height); } return; }
      const wpx = ph.clientWidth, hpx = ph.clientHeight, d = Math.min(devicePixelRatio || 1, 2), W = Math.round(wpx * d), Hh = Math.round(hpx * d); if (fx.width !== W || fx.height !== Hh) { fx.width = W; fx.height = Hh; }
      fxOn = true; fc.setTransform(d, 0, 0, d, 0, 0); fc.globalCompositeOperation = 'source-over'; fc.clearRect(0, 0, wpx, hpx); fc.globalCompositeOperation = 'lighter'; fc.lineCap = 'round'; fc.lineJoin = 'round';
      // the new line, glowing and cooling: the pieces of one age are one path (so they do not add up on themselves)
      for (const er of [false, true]) for (let k = 0; k < STEPS; k++) { let w0 = 0, any = false; fc.beginPath();
        for (const s of hot) { if (s.erase !== er || Math.min(STEPS - 1, Math.floor(((t - s.t) / HOT) * STEPS)) !== k) continue; any = true; w0 = Math.max(w0, s.w); fc.moveTo(s.a[0], s.a[1]); fc.lineTo(s.b[0] + 0.01, s.b[1]); }
        if (!any) continue; const u = (k + 0.5) / STEPS, a = (1 - u) * (1 - u);
        fc.strokeStyle = `rgba(${er ? COOL : acc}, ${(a * (er ? 0.07 : 0.2)).toFixed(3)})`; fc.lineWidth = w0 + 8; fc.stroke();
        fc.strokeStyle = `rgba(${er ? COOL : warm}, ${(a * (er ? 0.2 : 0.85)).toFixed(3)})`; fc.lineWidth = Math.max(1, w0); fc.stroke(); }
      // the embers: short streaks that fall a little and go out
      fc.lineWidth = 1.1;
      for (const s of sparks) { const g = t - s.t, u = g / s.life, x = s.x + s.vx * g, y = s.y + s.vy * g + 90 * g * g; fc.strokeStyle = `rgba(${s.erase ? COOL : u < 0.4 ? '255, 240, 222' : warm}, ${((1 - u) * (s.erase ? 0.35 : 0.9)).toFixed(3)})`; fc.beginPath(); fc.moveTo(x, y); fc.lineTo(x - s.vx * 0.022, y - s.vy * 0.022); fc.stroke(); }
      // the point of light where the pen is (and where its mirrors are): a soft bloom, a core in the accent, white-hot in its middle
      if (live) for (const m of stroke.ms) { const [x, y] = toScreen(m(hover)), er = stroke.erase, R = er ? 14 : 17, g = fc.createRadialGradient(x, y, 0, x, y, R), c = er ? COOL : acc;
        g.addColorStop(0, `rgba(${c}, ${er ? 0.2 : 0.62})`); g.addColorStop(0.3, `rgba(${c}, ${er ? 0.08 : 0.24})`); g.addColorStop(1, `rgba(${c}, 0)`); fc.fillStyle = g; fc.beginPath(); fc.arc(x, y, R, 0, 7); fc.fill();
        fc.fillStyle = `rgba(${c}, ${er ? 0.5 : 1})`; fc.beginPath(); fc.arc(x, y, er ? 1.5 : 1.9, 0, 7); fc.fill(); if (!er) { fc.fillStyle = '#fff'; fc.beginPath(); fc.arc(x, y, 1, 0, 7); fc.fill(); } }
    }
    const rub = (a, b) => { for (const c of [ix, bx]) { c.globalCompositeOperation = 'destination-out'; seg(c, a, b, stroke.w, '#000'); c.globalCompositeOperation = 'source-over'; } };
    const dab = (p) => { for (const m of stroke.ms) { const q = m(p); burn(q, q, stroke.erase, stroke.w); if (stroke.erase) rub(q, q); else { ix.fillStyle = INK; ix.beginPath(); ix.arc(q[0], q[1], stroke.w / 2, 0, 7); ix.fill(); } } };
    cv.addEventListener('pointerdown', (e) => {
      if (!tool || e.button > 0) return; const p = onBack(e); if (!p) return; e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be held */ }
      keep(); if (fade) { fade = null; compose(now()); } chosen = -1; refresh();
      stroke = { last: p, ms: maps(), w: size(), erase: tool === 'erase', from: tool === 'draw' && si ? p : null }; hover = p; w.dataset.stroke = ''; if (!stroke.from) dab(p); dirty = true;
    });
    cv.addEventListener('pointermove', (e) => {
      if (!tool) return; const many = stroke && e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of many.length ? many : [e]) { const p = onBack(ev); hover = p; if (!stroke) continue; if (stroke.from) { if (p) stroke.to = p; continue; }
        if (!p) { stroke.last = null; continue; } if (!stroke.last) { stroke.last = p; dab(p); continue; }
        if (Math.hypot(p[0] - stroke.last[0], p[1] - stroke.last[1]) < 1.6) continue;
        for (const m of stroke.ms) { const a = m(stroke.last), b = m(p); burn(a, b, stroke.erase, stroke.w); if (stroke.erase) rub(a, b); else seg(ix, a, b, stroke.w, INK); } stroke.last = p; }
      ph.toggleAttribute('data-over', !!hover); dirty = true;
    });
    // a pattern is set down when the drag ends: its lines are written through the same mirrors as a line by hand
    const stamp = (st) => { const c = st.from, t = st.to || c, R = Math.max(46, Math.hypot(t[0] - c[0], t[1] - c[1])), lines = SHAPES[si][3](); let n = 0;
      for (const line of lines) for (let i = 1; i < line.length; i++) { const a = [c[0] + line[i - 1][0] * R, c[1] + line[i - 1][1] * R], b = [c[0] + line[i][0] * R, c[1] + line[i][1] * R];
        for (const m of st.ms) { const A = m(a), B = m(b); seg(ix, A, B, st.w, INK); if (n++ % 4 === 0) burn(A, B, false, st.w); } } };
    const lift = (e) => { if (stroke && stroke.from) stamp(stroke); stroke = null; delete w.dataset.stroke; if (e.pointerType !== 'mouse') hover = null; dirty = true; };
    cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('pointerleave', () => { if (!stroke) { hover = null; ph.removeAttribute('data-over'); dirty = true; } });

    // ── The pill
    function setTool(t) { tool = t; tools(); say(t || ''); }
    const hand = () => { if (!tool) { tool = 'draw'; } };   // the line and the mirror belong to the hand: setting one takes the pen up
    pill.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const k = b.dataset.k;
      if (k === 'draw' || k === 'erase') setTool(tool === k ? null : k);
      else if (k === 'width') { wi = (wi + 1) % WIDTHS.length; hand(); tools(); say(`line: ${WIDTHS[wi][1]}`); }
      else if (k === 'zoom') { zi = (zi + 1) % ZOOMS.length; if (!zi) { zx = zy = 0; } zoomed(); tools(); say(zi ? `zoom ${ZOOMS[zi]}×. two fingers move it` : ''); }
      else if (k === 'shape') { si = (si + 1) % SHAPES.length; hand(); tool = 'draw'; tools(); say(si ? `pattern: ${SHAPES[si][1]}. drag on the back to set it down` : 'by hand'); }
      else if (k === 'mirror') { mi = (mi + 1) % MIRRORS.length; axis = now() + AXIS; hand(); tools(); say(`mirror: ${MIRRORS[mi][1]}`); }
      else if (k === 'radial') { ri = (ri + 1) % RADIALS.length; if (ri && mi > 1) mi = 1; axis = now() + AXIS; hand(); tools(); say(ri ? `radial: ${RADIALS[ri]} times round the middle` : 'radial: off'); }
      else if (k === 'undo') undo();
      else if (k === 'clear') { whole(wipe, false); say('cleared'); }
      else if (k === 'pic') file.click();
      else if (k === 'style') { style = style === 'halftone' ? 'lines' : 'halftone'; tools(); fromPicture(); say(`picture as ${style === 'halftone' ? 'dots' : 'lines'}`); }
      else if (k === 'invert') { invert = !invert; tools(); fromPicture(); say(invert ? 'picture inverted' : 'picture as it is'); } });

    // ── Say it: one field. Its ideas pass as its placeholder while it is empty; a few stand beside it as chips, and
    //    after the agent has drawn, the chips are what can be done with that drawing.
    let tries = 0, idea = 0; const listed = new Map(); let n = 0;
    const flip = () => { const [t, tc] = mk(); tc.drawImage(ink, 0, 0); ix.clearRect(CX, 0, CX, TH); ix.save(); ix.translate(TW, 0); ix.scale(-1, 1); ix.drawImage(t, 0, 0, CX, TH, 0, 0, CX, TH); ix.restore(); };
    // the small backs: a drawing made small, once
    const small = (to, paint) => { const [t, tc] = mk(), c = to.getContext('2d'); tc.fillStyle = PLATE; tc.fillRect(0, 0, TW, TH); tc.save(); paint(tc); tc.restore(); plain(tc); wordmark(tc); lenses(tc, 1.5); c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, to.width, to.height); to.parentNode.classList.add('laser-drawn'); };
    // what was asked and what was drawn, listed (b shows the list); the small back leads back to that drawing
    function list(said, reply, m) {
      const id = ++n, [c, x] = mk(); x.drawImage(ink, 0, 0); listed.set(id, { ink: c, made: m });
      log.insertAdjacentHTML('beforeend', `<li class="laser-you"></li><li class="laser-it"><button type="button" class="laser-shot" data-e="${id}" aria-pressed="false" aria-label="go back to this one"><canvas width="112" height="255" aria-hidden="true"></canvas></button><span></span></li>`);
      const it = log.lastElementChild; it.previousElementSibling.textContent = said; $('span', it).textContent = reply; small($('canvas', it), (tc) => { tc.globalAlpha = BURN; tc.drawImage(ink, 0, 0); });
      while (log.children.length > 16) { listed.delete(+$('.laser-shot', log.children[1]).dataset.e); log.children[0].remove(); log.children[0].remove(); }
      requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; }); return id;
    }
    function agent(m, said, reply) {
      whole(() => { FINE = m.k; wipe(); ix.save(); DRAW[m.kind](ix, rand(m.seed), m.words, m.raw); ix.restore(); plain(ix); FINE = 1; if (m.mirror) flip(); made = m; cur = list(said, reply, m); });
      say(NOTE);
    }
    function ask(raw) { raw = raw.trim(); const words = raw.toLowerCase(); if (!words) return; const kind = (READS.find(([re]) => re.test(words)) || [0, 'field'])[1];
      agent({ raw, words, kind, seed: hash(words) + tries++, k: 1, mirror: false }, raw, 'here it is'); field.value = ''; dock.removeAttribute('data-typing'); }
    const NEXT = { another: () => agent({ ...made, seed: hash(made.words) + tries++ }, 'another', 'another one'), finer: () => agent({ ...made, k: made.k * 0.6 }, 'finer', 'in finer lines'), 'mirror it': () => agent({ ...made, mirror: true }, 'mirror it', 'mirrored') };
    form.addEventListener('submit', (e) => { e.preventDefault(); ask(field.value || field.placeholder); });
    field.addEventListener('input', () => dock.toggleAttribute('data-typing', !!field.value));
    chips.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if ('next' in b.dataset) { if (made) NEXT[b.textContent](); } else ask(b.textContent); });
    log.addEventListener('click', (e) => { const b = e.target.closest('.laser-shot'), s = b && listed.get(+b.dataset.e); if (!s || +b.dataset.e === cur) return; whole(() => { wipe(); ix.drawImage(s.ink, 0, 0); made = s.made; cur = +b.dataset.e; }); say(NOTE); });
    // the ideas pass through the empty field, one fading into the next (two lines of words laid over the field)
    const hints = $$('.laser-hints i', el); let hi = 0;
    if (!still) setInterval(() => { if (field.value || document.hidden || document.activeElement === field) return; idea = (idea + 1) % IDEAS.length; field.placeholder = IDEAS[idea]; hints[hi].classList.remove('on'); hi ^= 1; hints[hi].textContent = IDEAS[idea]; hints[hi].classList.add('on'); }, 3600);
    // the field shows that it is on by brightening; reached by the keyboard, it also takes a fine ring
    let byKey = false; addEventListener('keydown', (e) => { if (e.key === 'Tab') byKey = true; }, true); addEventListener('pointerdown', () => { byKey = false; }, true);
    field.addEventListener('focus', () => form.toggleAttribute('data-kb', byKey)); field.addEventListener('blur', () => form.removeAttribute('data-kb'));
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) { const mic = $('[data-mic]', el); mic.hidden = false; form.dataset.mic = ''; let rec = null;
      mic.addEventListener('click', () => { if (rec) { rec.stop(); return; } rec = new SR(); rec.lang = 'en-US'; mic.setAttribute('aria-pressed', 'true'); say('listening');
        rec.onresult = (e) => { ask(e.results[0][0].transcript); }; rec.onend = () => { rec = null; mic.setAttribute('aria-pressed', 'false'); if (status.textContent === 'listening') say(''); }; try { rec.start(); } catch { rec.onend(); } }); }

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
    function take(f) { if (!f || !f.type.startsWith('image/')) return; const im = new Image(); im.onload = () => { pic = im; tools(); fromPicture(); say('your picture stays in your browser'); URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(f); }
    file.addEventListener('change', (e) => { take(e.target.files[0]); e.target.value = ''; });
    // a picture may be let fall anywhere on the widget
    for (const ev of ['dragenter', 'dragover']) w.addEventListener(ev, (e) => { e.preventDefault(); w.dataset.drop = ''; });
    for (const ev of ['dragleave', 'drop']) w.addEventListener(ev, (e) => { e.preventDefault(); if (ev === 'dragleave' && w.contains(e.relatedTarget)) return; delete w.dataset.drop; if (ev === 'drop') take(e.dataTransfer.files[0]); });

    // ── The ready drawings: a drawer that one key opens. Each small back is drawn once, one a frame, when it first opens.
    let drawn = false;
    const agentTab = $('[data-tab="agent"]', el); agentTab.addEventListener('click', () => setLib(false));
    function setLib(on) { w.toggleAttribute('data-open', on); libKey.setAttribute('aria-expanded', on); agentTab.setAttribute('aria-pressed', String(!on)); lib.inert = !on;
      if (on && !drawn) { drawn = true; document.fonts.ready.then(() => { let i = 0; const stop = frame(() => { small($('canvas', tiles[i]), (c) => BACKS[i].draw(c)); if (++i >= BACKS.length) stop(); }); }); } }
    libKey.addEventListener('click', () => setLib(!w.hasAttribute('data-open')));
    lib.addEventListener('click', (e) => { const b = e.target.closest('.laser-tile'); if (b) choose(+b.dataset.i); });

    // ── Keys: b draws, e erases, ⌘z or ctrl z steps back, escape shuts the drawer (enter sends: the field is a form).
    //    They are heard while the pointer or the focus is in the widget.
    addEventListener('keydown', (e) => {
      if (e.defaultPrevented || !(w.matches(':hover') || w.contains(document.activeElement))) return; const typing = e.target === field, k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && k === 'z') { if (typing && field.value) return; if (past.length) { e.preventDefault(); undo(); } return; }
      if (k === 'escape') { if (w.hasAttribute('data-open')) { setLib(false); libKey.focus({ preventScroll: true }); } return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (k === 'b') setTool('draw'); else if (k === 'e') setTool('erase');
    });

    // ── The handset in calm light, its back to the viewer, straight. Its view is a box in the phone's own proportions:
    //    the camera always shows the same height of the scene, so the phone is as tall as its box says.
    ctx.views.add(cv, (view, T) => ({ scene: new T.THREE.Scene(), camera: T.cam(FOV, 0, 0, 60), tick() {}, lazy() {
      const THREE = T.THREE, scene = T.lit(), [light, rim, sky] = scene.children, hs = T.handset(0), tan = Math.tan((FOV * Math.PI) / 360), camera = T.cam(FOV, 0, 0, 60);
      scene.environmentIntensity = 0.3; light.color.set(0xffffff); light.intensity = 1.7; light.position.set(-10, 9, 26); rim.intensity = 0.5; sky.intensity = 0.9;
      const m = hs.P.parts.back.material; m.roughness = 0.66; m.clearcoat = 0.16; m.clearcoatRoughness = 0.6; m.envMapIntensity = 0.7; m.needsUpdate = true;
      hs.show(Object.assign(new Image(), { src: '/screens/home-dark.png' })); scene.add(hs.group); hs.setBack(out);
      G = { camera, back: hs.P.parts.back, rc: new THREE.Raycaster(), ndc: new THREE.Vector2(), inv: new THREE.Matrix4(), ray: new THREE.Ray(), v: new THREE.Vector3() };
      let wasLined = false;
      return { scene, camera, tick() {
        camera.position.set(0, 0, (PH * ROOM) / (2 * tan)); camera.lookAt(0, 0, 0); tpx = (TH * PH * ROOM) / (FH * (cv.clientHeight || 1));
        // as a whole drawing comes, the handset turns a little, once, and back: the light goes over the marks
        let sw = 0; if (sway) { const u = (now() - sway.t0) / SWAY.T; if (u >= 1) sway = null; else sw = SWAY.a * Math.sin(Math.PI * u) ** 2; }
        hs.group.rotation.set(0, Math.PI + sw, 0); hs.group.updateMatrixWorld(); camera.updateMatrixWorld();
        if (backDirty || wasLined !== guided) { backDirty = false; wasLined = guided; hs.setBack(guided ? lined : out); } hs.paint();
      } };
    } }));

    frame(() => { const t = now(); if (axis && t > axis) { axis = 0; dirty = true; } if (dirty) compose(t); laser(t);
      // the window is smaller as it comes into view and grows to its full size as the section is entered
      if (el.dataset.win === 'grow' && !still && innerWidth >= 1000) { const top = w.getBoundingClientRect().top; if (top < innerHeight + 200 && top > -innerHeight) { const g = 0.84 + 0.16 * smooth((innerHeight - top) / (innerHeight * 0.8)); if (Math.abs(g - grown) > 0.0004) { grown = g; w.style.setProperty('--grow', g.toFixed(4)); } } } else if (grown !== 1) { grown = 1; w.style.removeProperty('--grow'); } });
    // b needs room for its two columns: on a screen under 1160 px it is set as a
    // (the layouts' letters and the arrangements' names in the CSS: a is lay c, b is lay a, c is lay b)
    const tight = matchMedia('(max-width: 1160px)'); let variant = 'c';
    const lay = () => { w.dataset.lay = 's'; dirty = true; requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; }); };
    ctx.onLayout(() => { lay(); }); afterSet = () => { lay(); tools(); }; tight.addEventListener('change', lay);
    ctx.onLook((L) => { w.toggleAttribute('data-dark', !!L.dark);
      // the light of the laser is the accent; the line it leaves glows in the accent made warm and light
      fc.fillStyle = '#ff7a3c'; fc.fillStyle = String(L.accent || ''); const h = /^#([0-9a-f]{6})$/i.exec(fc.fillStyle); if (h) { const c = [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16)), hotc = [255, 214, 170]; acc = c.join(', '); warm = c.map((x, i) => Math.round(x + (hotc[i] - x) * 0.55)).join(', '); } });
    // the floating parts come softly when the widget is first seen
    if (still || !('IntersectionObserver' in window)) w.dataset.in = ''; else { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); w.dataset.in = ''; } }, { threshold: 0.3 }); io.observe(w); }
    tools(); refresh();
    // begin with what was kept last time, or with the first of the drawings. It is simply there.
    document.fonts.ready.then(() => {
      const first = () => { bx.save(); BACKS[0].draw(bx); bx.restore(); plain(bx); hasBase = true; chosen = 0; refresh(); dirty = true; };
      let was0 = null; try { was0 = localStorage.getItem('violet-back'); } catch { /* nothing kept */ }
      if (was0) { const im = new Image(); im.onload = () => { bx.drawImage(im, 0, 0, TW, TH); hasBase = true; dirty = true; }; im.onerror = first; im.src = was0; } else first();
    });
  },
};
