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
//   px      where the handset stands, left to right (a number, round 90)
//   lit     the light on it: even, a pool passing over it, its edges lit from behind (rim), low, or the rim with a glint on an edge (flare)
// Numbers (round 87) are sliders in the settings sheet: sizes, widths (so where a line breaks), spacings, the stage's length in scroll.
// The handset's pose is read off the page's place, with every step between two stages, so it goes with the page and never jumps.
import { BUILD, MATH, ORDER, SECURITY } from './content.js';
import { $, $$, clamp, smooth, lerp, still, css, frame } from './kit.js';
import { ground } from './ground.js';
import { onLook, lookPanel, registerLayouts, layoutKeys, setLook, MODES } from './look.js';
import { BACKDROPS } from './backdrops.js';
import { BACKS } from './patterns.js';
import { drawDesign, MARK, SCREEN } from './model.js';
// (round 97) the screen's picture twice as large where the handset is shown large on a dense display (its letters were soft and heavy); ?scr=1 … 2 says otherwise
{ const q = parseFloat(new URLSearchParams(location.search).get('scr')); SCREEN.k = Number.isFinite(q) ? q : innerWidth >= 1000 ? 1.5 : 1; SCREEN.soft = true; }   /* (round 98: one and a half times, which a frame can carry; the letters' weight was the grade's doing: soft) */
let hiOwn = '#ff3b1f', hiOwnSet = false;   // (a highlight colour of one's own: the well in the settings)
setMineTint(true);   // (the app you made stands in the accent on Home and in the Store, so it is known again)
MARK.on = false;   // (round 96, the owner: no word at the foot of the back on this page)
import { handset, backdrop } from './handset.js';
import { drawRows, still as rowsOf } from './pixels.js';
import { field, TONES, FIELDS, RD } from './field.js';
import { boxWay, PARTS } from './onebox.js';
import { navLine } from './oneline.js';
import { SOC } from './inside.js';
import { FEED, BOARD_T, setMineTint, setScreenNeg, setHomeDark } from './agent.js';

// (round 104) the page's default: every setting as it was kept with "save all as the default" (src/one.default.json, written by the dev server;
// in a browser a default kept there comes first). What a visitor has not chosen takes its value from it
import DEF0 from './one.default.json';
import SHIP from './one.presets.json';   // (round 107) presets that come with the page: in dev, the presets kept in this browser are written there
let openW = 0, nvKey = '';   // (round 114) how much of the opening is on, 1 at the page's head
let KEPT = DEF0 || {}; try { const own = JSON.parse(localStorage.getItem('violet-one-default') || 'null'); if (own && own.lay) KEPT = own; } catch { /* private window */ }
const R = (k, list) => registerLayouts(k, list, KEPT.lay ? KEPT.lay[k] : undefined);
R('way', ['left', 'pills', 'arc', 'big', 'run', 'box']);
// pictures for the ground: the studio pictures of the look, and the owner's own of 7 Dec (public/slides/bg: others' photographs, placeholders,
// not in the repository). lum: how light a picture is (the words are dark on a light one)
const PICS = { cups: { src: '/slides/bg/cups.webp', lum: 0.3 }, clouds: { src: '/slides/bg/clouds.webp', lum: 0.55 }, leaves: { src: '/slides/bg/leaves.png', lum: 0.6 }, archive: { src: '/slides/bg/archive.webp', lum: 0.5 }, grey: { src: '/slides/bg/grey.png', lum: 0.62 }, ...BACKDROPS };
R('ground', ['auto', 'look', 'white', 'paper', 'black', ...FIELDS, 'e-ink', 'picture', 'film']); R('tone', ['dark', 'graphite', 'navy', 'slate', 'blue', 'ash', 'bone', 'look']); R('pic', Object.keys(PICS)); R('picfx', ['plain', 'flow', 'mosaic', 'beam']); // films for the ground: two from the Prelinger Archives (public domain; public/slides/film, not in the repository): "How to Use the Dial Phone"
// (AT&T, 1927: a finger dials) and "Just Imagine" (AT&T, 1947: a telephone's 433 parts put themselves together); and the project's own two
const FILMS = { dial: { src: '/slides/film/dial/HowtoUse1927_512kb.mp4', start: 178 }, imagine: { src: '/slides/film/imagine/JustImag1947_512kb.mp4', start: 262 }, build: { src: '/film/build.mp4' }, os: { src: '/film/os.mp4' } };
R('film', Object.keys(FILMS)); R('rdlook', ['maze', 'spots', 'worms', 'waves', 'own']); R('fgrain', ['film', 'soft', 'fine', 'heavy', 'off']);
R('cam', ['orbit', 'orbit focus', 'orbit macro', 'focus', 'calm', 'tour', 'desk', 'macro']); R('keycol', ['white', 'accent']); R('shield', ['thermal', 'scan', 'alert', 'spectrum']); R('secview', ['apart', 'whole']); R('eq', ['chalk', 'scratch', 'dust']); R('stay', ['soft', 'full', 'off']); R('boxfit', ['fit', 'fixed']); R('navline', ['off', 'bottom', 'top', 'right']); R('xbody', ['plate', 'half', 'clear']); R('hi', ['red', 'signal', 'coral', 'oxide', 'brick', 'pink', 'green', 'acid', 'blue', 'look', 'own']); R('story', ['new', 'previous']); R('ymove', ['needed', 'centre']); R('nvlook', ['arc', 'ruler', 'line', 'dots']); R('nvcol', ['highlight', 'white', 'red', 'signal', 'acid', 'blue', 'pink']); R('nvname', ['on', 'off']); R('xtone', ['white', 'dark']); R('scrgrade', ['soft', 'crisp']); R('open', ['main', 'plain']); R('openlook', ['white', 'dark']); R('boxgo', ['glide', 'appear']); R('boxjoin', ['corner', 'glide']); R('lookfx', ['plain', 'flow', 'mosaic', 'beam']); R('intro', ['none', 'assemble', 'gather']); R('boxfeed', ['on', 'off']); R('keywave', ['white', 'black', 'accent']); R('keyreveal', ['liquid', 'fade']); R('bigstart', ['behind', 'side']); R('navdir', ['out', 'in']); R('xray', ['turns', 'some', 'body', 'off', 'all']); R('xlook', ['scan', 'lines', 'glass']); R('lit', ['auto', 'even', 'moving', 'rim', 'low']); R('hold', ['rest', 'free']); R('ink', ['auto', 'white', 'black', 'grey', 'accent', 'own']);
R('arcat', ['centre', 'right', 'left']); R('arcdir', ['out', 'in']); R('arcshow', ['all', 'ramp', 'near', 'one']); R('arcmove', ['one by one', 'with page']); R('arcdrop', ['step', 'ramp', 'soft', 'tiers', 'flat']); R('arctext', ['2', '1']); R('arcline', ['ticks', 'line', 'dots', 'none']); R('arcset', ['text', 'mono', 'pills']);
R('runat', ['left', 'centre']); R('runset', ['flow', 'one', 'small']); R('runfx', ['lit', 'blur', 'rise']); R('runpast', ['dim', 'gone', 'stay']); R('runpic', ['on', 'off']); R('runmove', ['still', 'drift']);
R('pat', ['right', 'left']); R('pfont', ['sans', 'mono', 'sf', 'space', 'valentine']); R('plook', ['glass', 'solid', 'line', 'block']); R('ptext', ['2', '1', '3']); R('pmove', ['still', 'scroll', 'wheel']); R('pfade', ['flat', 'ramp']);
R('lnav', ['ladder', 'wheel', 'ruler', 'dots', 'names', 'none']); R('tin', ['auto', 'blur', 'words', 'rise']); R('tweight', ['300', '400', '500']); R('bigtext', ['1', '2']); R('bigcase', ['as is', 'upper']);
R('boxmark', ['on', 'corners', 'cross', 'off']); R('boxline', ['off', 'straight', 'elbow']); R('boxdot', ['on', 'off']); R('boxparts', ['off', 'on']); R('boxlook', ['line', 'clean', 'glass', 'frost', 'smoke', 'clear', 'corners', 'solid']); R('boxin', ['blur', 'grow', 'up', 'slide', 'unfold']); R('boxtype', ['type', 'words', 'decode', 'fade']); R('boxcur', ['block', 'bar', 'under', 'none']); R('boxtext', ['2', '1']); R('boxat', ['sides', 'by', 'log']);
// the type faces for the words (those installed on the owner's Mac; none is shipped)
const FACES = { sans: '', mono: "'Geist Mono Variable', 'Geist Mono', ui-monospace, monospace", sf: "'SF Mono', ui-monospace, Menlo, monospace", space: "'Space Mono', ui-monospace, monospace", valentine: "'Valentine Trial TT', 'Valentine', sans-serif" };

// ── numbers: [key, its name, least, most, step, what it is at first, what it belongs to]. Kept like the look; a link: ?asz=0.7
const NUMS = [['pace', 'stage length', 1, 2.6, 0.05, 1.4], ['gblur', 'out of focus', 0, 8, 0.1, 3.5], ['gdim', 'darker', 0, 0.9, 0.02, 0.25], ['rdf', 'feed', 0.01, 0.08, 0.0005, 0.029], ['rdk', 'kill', 0.045, 0.07, 0.0002, 0.057], ['rdz', 'size', 0.5, 3, 0.05, 1], ['px', 'left – right', -8, 8, 0.1, 0], ['scr', 'screen stays', 0, 1, 0.05, 0.9], ['nsz', 'size', 10, 22, 0.5, 13], ['ngap', 'spacing', 16, 60, 1, 30], ['nbend', 'wheel: bend', 110, 900, 10, 260], ['keyz', 'side key: near', 1.2, 2.6, 0.05, 2.05], ['yb', 'stays put within', 0, 8, 0.25, 4.5], ['nvb', 'bend', 0, 1, 0.05, 0.6], ['nvl', 'mark’s length', 10, 90, 1, 42], ['nvm', 'pull to the pointer', 0, 1, 0.05, 0.7],
  ['asz', 'size', 0.35, 1.5, 0.01, 1, 'arc'], ['asub', 'sentence size', 0.6, 1.6, 0.01, 1, 'arc'], ['aw', 'line width', 0.45, 1.9, 0.01, 1, 'arc'], ['ak', 'others’ size', 0.25, 1, 0.01, 0.44, 'arc'], ['abend', 'bend', 1, 7, 0.05, 1, 'arc'], ['adx', 'left – right', -30, 30, 0.5, 0, 'arc'], ['areach', 'reach', 0.5, 8, 0.1, 2.4, 'arc'], ['agap', 'spacing', 0.5, 3, 0.01, 1, 'arc'],
  ['psz', 'size', 11, 30, 0.5, 17, 'pill'], ['pon', 'open: headline', 1, 2.8, 0.05, 1.9, 'pill'], ['prad', 'roundness', 0, 1.6, 0.02, 1.4, 'pill'], ['pgap', 'gap', 0, 1.4, 0.02, 0.42, 'pills'], ['pw', 'width', 0.6, 1.5, 0.01, 1, 'pills'],
  ['lsz', 'headline size', 0.4, 1.6, 0.01, 1, 'left'], ['lsub', 'sentence size', 0.7, 1.7, 0.01, 1, 'left'], ['lw', 'line width', 0.5, 1.9, 0.01, 1, 'left'], ['lgap', 'headline to sentence', 0, 48, 1, 12, 'left'], ['lkey', 'sentence to key', 6, 84, 1, 36, 'left'], ['ltop', 'height', 12, 58, 1, 33, 'left'],
  ['bsz', 'size', 0.3, 1.5, 0.01, 1, 'big'], ['bw', 'line width', 0.45, 1.9, 0.01, 1, 'big'], ['blh', 'line height', 0.8, 1.3, 0.01, 0.95, 'big'], ['btop', 'height', 8, 62, 1, 30, 'big'],
  ['rsz', 'size', 0.4, 1.5, 0.01, 1, 'run'], ['rw', 'line width', 0.5, 1.7, 0.01, 1, 'run'],
  ['bxs', 'size', 10, 26, 0.5, 16, 'box'], ['bxl', 'line height', 1.05, 2, 0.01, 1.42, 'box'], ['bxp', 'padding', 4, 40, 1, 16, 'box'], ['bxw', 'width', 14, 46, 0.5, 27, 'box'], ['bxt', 'typing speed', 8, 90, 1, 34, 'box']];
const num = {}; { let saved = {}; try { saved = JSON.parse(localStorage.getItem('violet-one-num') || '{}'); } catch { /* private window */ } const q = new URLSearchParams(location.search);
  for (const [k, , min, max, , def] of NUMS) { const v = parseFloat(q.get(k) ?? saved[k]); num[k] = Number.isFinite(v) ? clamp(v, min, max) : KEPT.num && Number.isFinite(KEPT.num[k]) ? clamp(KEPT.num[k], min, max) : def; document.documentElement.style.setProperty(`--n-${k}`, num[k]); } }

// the run's own clock (agent.js): 1.35 and 1.85 the side key is pressed · 2.3 the agent opens · 5.4 the wish is said · 9.7 the agent writes ·
// 15.3 built · 16.6 the game · 22.6 Home with the new app · 27 its menu · 29.3 the Store · 35 "Add to the Store" · 40.8 the others' apps ·
// 47.3 Missions · 50.2 the end
// cam: how the handset stands for the stage when it moves calmly (s how near, y up or down, ry its turn: one way round through the whole
// page, once to its back and on to its face again). "100 times faster than iOS and Android" is the owner's figure
const T = 6.2832;
// (round 123) the story. new: the team's page (violet-web.farbood-e74.workers.dev/mission/, 7 Dec): the missions first (we build Violet together:
// apps, the OS, security), then the agent makes an app, it is shared, points, the leaderboard, security, the order; its words throughout.
// previous: this page's own story of rounds 84 to 122 (Sentinel, the Shield and the back included)
const STORY = (() => { const q = new URLSearchParams(location.search).get('story'); if (q === 'new' || q === 'previous') return q; try { const s = JSON.parse(localStorage.getItem('violet-look-10') || '{}'); if (s.story === 'new' || s.story === 'previous') return s.story; } catch { /* private window */ } return (KEPT.lay && KEPT.lay.story) || 'new'; })();
const NEW = STORY === 'new', PRICE = NEW ? 99 : ORDER.price, BUYKEY = NEW ? ['buy · $99', '/#order', 'hot'] : ['order · $199', '/#order', 'hot'];
const MCAM = { intro: { s: 1.52, y: -1.5, ry: 0.04 }, apps: { s: 1.28, ry: 0.04 }, os: { s: 1.28, y: 2.1, ry: 0.04 }, security: { s: 1.28, y: 4.1, ry: 0.04 } };
const CH_PREV = [
  { id: 'phone', nav: 'the phone', h: 'Built different.', p: 'The open-source phone your agent builds.', key: ['order · $199', '/#order', 'hot'], t: [0, 0.5], cam: { s: 0.98, ry: 0.42, rx: 0.03 } },
  { id: 'ask', nav: 'any app', h: 'Any app you want.', p: 'Press the side key twice and say it.', long: 1.15, need: 7.7, t: [0.6, 8.6], cam: { s: 1.26, y: 1.2, ry: 0.3 }, ico: 'messages', side: true },
  { id: 'write', nav: 'your agent', h: 'Your agent writes it.', p: 'The coding agent you already use, on your Mac.', need: 11.3, t: [8.6, 14.6], cam: { s: 1.36, y: -0.9, ry: 0.2 }, ico: 'notes', marks: [[0, 'agent', 'Your agent'], [8.95, 'screen', 'Your agent'], [10.35, 'code', 'Code']] },
  { id: 'build', nav: 'in seconds', h: 'Built in seconds.', p: 'It compiles 100 times faster than iOS and Android.', need: 17.7, t: [14.6, 21.4], cam: { s: 1.16, ry: 0.1 }, ico: 'build', marks: [[0, 'code', 'Code'], [16.45, 'game', 'Game']] },
  { id: 'home', nav: 'in minutes', h: 'Your own app in minutes.', p: 'On your Home screen, from asking for it to using it.', need: 23.0, t: [21.4, 25.2], cam: { s: 1.3, y: -2.2, ry: 0.02 }, ico: 'pixels', up: 1.5 },
  { id: 'share', nav: 'share it', h: 'Share it with everyone.', p: 'One press makes it open source and puts it in the Store.', long: 1.2, t: [25.2, 35.0], slows: [[0, 0.85], [28.7, 0.48]], cam: { s: 1.3, y: -2.0, ry: -0.06 }, ico: 'globe', o: 0.25, marks: [[0, 'app', 'Your app'], [27.0, 'menu', 'Open source it'], [29.3, 'screen', 'Store', { z: 0.82 }], [30.5, 'add', 'Add to the Store', { z: 0.82 }]] },
  { id: 'points', nav: 'earn points', h: 'Contribute and earn points.', p: 'Build a part of Violet and earn points for it.', long: 1.15, need: 43.3, t: [35.0, 43.9], hold: 40.6, cam: { s: 1.2, y: 0.8, ry: -0.04 }, o: 0.12, ico: 'trail', pts: 300 },
  // (round 95) the leaderboard, on the handset: your 300 points take you past the one above you (drawn by src/agent.js, boardScreen; its own clock 60 … 65)
  { id: 'rank', nav: 'leaderboard', h: 'Climb the leaderboard.', p: 'Your points put you among everyone who builds Violet.', long: 1.3, need: 60 + BOARD_T.press + 0.6, t: [60, 60 + BOARD_T.len], cam: { s: 1.2, y: 0.2, ry: -0.1 }, board: true, o: 0.3, marks: [[0, 'board', 'Leaderboard', 0], [60 + BOARD_T.key, 'bstart', 'Pick a mission', { f: 0, dy: 3.6 }]] },   /* (a mark with 0 at its end is shown, and the view stays where it is) */
  { id: 'missions', nav: 'missions', h: 'Start a mission.', p: BUILD.body, key: ['all missions', '/missions/', 'hot'], t: [48.2, 56.4], cam: { s: 1.3, y: -1.0, ry: -0.1 }, o: 0.2, long: 1.25, need: 51.2, ico: 'compass', slow: 0.5, marks: [[0, 'list', 'Missions'], [48.5, 'row', 'Your next mission'], [50.2, 'agent', 'Your agent, building it']] },
  // security, told in four steps (round 91): the claim, then the three things behind it, each shown in the handset seen through: the
  // kernel on its chip (near, the die lit, light going out from it), Sentinel (its own parts picked out), the Shield (the scanner's
  // sheet passing through, and what it catches; as the setting "shield" says)
  { id: 'math', nav: 'security', h: 'The most mathematically verified consumer OS in the world.', p: 'Built by you, secured by math.', t: [50.2, 50.2], cam: { s: 1.02, ry: -0.5, scan: 1, xr: 0.7 }, ico: 'files' },
  { id: 'kernel', nav: 'the kernel', h: 'A kernel of proof.', p: MATH.cards[1].text, long: 1.1, t: [50.2, 50.2], cam: { s: 1.75, ry: -0.2, rx: 0.06, scan: 1, xr: 0.55, focus: 1, pulse: 1, cx: SOC.x, cy: SOC.y, foc: 1 }, sel: 4 },
  { id: 'sentinel', nav: 'sentinel', h: 'Sentinel.', bh: 'Default-deny on a verified kernel.', bp: 'Every app runs sealed, and each reach for camera, microphone, files or port is checked before it happens.', p: 'Sentinel is the permission layer between every app and the phone’s hardware. Nothing is granted by default.', t: [50.2, 50.2], cam: { s: 1.12, ry: 0.44, rx: 0.04, scan: 1, xr: 0.7 }, chip: true },
  { id: 'shield', nav: 'the shield', h: 'Violet Shield.', bh: 'AI on your Mac watches what your apps send and receive.', bp: 'It alerts you the moment it spots unusual activity.', p: MATH.cards[2].text, t: [50.2, 50.2], cam: { s: 1.05, ry: -0.42, rx: 0.05, scan: 1, xr: 0.85, band: 1 }, sel: 3 },
  { id: 'back', nav: 'your back', h: 'Design your phone’s back.', p: 'Choose a design, and a laser marks it into the back.', t: [50.2, 50.2], cam: { s: 1.02, ry: -T / 2 + 0.36, rx: 0.04 } },
  { id: 'order', nav: 'order', h: ORDER.head, p: `$${ORDER.price}. ${ORDER.has.map((x) => x[0]).join(', ')}.`, key: ['order · $199', '/#order', 'hot'], t: [0.2, 0.2], cam: { s: 0.98, ry: -T + 0.34, rx: 0.03 } },
];
// the team's story and words (round 123); the run's times are theirs too
const CH_NEW = [
  { id: 'phone', nav: 'the phone', h: 'Built different.', bp: 'Crowdsourced<br>Mathematically secured', p: 'The open-source phone your agent builds.', key: BUYKEY, t: [0, 0.5], cam: { s: 0.98, ry: 0.42, rx: 0.03 } },
  { id: 'missions', nav: 'join the mission', h: 'We’re building Violet together.', p: 'Join the mission.', bp: 'Join the mission.', t: [0, 0], cam: MCAM.intro, o: 0, mission: 0 },
  { id: 'missions-apps', nav: 'make the apps', h: 'Make the apps.', p: 'Make something people can use on Violet.', t: [0, 0], cam: MCAM.apps, o: 0, mission: 0 },
  { id: 'missions-os', nav: 'improve the OS', h: 'Improve the OS.', p: 'Make Violet work better, from the keyboard to battery tools.', t: [0, 0], cam: MCAM.os, o: 0, mission: 180 },
  { id: 'missions-security', nav: 'harden the security', h: 'Harden the security.', p: 'Help verify that Violet keeps apps and their data isolated.', key: ['all missions', '/missions/', 'hot'], t: [0, 0], cam: MCAM.security, o: 0, mission: 390 },
  { id: 'ask', nav: 'tell Violet', h: 'Tell Violet.', p: 'Press the side key twice and say it.', long: 1.15, need: 7.7, t: [0.6, 8.6], cam: { s: 1.26, y: 1.2, ry: 0.3 }, ico: 'messages', side: true },
  { id: 'write', nav: 'build it together', h: 'You and Violet build it together.', p: 'The coding agent you already use, on your Mac.', need: 15.3, t: [8.6, 16.4], cam: { s: 1.36, y: -0.9, ry: 0.2 }, ico: 'notes', marks: [[0, 'agent', 'Your agent'], [8.95, 'screen', 'Your agent'], [10.35, 'code', 'Code']] },
  { id: 'build', nav: 'play it', h: 'Play it, improve it.', p: '', need: 17.7, t: [16.6, 21.39], cam: { s: 1.16, ry: 0.1 }, ico: 'build' },
  { id: 'home', nav: 'yours for life', h: 'Yours for life.', p: 'No account, no subscription.', bp: 'No account, no subscription.', need: 23.0, t: [21.4, 25.2], cam: { s: 1.3, y: -2.2, ry: 0.02 }, ico: 'pixels', up: 1.5 },
  { id: 'share', nav: 'share it', h: 'Share it.', p: 'Make your game open source.', t: [25.2, 29.15], need: 29.05, cam: { s: 1.3, y: -2.0, ry: -0.06 }, ico: 'globe', o: 0.25, marks: [[0, 'app', 'Your app'], [27.1, 'menu', 'Open source it']] },
  { id: 'points', nav: 'earn points', h: 'Earn points.', p: 'Earn points when you contribute to Violet.', need: 43.25, t: [39.25, 43.6], hold: 39.75, cam: { s: 1.2, y: 0.8, ry: -0.04 }, o: 0.12, ico: 'trail', pts: 300 },
  { id: 'rank', nav: 'leaderboard', h: 'Climb the leaderboard.', p: 'Your points put you among everyone who builds Violet.', long: 1.3, need: 60 + BOARD_T.press + 0.6, t: [60, 60 + BOARD_T.len], cam: { s: 1.2, y: 0.2, ry: -0.1 }, board: true, o: 0.3, marks: [[0, 'board', 'Leaderboard', 0], [60 + BOARD_T.key, 'bstart', 'Pick a mission', { f: 0, dy: 3.6 }]] },
  { id: 'math', nav: 'security', h: 'A new standard in consumer OS security.', p: 'Built by you, secured by math.', t: [50.2, 50.2], cam: { s: 1.02, ry: -0.5, scan: 1, xr: 0.7 }, ico: 'files' },
  { id: 'kernel', nav: 'the kernel', h: 'Military-grade kernel.', p: '', long: 1.1, t: [50.2, 50.2], cam: { s: 1.75, ry: -0.2, rx: 0.06, scan: 1, xr: 0.55, focus: 1, pulse: 1, cx: SOC.x, cy: SOC.y, foc: 1 }, sel: 4 },
  { id: 'proof', nav: 'mathematically verified', h: 'Mathematically verified.', p: '', key: ['Verify', 'https://github.com/Immortal-Protocols/VioletOS/blob/main/tools/cap_verify/README.md', 'quiet'], t: [50.2, 50.2], cam: { s: 1.05, ry: -0.96, rx: 0.06, scan: 1, xr: 0.85 } },
  { id: 'order', nav: 'order', h: ORDER.head, p: `$${PRICE}. ${ORDER.has.map((x) => x[0]).join(', ')}.`, key: ['buy', '/#order', 'hot'], t: [0.2, 0.2], cam: { s: 0.98, ry: 0.34, rx: 0.03 } },
];
const CH = NEW ? CH_NEW : CH_PREV;
if (NEW) { const k = document.querySelector('.bar .buy'); if (k) k.innerHTML = '<span>buy</span><b>$99</b>'; }   // (the team's page: buy, $99)
// for every stage: where the words' box of the way "box" stands (parts of the window's width and height), the part of the handset that
// matters there and its name, how the handset is tilted when it moves with "focus", and the angle the "tour" takes for it (round 87: an
// angle for what the stage shows: the code looked down on like a page, the game upright, the Store's key from below …)
const BOX = { phone: [[0.67, 0.4], 'all', 'Violet phone', { s: 0.86, ry: 0.55, rx: 0.16, rz: -0.07 }, { s: 0.98, ry: 0.52, rx: 0.1, rz: -0.04 }], ask: [[0.66, 0.26], 'agent', 'Agent', { rx: 0.04, rz: 0.03 }, { s: 1.26, y: 1.2, ry: 0.12, rx: -0.05 }],
  write: [[0.07, 0.3], 'code', 'Code', { rx: -0.06, rz: -0.04 }, { s: 1.5, y: -1.6, ry: -0.3, rx: 0.24, rz: 0.05 }], build: [[0.66, 0.5], 'game', 'Game', { rx: 0.1, rz: 0.06 }, { s: 1.14, ry: 0, rx: 0, rz: 0 }],
  home: [[0.07, 0.5], 'app', 'Your app', { rx: -0.04, rz: -0.03 }, { s: 1.0, y: -0.5, ry: 0.44, rx: 0.12, rz: -0.06 }], share: [[0.66, 0.3], 'add', 'Add to the Store', { rx: 0.02, rz: 0.04 }, { s: 1.46, y: -2.2, ry: 0.2, rx: -0.14 }],
  rank: [[0.07, 0.36], 'screen', 'Leaderboard', { s: 1.32, y: 0, rx: 0.05, rz: 0.03 }, { s: 1.2, ry: 0.2, rx: 0.08 }], points: [[0.07, 0.34], 'screen', 'Points', { s: 1.14, y: 0.3, rx: 0.02, rz: 0 }, { s: 1.15, y: 0.6, ry: -0.36, rx: 0.1, rz: 0.04 }], store: [[0.66, 0.52], 'list', 'Store', { rx: -0.03, rz: 0.03 }, { s: 1.3, y: -0.4, ry: -0.1, rx: 0.22 }],
  missions: [[0.07, 0.3], 'row', 'Mission', { rx: 0.05, rz: -0.03 }, { s: 1.3, y: -1.0, ry: 0.34, rx: 0.05, rz: -0.03 }], math: [[0.7, 0.36], 'all', 'Violet OS', { s: 0.94, rx: 0.1, rz: 0.05 }, { s: 1.08, ry: -0.62, rx: 0.1 }], kernel: [[0.72, 0.34], 'chip', 'seL4 kernel', { rx: 0.08, rz: -0.04 }, { rx: 0.14, rz: 0.04 }],
  sentinel: [[0.68, 0.3], 'chip', 'Sentinel', { s: 0.96, rx: 0.06, rz: 0.04 }, { rx: 0.1 }], shield: [[0.07, 0.4], 'all', 'Violet Shield', { s: 0.96, rx: 0.1, rz: -0.05 }, { rx: 0.06, rz: 0.03 }],
  back: [[0.07, 0.42], 'all', 'Your back', { s: 0.98, rx: 0.1, rz: -0.05 }, { rx: 0.12, rz: 0.04 }], order: [[0.66, 0.4], 'all', '$199', { s: 0.9, rx: 0.12, rz: 0.05 }, { rx: 0.08, rz: -0.03 }] };
// (round 123) the new story's own places, parts and names
const BOXN = { missions: [[0.71, 0.34], 'missionFeed', '', MCAM.intro, MCAM.intro], 'missions-apps': [[0.66, 0.34], 'missionApps', '', MCAM.apps, MCAM.apps], 'missions-os': [[0.66, 0.34], 'missionOS', '', MCAM.os, MCAM.os], 'missions-security': [[0.66, 0.34], 'missionSecurity', '', MCAM.security, MCAM.security],
  proof: [[0.7, 0.32], 'chip', '', { rx: 0.06, rz: 0.02 }, { s: 1.05, y: 0, rx: 0.06 }], order: [[0.66, 0.4], 'all', `$${PRICE}`, { s: 0.9, rx: 0.12, rz: 0.05 }, { rx: 0.08, rz: -0.03 }] };
CH.forEach((c) => { const [say, part, pname, b, tour] = (NEW && BOXN[c.id]) || BOX[c.id]; Object.assign(c, { say, part, pname, b, tour }); });
const N = CH.length, K1 = CH.findIndex((c) => c.side), MATHI = CH.findIndex((c) => c.id === 'math'), SHI = CH.findIndex((c) => c.id === 'shield'), SECL = SHI >= 0 ? SHI : CH.findIndex((c) => c.id === 'proof'),   /* (SECL: the last of security's stages; the new story ends it with the proof) */ plain = (s) => s.replace(/<[^>]+>/g, '');
const words = (s) => s.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
const key = (c) => (c.key ? `<a class="key ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : '');

// ── how the handset moves (cam). Tables of poses, one a stage; between two stages the pose is between theirs.
//   s how near · y, xo up and sideways · ry, rx, rz its turn and tilts · scan seen through · cx, cy, foc: a part to put in the middle
const DEF = { s: 1, y: 0, xo: 0, ry: 0, rx: 0, rz: 0, scan: 0, xr: 1, cx: 0, cy: 0, foc: 0, band: 0, focus: 0, pulse: 0 }, VIEW = 22.9;
const focusOf = (c, near = 1, tilt = 1) => { const [x0, y0, x1, y1] = PARTS[c.part] || PARTS.all, whole = c.part === 'all' || c.part === 'screen' || c.part === 'missionFeed', s = whole ? c.b.s * (near > 1 ? 1.12 : 1) : clamp(Math.min(0.46 * VIEW / (y1 - y0), 11.5 / (x1 - x0)) * near, 1, 1.9 * near);
  return { ...DEF, ...c.cam, ...c.b, rx: (c.b.rx || 0) * tilt, rz: (c.b.rz || 0) * tilt, s, y: whole ? c.b.y || 0 : 0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, foc: whole ? 0 : 1 }; };
const CAMS = {
  calm: CH.map((c) => ({ ...DEF, ...c.cam })),
  // focus: as near as lets the part fill about half the window's height (or a third of its width), that part in the middle
  focus: CH.map((c) => focusOf(c)),
  // orbit: the calm places, with far turns and tilts from stage to stage
  orbit: CH.map((c, k) => ({ ...DEF, ...c.cam, ry: c.cam.ry + (k && k < N - 2 ? 0.62 * (c.o ?? 1) * Math.sin(k * 1.9 + 0.5) : 0), rx: (c.cam.rx || 0) + 0.2 * (c.o ?? 1) * Math.cos(k * 1.3), rz: 0.1 * (c.o ?? 1) * Math.sin(k * 2.3) })),
  // orbit with focus, orbit with macro (round 91): the orbit's turns and tilts, and as near to the part that matters as focus or macro go
  'orbit focus': CH.map((c, k) => ({ ...focusOf(c), ry: c.cam.ry + (k && k < N - 2 ? 0.44 * (c.o ?? 1) * Math.sin(k * 1.9 + 0.5) : 0), rx: (c.b.rx || 0) * 0.85 + 0.14 * (c.o ?? 1) * Math.cos(k * 1.3), rz: 0.055 * (c.o ?? 1) * Math.sin(k * 2.3) })),   /* (round 122, the owner: "I like tilts, turns from orbit, that's good"; without them the handset looked dull. Nearly the first values again: turns 0.44, tilt 0.14, roll 0.055) */
  'orbit macro': CH.map((c, k) => ({ ...focusOf(c, 1.32, 1.6), ry: c.cam.ry + (k && k < N - 2 ? 0.5 * (c.o ?? 1) * Math.sin(k * 1.9 + 0.5) : 0), rx: (c.b.rx || 0) * 1.6 + 0.16 * (c.o ?? 1) * Math.cos(k * 1.3), rz: 0.08 * (c.o ?? 1) * Math.sin(k * 2.3) })),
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
const LABEL = { story: 'story', ymove: 'up and down', nvlook: 'look', nvcol: 'mark’s colour', nvname: 'names', xtone: 'x-ray', scrgrade: 'screen', openlook: 'its look', boxgo: 'goes', boxjoin: 'line’s ends', lookfx: 'over the look', open: 'opening', ink: 'colour', arcshow: 'shows', arcdrop: 'sizes fall off', arcmove: 'moves', arctext: 'texts', arcset: 'set as', pfont: 'typeface', arcat: 'place', arcdir: 'bends', arcline: 'line', plook: 'look', ptext: 'texts', lnav: 'stages', tin: 'words come', tweight: 'weight', bigcase: 'letters', bigtext: 'texts', runat: 'place', runset: 'set as', runfx: 'words', runpast: 'read ones', runpic: 'pictures', pat: 'side', pmove: 'row', pfade: 'others', boxat: 'words stand', boxtext: 'texts', boxtype: 'words come', boxcur: 'cursor', boxlook: 'look', boxin: 'come in', boxmark: 'mark', boxline: 'joining line', cam: 'moves', runmove: 'with the text', xray: 'when', xlook: 'as', lit: 'light', hand: 'hand', handlook: 'as', handfrom: 'from', ground: 'ground', tone: 'tone', fgrain: 'grain', pic: 'picture', hold: 'stops', navdir: 'wheel bends', keycol: 'marked in', keyreveal: 'screen comes', keywave: 'liquid', shield: 'the Shield as', secview: 'handset', intro: 'at the start', bigstart: 'starts', picfx: 'surface', film: 'film', rdlook: 'pattern', boxdot: 'line’s square', boxparts: 'box per part', boxfeed: 'makers listed', eq: 'written as', hi: 'colour', stay: 'skipping a stage', boxfit: 'width', xbody: 'plates', navline: 'place' };
// what every setting does, in a sentence; it stands at the panel's foot while the pointer is on the setting
const HELP = { way: 'How the words are set: at the left, as pills, on a dial, large, as one running text, or in boxes.', ink: 'The colour of the words. Auto follows the ground: light words on a dark ground, dark on a light one.', '!ink': 'A colour of your own for the words; choosing one switches the colour to “own”.', '!hi': 'A colour of your own for what the handset picks out; choosing one switches the highlight to “own”.',
  arcshow: 'How many headlines are on the dial: all within reach · a ramp, each fainter and softer · only the next ones · the one alone.', arcdrop: 'How the sizes fall off from the headline that is on: step (it large, all others small) · ramp · soft (a gentler ramp) · tiers (three sizes) · flat (all one size).', ak: 'How small the other headlines are beside the one that is on.', arcmove: 'One by one: the dial goes to the next headline by itself, whatever the scroll does. With page: every bit of scroll turns the dial.', arctext: '2: headline and sentence. 1: the headline alone.',
  asz: 'The size of the headlines (and of the pills, when the dial is set as pills).', asub: 'The size of the sentence under the headline.', aw: 'How wide a headline may run before it breaks into the next line.', agap: 'The distance from one headline to the next along the dial.', arcset: 'What stands on the dial: large words, small monospace, or pills.', pfont: 'The typeface, from those installed on this Mac.',
  arcat: 'Where the dial stands: the middle of the window, its right part, or its left edge. The handset takes the other side.', adx: 'Moves the dial to the left or the right, in hundredths of the window’s width.', arcdir: 'Whether the dial bulges toward the handset or away from it.', abend: 'How tight the dial’s curve is: 1 is tight, higher numbers are flatter.', areach: 'How many headlines above and below the one that is on are still there.', arcline: 'What is drawn along the dial: ruler ticks, a fine line with dots, dots alone, or nothing.',
  plook: 'The pills’ look: glass, filled, a line only, or square blocks.', ptext: 'What a pill carries: headline and sentence, the headline alone, or the stage’s name too.', psz: 'The pills’ type size.', pon: 'How large the headline is in the pill that is open.', prad: 'How round the pills’ corners are.',
  lsz: 'The headline’s size.', lsub: 'The sentence’s size.', lw: 'How wide the block of words is, and so where the lines break.', tweight: 'The headline’s weight.', tin: 'How the words arrive: as one block out of a blur, word by word out of a blur, or word by word rising.', lgap: 'The distance from the headline to its sentence.', lkey: 'The distance from the sentence to the key under it.', ltop: 'How high in the window the words stand.',
  bsz: 'The size of the large words.', bw: 'How wide the large words may run before they break.', blh: 'The distance between their lines.', bigcase: 'As written, or in capitals.', bigstart: 'Behind: the page opens with “Built different” large behind the handset in the middle; with the first scroll the handset goes to the right and the words come at the left. Side: it opens with the words at the left.', btop: 'How high in the window the words stand.', bigtext: '1: the large words alone. 2: with the sentence under them.',
  lnav: 'The list of the stages at the right: a ladder of rungs, a wheel that turns with the page, a ruler, dots, the names alone, or nothing.', navdir: 'Which way the wheel bulges: out toward the page, or in toward the window’s edge.', nbend: 'How tight the wheel is curved: small numbers are tight.', nsz: 'The type size of the stages’ names.', ngap: 'The distance from one stage’s name to the next.',
  runat: 'The running text at the left beside the handset, or in the middle under it.', runset: 'Flow: all of it, going by. One: only the paragraph that is being read. Small: a narrow column in small type.', rsz: 'The running text’s size.', rw: 'How wide its column is.', runfx: 'How a word is reached: it turns dark, comes out of a blur, or rises.', runpast: 'What becomes of what has been read: dimmed, gone, or left as it is.', runpic: 'The small block pictures inside the text.', runmove: 'Whether the handset drifts a little as the text is read.',
  pat: 'The pills at the right or the left of the window.', pmove: 'Still: the row stands. Scroll: the open pill stays in the middle and the row goes by. Wheel: the others also bend away from it.', pfade: 'Whether the other pills grow fainter with their distance.', pgap: 'The gap between two pills.', pw: 'How wide the row of pills is.',
  boxdot: 'The small square where the joining line leaves the mark: there, or not.', boxparts: 'While the handset is taken apart (at the start with “assemble”, and for security with “apart”), every part gets a scan box of its own.',
  boxat: 'Where the words’ box stands: at the sides (alternating), right by the mark on the handset, or as a log at the window’s foot.', boxtext: '2: headline and sentence. 1: the headline alone.', boxtype: 'How the headline arrives: typed letter by letter, word by word, decoded out of other letters, or simply there.', boxcur: 'The mark at the place where it is being typed.', bxt: 'How many letters a second are typed.',
  boxlook: 'The words’ box: a line (the ground’s grain shows through) · clean (filled with the ground’s colour, no grain) · glass, frost, smoke, clear (four kinds of glass) · corners alone · filled with the ink.', boxin: 'How the boxes arrive: out of a blur, settling from a little too large, growing from small, from the side, or unfolding.', bxs: 'The type size in the boxes.', bxl: 'The distance between the lines.', bxp: 'The room between the words and the box’s edge.', bxw: 'How wide the words’ box is.', boxmark: 'The mark on the handset: a whole box, its corners, its corners with a cross, or none.', boxline: 'A line from the mark to the words’ box: none, straight from corner to corner, or with two right angles.',
  open: 'How the page begins. Main: as the main page does, the handset large and turned a little, in the scanner’s picture with its screen seen through. Plain: the handset as it stands in the next stages.',
  story: 'The page’s story. New: the team’s page of 7 December, missions first, its words. Previous: the story of the rounds before (Sentinel, the Shield, the back). The page loads again.',
  ymove: 'When the handset goes up or down. Needed: it stays where it is while what is spoken of lies near the window’s middle, and moves only as far as it must. Centre: every part is brought to the middle exactly, as before.',
  nvlook: 'The navigation line at the right edge: the arc’s thin lines, a ruler of equal lines, a fine line with a small square, or squares alone.',
  nvcol: 'The colour of the mark that shows where the page is: the phone’s highlight, white, or a colour of its own.',
  nvname: 'The stage’s name beside the mark.',
  xtone: 'The scanner’s picture of the handset (security, the side key): white and clear, so the ground is seen through it, or a black body with light lines.',
  scrgrade: 'The screen’s letters: soft (their edges eased, as since round 98) or crisp (hard edges, as on the main page).',
  openlook: 'The handset in the opening: white and seen through, or the dark scanner’s picture of the main page.',
  boxgo: 'How the mark goes to another part. Glide: the same box moves there and takes its size. Appear: on a new stage it leaves softly and appears on the new part (within a stage it still glides).',
  boxjoin: 'The line’s ends when the corners it joins change, as when the window is resized. Corner: at once. Glide: they go there.',
  lookfx: 'A surface over the look’s own ground (ground: look): flowing, in blocks, or a passing beam.',
  px: 'Moves the handset to the left or the right, for every stage.', cam: 'How the handset moves from stage to stage. Orbit turns it far; focus goes near the part that matters; orbit focus and orbit macro do both; calm turns one way; tour takes an angle for each stage; desk lays it down.', intro: 'How the page opens. Assemble: near the handset taken apart into all its parts, in the scanner’s picture; with the scroll they come together one after the other while the view goes round it. Gather: the same from farther off and from its side, the whole row of parts in the window, the view coming nearer as they come in. None: the whole handset.', navline: 'A fine line with a tick for every stage: point at it to read the stages, press to go to one, drag to go through the page. Along the foot, along the head, or at the right edge.', xbody: 'How the scan shows what little stands in its way (the frame, the back, the glass). Plate: as dark plates. Clear: let through, so only what is dense is drawn. Half: between the two.', boxfit: 'Fit: a box is as wide as its words need, with a little room at the right, and never wider than the width set below. Fixed: every box has the width set below.', stay: 'What happens when you scroll on before a stage has played. Soft: the view stays on the stage, which plays on a little faster, and gives way only when you have scrolled well past it. Full: it stays until the stage has played. Off: the view is where the page is, and the stage is cut short.', eq: 'How the proof’s two rules are written in the kernel’s box. Chalk: broad and full. Scratch: a hard piece drawn fast, its line doubled. Dust: the chalk’s side, wide and soft.', hi: 'The colour of what the handset picks out: the kernel, the processor, the side key’s glow, the laser on the back. One of the looks’ accents, or the look’s own.', boxfeed: 'At “Get every app others build”: the makers and what they built are listed in the words’ box, each as their app arrives in the Store.', keyreveal: 'After the two presses. Liquid: the handset stays seen through until the liquid from the key has covered it and made its screen. Fade: the handset turns real while the liquid comes.', keywave: 'The liquid’s colour as it floods the screen: white, black (the system’s own), or the accent.', keyz: 'How near the handset comes for the two presses of the side key.', keycol: 'The side key’s mark while it is pressed: white (the words’ colour) or the accent.',
  xray: 'When the handset is seen through: in the turns between two stages · for the opening and the side key · its body always · never · wholly (the screen too).', xlook: 'Seen through as the scanner’s picture, as a line drawing, or as glass.', scr: 'How whole the screen stays while the body is seen through: 1 is solid, 0 lets it go with the rest.', shield: 'How the Shield is shown in the handset: the scanner’s sheet passing through · something caught and marked · in a thermal palette · in a spectrum.', secview: 'For the security stages: the handset whole, or taken apart into all its parts, which leave one after the other (seen through, without its screen).', lit: 'The light on the handset: even · a pool that passes over it · lit from behind (rim) · low.',
  ground: 'The page’s ground: the look’s own · a flat colour · a sheet with a surface (matte, flow, mosaic, beam) · e-ink, a pattern that grows by itself · a picture · a film.', picfx: 'What lies over the picture or film: nothing (plain), light drifting over it (flow), a mosaic of its own colours, or a band of light passing.', film: 'Which film plays as the ground: “How to Use the Dial Phone” (1927) and “Just Imagine” (1947), both public domain from the Prelinger Archives, or the project’s own two.', gblur: 'How far out of focus the picture or film is.', gdim: 'How much the picture or film is darkened, so the words stay readable.', rdlook: 'The kind of pattern that grows: mazes, spots, worms, waves; or your own feed and kill.', rdf: 'Feed: how fast the pattern is fed. With kill it decides what grows; small changes change everything.', rdk: 'Kill: how fast the pattern dies off. A little more and it breaks into spots; a little less and it fills the ground.', rdz: 'How large the pattern is on the page.', tone: 'The colour of a sheet with a surface.', fgrain: 'How much film grain lies on the sheet.', pic: 'Which picture is the ground.', hold: 'Rest: the page comes to rest on every stage. Free: it stops wherever the scroll stops.', pace: 'How much scroll a stage takes, in screens.' };
const PANEL = [
  ['words', [['Colour', '', ['ink', '!ink']], ['Highlight on the phone', '', ['hi', '!hi']], ['Kernel’s equation', 'box', ['eq']],
    ['What shows', 'arc', ['arcshow', 'arcdrop', '#ak', 'arcmove', 'arctext']], ['Type', 'arc', ['#asz', '#asub', '#aw', '#agap', 'arcset', ['pfont', 'font']]], ['Dial', 'arc', ['arcat', '#adx', 'arcdir', '#abend', '#areach', 'arcline']], ['Pills on the dial', 'arcpill', ['plook', 'ptext', '#psz', '#pon', '#prad']],
    ['Type', 'left', ['#lsz', '#lsub', '#lw', 'tweight', 'pfont', 'tin']], ['Spacing', 'left', ['#lgap', '#lkey', '#ltop']],
    ['Type', 'big', ['#bsz', '#bw', '#blh', 'tweight', 'bigcase', 'pfont', 'tin']], ['Place and texts', 'big', ['bigstart', '#btop', 'bigtext']], ['List of the stages', 'caps', ['lnav', 'navdir', '#nbend', '#nsz', '#ngap']],
    ['Text', 'run', ['runat', 'runset', '#rsz', '#rw']], ['Reading', 'run', ['runfx', 'runpast', 'runpic']],
    ['Row', 'pills', ['pat', 'pmove', 'pfade', '#pgap', '#pw']], ['Pill', 'pills', ['plook', 'ptext', '#psz', '#pon', '#prad', 'pfont']],
    ['Words', 'box', ['boxat', 'boxtext', 'boxtype', 'boxcur', '#bxt', 'pfont']], ['Boxes', 'box', ['boxlook', 'boxin', 'boxfit', '#bxs', '#bxl', '#bxp', '#bxw']], ['On the phone', 'box', ['boxmark', 'boxgo', 'boxline', 'boxjoin', 'boxdot', 'boxparts']]]],
  ['phone', [['At the start', '', ['open', 'openlook', 'intro']], ['Place and movement', '', ['#px', 'cam', 'ymove', '#yb', ['runmove', 'run']]], ['Side key', '', ['#keyz', 'keycol', 'keyreveal', 'keywave']], ['Seen through', '', ['xray', 'xlook', 'xtone', 'xbody', '#scr', 'scrgrade']], ['Security', '', ['shield', 'secview']], ['Light', '', ['lit']]]],
  ['background', [['Ground', '', ['ground', 'lookfx', ['tone', 'tone'], ['pic', 'pic'], ['film', 'film'], ['picfx', 'tex'], ['#gblur', 'tex'], ['#gdim', 'tex'], ['fgrain', 'field']]], ['Pattern', 'react', ['rdlook', '#rdf', '#rdk', '#rdz']]]],
  ['scroll', [['Scroll', '', ['hold', '#pace', 'stay']], ['Navigation line', '', ['navline', 'nvlook', '#nvb', 'nvcol', '#nvl', '#nvm', 'nvname']]]],
  // (round 118, the owner: "a tab called new, so I can take a look at the new settings" · round 120: "all new settings always also located there")
  // THE RULE: every setting that is added goes into its own tab AND into this one, with its group; it leaves this tab once the owner has seen it and the
  // work is pushed
  ['new', [['The frame and its line', 'box', ['boxgo', 'boxjoin']], ['Story', '', ['story']], ['Up and down', '', ['ymove', '#yb']], ['The handset’s picture', '', ['xtone', 'scrgrade']], ['The opening', '', ['open', 'openlook']], ['Navigation line', '', ['navline', 'nvlook', '#nvb', 'nvcol', '#nvl', '#nvm', 'nvname']], ['Over the look’s ground', '', ['lookfx']]]],
];
const LKEYS = ['way', ...new Set(PANEL.flatMap(([, gs]) => gs.flatMap(([, , rows]) => rows.map((r) => (Array.isArray(r) ? r[0] : r)).filter((r) => !/^[#!]/.test(r)))))];
const rowHtml = (r) => { const [x, only] = Array.isArray(r) ? r : [r, ''], oc = only ? ` only-${only}` : '';
  if (x === '!hi') return '<label class="set-r" data-h="!hi"><span class="set-l">own colour</span><span class="set-c"><input type="color" id="one-hi" value="#ff3b1f"></span></label>';
  if (x === '!ink') return '<label class="set-r" data-h="!ink"><span class="set-l">own colour</span><span class="set-c"><input type="color" id="one-ink" value="#ffffff"></span></label>';
  if (x[0] === '#') { const [k, name, min, max, step] = NUMS.find((n) => n[0] === x.slice(1)); return `<label class="set-r${oc}" data-h="${k}"><span class="set-l">${name}</span><span class="set-c"><input type="range" data-n="${k}" min="${min}" max="${max}" step="${step}" value="${num[k]}"><output>${num[k]}</output></span></label>`; }
  return `<div class="set-r${oc}" data-h="${x}"><span class="set-l">${LABEL[x] || x}</span><div class="layouts named" data-layouts="${x}" data-label="${LABEL[x] || x}"></div></div>`; };
const setHtml = `<div class="set-top"><button type="button" class="one-set-key" aria-expanded="false">settings</button><div class="layouts named" data-layouts="way" data-label="way"></div><button type="button" class="set-side" aria-label="Move the settings to the other side of the window">move</button></div>
  <div class="set-body"><div class="set-tabs" role="tablist">${[...PANEL.map((t) => t[0]), 'presets'].map((t) => `<button type="button" role="tab" data-tab="${t}">${t}</button>`).join('')}</div>
  ${PANEL.map(([tab, gs]) => `<div class="set-pane" data-pane="${tab}">${gs.map(([name, only, rows]) => `<section class="set-g${only ? ` only-${only}` : ''}"><h3>${name}</h3>${rows.map(rowHtml).join('')}</section>`).join('')}</div>`).join('')}
  <div class="set-pane" data-pane="presets"><section class="set-g"><h3>Default</h3><div class="one-def"><button type="button" data-default>save all as the default</button><button type="button" data-todefault>back to the default</button><span class="one-def-say" aria-live="polite"></span></div></section><section class="set-g"><h3>Ready-made</h3><div class="one-pre-list set-built"></div></section><section class="set-g"><h3>Yours</h3><div class="one-pre"><span class="one-pre-list"></span><input type="text" maxlength="18" placeholder="name it" aria-label="Name of the preset"><button type="button" data-save>save</button></div></section></div><p class="set-help" aria-live="polite"></p></div>`;
$('#one').innerHTML = CH.map((c) => `<section class="one-ch" id="ch-${c.id}" aria-label="${c.nav}"${c.long ? ` style="--long:${c.long}"` : ''}>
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
  // what a setting does stands at the panel's foot while the pointer (or the keyboard) is on it
  { const help = $('.set-help', boxEl), say = (e) => { const r = e.target.closest('[data-h]'), top = e.target.closest('.set-top .layouts'); help.textContent = r ? HELP[r.dataset.h] || '' : top ? HELP.way : help.textContent; }; boxEl.addEventListener('mouseover', say); boxEl.addEventListener('focusin', say); help.textContent = 'Point at a setting to read what it does.'; }
  // the panel stands at the left or the right of the window (kept), so it need not lie over what is being judged
  { let right = false; try { right = localStorage.getItem('violet-one-side') === 'r'; } catch { /* private window */ } boxEl.classList.toggle('right', right); $('.set-side', boxEl).addEventListener('click', () => { right = !right; boxEl.classList.toggle('right', right); try { localStorage.setItem('violet-one-side', right ? 'r' : 'l'); } catch { /* private window */ } }); }
  k.addEventListener('click', () => { open = !open; put(); try { localStorage.setItem('violet-one-set', open ? '1' : '0'); } catch { /* private window */ } });
  // a slider: its number is put on the page at once and kept; pressed twice, it goes back to what it was at first
  const keep = (el, v) => { const k2 = el.dataset.n; num[k2] = v; $$(`input[data-n="${k2}"]`, boxEl).forEach((x) => { x.value = v; x.nextElementSibling.textContent = v; }); document.documentElement.style.setProperty(`--n-${k2}`, v); try { localStorage.setItem('violet-one-num', JSON.stringify(num)); } catch { /* private window */ } arcAt = runAt = ''; requestAnimationFrame(measure); box.resize(); if (/^(gblur|gdim|rdz|rdf|rdk)$/.test(k2)) setLook(/^rd[fk]$/.test(k2) && lay.rdlook !== 'own' ? { rdlook: 'own' } : {}); };
  boxEl.addEventListener('input', (e) => { const el = e.target.closest('input[data-n]'); if (el) keep(el, +el.value); });
  // the words' own colour: chosen with the system's colour well; choosing one sets "text colour" to "own"
  { const well = $('#one-hi', boxEl); if (/^#[0-9a-f]{6}$/i.test(KEPT.hi || '')) hiOwn = KEPT.hi; try { hiOwn = localStorage.getItem('violet-one-hi') || hiOwn; } catch { /* private window */ } well.value = hiOwn;
    well.addEventListener('input', () => { hiOwn = well.value; try { localStorage.setItem('violet-one-hi', hiOwn); } catch { /* private window */ } if (lay.hi === 'own') setLook({ hi: 'red' }); setLook({ hi: 'own' }); }); }
  { const well = $('#one-ink', boxEl); let own = /^#[0-9a-f]{6}$/i.test(KEPT.ink || '') ? KEPT.ink : '#ffffff'; try { own = localStorage.getItem('violet-one-ink') || own; } catch { /* private window */ } const q2 = new URLSearchParams(location.search).get('inkc'); if (q2 && /^[0-9a-f]{6}$/i.test(q2)) own = `#${q2}`; well.value = own; document.documentElement.style.setProperty('--tc-own', own);
    well.addEventListener('input', () => { document.documentElement.style.setProperty('--tc-own', well.value); try { localStorage.setItem('violet-one-ink', well.value); } catch { /* private window */ } if (lay.ink !== 'own') setLook({ ink: 'own' }); }); }
  boxEl.addEventListener('dblclick', (e) => { const el = e.target.closest('input[data-n]'); if (el) keep(el, NUMS.find((n) => n[0] === el.dataset.n)[5]); });
  // presets (round 89): the page's settings as they stand, under a name, kept in this browser. A press on a name sets them all; × forgets it
  const pre = $('.one-pre', boxEl), list = $('.one-pre-list', pre), nameEl = $('input', pre); let PRE = {}, OWN = {}; try { OWN = JSON.parse(localStorage.getItem('violet-one-presets') || '{}'); } catch { /* private window */ } PRE = { ...(SHIP || {}), ...OWN };
  // (dev only) presets of this browser that the project does not have yet go into src/one.presets.json; a saved one is written, a forgotten one taken out
  const ship = (body) => { if (import.meta.env && import.meta.env.DEV) fetch('/__presets', { method: 'POST', body: JSON.stringify(body) }).catch(() => {}); };
  { const miss = Object.fromEntries(Object.entries(OWN).filter(([n, v]) => v && v.lay && !(SHIP && SHIP[n]))); if (Object.keys(miss).length) ship({ set: miss }); }
  const esc = (t) => t.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])), store = () => { try { localStorage.setItem('violet-one-presets', JSON.stringify(PRE)); } catch { /* private window */ } };
  const show = () => { list.innerHTML = Object.keys(PRE).map((n) => `<span class="one-pre-it"><button type="button" data-p="${esc(n)}">${esc(n)}</button><button type="button" data-x="${esc(n)}" aria-label="Forget the preset ${esc(n)}">×</button></span>`).join(''); }; show();
  pre.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.save !== undefined) { const n = nameEl.value.trim() || `preset ${Object.keys(PRE).length + 1}`; PRE[n] = { lay: Object.fromEntries(LKEYS.map((k2) => [k2, lay[k2]])), num: { ...num }, ink: $('#one-ink', boxEl).value }; nameEl.value = ''; store(); show(); ship({ set: { [n]: PRE[n] } }); }
    else if (b.dataset.x) { delete PRE[b.dataset.x]; store(); show(); ship({ forget: b.dataset.x }); }
    else if (b.dataset.p && PRE[b.dataset.p]) usePreset(PRE[b.dataset.p]); });
  function usePreset(S) { for (const [k2, v] of Object.entries(S.num || {})) { const el = $(`input[data-n="${k2}"]`, boxEl); if (el && Number.isFinite(v)) keep(el, clamp(v, +el.min, +el.max)); }
      if (S.ink) { $('#one-ink', boxEl).value = S.ink; document.documentElement.style.setProperty('--tc-own', S.ink); try { localStorage.setItem('violet-one-ink', S.ink); } catch { /* private window */ } }
      setLook(Object.fromEntries(Object.entries(S.lay || {}).filter(([k2, v]) => LKEYS.includes(k2) && v))); }
  { const say = $('.one-def-say', boxEl), all = () => ({ lay: Object.fromEntries(LKEYS.map((k2) => [k2, lay[k2]])), num: { ...num }, ink: $('#one-ink', boxEl).value, hi: hiOwn });
    $('[data-default]', boxEl).addEventListener('click', () => { const S = all(); KEPT = S; try { localStorage.setItem('violet-one-default', JSON.stringify(S)); } catch { /* private window */ } say.textContent = 'saved';
      if (import.meta.env && import.meta.env.DEV) fetch('/__default', { method: 'POST', body: JSON.stringify(S, null, 1) }).then((r) => { say.textContent = r.ok ? 'saved, and written to the project' : 'saved in this browser'; }).catch(() => { say.textContent = 'saved in this browser'; }); setTimeout(() => { say.textContent = ''; }, 3200); });
    $('[data-todefault]', boxEl).addEventListener('click', () => { if (KEPT && KEPT.lay) { usePreset(KEPT); if (/^#[0-9a-f]{6}$/i.test(KEPT.hi || '')) { hiOwn = KEPT.hi; $('#one-hi', boxEl).value = hiOwn; } } }); }
  // ready-made: the arc as it was at first (one headline after the other, the others small), the ramp, and one headline alone
  const BUILT = { 'arc · as it was': { lay: { way: 'arc', arcshow: 'all', arcdrop: 'step', arcmove: 'one by one', arctext: '2', arcset: 'text', hold: 'rest' }, num: { pace: 1, ak: 0.44, asz: 1, agap: 1, abend: 1, areach: 2.4 } },
    'arc · ramp': { lay: { way: 'arc', arcshow: 'ramp', arcdrop: 'ramp', arcmove: 'one by one', arcset: 'text' }, num: { ak: 0.44 } }, 'arc · one alone': { lay: { way: 'arc', arcshow: 'one', arcmove: 'one by one', arcset: 'text' }, num: {} },
    // (round 95) the way "box" with the handset gathered from its parts at the start, or put together near; taken apart for security, a box per part, the makers listed
    'box · gather': { lay: { way: 'box', cam: 'orbit focus', intro: 'gather', secview: 'apart', boxparts: 'on' }, num: {} }, 'box · assemble': { lay: { way: 'box', cam: 'orbit focus', intro: 'assemble', secview: 'apart', boxparts: 'on' }, num: {} } };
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
  // a picture or a film: through the sheet's shader (out of focus, darkened, and in one of its surfaces)
  if (g === 'picture' || g === 'film') { const b = g === 'film' ? { ...(FILMS[lay.film] || FILMS.dial), lum: 0.3, video: true } : PICS[lay.pic] || PICS.cups, light = b.lum * (1 - num.gdim) > 0.46, tn = { base: light ? '#d9d9d9' : '#141414', ink: light ? '#ffffff' : '#eef0f1', light: light ? 1 : 0 };
    return { kind: 'field', field: lay.picfx === 'plain' ? 'matte' : lay.picfx, plain: lay.picfx === 'plain', tex: { src: b.src, video: !!b.video, start: b.start || 0 }, tone: tn, mode: modeOn(tn.base, light) }; }
  // the pattern that grows by itself, as on an e-ink panel
  if (g === 'e-ink') { const tn = TONES[lay.tone] || TONES.slate; return { kind: 'field', field: 'react', tone: tn, mode: modeOn(tn.base, tn.light, lay.tone === 'blue' ? BLUEINK : {}) }; }
  return { kind: 'look', mode: null, over: lay.lookfx && lay.lookfx !== 'plain' ? lay.lookfx : null }; }   /* (over, round 116: "apply mosaic to the look backgrounds") */
const grey = (hex) => { if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return true; const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)); return Math.max(...c) - Math.min(...c) < 36; };   // (no colour of its own: the system's own orange stands in on the handset's screen)
const HI = { red: '#ff3b1f', signal: '#ff6200', coral: '#ff5a45', oxide: '#9c1717', brick: '#b8291f', pink: '#ff2e93', green: '#35e067', acid: '#d8ff2a', blue: '#2f6bff' };   // (round 98: the looks' accents, to choose the handset's highlight from)
const hiOf = (L) => ((L.layouts || {}).hi === 'own' ? hiOwn : HI[(L.layouts || {}).hi || 'red'] || (grey(L.accent) ? '#ff5a14' : L.accent));
const fix = (L) => { const m = groundSpec(L.layouts).mode, accent = hiOf(L); return m ? { ...L, ...m, ground: m.dark ? BLACK.v.ground : m.v.ground, accent, layouts: L.layouts } : { ...L, accent }; };   /* (a look in one colour has its ink for an accent: on this page's own ground that would be the old ink, and the screen's keys were not seen) */   // (the handset's screen takes its tint from its ground: on a dark ground it is given plain black)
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
let way = 'left', lay = {}, arcAt = '', runAt = '', sizes = [], inkNow = '#ffffff';
let maxH = 110, maxMore = 90;
function measure() { sizes = arcIn.map((el) => ({ h: el.firstElementChild.offsetHeight, more: el.lastElementChild.offsetHeight })); maxH = Math.max(40, ...sizes.map((x) => x.h)); maxMore = Math.max(0, ...sizes.map((x) => x.more)); arcAt = ''; }
addEventListener('resize', () => { arcAt = runAt = ''; measure(); box.resize(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
function arc(pos) { const W = innerWidth, H = innerHeight, at = `${pos.toFixed(4)} ${W} ${H}`; if (at === arcAt) return; arcAt = at;
  const set = SET[lay.arcset] || SET.text, out = lay.arcdir !== 'in', pillsOn = lay.arcset === 'pills', sk = num.asz, gap = set.gap * num.agap * sk, R0 = clamp(H * 0.4, 290, 440), R = R0 * num.abend, cy = H / 2;
  // ax: where the level headline begins: the middle of the window, its right part, or its left edge
  const ax = (lay.arcat === 'right' ? W * 0.68 : lay.arcat === 'left' ? Math.max(96, W * 0.075) : W * 0.52) + num.adx / 100 * W, cx = out ? ax - R : ax + R;
  const near = Math.round(pos), nearK = 1 - smooth(clamp(Math.abs(pos - near) / 0.5)), hNow = pillsOn ? arcIn[near].offsetHeight : (sizes[near] || { h: 110 }).h, more = pillsOn ? 0 : (sizes[near] || { more: 90 }).more;
  // how the sizes fall off (arcdrop): step, the one that is on is large and all others small · ramp, each smaller than the one before it ·
  // flat, all of one size. The others' size is a number (ak)
  const drop = pillsOn ? 'step' : lay.arcdrop, kO = clamp(set.k * num.ak / 0.44, 0.2, 1), kr = Math.min(0.97, Math.sqrt(kO)), k2 = Math.sqrt(kr);
  // step: the one that is on large, all others small · ramp: each smaller than the one before · soft: a gentler ramp · tiers: three sizes ·
  // flat: all one size
  const sizeAt = (a) => (drop === 'flat' ? 1 : drop === 'ramp' ? Math.max(0.14, kr ** a) : drop === 'soft' ? Math.max(0.3, k2 ** a) : drop === 'tiers' ? (a <= 1 ? lerp(1, kr, smooth(a)) : lerp(kr, kO, smooth(Math.min(a - 1, 1)))) : lerp(1, kO, smooth(Math.min(a, 1))));
  // how far along the dial a headline stands: each takes the room of its own size (the sum of the sizes up to it)
  const steady = drop !== 'step', flatGap = maxH + 22 * num.agap, sum = (a) => { const n = Math.max(1, Math.ceil(a * 6)), d = a / n; let t = 0; for (let q = 0; q < n; q++) t += (sizeAt(q * d) + sizeAt((q + 1) * d)) / 2 * d; return t; };
  const along = (a) => (drop === 'flat' ? flatGap * a : drop === 'step' ? gap * a : gap * 1.5 * sum(a)), nb = drop === 'step' ? set.nb : set.nb * sizeAt(1) / kO;
  // the headline that is on needs room: half its height above, half of it and its sentence below; the neighbours stand off by that much.
  // Step: by the room of the headline that is on now (as at first). The others: by the room of the largest headline, always the same,
  // so nothing moves but with the dial itself (round 91: the ramp "wiggled")
  const hh = steady ? maxH : hNow, mm = steady ? (pillsOn ? 0 : maxMore) : more, nk = steady ? 1 : nearK;
  const up = drop === 'flat' ? 0 : Math.max(8, lerp(24, hh / 2 + 24 + nb - along(1), nk)), down = drop === 'flat' ? mm : Math.max(8, lerp(24, hh / 2 + mm + (mm ? 30 : 24) + nb - along(1), nk));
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
function wheel(pos) { wheelOn = true; const rowH = num.ngap, Rw = num.nbend, inw = lay.navdir === 'in' ? -1 : 1; navOl.style.translate = `0 ${(((N - 1) / 2 - pos) * rowH).toFixed(1)}px`;
  navLi.forEach((li, k) => { const d = k - pos, a = Math.abs(d), y = Math.min(a * rowH, Rw * 0.96), x = Rw - Math.sqrt(Rw * Rw - y * y), ang = Math.asin(clamp(d * rowH / Rw, -0.96, 0.96)) * 57.2958, s = li.style; s.transform = `translateX(${(-x * inw).toFixed(1)}px) rotate(${(ang * inw).toFixed(2)}deg)`; s.opacity = (1 - smooth((a * rowH - Rw * 0.42) / (Rw * 0.5))).toFixed(3); }); }
// ── the pills' row going with the page (pmove): the pill that is on stays at the window's middle (scroll), the others bending away
// from it as on a wheel (wheel); and the others fainter with the distance (pfade)
let pillsOn2 = false, pty = 0;
function pillsAt(pos, dt) { const mv = lay.pmove, ramp = lay.pfade === 'ramp' || mv !== 'still'; if (mv === 'still' && !ramp) { if (pillsOn2) unstyle(); return; } pillsOn2 = true;
  if (mv !== 'still') { const j = clamp(Math.floor(pos), 0, N - 2), c = (k) => pills[k].offsetTop + pills[k].offsetHeight / 2, want = pol.offsetHeight / 2 - lerp(c(j), c(j + 1), smooth(pos - j)); pty += (want - pty) * (still ? 1 : 1 - Math.exp(-dt * 10)); pol.style.translate = `0 ${pty.toFixed(1)}px`; } else pol.style.translate = '';
  pills.forEach((li, k) => { const a = Math.abs(k - pos), s = li.style; s.opacity = Math.max(mv === 'still' ? 0.16 : 0, 1 - (mv === 'still' ? 0.2 : 0.27) * Math.max(0, a - 0.5)).toFixed(3);
    if (mv === 'wheel') { const y = Math.min(a * 56, 420), x = 440 - Math.sqrt(440 * 440 - y * y); s.transform = `translateX(${(lay.pat === 'left' ? x : -x).toFixed(1)}px)`; } else s.transform = ''; }); }
function unstyle() { wheelOn = pillsOn2 = false; pty = 0; navOl.style.translate = pol.style.translate = ''; [...navLi, ...pills].forEach((li) => { li.style.transform = li.style.opacity = ''; }); }

const air = field(), box = boxWay($('#one-box'), CH, { project: (x, y, z) => h.phone.project(x, y, z) });
// in the kernel's box: the proof's two rules (as the scanner shows them on the battery's can), written by hand, stroke by stroke.
// (round 97) As chalk on a board: quicker, rougher, the line broken by the board's grain. The page draws it (eqDraw), by the time the
// stage has been on and by how far the scroll is into it, whichever is further: who scrolls on quickly still sees it written
const eqPaths = []; let eqTotal = 1, eqNow = '';
// (round 98) three ways of writing them (the setting "eq"): chalk, broad and full · scratch, a hard piece of chalk drawn fast, its line
// doubled and streaked · dust, the chalk's side, wide and soft. In each the letters are a hand's: no stroke where the drawing has it
const EQ = [['M12 10C11 24 13 39 11 54', 0], ['M41 17C29 14 22 30 25 43C28 55 43 54 47 40C51 27 45 15 37 17', 60], ['M60 10C61 26 59 41 61 54', 60], ['M101 21L80 33L102 44', 90], ['M80 54L102 53', 30], ['M119 23L128 14C127 28 128 42 127 54', 90],
  ['M176 54L190 15L204 54', 260], ['M181 41L199 40', 30], ['M179 6L203 5', 40], ['M222 54C220 8 254 8 252 54', 90], ['M271 54C272 40 270 28 271 15', 90], ['M271 16C294 11 295 35 272 34', 25], ['M305 29L325 28', 90], ['M305 41L325 40', 30], ['M353 20C340 19 336 48 351 50C366 51 368 22 352 20', 90], ['M367 11L338 59', 30]];
const EQLEN = [44, 96, 44, 49, 22, 52, 84, 18, 24, 104, 39, 52, 20, 20, 92, 56];
const EQV = { chalk: { w: [4.6, 6.4], jit: 2.3, disp: 3.4, f: '0.9', grain: [-2.3, 2.0], gf: '1.5', dbl: 0, blur: 0, seed: 11 }, scratch: { w: [2.9, 4.1], jit: 3.3, disp: 5.2, f: '1.3', grain: [-2.9, 2.5], gf: '1.6 0.22', dbl: 1, blur: 0, seed: 29 }, dust: { w: [7, 9.6], jit: 2.7, disp: 4.4, f: '0.7', grain: [-1.9, 1.72], gf: '1.05', dbl: 0, blur: 0.55, seed: 47 } };
const eqBuild = (name) => { eqNow = name; const V = EQV[name] || EQV.chalk, ki = CH.findIndex((x) => x.id === 'kernel'), host = $(`.bx-say[data-i="${ki}"]`); if (!host) return; const old = $('.bx-eq', host); if (old) old.remove(); eqPaths.length = 0;
  let sd = V.seed; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, shake = (d) => d.replace(/-?\d+(\.\d+)?/g, (n) => (+n + (rnd() - 0.5) * 2 * V.jit).toFixed(1));
  let at = 0; const AT = [], paths = EQ.map(([d, wait], q) => { at += wait; const dur = Math.round(70 + EQLEN[q] * 2.6), dd = shake(d), w = V.w[0] + (V.w[1] - V.w[0]) * rnd(); AT.push([at, dur]); at += dur; return `<path d="${dd}" pathLength="1" stroke-width="${w.toFixed(2)}"/>` + (V.dbl ? `<path d="${shake(d)}" pathLength="1" stroke-width="${(w * 0.6).toFixed(2)}" transform="translate(1.6 1.1)" opacity="0.7"/>` : ''); }).join(''); eqTotal = at;
  host.firstElementChild.insertAdjacentHTML('afterend', `<svg class="bx-eq" viewBox="0 0 384 64" role="img" aria-label="|O| ≤ 1 and A ∩ P = ∅"><defs><filter id="bx-ink" x="-6%" y="-30%" width="112%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="${V.f}" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${V.disp}" xChannelSelector="R" yChannelSelector="G" result="d"/>${V.blur ? `<feGaussianBlur in="d" stdDeviation="${V.blur}" result="d"/>` : ''}<feTurbulence type="fractalNoise" baseFrequency="${V.gf}" numOctaves="1" seed="3" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${V.grain[0]} ${V.grain[1]}" result="grain"/><feComposite in="d" in2="grain" operator="in"/></filter></defs><g filter="url(#bx-ink)" fill="none" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`);
  const per = V.dbl ? 2 : 1; $$('.bx-eq path', host).forEach((el, q) => { const a = AT[Math.floor(q / per)]; eqPaths.push([el, a[0] + (q % per) * 18, a[1], '']); }); };
const eqDraw = (ms) => { for (const e of eqPaths) { const v = (1.1 * (1 - clamp((ms - e[1]) / e[2]))).toFixed(3); if (v !== e[3]) { e[3] = v; e[0].style.strokeDashoffset = v; } } };
// (round 96) in the order's box: what you get, row by row (the order's own words)
{ const oi = CH.findIndex((x) => x.id === 'order'), host = $(`.bx-say[data-i="${oi}"]`); if (host) { const ul = document.createElement('ul'); ul.className = 'bx-get'; ul.innerHTML = ORDER.has.map(([a, b], q) => `<li style="--i:${q}"><b>${a}</b><span>${b}</span></li>`).join(''); (host.querySelector('.key') || host.lastElementChild).before(ul); host.dataset.get = '1'; } }
const feedLis = [];
// (a probe for finding a stray thing on the page: with ?probe=1, whatever lies under the pointer and paints is named in a corner)
if (new URLSearchParams(location.search).get('probe') === '1') { const out = document.createElement('pre'); out.style.cssText = 'position:fixed;z-index:99999;left:8px;top:8px;max-width:70vw;margin:0;padding:8px 10px;background:#000;color:#0f0;font:11px/1.35 ui-monospace,Menlo,monospace;white-space:pre-wrap;pointer-events:none'; document.body.append(out);
  addEventListener('mousemove', (e) => { const hits = []; for (const el of document.querySelectorAll('body *')) { if (el === out) continue; const b = el.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom || b.width < 4 || b.height < 4 || b.width > innerWidth * 0.95) continue; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const paints = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none' || cs.backdropFilter !== 'none' || cs.filter !== 'none' || cs.boxShadow !== 'none' || cs.borderTopWidth !== '0px'; if (!paints) continue;
      hits.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${String(el.className).replace(/\s+/g, '.').slice(0, 44)}  ${Math.round(b.width)}x${Math.round(b.height)}  op ${(+cs.opacity).toFixed(2)}  bg ${cs.backgroundColor}  ${cs.backdropFilter !== 'none' ? 'backdrop ' + cs.backdropFilter : ''} ${cs.filter !== 'none' ? 'filter ' + cs.filter : ''}  < ${el.parentElement ? String(el.parentElement.className).slice(0, 30) + (el.parentElement.dataset.i ? '#' + el.parentElement.dataset.i : '') : ''}`); }
    out.textContent = hits.slice(-12).join('\n') || '(nothing that paints here)'; }); }
// (dev only, round 104, the owner: "the default preset to be navy large 2") the first time this page finds a kept preset of that name and the project
// has no default yet, the preset is written as the project's default (src/one.default.json), once
if (import.meta.env && import.meta.env.DEV && !(DEF0 && DEF0.lay && Object.keys(DEF0.lay).length)) { try { const P0 = JSON.parse(localStorage.getItem('violet-one-presets') || '{}'), S = P0['navy large 2']; if (S && S.lay) fetch('/__default', { method: 'POST', body: JSON.stringify({ lay: S.lay, num: S.num || {}, ink: S.ink || '', hi: '' }) }).catch(() => {}); } catch { /* nothing kept */ } }
layoutKeys(document);
onLook((L) => { const d = document.documentElement.dataset, spec = groundSpec(L.layouts); if ((L.layouts.story || 'new') !== STORY && !new URLSearchParams(location.search).get('story')) { location.reload(); return; } lay = L.layouts; way = lay.way || 'left'; d.type = lay.type;
  for (const k of ['way', 'ink', 'ground', 'intro', 'hold', 'arcat', 'arcdir', 'arcset', 'arcline', 'arcshow', 'arcdrop', 'arctext', 'runat', 'runset', 'runfx', 'runpast', 'runpic', 'pat', 'pfont', 'plook', 'ptext', 'pmove', 'pfade', 'lnav', 'tin', 'tweight', 'bigtext', 'bigcase', 'bigstart', 'navdir', 'boxdot', 'boxfeed', 'boxfit', 'xbody', 'navline', 'boxmark', 'boxline', 'boxlook', 'boxin', 'boxcur', 'boxtext', 'boxat']) d[k] = lay[k];
  document.documentElement.style.setProperty('--pf', FACES[lay.pfont] || 'inherit'); groundOf(spec); document.documentElement.style.setProperty('--hi', hiOf(L)); inkNow = spec.mode ? spec.mode.v.ink : (L.v && L.v.ink) || '#ffffff';
  { const b = document.body.style; if (spec.mode && L.mono) { b.setProperty('--accent', spec.mode.v.ink); b.setProperty('--on-accent', spec.mode.dark ? '#050505' : '#ffffff'); } else { b.removeProperty('--accent'); b.removeProperty('--on-accent'); } } { const fk = RD[lay.rdlook] || [num.rdf, num.rdk]; d.gover = spec.over ? '1' : '0'; air.set({ on: spec.kind === 'field' || !!spec.over, mode: spec.over || spec.field, tone: spec.over ? { base: '#808080', ink: '#ffffff', light: 0 } : spec.tone, grain: lay.fgrain, tex: spec.tex || null, blur: num.gblur, dim: num.gdim, plain: !!spec.plain, rd: { feed: fk[0], kill: fk[1], zoom: num.rdz } }); } box.reset(); unstyle(); requestAnimationFrame(drawBlocks); runAt = ''; measure(); });

// ── the handset. stand: where it stands for a way: x; how near at most; how much of the stage's up and down it takes; its height; how
// much nearer than the stage says
const stand = () => (way === 'box' ? [0, 2.0, 1] : way === 'arc' ? [ARCX[lay.arcat] ?? ARCX.centre, lay.arcat === 'centre' ? 1.3 : 1.5, 0.6] : way === 'run' ? (lay.runat === 'centre' ? [0, 0.7, 0.15, 3.7] : [7.3, 1.7, 1, 0, 1.1]) : way === 'big' ? [6.6, 1.4, 1] : way === 'pills' ? [lay.pat === 'left' ? 3.6 : -3.4, 1.6, 1] : [2.8, 1.45, 1]);
// the pose for a place of the page: it rests a little at a stage, then goes to the next (the middle seven tenths of the way between two)
function camAt(pos) { const tab = CAMS[lay.cam] || CAMS.orbit, i = clamp(Math.floor(pos), 0, N - 2), t = ease5((pos - i - 0.14) / 0.72), out = {}; for (const p in DEF) out[p] = lerp(tab[i][p], tab[i + 1][p], t);
  // seen through (xray): in the turns the handset is seen through most where it turns most, half way between two stages; its screen stays
  // whole (but for security, where the chip under it is shown)
  const x = lay.xray, f = pos - i, turn = Math.abs(tab[i + 1].ry - tab[i].ry) + Math.abs(tab[i + 1].rx - tab[i].rx) + Math.abs(tab[i + 1].s - tab[i].s) * 0.6;
  out.see = x === 'all' || x === 'body' ? 1 : x === 'turns' ? Math.sin(Math.PI * clamp((f - 0.08) / 0.84)) ** 2 * clamp(turn / 0.4, 0.5, 1) : x === 'some' && pos < 1 ? 1 - smooth(pos / 0.9) : 0;
  out.solid = x === 'all' ? 0 : 1 - smooth(clamp(1 - (pos < MATHI ? MATHI - pos : pos > SECL ? pos - SECL : 0) / 0.85)); return out; }
// the side key, pressed twice before the agent listens (the run's clock: 1.35 and 1.85; the handset goes back to its place from 2.6)
// (round 122, the owner: "it shouldn't just bounce around in y position, flat, with no reason to") up and down only when it must: what is spoken of
// used to be brought to the window's middle exactly, so the handset went up or down for every part. Now it stays where it is while the part lies
// within a band round the middle (the slider, in the handset's own units), and beyond that goes only as far as brings the part to the band's edge.
// A soft band (tanh): no step where it begins
const yNeed = (v) => { const b = lay.ymove === 'centre' ? 0 : num.yb; return b > 0.05 ? v - b * Math.tanh(v / b) : v; };
const camOff = [0, 0], ease5 = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };   // (ease5: from stage to stage, softer at both ends than the cubic)
const dip = (t, a) => { const u = Math.sin(clamp((t - a) / 0.44) * Math.PI); return u * u; }, settle = (x) => { if (x <= 0) return 0; const g = (tau) => 1 - (1 + x / tau) * Math.exp(-x / tau); return 0.7 * g(0.42) + 0.3 * g(1.3); };
// (round 89) A browser can refuse the handset its 3D picture (its graphics process has failed, or too many pages hold one: Chrome then
// gives none to this address until it is started again). The page must not stop there, as it did (the words lay in a heap at the head of
// the window): without the handset the words, the stages and the settings still work, and a line says what is wrong and what helps.
const note = (lost) => { let el = $('#one-nogl'); if (!el) { el = document.createElement('p'); el.id = 'one-nogl'; el.className = 'one-nogl'; el.innerHTML = '<span></span><button type="button">reload</button>'; el.lastChild.addEventListener('click', () => location.reload()); document.body.append(el); }
  el.firstChild.textContent = lost ? 'The browser took the phone’s 3D picture away from this tab (too many open tabs draw one). Close other tabs of this site, then reload.' : 'This browser gives the page no 3D picture right now, so the phone cannot be drawn. Quit and reopen the browser (or use its Relaunch key), then reload.'; };
let h;
try { h = handset($('#stage'), { fix, maxPixels: (() => { const q = parseFloat(new URLSearchParams(location.search).get('px')); return (Number.isFinite(q) ? q : 4.4) * 1e6; })(), antialias: new URLSearchParams(location.search).get('aa') === '1' });   /* (round 100, measured at 1728 × 1000: what cost the frames was the edges' smoothing at full density, 20 to 33 ms; without it 4.4 million points take 8.4 ms and the screen's letters are sharp again. 2.3 million with smoothing was smooth and soft. ?px=…&aa=1 to compare) */ const cv = $('#stage'); cv.addEventListener('webglcontextlost', () => note(true)); cv.addEventListener('webglcontextrestored', () => location.reload()); }
catch (e) { console.error(e); note(false); h = { phone: { project: () => ({ x: -999, y: -999 }), press() {} }, pose: {}, t: 0, onFrame: null }; let was = 0; frame((time) => { const dt = Math.min(0.1, was ? time - was : 0.016); was = time; if (h.onFrame) h.onFrame(time, dt); }); }
const ptsEl = document.createElement('div'); ptsEl.className = 'one-pts'; ptsEl.setAttribute('aria-hidden', 'true'); ptsEl.innerHTML = '<span><b>0</b><small>pt</small></span>' + '<i></i>'.repeat(BOARD_T.n * 3);   /* (a square and two of its trail) */ document.body.append(ptsEl); const ptsNum = ptsEl.querySelector('b'), ptsDots = [...ptsEl.querySelectorAll('i')];
// (round 106) the navigation line (wide windows only)
const lineEl = document.createElement('nav'); lineEl.className = 'one-line'; lineEl.dataset.at = 'bottom'; document.body.append(lineEl); const line = navLine(lineEl, { names: CH.map((x) => x.nav), sections: secs, still });
let lineT = 0;
const partsEl = document.createElement('div'), partEls = [], partBuf = []; partsEl.className = 'one-parts'; partsEl.setAttribute('aria-hidden', 'true'); document.body.append(partsEl); let partsOn = false;
// (round 96) the back: the ready-made designs stand open in the stage's words; a press has that one lasered into the back, from the top down
const backsEl = document.createElement('div'); backsEl.className = 'one-backs'; const BI = CH.findIndex((x) => x.id === 'back'); let laserT = 0, backsDrawn = false;
{ const n = Math.min(8, BACKS.length); for (let k = 0; k < n; k++) { const b = document.createElement('button'); b.type = 'button'; b.dataset.back = k; b.setAttribute('aria-label', BACKS[k].name || `Back design ${k + 1}`); b.title = BACKS[k].name || ''; backsEl.append(b); }
  document.addEventListener('click', (e) => { const b = e.target.closest('.one-backs button'); if (b && h.phone.setDesign) { h.phone.setDesign(+b.dataset.back, { user: true }); laserT = 0.0001; } }); }
const backsPlace = () => { const host = way === 'box' ? $(`.bx-say[data-i="${BI}"]`) : says[BI]; if (!host || backsEl.parentElement === host) return; host.append(backsEl);
  if (!backsDrawn) { backsDrawn = true; [...backsEl.children].forEach((b, k) => { try { const src = drawDesign(BACKS[k]), cv = document.createElement('canvas'); cv.width = 96; cv.height = 218; cv.getContext('2d').drawImage(src, 0, 0, 96, 218); b.style.backgroundImage = `url(${cv.toDataURL('image/png')})`; } catch { /* a design that cannot be drawn keeps an empty key */ } }); }
  box.resize(); arcAt = ''; requestAnimationFrame(measure); };
const heroEl = document.createElement('div'); heroEl.className = 'one-hero'; heroEl.setAttribute('aria-hidden', 'true'); heroEl.textContent = 'Built different'; document.body.append(heroEl);
// (round 97) presses on the screen that the page shows with its own finger, as glass: the stage, the part, the moment
const TAPS = [['share', 'addkey', 34.82], ['rank', 'bstart', 60 + BOARD_T.press], ['missions', 'row', 49.3]]; let tapGlass = false;
const tapEl = document.createElement('div'); tapEl.className = 'agent-tap one-tap'; tapEl.setAttribute('aria-hidden', 'true'); tapEl.innerHTML = '<i></i><i></i><b></b>'; document.body.append(tapEl);
let on = -1, clock = 0, arcPos = 0, arcVel = 0, kick = 0, kickV = 0, ptsWas = '', markOn = -1, mcx = 0, mcy = 0, kernelW = 0, eqT = 0, negAt = 0, markDy = 0, markZ = 1, show = -1, showV = 0, camI = -1, camT = 9, camWas = null, hurry = false, onT = 0; const mS = [0, 0, 0, 1], mV = [0, 0, 0, 0], KI = CH.findIndex((x) => x.id === 'kernel'); let backsOn = -1, boardHit = false; const MSI = CH.findIndex((x) => x.id === 'missions' && x.t[1] > 40), RI = CH.findIndex((x) => x.board), PI2 = CH.findIndex((x) => x.pts); const HOLD = parseFloat(new URLSearchParams(location.search).get('clock'));
let slowT = 0, slowN = 0, slowSum = 0, slowRuns = 0;
h.onFrame = (time, dt) => {
  // (round 99) if frames still come late (under about 50 a second over two seconds), the handset is drawn a step coarser, once at a time
  if (dt < 0.2 && h.ease && time > 6) { slowT += dt; slowN++; slowSum += dt; if (slowT > 2) { slowRuns = slowSum / slowN > 0.0195 ? slowRuns + 1 : 0; if (slowRuns >= 3) { h.ease(); slowRuns = 0; } slowT = slowN = slowSum = 0; } }   /* (three slow spells of two seconds in a row, and not while the page is still coming) */
  const W = innerWidth, H = innerHeight, narrow = W < 821, runWay = way === 'run';
  // the page's place with every step between (0 … N-1): the stage that lies over the window's head, and how far the window is into it.
  // (The running text is read lower: there it is the stage under the reading line)
  let i = 0, pos = 0;
  if (runWay) { const mid = H * (lay.runat === 'centre' && !narrow ? 0.86 : 0.5); let top = 0, hh = H; for (let k = 0; k < secs.length; k++) { const r = secs[k].getBoundingClientRect(); if (r.top <= mid) { i = k; top = r.top; hh = r.height; } } pos = clamp(i + (mid - top) / Math.max(1, hh) - 0.5, 0, N - 1); }
  else { let k0 = 0, top = 0, hh = H; for (let k = 0; k < secs.length; k++) { const r = secs[k].getBoundingClientRect(); if (r.top <= 1) { k0 = k; top = r.top; hh = r.height; } } pos = clamp(k0 - top / Math.max(1, hh), 0, N - 1); i = Math.round(pos); }
  // (round 99) the show's own place. It goes with the page, softly, but does not leave a stage before what must be seen of it has been
  // (its "need", or its end): the stage then plays on, a little faster, and the view moves on when that is done. Far ahead (a leap
  // through the page) it goes along at once. The scroll moves the show; it never drives a stage's clock (that made it race)
  if (!runWay) { const cq = on >= 0 ? CH[on] : null, open = !cq || cq.t[1] === cq.t[0] || clock >= (cq.need ?? cq.t[1]) - 0.001, mode = lay.stay || 'soft', free = mode === 'off' || line.scrubbing || show < 0 || still || Number.isFinite(HOLD) || Math.abs(pos - show) > 2.4, past = mode === 'soft' && pos > on + 1.35;   /* (round 105, the owner: harder to skip. Soft: held, and let go only once the page is a third into the stage after the next one's start) */   /* (round 100: by default the show is where the page is, as before; waiting for a stage is the setting "wait") */
    hurry = mode !== 'off' && !open && pos > on + 0.2; if (free) { show = pos; showV = 0; } else { const lim = open || past || pos < show ? pos : Math.min(pos, Math.max(show, on + 0.13)), d = lim - show, vmax = Math.abs(d) > 1.6 ? 1.8 : 0.85, want = clamp(d * 9, -vmax, vmax); showV += (want - showV) * (1 - Math.exp(-dt * 7)); const stp = showV * dt; show += Math.abs(stp) > Math.abs(d) ? d : stp; if (Math.abs(lim - show) < 0.0004) { show = lim; showV = 0; } }   /* (round 116, measured: let go of a held stage, the show ran after the page at 3 stages a second and the handset with it at 74 units a second. Now at 0.85 at most, taken up and let down softly; far behind, 1.8) */
    pos = show; i = Math.round(pos); }
  const c = CH[i], len = c.t[1] - c.t[0], mk = c.marks ? c.marks.filter((m) => clock >= m[0]).pop() : null;
  onT += dt; if (i !== on) { on = i; onT = 0; clock = c.t[0]; [links, says, pills].forEach((list) => list.forEach((x, k) => x.classList.toggle('on', k === i))); document.documentElement.dataset.ch = c.id; }
  // the handset plays the stage once it is there (a long one a little faster), then waits at its end
  if (len > 0 && clock < c.t[1] && (still || onT > 0.55 || pos > i - (c.side ? 0.3 : 0.42))) clock = Math.min(   /* (round 103: a stage that is on plays after half a second wherever the page has stopped; it waited for the page to come nearer, and stood still if it did not) */ c.t[1], clock + (still ? len : dt * (hurry ? 1.6 : 1) * (c.slows ? (c.slows.filter((x) => clock >= x[0]).pop() || [0, 1])[1] : c.slow || 1) * (len / clamp(len, 2.4, 7))   /* (slows, round 103: a stage may run slower from a moment on: [[clock, how fast], …]) */));
  if (Number.isFinite(HOLD)) clock = HOLD;   // (a link with ?clock=35 holds the run at that moment: for looking at one touch)
  // a mission that is started: the agent again, with the mission's request on it (the run's own agent screen, at its moments 5.25 … 8.3)
  // (round 96: and that agent stays on the screen through security, until the back)
  { const own = c.id === 'missions' && clock > 50.2, tail = own || ((MSI >= 0 ? i > MSI : i >= MATHI) && i < N - 1); h.t = own ? lerp(7.5, 7.58, clamp((clock - 50.2) / 4.4)) : tail ? (MSI >= 0 ? 8.3 : 23.6) : c.board ? (clock - c.t[0] < 1.2 ? 40.6 : 48.2) : c.hold ? Math.min(clock, c.hold) : clock;   /* (round 97: the mission's words are there at once; under the leaderboard as it goes, the missions already; a stage may hold the screen while its own clock runs on) */   /* (under the leaderboard: the Store as the points left it) */ if (h.play && h.play.S && h.play.S.R) { h.play.S.mission = c.mission ?? null; h.play.S.R.wish = tail && MSI >= 0 ? 'Build a camera app' : null; h.play.S.board = c.board ? Math.max(0, clock - c.t[0]) : null; } }
  const tb = on === RI ? clock - CH[RI].t[0] : -1;   // (the leaderboard's own seconds)
  if (way === 'box' && lay.eq !== eqNow) eqBuild(lay.eq);
  if (eqPaths.length && way === 'box') { eqT = on === KI ? eqT + dt : 0; eqDraw(still ? 1e6 : Math.abs(pos - KI) < 1 ? Math.max(eqT * 1000 - 500, eqTotal * clamp((pos - KI + 0.28) / 0.5)) : 0); }
  setScreenNeg(!!h.phone.screenNeg);
  if (on === BI) { backsPlace(); const d = h.phone.design; if (d !== backsOn) { backsOn = d; [...backsEl.children].forEach((x, k) => x.classList.toggle('on', k === d)); } }
  // the dial (arcmove): with the page, every step of the scroll a step of the dial · or one by one (as at first, round 90): the dial goes
  // to the stage that is on by itself, softly begun and softly ended, whatever the scroll does in between (so nothing of the page's own
  // coming to rest is seen in it)
  if (way === 'arc' && !narrow) { const to = Math.round(pos); if (lay.arcmove === 'with page' || still) { arcPos = pos; arcVel = 0; } else { const w = 10.5, n = Math.max(1, Math.ceil(dt / 0.012)), d2 = Math.min(dt, 0.1) / n; for (let q = 0; q < n; q++) { arcVel += (w * w * (to - arcPos) - 2 * w * arcVel) * d2; arcPos += arcVel * d2; } if (Math.abs(to - arcPos) < 0.0006 && Math.abs(arcVel) < 0.002) { arcPos = to; arcVel = 0; } } arc(arcPos); } else if (runWay) run(i);
  if ((way === 'left' || way === 'big') && lay.lnav === 'wheel' && !narrow) wheel(pos); else if (wheelOn) unstyle();
  if (way === 'pills' && !narrow) pillsAt(pos, dt); else if (pillsOn2) unstyle();
  const C = camAt(pos), [xs, nearMax, yk, y0 = 0, zoom0 = 1] = stand(), zoom = zoom0 * (narrow ? 1 : markZ), x0 = xs + (narrow ? 0 : num.px), sway = still ? 0 : 0.008 * Math.sin(time * 0.6),   /* (round 95: it swayed four times as much, always; the screen's letters shimmered with it) */ s = Math.min(C.s * zoom, nearMax * (/macro/.test(lay.cam) ? 1.3 : 1));
  // (round 95) the view goes to what the mark is on: on a stage with several marks the part in the middle of the view is the one marked now
  // Between two stages it goes from the last thing marked in the one to the first thing marked in the other (round 96: it went to the
  // next stage's own part first and came back, which was seen as the handset going up, down and up again)
  { const tab = CAMS[lay.cam] || CAMS.orbit, jj = clamp(Math.floor(pos), 0, N - 2), tt = ease5((pos - jj - 0.14) / 0.72), opt = (m) => (m && typeof m[3] === 'object' ? m[3] : m && m[3] === 0 ? { f: 0 } : {});
    const fo = (q) => { const cq = CH[q], m = cq.marks ? (q === i ? mk : q < i ? cq.marks[cq.marks.length - 1] : cq.marks[0]) : null, pp = m && opt(m).f !== 0 && m[1] !== 'screen' && m[1] !== 'all' ? PARTS[m[1]] : null; return pp ? [(pp[0] + pp[2]) / 2, (pp[1] + pp[3]) / 2] : [tab[q].cx, tab[q].cy]; };
    // (round 97) on a spring that does not overshoot (it went at once and stopped short): the part in the middle, and what a mark asks
    // besides: dy the handset higher, z it smaller or larger
    const cur = fo(i), o = opt(mk), to = [cur[0], cur[1], o.dy || 0, o.z || 1]; if (markOn !== i) { markOn = i; mS[0] = to[0]; mS[1] = to[1]; mV[0] = mV[1] = 0; }
    { const w = 2.6, hh = Math.min(dt, 0.05), n = Math.max(1, Math.ceil(hh / 0.008)), hs = hh / n; for (let k = 0; k < 4; k++) { if (still) { mS[k] = to[k]; mV[k] = 0; continue; } for (let q = 0; q < n; q++) { mV[k] += (w * w * (to[k] - mS[k]) - 2 * w * mV[k]) * hs; mS[k] += mV[k] * hs; } } }
    const a = jj === i ? mS : fo(jj), b = jj + 1 === i ? mS : fo(jj + 1), near = 1 - smooth(clamp((Math.abs(pos - i) - 0.3) / 0.2)); C.cx = lerp(a[0], b[0], tt); C.cy = lerp(a[1], b[1], tt);
    // (round 116, measured: 3 units in one frame) half way between two stages the one that counts as "on" changes, and a stage left before its last
    // mark was taken at that mark from then on: the view's middle leapt. What was shown is kept and let go softly
    if (camI !== i) { if (camWas && Math.abs(i - camI) === 1 && !still) { camOff[0] = camWas[0] - C.cx; camOff[1] = camWas[1] - C.cy; camT = 0; } camI = i; }
    camT += dt; if (camT < 1.1) { const ce = 1 - ease5(camT / 1.1); C.cx += camOff[0] * ce; C.cy += camOff[1] * ce; } camWas = [C.cx, C.cy];
    markDy = mS[2] * near + lerp(CH[jj].up || 0, CH[jj + 1].up || 0, tt); markZ = lerp(1, mS[3], near); }
  // in the way "box" the handset stands at the other side of the words' box
  const j = clamp(Math.floor(pos), 0, N - 2), side = way === 'box' && lay.boxat === 'sides' ? lerp(CH[j].say[0] < 0.5 ? 2.3 : -2.3, CH[j + 1].say[0] < 0.5 ? 2.3 : -2.3, smooth(pos - j)) : way === 'box' && lay.boxat === 'log' ? 3.2 : 0;
  let P = narrow ? { ...C, x: 0, y: (runWay ? 5.2 : 2.8) + C.y * (runWay ? 0.2 : 0.5), s: Math.min(runWay ? 0.58 : 0.95, C.s * (runWay ? 0.5 : 0.68)), ry: C.ry + sway }
    : { ...C, x: x0 + side + C.xo - C.cx * s * 0.7 * C.foc, y: y0 + C.y * yk * (1 - C.foc) - yNeed(C.cy * s * C.foc) * (y0 ? 0.15 : 1), s, ry: C.ry + sway };
  if (!narrow) P.y += markDy;   // (a stage or a mark may ask for the handset a little higher)
  // "big" from behind (round 91): the page opens with the words large behind the handset, which stands in the middle; with the first
  // scroll it goes to its place at the right and the words of the stages come at the left
  // (with the handset put together at the start, what follows the start begins after it: p0)
  const asm = (lay.intro === 'assemble' || lay.intro === 'gather') && !narrow, p0 = asm && pos < 1 ? clamp((pos - 0.7) / 0.3) : pos;
  { const hk = way === 'big' && lay.bigstart === 'behind' && !narrow ? 1 - smooth(clamp(p0 / 0.62)) : 0; if (hk > 0.001) { P.x = lerp(P.x, num.px, hk); P.s = lerp(P.s, 1.02, hk); P.y = lerp(P.y, 0, hk); } const o = hk.toFixed(3); if (heroEl.dataset.o !== o) { heroEl.dataset.o = o; heroEl.style.opacity = o; heroEl.style.visibility = hk > 0.004 ? 'visible' : 'hidden'; heroEl.style.transform = `scale(${(1 + 0.08 * (1 - hk)).toFixed(4)})`; } }
  // at the start, taken apart (intro: assemble): the handset's layers stand apart and come together with the first scroll
  // (round 92) put together: the page opens on the handset's shell alone, seen through; with the scroll its parts come into it one after the
  // other (the first stage is three times as long for it); then it closes and the page goes on
  let apart = 0, turnOut = 0;
  if (asm && pos < 0.92) { const a = 1 - smooth(clamp(pos / 0.66)), sc = 1 - smooth(clamp((pos - 0.66) / 0.24)), go = smooth(clamp(pos / 0.72)); apart = a; P.scan = Math.max(P.scan || 0, sc); C.solid *= 1 - sc;
    // near, and going round it while its parts come in: from one of its sides to the other
    // (gather, round 95: from farther off, the whole cloud of parts in the window; the view comes nearer and goes farther round as they come in)
    const gth = lay.intro === 'gather'; P.s = lerp(P.s, gth ? lerp(0.74, 1.3, go) : 1.5, sc); P.ry = lerp(P.ry, gth ? lerp(-1.45, 0.7, go) : lerp(-1.0, 0.9, go), sc); P.rx = lerp(P.rx, gth ? lerp(0.26, 0.08, go) : 0.14, sc); P.rz = lerp(P.rz, 0, sc); P.x = lerp(P.x, way === 'left' || way === 'big' ? x0 * 0.6 : x0 + side, sc); P.y = lerp(P.y, y0, sc); }
  // security: the layer picked out in the handset (the kernel, Sentinel, the Shield), the Shield's picture, and the handset whole or apart
  { const sa = CH[j].sel || 0, sb = CH[j + 1].sel || 0, t = smooth(clamp((pos - j - 0.14) / 0.72)); h.phone.sel = sa || sb ? [sa || -9, sb || -9, t, lerp(sa ? 1 : 0, sb ? 1 : 0, t)] : null;   /* (-9: no layer; a stage without one lights none of its neighbour's) */ h.phone.chip = lerp(CH[j].chip ? 1 : 0, CH[j + 1].chip ? 1 : 0, t);
    const sw = SHI < 0 ? 0 : 1 - smooth(clamp(Math.abs(pos - SHI) / 0.55)); h.phone.bandT = lerp(0.42, 2.1, sw); if (lay.shield === 'alert') P.alert = sw > 0.5 ? 1 : 0; P.pal = sw > 0.5 ? (lay.shield === 'thermal' ? 1 : lay.shield === 'spectrum' ? 2 : 0) : 0;
    // (round 96) apart: from the claim on, its parts straight out in their order, the handset seen from its side so the whole row is in
    // the window; then near the kernel, whose part stays in the handset; then the processor (Sentinel); and in the turn to the
    // Shield, not before it, the parts come back in. SECV, a stage: turn, tilt, how near, how much the chip is in the middle, how far aside
    h.phone.apartKeep = pos > MATHI - 1.2; h.phone.apartDepth = pos > MATHI - 1.2 && pos < SECL + 0.5 ? 9.6 : 7.5;
    if (lay.secview === 'apart' && !narrow) { const q = pos - MATHI, tabS = CAMS[lay.cam] || CAMS.orbit, bk = tabS[SECL + 1], SECV = SHI >= 0 ? [[1.84, 0.16, 0.94, 0, 0.3], [2.08, 0.1, 1.5, 1, 0.45], [1.84, 0.17, 1.2, 0.7, 0.4], [-0.96, 0.06, 1.0, 0, 0], [bk.ry, bk.rx, Math.min(bk.s, nearMax), 0, 0, bk.rz, bk.y * yk]] : [[1.84, 0.16, 0.94, 0, 0.3], [2.08, 0.1, 1.5, 1, 0.45], [-0.96, 0.06, 1.05, 0.4, 0.2], [bk.ry, bk.rx, Math.min(bk.s, nearMax), 0, 0, bk.rz, bk.y * yk]], LASTQ = SECV.length - 2;   /* (round 123: the new story's security is the claim, the kernel and the proof; the turn to the proof is the one that closes) */   /* (round 102, the owner: one turn too many. Taken apart it is seen from its other side; from Sentinel it turns once, through its front, about 160 degrees, closing as it goes, and stands for the Shield with its front still seen; it goes on the same way, is seen on edge a little later, and there, where it is thinnest, the scan gives way to the handset itself; then its back) */
      apart = Math.max(apart, smooth(clamp((q + 0.62) / 0.5)) * (1 - smooth(clamp((q - (LASTQ - 1 + 0.2)) / 0.5))));
      if (q > -1 && q < LASTQ + 1) { const jq = Math.floor(q), tq = smooth(clamp((q - jq - 0.14) / 0.72)), far = way === 'box' ? side * 1.1 : 0, at = (S) => (S ? { ry: S[0], rx: S[1], rz: S[5] || 0, s: S[2], x: x0 + side + far * S[4] - S[3] * SOC.x * Math.cos(S[0]) * S[2], y: y0 + (S[6] || 0) - S[3] * SOC.y * S[2] * 0.92 } : P), A = at(SECV[jq]), B2 = at(SECV[jq + 1]);
        for (const k2 of ['ry', 'rx', 'rz', 's', 'x', 'y']) P[k2] = lerp(A[k2], B2[k2], tq);
        // on edge: where the turn from the Shield to the back passes a quarter turn, the scan goes and the handset itself comes; the Shield's sheet and colours last until then
        if (jq === LASTQ) { const e0 = (-Math.PI / 2 - SECV[LASTQ][0]) / (SECV[LASTQ + 1][0] - SECV[LASTQ][0]), edge = e0 > 0.05 && e0 < 0.95 ? e0 : 0.5;   /* (round 123: a last turn that never stands on edge, as from the proof to the order, changes half way) */ C.see = 0; C.solid = 0;   /* (no seeing through in this turn, and no screen in the scan: past the edge it is the handset) */ P.scan = 1 - smooth(clamp((tq - edge + 0.07) / 0.14)); P.band = SHI < 0 ? 0 : 1 - smooth(clamp(tq / Math.max(0.05, edge - 0.05))); if (SHI >= 0 && tq < edge + 0.08) P.pal = lay.shield === 'thermal' ? 1 : lay.shield === 'spectrum' ? 2 : 0; } } } }
  // taken apart: turned so its depth is seen, and a little farther off; in the way "box" every part can have a box of its own
  // the handset answers every part that lands in it or leaves it: a small push it swings back from (more for a large part)
  if (!h.phone.onSeat && h.phone.partBoxes) h.phone.onSeat = (size, dir) => { kickV += dir * Math.min(2.2, 0.5 + size) * 1.5; };
  { const hh = Math.min(dt, 0.05), n = Math.max(1, Math.ceil(hh / 0.008)), hs = hh / n; for (let q = 0; q < n; q++) { kickV += (-144 * kick - 2 * 0.34 * 12 * kickV) * hs; kick += kickV * hs; } if (Math.abs(kick) > 0.0004) { P.y -= kick * 0.085; P.rx = (P.rx || 0) + kick * 0.013; P.s *= 1 - kick * 0.004; } }
  h.phone.apartStyle = lay.intro === 'gather' && pos < 1 ? 'wide' : ''; if (h.phone.partRect && PARTS.chip) h.phone.partRect(h.phone.partKernel, PARTS.chip);   /* (the kernel's mark is on its part, wherever that is) */
  h.phone.apart = narrow ? 0 : apart; if (turnOut > 0.001 && !narrow) { P.ry = lerp(P.ry, (P.ry < 0 ? -0.84 : 0.84), turnOut); P.rx = lerp(P.rx, 0.16, turnOut * 0.7); P.s *= 1 + 0.05 * turnOut; if (C.foc) { P.x = lerp(P.x, x0 + side, turnOut * 0.55); P.y = lerp(P.y, y0, turnOut * lerp(0.55, 0.16, kernelW)); } }
  { const want = way === 'box' && lay.boxparts === 'on' && apart > 0.02 && !narrow; if (want) { const n = h.phone.partBoxes ? h.phone.partBoxes(partBuf) : 0; while (partEls.length < n) { const el = document.createElement('i'); partsEl.append(el); partEls.push(el); }
      for (let q = 0; q < n; q++) { const [x0b, y0b, x1b, y1b, e] = partBuf[q], st = partEls[q].style; const selN = CH[on].sel || (CH[on].chip ? 4 : 0), mine = selN && (selN === 4 ? q === h.phone.partKernel : (h.phone.partIds[q] || []).includes(selN)); st.opacity = (x1b - x0b > W * 0.24 || y1b - y0b > H * 0.34 ? 0 : smooth(clamp(e * 2)) * (selN ? (mine ? (selN === 4 && lay.boxmark !== 'off' ? 0 : 1) : 0.14) : 0.8)).toFixed(3);   /* (the kernel's part has the mark for a box) */ if (partEls[q].dataset.m !== (mine ? '1' : '')) partEls[q].dataset.m = mine ? '1' : '';   /* (not round the few very large parts: their boxes would cover the rest) */ st.translate = `${(x0b - 3).toFixed(1)}px ${(y0b - 3).toFixed(1)}px`; st.width = `${Math.max(4, x1b - x0b + 6).toFixed(1)}px`; st.height = `${Math.max(4, y1b - y0b + 6).toFixed(1)}px`; } }
    if (want !== partsOn) { partsOn = want; partsEl.style.visibility = want ? 'visible' : 'hidden'; } }
  if (c.id === 'missions' && clock > 50.2 && Math.abs(pos - i) < 0.5) { const tw = smooth(clamp((clock - 50.2) / 0.9)) * (1 - smooth(clamp((Math.abs(pos - i) - 0.3) / 0.2))); P.ry = lerp(P.ry, 0.1, tw); P.rx = lerp(P.rx, 0.02, tw); P.rz = lerp(P.rz, 0, tw); }
  if (laserT > 0) { laserT += dt / 3.2; h.phone.laserStyle = 'burn'; h.phone.laser = Math.min(1, laserT); if (laserT > 1.12 || on !== BI) { laserT = 0; h.phone.laser = null; } }
  if (on === RI) { const hitAt = BOARD_T.scoop + 1.45; if (tb < hitAt) boardHit = false; else if (!boardHit) { boardHit = true; if (!still) kickV += 2.4; } }
  if (runWay && lay.runmove === 'drift' && !narrow) { P.y += 1.3 * Math.sin(pos * 2.1); P.x += 0.5 * Math.cos(pos * 1.3); P.rz += 0.06 * Math.sin(pos * 1.7); }
  // seen through, as the scanner's picture, a line drawing or glass
  let solid = C.solid; P.face = solid;   /* (C.solid: lowered above while the handset is put together or comes out of the machines) */ if (lay.xlook === 'lines') { P.wire = C.see * 0.95; P.edge = C.see; } else if (lay.xlook === 'glass') P.glass = C.see; else P.scan = Math.max(P.scan, C.see);
  // the side key (round 87). The handset turns its edge to the reader as the page comes to this stage, going with the page; there, seen
  // through and drawn faint, the key alone is marked and goes in twice; then the handset turns back to the stage's own place in its own time
  let press = 0, tint = 0, soft = 0, keyN = 0, clearScr = false, keyGlow = 0;
  if (K1 >= 0 && !still) { const app = smooth(clamp(((pos < 1 ? p0 : pos) - (K1 - 0.82)) / 0.66)), leave = 1 - smooth(clamp((pos - K1 - 0.06) / 0.4)), n = app * leave * (on === K1 ? 1 - settle(clock - 2.0) : on < K1 ? 1 : 0);   /* (it turns back from the second press on, so the liquid's flood is seen on its face) */
    if (on === K1) press = Math.max(dip(clock, 1.35), dip(clock, 1.85));
    keyN = n; if (n > 0.001) { const zs = narrow ? 1.3 : num.keyz, ryK = -0.98, kx = 3.75 * Math.cos(ryK) * zs;
      P = { ...P, s: lerp(P.s, zs, n), ry: lerp(P.ry, ryK, n), rx: lerp(P.rx, 0.05, n), rz: lerp(P.rz, 0, n), x: lerp(P.x, (narrow ? 1.2 : x0 + side + (way === 'arc' || way === 'box' ? 0.6 : 2.4)) - kx, n), y: lerp(P.y, y0 - 1.25 * zs * (narrow ? 0.4 : 0.92), n) };
      // seen through until the presses; with the first press the screen is there again (empty: the handset's inside shows through it), the
      // liquid at the key's edge swells with each press, and at the second it comes out of that edge and floods over the whole handset,
      // which is the real one again under it (the first site's own way: wake, lit; src/agent.js draws the liquid when told "clear")
      tint = n; if (lay.xray !== 'off') { const OUT3 = (x) => 1 - (1 - clamp(x)) ** 3, here = on === K1, wake = here ? (lay.keyreveal === 'fade' ? smooth(clamp((clock - 1.9) / 0.9)) : smooth(clamp((clock - 2.9) / 0.45))) : 0,   /* (liquid: seen through until the liquid has covered it; then it is the real one) */ lit = here ? OUT3((clock - 1.25) / 0.3) : 0, sk = (here ? app * leave : n) * (1 - wake);
        P.scan = Math.max(P.scan || 0, sk); P.wire = (P.wire || 0) * (1 - sk); P.glass = (P.glass || 0) * (1 - sk); tint = sk; soft = sk * 0.55; solid = Math.max(solid * (1 - sk), lit); P.face = Math.max(lerp(0.3, 1, wake) * (here ? 1 : 0), solid, 0.26 * sk); P.xr = lerp(P.xr, 0.7, sk); clearScr = here && clock < 3.6; keyGlow = sk; } } }
  // the touch on the key, as on the first site (its own mark, .agent-tap): a finger's soft mark comes to the key from the side, presses
  // twice and goes; a fine ring leaves it at each press
  { const OUTE = (x) => 1 - (1 - clamp(x)) ** 3, kOn = on === K1 && keyN > 0.02, fin = keyN * (on === K1 ? OUTE((clock - 0.3) / 0.8) * (1 - OUTE((clock - 2.3) / 0.6)) : on < K1 ? 0.8 : 0); let tp = null; if (!narrow) for (const [st, part, at] of TAPS) if (CH[on].id === st) { const x = (st === 'rank' ? tb + CH[RI].t[0] : clock) - at, f = smooth(clamp((x + 1.15) / 0.55)) * (1 - smooth(clamp((x - 0.62) / 0.5))); if (f > 0.01) tp = [part, x, f]; }
    tapEl.style.visibility = fin > 0.01 || kOn || tp ? 'visible' : 'hidden'; if (!!tp !== tapGlass) { tapGlass = !!tp; tapEl.classList.toggle('glass', tapGlass); }
    // (round 98: it comes softly, presses softly, stays a moment, lets go slowly; no rings)
    if (tp) { const pb = PARTS[tp[0]], kp = h.phone.project((pb[0] + pb[2]) / 2, (pb[1] + pb[3]) / 2, pb[4]), ts = tapEl.style; ts.transform = `translate3d(${kp.x.toFixed(1)}px, ${kp.y.toFixed(1)}px, 0) scale(${(0.9 + 0.5 * P.s).toFixed(3)})`; ts.setProperty('--dip', (smooth(clamp(tp[1] / 0.3)) * (1 - smooth(clamp((tp[1] - 0.42) / 0.55)))).toFixed(3)); ts.setProperty('--finger', tp[2].toFixed(3)); }
    if (fin > 0.01 || kOn) { const kp = h.phone.project(3.75 + 0.06, 1.25, 0), ts = tapEl.style; ts.transform = `translate3d(${kp.x.toFixed(1)}px, ${kp.y.toFixed(1)}px, 0) scale(${(0.9 + 0.5 * P.s).toFixed(3)})`; ts.setProperty('--r1', (on === K1 ? OUTE((clock - 1.35) / 0.95) : 1).toFixed(3)); ts.setProperty('--r2', (on === K1 ? OUTE((clock - 1.85) / 0.95) : 1).toFixed(3)); ts.setProperty('--dip', press.toFixed(3)); ts.setProperty('--finger', fin.toFixed(3)); } }
  // (round 104) the agent, once the side key has opened it: very slowly a little farther off, so more of it is seen
  if (!narrow && K1 >= 0) { const far = on === K1 ? smooth(clamp((clock - 3.3) / 5.2)) : on > K1 ? 1 : 0, near = 1 - smooth(clamp(Math.abs(pos - K1) / 0.5)); P.s *= 1 - 0.11 * far * near; }
  for (const k of ['xo', 'cx', 'cy', 'foc', 'see', 'solid']) delete P[k];
  // the light (lit): even · a pool of it passing over the handset as the page is read · the edges lit from behind, the face dark (rim) ·
  // low · the rim with a glint on an edge (flare). The ground's light goes round with the page
  const a = pos * 0.7 + 2.6, lit = lay.lit === 'auto' ? (way === 'box' ? 'moving' : 'even') : lay.lit; air.frame(time, 0.5 + 0.36 * Math.cos(a), 0.55 + 0.3 * Math.sin(a));
  h.phone.light = lit === 'moving' ? 'sweep' : lit === 'low' ? 'shadow' : lit === 'even' ? lay.light || 'studio' : 'studio';
  if (lit === 'moving') { h.phone.lightAt = 0.5 + 0.4 * Math.sin(pos * 1.3 + 0.4); P.light = 0.82 + 0.3 * Math.sin(pos * 1.9 + 1); P.env = pos * 0.6; }
  else if (lit === 'rim') { P.light = 0.3; P.rim = 2.1; P.env = pos * 0.5 + 1.2; } else if (lit === 'low') { P.light = 0.8; P.rim = 1.5; P.env = pos * 0.4; }
  if (way === 'box' && c.id === 'store') feedLis.forEach((li, q) => li.classList.toggle('in', clock > 40.95 + [0, 1.3, 2.45, 3.45, 4.35, 5.15][q]));   /* (the moments the others' apps come into the Store's list: src/agent.js, ARRIVE) */
  if (way === 'box') { const keyOn = c.side && clock < 2.75; box.frame(i, dt, keyOn ? 'key' : mk ? mk[1] : c.part, keyOn ? 'Side key' : mk ? mk[2] : c.pname, { at: lay.boxat, type: lay.boxtype, line: lay.boxline, cps: num.bxt, go: lay.boxgo, join: lay.boxjoin }); }
  // the points: while the app goes into the Store they are counted beside the handset, a stream of dots going from the app to the count.
  // (round 96) They stay there into the leaderboard, and there go from the count into your row, the count emptying as your row fills
  { const B = BOARD_T, ND = ptsDots.length, T0 = 39.0, GAP = 0.2, FLY = 1.15,   /* (round 97: once the app is in the Store's list, not before) */ w = PI2 < 0 || narrow ? 0 : pos < PI2 ? 1 - smooth(clamp((PI2 - pos) / 0.5)) : on < RI ? 1 : on === RI ? 1 - smooth(clamp((tb - (B.start + (ND / 3) * B.gap + B.fly + 0.15)) / 0.5)) : 0, vis = w > 0.02 ? '1' : ''; if (vis !== ptsWas) { ptsWas = vis; ptsEl.style.visibility = vis ? 'visible' : 'hidden'; }
    if (vis) { const pr = PARTS.row, ry0 = (pr[1] + pr[3]) / 2, from = h.phone.project((pr[0] + pr[2]) / 2, ry0, pr[4]), e1 = h.phone.project(3.75, ry0, 0), e2 = h.phone.project(-3.75, ry0, 0), cs = CH[Math.min(on, RI)], textLeft = way === 'left' || way === 'big' || way === 'run' || (way === 'arc' && lay.arcat === 'left') || (way === 'pills' && lay.pat === 'left') || (way === 'box' && cs.say[0] < 0.5), sx = textLeft ? 1 : -1, tx = textLeft ? Math.max(e1.x, e2.x) + 48 : Math.min(e1.x, e2.x) - 48, ty = from.y;
      const py = PARTS.you, to = h.phone.project(lerp(py[0], py[2], 0.8), lerp(py[1], py[3], 0.154), py[4]), NQ = ND / 3, cnt = { x: tx + sx * 22, y: ty }; let inN = 0, lastIn = -9, outN = 0;
      // one square's way: it comes out of its place, small, rises, and is drawn into where it goes, faster and smaller towards the end
      const fly = (u, A, B2, hgt, bow) => { if (u <= 0 || u >= 1) return null; const v = clamp((u - 0.08) / 0.92), e0 = v * v * v * (v * (6 * v - 15) + 10), e = e0 ** 1.3, cx = (A.x + B2.x) / 2 + bow, cy = Math.min(A.y, B2.y) - hgt, m = 1 - e; return [m * m * A.x + 2 * m * e * cx + e * e * B2.x, m * m * A.y + 2 * m * e * cy + e * e * B2.y, (0.25 + 0.75 * (1 - (1 - clamp(u / 0.14)) ** 3)) * lerp(1, 0.55, e), clamp((1 - u) / 0.06)]; };
      for (let q = 0; q < NQ; q++) { const r1 = ((q * 7 + 3) % 11) / 10, r2 = ((q * 5 + 1) % 7) / 6, hgt = 30 + 54 * r2, bow = (r1 - 0.5) * 60;
        let u = -1, A = cnt, B2 = cnt; if (on === PI2) { u = (clock - T0 - q * GAP) / FLY; A = h.phone.project(lerp(pr[0], pr[2], 0.12 + 0.76 * r1), ry0, pr[4]); B2 = cnt; if (u >= 1) { inN++; lastIn = Math.max(lastIn, T0 + q * GAP + FLY); } } else if (on === RI) { u = (tb - B.start - q * B.gap) / B.fly; A = cnt; B2 = to; outN += clamp(u * 5); }
        for (let g = 0; g < 3; g++) { const d = ptsDots[q * 3 + g], f = fly(u - g * 0.045, A, B2, hgt, bow), o = f ? f[3] * (g === 0 ? 1 : g === 1 ? 0.42 : 0.18) : 0; if (f) d.style.transform = `translate(${f[0].toFixed(1)}px, ${f[1].toFixed(1)}px) scale(${f[2].toFixed(3)})`; d.style.opacity = o.toFixed(3); } }
      const full = CH[PI2].pts, val = String(on < PI2 ? 0 : on === PI2 ? Math.round((full * inN) / NQ) : Math.round(full * (1 - outN / NQ))), pop = on === PI2 && lastIn > 0 ? Math.exp(-(clock - lastIn) * 7) : 0;
      ptsEl.style.opacity = w.toFixed(3); ptsEl.firstChild.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) translate(${textLeft ? '0' : '-100%'}, -50%) scale(${(1 + 0.1 * pop).toFixed(3)})`; ptsEl.firstChild.style.setProperty('--pop', pop.toFixed(3)); if (ptsNum.textContent !== val) ptsNum.textContent = val; } }
  // (round 114, the owner, with a picture of the main page's opening: "it should look more like this … the placement of it and how the phone looks and
  // sits there") the page begins as the main page does: the handset large, in the window's middle, turned a little (the main page's own pose), in
  // the scanner's picture with its screen seen through. It leaves that for the first stage's own place as the page goes on
  { const w0 = way === 'box' && lay.open !== 'plain' && (lay.intro || 'none') === 'none' ? 1 - smooth(clamp(pos / 0.85)) : 0; openW = w0; const odk = lay.openlook === 'dark'; setHomeDark(way === 'box' && lay.open !== 'plain' && odk);
    if (w0 > 0.001) { if (!narrow) { P.x = lerp(P.x, 0, w0); P.y = lerp(P.y, 0.4, w0); P.s = lerp(P.s, 1.08, w0); P.ry = lerp(P.ry, -0.24, w0); P.rx = lerp(P.rx || 0, 0.1, w0); P.rz = lerp(P.rz || 0, 0.05, w0); }
      if (odk) { solid *= 1 - w0;   /* (as on the main page: the screen as part of the scanner's picture, not laid over it once more) */ P.scan = Math.max(P.scan || 0, w0); P.face = Math.max(P.face || 0, w0); P.see = (P.see || 0) * (1 - w0); P.glass = (P.glass || 0) * (1 - w0); P.light = lerp(P.light ?? 1, 1.05, w0); P.env = lerp(P.env ?? 0, 0.4, w0); } } }
  if (lay.xbody !== 'plate' && (P.scan || 0) > 0.01) P.face = Math.max(P.face || 0, lay.xbody === 'clear' ? 1 : 0.55);   // (round 102: the scan's plates let through)
  { const nk = `${lay.nvlook}|${lay.nvcol}|${lay.nvname}|${num.nvb}|${num.nvm}|${num.nvl}`; if (nk !== nvKey) { nvKey = nk; lineEl.dataset.look = lay.nvlook || 'arc'; lineEl.dataset.names = lay.nvname || 'on'; lineEl.style.setProperty('--nvc', lay.nvcol === 'white' ? 'var(--lc)' : HI[lay.nvcol] || 'var(--hi, var(--accent))'); lineEl.style.setProperty('--nvl', `${num.nvl}px`); line.set({ bend: num.nvb, pull: num.nvm }); }
    const nl = lay.navline || 'off', at = runWay || narrow || nl === 'off' ? 'off' : nl; if (lineEl.dataset.at !== at) { lineEl.dataset.at = at; line.measure(); } lineT += dt; if (lineT > 0.9) { lineT = 0; line.measure(); } if (at !== 'off') line.frame(dt); }
  h.phone.keyTint = tint; h.phone.soft = soft; h.phone.pale = soft > 0 ? 1 : 0; h.phone.xclear = lay.xtone === 'dark' ? 0 : 1 - (lay.openlook === 'dark' ? openW : 0); h.phone.screenSoft(lay.scrgrade !== 'crisp'); if (h.play && h.play.S) { h.play.S.clear = clearScr; h.play.S.wave = clearScr ? lay.keywave : null; } h.phone.spot = keyGlow > 0.02 ? [3.75, 1.25, 0, keyGlow * 0.9] : null; h.phone.solid = clearScr ? solid : solid * num.scr; h.phone.keyInk = lay.keycol !== 'accent'; h.phone.press(press); h.pose = P;
};
