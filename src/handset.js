// A handset for a page of its own (round 77): the real one (phone.js) on a canvas, its screen drawn by the run (agent.js) at any moment.
// The page says, every frame, how the handset stands (api.pose: the stage's measures: the view is 22.9 high, the handset 16.4; ry 0 is its
// face, Math.PI its back; scan 1 is the handset seen through) and which moment of the run its screen shows (api.t, in seconds).
// The handset goes to a new pose by itself, eased. It takes the look's colours, its screen grade, its light and its pictures.
//   backdrop()   the landing page's sky behind a page (as it stands behind the missions there), with the film's grain
import { createPhone } from './phone.js';
import { screenPlayer, setAccent, setThemed, setStudio } from './agent.js';
import { onLook, osTheme } from './look.js';
import { sky } from './sky.js';
import { frame } from './kit.js';

export const POSE = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, wire: 0, edge: 0, pulse: 0, scan: 0, xr: 1, band: 0, hl: 0, pal: 0, sl: 0, lv: 0.42, melt: 0, chipl: 0, alert: 0, light: 1, rim: 1, env: 0, laser: 0, spin: 0, face: 0, a: 1 };

// maxPixels (round 99): a page may cap how many points the handset is drawn in (it is drawn at the display's own density otherwise, which on
// a large dense window was 5 million points with smoothing, every frame: 20 to 33 ms a frame, measured). api.ease() takes it down a step more.
export function handset(canvas, { fix = null, maxPixels = 0, antialias = true, maxRatio = 2, minRatio = 1.4 } = {}) {   // (maxRatio, minRatio: the most and the fewest points a point; a phone asks for more, see one.js)
  const phone = createPhone(canvas, { shadows: false, antialias }), play = screenPlayer(); phone.skipIntro();
  const api = { phone, pose: { a: 0 }, t: 0, onFrame: null, look: null, idle: false };   // (idle: nothing is drawn; for a handset that is out of view)
  onLook((L) => { const Lk = fix ? fix(L) : L; api.look = Lk; phone.setMode(Lk); setAccent(Lk.accent, Lk.ground); const stu = !!osTheme()?.studio || L.layouts.design === 'studio'; phone.osTheme(stu ? null : osTheme()); setThemed(!!osTheme() && !stu);   /* (round 204: the design Studio always shows the OS's own screens, whatever the screen's colour setting) */   /* (round 203: Studio is drawn in its own colours, the OS's pictures as they are: no grade) */ setStudio(stu); phone.light = L.layouts.light || 'studio'; phone.frost = L.layouts.xray === 'glass' ? 1 : 0; });
  let sized = '', less = 1, sharp = false; const top = Math.min(window.devicePixelRatio || 1, maxRatio), ratioFor = (w, h) => (maxPixels ? Math.max(Math.min(top, minRatio), Math.min(top, Math.sqrt((maxPixels * (sharp ? 1.3 : 1)) / (w * h)) * less)) : top);
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight, key = `${w}x${h}x${less}x${sharp}`; if (w && h && key !== sized) { sized = key; phone.resize(w, h, ratioFor(w, h)); api.ratio = ratioFor(w, h); } };
  api.sharp = (v) => { sharp = !!v; };   // (round 128: a page may ask for the display's own density for a while, as /one/ does for its opening)
  api.ease = () => { if (maxPixels && api.ratio > minRatio) { less *= 0.9; return true; } return false; };   /* (never under 1.4 points a point: under that the screen's letters are seen as steps) */
  phone.onScreen = (c) => play(c, api.t); api.play = play;
  frame((time, dt) => { if (api.idle) return; size(); if (api.onFrame) api.onFrame(time, dt); Object.assign(phone.target, POSE, api.pose); if (!api.placed && api.onFrame) { api.placed = true; phone.snap(); }   /* (round 154: the first place the page gives it is where it starts, not a way from its default place) */ phone.rawScreen(true); phone.glare = 0.1; api.fr = (api.fr || 0) + 1; if (dt > 0.012 || api.fr % 2) phone.redrawScreen(); phone.frame(dt);   /* (round 144: on a screen of 120 frames a second the handset's screen is drawn every other frame, 60 a second) */ });
  return api;
}

export function backdrop(flat = 0.7) {
  const host = document.createElement('div'), grain = document.createElement('div'); host.className = 'bd-sky'; grain.className = 'bd-grain'; host.setAttribute('aria-hidden', 'true'); grain.setAttribute('aria-hidden', 'true'); document.body.prepend(host, grain);
  const air = sky(host), n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), d = im.data, r = () => (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
  for (let i = 0; i < d.length; i += 4) { const l = r() * 150; d[i] = 128 + l + r() * 46; d[i + 1] = 128 + l + r() * 30; d[i + 2] = 128 + l + r() * 52; d[i + 3] = 255; } c.putImageData(im, 0, 0); grain.style.setProperty('--grain-img', `url(${cv.toDataURL('image/png')})`);
  let g = 26; try { g = +(localStorage.getItem('violet-grain') ?? 26); } catch { /* private window */ } grain.style.setProperty('--g', (g / 100 * 0.8).toFixed(3));
  onLook((L) => { const on = L.layouts.wash === 'sky'; host.hidden = grain.hidden = !on; air.mode('abcdefghijklm_opqr'.indexOf(L.layouts.sky)); air.curve(L.layouts.curve === 'on'); air.move(false); air.after(flat, 0); air.set(on); air.move(L.layouts.skymove !== 'off'); });
  return air;
}
