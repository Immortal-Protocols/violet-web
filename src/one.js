// "Phone all the way" (/one/; rounds 77 and 81 to 87). One handset for the whole page; the whole demo is the page's spine: every stage of
// it is a stretch of scroll, and the handset plays that stage as the page comes to it.
// The ways to set the words (the setting "way"; a link: ?way=arc):
//   left    one headline and one sentence at the left, coming out of a blur; the stages at the right as a ladder, a wheel, dots or names
//   pills   the stages are pills at the right (or the left: pat); the one that is on opens and carries the words; the row can go with the
//           page (pmove) and fade with the distance (pfade)
//   arc     the headlines stand on a dial and turn with the page; where it stands, which way it bends, how much and how far, how large the
//           words are and how they fall off, what is drawn along it, how many are shown and what stands on it are settings (arc…)
//   big     large words at the left, coming out of a blur word by word
//   run     one running text in large type that goes by as the page is read; at the left or in the middle, and how its words are reached
//   box     a box follows the part of the handset that matters, another carries the words in one monospace size (src/onebox.js)
// (The way "hand" of round 85, the handset laid into one photograph of a hand, is gone: the owner meant hands that show every action,
// which needs pictures of hands that are not there yet.)
// For every way:
//   ground  the look's own, a flat one, a sheet with a surface (src/field.js) in a tone, or one of the studio pictures; the ink follows it
//   cam     how the handset moves: orbit, focus, calm, tour (an angle chosen for what each stage shows), desk (lying, looked down on),
//           macro (very near to the part that matters)
//   xray    when the handset is seen through (round 87): in the turns between two stages, its screen staying whole · for the opening,
//           the side key and security · its body always, the screen whole · never · wholly. And as what: the scanner's picture, a line
//           drawing, or glass (xlook)
//   hand    (round 88) a hand, made in the renderer, that shows every touch of the run: the side key pressed twice, the game played, the
//           new app's tile held, its menu, typing, "Add to the Store", the Store's list pushed, Missions and a mission (src/hand.js)
//   px      where the handset stands, left to right (a number, round 90)
//   lit     the light on it: even, a pool passing over it, its edges lit from behind (rim), low, or the rim with a glint on an edge (flare)
// Numbers (round 87) are sliders in the settings sheet: sizes, widths (so where a line breaks), spacings, the stage's length in scroll.
// The handset's pose is read off the page's place, with every step between two stages, so it goes with the page and never jumps.
import { BUILD, MATH, ORDER } from './content.js';
import { $, $$, clamp, smooth, lerp, still, css, frame } from './kit.js';
import { ground } from './ground.js';
import { onLook, lookPanel, registerLayouts, layoutKeys, setLook, MODES } from './look.js';
import { BACKDROPS } from './backdrops.js';
import { handset, backdrop } from './handset.js';
import { drawRows, still as rowsOf } from './pixels.js';
import { field, TONES, FIELDS } from './field.js';
import { boxWay, PARTS } from './onebox.js';
import { createHand } from './hand.js';

const R = registerLayouts;
R('way', ['left', 'pills', 'arc', 'big', 'run', 'box']);
R('ground', ['auto', 'look', 'white', 'paper', 'black', ...FIELDS, 'picture']); R('tone', ['dark', 'graphite', 'navy', 'blue', 'look']); R('pic', Object.keys(BACKDROPS)); R('fgrain', ['film', 'soft', 'fine', 'heavy', 'off']);
R('cam', ['orbit', 'focus', 'calm', 'tour', 'desk', 'macro']); R('xray', ['turns', 'some', 'body', 'off', 'all']); R('xlook', ['scan', 'lines', 'glass']); R('lit', ['auto', 'even', 'moving', 'rim', 'low', 'flare']); R('hold', ['rest', 'free']); R('ink', ['auto', 'white', 'black', 'grey', 'accent', 'own']); R('hand', ['off', 'on']);   /* (off unless asked for: the owner, 7 Dec: not this hand, and not in these ways) */ R('handlook', ['halftone', 'clay', 'lines']);
R('arcat', ['centre', 'right', 'left']); R('arcdir', ['out', 'in']); R('arcshow', ['all', 'ramp', 'near', 'one']); R('arcmove', ['one by one', 'with page']); R('arcdrop', ['step', 'ramp', 'flat']); R('arctext', ['2', '1']); R('arcline', ['ticks', 'line', 'dots', 'none']); R('arcset', ['text', 'mono', 'pills']);
R('runat', ['left', 'centre']); R('runset', ['flow', 'one', 'small']); R('runfx', ['lit', 'blur', 'rise']); R('runpast', ['dim', 'gone', 'stay']); R('runpic', ['on', 'off']); R('runmove', ['still', 'drift']);
R('pat', ['right', 'left']); R('pfont', ['sans', 'mono', 'sf', 'space', 'valentine']); R('plook', ['glass', 'solid', 'line', 'block']); R('ptext', ['2', '1', '3']); R('pmove', ['still', 'scroll', 'wheel']); R('pfade', ['flat', 'ramp']);
R('lnav', ['ladder', 'wheel', 'dots', 'names', 'none']); R('tin', ['auto', 'blur', 'words', 'rise']); R('tweight', ['300', '400', '500']); R('bigtext', ['1', '2']); R('bigcase', ['as is', 'upper']);
R('boxmark', ['on', 'corners', 'cross', 'off']); R('boxline', ['off', 'straight', 'elbow']); R('boxlook', ['line', 'glass', 'corners', 'solid']); R('boxin', ['blur', 'grow', 'up', 'slide', 'unfold']); R('boxtype', ['type', 'words', 'decode', 'fade']); R('boxcur', ['block', 'bar', 'under', 'none']); R('boxtext', ['2', '1']); R('boxat', ['sides', 'by', 'log']);
// the type faces for the words (those installed on the owner's Mac; none is shipped)
const FACES = { sans: '', mono: "'Geist Mono Variable', 'Geist Mono', ui-monospace, monospace", sf: "'SF Mono', ui-monospace, Menlo, monospace", space: "'Space Mono', ui-monospace, monospace", valentine: "'Valentine Trial TT', 'Valentine', sans-serif" };

// ── numbers: [key, its name, least, most, step, what it is at first, what it belongs to]. Kept like the look; a link: ?asz=0.7
const NUMS = [['pace', 'stage length', 1, 2.6, 0.05, 1.4], ['px', 'left – right', -8, 8, 0.1, 0], ['hsz', 'hand size', 0.5, 1.4, 0.02, 0.86], ['keyz', 'side key: near', 1.2, 2.6, 0.05, 2.05],
  ['asz', 'size', 0.35, 1.5, 0.01, 1, 'arc'], ['asub', 'sentence size', 0.6, 1.6, 0.01, 1, 'arc'], ['aw', 'line width', 0.45, 1.9, 0.01, 1, 'arc'], ['ak', 'others’ size', 0.25, 1, 0.01, 0.44, 'arc'], ['abend', 'bend', 1, 7, 0.05, 1, 'arc'], ['areach', 'reach', 0.5, 8, 0.1, 2.4, 'arc'], ['agap', 'spacing', 0.5, 3, 0.01, 1, 'arc'],
  ['psz', 'size', 11, 30, 0.5, 17, 'pill'], ['pon', 'open: headline', 1, 2.8, 0.05, 1.9, 'pill'], ['prad', 'roundness', 0, 1.6, 0.02, 1.4, 'pill'], ['pgap', 'gap', 0, 1.4, 0.02, 0.42, 'pills'], ['pw', 'width', 0.6, 1.5, 0.01, 1, 'pills'],
  ['lsz', 'headline size', 0.4, 1.6, 0.01, 1, 'left'], ['lsub', 'sentence size', 0.7, 1.7, 0.01, 1, 'left'], ['lw', 'line width', 0.5, 1.9, 0.01, 1, 'left'], ['lgap', 'headline to sentence', 0, 48, 1, 12, 'left'], ['lkey', 'sentence to key', 6, 84, 1, 36, 'left'], ['ltop', 'height', 12, 58, 1, 33, 'left'],
  ['bsz', 'size', 0.3, 1.5, 0.01, 1, 'big'], ['bw', 'line width', 0.45, 1.9, 0.01, 1, 'big'], ['blh', 'line height', 0.8, 1.3, 0.01, 0.95, 'big'], ['btop', 'height', 8, 62, 1, 30, 'big'],
  ['rsz', 'size', 0.4, 1.5, 0.01, 1, 'run'], ['rw', 'line width', 0.5, 1.7, 0.01, 1, 'run'],
  ['bxs', 'size', 10, 26, 0.5, 16, 'box'], ['bxl', 'line height', 1.05, 2, 0.01, 1.42, 'box'], ['bxp', 'padding', 4, 40, 1, 16, 'box'], ['bxw', 'width', 14, 46, 0.5, 27, 'box'], ['bxt', 'typing speed', 8, 90, 1, 34, 'box']];
const num = {}; { let saved = {}; try { saved = JSON.parse(localStorage.getItem('violet-one-num') || '{}'); } catch { /* private window */ } const q = new URLSearchParams(location.search);
  for (const [k, , min, max, , def] of NUMS) { const v = parseFloat(q.get(k) ?? saved[k]); num[k] = Number.isFinite(v) ? clamp(v, min, max) : def; document.documentElement.style.setProperty(`--n-${k}`, num[k]); } }

// the run's own clock (agent.js): 1.35 and 1.85 the side key is pressed · 2.3 the agent opens · 5.4 the wish is said · 9.7 the agent writes ·
// 15.3 built · 16.6 the game · 22.6 Home with the new app · 27 its menu · 29.3 the Store · 35 "Add to the Store" · 40.8 the others' apps ·
// 47.3 Missions · 50.2 the end
// cam: how the handset stands for the stage when it moves calmly (s how near, y up or down, ry its turn: one way round through the whole
// page, once to its back and on to its face again). "100 times faster than iOS and Android" is the owner's figure
const T = 6.2832;
const CH = [
  { id: 'phone', nav: 'the phone', h: 'Built different.', p: 'The open-source phone your agent builds.', key: ['order · $199', '/#order', 'hot'], t: [0, 0.5], cam: { s: 0.98, ry: 0.42, rx: 0.03 } },
  { id: 'ask', nav: 'any app', h: 'Any app you want.', p: 'Press the side key twice and say it.', t: [0.6, 8.6], cam: { s: 1.26, y: 1.2, ry: 0.3 }, ico: 'messages', side: true },
  { id: 'write', nav: 'your agent', h: 'Your agent writes it.', p: 'The coding agent you already use, on your Mac.', t: [8.6, 14.6], cam: { s: 1.36, y: -0.9, ry: 0.2 }, ico: 'notes' },
  { id: 'build', nav: 'in seconds', h: 'Built in seconds.', p: 'It compiles 100 times faster than iOS and Android.', t: [14.6, 21.4], cam: { s: 1.16, ry: 0.1 }, ico: 'build' },
  { id: 'home', nav: 'in minutes', h: 'Yours in minutes.', p: 'From asking for it to using it.', t: [21.4, 25.2], cam: { s: 1.3, y: -2.2, ry: 0.02 }, ico: 'pixels' },
  { id: 'share', nav: 'share it', h: 'Share it with everyone.', p: 'One press makes it open source and puts it in the Store.', t: [25.2, 35.0], cam: { s: 1.3, y: -2.0, ry: -0.06 }, ico: 'globe' },
  { id: 'points', nav: 'earn points', h: 'Contribute and earn points.', p: 'Build a part of Violet and earn points for it.', t: [35.0, 40.6], cam: { s: 1.2, y: 0.8, ry: -0.14 }, ico: 'trail' },
  { id: 'store', nav: 'free apps', h: 'Get every app others build.', big: 'Unlimited free software.', p: 'Whatever they make, you can have.', t: [40.6, 47.0], cam: { s: 1.24, y: -0.4, ry: -0.22 }, ico: 'store' },
  { id: 'missions', nav: 'missions', h: BUILD.head, p: BUILD.body, key: ['all missions', '/missions/', 'quiet'], t: [47.0, 50.2], cam: { s: 1.3, y: -1.0, ry: -0.3 }, ico: 'compass' },
  { id: 'math', nav: 'security', h: MATH.head, p: MATH.body, t: [50.2, 50.2], cam: { s: 1.05, ry: -0.5, scan: 1, xr: 0.6 }, ico: 'files' },
  { id: 'back', nav: 'your back', h: 'Design your phone’s back.', p: 'Draw it, say it, or give a picture, and a laser marks it into the back.', key: ['design it', '/laser/', 'quiet'], t: [50.2, 50.2], cam: { s: 1.02, ry: -T / 2 + 0.36, rx: 0.04 } },
  { id: 'order', nav: 'order', h: ORDER.head, p: `$${ORDER.price}. ${ORDER.has.map((x) => x[0]).join(', ')}.`, key: ['order · $199', '/#order', 'hot'], t: [0.2, 0.2], cam: { s: 0.98, ry: -T + 0.34, rx: 0.03 } },
];
// for every stage: where the words' box of the way "box" stands (parts of the window's width and height), the part of the handset that
// matters there and its name, how the handset is tilted when it moves with "focus", and the angle the "tour" takes for it (round 87: an
// angle for what the stage shows: the code looked down on like a page, the game upright, the Store's key from below …)
const BOX = { phone: [[0.64, 0.36], 'all', 'Violet phone', { s: 0.86, ry: 0.55, rx: 0.16, rz: -0.07 }, { s: 0.98, ry: 0.52, rx: 0.1, rz: -0.04 }], ask: [[0.66, 0.26], 'agent', 'Agent', { rx: 0.04, rz: 0.03 }, { s: 1.26, y: 1.2, ry: 0.12, rx: -0.05 }],
  write: [[0.07, 0.3], 'code', 'Code', { rx: -0.06, rz: -0.04 }, { s: 1.5, y: -1.6, ry: -0.3, rx: 0.24, rz: 0.05 }], build: [[0.66, 0.5], 'game', 'Game', { rx: 0.1, rz: 0.06 }, { s: 1.14, ry: 0, rx: 0, rz: 0 }],
  home: [[0.07, 0.5], 'screen', 'Home', { s: 1.25, y: -0.4, rx: -0.04, rz: -0.03 }, { s: 1.0, y: -0.5, ry: 0.44, rx: 0.12, rz: -0.06 }], share: [[0.66, 0.3], 'add', 'Add to the Store', { rx: 0.02, rz: 0.04 }, { s: 1.46, y: -2.2, ry: 0.2, rx: -0.14 }],
  points: [[0.07, 0.34], 'screen', 'Points', { s: 1.14, y: 0.3, rx: 0.08 }, { s: 1.15, y: 0.6, ry: -0.36, rx: 0.1, rz: 0.04 }], store: [[0.66, 0.52], 'list', 'Store', { rx: -0.03, rz: 0.03 }, { s: 1.3, y: -0.4, ry: -0.1, rx: 0.22 }],
  missions: [[0.07, 0.3], 'row', 'Mission', { rx: 0.05, rz: -0.03 }, { s: 1.3, y: -1.0, ry: 0.34, rx: 0.05, rz: -0.03 }], math: [[0.66, 0.36], 'chip', 'Chip', { rx: 0.1, rz: 0.05 }, { s: 1.08, ry: -0.62, rx: 0.1 }],
  back: [[0.07, 0.42], 'all', 'Your back', { s: 0.98, rx: 0.1, rz: -0.05 }, { rx: 0.12, rz: 0.04 }], order: [[0.66, 0.4], 'all', '$199', { s: 0.9, rx: 0.12, rz: 0.05 }, { rx: 0.08, rz: -0.03 }] };
CH.forEach((c) => { const [say, part, pname, b, tour] = BOX[c.id]; Object.assign(c, { say, part, pname, b, tour }); });
const N = CH.length, K1 = CH.findIndex((c) => c.side), MATHI = CH.findIndex((c) => c.id === 'math'), plain = (s) => s.replace(/<[^>]+>/g, '');
const words = (s) => s.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
const key = (c) => (c.key ? `<a class="key ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : '');

// ── how the handset moves (cam). Tables of poses, one a stage; between two stages the pose is between theirs.
//   s how near · y, xo up and sideways · ry, rx, rz its turn and tilts · scan seen through · cx, cy, foc: a part to put in the middle
const DEF = { s: 1, y: 0, xo: 0, ry: 0, rx: 0, rz: 0, scan: 0, xr: 1, cx: 0, cy: 0, foc: 0 }, VIEW = 22.9;
const focusOf = (c, near = 1, tilt = 1) => { const [x0, y0, x1, y1] = PARTS[c.part] || PARTS.all, whole = c.part === 'all' || c.part === 'screen', s = whole ? c.b.s * (near > 1 ? 1.12 : 1) : clamp(Math.min(0.46 * VIEW / (y1 - y0), 11.5 / (x1 - x0)) * near, 1, 1.9 * near);
  return { ...DEF, ...c.cam, ...c.b, rx: (c.b.rx || 0) * tilt, rz: (c.b.rz || 0) * tilt, s, y: whole ? c.b.y || 0 : 0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, foc: whole ? 0 : 1 }; };
const CAMS = {
  calm: CH.map((c) => ({ ...DEF, ...c.cam })),
  // focus: as near as lets the part fill about half the window's height (or a third of its width), that part in the middle
  focus: CH.map((c) => focusOf(c)),
  // orbit: the calm places, with far turns and tilts from stage to stage
  orbit: CH.map((c, k) => ({ ...DEF, ...c.cam, ry: c.cam.ry + (k && k < N - 2 ? 0.62 * Math.sin(k * 1.9 + 0.5) : 0), rx: (c.cam.rx || 0) + 0.2 * Math.cos(k * 1.3), rz: 0.1 * Math.sin(k * 2.3) })),
  // tour: an angle for what each stage shows
  tour: CH.map((c) => ({ ...DEF, ...c.cam, ...c.tour })),
  // desk: the handset lies back as on a table and is looked down on; it turns a little on the table from stage to stage
  desk: CH.map((c, k) => (k >= MATHI ? { ...DEF, ...c.cam, ...c.tour } : { ...DEF, s: c.cam.s * 1.04, y: (c.cam.y || 0) * 0.5 - 0.4, ry: 0.16 * Math.sin(k * 1.7 + 0.4), rx: 0.82, rz: 0.34 * Math.cos(k * 1.25) })),
  // macro: very near to the part that matters, with more tilt
  macro: CH.map((c, k) => ({ ...focusOf(c, 1.32, 2.2), ry: c.cam.ry + (k && k < MATHI ? 0.3 * Math.sin(k * 2.1) : 0) })),
};

ground(); backdrop(0.55); lookPanel();
{ const bar = $('.bar'), set = () => bar.classList.toggle('over', scrollY > 8); addEventListener('scroll', set, { passive: true }); set(); }

// ── the page: a stretch of scroll for every stage; the words stand fixed and change with the stage (the running text is in the stage's own
// stretch and goes by with it). The settings: a choice [key, its name, what it belongs to] or a number '#key'
// The settings (round 90) are a panel: the way always at its head, and under it five leaves (words, phone, background, scroll,
// presets). On a leaf the settings stand in named groups, a row each: its name at the left, its choices or its slider at the right. Only
// what belongs to the way that is on is there.   A row: 'key' a choice · '#key' a number · '!ink' the colour well · [row, only] there only for …
const LABEL = { ink: 'colour', arcshow: 'shows', arcdrop: 'sizes fall off', arcmove: 'moves', arctext: 'texts', arcset: 'set as', pfont: 'typeface', arcat: 'place', arcdir: 'bends', arcline: 'line', plook: 'look', ptext: 'texts', lnav: 'stages', tin: 'words come', tweight: 'weight', bigcase: 'letters', bigtext: 'texts', runat: 'place', runset: 'set as', runfx: 'words', runpast: 'read ones', runpic: 'pictures', pat: 'side', pmove: 'row', pfade: 'others', boxat: 'words stand', boxtext: 'texts', boxtype: 'words come', boxcur: 'cursor', boxlook: 'look', boxin: 'come in', boxmark: 'mark', boxline: 'joining line', cam: 'moves', runmove: 'with the text', xray: 'when', xlook: 'as', lit: 'light', hand: 'hand', handlook: 'as', handfrom: 'from', ground: 'ground', tone: 'tone', fgrain: 'grain', pic: 'picture', hold: 'stops' };
const PANEL = [
  ['words', [['Colour', '', ['ink', '!ink']],
    ['What shows', 'arc', ['arcshow', 'arcdrop', '#ak', 'arcmove', 'arctext']], ['Type', 'arc', ['#asz', '#asub', '#aw', '#agap', 'arcset', ['pfont', 'font']]], ['Dial', 'arc', ['arcat', 'arcdir', '#abend', '#areach', 'arcline']], ['Pills on the dial', 'arcpill', ['plook', 'ptext', '#psz', '#pon', '#prad']],
    ['Type', 'left', ['#lsz', '#lsub', '#lw', 'tweight', 'pfont', 'tin']], ['Spacing', 'left', ['#lgap', '#lkey', '#ltop']], ['Stages at the right', 'left', ['lnav']],
    ['Type', 'big', ['#bsz', '#bw', '#blh', 'tweight', 'bigcase', 'pfont', 'tin']], ['Place and texts', 'big', ['#btop', 'bigtext']],
    ['Text', 'run', ['runat', 'runset', '#rsz', '#rw']], ['Reading', 'run', ['runfx', 'runpast', 'runpic']],
    ['Row', 'pills', ['pat', 'pmove', 'pfade', '#pgap', '#pw']], ['Pill', 'pills', ['plook', 'ptext', '#psz', '#pon', '#prad', 'pfont']],
    ['Words', 'box', ['boxat', 'boxtext', 'boxtype', 'boxcur', '#bxt', 'pfont']], ['Boxes', 'box', ['boxlook', 'boxin', '#bxs', '#bxl', '#bxp', '#bxw']], ['On the phone', 'box', ['boxmark', 'boxline']]]],
  ['phone', [['Place and movement', '', ['#px', 'cam', '#keyz', ['runmove', 'run']]], ['Seen through', '', ['xray', 'xlook']], ['Light', '', ['lit']], ['Hand', '', ['hand', 'handlook', 'handfrom', '#hsz']]]],
  ['background', [['Ground', '', ['ground', ['tone', 'field'], ['fgrain', 'field'], ['pic', 'pic']]]]],
  ['scroll', [['Scroll', '', ['hold', '#pace']]]],
];
const LKEYS = ['way', ...new Set(PANEL.flatMap(([, gs]) => gs.flatMap(([, , rows]) => rows.map((r) => (Array.isArray(r) ? r[0] : r)).filter((r) => !/^[#!]/.test(r)))))];
const rowHtml = (r) => { const [x, only] = Array.isArray(r) ? r : [r, ''], oc = only ? ` only-${only}` : '';
  if (x === '!ink') return '<label class="set-r"><span class="set-l">own colour</span><span class="set-c"><input type="color" id="one-ink" value="#ffffff"></span></label>';
  if (x[0] === '#') { const [k, name, min, max, step] = NUMS.find((n) => n[0] === x.slice(1)); return `<label class="set-r${oc}"><span class="set-l">${name}</span><span class="set-c"><input type="range" data-n="${k}" min="${min}" max="${max}" step="${step}" value="${num[k]}"><output>${num[k]}</output></span></label>`; }
  return `<div class="set-r${oc}"><span class="set-l">${LABEL[x] || x}</span><div class="layouts named" data-layouts="${x}" data-label="${LABEL[x] || x}"></div></div>`; };
const setHtml = `<div class="set-top"><button type="button" class="one-set-key" aria-expanded="false">settings</button><div class="layouts named" data-layouts="way" data-label="way"></div><button type="button" class="set-side" aria-label="Move the settings to the other side of the window">move</button></div>
  <div class="set-body"><div class="set-tabs" role="tablist">${[...PANEL.map((t) => t[0]), 'presets'].map((t) => `<button type="button" role="tab" data-tab="${t}">${t}</button>`).join('')}</div>
  ${PANEL.map(([tab, gs]) => `<div class="set-pane" data-pane="${tab}">${gs.map(([name, only, rows]) => `<section class="set-g${only ? ` only-${only}` : ''}"><h3>${name}</h3>${rows.map(rowHtml).join('')}</section>`).join('')}</div>`).join('')}
  <div class="set-pane" data-pane="presets"><section class="set-g"><h3>Ready-made</h3><div class="one-pre-list set-built"></div></section><section class="set-g"><h3>Yours</h3><div class="one-pre"><span class="one-pre-list"></span><input type="text" maxlength="18" placeholder="name it" aria-label="Name of the preset"><button type="button" data-save>save</button></div></section></div></div>`;
$('#one').innerHTML = CH.map((c) => `<section class="one-ch" id="ch-${c.id}" aria-label="${c.nav}">
    <p class="one-run">${words(c.h)}${c.ico ? ` <canvas class="w one-ic" data-px="${c.ico}" width="64" height="64" aria-hidden="true"></canvas>` : ''} ${words(plain(c.p))}${c.key ? ` <a class="key w ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : ''}</p></section>`).join('')
  + `<div class="one-caps">${CH.map((c, i) => { const h = c.big ? `<span class="h-std">${words(c.h)}</span><span class="h-big">${words(c.big)}</span>` : words(c.h); return `<div class="one-say" data-i="${i}">${i ? `<h2>${h}</h2>` : `<h1>${h}</h1>`}<p>${c.p}</p>${key(c)}</div>`; }).join('')}</div>`
  + `<div class="one-arc"><i class="arc-ring"></i>${Array.from({ length: (N - 1) * 4 + 1 }, (_, j) => `<span class="arc-tk${j % 4 ? ' minor' : ''}" data-d="${j / 4}"><i></i></span>`).join('')}${CH.map((c, i) => `<div class="arc-it" data-i="${i}"><div class="arc-in"><a href="#ch-${c.id}"><h2>${c.h}</h2></a><div class="arc-more"><p>${c.p}</p>${key(c)}</div></div></div>`).join('')}</div>`
  + '<div class="one-box" id="one-box"></div>'
  + `<ol class="one-pills">${CH.map((c, i) => `<li data-i="${i}"><a href="#ch-${c.id}"><b>${c.nav}</b><span><strong>${c.h}</strong><em>${plain(c.p)}</em></span></a></li>`).join('')}</ol>`
  + `<div class="one-set" id="one-set">${setHtml}</div>`;
$('#one-nav').innerHTML = `<ol>${CH.map((c) => `<li><a href="#ch-${c.id}"><span>${c.nav}</span><i></i></a></li>`).join('')}</ol>`;
const secs = $$('.one-ch'), links = $$('#one-nav a'), navOl = $('#one-nav ol'), navLi = $$('#one-nav li'), says = $$('.one-say'), pills = $$('.one-pills li'), pol = $('.one-pills');
// the settings open with their key (and stay as they were left); a link with ?set=1 opens the page with them
{ const boxEl = $('#one-set'), k = $('.one-set-key', boxEl), q = new URLSearchParams(location.search).get('set'); let open = q ? q !== '0' : false; try { if (!q && localStorage.getItem('violet-one-set') === '1') open = true; } catch { /* private window */ }
  const put = () => { boxEl.classList.toggle('shut', !open); k.setAttribute('aria-expanded', String(open)); k.textContent = open ? 'close' : 'settings'; }; put();
  // the leaves: one is open (kept from visit to visit)
  { let tab = 'words'; try { tab = localStorage.getItem('violet-one-tab') || tab; } catch { /* private window */ } const tabs = $$('[data-tab]', boxEl), panes = $$('[data-pane]', boxEl);
    const setTab = (t) => { if (!panes.some((x) => x.dataset.pane === t)) t = 'words'; tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === t))); panes.forEach((x) => { x.hidden = x.dataset.pane !== t; }); try { localStorage.setItem('violet-one-tab', t); } catch { /* private window */ } };
    setTab(tab); boxEl.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); }); }
  // the panel stands at the left or the right of the window (kept), so it need not lie over what is being judged
  { let right = false; try { right = localStorage.getItem('violet-one-side') === 'r'; } catch { /* private window */ } boxEl.classList.toggle('right', right); $('.set-side', boxEl).addEventListener('click', () => { right = !right; boxEl.classList.toggle('right', right); try { localStorage.setItem('violet-one-side', right ? 'r' : 'l'); } catch { /* private window */ } }); }
  k.addEventListener('click', () => { open = !open; put(); try { localStorage.setItem('violet-one-set', open ? '1' : '0'); } catch { /* private window */ } });
  // a slider: its number is put on the page at once and kept; pressed twice, it goes back to what it was at first
  const keep = (el, v) => { const k2 = el.dataset.n; num[k2] = v; $$(`input[data-n="${k2}"]`, boxEl).forEach((x) => { x.value = v; x.nextElementSibling.textContent = v; }); document.documentElement.style.setProperty(`--n-${k2}`, v); try { localStorage.setItem('violet-one-num', JSON.stringify(num)); } catch { /* private window */ } arcAt = runAt = ''; requestAnimationFrame(measure); box.resize(); };
  boxEl.addEventListener('input', (e) => { const el = e.target.closest('input[data-n]'); if (el) keep(el, +el.value); });
  // the words' own colour: chosen with the system's colour well; choosing one sets "text colour" to "own"
  { const well = $('#one-ink', boxEl); let own = '#ffffff'; try { own = localStorage.getItem('violet-one-ink') || own; } catch { /* private window */ } const q2 = new URLSearchParams(location.search).get('inkc'); if (q2 && /^[0-9a-f]{6}$/i.test(q2)) own = `#${q2}`; well.value = own; document.documentElement.style.setProperty('--tc-own', own);
    well.addEventListener('input', () => { document.documentElement.style.setProperty('--tc-own', well.value); try { localStorage.setItem('violet-one-ink', well.value); } catch { /* private window */ } if (lay.ink !== 'own') setLook({ ink: 'own' }); }); }
  boxEl.addEventListener('dblclick', (e) => { const el = e.target.closest('input[data-n]'); if (el) keep(el, NUMS.find((n) => n[0] === el.dataset.n)[5]); });
  // presets (round 89): the page's settings as they stand, under a name, kept in this browser. A press on a name sets them all; × forgets it
  const pre = $('.one-pre', boxEl), list = $('.one-pre-list', pre), nameEl = $('input', pre); let PRE = {}; try { PRE = JSON.parse(localStorage.getItem('violet-one-presets') || '{}'); } catch { /* private window */ }
  const esc = (t) => t.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])), store = () => { try { localStorage.setItem('violet-one-presets', JSON.stringify(PRE)); } catch { /* private window */ } };
  const show = () => { list.innerHTML = Object.keys(PRE).map((n) => `<span class="one-pre-it"><button type="button" data-p="${esc(n)}">${esc(n)}</button><button type="button" data-x="${esc(n)}" aria-label="Forget the preset ${esc(n)}">×</button></span>`).join(''); }; show();
  pre.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.save !== undefined) { const n = nameEl.value.trim() || `preset ${Object.keys(PRE).length + 1}`; PRE[n] = { lay: Object.fromEntries(LKEYS.map((k2) => [k2, lay[k2]])), num: { ...num }, ink: $('#one-ink', boxEl).value }; nameEl.value = ''; store(); show(); }
    else if (b.dataset.x) { delete PRE[b.dataset.x]; store(); show(); }
    else if (b.dataset.p && PRE[b.dataset.p]) usePreset(PRE[b.dataset.p]); });
  function usePreset(S) { for (const [k2, v] of Object.entries(S.num || {})) { const el = $(`input[data-n="${k2}"]`, boxEl); if (el && Number.isFinite(v)) keep(el, clamp(v, +el.min, +el.max)); }
      if (S.ink) { $('#one-ink', boxEl).value = S.ink; document.documentElement.style.setProperty('--tc-own', S.ink); try { localStorage.setItem('violet-one-ink', S.ink); } catch { /* private window */ } }
      setLook(Object.fromEntries(Object.entries(S.lay || {}).filter(([k2, v]) => LKEYS.includes(k2) && v))); }
  // ready-made: the arc as it was at first (one headline after the other, the others small), the ramp, and one headline alone
  const BUILT = { 'arc · as it was': { lay: { way: 'arc', arcshow: 'all', arcdrop: 'step', arcmove: 'one by one', arctext: '2', arcset: 'text', hold: 'rest' }, num: { pace: 1, ak: 0.44, asz: 1, agap: 1, abend: 1, areach: 2.4 } },
    'arc · ramp': { lay: { way: 'arc', arcshow: 'ramp', arcdrop: 'ramp', arcmove: 'one by one', arcset: 'text' }, num: { ak: 0.44 } }, 'arc · one alone': { lay: { way: 'arc', arcshow: 'one', arcmove: 'one by one', arcset: 'text' }, num: {} } };
  { const built = $('.set-built', boxEl); built.innerHTML = Object.keys(BUILT).map((n) => `<span class="one-pre-it"><button type="button" data-b="${n}">${n}</button></span>`).join(''); built.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) usePreset(BUILT[b.dataset.b]); }); }
  nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('[data-save]', pre).click(); }); }

// ── the ground. What it is decides the page's ink: light on a dark ground, dark on a light one (the colours are set on the body, so the
// look's own stay what they are for every other page; the handset is told the same ground)
const PAPER = { ground: '#ece5d3', box: '#e2dac6', box2: '#d8cfb9', key: '#cdc4ad', ink: '#1a1611', ink2: '#4c4539', ink3: '#7c7464', line: '#cbc2ab', tile: '#e2dac6', onTile: '#1a1611' };
const WHITE = MODES.find((m) => m.id === 'white'), BLACK = MODES.find((m) => m.id === 'black'), FLAT = { white: WHITE, paper: { ...MODES.find((m) => m.id === 'paper'), v: PAPER }, black: BLACK };
const BLUEINK = { ink: '#0b1a21', ink2: '#33474f', ink3: '#5f747c', box: '#b8d1da', box2: '#acc7d1', key: '#a1bec8', line: '#a8c3cc', tile: '#b8d1da', onTile: '#0b1a21' };
const modeOn = (base, light, v = {}) => (light ? { ...WHITE, mono: false, v: { ...WHITE.v, ground: base, ...v } } : { ...BLACK, v: { ...BLACK.v, ground: base } });
// the tone "look": the ground colour chosen in the look menu (its own, whatever sky or studio lies over it there)
const ownMode = () => { let id = new URLSearchParams(location.search).get('mode'); try { id = id || JSON.parse(localStorage.getItem('violet-look-10') || '{}').mode; } catch { /* private window */ } return MODES.find((m) => m.id === id) || MODES.find((m) => m.id === 'plan3') || BLACK; };
function groundSpec(lay) { let g = lay.ground; if (g === 'auto') g = lay.way === 'run' ? 'white' : lay.way === 'box' ? 'matte' : 'look';
  if (FLAT[g]) return { kind: 'flat', mode: FLAT[g] };
  if (FIELDS.includes(g)) { const own = lay.tone === 'look' ? ownMode() : null, tn = own ? { base: own.v.ground, ink: own.dark ? '#eef0f1' : '#ffffff', light: own.dark ? 0 : 1 } : TONES[lay.tone] || TONES.dark; return { kind: 'field', field: g, tone: tn, mode: own || modeOn(tn.base, tn.light, lay.tone === 'blue' ? BLUEINK : {}) }; }
  if (g === 'picture' && BACKDROPS[lay.pic]) { const b = BACKDROPS[lay.pic], light = b.lum > 0.5; return { kind: 'pic', src: b.src, soft: true, mode: modeOn(light ? '#d9d9d9' : '#141414', light) }; }
  return { kind: 'look', mode: null }; }
const fix = (L) => { const m = groundSpec(L.layouts).mode; return m ? { ...L, ...m, ground: m.dark ? BLACK.v.ground : m.v.ground, layouts: L.layouts } : L; };   // (the handset's screen takes its tint from its ground: on a dark ground it is given plain black)
let setKeys = [], picEl = null;
function groundOf(spec) { const m = spec.mode, b = document.body.style, d = document.documentElement; setKeys.forEach((k) => b.removeProperty(k)); setKeys = []; d.dataset.gk = spec.kind;
  if (spec.kind === 'pic') { if (!picEl) { picEl = document.createElement('div'); picEl.id = 'one-pic'; picEl.setAttribute('aria-hidden', 'true'); picEl.innerHTML = '<i></i><b></b>'; document.body.prepend(picEl);
      const n = 200, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), a = im.data; for (let i = 0; i < a.length; i += 4) { const v = 128 + ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 220; a[i] = a[i + 1] = a[i + 2] = clamp(v, 0, 255); a[i + 3] = 255; } c.putImageData(im, 0, 0); picEl.style.setProperty('--grain-img', `url(${cv.toDataURL('image/png')})`); }
    picEl.firstChild.style.backgroundImage = `url(${spec.src})`; picEl.classList.toggle('soft', spec.soft); picEl.hidden = false; } else if (picEl) picEl.hidden = true;
  if (!m) { delete d.dataset.og; d.style.removeProperty('--og'); return; }
  const set = (k, v) => { b.setProperty(k, v); setKeys.push(k); }; for (const [k, v] of Object.entries(m.v)) set('--' + k.replace(/[A-Z0-9]/g, (c) => '-' + c.toLowerCase()), v);
  const n = parseInt(m.v.ink.slice(1), 16), c = `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`; set('--soft', `rgba(${c}, 0.05)`); set('--soft-2', `rgba(${c}, 0.09)`);
  d.dataset.og = m.dark ? 'dark' : 'light'; d.style.setProperty('--og', m.v.ground); }

// the block pictures in the running text
function block(cv) { const rows = rowsOf(cv.dataset.px, 'block'); if (!rows) return; const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = css('--ink', cv) || '#000'; drawRows(c, rows, 0, 0, cv.height, 'block'); }
const runIcons = $$('.one-ic'), drawBlocks = () => runIcons.forEach(block);

// ── arc: where every headline and every tick stands for a place of the page (pos: 0 the first stage … N-1 the last, with every step between)
const arcItems = $$('.arc-it'), arcIn = $$('.arc-in'), ticks = $$('.arc-tk'), ring = $('.arc-ring');
const ARCX = { centre: -5.4, right: -1.6, left: 5.7 };
const SET = { text: { gap: 66, k: 0.44, o: 0.56, nb: 10 }, mono: { gap: 46, k: 0.78, o: 0.5, nb: 12 }, pills: { gap: 66, k: 0.82, o: 0.72, nb: 22 } };   // gap: from one to the next along the dial · k, o: how small and how faint the others are · nb: half a neighbour's height
let way = 'left', lay = {}, arcAt = '', runAt = '', sizes = [];
function measure() { sizes = arcIn.map((el) => ({ h: el.firstElementChild.offsetHeight, more: el.lastElementChild.offsetHeight })); arcAt = ''; }
addEventListener('resize', () => { arcAt = runAt = ''; measure(); box.resize(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
function arc(pos) { const W = innerWidth, H = innerHeight, at = `${pos.toFixed(4)} ${W} ${H}`; if (at === arcAt) return; arcAt = at;
  const set = SET[lay.arcset] || SET.text, out = lay.arcdir !== 'in', pillsOn = lay.arcset === 'pills', sk = pillsOn ? 1 : num.asz, gap = set.gap * num.agap * sk, R0 = clamp(H * 0.4, 290, 440), R = R0 * num.abend, cy = H / 2;
  // ax: where the level headline begins: the middle of the window, its right part, or its left edge
  const ax = lay.arcat === 'right' ? W * 0.68 : lay.arcat === 'left' ? Math.max(96, W * 0.075) : W * 0.52, cx = out ? ax - R : ax + R;
  const near = Math.round(pos), nearK = 1 - smooth(clamp(Math.abs(pos - near) / 0.5)), hNow = pillsOn ? arcIn[near].offsetHeight : (sizes[near] || { h: 110 }).h, more = pillsOn ? 0 : (sizes[near] || { more: 90 }).more;
  // how the sizes fall off (arcdrop): step, the one that is on is large and all others small · ramp, each smaller than the one before it ·
  // flat, all of one size. The others' size is a number (ak)
  const drop = pillsOn ? 'step' : lay.arcdrop, kO = clamp(set.k * num.ak / 0.44, 0.2, 1), kr = Math.min(0.97, Math.sqrt(kO)), lnk = Math.log(kr);
  const sizeAt = (a) => (drop === 'flat' ? 1 : drop === 'ramp' ? Math.max(0.14, kr ** a) : lerp(1, kO, smooth(Math.min(a, 1))));
  const flatGap = hNow + 22 * num.agap, along = (a) => (drop === 'flat' ? flatGap * a : drop === 'ramp' ? gap * 1.5 * (kr ** a - 1) / lnk : gap * a), nb = drop === 'ramp' ? set.nb * kr / kO : set.nb;
  // the headline that is on needs room: half its height above, half of it and its sentence below; the neighbours stand off by that much (along the dial)
  const up = drop === 'flat' ? 0 : Math.max(8, lerp(24, hNow / 2 + 24 + nb - along(1), nearK)), down = drop === 'flat' ? more * nearK : Math.max(8, lerp(24, hNow / 2 + more + (more ? 30 : 24) + nb - along(1), nearK));
  const th = (d) => { const a = Math.abs(d); return clamp(((d < 0 ? -1 : 1) * along(a) + (d < 0 ? -up : down) * smooth(Math.min(a, 1))) / R, -1.45, 1.45) * 57.2958; };
  // how many are shown (arcshow): all within reach · a ramp, each fainter and softer than the one before · the next ones · the one alone
  const f0 = num.areach, f1 = 0.4 + 0.5 * f0, show = lay.arcshow, reach = (a) => (a > f0 + f1 ? 0 : 1 - smooth(clamp((a - f0) / f1)));
  const fade = (a) => (show === 'one' ? 1 - smooth(clamp((a - 0.06) / 0.44)) : show === 'near' ? 1 - smooth(clamp((a - 1.05) / 0.5)) : show === 'ramp' ? Math.exp(-0.7 * a) * reach(a) : reach(a) * lerp(1, set.o, smooth(clamp(a / 0.8))));
  const soft = (a, o) => (show === 'one' ? (1 - o) * 14 : show === 'ramp' ? clamp((a - 0.3) * 3.4, 0, 12) : 0);
  // a place on the dial at d steps from the level one, r from its middle. Bending in, the places lie on the other side of the middle; the
  // words there still fan outward (turn: 1), so their far ends do not run into each other; the ticks follow the dial itself (turn: 0)
  const put = (d, r, turn) => (out ? `translate(${cx.toFixed(1)}px, ${cy}px) rotate(${th(d).toFixed(3)}deg) translateX(${r.toFixed(1)}px)` : `translate(${cx.toFixed(1)}px, ${cy}px) rotate(${(-th(d)).toFixed(3)}deg) translateX(${(-2 * R + r).toFixed(1)}px)${turn ? ` rotate(${(th(d) * 1.6).toFixed(3)}deg)` : ''}`);
  arcItems.forEach((el, k) => { const d = k - pos, a = Math.abs(d), o = fade(a) * (1 - smooth(clamp((Math.abs(th(d)) - 64) / 16))), s = el.style;   /* (those that would pile up at the dial's end are let go) */ if (o <= 0.01) { s.visibility = 'hidden'; return; } const bl = soft(a, o).toFixed(1), sc = show === 'one' ? lerp(1, 0.94, smooth(a / 0.5)) : sizeAt(a);
    s.visibility = 'visible'; s.opacity = o.toFixed(3); if (el.dataset.bl !== bl) { el.dataset.bl = bl; s.filter = +bl ? `blur(${bl}px)` : ''; } s.setProperty('--near', (1 - smooth(clamp(a / 0.42))).toFixed(3)); s.transform = `${put(d, R, 1)} scale(${sc.toFixed(4)})`; el.classList.toggle('here', a < 0.5); });
  ticks.forEach((el) => { const d = +el.dataset.d - pos, a = Math.abs(d), o = reach(a), s = el.style; if (o <= 0.01) { s.visibility = 'hidden'; return; } const nk = 1 - smooth(clamp(a / 0.5));
    s.visibility = 'visible'; s.opacity = (o * (el.classList.contains('minor') ? 0.5 : lerp(0.8, 1, nk))).toFixed(3); s.transform = put(d, R - 24, 0); if (!el.classList.contains('minor')) { el.firstChild.style.transform = lay.arcline === 'ticks' ? `scaleX(${(1 + 2.4 * nk).toFixed(3)})` : `scale(${(1 + 0.9 * nk).toFixed(3)})`; el.classList.toggle('here', nk > 0.5); } });
  // the dial drawn as one line (arcline: line): a circle about the dial's middle, through the ticks' places
  const rr = out ? R - 24 : R + 24; ring.style.width = ring.style.height = `${(2 * rr).toFixed(1)}px`; ring.style.transform = `translate(${(cx - rr).toFixed(1)}px, ${(cy - rr).toFixed(1)}px)`; }

// ── run: the words of the running text are reached as the page goes (a paragraph's share of the way past the reading line). In the
// middle the text is read in the lower half of the window, under the handset: a paragraph is gone before it would reach it. Set as "one",
// only the paragraph of the stage that is on is there
const runs = $$('.one-run').map((p) => ({ p, w: $$('.w', p), n: 0, o: '' }));
function run(i) { const H = innerHeight, mid = lay.runat === 'centre', one = lay.runset === 'one', at = `${Math.round(scrollY)} ${H} ${i} ${mid} ${one}`; if (at === runAt) return; runAt = at; const line = H * (mid ? 0.94 : 0.62);
  runs.forEach((r, k) => { const b = r.p.getBoundingClientRect(), n = b.top > H ? 0 : b.bottom < 0 ? r.w.length : Math.round(clamp((line - b.top) / Math.max(1, b.height)) * r.w.length);
    if (n !== r.n) { for (let j = Math.min(n, r.n); j < Math.max(n, r.n); j++) r.w[j].classList.toggle('lit', j < n); r.n = n; } secs[k].classList.toggle('past', !mid && k < i);
    const o = mid ? clamp((b.top - H * 0.6) / (H * 0.07)).toFixed(2) : one ? (k === i ? '1.00' : '0.00') : ''; if (o !== r.o) { r.o = o; r.p.style.opacity = o; r.p.style.visibility = o === '0.00' && mid ? 'hidden' : ''; } }); }

// ── the stages at the right of "left" as a wheel (lnav): the list turns with the page, the stage that is on level at the window's middle
let wheelOn = false;
function wheel(pos) { wheelOn = true; const rowH = 30; navOl.style.translate = `0 ${(((N - 1) / 2 - pos) * rowH).toFixed(1)}px`;
  navLi.forEach((li, k) => { const d = k - pos, a = Math.abs(d), y = Math.min(a * rowH, 250), x = 260 - Math.sqrt(260 * 260 - y * y), s = li.style; s.transform = `translateX(${(-x).toFixed(1)}px) rotate(${(d * 6.6).toFixed(2)}deg)`; s.opacity = (1 - smooth((a - 2.2) / 2.6)).toFixed(3); }); }
// ── the pills' row going with the page (pmove): the pill that is on stays at the window's middle (scroll), the others bending away
// from it as on a wheel (wheel); and the others fainter with the distance (pfade)
let pillsOn2 = false, pty = 0;
function pillsAt(pos, dt) { const mv = lay.pmove, ramp = lay.pfade === 'ramp' || mv !== 'still'; if (mv === 'still' && !ramp) { if (pillsOn2) unstyle(); return; } pillsOn2 = true;
  if (mv !== 'still') { const j = clamp(Math.floor(pos), 0, N - 2), c = (k) => pills[k].offsetTop + pills[k].offsetHeight / 2, want = pol.offsetHeight / 2 - lerp(c(j), c(j + 1), smooth(pos - j)); pty += (want - pty) * (still ? 1 : 1 - Math.exp(-dt * 10)); pol.style.translate = `0 ${pty.toFixed(1)}px`; } else pol.style.translate = '';
  pills.forEach((li, k) => { const a = Math.abs(k - pos), s = li.style; s.opacity = Math.max(mv === 'still' ? 0.16 : 0, 1 - (mv === 'still' ? 0.2 : 0.27) * Math.max(0, a - 0.5)).toFixed(3);
    if (mv === 'wheel') { const y = Math.min(a * 56, 420), x = 440 - Math.sqrt(440 * 440 - y * y); s.transform = `translateX(${(lay.pat === 'left' ? x : -x).toFixed(1)}px)`; } else s.transform = ''; }); }
function unstyle() { wheelOn = pillsOn2 = false; pty = 0; navOl.style.translate = pol.style.translate = ''; [...navLi, ...pills].forEach((li) => { li.style.transform = li.style.opacity = ''; }); }

const air = field(), box = boxWay($('#one-box'), CH, { project: (x, y, z) => h.phone.project(x, y, z) });
layoutKeys(document);
onLook((L) => { const d = document.documentElement.dataset, spec = groundSpec(L.layouts); lay = L.layouts; way = lay.way || 'left'; d.type = lay.type;
  for (const k of ['way', 'ink', 'hold', 'arcat', 'arcdir', 'arcset', 'arcline', 'arcshow', 'arcdrop', 'arctext', 'runat', 'runset', 'runfx', 'runpast', 'runpic', 'pat', 'pfont', 'plook', 'ptext', 'pmove', 'pfade', 'lnav', 'tin', 'tweight', 'bigtext', 'bigcase', 'boxmark', 'boxline', 'boxlook', 'boxin', 'boxcur', 'boxtext', 'boxat']) d[k] = lay[k];
  document.documentElement.style.setProperty('--pf', FACES[lay.pfont] || 'inherit'); groundOf(spec); air.set({ on: spec.kind === 'field', mode: spec.field, tone: spec.tone, grain: lay.fgrain }); box.reset(); unstyle(); requestAnimationFrame(drawBlocks); runAt = ''; measure(); });

// ── the handset. stand: where it stands for a way: x; how near at most; how much of the stage's up and down it takes; its height; how
// much nearer than the stage says
const stand = () => (way === 'box' ? [0, 2.0, 1] : way === 'arc' ? [ARCX[lay.arcat] ?? ARCX.centre, lay.arcat === 'centre' ? 1.3 : 1.5, 0.6] : way === 'run' ? (lay.runat === 'centre' ? [0, 0.7, 0.15, 3.7] : [7.3, 1.7, 1, 0, 1.1]) : way === 'big' ? [6.6, 1.4, 1] : way === 'pills' ? [lay.pat === 'left' ? 3.6 : -3.4, 1.6, 1] : [2.8, 1.45, 1]);
// the pose for a place of the page: it rests a little at a stage, then goes to the next (the middle seven tenths of the way between two)
function camAt(pos) { const tab = CAMS[lay.cam] || CAMS.orbit, i = clamp(Math.floor(pos), 0, N - 2), t = smooth(clamp((pos - i - 0.14) / 0.72)), out = {}; for (const p in DEF) out[p] = lerp(tab[i][p], tab[i + 1][p], t);
  // seen through (xray): in the turns the handset is seen through most where it turns most, half way between two stages; its screen stays
  // whole (but for security, where the chip under it is shown)
  const x = lay.xray, f = pos - i, turn = Math.abs(tab[i + 1].ry - tab[i].ry) + Math.abs(tab[i + 1].rx - tab[i].rx) + Math.abs(tab[i + 1].s - tab[i].s) * 0.6;
  out.see = x === 'all' || x === 'body' ? 1 : x === 'turns' ? Math.sin(Math.PI * clamp((f - 0.08) / 0.84)) ** 2 * clamp(turn / 0.4, 0.5, 1) : x === 'some' && pos < 1 ? 1 - smooth(pos / 0.9) : 0;
  out.solid = x === 'all' ? 0 : 1 - smooth(clamp(1 - Math.abs(pos - MATHI) / 0.85)); return out; }
// the side key, pressed twice before the agent listens (the run's clock: 1.35 and 1.85; the handset goes back to its place from 2.6)
const dip = (t, a) => { const u = Math.sin(clamp((t - a) / 0.44) * Math.PI); return u * u; }, settle = (x) => { if (x <= 0) return 0; const g = (tau) => 1 - (1 + x / tau) * Math.exp(-x / tau); return 0.7 * g(0.42) + 0.3 * g(1.3); };
// (round 89) A browser can refuse the handset its 3D picture (its graphics process has failed, or too many pages hold one: Chrome then
// gives none to this address until it is started again). The page must not stop there, as it did (the words lay in a heap at the head of
// the window): without the handset the words, the stages and the settings still work, and a line says what is wrong and what helps.
const note = (lost) => { let el = $('#one-nogl'); if (!el) { el = document.createElement('p'); el.id = 'one-nogl'; el.className = 'one-nogl'; el.innerHTML = '<span></span><button type="button">reload</button>'; el.lastChild.addEventListener('click', () => location.reload()); document.body.append(el); }
  el.firstChild.textContent = lost ? 'The browser took the phone’s 3D picture away from this tab (too many open tabs draw one). Close other tabs of this site, then reload.' : 'This browser gives the page no 3D picture right now, so the phone cannot be drawn. Quit and reopen the browser (or use its Relaunch key), then reload.'; };
let h, hand = { frame() {} };
try { h = handset($('#stage'), { fix }); hand = createHand(h.phone); const cv = $('#stage'); cv.addEventListener('webglcontextlost', () => note(true)); cv.addEventListener('webglcontextrestored', () => location.reload()); }
catch (e) { console.error(e); note(false); h = { phone: { project: () => ({ x: -999, y: -999 }), press() {} }, pose: {}, t: 0, onFrame: null }; let was = 0; frame((time) => { const dt = Math.min(0.1, was ? time - was : 0.016); was = time; if (h.onFrame) h.onFrame(time, dt); }); }
const tapEl = document.createElement('div'); tapEl.className = 'agent-tap one-tap'; tapEl.setAttribute('aria-hidden', 'true'); tapEl.innerHTML = '<i></i><i></i><b></b>'; document.body.append(tapEl);
let on = -1, clock = 0, arcPos = 0, arcVel = 0; const HOLD = parseFloat(new URLSearchParams(location.search).get('clock'));
h.onFrame = (time, dt) => {
  const W = innerWidth, H = innerHeight, narrow = W < 821, runWay = way === 'run';
  // the page's place with every step between (0 … N-1): the stage that lies over the window's head, and how far the window is into it.
  // (The running text is read lower: there it is the stage under the reading line)
  let i = 0, pos = 0;
  if (runWay) { const mid = H * (lay.runat === 'centre' && !narrow ? 0.86 : 0.5); let top = 0, hh = H; for (let k = 0; k < secs.length; k++) { const r = secs[k].getBoundingClientRect(); if (r.top <= mid) { i = k; top = r.top; hh = r.height; } } pos = clamp(i + (mid - top) / Math.max(1, hh) - 0.5, 0, N - 1); }
  else { let k0 = 0, top = 0, hh = H; for (let k = 0; k < secs.length; k++) { const r = secs[k].getBoundingClientRect(); if (r.top <= 1) { k0 = k; top = r.top; hh = r.height; } } pos = clamp(k0 - top / Math.max(1, hh), 0, N - 1); i = Math.round(pos); }
  const c = CH[i], len = c.t[1] - c.t[0];
  if (i !== on) { on = i; clock = c.t[0]; [links, says, pills].forEach((list) => list.forEach((x, k) => x.classList.toggle('on', k === i))); document.documentElement.dataset.ch = c.id; }
  // the handset plays the stage once it is there (a long one a little faster), then waits at its end
  if (len > 0 && clock < c.t[1] && (still || pos > i - (c.side ? 0.1 : 0.42))) clock = Math.min(c.t[1], clock + (still ? len : dt * (len / clamp(len, 2.4, 7))));
  if (Number.isFinite(HOLD)) clock = HOLD;   // (a link with ?clock=35 holds the run at that moment: for looking at one touch)
  h.t = clock;
  // the dial (arcmove): with the page, every step of the scroll a step of the dial · or one by one (as at first, round 90): the dial goes
  // to the stage that is on by itself, softly begun and softly ended, whatever the scroll does in between (so nothing of the page's own
  // coming to rest is seen in it)
  if (way === 'arc' && !narrow) { const to = Math.round(pos); if (lay.arcmove === 'with page' || still) { arcPos = pos; arcVel = 0; } else { const w = 10.5, n = Math.max(1, Math.ceil(dt / 0.012)), d2 = Math.min(dt, 0.1) / n; for (let q = 0; q < n; q++) { arcVel += (w * w * (to - arcPos) - 2 * w * arcVel) * d2; arcPos += arcVel * d2; } if (Math.abs(to - arcPos) < 0.0006 && Math.abs(arcVel) < 0.002) { arcPos = to; arcVel = 0; } } arc(arcPos); } else if (runWay) run(i);
  if (way === 'left' && lay.lnav === 'wheel' && !narrow) wheel(pos); else if (wheelOn) unstyle();
  if (way === 'pills' && !narrow) pillsAt(pos, dt); else if (pillsOn2) unstyle();
  const C = camAt(pos), [xs, nearMax, yk, y0 = 0, zoom = 1] = stand(), x0 = xs + (narrow ? 0 : num.px), sway = still ? 0 : 0.03 * Math.sin(time * 0.6), s = Math.min(C.s * zoom, nearMax * (lay.cam === 'macro' ? 1.3 : 1));
  // in the way "box" the handset stands at the other side of the words' box
  const j = clamp(Math.floor(pos), 0, N - 2), side = way === 'box' && lay.boxat === 'sides' ? lerp(CH[j].say[0] < 0.5 ? 2.3 : -2.3, CH[j + 1].say[0] < 0.5 ? 2.3 : -2.3, smooth(pos - j)) : way === 'box' && lay.boxat === 'log' ? 3.2 : 0;
  let P = narrow ? { ...C, x: 0, y: (runWay ? 5.2 : 2.8) + C.y * (runWay ? 0.2 : 0.5), s: Math.min(runWay ? 0.58 : 0.95, C.s * (runWay ? 0.5 : 0.68)), ry: C.ry + sway }
    : { ...C, x: x0 + side + C.xo - C.cx * s * 0.7 * C.foc, y: y0 + C.y * yk * (1 - C.foc) - C.cy * s * C.foc * (y0 ? 0.15 : 1), s, ry: C.ry + sway };
  if (runWay && lay.runmove === 'drift' && !narrow) { P.y += 1.3 * Math.sin(pos * 2.1); P.x += 0.5 * Math.cos(pos * 1.3); P.rz += 0.06 * Math.sin(pos * 1.7); }
  // seen through, as the scanner's picture, a line drawing or glass
  let solid = C.solid; P.face = solid; if (lay.xlook === 'lines') { P.wire = C.see * 0.95; P.edge = C.see; } else if (lay.xlook === 'glass') P.glass = C.see; else P.scan = Math.max(P.scan, C.see);
  // the side key (round 87). The handset turns its edge to the reader as the page comes to this stage, going with the page; there, seen
  // through and drawn faint, the key alone is marked and goes in twice; then the handset turns back to the stage's own place in its own time
  let press = 0, tint = 0, soft = 0, keyN = 0;
  if (K1 >= 0 && !still) { const app = smooth(clamp((pos - (K1 - 0.82)) / 0.66)), leave = 1 - smooth(clamp((pos - K1 - 0.06) / 0.4)), n = app * leave * (on === K1 ? 1 - settle(clock - 2.6) : on < K1 ? 1 : 0);
    if (on === K1) press = Math.max(dip(clock, 1.35), dip(clock, 1.85));
    keyN = n; if (n > 0.001) { const zs = narrow ? 1.3 : num.keyz, ryK = -1.18, kx = 3.75 * Math.cos(ryK) * zs;
      P = { ...P, s: lerp(P.s, zs, n), ry: lerp(P.ry, ryK, n), rx: lerp(P.rx, 0.05, n), rz: lerp(P.rz, 0, n), x: lerp(P.x, (narrow ? 1.2 : x0 + side + (way === 'arc' || way === 'box' ? 0.6 : 2.4)) - kx, n), y: lerp(P.y, y0 - 1.25 * zs * (narrow ? 0.4 : 0.92), n) };
      tint = n; if (lay.xray !== 'off') { P.scan = Math.max(P.scan || 0, n); P.wire = (P.wire || 0) * (1 - n); P.glass = (P.glass || 0) * (1 - n); tint = n; soft = n; solid *= 1 - n; P.face = Math.max(0.26 * n, solid); P.xr = lerp(P.xr, 0.42, n); } } }
  // the touch on the key, as on the first site (its own mark, .agent-tap): a finger's soft mark comes to the key from the side, presses
  // twice and goes; a fine ring leaves it at each press
  { const OUTE = (x) => 1 - (1 - clamp(x)) ** 3, kOn = on === K1 && keyN > 0.02, fin = keyN * (on === K1 ? OUTE((clock - 0.3) / 0.8) * (1 - OUTE((clock - 2.3) / 0.6)) : on < K1 ? 0.8 : 0); tapEl.style.visibility = fin > 0.01 || kOn ? 'visible' : 'hidden';
    if (fin > 0.01 || kOn) { const kp = h.phone.project(3.75 + 0.06, 1.25, 0), ts = tapEl.style; ts.transform = `translate3d(${kp.x.toFixed(1)}px, ${kp.y.toFixed(1)}px, 0) scale(${(0.7 + 0.3 * P.s).toFixed(3)})`; ts.setProperty('--r1', (on === K1 ? OUTE((clock - 1.35) / 0.95) : 1).toFixed(3)); ts.setProperty('--r2', (on === K1 ? OUTE((clock - 1.85) / 0.95) : 1).toFixed(3)); ts.setProperty('--dip', press.toFixed(3)); ts.setProperty('--finger', fin.toFixed(3)); } }
  for (const k of ['xo', 'cx', 'cy', 'foc', 'see', 'solid']) delete P[k];
  // the light (lit): even · a pool of it passing over the handset as the page is read · the edges lit from behind, the face dark (rim) ·
  // low · the rim with a glint on an edge (flare). The ground's light goes round with the page
  const a = pos * 0.7 + 2.6, lit = lay.lit === 'auto' ? (way === 'box' ? 'moving' : 'even') : lay.lit; air.frame(time, 0.5 + 0.36 * Math.cos(a), 0.55 + 0.3 * Math.sin(a));
  h.phone.light = lit === 'moving' ? 'sweep' : lit === 'low' ? 'shadow' : lit === 'even' ? lay.light || 'studio' : 'studio';
  if (lit === 'moving') { h.phone.lightAt = 0.5 + 0.4 * Math.sin(pos * 1.3 + 0.4); P.light = 0.82 + 0.3 * Math.sin(pos * 1.9 + 1); P.env = pos * 0.6; }
  else if (lit === 'rim' || lit === 'flare') { P.light = 0.3; P.rim = 2.1; P.env = pos * 0.5 + 1.2; } else if (lit === 'low') { P.light = 0.8; P.rim = 1.5; P.env = pos * 0.4; }
  h.phone.flare = lit === 'flare' ? 1 : 0;
  if (way === 'box') { const keyOn = c.side && clock < 2.75; box.frame(i, dt, keyOn ? 'key' : c.part, keyOn ? 'Side key' : c.pname, { at: lay.boxat, type: lay.boxtype, line: lay.boxline, cps: num.bxt }); }
  // the hand (round 88): it shows every touch of the run, by the run's own clock
  hand.frame(clock, lay.hand !== 'off' && !still, lay.handlook, num.hsz);
  h.phone.keyTint = tint; h.phone.soft = soft; h.phone.pale = soft > 0 ? 1 : 0; h.phone.solid = solid; h.phone.press(press); h.pose = P;
};
