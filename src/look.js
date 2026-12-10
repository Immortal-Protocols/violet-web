import { BACKDROPS } from './backdrops.js';
// The look of the site: a ground, an accent, how strong the film grain is, the scan's colours, and which layout each
// section that has more than one is shown in. Chosen in a small panel and kept in this browser.
// A link can set them too: ?theme=paper  or  ?mode=coal&accent=pink&grain=fine&uses=b&store=c
const dark = (ground, box, box2, key, line, ink = '#f2f1ec') => ({ ground, box, box2, key, ink, ink2: '#a3a29b', ink3: '#6c6b66', line, tile: box, onTile: ink });
export const MODES = [
  { id: 'void', name: 'Void', dark: true, v: dark('#000000', '#0a0a0a', '#121212', '#1c1c1c', '#1f1f1f') },
  { id: 'black', name: 'Black', dark: true, v: dark('#050505', '#0f0f0f', '#161616', '#212121', '#242424') },
  { id: 'coal', name: 'Coal', dark: true, v: dark('#0c0c0d', '#161617', '#1d1d1f', '#28282a', '#2a2a2c') },
  { id: 'graphite', name: 'Graphite', dark: true, v: dark('#151516', '#1f1f21', '#27272a', '#323235', '#343437') },
  // after the pixel picture on the dotted green ground: a black with green in it
  { id: 'moss', name: 'Moss', dark: true, v: { ...dark('#060a07', '#0c120e', '#121a15', '#1b251e', '#1c2620', '#f3f6f2'), ink2: '#9aa59d', ink3: '#616b64' } },
  // after the dark close-up of the instrument: a warm black, and the cool white of its display
  { id: 'ember', name: 'Ember', dark: true, v: { ...dark('#070505', '#110d0c', '#191413', '#241d1b', '#261f1d', '#e9eef2'), ink2: '#a39d9a', ink3: '#6e6663' } },
  // after Dieter Rams's Braun: ivory and warm greys with the strong orange; and its dark, a warm brown-black
  { id: 'ivory', name: 'Ivory', dark: false, v: { ground: '#ebe5d6', box: '#e0d9c8', box2: '#d5cdba', key: '#cac2ae', ink: '#2b2622', ink2: '#5f574e', ink3: '#8c8376', line: '#cfc7b6', tile: '#e0d9c8', onTile: '#2b2622' } },
  { id: 'stone', name: 'Stone', dark: false, v: { ground: '#d8d4cc', box: '#ccc8bf', box2: '#c1bcb2', key: '#b6b1a6', ink: '#26221e', ink2: '#57514a', ink3: '#857e75', line: '#bdb8ae', tile: '#ccc8bf', onTile: '#26221e' } },
  { id: 'braun', name: 'Braun', dark: true, v: { ground: '#111110', box: '#191817', box2: '#21201e', key: '#2b2a28', ink: '#e8e5df', ink2: '#a4a09a', ink3: '#6d6a65', line: '#2a2927', tile: '#191817', onTile: '#e8e5df' } },
  { id: 'grey', name: 'Grey', dark: false, v: { ground: '#e5e5e5', box: '#d9d9d9', box2: '#cfcfcf', key: '#c8c8c8', ink: '#0c0c0c', ink2: '#4d4d4d', ink3: '#7a7a7a', line: '#bebebe', tile: '#d9d9d9', onTile: '#0c0c0c' } },
  // after the sheet of black dots, the keyboard, the drawn globe: paper and black
  { id: 'white', name: 'White', dark: false, mono: true, v: { ground: '#ffffff', box: '#f2f2f2', box2: '#e9e9e9', key: '#dedede', ink: '#000000', ink2: '#4d4d4d', ink3: '#8a8a8a', line: '#e4e4e4', tile: '#f2f2f2', onTile: '#000000' } },   // (round 76: the ground of the two web variants)
  { id: 'paper', name: 'Paper', dark: false, v: { ground: '#f2f1ee', box: '#e7e6e2', box2: '#dddcd7', key: '#d3d2cd', ink: '#0b0b0b', ink2: '#484846', ink3: '#807f7b', line: '#cfcec9', tile: '#e7e6e2', onTile: '#0b0b0b' } },
  // blue alone: on this ground the accent is the blue itself
  { id: 'cobalt', name: 'Cobalt', dark: false, mono: true, v: { ground: '#c4c9cc', box: '#b7bdc1', box2: '#adb4b8', key: '#a5adb2', ink: '#1a27d6', ink2: '#3a45c8', ink3: '#636cc6', line: '#9aa3bd', tile: '#b7bdc1', onTile: '#1a27d6' } },
  // after the drawn plan on its grey sheet: the grey of mist with the blue taken out of it, black lines, and the dark red of its measures as the accent
  { id: 'plan', name: 'Plan', dark: false, v: { ground: '#a3a6a8', box: '#989b9d', box2: '#8e9193', key: '#85888a', ink: '#0e0e0e', ink2: '#2f3031', ink3: '#565859', line: '#8a8d8f', tile: '#989b9d', onTile: '#0e0e0e' } },
  // three lighter sheets of the same (the owner: "slightly too grey, slightly lighter"): one step lighter; two steps, nearly without colour; and as light, a little warm, like drafting film
  { id: 'plan2', name: 'Plan 2', dark: false, v: { ground: '#b4b7b9', box: '#a8abad', box2: '#9ea1a3', key: '#95989a', ink: '#0e0e0e', ink2: '#323334', ink3: '#5c5e5f', line: '#999c9e', tile: '#a8abad', onTile: '#0e0e0e' } },
  { id: 'plan3', name: 'Plan 3', dark: false, v: { ground: '#c3c5c6', box: '#b7b9ba', box2: '#adafb0', key: '#a4a6a7', ink: '#0e0e0e', ink2: '#38393a', ink3: '#666869', line: '#a8aaab', tile: '#b7b9ba', onTile: '#0e0e0e' } },
  { id: 'plan4', name: 'Plan 4', dark: false, v: { ground: '#cac9c5', box: '#bebdb9', box2: '#b4b3af', key: '#abaaa6', ink: '#0f0e0d', ink2: '#3a3936', ink3: '#696763', line: '#afaeaa', tile: '#bebdb9', onTile: '#0f0e0d' } },
  // after the drawing seen through in indigo on pale lilac
  { id: 'lilac', name: 'Lilac', dark: false, mono: true, v: { ground: '#e2dfe7', box: '#d6d2df', box2: '#cbc7d7', key: '#c1bcd0', ink: '#2419b8', ink2: '#463db8', ink3: '#7c76bd', line: '#bdb8d2', tile: '#d6d2df', onTile: '#2419b8' } },
];
export const ACCENTS = [
  { id: 'signal', name: 'Orange', v: '#ff6200' },
  { id: 'red', name: 'Red', v: '#ff3b1f' },
  { id: 'coral', name: 'Red light', v: '#ff5a45' },
  { id: 'oxide', name: 'Oxide', v: '#9c1717' },
  { id: 'brick', name: 'Oxide light', v: '#b8291f' },
  { id: 'pink', name: 'Pink', v: '#ff2e93' },
  { id: 'green', name: 'Green', v: '#35e067' },
  { id: 'acid', name: 'Acid', v: '#d8ff2a' },
  { id: 'blue', name: 'Blue', v: '#2f6bff' },
  { id: 'bone', name: 'Bone', v: '#f2f1ec' },
];
// whole looks, each taken from one of the reference pictures
export const THEMES = [
  { id: 'signal', name: 'signal', mode: 'black', accent: 'signal' },
  { id: 'rams', name: 'rams', mode: 'ivory', accent: 'signal' },
  { id: 'stone', name: 'stone', mode: 'stone', accent: 'signal' },
  { id: 'braun', name: 'braun', mode: 'braun', accent: 'signal' },
  { id: 'paper', name: 'paper', mode: 'paper', accent: 'signal' },
  { id: 'dots', name: 'dots', mode: 'paper', accent: 'bone' },
  { id: 'xray', name: 'x-ray', mode: 'lilac', accent: 'signal' },
  { id: 'terminal', name: 'terminal', mode: 'moss', accent: 'green' },
  { id: 'macro', name: 'macro', mode: 'ember', accent: 'red' },
  { id: 'mist', name: 'mist', mode: 'cobalt', accent: 'signal' },
  { id: 'plan', name: 'plan', mode: 'plan', accent: 'oxide' },
  { id: 'plan2', name: 'plan 2', mode: 'plan2', accent: 'red' },
  { id: 'plan3', name: 'plan 3', mode: 'plan3', accent: 'red' },
  { id: 'plan4', name: 'plan 4', mode: 'plan4', accent: 'red' },
  { id: 'te', name: 'grey', mode: 'grey', accent: 'signal' },
];
export const SCANS = ['auto', 'bone', 'thermal', 'spectrum', 'trace'];
export const GRAINS = ['off', 'fine', 'film', 'heavy'];
export const CORNERS = ['square', 'soft', 'round', 'full'];   // how round containers and keys are
// sections that can be seen in more than one layout: their key, and the layouts' letters (each section names its own)
export const LAYOUTS = {};
const KEY = 'violet-look-10', listeners = new Set();
const q = new URLSearchParams(location.search);
let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* first visit */ }
if (!saved.t2) delete saved.type;   // the face chosen before Favorit became the first is forgotten once
if (!saved.s2) delete saved.sky;    // the ground chosen before j became the first is forgotten once (round 44)
if (!saved.d5) for (const k of ['cam', 'talk', 'boxes', 'share', 'makers', 'steps', 'flow', 'clock', 'drive']) delete saved[k];   // what the owner named as the first choices in round 48: what was kept before is forgotten once
if (!saved.d6) for (const k of ['share', 'boxes', 'board', 'build', 'order', 'hero', 'words', 'sky', 'steps', 'flow', 'talk', 'cam', 'makers', 'drive']) delete saved[k];   // round 49: the owner named his first choices again
if (!saved.d9) delete saved.game;   // the shooter became the first game (the game kept before is forgotten once)
if (!saved.d8) delete saved.sky;   // and its ground is r (the greyer j): the ground kept before is forgotten once
if (!saved.d7) for (const k of ['wash', 'washAfter', 'curve']) delete saved[k];   // round 54: the owner's "set 2" became the first look
if (!saved.d10) for (const k of ['build', 'board', 'boardname', 'heading', 'pboard', 'pbuild', 'porder', 'order', 'says', 'ptsfx', 'psteps', 'skip', 'steps', 'flow', 'cam', 'game', 'share', 'makers', 'boxes', 'drive', 'talk', 'kernel', 'proof', 'ktext']) delete saved[k];   // round 72: the owner's choices of 6 Dec are the first ones; what was kept for them before is forgotten once
if (!saved.d11) for (const k of ['sky', 'skyHue', 'skySat', 'skyLight', 'skyBlur', 'skymove', 'wash', 'washAfter', 'curve', 'mode', 'accent', 'grain', 'corners', 'cgrain']) delete saved[k];   // round 73: the owner's "set 4" (pasted 6 Dec) is the first look: ground q, its hue turned 21 degrees, its colour at 75 %; the look kept before is forgotten once
if (!saved.d12) delete saved.corners;   
if (!saved.d13) delete saved.icons;   // round 181: the OS's stencil icons are the first choice; a kept choice of before is forgotten once   // round 75: soft corners are the first choice; a kept choice of before is forgotten once
if (!saved.f2) delete saved.flow;   // and the flow chosen before "push" became the first (round 46)
const pick = (k, list, d) => { const v = q.get(k) || saved[k] || d; return list.includes(v) ? v : d; };
const th = THEMES.find((t) => t.id === q.get('theme'));
const state = { mode: th ? th.mode : pick('mode', MODES.map((m) => m.id), 'plan3'), accent: th ? th.accent : pick('accent', ACCENTS.map((a) => a.id), 'brick'),   /* (the owner's look of 5 Dec: the ground of plan 3, the accent Oxide light) */ scan: pick('scan', SCANS, 'auto'), grain: pick('grain', GRAINS, 'fine'), corners: pick('corners', CORNERS, 'soft') };
// the layouts the owner chose (round twelve); any other section starts on its first
const FIRST = { hero: 'd', words: 'e', security: 'd', can: 'b', build: 'o', board: 'f', boardname: 'leaderboard', heading: '3',   /* (round 72: build o, board f, "Leaderboard.": the owner's screenshots of 6 Dec) */ order: 'a', source: 'h', type: 'favorit', steps: 'b', flow: 'push', sky: 'q', makers: 'both', cam: 'moves', talk: 'centre', boxes: 'ahead', share: 'pills', drive: 'time', wash: 'sky', washAfter: 'return', curve: 'on', game: 'raid' };
// grain in the containers: 0 none … 60 strong; a tile of specks made once for each strength
state.cgrain = Math.max(0, Math.min(60, +(q.get('cgrain') ?? saved.cgrain ?? 0) || 0)); let tileOf = -1;
// the opening's ground: its hue turned (degrees), the strength of its colour and its lightness (per cent), a blur (px)
const num = (k, d, lo, hi) => { const v = +(q.get(k.toLowerCase()) ?? saved[k] ?? d); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
state.hue = num('hue', -1, -1, 360); state.hueSat = num('hueSat', 82, 0, 100);   // (round 77) the active colour by hand: a hue (-1: the look's own accent) and how strong it is
state.skyHue = num('skyHue', 21, -180, 180); state.skySat = num('skySat', 75, 0, 220); state.skyLight = num('skyLight', 100, 50, 150); state.skyBlur = num('skyBlur', 0, 0, 30);
function containerGrain(v) { const d = document.documentElement; d.dataset.cgrain = v > 0 ? '1' : '0'; if (v === tileOf || v <= 0) return; tileOf = v;
  const n = 200, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), a = im.data;
  for (let i = 0; i < a.length; i += 4) { const l = Math.random() < 0.5 ? 0 : 255, r = (Math.random() + Math.random()) / 2; a[i] = a[i + 1] = a[i + 2] = l; a[i + 3] = Math.round(r * r * v * 2.4); } c.putImageData(im, 0, 0); d.style.setProperty('--cgrain', `url(${cv.toDataURL('image/png')})`); }
state.d10 = 1; state.d11 = 1; state.d12 = 1; state.d13 = 1; state.t2 = 1; state.s2 = 1; state.f2 = 1; state.d5 = 1; state.d6 = 1; state.d7 = 1; state.d8 = 1; state.d9 = 1;
export function registerLayouts(key, list, first) { LAYOUTS[key] = list; state[key] = pick(key, list, (first !== undefined && list.includes(first) ? first : null) || FIRST[key] || list[0]); }   // (first: a page may name its own first choice, e.g. from a kept default)

// the faces to try the page in (those installed on this Mac; none is shipped): chosen in the look menu
export const TYPES = ['space', 'diatype', 'favorit', 'system', 'inter', 'geist', 'instrument', 'hanken', 'manrope', 'figtree', 'onest', 'albert', 'host', 'mona', 'md', 'mono']; registerLayouts('type', TYPES);
// the open faces come from a font host (Bunny Fonts), and only when one of them is chosen: so they are seen on any machine
const WEB = { inter: 'inter:300,400,500', geist: 'geist:300,400,500', instrument: 'instrument-sans:400,500', hanken: 'hanken-grotesk:300,400,500', manrope: 'manrope:300,400,500', figtree: 'figtree:300,400,500', onest: 'onest:300,400,500', albert: 'albert-sans:300,400,500' }, fetched = new Set();
function face(id) { if (!WEB[id] || fetched.has(id)) return; fetched.add(id); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.bunny.net/css?family=${WEB[id]}&display=swap`; document.head.append(l); }
export const LINES = ['plain', 'rough', 'wiggle', 'texture']; registerLayouts('lines', LINES);
// the whole page on the opening's sky (off: the sky ends with the agent's section, as it was; sky: it stays in the window all the way down, and the page takes the dark look's tones so its words read on it)
export const WASH = ['off', 'sky']; registerLayouts('wash', WASH);
// how the page is laid out on a phone: new (round 57), or as it was before
export const NARROWS = ['new', 'before']; registerLayouts('narrow', NARROWS);
// round 58. On a phone: where the run's steps stand (foot: one plate on a soft blur at the foot of the window; caption: the same place, type only;
// top: the row under the bar of round 57; list: all four at the foot). And for every width: the way out of the run (key: a key "skip the demo";
// push: keep scrolling at its end; end: a key that takes the run to its end; off), and a line over the opening's order key.
// round 60: the steps on a phone are pills only (foot: the one that is on; row: it and the marks of the others, at the foot; top: that row under the bar;
// caption and list were rejected and are gone). Where the key out of the run stands: under the steps, in the middle of the foot with the arrow, the arrow
// alone, or the corner of round 58.
// round 62: what the pills beside the run say: what you get (benefits: three pills, the second counting its points up) or what happens (steps: the eight of before)
export const SAYS = ['benefits', 'steps']; registerLayouts('says', SAYS);
// round 65: how the points come. ticks: small "+5"s rise from the counter; roll: the counter alone; track: a line of three stretches fills under it;
// sparks: a few dots leave the figure; fly: the dots through the air of round 63
export const PTSFX = ['swarm', 'scatter', 'stream', 'roll', 'track']; registerLayouts('ptsfx', PTSFX);   /* (round 69: swarm first: "I think Swarm looks best") */   /* (round 67: fly first, drawn anew; sparks is gone) */
export const PSTEPS = ['foot', 'row', 'top'], SKIPS = ['off', 'push'], HEROSUB = ['off', 'on']; registerLayouts('psteps', PSTEPS); registerLayouts('skip', SKIPS); registerLayouts('herosub', HEROSUB);
// (round 75) the pictures: blocks, cells, hollow lines, or the dots as they were (src/pixels.js). The handset's screen: in the page's own colours, or in a
// grade of its own (what is ground, what is ink, what is the accent). The handset's light: the studio, or a pool of light that leaves part of it in shadow
// (still, or passing over it as the page is scrolled).
export const ICONSET = ['stencil', 'slit lit', 'marker rough', 'glyph', 'block', 'bold', 'cells', 'line', 'dots'], LIGHTS = ['studio', 'shadow', 'sweep']; registerLayouts('icons', ICONSET); registerLayouts('light', LIGHTS);
export const XRAYS = ['scan', 'glass']; registerLayouts('xray', XRAYS);   // (round 76) the handset seen through: the scanner's fine picture, or glossy glass with what is inside out of focus
// (round 76) a grade of the screen: its ground, its widgets (the tiles and rows: a colour of their own, so they can be seen on a black ground too), its ink, its accent.
// "custom" is the four colour fields of the look panel (they start from the grade that was on).
export const OSTHEMES = {
  green: { paper: '#cfe8bc', box: '#bbd9a6', ink: '#1f3d2b', acc: '#0b1d13' }, moss: { paper: '#14241a', box: '#213a2a', ink: '#cfe8bc', acc: '#9be36a' },
  bone: { paper: '#e9e6dc', box: '#d8d4c6', ink: '#1b1a17', acc: '#d0342c' }, grey: { paper: '#c4c3bf', box: '#b1b0ab', ink: '#1c1c1c', acc: '#000000' }, greyred: { paper: '#d2d1cc', box: '#bfbeb8', ink: '#1c1c1c', acc: '#d0342c' },
  slate: { paper: '#8d9399', box: '#7b838a', ink: '#0f1113', acc: '#f2f1ec' }, ice: { paper: '#dfe7ee', box: '#cbd6e0', ink: '#14202b', acc: '#1f6feb' },
  graphite: { paper: '#2b2c2e', box: '#3d3e41', ink: '#ecebe6', acc: '#ff5a14' }, black: { paper: '#000000', box: '#1d1d1f', ink: '#f2f1ec', acc: '#e03a2f' }, ink: { paper: '#050505', box: '#171717', ink: '#f2f1ec', acc: '#ffffff' },
  violet: { paper: '#1a1526', box: '#2c2342', ink: '#ece8f7', acc: '#a98bff' }, amber: { paper: '#120d05', box: '#261c0b', ink: '#ffb648', acc: '#ff7a1a' },
  // (round 191) the OS's Studio (Faceplate round 38 w to 40): white, tiles one tone step down, black ink and a soft grey ink for what is said second, the one dark thing the black key
  studio: { paper: '#ffffff', box: '#f0f0f0', ink: '#0f0f0f', ink2: '#5c5c5c', acc: '#000000', studio: 1 } };
// (round 76) a variant of the whole website: what it sets stands in place of the look's own choices while it is on
// (round 79) a studio ground in place of the sky: one of the owner's nine (src/backdrops.js), out of focus, with grain
// (round 80) six more, made here: light in an oval and dark all round (the owner: "more oval, or more all around, not a linear gradient"), after the
// greys of the TV and the bag. [where the oval's middle is (x, y in %), its colour, the colour all round, how far the oval reaches]
const OVALS = { oval: [50, 46, '#c6c7cb', '#3d3e42', 0.78], ovaldark: [50, 48, '#7b7c80', '#0d0d0f', 0.82], spot: [50, 40, '#d6d6d9', '#202022', 0.52], high: [50, 10, '#cdcfd2', '#27282b', 0.95], low: [50, 86, '#b9bbbf', '#18191c', 0.9], well: [50, 50, '#17181b', '#989a9e', 0.8] };
for (const name of Object.keys(OVALS)) {
  if (!BACKDROPS[name]) {
    let built = null;
    const ensure = () => {
      if (built) return built;
      const [cx, cy, a, b, reach] = OVALS[name];
      const n = 32, cv = document.createElement('canvas'); cv.width = cv.height = n;
      const c = cv.getContext('2d'), g = c.createRadialGradient(n * cx / 100, n * cy / 100, 0, n * cx / 100, n * cy / 100, n * reach * 0.9);
      const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = hex(a), B = hex(b), at = (t) => `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
      for (let k = 0; k <= 8; k++) { const u = k / 8; g.addColorStop(u, at(u * u * (3 - 2 * u))); }
      c.fillStyle = g; c.fillRect(0, 0, n, n);
      const d = c.getImageData(0, 0, n, n).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
      built = { src: cv.toDataURL('image/png'), w: n, h: n, lum: sum / (n * n) / 255 };
      return built;
    };
    BACKDROPS[name] = { get src() { return ensure().src; }, w: 32, h: 32, get lum() { return ensure().lum; } };
  }
}
export const STUDIOS = ['off', ...Object.keys(BACKDROPS)]; registerLayouts('studio', STUDIOS); state.studioGrain = num('studioGrain', 24, 0, 70);
state.studioDark = num('studioDark', 0, 0, 90); state.studioOval = num('studioOval', 0, 0, 100); state.studioTex = num('studioTex', 0, 0, 100);   // darker · darker toward the edges · coarser grain
const studioLight = (S) => !!BACKDROPS[S.studio] && BACKDROPS[S.studio].lum * (1 - S.studioDark / 100) * (1 - S.studioOval / 400) > 0.5;
export const WEBS = ['own', 'grid', 'dark', 'truffle', 'kit', 'first', 'old', 'mix', 'pocket'];   /* (round 82: kit = the truffle slide-through with the mission columns of the first truffle page and parts after analogue.co/pocket, src/v4.js) */   /* (round 81: first = the first truffle skin, refined; mix and pocket = the first site with a new part for the missions, src/v3.js) */ registerLayouts('web', WEBS);
// (round 80) the opening and the demo are left as the look has them; an identity sets what the page is after them
const WEBSTATE = { old: { mode: 'white', wash: 'off', type: 'diatype', corners: 'soft', grain: 'off', cgrain: 0, hero: 'b', words: 'a', herosub: 'on' }, first: { mode: 'white', wash: 'off', type: 'favorit', corners: 'soft', grain: 'off', cgrain: 0, hero: 'b', words: 'a', herosub: 'on' }, truffle: { mode: 'white', wash: 'off', type: 'favorit', corners: 'soft', grain: 'off', cgrain: 0 }, kit: { mode: 'white', wash: 'off', type: 'favorit', corners: 'soft', grain: 'off', cgrain: 0 }, grid: { mode: 'white', wash: 'off', type: 'mono', corners: 'square', grain: 'off', cgrain: 0 }, dark: { wash: 'sky', type: 'favorit', corners: 'soft' } };
const eff = () => { let S = WEBSTATE[state.web] ? { ...state, ...WEBSTATE[state.web] } : state; if (state.web === 'dark' && !BACKDROPS[S.studio]) S = { ...S, studio: 'ovaldark' };   /* (the dark identity stands on a studio ground: the one chosen, or the dark oval) */ return studioLight(S) ? { ...S, washTone: 100 } : S; };   // (a light studio ground: light cards with dark ink on it)
export const OSLOOKS = ['page', ...Object.keys(OSTHEMES), 'custom']; registerLayouts('os', OSLOOKS);
const OSKEYS = [['osPaper', 'paper', 'background'], ['osBox', 'box', 'widgets'], ['osInk', 'ink', 'text and pictures'], ['osAcc', 'acc', 'accent']];
for (const [k, f] of OSKEYS) state[k] = /^#[0-9a-f]{6}$/i.test(saved[k] || '') ? saved[k] : OSTHEMES.black[f];
export const osTheme = () => (state.os === 'custom' ? Object.fromEntries(OSKEYS.map(([k, f]) => [f, state[k]])) : OSTHEMES[state.os] || null);
// the opening's ground (it was a setting of the opening itself: here it can be changed from anywhere on the page), and whether it moves
export const SKIES = ['a', 'f', 'g', 'h', 'j', 'q', 'r', 'k', 'l', 'm', 'o', 'p'], MOVES = ['on', 'off']; registerLayouts('sky', SKIES); registerLayouts('skymove', MOVES);
// the whole-page sky: how dark the veil is that comes over it after the agent's section (per cent), how solid the page's boxes are on it (per cent), and how much they blur what is behind them (px)
// the ground's curve (a globe seen from very near), and what the whole-page ground does after the handset's part: veil (it stays and goes darker), flat (the dark upper part goes up and out, the foot's tones are left), return (flat, and whole again at the order), flip (flat, and the other way up at the order)
export const CURVES = ['off', 'on'], AFTERS = ['veil', 'flat', 'return', 'flip']; registerLayouts('curve', CURVES); registerLayouts('washAfter', AFTERS);
state.washTone = num('washTone', 0, 0, 100);   // how light the cards are on the whole-page ground: 0 the dark ink, 100 the light one
state.washVeil = num('washVeil', 29, 0, 80); state.washBox = num('washBox', 42, 0, 95); state.washBlur = num('washBlur', 14, 0, 40);

const hslHex = (h, s, l) => { s /= 100; l /= 100; const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0'); return `#${f(0)}${f(8)}${f(4)}`; };
// the studio ground: one fixed layer behind the page (not on the pages that have a ground of their own), the tiny picture out of focus, grain over it
let studioGrainImg = '';
function studioGround(S) {
  const b = BACKDROPS[S.studio], own = document.body && document.body.matches('.sl-page, .cr-page, .gr-page'), d = document.documentElement.dataset; let el = document.getElementById('studio-bg');
  d.studio = b && !own ? S.studio : 'off'; if (!b || own || !document.body) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'studio-bg'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i><b></b>'; document.body.prepend(el);
    if (!studioGrainImg) { const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), a = im.data; for (let i = 0; i < a.length; i += 4) { const v = 128 + ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 220; a[i] = a[i + 1] = a[i + 2] = Math.max(0, Math.min(255, v)); a[i + 3] = 255; } c.putImageData(im, 0, 0); studioGrainImg = `url(${cv.toDataURL('image/png')})`; }
    el.style.setProperty('--grain-img', studioGrainImg); }
  el.firstChild.style.backgroundImage = `url(${b.src})`; el.style.setProperty('--sg', (S.studioGrain / 100).toFixed(2)); el.style.setProperty('--sb', (1 - S.studioDark / 100).toFixed(3)); el.style.setProperty('--sv', (S.studioOval / 100).toFixed(3)); el.style.setProperty('--st', `${Math.round(256 + S.studioTex * 6)}px`);
}
export function look() { const S = eff();
  const m = MODES.find((x) => x.id === (studioLight(S) ? 'paper' : S.wash === 'sky' ? 'black' : S.mode)), a = ACCENTS.find((x) => x.id === S.accent), acc0 = m.mono ? m.v.ink : !m.dark && a.id === 'bone' ? m.v.ink : a.v, acc = S.hue >= 0 ? hslHex(S.hue, S.hueSat, 52) : acc0;
  const lum = ((h) => { const n = parseInt(h.slice(1), 16); return (0.3 * (n >> 16 & 255) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255)) / 255; })(acc);
  return { ...m, accentId: a.id, ground: m.v.ground, accent: acc, onAccent: m.mono && S.hue < 0 ? m.v.ground : lum > 0.42 ? '#0c0c0c' : '#f2f1ec', pure: acc, scan: S.scan, grain: S.grain, corners: S.corners, layouts: Object.fromEntries(Object.keys(LAYOUTS).map((k) => [k, S[k]])) };
}
function apply() { const S = eff();
  const L = look(), s = document.documentElement.style, d = document.documentElement.dataset;
  for (const [k, val] of Object.entries({ ...L.v, ground: L.ground, accent: L.accent, onAccent: L.onAccent })) s.setProperty('--' + k.replace(/[A-Z0-9]/g, (c) => '-' + c.toLowerCase()), val);
  // the soft fills as plain rgba (not color-mix): a colour made by color-mix is carried from one state to the next through another colour space, and between a warm ink and the accent that way passes through an olive green
  { const m = /^#([0-9a-f]{6})$/i.exec(L.v.ink || ''); if (m) { const n = parseInt(m[1], 16), c = `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`; s.setProperty('--soft', `rgba(${c}, 0.05)`); s.setProperty('--soft-2', `rgba(${c}, 0.09)`); } }
  if (S.wash === 'sky') { const b = S.washBox / 100, tn = S.washTone / 100, mx = (lo, hi) => Math.round(lo + (hi - lo) * tn), rgb = `${mx(10, 242)}, ${mx(14, 241)}, ${mx(18, 236)}`; s.setProperty('--soft', `rgba(${rgb}, ${b.toFixed(3)})`); s.setProperty('--soft-2', `rgba(${rgb}, ${Math.min(0.97, b + 0.16).toFixed(3)})`); s.setProperty('--box', `rgba(${rgb}, ${b.toFixed(3)})`); s.setProperty('--wash-veil', (S.washVeil / 100).toFixed(3)); s.setProperty('--wash-blur', `${S.washBlur}px`); } else s.removeProperty('--box-wash');
  d.washblur = S.wash === 'sky' && S.washBlur > 0 ? '1' : '0'; d.washbox = S.wash === 'sky' && S.washTone > 52 ? 'light' : 'dark';
  face(S.type); { const f = [S.skyHue ? `hue-rotate(${S.skyHue}deg)` : '', S.skySat !== 100 ? `saturate(${S.skySat / 100})` : '', S.skyLight !== 100 ? `brightness(${S.skyLight / 100})` : '', S.skyBlur ? `blur(${S.skyBlur}px)` : ''].filter(Boolean).join(' '); s.setProperty('--sky-filter', f || 'none'); s.setProperty('--sky-zoom', S.skyBlur ? (1 + S.skyBlur / 240).toFixed(3) : '1'); } containerGrain(S.cgrain); d.mode = L.id; d.wash = S.wash || 'off'; d.dark = L.dark ? '1' : '0'; d.corners = L.corners; d.icons = S.icons; d.web = S.web; studioGround(S); for (const k in LAYOUTS) document.querySelectorAll(`[data-layout="${k}"]`).forEach((el) => { el.dataset.v = S[k]; });
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', L.ground);
  for (const fn of listeners) fn(L);
}
export function onLook(fn) { listeners.add(fn); fn(look()); return () => listeners.delete(fn); }
export const lookNums = () => ({ skyHue: state.skyHue, skySat: state.skySat, skyLight: state.skyLight, skyBlur: state.skyBlur, sky: state.sky, os: state.os });   // (round 175: for a link to the view and for presets)
export function setLook(patch) { Object.assign(state, patch); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window */ } apply(); }
// the small keys that change a section's layout while the design is open: any <div class="layouts" data-layouts="key"> under root
export function layoutKeys(root = document) {
  root.querySelectorAll('[data-layouts]').forEach((box) => { const k = box.dataset.layouts; if (!LAYOUTS[k] || box.dataset.k) return; box.dataset.k = k; box.setAttribute('aria-label', 'Layout of this section');
    box.innerHTML = `<span>${box.dataset.label || 'layout'}</span>${LAYOUTS[k].map((n) => `<button type="button" data-v="${n}">${n}</button>`).join('')}`; box.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) setLook({ [k]: b.dataset.v }); }); });
  apply();
}

// The panel: one quiet key; open, it shows the whole looks as words, the grounds and the accents as swatches, and the rest as words.
export function lookPanel() {
  const el = document.createElement('div'); el.className = 'look';
  const words = (k, list) => `<div class="look-words" data-k="${k}">${list.map((n) => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div>`;
  const slide = (id, label, min, max) => `<p>${label}</p><input class="look-slide" id="${id}" type="range" min="${min}" max="${max}" step="1" value="${state[id]}" aria-label="${label}">`;
  el.innerHTML = `<button type="button" class="look-key" aria-expanded="false" aria-controls="look-sheet"><i></i>look</button>
    <div class="look-sheet" id="look-sheet" hidden>
      <button type="button" class="look-shut" aria-label="Close the look settings"></button>
      <details open><summary>presets</summary>
        <div class="look-presets" id="look-presets"></div>
        <div class="look-save"><input type="text" id="presetName" maxlength="18" placeholder="name it" aria-label="Name of the preset"><button type="button" id="presetSave">save this look</button></div>
        <button type="button" class="look-copy" id="lookCopy">copy this look as text</button>
      </details>
      <details open><summary>background</summary>
        <p>studio ground, in place of the sky</p>${words('studio', STUDIOS)}${slide('studioDark', 'darker', 0, 90)}${slide('studioOval', 'darker toward the edges (an oval)', 0, 100)}${slide('studioGrain', 'texture: how much grain', 0, 70)}${slide('studioTex', 'texture: how coarse', 0, 100)}<p>picture</p>${words('sky', SKIES)}<p>motion</p>${words('skymove', MOVES)}<p>curve of a globe</p>${words('curve', CURVES)}
        ${slide('skyHue', 'colour feel', -180, 180)}${slide('skySat', 'saturation', 0, 220)}${slide('skyLight', 'light', 50, 150)}${slide('skyBlur', 'blur', 0, 30)}
      </details>
      <details open><summary>background behind the whole page</summary>
        ${words('wash', WASH)}
        <div class="look-wash"><p>after the phone's part</p>${words('washAfter', AFTERS)}
          ${slide('washVeil', 'how much darker after the phone', 0, 80)}${slide('washBox', 'cards: how solid', 0, 95)}${slide('washTone', 'cards: how light', 0, 100)}${slide('washBlur', 'cards: blur', 0, 40)}</div>
      </details>
      <details><summary>colours</summary>
        <p>look</p><div class="look-words" data-k="theme">${THEMES.map((t) => `<button type="button" data-v="${t.id}">${t.name}</button>`).join('')}</div>
        <p>ground</p><div class="look-row" data-k="mode">${MODES.map((m) => `<button type="button" data-v="${m.id}" title="${m.name}" aria-label="${m.name}" style="--sw:${m.v.ground};--sw2:${m.v.ink}"></button>`).join('')}</div>
        <p>accent</p><div class="look-row" data-k="accent">${ACCENTS.map((a) => `<button type="button" data-v="${a.id}" title="${a.name}" aria-label="${a.name}" style="--sw:${a.v};--sw2:${a.v}"></button>`).join('')}</div>
        ${slide('hue', 'active colour by hand (far left: the look\'s own)', -1, 360)}${slide('hueSat', 'how strong', 0, 100)}
      </details>
      <details open><summary>the website</summary>
        <p>variant</p>${words('web', WEBS)}
      </details>
      <details open><summary>the phone and the pictures</summary>
        <p>pictures</p>${words('icons', ICONSET)}<p>the phone's screen</p>${words('os', OSLOOKS)}<div class="look-fields">${OSKEYS.map(([k, , label]) => `<label><input type="color" data-c="${k}" value="${state[k]}" aria-label="${label}"><span>${label}</span></label>`).join('')}</div><p>the phone's light</p>${words('light', LIGHTS)}<p>the phone seen through</p>${words('xray', XRAYS)}
      </details>
      <details><summary>type and shape</summary>
        <p>type</p>${words('type', TYPES)}<p>lines of the drawings</p>${words('lines', LINES)}<p>corners</p>${words('corners', CORNERS)}<p>phone layout</p>${words('narrow', NARROWS)}<p>the run's pills say</p>${words('says', SAYS)}<p>how the points come</p>${words('ptsfx', PTSFX)}<p>phone: the run's steps</p>${words('psteps', PSTEPS)}<p>way out of the run</p>${words('skip', SKIPS)}<p>line in the opening</p>${words('herosub', HEROSUB)}
      </details>
      <details><summary>grain and scan</summary>
        <p>grain</p>${words('grain', GRAINS)}${slide('cgrain', 'grain in containers', 0, 60)}<p>scan colours</p>${words('scan', SCANS)}
      </details>
    </div>`;
  const bar = document.querySelector('.bar'); (bar ? bar.querySelector('.key') : null)?.before(el); if (!el.parentElement) document.body.append(el);
  const key = el.querySelector('.look-key'), sheet = el.querySelector('.look-sheet');
  // (round 76) the four colour fields of the phone's screen: they show the grade that is on; changing one makes the grade "custom", starting from that grade
  { const fields = [...el.querySelectorAll('.look-fields input')], now = () => osTheme() || { paper: '#1f1d1c', box: '#353431', ink: '#f3f2ed', acc: look().accent };
    el.querySelector('.look-fields').addEventListener('input', (e) => { const t = now(), patch = { os: 'custom' }; for (const [k, f] of OSKEYS) patch[k] = t[f]; patch[e.target.dataset.c] = e.target.value; setLook(patch); });
    onLook(() => { const t = now(); fields.forEach((i) => { const f = OSKEYS.find(([k]) => k === i.dataset.c)[1]; if (document.activeElement !== i && /^#[0-9a-f]{6}$/i.test(t[f])) i.value = t[f]; }); }); }
  const SLIDES = ['skyHue', 'skySat', 'skyLight', 'skyBlur', 'washVeil', 'washBox', 'washTone', 'washBlur', 'cgrain', 'hue', 'hueSat', 'studioGrain', 'studioDark', 'studioOval', 'studioTex'];
  for (const k of SLIDES) { const sl = el.querySelector('#' + k); sl.addEventListener('input', (e) => setLook({ [k]: +e.target.value })); sl.addEventListener('dblclick', () => { const d = { skyHue: 0, skyBlur: 0, washVeil: 29, washBox: 42, washTone: 0, washBlur: 14, cgrain: 0 }[k] ?? 100; sl.value = d; setLook({ [k]: d }); }); }
  // presets: the whole look as it is now, kept under a name (in this browser); pressed, it comes back; the small key beside it takes it away
  const PKEY = 'violet-presets', box = el.querySelector('#look-presets'), esc = (v) => String(v).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`); let presets = []; try { presets = JSON.parse(localStorage.getItem(PKEY) || '[]'); } catch { /* none kept */ } if (!Array.isArray(presets)) presets = [];
  const SLIDE0 = { skyHue: 0, skySat: 100, skyLight: 100, skyBlur: 0, washVeil: 29, washBox: 42, washTone: 0, washBlur: 14, cgrain: 0 };
  // two looks that are always there: set 1, the look before round 54 (the ground in the opening only); set 2, the first look now. One the reader saved under the same name stands in its place.
  const BUILT = [{ name: 'set 4', state: { ...SLIDE0, skyHue: 21, skySat: 75, sky: 'q', skymove: 'on', wash: 'sky', washAfter: 'return', curve: 'on' } }, { name: 'set 1', state: { ...SLIDE0, sky: 'j', skymove: 'on', wash: 'off', washAfter: 'veil', curve: 'off' } }, { name: 'set 2', state: { ...SLIDE0, sky: 'r', skymove: 'on', wash: 'sky', washAfter: 'return', curve: 'on' } }];
  const keep = () => { try { localStorage.setItem(PKEY, JSON.stringify(presets)); } catch { /* private window */ } }, show = () => { const mine = new Set(presets.map((p) => p.name)), built = BUILT.map((p, n) => (mine.has(p.name) ? '' : `<span class="look-preset"><button type="button" data-built="${n}">${p.name}</button></span>`)).join(''); box.innerHTML = built + presets.map((p, n) => `<span class="look-preset"><button type="button" data-preset="${n}">${esc(p.name)}</button><button type="button" class="look-del" data-del="${n}" aria-label="Delete the preset ${esc(p.name)}"></button></span>`).join(''); };
  el.querySelector('#presetSave').addEventListener('click', () => { const inp = el.querySelector('#presetName'), name = inp.value.trim() || `preset ${presets.length + 1}`; presets = presets.filter((p) => p.name !== name); presets.push({ name, state: JSON.parse(JSON.stringify(state)) }); inp.value = ''; keep(); show(); });
  box.addEventListener('click', (e) => { const a = e.target.closest('[data-preset]'), b0 = e.target.closest('[data-built]'), x = e.target.closest('[data-del]'); if (x) { presets.splice(+x.dataset.del, 1); keep(); show(); } else if (a || b0) { const p = a ? presets[+a.dataset.preset] : BUILT[+b0.dataset.built]; if (p) { setLook(JSON.parse(JSON.stringify(p.state))); for (const k of SLIDES) el.querySelector('#' + k).value = state[k]; } } e.stopPropagation(); });
  show();
  // the look as it is now, as text on the clipboard (so it can be sent and made the first look for everyone)
  el.querySelector('#lookCopy').addEventListener('click', (e) => { const b = e.currentTarget, text = JSON.stringify(state); const done = (w) => { b.textContent = w; setTimeout(() => { b.textContent = 'copy this look as text'; }, 1400); }; (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => done('copied'), () => { prompt('The look, as text:', text); }); e.stopPropagation(); });
  const shut = () => { sheet.hidden = true; key.setAttribute('aria-expanded', 'false'); };
  key.addEventListener('click', () => { const open = sheet.hidden; sheet.hidden = !open; key.setAttribute('aria-expanded', open); });
  el.querySelector('.look-shut').addEventListener('click', shut); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) shut(); });
  addEventListener('pointerdown', (e) => { if (!sheet.hidden && !el.contains(e.target)) shut(); });   // a touch anywhere else shuts it
  onLook(() => el.querySelector('.look-wash').toggleAttribute('data-off', state.wash !== 'sky'));
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b || !b.parentElement.dataset.k) return; const k = b.parentElement.dataset.k; if (k === 'theme') { const t = THEMES.find((x) => x.id === b.dataset.v); setLook({ mode: t.mode, accent: t.accent }); } else setLook({ [k]: b.dataset.v }); });
  onLook((L) => document.querySelectorAll('.look [data-v], [data-layouts] [data-v]').forEach((b) => { const k = b.parentElement.dataset.k, v = k === 'mode' ? L.id : k === 'accent' ? L.accentId : k === 'theme' ? (THEMES.find((t) => t.mode === L.id && t.accent === L.accentId) || {}).id : k in L.layouts ? L.layouts[k] : L[k]; b.setAttribute('aria-pressed', b.dataset.v === v); }));
}
apply();
