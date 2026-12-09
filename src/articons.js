// (round 181, the owner: "make all the icons on the thing now in the stencil style, and give me the option to switch between the icon
// styles: slit lit, stencil and marker rough") The OS's own icon films, as Faceplate draws them (src/fp, copied from the Faceplate repository:
// src/icons/art.js), on the handset's screen. Each frame of a film is SVG markup; it is made into a picture once per colour and drawn into
// the screen's canvas. A film plays, then rests three seconds, as the block pictures do on Home.
import { artFilm, artRows, artMarker } from './fp/src/icons/art.js';
import { SITE_STEN, SHIP_ROWS, SHIP_PATH } from './articons-stencil.js';
import { vectorIcon } from './fp/src/icons/vector.js';
// (round 191) the OS's Studio draws its pictures as one line, the weight of its type (Faceplate src/icons/vector.js, set "glyph"; copied as is)
const VEC_CSS = '<style>*{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.f,.f *{fill:currentColor;stroke:none}mask *{stroke-width:1.6}</style>';
// the Dots game's spaceship in the same line: a hull with its window, two fins, the flame under it
const SHIP_GLYPH = '<path d="M12 2.5c2.9 2.4 4.3 5.9 4.3 10.3V17H7.7v-4.2C7.7 8.4 9.1 4.9 12 2.5z"/><circle cx="12" cy="9.8" r="1.7"/><path d="M7.7 12.8 4.5 16v4l3.2-1.8M16.3 12.8 19.5 16v4l-3.2-1.8"/><path d="M10.5 19.5 12 21.5l1.5-2"/>';

export const ARTSETS = { stencil: 'stencil', 'slit lit': 'lit', 'marker rough': 'rough', glyph: 'glyph' };
export const artSet = () => ARTSETS[document.documentElement.dataset.icons] || null;
const imgs = new Map(), PX = 192;
const pic = (set, name, f, i, colour) => { const key = `${set}|${name}|${i}|${colour}`; let im = imgs.get(key);
  if (!im) { const [w, h] = f.vb, svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${PX}" height="${PX}" color="${colour}">${f.frames[i]}</svg>`; im = new Image(); im.decoding = 'async'; im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; imgs.set(key, im); }
  return im.complete && im.naturalWidth ? im : null; };
// draws `name` of the set at (x, y), size × size, at time t (seconds); false when the set has no film for it (the caller draws its own)
export function drawArt(c, name, set, t, x, y, size, colour, moving = true) {
  if (set === 'glyph') { const m = vectorIcon(name, 'glyph'); if (!m) return false; const im = staticPic(`vec|${name}`, [24, 24], VEC_CSS + m, colour); if (im) c.drawImage(im, x, y, size, size); return true; }
  const f = artFilm(name, set); if (!f || !f.frames.length) return false;
  const n = f.frames.length, per = n / (f.fps || 8), local = ((t % (per + 3)) + per + 3) % (per + 3), i = moving && n > 1 && local < per ? Math.min(n - 1, Math.floor(local * (f.fps || 8))) : 0;
  const im = pic(set, name, f, i, colour) || pic(set, name, f, 0, colour); if (im) c.drawImage(im, x, y, size, size); return true;
}

// (violet-site round 206) the same, over a picture that already has the icon: the picture's own icon is painted out (cover) only once the
// film's picture is ready, so nothing goes blank while it loads
export function drawArtOver(c, name, set, t, x, y, size, colour, cover, pad = 10, moving = true) {
  const f = artFilm(name, set); if (!f || !f.frames.length) return false;
  const n = f.frames.length, per = n / (f.fps || 8), local = ((t % (per + 3)) + per + 3) % (per + 3), i = moving && n > 1 && local < per ? Math.min(n - 1, Math.floor(local * (f.fps || 8))) : 0;
  const im = pic(set, name, f, i, colour) || pic(set, name, f, 0, colour); if (!im) return false; c.fillStyle = cover; c.fillRect(x - pad, y - pad, size + 2 * pad, size + 2 * pad); c.drawImage(im, x, y, size, size); return true;
}
// (round 184) any bitmap in a set (an application's own picture, the Dots game), through Faceplate's own drawing functions (artRows)
const rowPics = new Map();
export function drawArtRows(c, rows, set, x, y, size, colour) {
  if (!rows) return false; const key = `${set}|${colour}|${rows.join('/')}`; let im = rowPics.get(key);
  if (im === undefined) { const f = artRows(rows, set); if (!f) { rowPics.set(key, null); return false; } const [w, h] = f.vb, svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${PX}" height="${PX}" color="${colour}">${f.m}</svg>`; im = new Image(); im.decoding = 'async'; im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; rowPics.set(key, im); }
  if (!im) return false; if (im.complete && im.naturalWidth) c.drawImage(im, x, y, size, size); return true;
}
// the names the films know an application by
const FILM = { community: 'community', globe: 'community', arcade: 'arcade', chess: 'chess', games: 'arcade', notes: 'notes', maps: 'maps', compass: 'compass', music: 'music', recorder: 'recorder', calculator: 'calculator', health: 'health', icons: 'pixels', store: 'store', settings: 'settings', browser: 'browser', weather: 'weather', messages: 'messages', camera: 'camera', clock: 'clock', calendar: 'calendar', dice: 'dice', missions: 'missions', meld: 'meld' };
export const filmName = (name) => FILM[String(name || '').toLowerCase().trim().split(/\s+/).pop()] || FILM[String(name || '').toLowerCase().trim()] || null;
// the Dots game's own picture: its dots round a small square, as the game's field is
export const DOTS_ROWS = SHIP_ROWS;   // (round 185: the Dots game is a spaceship)

// (round 185) one picture in a set, by name or bitmap: the Dots game's spaceship in every set; in stencil the pieces of articons-stencil.js
// before Faceplate's row fallback; then Faceplate's film; then the bitmap through the set's drawing
const STEN_FP = ['music', 'recorder', 'calculator', 'compass', 'notes', 'maps', 'health', 'settings', 'arcade', 'pixels', 'store', 'community', 'browser'];
const statics = new Map();
const staticPic = (key, vb, m, colour) => { const k = `${key}|${colour}`; let im = statics.get(k); if (!im) { const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb[0]} ${vb[1]}" width="${PX}" height="${PX}" color="${colour}">${m}</svg>`; im = new Image(); im.decoding = 'async'; im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; statics.set(k, im); } return im.complete && im.naturalWidth ? im : null; };
const stencilM = (segs) => `<path d="${segs.map(([a, b, c2, d]) => `M${+a.toFixed(2)} ${+b.toFixed(2)}L${+c2.toFixed(2)} ${+d.toFixed(2)}`).join('')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`;
// (round 191) the missions' own pictures, in the same line (the OS draws them so in its Missions: a timer, two arrows, a keyboard, a battery, a file, a sealed box)
const MGLYPH = { converter: '<path d="M4 8.5h14.5M15 5l3.5 3.5L15 12M20 15.5H5.5M9 12l-3.5 3.5L9 19"/>', keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9.3 10h.01M12.6 10h.01M15.9 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6"/>',
  battery: '<rect x="2.5" y="7" width="17" height="10" rx="2"/><path d="M21.5 10.5v3"/><path class="f" d="M5 9.5h7v5H5z"/>', files: '<path d="M5.5 2.5h9l4 4v15h-13z"/><path d="M14.5 2.5v4h4"/><rect x="9" y="12.5" width="6" height="5" rx="1"/><path d="M10.2 12.5v-1.3a1.8 1.8 0 0 1 3.6 0v1.3"/>',
  sandbox: '<path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z"/><path d="M3.5 7 12 11.5 20.5 7M12 11.5v10"/>', timer: '<circle cx="12" cy="13" r="8.5"/><path d="M12 8.5V13l3 2M9.5 2.5h5"/>' };
export function drawGlyph(c, name, x, y, size, colour) { const m = MGLYPH[name] || vectorIcon(name, 'glyph'); if (!m) return false; const im = staticPic(`vec|${name}`, [24, 24], VEC_CSS + m, colour); if (im) c.drawImage(im, x, y, size, size); return true; }
export function drawMarker(c, key, d, dots, x, y, size, colour) { const f = artMarker(d, dots); if (!f) return false; const im = staticPic(`mk|${key}`, f.vb, f.m, colour); if (im) c.drawImage(im, x, y, size, size); return true; }   // (round 205: the game's ships drawn in the rough marker)
export const keyOf = (name) => String(name || '').toLowerCase().replace(/[^a-z]/g, '');
export function drawIcon(c, name, rows, set, t, x, y, size, colour, moving = true) {
  const key = keyOf(name), fn = filmName(name);
  if (set === 'glyph') { const m = key === 'dots' ? SHIP_GLYPH : vectorIcon(fn || key, 'glyph') || vectorIcon(key, 'glyph'); if (!m) return false; const im = staticPic(`vec|${key}`, [24, 24], VEC_CSS + m, colour); if (im) c.drawImage(im, x, y, size, size); return true; }
  if (key === 'dots') { const f = set === 'stencil' ? { vb: [24, 24], m: stencilM(SITE_STEN.dots) } : set === 'rough' ? artMarker(SHIP_PATH.d, SHIP_PATH.dots) : artRows(SHIP_ROWS, set); const im = f && staticPic(`ship|${set}`, f.vb, f.m, colour); if (im) c.drawImage(im, x, y, size, size); return !!f; }
  if (set === 'stencil' && !(fn && STEN_FP.includes(fn))) { const segs = SITE_STEN[key] || (fn && SITE_STEN[fn]); if (segs) { const im = staticPic(`sten|${key || fn}`, [24, 24], stencilM(segs), colour); if (im) c.drawImage(im, x, y, size, size); return true; } }
  if (fn && drawArt(c, fn, set, t, x, y, size, colour, moving)) return true;
  return drawArtRows(c, rows, set, x, y, size, colour);
}
