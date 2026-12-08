// (round 181, the owner: "make all the icons on the thing now in the stencil style, and give me the option to switch between the icon
// styles: slit lit, stencil and marker rough") The OS's own icon films, as Faceplate draws them (src/fp, copied from the Faceplate repository:
// src/icons/art.js), on the handset's screen. Each frame of a film is SVG markup; it is made into a picture once per colour and drawn into
// the screen's canvas. A film plays, then rests three seconds, as the block pictures do on Home.
import { artFilm, artRows, artMarker } from './fp/src/icons/art.js';
import { SITE_STEN, SHIP_ROWS, SHIP_PATH } from './articons-stencil.js';

export const ARTSETS = { stencil: 'stencil', 'slit lit': 'lit', 'marker rough': 'rough' };
export const artSet = () => ARTSETS[document.documentElement.dataset.icons] || null;
const imgs = new Map(), PX = 192;
const pic = (set, name, f, i, colour) => { const key = `${set}|${name}|${i}|${colour}`; let im = imgs.get(key);
  if (!im) { const [w, h] = f.vb, svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${PX}" height="${PX}" color="${colour}">${f.frames[i]}</svg>`; im = new Image(); im.decoding = 'async'; im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; imgs.set(key, im); }
  return im.complete && im.naturalWidth ? im : null; };
// draws `name` of the set at (x, y), size × size, at time t (seconds); false when the set has no film for it (the caller draws its own)
export function drawArt(c, name, set, t, x, y, size, colour, moving = true) {
  const f = artFilm(name, set); if (!f || !f.frames.length) return false;
  const n = f.frames.length, per = n / (f.fps || 8), local = ((t % (per + 3)) + per + 3) % (per + 3), i = moving && n > 1 && local < per ? Math.min(n - 1, Math.floor(local * (f.fps || 8))) : 0;
  const im = pic(set, name, f, i, colour) || pic(set, name, f, 0, colour); if (im) c.drawImage(im, x, y, size, size); return true;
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
export const keyOf = (name) => String(name || '').toLowerCase().replace(/[^a-z]/g, '');
export function drawIcon(c, name, rows, set, t, x, y, size, colour, moving = true) {
  const key = keyOf(name), fn = filmName(name);
  if (key === 'dots') { const f = set === 'stencil' ? { vb: [24, 24], m: stencilM(SITE_STEN.dots) } : set === 'rough' ? artMarker(SHIP_PATH.d, SHIP_PATH.dots) : artRows(SHIP_ROWS, set); const im = f && staticPic(`ship|${set}`, f.vb, f.m, colour); if (im) c.drawImage(im, x, y, size, size); return !!f; }
  if (set === 'stencil' && !(fn && STEN_FP.includes(fn))) { const segs = SITE_STEN[key] || (fn && SITE_STEN[fn]); if (segs) { const im = staticPic(`sten|${key || fn}`, [24, 24], stencilM(segs), colour); if (im) c.drawImage(im, x, y, size, size); return true; } }
  if (fn && drawArt(c, fn, set, t, x, y, size, colour, moving)) return true;
  return drawArtRows(c, rows, set, x, y, size, colour);
}
