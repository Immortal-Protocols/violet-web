// (round 181, the owner: "make all the icons on the thing now in the stencil style, and give me the option to switch between the icon
// styles: slit lit, stencil and marker rough") The OS's own icon films, as Faceplate draws them (src/fp, copied from the Faceplate repository:
// src/icons/art.js), on the handset's screen. Each frame of a film is SVG markup; it is made into a picture once per colour and drawn into
// the screen's canvas. A film plays, then rests three seconds, as the block pictures do on Home.
import { artFilm } from './fp/src/icons/art.js';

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
