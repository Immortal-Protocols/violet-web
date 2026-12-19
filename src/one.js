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
import { violetOS } from './violet-os/violet-os.js';
import { BUILD, MATH, ORDER, SECURITY } from './content.js';
import { $, $$, clamp, smooth, lerp, still, css, frame, wake } from './kit.js';
import { onLook, lookPanel, registerLayouts, layoutKeys, setLook, MODES, lookNums, osTheme } from './look.js';
import { BACKDROPS } from './backdrops.js';
import { BACKS } from './patterns.js';
import { drawDesign, MARK, SCREEN, W as HSW, H as HSH } from './model.js';
// (round 110) ?fresh=1: what this browser kept of the page's settings is let go and the page loads as it is given out (a phone that kept older settings)
{ const q0 = new URLSearchParams(location.search); if (q0.has('fresh')) { try { for (const k of ['violet-look-10', 'violet-one-num', 'violet-one-default', 'violet-one-hi', 'violet-one-ink', 'violet-one-os188', 'violet-one-mnav189']) localStorage.removeItem(k); } catch { /* private window */ } q0.delete('fresh'); location.replace(location.pathname + (q0.toString() ? '?' + q0 : '') + location.hash); } }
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
import { macFloat } from './macfloat.js';
import { artMarkerSeed } from './fp/src/icons/art.js';
import { treeFrames } from './fp/src/icons/tree.js';
import { FEED, BOARD_T, setMineTint, setScreenNeg, setHomeDark, setBoardKey, warmFeed, setEdgeWay, STORE_T, preloadOsPics, preloadScreens, preloadFaces } from './agent.js';

// (round 104) the page's default: every setting as it was kept with "save all as the default" (src/one.default.json, written by the dev server;
// in a browser a default kept there comes first). What a visitor has not chosen takes its value from it
import DEF0 from './one.default.json';
let openW = 0, nvKey = '';   // (round 114) how much of the opening is on, 1 at the page's head
let KEPT = DEF0 || {}; try { const own = JSON.parse(localStorage.getItem('violet-one-default') || 'null'); if (own && own.lay) KEPT = own; } catch { /* private window */ }
const R = (k, list) => registerLayouts(k, list, KEPT.lay ? KEPT.lay[k] : undefined);
R('way', ['left', 'pills', 'arc', 'big', 'run', 'box']);
R('design', ['now', 'studio']); R('stground', ['stone', 'backdrop', 'page', 'grain', 'white']);   /* (round 237, the owner, his phone's picture of the stone ground: "this colour back") */   /* (round 223: backdrop, the owner's photograph's paper) */ R('compileview', ['screen', 'x-ray']); R('stphone', ['black', 'white']); R('stintro', ['melt', 'box']); R('stmac', ['kit', 'beside']); R('sttree', ['tree snow', 'tree hill', 'tree', 'tile', 'exact', 'off']);   /* (round 206: the handset white on Studio's light page, or black; on a phone, Built different on a melt of the page or in its box) */   /* (round 203, the owner: both: the screen counting, or the handset seen through, its parts coming together one after another with light running through them) */   /* (round 200, the owner: "changing backgrounds in the settings doesn't work": the page's own ground first, so the background tab works) */ const STBOX = ['wire blur', 'black', 'wire', 'wire round', 'studio', 'studio blur']; R('stbox', STBOX);   /* (round 199, the owner: "I hate these grey, black, dark boxes with this weird gradient … either just blur inside the wireframe or more like the Studio design system": the gradient boxes are gone) */ R('stfont', ['site', 'favorit', 'space mono', 'mix', 'sf']); R('sthead', ['bare', 'kit', 'kit full']);   /* (round 196, the owner: "I always want the header like kit": pill and split taken out) */ R('stmob', ['card', 'sheet', 'strip']);   // (round 195: smoke first; Space Mono; the kit page's header; the words on a phone three ways)   // (round 194: what the words sit on, and the face)   // (round 192: Studio's ground; round 193: stone first, and the page's own so the background settings work)   // (round 191) the page in the OS's Studio: white, grey tiles, one black key, thin rounded words (src/one5.css; taste/violet-studio)
// pictures for the ground: the studio pictures of the look, and the owner's own of 7 Dec (public/slides/bg: others' photographs, placeholders,
// not in the repository). lum: how light a picture is (the words are dark on a light one)
const PICS = { cups: { src: '/slides/bg/cups.webp', lum: 0.3 }, clouds: { src: '/slides/bg/clouds.webp', lum: 0.55 }, leaves: { src: '/slides/bg/leaves.png', lum: 0.6 }, archive: { src: '/slides/bg/archive.webp', lum: 0.5 }, grey: { src: '/slides/bg/grey.png', lum: 0.62 }, ...BACKDROPS };
R('ground', ['auto', 'look', 'white', 'paper', 'black', ...FIELDS, 'e-ink', 'picture', 'film']); R('tone', ['dark', 'graphite', 'navy', 'slate', 'blue', 'ash', 'bone', 'night', 'cobalt', 'crimson', 'glacier', 'studio', 'fog', 'concrete', 'print', 'look']); R('pic', Object.keys(PICS)); R('picfx', ['plain', 'flow', 'mosaic', 'beam']); // films for the ground: two from the Prelinger Archives (public domain; public/slides/film, not in the repository): "How to Use the Dial Phone"
// (AT&T, 1927: a finger dials) and "Just Imagine" (AT&T, 1947: a telephone's 433 parts put themselves together); and the project's own two
const FILMS = { dial: { src: '/slides/film/dial/HowtoUse1927_512kb.mp4', start: 178 }, imagine: { src: '/slides/film/imagine/JustImag1947_512kb.mp4', start: 262 }, build: { src: '/film/build.mp4' }, os: { src: '/film/os.mp4' } };
R('film', Object.keys(FILMS)); R('rdlook', ['maze', 'spots', 'worms', 'waves', 'own']); R('fgrain', ['film', 'soft', 'fine', 'heavy', 'off']); R('grainall', ['off', 'fine', 'soft', 'film']);
R('cam', ['orbit', 'orbit focus', 'orbit macro', 'focus', 'calm', 'tour', 'desk', 'macro']); R('keycol', ['white', 'accent']); R('shield', ['thermal', 'scan', 'alert', 'spectrum']); R('secview', ['apart', 'whole']); R('eq', ['chalk', 'scratch', 'dust']); R('stay', ['soft', 'full', 'off']); R('mfirst', ['free', 'snap']); R('mend', ['near', 'whole']); R('boxfit', ['fit', 'fixed']); R('mob', ['foot', 'top', 'by', 'mix', 'above', 'over', 'tag', 'auto']); R('mzoom', ['guide', 'whole', 'near']); R('mlook', ['clean', 'line', 'glass', 'frost', 'smoke', 'clear', 'corners', 'solid', 'plain']); R('mnav', ['off', 'right', 'left', 'keys']); R('msnap', ['page', 'soft', 'off']); R('mfocus', ['on', 'off']); R('mturn', ['turn', 'calm']); R('mfade', ['off', 'melt', 'blur']); R('mlabel', ['on', 'off']); R('navline', ['right', 'off', 'bottom', 'top']); R('xbody', ['plate', 'half', 'clear']); R('hi', ['orange', 'red', 'signal', 'coral', 'oxide', 'brick', 'pink', 'green', 'acid', 'blue', 'look', 'own']); R('story', ['new', 'previous', 'tell']); R('ymove', ['needed', 'centre']); R('wheel', ['stage', 'missions', 'free']); R('nvlook', ['arc', 'ruler', 'line', 'dots']); R('nvcol', ['highlight', 'white', 'red', 'signal', 'acid', 'blue', 'pink']); R('nvname', ['hover', 'on', 'off']); R('nvhover', ['snap', 'magnet', 'reach', 'off']); R('xtone', ['white', 'dark']); R('stxray', ['light', 'dark', 'pale', 'white']); R('scrgrade', ['soft', 'crisp']); R('open', ['main', 'plain']); R('openlook', ['dark', 'white']);   /* (round 138, the owner: "the starting screen also see-through, more like the main page") */ R('boxgo', ['glide', 'appear']); R('boxjoin', ['corner', 'glide']); R('lookfx', ['plain', 'flow', 'mosaic', 'beam']); R('intro', ['none', 'assemble', 'gather']); R('hero', ['rise', 'orbit', 'apart', 'near', 'still']); R('boxfeed', ['on', 'off']); R('keywave', ['white', 'black', 'accent']); R('agentedge', ['liquid', 'dots']); R('keyreveal', ['liquid', 'fade']); R('bigstart', ['behind', 'side']); R('navdir', ['out', 'in']); R('xray', ['turns', 'some', 'body', 'off', 'all']); R('xlook', ['scan', 'lines', 'glass']); R('lit', ['auto', 'even', 'moving', 'rim', 'low']); R('hold', ['rest', 'free']); R('ink', ['auto', 'white', 'black', 'grey', 'accent', 'own']);
R('arcat', ['centre', 'right', 'left']); R('arcdir', ['out', 'in']); R('arcshow', ['all', 'ramp', 'near', 'one']); R('arcmove', ['one by one', 'with page']); R('arcdrop', ['step', 'ramp', 'soft', 'tiers', 'flat']); R('arctext', ['2', '1']); R('arcline', ['ticks', 'line', 'dots', 'none']); R('arcset', ['text', 'mono', 'pills']);
R('runat', ['left', 'centre']); R('runset', ['flow', 'one', 'small']); R('runfx', ['lit', 'blur', 'rise']); R('runpast', ['dim', 'gone', 'stay']); R('runpic', ['on', 'off']); R('runmove', ['still', 'drift']);
R('pat', ['right', 'left']); R('pfont', ['sans', 'mono', 'sf', 'space', 'valentine']); R('plook', ['glass', 'solid', 'line', 'block']); R('ptext', ['2', '1', '3']); R('pmove', ['still', 'scroll', 'wheel']); R('pfade', ['flat', 'ramp']);
R('lnav', ['ladder', 'wheel', 'ruler', 'dots', 'names', 'none']); R('tin', ['auto', 'blur', 'words', 'rise']); R('tweight', ['300', '400', '500']); R('bigtext', ['1', '2']); R('bigcase', ['as is', 'upper']);
R('boxmark', ['on', 'corners', 'cross', 'off']); R('boxline', ['off', 'straight', 'elbow']); R('boxdot', ['on', 'off']); R('boxparts', ['off', 'on', 'flash']); R('boxlook', ['line', 'clean', 'glass', 'frost', 'smoke', 'clear', 'corners', 'solid']); R('boxin', ['blur', 'grow', 'up', 'slide', 'unfold']); R('boxtype', ['type', 'words', 'decode', 'fade']); R('boxcur', ['block', 'bar', 'under', 'none']); R('boxtext', ['2', '1']); R('boxat', ['sides', 'by', 'log']);
// the type faces for the words (those installed on the owner's Mac; none is shipped)
const FACES = { sans: '', mono: "'Geist Mono Variable', 'Geist Mono', ui-monospace, monospace", sf: "'SF Mono', ui-monospace, Menlo, monospace", space: "'Space Mono', ui-monospace, monospace", valentine: "'Valentine Trial TT', 'Valentine', sans-serif" };

// ── numbers: [key, its name, least, most, step, what it is at first, what it belongs to]. Kept like the look; a link: ?asz=0.7
const NUMS = [['stfh', 'Studio: size of the headlines', 0.6, 1.4, 0.01, 0.82], ['stfs', 'Studio: size of the words', 0.7, 1.4, 0.01, 0.92], ['stgr', 'Studio: grain', 0, 1, 0.02, 0.5], ['stog', 'Studio: film grain over everything', 0, 0.4, 0.01, 0.08], ['stlum', 'Studio: ground, lightness', 0.7, 1.25, 0.005, 1], ['stwarm', 'Studio: ground, warmth', -3, 3, 0.05, 0], ['sttex', 'Studio: ground, texture', 0, 1, 0.02, 0.34], ['mgd', 'ground: brightness on a phone', 0.3, 1.2, 0.02, 0.7], ['msm', 'movement: softness', 0, 12, 0.1, 6], ['mgr', 'grain on a phone', 0, 1.5, 0.05, 0.5], ['pace', 'stage length', 1, 2.6, 0.05, 1.4], ['gblur', 'out of focus', 0, 8, 0.1, 3.5], ['gdim', 'darker', 0, 0.9, 0.02, 0.25], ['rdf', 'feed', 0.01, 0.08, 0.0005, 0.029], ['rdk', 'kill', 0.045, 0.07, 0.0002, 0.057], ['rdz', 'size', 0.5, 3, 0.05, 1], ['px', 'left – right', -8, 8, 0.1, 0], ['scr', 'screen stays', 0, 1, 0.05, 0.9], ['nsz', 'size', 10, 22, 0.5, 13], ['ngap', 'spacing', 16, 60, 1, 30], ['nbend', 'wheel: bend', 110, 900, 10, 260], ['keyz', 'side key: near', 1.2, 2.6, 0.05, 2.05], ['yb', 'stays put within', 0, 8, 0.25, 4.5], ['nvb', 'bend', 0, 1, 0.05, 0], ['nvl', 'mark’s length', 10, 90, 1, 30], ['nvm', 'pull to the pointer', 0, 1, 0.05, 0.7], ['mfb', 'outside: blur', 0, 12, 0.5, 0], ['mapart', 'security: apart', 0, 1, 0.05, 0.4], ['mfd', 'outside: darker', 0, 0.8, 0.01, 0.15], ['hspin', 'opening: turns', 0, 3, 0.05, 1], ['hcur', 'opening: to the pointer', 0, 2, 0.05, 1], ['ghue', 'ground: colour', -180, 180, 1, 0], ['gsat', 'ground: saturation', 0, 2.5, 0.05, 1], ['glit', 'ground: light', -0.4, 0.4, 0.01, 0], ['gdep', 'ground: gradient', 0, 0.9, 0.01, 0], ['gang', 'gradient: direction', 0, 360, 1, 90], ['msz', 'mosaic: square size', 8, 120, 1, 30], ['mam', 'mosaic: strength', 0, 2.5, 0.05, 1], ['msp', 'mosaic: speed', 0, 3, 0.05, 1], ['dwell', 'a stage holds at least', 0, 3, 0.1, 1], ['ga', 'grain’s strength', 0.02, 0.6, 0.01, 0.12], ['gs', 'grain’s size', 0.3, 2, 0.05, 0.7], ['nvw', 'weight', 0.5, 3, 0.1, 0.5], ['nvt', 'lines’ length', 6, 40, 1, 12], ['nvo', 'fine lines', 0, 1, 0.05, 0.5], ['nvh', 'height', 0.3, 0.9, 0.01, 0.57], ['nvx', 'names: nearer the line', -40, 120, 1, 32], ['nvr', 'answers within', 8, 80, 1, 22],
  ['asz', 'size', 0.35, 1.5, 0.01, 1, 'arc'], ['asub', 'sentence size', 0.6, 1.6, 0.01, 1, 'arc'], ['aw', 'line width', 0.45, 1.9, 0.01, 1, 'arc'], ['ak', 'others’ size', 0.25, 1, 0.01, 0.44, 'arc'], ['abend', 'bend', 1, 7, 0.05, 1, 'arc'], ['adx', 'left – right', -30, 30, 0.5, 0, 'arc'], ['areach', 'reach', 0.5, 8, 0.1, 2.4, 'arc'], ['agap', 'spacing', 0.5, 3, 0.01, 1, 'arc'],
  ['psz', 'size', 11, 30, 0.5, 17, 'pill'], ['pon', 'open: headline', 1, 2.8, 0.05, 1.9, 'pill'], ['prad', 'roundness', 0, 1.6, 0.02, 1.4, 'pill'], ['pgap', 'gap', 0, 1.4, 0.02, 0.42, 'pills'], ['pw', 'width', 0.6, 1.5, 0.01, 1, 'pills'],
  ['lsz', 'headline size', 0.4, 1.6, 0.01, 1, 'left'], ['lsub', 'sentence size', 0.7, 1.7, 0.01, 1, 'left'], ['lw', 'line width', 0.5, 1.9, 0.01, 1, 'left'], ['lgap', 'headline to sentence', 0, 48, 1, 12, 'left'], ['lkey', 'sentence to key', 6, 84, 1, 36, 'left'], ['ltop', 'height', 12, 58, 1, 33, 'left'],
  ['bsz', 'size', 0.3, 1.5, 0.01, 1, 'big'], ['bw', 'line width', 0.45, 1.9, 0.01, 1, 'big'], ['blh', 'line height', 0.8, 1.3, 0.01, 0.95, 'big'], ['btop', 'height', 8, 62, 1, 30, 'big'],
  ['rsz', 'size', 0.4, 1.5, 0.01, 1, 'run'], ['rw', 'line width', 0.5, 1.7, 0.01, 1, 'run'],
  ['bxs', 'size', 10, 26, 0.5, 16, 'box'], ['bxl', 'line height', 1.05, 2, 0.01, 1.42, 'box'], ['bxp', 'padding', 4, 40, 1, 16, 'box'], ['bxw', 'width', 14, 46, 0.5, 27, 'box'], ['bxt', 'typing speed', 8, 90, 1, 34, 'box']];
const num = {}; { let saved = {}; try { saved = JSON.parse(localStorage.getItem('violet-one-num') || '{}'); } catch { /* private window */ } const q = new URLSearchParams(location.search);
  for (const [k, , min, max, , def] of NUMS) { const v = parseFloat(q.get(k) ?? saved[k]); num[k] = Number.isFinite(v) ? clamp(v, min, max) : KEPT.num && Number.isFinite(KEPT.num[k]) ? clamp(KEPT.num[k], min, max) : def; document.documentElement.style.setProperty(`--n-${k}`, num[k]); } document.documentElement.toggleAttribute('data-noblur', !num.mfb); }

// the run's own clock (agent.js): 1.35 and 1.85 the side key is pressed · 2.3 the agent opens · 5.4 the wish is said · 9.7 the agent writes ·
// 15.3 built · 16.6 the game · 22.6 Home with the new app · 27 its menu · 29.3 the Store · 35 "Add to the Store" · 40.8 the others' apps ·
// 47.3 Missions · 50.2 the end
// cam: how the handset stands for the stage when it moves calmly (s how near, y up or down, ry its turn: one way round through the whole
// page, once to its back and on to its face again). "100 times faster than iOS and Android" is the owner's figure
const T = 6.2832;
// (round 123) the story. new: the team's page (violet-web.farbood-e74.workers.dev/mission/, 7 Dec): the missions first (we build Violet together:
// apps, the OS, security), then the agent makes an app, it is shared, points, the leaderboard, security, the order; its words throughout.
// previous: this page's own story of rounds 84 to 122 (Sentinel, the Shield and the back included)
// (round 188, the owner: "make the default the grey thing we cooked on") the handset's screen in the OS's grey (Claude 01's: light grey, black ink) is
// /one/'s first choice: set once in every browser (and in a fresh one); a link's ?os= and a later choice in the settings still win
{ const q = new URLSearchParams(location.search); try { if (!q.has('os') && localStorage.getItem('violet-one-os188') !== '1') { setLook({ os: 'grey' }); localStorage.setItem('violet-one-os188', '1'); } } catch { /* private window */ if (!q.has('os')) setLook({ os: 'grey' }); } }
// (round 189, the owner: "remove the slider on the right on the phone") the chapters' line at the right edge is off on a phone: set once in every
// browser (a later choice in the settings, mobile › Chapters, still wins)
{ const q = new URLSearchParams(location.search); try { if (!q.has('stground') && localStorage.getItem('violet-one-stground223') !== '1') { localStorage.setItem('violet-one-stground223', '1'); const L0 = JSON.parse(localStorage.getItem('violet-look-10') || '{}'); if (L0.stground && L0.stground !== 'backdrop') setLook({ stground: 'backdrop' }); } } catch { /* private window */ } }   /* (round 223: the backdrop, once) */
{ const q = new URLSearchParams(location.search); try { if (!q.has('stground') && localStorage.getItem('violet-one-stground237') !== '1') { localStorage.setItem('violet-one-stground237', '1'); const L0 = JSON.parse(localStorage.getItem('violet-look-10') || '{}'); if (L0.stground && L0.stground !== 'stone') setLook({ stground: 'stone' }); } } catch { /* private window */ } }   /* (round 237: the stone ground back, once) */
{ const q = new URLSearchParams(location.search); try { if (!q.has('sthead') && localStorage.getItem('violet-one-sthead245') !== '1') { localStorage.setItem('violet-one-sthead245', '1'); const L0 = JSON.parse(localStorage.getItem('violet-look-10') || '{}'); if (L0.sthead && L0.sthead !== 'bare') setLook({ sthead: 'bare' }); } } catch { /* private window */ } }   /* (round 245, the owner: the bare bar with tellviolet.com's buy key as the default, once) */
{ const q = new URLSearchParams(location.search); try { if (!q.has('sttree') && localStorage.getItem('violet-one-sttree238') !== '1') { localStorage.setItem('violet-one-sttree238', '1'); const L0 = JSON.parse(localStorage.getItem('violet-look-10') || '{}'); if (L0.sttree && L0.sttree !== 'tree snow') setLook({ sttree: 'tree snow' }); } } catch { /* private window */ } }   /* (round 238, the owner: the tree in the snow the first again, once) */
{ const q = new URLSearchParams(location.search); try { if (!q.has('stfont') && localStorage.getItem('violet-one-stfont221') !== '1') { localStorage.setItem('violet-one-stfont221', '1'); const L0 = JSON.parse(localStorage.getItem('violet-look-10') || '{}'); if (L0.stfont && L0.stfont !== 'site') setLook({ stfont: 'site' }); } } catch { /* private window */ } }   /* (round 221: the page's earlier face, once) */
{ const q = new URLSearchParams(location.search); try { if (!q.has('stmac') && localStorage.getItem('violet-one-stmac224') !== '1') { localStorage.setItem('violet-one-stmac224', '1'); const L0 = JSON.parse(localStorage.getItem('violet-look-10') || '{}'); if (L0.stmac && L0.stmac !== 'kit') { setLook({ stmac: 'kit' }); } } } catch { /* private window */ } }   /* (round 219: a browser that kept round 216's stack gets the slides, once) */
{ const q = new URLSearchParams(location.search); try { if (!q.has('stphone') && localStorage.getItem('violet-one-stphone209') !== '1') { setLook({ stphone: 'black' }); localStorage.setItem('violet-one-stphone209', '1'); } } catch { /* private window */ } }   /* (round 209, the owner: "why is the phone white": a browser that kept round 206's white is set back to black, once) */
{ try { if (localStorage.getItem('violet-one-mnav189') !== '1') { setLook({ mnav: 'off' }); localStorage.setItem('violet-one-mnav189', '1'); } } catch { /* private window */ } }
// (round 186, the owner: "a very small dot to the left side: when you tap it, the look and the settings come on the screen; tap it again and all
// settings hide, only this very small dot remains; it should overlay, so the buy key up top can be full width") Kept in this browser; on a phone it
// starts hidden, on a wide window shown
{ const html = document.documentElement, qSet = new URLSearchParams(location.search), settingsOn = qSet.get('settings') === '1';
  if (!settingsOn) { html.dataset.clean = '1'; html.dataset.setoff = '1'; }
  else {
    const dot = Object.assign(document.createElement('button'), { type: 'button', className: 'one-dot' }); dot.setAttribute('aria-label', 'Show or hide the look and the settings');
    const put = (off) => { if (off) html.dataset.setoff = '1'; else delete html.dataset.setoff; dot.setAttribute('aria-pressed', off ? 'false' : 'true'); };
    let off = innerWidth < 821; try { const v = localStorage.getItem('violet-one-setoff'); if (v === '1' || v === '0') off = v === '1'; } catch { /* private window */ } put(off);
    const keep = () => { try { localStorage.setItem('violet-one-setoff', off ? '1' : '0'); } catch { /* private window */ } };
    dot.addEventListener('click', () => { ensureSettingsUI(); const box = document.getElementById('one-set'), key = box && box.querySelector('.one-set-key'), open = box && !box.classList.contains('shut'), phone = innerWidth < 821;
      if (off) { off = false; put(false); keep(); if (phone && key && !open) key.click(); } else { if (phone && key && open) key.click(); off = true; put(true); keep(); } html.removeAttribute('data-dothint'); });
    addEventListener('violet-setoff', () => { if (!off) { off = true; put(true); keep(); } });
    try { if (off && innerWidth < 821 && localStorage.getItem('violet-one-dothint') !== '1') { localStorage.setItem('violet-one-dothint', '1'); setTimeout(() => { html.dataset.dothint = '1'; setTimeout(() => html.removeAttribute('data-dothint'), 3600); }, 1800); } } catch { /* private window */ }
    addEventListener('DOMContentLoaded', () => document.body.append(dot)); if (document.body) document.body.append(dot);
    if (qSet.get('clean') === '1') html.dataset.clean = '1';
  } }
const viewLink = (S, clean) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries(S.lay || {})) if (typeof v === 'string' && v) q.set(k, v); for (const [k, v] of Object.entries(S.num || {})) if (Number.isFinite(v)) q.set(k, String(v)); for (const [k, v] of Object.entries(S.look || {})) if (v !== undefined && v !== null) q.set(k.toLowerCase(), String(v)); q.set('fresh', '1'); if (clean) q.set('clean', '1'); return `${location.origin}${location.pathname}?${q}`; };
// (round 172, the owner: "I can't see what you see … create in the settings a link with presets for this view") "make a link to this view": every setting
// as it is now, in a link (with fresh=1, so the browser that opens it shows exactly this, whatever it kept); copied where the browser allows it
addEventListener('click', async (e) => { const b = e.target instanceof Element && e.target.closest('[data-sharelink]'); if (!b) return; const box = b.closest('.one-share'), out = box.querySelector('.one-share-url'), say = box.querySelector('.one-share-say'), q = new URLSearchParams();
  const url = viewLink({ lay, num, look: lookNums() }, b.dataset.sharelink === 'clean'); void q; out.value = url; out.focus(); out.select(); let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch { /* not on a plain http address */ } say.textContent = ok ? 'copied' : 'copy it from the field'; });
// (round 166, the owner: the phone page "with all settings") ?tabs=all shows every tab of the settings on a phone as well, and is kept in this browser; ?tabs=phone goes back
{ const q = new URLSearchParams(location.search).get('tabs'); try { if (q === 'all') localStorage.setItem('violet-one-alltabs', '1'); else if (q === 'phone') localStorage.removeItem('violet-one-alltabs'); if (q === 'all' || localStorage.getItem('violet-one-alltabs') === '1') document.documentElement.dataset.alltabs = '1'; } catch { if (q === 'all') document.documentElement.dataset.alltabs = '1'; } }
// (round 260) a story kept from an older visit (the team's page, before "tell" was the default) gives way to the default once, so a visitor sees today's page
{ try { const q = new URLSearchParams(location.search); if (!q.has('story') && localStorage.getItem('violet-one-story260') !== '1') { localStorage.setItem('violet-one-story260', '1'); const L0 = JSON.parse(localStorage.getItem('violet-look-10') || '{}'); const want = (KEPT.lay && KEPT.lay.story) || 'tell'; if (L0.story && L0.story !== want) { L0.story = want; localStorage.setItem('violet-look-10', JSON.stringify(L0)); setLook({ story: want }); } } } catch { /* private window */ } }
const STORY = (() => { const q = new URLSearchParams(location.search).get('story'); if (q === 'new' || q === 'previous' || q === 'tell') return q; try { const s = JSON.parse(localStorage.getItem('violet-look-10') || '{}'); if (s.story === 'new' || s.story === 'previous' || s.story === 'tell') return s.story; } catch { /* private window */ } return (KEPT.lay && KEPT.lay.story) || 'new'; })();
const STMAC = 'beside';   // (round 268: the Mac app is one floating window, the page's own box beside it (on a phone under it); the kit's slide-through is gone)
const COMPV = (() => { const q = new URLSearchParams(location.search).get('compileview'); if (q) return q; try { return JSON.parse(localStorage.getItem('violet-look-10') || '{}').compileview || 'screen'; } catch { return 'screen'; } })();
const TELL = STORY === 'tell', NEW = STORY === 'new' || TELL, PRICE = NEW ? 99 : ORDER.price, BUYKEY = NEW ? ['buy · $99', '/checkout-express/live/', 'hot'] : ['order · $199', '/#order', 'hot'];
// (round 169) on a phone, disable opening snap ONLY when #ch-missions is chapter 1 (story === 'new'), never in CH_TELL where #ch-missions is chapter 6
{ const html = document.documentElement, upd = () => { const m = !TELL && STORY === 'new' ? document.getElementById('ch-missions') : null; if (!m || innerWidth >= 821 || lay.mfirst === 'snap') { delete html.dataset.snapfree; return; } const top = m.getBoundingClientRect().top + scrollY; if (scrollY < top - 2) html.dataset.snapfree = '1'; else delete html.dataset.snapfree; };
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); addEventListener('load', upd); setTimeout(upd, 300); }
// (round 124, the owner: "as we go through missions a slight tilt to the phone, smoothly; once it is locked on apps it goes through apps, OS, security
// and just smoothly scrolls down … the OS more in the centre") lock: one place for the three lists, a little turned; the screen point six tenths down
// at the window's middle, so the OS list is there and the other two near it. The screen's scroll goes with the page between them
const MCAM = { intro: { s: 2.05, y: -1.5, ry: 0.04 }, lock: { s: 1.14, y: 1.45, ry: 0.2, rx: 0.08 }, apps: { s: 2.05, y: 0, ry: 0.1, rx: 0.04 }, os: { s: 2.05, y: 4.0, ry: 0.1, rx: 0.04 }, security: { s: 2.05, y: 8.3, ry: 0.1, rx: 0.04 } };   /* (round 128, the owner: "zoomed in like this … more like there": apps, os, security near as on the team's page, with a slight turn) */
const CH_PREV = [
  { id: 'phone', nav: 'the phone', h: 'Built different.', p: 'The open-source phone your agent builds.', key: ['order · $199', '/#order', 'hot'], t: [0, 0.5], cam: { s: 0.98, ry: 0.42, rx: 0.03 } },
  { id: 'ask', nav: 'any app', h: 'Any app you want.', p: 'Press the side key twice and say it.', long: 1.15, need: 7.7, t: [0.6, 8.6], cam: { s: 1.26, y: 1.2, ry: 0.3 }, ico: 'messages', side: true },
  { id: 'write', nav: 'your agent', h: 'Your agent writes it.', p: 'The coding agent you already use, on your Mac.', need: 11.3, t: [8.6, 14.6], cam: { s: 1.36, y: -0.9, ry: 0.2 }, ico: 'notes', marks: [[0, 'agent', 'Your agent'], [8.95, 'screen', 'Your agent'], [10.35, 'code', 'Code']] },
  { id: 'build', nav: 'in seconds', h: 'Built in seconds.', p: 'It compiles 100 times faster than iOS and Android.', need: 17.7, t: [14.6, 21.4], cam: { s: 1.16, ry: 0.1 }, ico: 'build', marks: [[0, 'code', 'Code'], [16.45, 'game', 'Game']] },
  { id: 'home', nav: 'in minutes', h: 'Your own app in minutes.', p: 'On your Home screen, from asking for it to using it.', need: 23.0, t: [21.4, 25.2], cam: { s: 1.3, y: -2.2, ry: 0.02 }, ico: 'pixels', up: 1.5 },
  { id: 'share', nav: 'share it', h: 'Share it with everyone.', p: 'One press makes it open source and puts it in the Store.', long: 1.2, t: [25.2, 35.0], slows: [[0, 0.85], [28.7, 0.48]], cam: { s: 1.3, y: -2.0, ry: -0.06 }, ico: 'globe', o: 0.25, marks: [[0, 'app', 'Your app'], [27.0, 'menu', 'Open source it'], [29.3, 'screen', 'Store', { z: 0.82 }], [30.5, 'add', 'Add to the Store', { z: 0.82 }]] },
  { id: 'points', nav: 'earn points', h: 'Contribute and earn points.', p: 'Build a part of Violet and earn points for it.', long: 1.15, need: 43.3, t: [35.0, 43.9], hold: 40.6, cam: { s: 1.2, y: 0.8, ry: -0.04 }, o: 0.12, ico: 'trail', pts: 300 },
  // (round 95) the leaderboard, on the handset: your 300 points take you past the one above you (drawn by src/agent.js, boardScreen; its own clock 60 … 65)
  { id: 'rank', stop: 1, nav: 'leaderboard', h: 'Climb the leaderboard.', p: 'Your points put you among everyone who builds Violet.', long: 1.3, need: 60 + BOARD_T.press + 0.6, t: [60, 60 + BOARD_T.len], cam: { s: 1.2, y: 0.2, ry: -0.1 }, board: true, o: 0.3, marks: [[0, 'board', 'Leaderboard', 0], [60 + BOARD_T.key, 'bstart', 'Pick a mission', { f: 0, dy: 3.6 }]] },   /* (a mark with 0 at its end is shown, and the view stays where it is) */
  { id: 'missions', nav: 'missions', h: 'Start a mission.', p: BUILD.body, key: ['all missions', '/missions/', 'hot tone'], t: [48.2, 56.4], cam: { s: 1.3, y: -1.0, ry: -0.1 }, o: 0.2, long: 1.25, need: 51.2, ico: 'compass', slow: 0.5, marks: [[0, 'list', 'Missions'], [48.5, 'row', 'Your next mission'], [50.2, 'agent', 'Your agent, building it']] },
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
  { id: 'phone', nav: 'the phone', h: 'Built different.', bp: 'Crowdsourced<br>Mathematically secured', p: 'The open-source phone your agent builds.', updates: 1, t: [0, 0.5], cam: { s: 0.98, ry: -0.42, rx: 0.03 } },
  // (sx: the handset's place beside the words' box, for this stage; lock: it stands as the stage says, whatever part the frame is on; gl: how the frame
  // comes to this stage's part, [seconds, how much it swings out on its way], eased at both ends)
  { id: 'missions', nav: 'join the mission', h: 'We’re building Violet together.', p: 'Join the mission.', bp: 'Join the mission.', t: [0, 0], cam: MCAM.intro, o: 0, mission: 0, fr: 2.4, slowIn: 0.6 },   /* (round 149, fr: "it takes long for the window around the missions to find it": the frame runs there 2.4 times as fast) */
  { id: 'missions-apps', nav: 'make the apps', h: 'Make the apps.', p: 'Make something people can use on Violet.', t: [0, 0], cam: MCAM.apps, o: 0, mission: 0, lock: 1 },
  { id: 'missions-os', nav: 'improve the OS', h: 'Improve the OS.', p: 'Make Violet work better, from the keyboard to battery tools.', t: [0, 0], cam: MCAM.os, o: 0, mission: 180, lock: 1 },
  { id: 'missions-security', nav: 'harden the security', h: 'Harden the security.', p: 'Help verify that Violet keeps apps and their data isolated.', key: ['all missions', '/missions/', 'hot tone'], t: [0, 0], cam: MCAM.security, o: 0, mission: 390, lock: 1 },
  { id: 'ask', nav: 'tell Violet', h: 'Tell Violet.', p: 'Press the side key twice and say it.', long: 1.15, slowIn: 0.75, need: 7.7, t: [0.6, 9.4], rate: 1.14, cam: { s: 1.26, y: 1.2, ry: 0.3 }, ico: 'messages', side: true, marks: [[0, 'agent', 'Violet', 0], [8.7, 'code', 'Code']] },   /* (round 128, the owner: "after the agent ring is moving up it should switch to the code, also when you don't scroll": the stage plays on into the writing; the next stage takes its clock from here) */   /* (round 124: "smoothly scoop up the window to the double tap") */
  // (round 124: "from the agent … the square window should just smoothly expand and move towards the code": no stop on the whole screen between)
  { id: 'write', nav: 'build it together', h: 'You and Violet build it together.', p: 'The coding agent you already use, on your Mac.', need: 15.3, stop: 1, t: [8.6, 16.4], cam: { s: 1.36, y: -0.9, ry: 0.2 }, ico: 'notes', marks: [[0, 'agent', 'Your agent'], [8.7, 'code', 'Code']] },
  { id: 'build', slowIn: 0.75, nav: 'play it', h: 'Play it, improve it.', p: '', need: 17.7, t: [16.6, 21.39], cam: { s: 1.16, ry: 0.1 }, ico: 'build' },
  { id: 'home', slowIn: 0.75, nav: 'you own it', h: 'You own it.', p: 'No account, no subscription.', bp: 'No account, no subscription.', need: 23.0, t: [21.4, 25.2], cam: { s: 1.3, y: -2.2, ry: 0.24 }, ico: 'pixels', up: -2.7 },   /* (round 124: "too far up, slightly more down towards the centre, and a slight angle") */
  { id: 'share', nav: 'share it', h: 'Share it.', p: 'Make your game open source.', t: [25.2, 29.15], need: 29.05, cam: { s: 1.3, y: -2.0, ry: -0.06 }, ico: 'globe', o: 0.25, up: -2.4, marks: [[0, 'app', 'Your app'], [27.1, 'menu', 'Open source it']] },   /* (round 128: "the phone is too high up, can't see the top of it") */
  // (round 124, the owner: "I miss the earn points animation where the app loads in the App Store and the window is around your app … more zoomed in on
  // your app and earning points, then the camera smoothly zooms out and the window expands to the leaderboard window, then the points hit you and you
  // climb the leaderboard … we don't need the pick a mission step") the stage begins as your app goes into the Store's list, near its row
  { id: 'points', slowIn: 0.7, stop: 41, nav: 'earn points', h: 'Earn points.', p: 'Earn points when you contribute to Violet.', long: 1.15, need: 43.25, t: [35.6, 43.6], hold: 40.6, cam: { s: 1.2, y: 0.8, ry: -0.04 }, o: 0.12, ico: 'trail', pts: 300 },
  { id: 'rank', stop: 1, nav: 'leaderboard', h: 'Climb the leaderboard.', p: 'Your points put you among everyone who builds Violet.', long: 1.3, need: 60 + BOARD_T.press + 0.6, t: [60, 60 + BOARD_T.len], cam: { s: 1.2, y: 0.2, ry: -0.1 }, board: true, o: 0.3, marks: [[0, 'board', 'Leaderboard', 0], [60 + BOARD_T.key, 'bstart', 'Pick a mission', { f: 0, dy: 3.6 }]] },   /* (round 128, the owner: "on the leaderboard there should always be the pick a mission button") */
  { id: 'math', nav: 'security', h: 'A new standard in consumer OS security.', p: 'Built by you, secured by math.', t: [50.2, 50.2], cam: { s: 1.02, ry: -0.5, scan: 1, xr: 0.7 }, ico: 'files', badge: 'lock' },
  { id: 'kernel', nav: 'the kernel', h: 'Military-grade kernel.', p: '', long: 1.1, t: [50.2, 50.2], cam: { s: 1.75, ry: -0.2, rx: 0.06, scan: 1, xr: 0.55, focus: 1, pulse: 1, cx: SOC.x, cy: SOC.y, foc: 1 }, sel: 4 },
  { id: 'proof', nav: 'mathematically verified', h: 'Mathematically verified.', p: '', key: ['Verify', 'https://github.com/Immortal-Protocols/VioletOS/blob/main/tools/cap_verify/README.md', 'quiet tone'], t: [50.2, 50.2], cam: { s: 1.05, ry: -0.96, rx: 0.06, scan: 1, xr: 0.85 } },
  { id: 'order', nav: 'order', h: ORDER.head, p: `$${PRICE}. ${ORDER.has.map((x) => x[0]).join(', ')}.`, key: [`buy · $${PRICE}`, '/checkout-express/live/', 'hot'], t: [0.2, 0.2], cam: { s: 1.08, ry: 0.06, rx: 0.02 }, fit: 1 },   /* (round 240, the owner: "less angled, so you see more of the screen") (fit, round 124: its box stands wholly inside the window) */
];
// (round 202) the story as the team's page tells it now (tellviolet.com, 8 Dec: the owner: "learn from the way he structured the flow … keep our
// design, only restructure the story around his narrative"): the phone; security first (a new era, the kernel, verifiable, compiles in seconds,
// open source); then the mission; then tell Violet, build it with Violet, test it, yours for life, share it, points, the leaderboard; the order.
// The handset stays on Home through security (t 0.3); "compile" and "open-source" have screens of their own (scene, src/agent.js).
// the GitHub mark (its own shape, for the key that goes to the repository)
const APPLEMARK = '<svg class="ap-mark" viewBox="0 0 17 20" aria-hidden="true"><path fill="currentColor" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.8-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.5 4.8 1.9 5.8 1 7.4c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.8 3.4-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-2.9-4.4zM11.5 3c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3-1.5z"/></svg>';   // (round 225: the Mac's mark on the keys that download the app)
const GHMARK = '<svg class="gh-mark" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';
const OS_EXP = true;
const CH_TELL = (() => { const by = (id, more = {}) => ({ ...CH_NEW.find((c) => c.id === id), ...more }); return [
  by('phone', { scene: 'prompts' }),   /* (round 222, the owner: the first screen, under Built different, is the agent's) */
  by('math', { h: 'A new standard in mobile security and development.', p: 'Built by you, secured by math.', badge: 'lock', t: [0.3, 0.3], mtop: 1 }),
  by('kernel', { h: 'A military-grade kernel.', t: [0.3, 0.3], mtop: 1 }),
  by('proof', { h: 'Mathematically verifiable.', p: 'Open apps can’t reach protected data.', bp: 'Open apps can’t reach protected data.', t: [0.3, 0.3], mtop: 1, sel: 4 }),   /* (round 207: the kernel lit in the accent again) */
  { id: 'compile', nav: 'compiles in seconds', h: OS_EXP ? 'Builds faster.' : 'The first mobile OS that compiles in seconds.', p: OS_EXP ? 'VioletOS compiles in seconds.' : '', ...(OS_EXP ? { bp: 'VioletOS compiles in seconds.' } : {}), t: [0, 3.4], rate: 1.43, wait: 2.2, cam: COMPV === 'x-ray' ? { s: 1.02, ry: -0.42, rx: 0.06, scan: 1, xr: 0.72 } : { s: 1.16, y: 0.2, ry: -0.3, rx: 0.05 }, scene: 'compile', mtop: 1 },
  { id: 'open-source', mtop: 1, nav: 'open source', h: 'Open source kernel.\nOpen source OS.\nOpen source apps.', p: '', key: [GHMARK + 'GitHub', 'https://github.com/Immortal-Protocols/VioletOS', 'quiet gh tone'], t: [17.2, 21.0], rate: 1, cam: { s: 1.04, ry: 0.78, rx: 0.12, scan: 1, xr: 0.7 }, sel: 4, o: 0.2, wait: 2 },   /* (round 239: held 2 s before the wheel goes on) */
  { id: 'violet-os', nav: 'Violet OS', h: 'Violet OS', p: '', t: [0.3, 0.3], cam: { s: 1.04, ry: 0.78, rx: 0.12 } },
  by('missions', { h: OS_EXP ? 'Contribute to Violet.' : 'Join the mission.', p: '', bp: undefined, mtop: 1, ...(OS_EXP ? { cam: { s: 1.92, y: -1.4, ry: -0.14, rx: 0.03 } } : {}) }), by('missions-apps', OS_EXP ? { scene: 'os-apps', mission: undefined, mtop: 1, cam: { s: 1.72, y: -0.2, ry: 0.24, rx: 0.05, rz: -0.02 } } : { mtop: 1 }), by('missions-os', OS_EXP ? { scene: 'os-settings', mission: undefined, mtop: 1, cam: { s: 1.76, y: 0.3, ry: -0.22, rx: -0.04, rz: 0.02 } } : { mission: 300, mtop: 0 }),
  ...(OS_EXP ? [] : [by('missions-security', { nav: 'strengthen the security', h: 'Strengthen the security.', key: undefined, mission: 640, mtop: 0 })]),
  by('ask', OS_EXP ? { nav: 'build it with Violet', h: 'Build it with Violet.', p: 'Locally or with your existing AI subscription.', bp: 'Locally or with your existing AI subscription.', t: [0.6, 15.85], need: 15.3, rate: 1.35, slows: [[0, 1], [2.4, 2.2]], wait: 3.3 } : { p: '', bp: undefined, t: [0.6, 9.4], rate: 1.35, wait: 3.3 })   /* (round 259, the owner: "you can still skip this, make the words Build me a game come in earlier": restored 0.6s start so the side double-tap plays before Build me a game) */, ...(OS_EXP ? [] : [by('write', { nav: 'build it with Violet', h: 'Build it with Violet.', p: 'Locally or with your existing AI subscription.', bp: 'Locally or with your existing AI subscription.' })]),   /* (round 242, the owner: only the words tellviolet.com has: no line under it) */   /* (round 215: the side-key line taken out) */   /* (round 207, the owner: these lines under Build it with Violet) */ by('build', OS_EXP ? { nav: 'you own it', h: 'You own it.', p: 'No account, no subscription.', bp: 'No account, no subscription.' } : { nav: 'test it', h: 'Test it, improve it.' }),
  ...(OS_EXP ? [] : [by('home')]), by('share', { h: 'Open source it and earn points.', rate: OS_EXP ? 2.1 : 2, ...(OS_EXP ? { t: [21.4, 30.8], need: 29.6, slowIn: 0.75, pts: 300, marks: [[0, 'app', 'Your app'], [23.6, 'menu', 'Open source it'], [25.8, 'app', 'Your app']] } : {}), cam: { s: 1.3, y: -2.0, ry: -0.34 }, o: 0.3, p: 'Open source it to the world.', bp: undefined }), ...(OS_EXP ? [] : [by('points', { h: 'Earn points for open sourcing.', cam: { s: 1.2, y: 0.8, ry: 0.3 }, o: 0.3, stop: undefined, need: 41.4, bp: undefined, t: [35.9, 43.6], rate: 2.2 })]), by('rank', { marks: [[0, 'board', 'Leaderboard', 0]] }),
  by('order', { scene: 'prompts' }) ]; })();
const CH = TELL ? CH_TELL : NEW ? CH_NEW : CH_PREV;
setBoardKey(true);   // (round 124: the leaderboard without its "Pick a mission" key in the new story)
if (NEW) { const k = document.querySelector('.bar .buy'); if (k) k.innerHTML = '<span>buy</span><b>$99</b>'; }
else { const k = document.querySelector('.bar .buy'); if (k) k.innerHTML = '<span>order</span><b>$199</b>'; }
// for every stage: where the words' box of the way "box" stands (parts of the window's width and height), the part of the handset that
// matters there and its name, how the handset is tilted when it moves with "focus", and the angle the "tour" takes for it (round 87: an
// angle for what the stage shows: the code looked down on like a page, the game upright, the Store's key from below …)
const BOX = { phone: [[0.635, 0.4], 'all', 'Violet phone', { s: 0.86, ry: 0.55, rx: 0.16, rz: -0.07 }, { s: 0.98, ry: 0.52, rx: 0.1, rz: -0.04 }], ask: [[0.66, 0.26], 'agent', 'Violet', { rx: 0.04, rz: 0.03 }, { s: 1.26, y: 1.2, ry: 0.12, rx: -0.05 }],
  write: [[0.07, 0.3], 'code', 'Code', { rx: -0.06, rz: -0.04 }, { s: 1.5, y: -1.6, ry: -0.3, rx: 0.24, rz: 0.05 }], build: [[0.66, 0.5], 'game', 'Game', { rx: 0.1, rz: 0.06 }, { s: 1.14, ry: 0, rx: 0, rz: 0 }],
  home: [[0.07, 0.5], 'app', 'Your app', { rx: -0.04, rz: -0.03 }, { s: 1.0, y: -0.5, ry: 0.44, rx: 0.12, rz: -0.06 }], share: [[0.66, 0.3], 'add', 'Add to the Store', { rx: 0.02, rz: 0.04 }, { s: 1.46, y: -2.2, ry: 0.2, rx: -0.14 }],
  rank: [[0.07, 0.36], 'screen', 'Leaderboard', { s: 1.32, y: 0, rx: 0.05, rz: 0.03 }, { s: 1.2, ry: 0.2, rx: 0.08 }], points: [[0.07, 0.34], 'screen', 'Points', { s: 1.14, y: 0.3, rx: 0.02, rz: 0 }, { s: 1.15, y: 0.6, ry: -0.36, rx: 0.1, rz: 0.04 }], store: [[0.66, 0.52], 'list', 'Store', { rx: -0.03, rz: 0.03 }, { s: 1.3, y: -0.4, ry: -0.1, rx: 0.22 }],
  missions: [[0.07, 0.3], 'row', 'Mission', { rx: 0.05, rz: -0.03 }, { s: 1.3, y: -1.0, ry: 0.34, rx: 0.05, rz: -0.03 }], math: [[0.66, 0.36], 'all', 'Violet OS', { s: 0.94, rx: 0.1, rz: 0.05 }, { s: 1.08, ry: -0.62, rx: 0.1 }], kernel: [[0.72, 0.34], 'chip', 'seL4 kernel', { rx: 0.08, rz: -0.04 }, { rx: 0.14, rz: 0.04 }],
  sentinel: [[0.68, 0.3], 'chip', 'Sentinel', { s: 0.96, rx: 0.06, rz: 0.04 }, { rx: 0.1 }], shield: [[0.07, 0.4], 'all', 'Violet Shield', { s: 0.96, rx: 0.1, rz: -0.05 }, { rx: 0.06, rz: 0.03 }],
  back: [[0.07, 0.42], 'all', 'Your back', { s: 0.98, rx: 0.1, rz: -0.05 }, { rx: 0.12, rz: 0.04 }], order: [[0.66, 0.4], 'all', '$199', { s: 0.9, rx: 0.12, rz: 0.05 }, { rx: 0.08, rz: -0.03 }] };
// (round 123) the new story's own places, parts and names
const MACBOX = [[0.67, 0.36], 'mac', 'Violet Agent', { s: 0.9, rx: 0.04, rz: 0 }, { s: 0.9, ry: 0.5, rx: 0.04 }];
const macB = (name, k = 0) => { const b = [...MACBOX]; b[2] = name; if (STMAC === 'alternate') b[0] = k % 2 ? [0.07, 0.36] : [0.67, 0.36]; return b; };   /* (alternate: the words at the other side of each window) */   /* (round 206: each step names its part of the window) */
const BOXN = { mac: macB('Violet Agent', 0), 'mac-models': macB('Models', 1), 'mac-missions': macB('Missions', 2), 'mac-build': macB('The emulator', 3), compile: [[0.64, 0.34], '', '', { s: 1.16, y: 0.2, rx: 0.05, rz: 0.02 }, { s: 1.16, y: 0.2, ry: -0.3, rx: 0.05 }], 'open-source': [[0.64, 0.36], '', '', { s: 1.06, rx: 0.03, rz: 0 }, { s: 1.06, ry: 0.12, rx: 0.03 }], missions: [[0.71, 0.34], 'missionFeed', '', MCAM.intro, MCAM.intro], 'missions-apps': [[0.66, 0.34], 'missionApps', 'Apps', MCAM.apps, MCAM.apps], 'missions-os': [[0.66, 0.34], 'missionOS', 'OS', MCAM.os, MCAM.os], 'missions-security': [[0.66, 0.34], 'missionSecurity', 'Security', MCAM.security, MCAM.security],
  home: [[0.07, 0.5], 'app', 'Your app', { rx: 0.06, rz: -0.03 }, { s: 1.0, y: -0.5, ry: 0.44, rx: 0.12, rz: -0.06 }], points: [[0.64, 0.34], 'row', 'Your game', { s: 1.14, y: 0.3, rx: 0.04, rz: 0 }, { s: 1.15, y: 0.6, ry: -0.36, rx: 0.1, rz: 0.04 }],
  proof: [[0.7, 0.3], 'chip', '', { rx: 0.06, rz: 0.02 }, { s: 1.05, y: 0, rx: 0.06 }], order: [[0.58, 0.4], 'all', `$${PRICE}`, { s: 1.1, ry: 0.04, rx: 0.02, rz: 0 }, { s: 1.1, ry: 0.03, rx: 0.02, rz: 0 }] };   /* (round 240: less turned, more of the screen) */   /* (round 238, the owner: "the phone is kind of too much leaning and too small ... more frontal") */
BOXN['order-again'] = BOXN.order;
BOXN['violet-os'] = BOXN['open-source'];
CH.forEach((c) => { const [say, part, pname, b, tour] = (NEW && BOXN[c.id]) || BOX[c.id]; Object.assign(c, { say, part, pname, b, tour }); });
const N = CH.length, K1 = CH.findIndex((c) => c.side), MATHI = CH.findIndex((c) => c.id === 'math'), SHI = CH.findIndex((c) => c.id === 'shield'), SECL = SHI >= 0 ? SHI : CH.findIndex((c) => c.id === 'proof'), OSI = CH.findIndex((c) => c.id === 'open-source'),   /* (SECL: the last of security's stages; the new story ends it with the proof) */ plain = (s) => s.replace(/<[^>]+>/g, '');
const words = (s) => s.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
const key = (c) => (c.key ? `<a class="key ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : '');

// ── how the handset moves (cam). Tables of poses, one a stage; between two stages the pose is between theirs.
//   s how near · y, xo up and sideways · ry, rx, rz its turn and tilts · scan seen through · cx, cy, foc: a part to put in the middle
const DEF = { s: 1, y: 0, xo: 0, ry: 0, rx: 0, rz: 0, scan: 0, xr: 1, cx: 0, cy: 0, foc: 0, band: 0, focus: 0, pulse: 0 }, VIEW = 22.9;
const focusOf = (c, near = 1, tilt = 1) => { const [x0, y0, x1, y1] = PARTS[c.part] || PARTS.all, whole = c.part === 'all' || c.part === 'screen' || c.part === 'missionFeed' || !!c.lock, s = whole ? c.b.s * (near > 1 ? 1.12 : 1) : clamp(Math.min(0.46 * VIEW / (y1 - y0), 11.5 / (x1 - x0)) * near, 1, 1.9 * near);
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

let lookBgMounted = false, lookBgLoading = false;
function ensureLookBackdrop() {
  if (lookBgMounted || lookBgLoading) return;
  lookBgLoading = true;
  backdrop(0.55);
  import('./ground.js').then(({ ground }) => { lookBgMounted = true; ground(); }).catch(() => { lookBgLoading = false; });
}
{ const bar = $('.bar'), set = () => bar.classList.toggle('over', scrollY > 8); addEventListener('scroll', set, { passive: true }); set(); }

// ── the page: a stretch of scroll for every stage; the words stand fixed and change with the stage (the running text is in the stage's own
// stretch and goes by with it). The settings: a choice [key, its name, what it belongs to] or a number '#key'
// The settings (round 90) are a panel: the way always at its head, and under it five leaves (words, phone, background, scroll,
// presets). On a leaf the settings stand in named groups, a row each: its name at the left, its choices or its slider at the right. Only
// what belongs to the way that is on is there.   A row: 'key' a choice · '#key' a number · '!ink' the colour well · [row, only] there only for …
const LABEL = { stxray: 'Studio: the x-ray', sttree: 'Studio: the tree by the buy key', stmac: 'Studio: the Mac app’s windows', stphone: 'Studio: the handset', stintro: 'Studio: Built different on a phone', compileview: 'compiles in seconds shows', design: 'design of the page', stbox: 'Studio: box', stfont: 'Studio: font', sthead: 'Studio: header', stmob: 'Studio: words on a phone', stground: 'Studio: ground', stgr: 'Studio: grain', os: 'screen colour', icons: 'icons', mend: 'last screen', mturn: 'turning', mfirst: 'opening → missions', story: 'story', ymove: 'up and down', nvlook: 'look', nvcol: 'mark’s colour', nvname: 'names', nvhover: 'pointer near', xtone: 'x-ray', scrgrade: 'screen', openlook: 'its look', boxgo: 'goes', boxjoin: 'line’s ends', lookfx: 'over the look', open: 'opening', ink: 'colour', arcshow: 'shows', arcdrop: 'sizes fall off', arcmove: 'moves', arctext: 'texts', arcset: 'set as', pfont: 'typeface', arcat: 'place', arcdir: 'bends', arcline: 'line', plook: 'look', ptext: 'texts', lnav: 'stages', tin: 'words come', tweight: 'weight', bigcase: 'letters', bigtext: 'texts', runat: 'place', runset: 'set as', runfx: 'words', runpast: 'read ones', runpic: 'pictures', pat: 'side', pmove: 'row', pfade: 'others', boxat: 'words stand', boxtext: 'texts', boxtype: 'words come', boxcur: 'cursor', boxlook: 'look', boxin: 'come in', boxmark: 'mark', boxline: 'joining line', cam: 'moves', runmove: 'with the text', xray: 'when', xlook: 'as', lit: 'light', hand: 'hand', handlook: 'as', handfrom: 'from', ground: 'ground', tone: 'tone', fgrain: 'grain', grainall: 'over everything', pic: 'picture', hold: 'stops', wheel: 'one turn of the wheel', navdir: 'wheel bends', keycol: 'marked in', keyreveal: 'screen comes', agentedge: 'the agent’s edge', keywave: 'liquid', shield: 'the Shield as', secview: 'handset', intro: 'at the start', hero: 'handset at the start', bigstart: 'starts', picfx: 'surface', film: 'film', rdlook: 'pattern', boxdot: 'line’s square', boxparts: 'box per part', boxfeed: 'makers listed', eq: 'written as', hi: 'colour', stay: 'skipping a stage', boxfit: 'width', xbody: 'plates', mob: 'words', mzoom: 'handset', mlook: 'box', mfade: 'lower end', mlabel: 'frame’s name', mnav: 'chapters', msnap: 'swipe', mfocus: 'focus box', navline: 'place' };
// what every setting does, in a sentence; it stands at the panel's foot while the pointer is on the setting
const HELP = { sttree: 'Studio, the top bar, beside the buy key: the owner’s Christmas tree in the OS’s rough marker (Faceplate, 8 Dec: a star, three tiers, garlands and baubles, bending in the wind), with snowflakes drawn by the same marker falling. tree hill (round 230): standing on a hill of snow, filled, its edge in the marker, as on tellviolet.com; tree snow: on a drawn mound of snow; tree: alone; tile: on a grey tile like an icon on Home, the ink black; exact: the team’s own (tellviolet.com); off.', stmac: 'Story tell, the Mac app (round 224, the windows square): kit (the section leaves the backdrop for the kit page’s white and its slide-through: each window on a card of its own soft colour, the words under it, the steps in the pill), below (the words under the windows, no box), above (over them), bare (under them, and no line round the window), beside (round 223: the windows going sideways, the one in front where the handset stands, the page’s own box beside it, nothing drawn over the window; on a phone the window at the top and the box at the foot), framed (round 221: the windows going sideways, the one in front where the handset stands, the page’s own box at the right with its line to a frame round the part of the window the step is about), slides (round 217: the windows in a row going sideways, the words under them on the page, the four steps named in a rail with a line under the one in front, the key beside), stack (the words stand on each window, the row going window to window) or alternate (on a desktop one window at a time, at the left then the right, the words beside it with the line; a phone always stacks). The page reloads.', stphone: 'Studio: the handset black (as it is made) or white (a light body and front).', stintro: 'Studio on a phone, the first words (Built different): melt (on the page itself, which melts into a blur under them) or box (in a box like the others).', compileview: 'Story tell, the stage Compiles in seconds: screen (the handset builds Violet OS, the seconds counting to 30) or x-ray (the handset seen through, its layers coming together one after another, light running through the boards).', stbox: 'What the words sit on, and so the frame round the part: wire blur (a square black frame, the page blurred inside it), wire (the frame alone), wire round (the frame with Studio’s corner, blurred inside), studio (Studio’s light tile, its corner, the black key) or studio blur (the same tile, see-through and blurred).', stfont: 'The face: site (the page’s earlier face: Favorit light headlines, Geist Mono words and keys), Favorit (light headlines), Space Mono, mix (Favorit headlines, Space Mono words) or SF Pro.', sthead: 'The bar at the top, always the kit page’s: kit (in the middle, with a menu of the stages) or kit full (the same the whole width). bare (round 230): no bar at all, as on tellviolet.com: the name at the left, the tree and the buy key at the right, the key a line with the price in a small tint.', stmob: 'The words on a phone: card (a box above the foot), sheet (the whole width at the foot, fading in from above) or strip (one compact line).', stground: 'With the design Studio: page (the ground of the background tab: its settings work), stone (a warm mid grey with a texture and grain, over the background tab), grain (a light grey with grain) or white.', stgr: 'How much grain the Studio ground has.', design: 'The whole page in another design. Studio is the OS’s new look: a white page, grey tiles for the words, one black key, thin rounded headlines; where the page points it lightens the rest instead of drawing a frame. Best with the screen in studio (the preset Studio sets both).', os: 'The colours of the handset’s screen: page (the page’s own look), or one of the OS’s themes; grey is the light grey with black ink of Claude 01.', icons: 'The icons on the handset’s Home: the OS’s own films (stencil: pieces of one width; slit lit: only the lit bars; marker rough: a torn marker line drawn twice), or the pixel pictures (block, bold, cells, line, dots).', mend: 'On a phone, the order: near, the handset larger and lower, its lower end melting into the ground behind the words; whole, the whole handset as before.', mgd: 'On a phone only: how bright the ground is (1: as on a desktop; under 1 darker, so the navy reads deep on a small bright screen).', msm: 'On a phone: how quickly the handset goes after the page when a chapter changes. Lower is softer and slower; 0 follows the page at once (as before).', mturn: 'On a phone: turn, the handset turns toward what each chapter is about, as on a wide window, so the eye is led to it; calm, it barely turns.', mfirst: 'On a phone: from the opening to the missions the page goes with your finger and does not snap (free), or it snaps there with one swipe as between the other chapters (snap).', mgr: 'On a phone only: how strong the grain is, the ground’s and the film over the window (1: as on a desktop, 0.5: half).', way: 'How the words are set: at the left, as pills, on a dial, large, as one running text, or in boxes.', ink: 'The colour of the words. Auto follows the ground: light words on a dark ground, dark on a light one.', '!ink': 'A colour of your own for the words; choosing one switches the colour to “own”.', '!hi': 'A colour of your own for what the handset picks out; choosing one switches the highlight to “own”.',
  arcshow: 'How many headlines are on the dial: all within reach · a ramp, each fainter and softer · only the next ones · the one alone.', arcdrop: 'How the sizes fall off from the headline that is on: step (it large, all others small) · ramp · soft (a gentler ramp) · tiers (three sizes) · flat (all one size).', ak: 'How small the other headlines are beside the one that is on.', arcmove: 'One by one: the dial goes to the next headline by itself, whatever the scroll does. With page: every bit of scroll turns the dial.', arctext: '2: headline and sentence. 1: the headline alone.',
  asz: 'The size of the headlines (and of the pills, when the dial is set as pills).', asub: 'The size of the sentence under the headline.', aw: 'How wide a headline may run before it breaks into the next line.', agap: 'The distance from one headline to the next along the dial.', arcset: 'What stands on the dial: large words, small monospace, or pills.', pfont: 'The typeface, from those installed on this Mac.',
  arcat: 'Where the dial stands: the middle of the window, its right part, or its left edge. The handset takes the other side.', adx: 'Moves the dial to the left or the right, in hundredths of the window’s width.', arcdir: 'Whether the dial bulges toward the handset or away from it.', abend: 'How tight the dial’s curve is: 1 is tight, higher numbers are flatter.', areach: 'How many headlines above and below the one that is on are still there.', arcline: 'What is drawn along the dial: ruler ticks, a fine line with dots, dots alone, or nothing.',
  plook: 'The pills’ look: glass, filled, a line only, or square blocks.', ptext: 'What a pill carries: headline and sentence, the headline alone, or the stage’s name too.', psz: 'The pills’ type size.', pon: 'How large the headline is in the pill that is open.', prad: 'How round the pills’ corners are.',
  lsz: 'The headline’s size.', lsub: 'The sentence’s size.', lw: 'How wide the block of words is, and so where the lines break.', tweight: 'The headline’s weight.', tin: 'How the words arrive: as one block out of a blur, word by word out of a blur, or word by word rising.', lgap: 'The distance from the headline to its sentence.', lkey: 'The distance from the sentence to the key under it.', ltop: 'How high in the window the words stand.',
  bsz: 'The size of the large words.', bw: 'How wide the large words may run before they break.', blh: 'The distance between their lines.', bigcase: 'As written, or in capitals.', bigstart: 'Behind: the page opens with “Built different” large behind the handset in the middle; with the first scroll the handset goes to the right and the words come at the left. Side: it opens with the words at the left.', btop: 'How high in the window the words stand.', bigtext: '1: the large words alone. 2: with the sentence under them.',
  lnav: 'The list of the stages at the right: a ladder of rungs, a wheel that turns with the page, a ruler, dots, the names alone, or nothing.', navdir: 'Which way the wheel bulges: out toward the page, or in toward the window’s edge.', nbend: 'How tight the wheel is curved: small numbers are tight.', nsz: 'The type size of the stages’ names.', ngap: 'The distance from one stage’s name to the next.',
  runat: 'The running text at the left beside the handset, or in the middle under it.', runset: 'Flow: all of it, going by. One: only the paragraph that is being read. Small: a narrow column in small type.', rsz: 'The running text’s size.', rw: 'How wide its column is.', runfx: 'How a word is reached: it turns dark, comes out of a blur, or rises.', runpast: 'What becomes of what has been read: dimmed, gone, or left as it is.', runpic: 'The small block pictures inside the text.', runmove: 'Whether the handset drifts a little as the text is read.',
  pat: 'The pills at the right or the left of the window.', pmove: 'Still: the row stands. Scroll: the open pill stays in the middle and the row goes by. Wheel: the others also bend away from it.', pfade: 'Whether the other pills grow fainter with their distance.', pgap: 'The gap between two pills.', pw: 'How wide the row of pills is.',
  boxdot: 'The small square where the joining line leaves the mark: there, or not.', boxparts: 'While the handset is taken apart (at the start with “assemble”, and for security with “apart”), every part gets a scan box of its own. Flash: the boxes come in the accent, some blink, and soften to white.',
  boxat: 'Where the words’ box stands: at the sides (alternating), right by the mark on the handset, or as a log at the window’s foot.', boxtext: '2: headline and sentence. 1: the headline alone.', boxtype: 'How the headline arrives: typed letter by letter, word by word, decoded out of other letters, or simply there.', boxcur: 'The mark at the place where it is being typed.', bxt: 'How many letters a second are typed.',
  boxlook: 'The words’ box: a line (the ground’s grain shows through) · clean (filled with the ground’s colour, no grain) · glass, frost, smoke, clear (four kinds of glass) · corners alone · filled with the ink.', boxin: 'How the boxes arrive: out of a blur, settling from a little too large, growing from small, from the side, or unfolding.', bxs: 'The type size in the boxes.', bxl: 'The distance between the lines.', bxp: 'The room between the words and the box’s edge.', bxw: 'How wide the words’ box is.', boxmark: 'The mark on the handset: a whole box, its corners, its corners with a cross, or none.', boxline: 'A line from the mark to the words’ box: none, straight from corner to corner, or with two right angles.',
  open: 'How the page begins. Main: as the main page does, the handset large and turned a little, in the scanner’s picture with its screen seen through. Plain: the handset as it stands in the next stages.',
  story: 'The page’s story. New: the team’s page of 7 December, missions first, its words. Previous: the story of the rounds before (Sentinel, the Shield, the back). The page loads again.',
  ymove: 'When the handset goes up or down. Needed: it stays where it is while what is spoken of lies near the window’s middle, and moves only as far as it must. Centre: every part is brought to the middle exactly, as before.',
  nvlook: 'The navigation line at the right edge: the arc’s thin lines, a ruler of equal lines, a fine line with a small square, or squares alone.',
  nvcol: 'The colour of the mark that shows where the page is: the phone’s highlight, white, or a colour of its own.',
  nvname: 'On: the name of the stage the page is at, beside the mark. Hover: only the name of the stage the pointer is at, beside its own line. Off: no names.',
  nvx: 'How much nearer the line its names stand (0: as before, at the left of the longest line).', nvhover: 'What the lines do when the pointer comes near. Snap: a mark glides to the nearest stage and that stage is named. Magnet: they turn towards it, as filings to a magnet, the nearest most. Reach: they grow towards it. Off: nothing.',
  nvw: 'How heavy the lines are (lines, ruler and arc).', nvt: 'How long the stages’ lines are; the fine lines between are half as long.', nvo: 'How bright the fine lines between the stages are.', nvh: 'How tall the line is, as a part of the window’s height.', nvr: 'How far along the line the pointer is answered, in points: small, only the line under it; large, a wide wave.',
  xtone: 'The scanner’s picture of the handset (security, the side key): white and clear, so the ground is seen through it, or a black body with light lines.',
  scrgrade: 'The screen’s letters: soft (their edges eased, as since round 98) or crisp (hard edges, as on the main page).',
  openlook: 'The handset in the opening: white and seen through, or the dark scanner’s picture of the main page.',
  boxgo: 'How the mark goes to another part. Glide: the same box moves there and takes its size. Appear: on a new stage it leaves softly and appears on the new part (within a stage it still glides).',
  boxjoin: 'The line’s ends when the corners it joins change, as when the window is resized. Corner: at once. Glide: they go there.',
  lookfx: 'A surface over the look’s own ground (ground: look): flowing, in blocks, or a passing beam.',
  px: 'Moves the handset to the left or the right, for every stage.', cam: 'How the handset moves from stage to stage. Orbit turns it far; focus goes near the part that matters; orbit focus and orbit macro do both; calm turns one way; tour takes an angle for each stage; desk lays it down.', intro: 'How the page opens. Assemble: near the handset taken apart into all its parts, in the scanner’s picture; with the scroll they come together one after the other while the view goes round it. Gather: the same from farther off and from its side, the whole row of parts in the window, the view coming nearer as they come in. None: the whole handset.', mob: 'On a phone: where the words stand. At the foot · at the top · by the part that is spoken of, on the handset · mix: by the part, but a box with a key or a list (the order, buy, Verify) at the foot, the whole width · above: right on top of the frame, touching it · over: on top of the frame and as wide as it, the two joined into one · tag: the words right over the frame, without a box, in place of the frame’s name · auto: at the foot, or at the top when what is spoken of lies low on the handset.', mzoom: 'Whole: the handset is seen whole, a frame shows what is spoken of. Near: a little nearer to that part. Guide: the view goes to the part and brings it to the middle, as on a wide window.', mlook: 'The words’ box on a phone: filled with the ground’s colour, a line alone, four kinds of glass, corners, filled with the ink, or no box and larger words.', mnav: 'The chapters: a fine line with a tick each at the right or the left edge (drag it to go through), two keys at the foot, or nothing.', msnap: 'Page: one swipe is one chapter. Soft: the page comes to rest on a chapter when it is near. Off: it scrolls freely.', mfocus: 'Everything outside the frame a little blurred and darker; how much, with the two sliders under it.', mapart: 'On a phone, from the leaderboard into security: how far the handset comes apart into its parts (0: whole). It turns a little so they are seen.', mfb: 'How blurred everything outside the frame is (focus box on).', mfd: 'How much darker everything outside the frame is (focus box on).', mfade: 'The handset’s lower end, over the words: as it is, melting into the ground, or behind a soft blur.', mlabel: 'The name of what a frame is on, written on the frame.', navline: 'A fine line with a tick for every stage: point at it to read the stages, press to go to one, drag to go through the page. Along the foot, along the head, or at the right edge.', xbody: 'How the scan shows what little stands in its way (the frame, the back, the glass). Plate: as dark plates. Clear: let through, so only what is dense is drawn. Half: between the two.', boxfit: 'Fit: a box is as wide as its words need, with a little room at the right, and never wider than the width set below. Fixed: every box has the width set below.', stay: 'What happens when you scroll on before a stage has played. Soft: the view stays on the stage, which plays on a little faster, and gives way only when you have scrolled well past it. Full: it stays until the stage has played. Off: the view is where the page is, and the stage is cut short.', eq: 'How the proof’s two rules are written in the kernel’s box. Chalk: broad and full. Scratch: a hard piece drawn fast, its line doubled. Dust: the chalk’s side, wide and soft.', hi: 'The colour of what the handset picks out: the kernel, the processor, the side key’s glow, the laser on the back. One of the looks’ accents, or the look’s own.', boxfeed: 'At “Get every app others build”: the makers and what they built are listed in the words’ box, each as their app arrives in the Store.', keyreveal: 'After the two presses. Liquid: the handset stays seen through until the liquid from the key has covered it and made its screen. Fade: the handset turns real while the liquid comes.', agentedge: 'How the agent listens and works on the screen: the liquid along the screen’s edge, as the phone’s own design draws it (poured out of the droplet at the side key, swelling with the voice), or the dots in the upper corners.', keywave: 'The liquid’s colour as it floods the screen: white, black (the system’s own), or the accent.', keyz: 'How near the handset comes for the two presses of the side key.', keycol: 'The side key’s mark while it is pressed: white (the words’ colour) or the accent.',
  xray: 'When the handset is seen through: in the turns between two stages · for the opening and the side key · its body always · never · wholly (the screen too).', xlook: 'Seen through as the scanner’s picture, as a line drawing, or as glass.', scr: 'How whole the screen stays while the body is seen through: 1 is solid, 0 lets it go with the rest.', shield: 'How the Shield is shown in the handset: the scanner’s sheet passing through · something caught and marked · in a thermal palette · in a spectrum.', secview: 'For the security stages: the handset whole, or taken apart into all its parts, which leave one after the other (seen through, without its screen).', lit: 'The light on the handset: even · a pool that passes over it · lit from behind (rim) · low.',
  ground: 'The page’s ground: the look’s own · a flat colour · a sheet with a surface (matte, flow, mosaic, beam) · e-ink, a pattern that grows by itself · a picture · a film.', picfx: 'What lies over the picture or film: nothing (plain), light drifting over it (flow), a mosaic of its own colours, or a band of light passing.', film: 'Which film plays as the ground: “How to Use the Dial Phone” (1927) and “Just Imagine” (1947), both public domain from the Prelinger Archives, or the project’s own two.', gblur: 'How far out of focus the picture or film is.', gdim: 'How much the picture or film is darkened, so the words stay readable.', rdlook: 'The kind of pattern that grows: mazes, spots, worms, waves; or your own feed and kill.', rdf: 'Feed: how fast the pattern is fed. With kill it decides what grows; small changes change everything.', rdk: 'Kill: how fast the pattern dies off. A little more and it breaks into spots; a little less and it fills the ground.', rdz: 'How large the pattern is on the page.', tone: 'The colour of a sheet with a surface.', fgrain: 'How much film grain lies on the sheet.', hero: 'The handset at the opening. Orbit: it turns round by itself and, each time it stands on edge, changes how it is seen (the scanner’s picture, that with its screen, itself); it leans toward the pointer. Apart: the same, taken apart. Rise: it comes up the page first. Near: larger, as on the main page. Still: as before.', hspin: 'How fast the opening’s handset turns round (1: a turn in 14 seconds; 0: it stands, and only leans to the pointer).', hcur: 'How much the opening’s handset leans toward the pointer.', ghue: 'The ground’s colour turned round the colour wheel, in degrees (0: as the tone has it).', gsat: 'How saturated the ground is (1: as the tone has it, 0: grey).', glit: 'The ground lighter or darker.', gdep: 'How much the ground falls off toward one side (0: none).', gang: 'Which way the ground falls off, in degrees (90: toward the foot).', msz: 'The mosaic’s squares: how large, in points.', mam: 'How strongly the mosaic’s squares differ in light (0: none; 1: as it was).', msp: 'How fast the mosaic’s light moves (0: it stands still).', dwell: 'Seconds the page stays on a stage before a turn of the wheel or a swipe takes it on (so a stage cannot be skipped by accident; 0: at once).', grainall: 'Film grain over the whole window, the handset and the words too: off, fine (smaller and fainter than the sliders say), soft (as the sliders say), or film (stronger and coarser). It moves as film grain does.', ga: 'How strong the grain over everything is.', gs: 'How large its grains are: small numbers give the finest grain the screen can show.', pic: 'Which picture is the ground.', hold: 'Rest: the page comes to rest on every stage. Free: it stops wherever the scroll stops.', wheel: 'Stage: one turn of the wheel or one swipe on the trackpad goes to the next stage, never two (as on the team’s page). Missions: so only from the opening through the missions, as the team’s page does. Free: the browser’s own scroll.', pace: 'How much scroll a stage takes, in screens.' };
const PANEL = [
  ['words', [['Design of the page', '', ['design', 'stphone', 'stintro', 'stbox', 'stfont', '#stfh', '#stfs', 'sthead', 'stmob', 'stground', '#stgr', '#stlum', '#stwarm', '#sttex']], ['Colour', '', ['ink', '!ink']], ['Highlight on the phone', '', ['hi', '!hi']], ['Kernel’s equation', 'box', ['eq']],
    ['What shows', 'arc', ['arcshow', 'arcdrop', '#ak', 'arcmove', 'arctext']], ['Type', 'arc', ['#asz', '#asub', '#aw', '#agap', 'arcset', ['pfont', 'font']]], ['Dial', 'arc', ['arcat', '#adx', 'arcdir', '#abend', '#areach', 'arcline']], ['Pills on the dial', 'arcpill', ['plook', 'ptext', '#psz', '#pon', '#prad']],
    ['Type', 'left', ['#lsz', '#lsub', '#lw', 'tweight', 'pfont', 'tin']], ['Spacing', 'left', ['#lgap', '#lkey', '#ltop']],
    ['Type', 'big', ['#bsz', '#bw', '#blh', 'tweight', 'bigcase', 'pfont', 'tin']], ['Place and texts', 'big', ['bigstart', '#btop', 'bigtext']], ['List of the stages', 'caps', ['lnav', 'navdir', '#nbend', '#nsz', '#ngap']],
    ['Text', 'run', ['runat', 'runset', '#rsz', '#rw']], ['Reading', 'run', ['runfx', 'runpast', 'runpic']],
    ['Row', 'pills', ['pat', 'pmove', 'pfade', '#pgap', '#pw']], ['Pill', 'pills', ['plook', 'ptext', '#psz', '#pon', '#prad', 'pfont']],
    ['Words', 'box', ['boxat', 'boxtext', 'boxtype', 'boxcur', '#bxt', 'pfont']], ['Boxes', 'box', ['boxlook', 'boxin', 'boxfit', '#bxs', '#bxl', '#bxp', '#bxw']], ['On the phone', 'box', ['boxmark', 'boxgo', 'boxline', 'boxdot', 'boxparts']]]],
  ['phone', [['Compiles in seconds', '', ['compileview']], ['The screen', '', ['os', 'icons']], ['At the start', '', ['hero', '#hspin', '#hcur', 'open', 'openlook', 'intro']], ['Place and movement', '', ['#px', 'cam', 'ymove', '#yb', ['runmove', 'run']]], ['Side key', '', ['agentedge', '#keyz', 'keycol', 'keyreveal', 'keywave']], ['Seen through', '', ['xray', 'xlook', 'xtone', 'xbody', '#scr', 'scrgrade']], ['Security', '', ['shield', 'secview']], ['Light', '', ['lit']]]],
  ['background', [['Ground', '', ['ground', '#ghue', '#gsat', '#glit', '#gdep', '#gang', 'grainall', '#ga', '#gs', 'lookfx', '#msz', '#mam', '#msp', ['tone', 'tone'], ['pic', 'pic'], ['film', 'film'], ['picfx', 'tex'], ['#gblur', 'tex'], ['#gdim', 'tex'], ['fgrain', 'field']]], ['Pattern', 'react', ['rdlook', '#rdf', '#rdk', '#rdz']]]],
  ['scroll', [['Scroll', '', ['wheel', '#dwell', 'hold', '#pace', 'stay']], ['Navigation line', '', ['navline', 'nvlook', 'nvhover', 'nvname', '#nvb', '#nvh', '#nvt', '#nvw', '#nvo', '#nvl', 'nvcol', '#nvx', '#nvm', '#nvr']]]],
  // (round 117) everything that counts on a phone, in one place; on a phone this tab and the presets are the only ones shown
  ['mobile', [['Design of the page', '', ['design', 'stphone', 'stintro', 'stbox', 'stfont', '#stfh', '#stfs', 'sthead', 'stmob', 'stground', '#stgr', '#stlum', '#stwarm', '#sttex']], ['The screen', '', ['os', 'icons']], ['Focus: leading the eye', '', ['mzoom', 'mturn', '#msm', 'mfocus', '#mfb', '#mfd']], ['Words', '', ['mob', 'mlook', 'boxin']], ['Handset', '', ['mend', '#mapart', 'mfade', 'open', 'openlook']], ['Frame', '', ['mlabel', 'boxmark']], ['Ground on a phone', '', ['#mgd', '#mgr']], ['Chapters', '', ['mfirst', 'mnav', 'msnap', 'nvlook', 'nvname', 'nvhover', '#nvh', '#nvt', '#nvw', '#nvo', '#nvl', '#nvx']], ['Ground and colour', '', ['ground', '#ghue', '#gsat', '#glit', '#gdep', '#gang', 'grainall', '#ga', '#gs', 'lookfx', '#msz', '#mam', '#msp', ['tone', 'tone'], 'ink', 'hi']]]],
  // (round 118, the owner: "a tab called new, so I can take a look at the new settings" · round 120: "all new settings always also located there")
  // THE RULE: every setting that is added goes into its own tab AND into this one, with its group; it leaves this tab once the owner has seen it and the
  // work is pushed
  ['new', [['Studio: the x-ray: light (as before), dark, pale (round 263) or white (round 264)', '', ['stxray']], ['Studio: the bar at the top: kit, kit full, or bare (no bar, as on tellviolet.com)', '', ['sthead']], ['Studio: film grain over everything', '', ['#stog']], ['Studio: the ground (its colour, grain and texture)', '', ['stground', '#stgr', '#stlum', '#stwarm', '#sttex']], ['Studio: the face and the size of the words', '', ['stfont', '#stfh', '#stfs']], ['Studio: the tree by the buy key', '', ['sttree']], ['Studio: the Mac app’s windows', '', ['stmac']], ['Studio: the handset, and Built different on a phone', '', ['stphone', 'stintro']], ['Compiles in seconds: the screen or the handset seen through', '', ['compileview']], ['Story: tell = the team’s new order (tellviolet.com)', '', ['story']], ['Design of the page (Studio)', '', ['design', 'stphone', 'stintro', 'stbox', 'stfont', '#stfh', '#stfs', 'sthead', 'stmob', 'stground', '#stgr', '#stlum', '#stwarm', '#sttex']], ['The screen: its colour and icons', '', ['os', 'icons']], ['Phone: the last screen', '', ['mend']], ['Phone: leading the eye', '', ['mzoom', 'mturn', '#msm', 'mfocus', '#mfb', '#mfd']], ['Opening to missions on a phone', '', ['mfirst']], ['Ground on a phone', '', ['#mgd', '#mgr']], ['Ground colour', '', ['ground', 'tone', '#ghue', '#gsat', '#glit', '#gdep', '#gang']], ['Part boxes, flashing', '', ['boxparts', 'hi']], ['New grounds (from your pictures)', '', ['ground', 'tone', 'fgrain']], ['The agent on the screen', '', ['agentedge']], ['One turn, one stage', '', ['wheel', '#dwell']], ['On a phone: words and chapters', '', ['mob', 'mnav', 'nvlook', 'nvname', 'nvhover', '#nvh', '#nvt', '#nvw', '#nvo', '#nvl']], ['Mosaic', '', ['lookfx', '#msz', '#mam', '#msp']], ['The handset at the start', '', ['hero', '#hspin', '#hcur']], ['Grain over everything', '', ['grainall', '#ga', '#gs']], ['The frame and its line', 'box', ['boxgo']], ['Story', '', ['story']], ['Up and down', '', ['ymove', '#yb']], ['The handset’s picture', '', ['xtone', 'scrgrade']], ['The opening', '', ['open', 'openlook']], ['Navigation line', '', ['navline', 'nvlook', 'nvhover', 'nvname', '#nvb', '#nvh', '#nvt', '#nvw', '#nvo', '#nvl', 'nvcol', '#nvx', '#nvm', '#nvr']], ['Over the look’s ground', '', ['lookfx']], ['On a phone', '', ['mob', 'mlook', 'mzoom', '#mapart', 'mfade', 'mlabel', 'mfocus', '#mfb', '#mfd', 'mnav', 'msnap']]]],
];
const LKEYS = ['way', ...new Set(PANEL.flatMap(([, gs]) => gs.flatMap(([, , rows]) => rows.map((r) => (Array.isArray(r) ? r[0] : r)).filter((r) => !/^[#!]/.test(r)))))];
const rowHtml = (r) => { const [x, only] = Array.isArray(r) ? r : [r, ''], oc = only ? ` only-${only}` : '';
  if (x === '!hi') return '<label class="set-r" data-h="!hi"><span class="set-l">own colour</span><span class="set-c"><input type="color" id="one-hi" value="#ff3b1f"></span></label>';
  if (x === '!ink') return '<label class="set-r" data-h="!ink"><span class="set-l">own colour</span><span class="set-c"><input type="color" id="one-ink" value="#ffffff"></span></label>';
  if (x[0] === '#') { const [k, name, min, max, step] = NUMS.find((n) => n[0] === x.slice(1)); return `<label class="set-r${oc}" data-h="${k}"><span class="set-l">${name}</span><span class="set-c"><input type="range" data-n="${k}" min="${min}" max="${max}" step="${step}" value="${num[k]}"><output>${num[k]}</output></span></label>`; }
  return `<div class="set-r${oc}" data-h="${x}"><span class="set-l">${LABEL[x] || x}</span><div class="layouts named" data-layouts="${x}" data-label="${LABEL[x] || x}"></div></div>`; };
const buildSetHtml = () => `<div class="set-top"><button type="button" class="one-set-key" aria-expanded="false">settings</button><div class="layouts named" data-layouts="way" data-label="way"></div><button type="button" class="set-side" aria-label="Move the settings to the other side of the window">move</button></div>
  <div class="set-body"><div class="set-tabs" role="tablist">${[...PANEL.map((t) => t[0]), 'presets'].map((t) => `<button type="button" role="tab" data-tab="${t}">${t}</button>`).join('')}</div>
  ${PANEL.map(([tab, gs]) => `<div class="set-pane" data-pane="${tab}">${gs.map(([name, only, rows]) => `<section class="set-g${only ? ` only-${only}` : ''}"><h3>${name}</h3>${rows.map(rowHtml).join('')}</section>`).join('')}</div>`).join('')}
  <div class="set-pane" data-pane="presets"><section class="set-g"><h3>This view as a link</h3><div class="one-share"><button type="button" data-sharelink>make a link to this view</button><button type="button" data-sharelink="clean">… without the settings</button><input class="one-share-url" readonly aria-label="Link to this view" placeholder="the link comes here"><span class="one-share-say" aria-live="polite"></span></div></section><section class="set-g"><h3>Default</h3><div class="one-def"><button type="button" data-default>save all as the default</button><button type="button" data-todefault>back to the default</button><span class="one-def-say" aria-live="polite"></span></div></section><section class="set-g"><h3>Ready-made</h3><div class="one-pre-list set-built"></div></section><section class="set-g"><h3>Yours</h3><div class="one-pre"><span class="one-pre-list"></span><input type="text" maxlength="18" placeholder="name it" aria-label="Name of the preset"><button type="button" data-save>save</button></div></section></div><p class="set-help" aria-live="polite"></p></div>`;
const oneHost = $('#one');
{
  const preSecs = $$('.one-ch', oneHost);
  const canReuse = preSecs.length === CH.length && CH.every((c, k) => preSecs[k].id === `ch-${c.id}`);
  const runHtml = (c) => `<p class="one-run">${words(c.h)}${c.ico ? ` <canvas class="w one-ic" data-px="${c.ico}" width="64" height="64" aria-hidden="true"></canvas>` : ''} ${words(plain(TELL ? String(c.bp ?? c.p).replace(/<br\s*\/?>/g, ' ') : c.p))}${c.key ? ` <a class="key w ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : ''}</p>`;
  const restHtml = `<div class="one-caps">${CH.map((c, i) => { const h = c.big ? `<span class="h-std">${words(c.h)}</span><span class="h-big">${words(c.big)}</span>` : words(c.h); return `<div class="one-say" data-i="${i}">${i ? `<h2>${h}</h2>` : `<h1>${h}</h1>`}<p>${c.p}</p>${key(c)}</div>`; }).join('')}</div>`
    + `<div class="one-arc"><i class="arc-ring"></i>${Array.from({ length: (N - 1) * 4 + 1 }, (_, j) => `<span class="arc-tk${j % 4 ? ' minor' : ''}" data-d="${j / 4}"><i></i></span>`).join('')}${CH.map((c, i) => `<div class="arc-it" data-i="${i}"><div class="arc-in"><a href="#ch-${c.id}"><h2>${c.h}</h2></a><div class="arc-more"><p>${c.p}</p>${key(c)}</div></div></div>`).join('')}</div>`
    + '<div class="one-box" id="one-box"></div>'
    + `<ol class="one-pills">${CH.map((c, i) => `<li data-i="${i}"><a href="#ch-${c.id}"><b>${c.nav}</b><span><strong>${c.h}</strong><em>${plain(c.p)}</em></span></a></li>`).join('')}</ol>`;
  if (canReuse) {
    preSecs.forEach((sec, k) => { const c = CH[k]; sec.setAttribute('aria-label', c.nav); if (c.long) sec.style.setProperty('--long', String(c.long)); else sec.style.removeProperty('--long'); sec.innerHTML = runHtml(c); });
    oneHost.insertAdjacentHTML('beforeend', restHtml);
  } else {
    oneHost.innerHTML = CH.map((c) => `<section class="one-ch" id="ch-${c.id}" aria-label="${c.nav}"${c.long ? ` style="--long:${c.long}"` : ''}>${runHtml(c)}</section>`).join('') + restHtml;
  }
}
const osChapter = document.getElementById('ch-violet-os');
const osIndex = CH.findIndex(c => c.id === 'violet-os');
if (osChapter) osChapter.append(violetOS);
// (round 202, the owner: "below the order, a small arrow that says you can scroll further; then, as short as the rest, the Mac companion app with
// a demo of how it works (open it, connect your Violet phone, start building with your own tools or the frontier models) and its download; then
// the order once more, with the phone") After the story (story "tell"): the Mac app comes up over the page like a sheet; the order after it stands
// over the handset itself, which is still there at its order pose. The demo is the app's own screens (VioletOS companion/mac/screenshots), one
// after the other in a window; the step that is shown is the one lit, and a step pressed shows its screen.
let secsEl = null, macWin = null, moreEl = null, macDemoApi = null, macXApi = null, stageEl = null, macWhite = null; const macK = { s: null, v: 0 }; const MACI = [CH.findIndex((c) => c.mac), CH.length - 1 - [...CH].reverse().findIndex((c) => c.mac)];
// what each of the app's screens is about, as a part of the window to frame (x0, y0, x1, y1 of the screen): the question, the pairing code, the AI it builds with, your apps
const MACFOCUS = [[0.33, 0.22, 0.95, 0.72], [0.39, 0.34, 0.61, 0.73], [0.55, 0.84, 0.8, 0.97], [0.3, 0.29, 0.86, 0.56]];
window.__macFocus = MACFOCUS;
const MACSTEPS = [['open', 'Open Violet Agent.', 'On your Mac, free.'], ['connect', 'Connect your Violet phone.', 'Scan its code once.'],
  ['build', 'Start building.', 'With a model on your Mac, or the AI you already use: ChatGPT, Claude, Codex.'], ['apps', 'It lands on your phone.', 'Every app you make, in one place.']];
if (TELL && MACI[0] >= 0) { macDemoApi = macFloat(document.body); window.__macRect = macDemoApi.focus; }   /* (round 268: one window, floating; src/macfloat.js) */ macWin = macDemoApi ? macDemoApi.el : null; moreEl = document.querySelector('.st-more'); stageEl = document.getElementById('stage');   /* (round 206: the app's window, live: src/macfloat.js) */
const STMENU = [['FAQ', 'https://tellviolet.com/about-violet/', 'about Violet'], ['Mac app', 'https://tellviolet.com/download/', 'macOS, free'], ['GitHub', 'https://github.com/Immortal-Protocols/VioletOS', 'the source']];   // (the team's page: About Violet answers the questions; there is no FAQ page of its own)
// (round 195) the kit page's header for Studio: a menu (three squares) in the bar that opens the list of the stages; shown only with the design studio
// (round 220, the owner: "next to the buy button the exact animation of the Christmas thing … then redesign it in our icon style, the rough marker")
// the team's tree (tellviolet.com: a striped pine, its mound of snow, flakes falling) as it is, and the same scene drawn by the OS's marker: the pine
// and the mound in two passes with a torn edge, three boil frames at 8 a second, the tree bending from its root; the flakes are drawn circles
{ const bar = document.querySelector('.bar'), buy = bar && bar.querySelector('.key.buy'); if (buy) {
    // (round 221, the owner: "the Christmas tree should be the one we already designed … the snow not circles, it is not in our rough design … give me
    // 3 options") the tree is his (src/fp/src/icons/tree.js, ten frames of the wind), each frame drawn by the OS's marker; the flakes are drawn by it too
    const TF = treeFrames(10).map((d, k) => {
      const starEnd = d.indexOf('Z') + 1;
      const tree = artMarkerSeed(d.slice(starEnd).trim(), [], k % 3).m;
      const star = artMarkerSeed(d.slice(0, starEnd), [], k % 3).m;
      return `<g class="st-pine">${tree}</g><g class="st-star">${star}</g>`;
    }), FLAKE = artMarkerSeed('M50 33 L50 67 M35 41 L65 59 M35 59 L65 41', [], 2).m, MOUND = artMarkerSeed('M2 93 C 24 90 40 83 58 82 C 76 81 88 87 98 93', [], 4).m;
    const tree = (cls) => `<span class="st-tf ${cls}">${TF.map((m, k) => `<svg viewBox="0 0 100 100" style="--k:${k}" aria-hidden="true">${m}</svg>`).join('')}</span>`;
    const h01 = (i, s) => { const x = Math.sin((i + 1) * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
    const flakes = (n) => Array.from({ length: n }, (_, i) => { const fall = 4.4 + h01(i, 1) * 3.8, phase = -((i + h01(i, 2) * 0.85) / n) * fall, x = 4 + ((i + h01(i, 3) * 0.7) / n) * 88, sway = (h01(i, 4) - 0.5) * 9, sc = 0.65 + h01(i, 5) * 0.45; return `<svg class="st-fl" viewBox="30 30 40 40" style="--x:${x.toFixed(1)}%;--fall:${fall.toFixed(2)}s;--phase:${phase.toFixed(2)}s;--sway:${sway.toFixed(1)}px;--sc:${sc.toFixed(2)};--spin:${i % 2 ? 1 : -1}" aria-hidden="true">${FLAKE}</svg>`; }).join('');
    const xfl = (n) => Array.from({ length: n }, (_, i) => `<i class="holiday-flake" style="--x:${((i * 37) % 92) + 4}%;--fall:${(5.9 + ((i * 7) % 9) * 0.3).toFixed(2)}s;--phase:-${((i * 13) % 80) / 10}s"></i>`).join('');
    const HILL = artMarkerSeed('M2 94 C 16 62 34 40 52 40 C 70 40 86 60 98 92', [], 5).m;
    buy.insertAdjacentHTML('beforebegin', `<span class="st-tree" aria-hidden="true"><span class="st-v st-v-hill"><svg class="st-hill" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="st-hill-fill" d="M2 96 C 16 62 34 41 52 41 C 70 41 86 60 98 94 L98 100 L2 100 Z"/>${HILL}</svg>${tree('st-tf-hill')}${flakes(16)}</span><span class="st-v st-v-snow">${tree('st-tf-snow')}<svg class="st-mound" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${MOUND}</svg>${flakes(14)}</span><span class="st-v st-v-tree">${tree('')}${flakes(11)}</span><span class="st-v st-v-tile">${tree('')}${flakes(10)}</span><span class="st-v st-v-exact"><span class="buy-holiday-tree">${xfl(27)}<i class="holiday-mound"></i></span></span></span>`); const slot = bar.querySelector('.hero-tree-slot'); if (slot) slot.remove(); } }
{ const bar = document.querySelector('.bar'); if (bar) { bar.insertAdjacentHTML('beforeend', `<button type="button" class="st-menu" aria-expanded="false" aria-label="More: FAQ, the Mac app, GitHub"><i></i><i></i><i></i></button><nav class="st-list" hidden>${STMENU.map(([t, u, d]) => `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}><span>${t}</span><small>${d}</small></a>`).join('')}</nav>`);   /* (round 202, the owner: "I don't want the chapters, just a link to the FAQ, to the Mac companion app to download it, and to the GitHub") */
  const b = bar.querySelector('.st-menu'), l = bar.querySelector('.st-list'), shut = () => { l.hidden = true; b.setAttribute('aria-expanded', 'false'); };
  b.addEventListener('click', () => { const open = l.hidden; l.hidden = !open; b.setAttribute('aria-expanded', String(open)); }); l.addEventListener('click', (e) => { if (e.target.closest('a')) shut(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); }); addEventListener('pointerdown', (e) => { if (!bar.contains(e.target)) shut(); }); } }
$('#one-nav').innerHTML = `<ol>${CH.map((c) => `<li><a href="#ch-${c.id}"><span>${c.nav}</span><i></i></a></li>`).join('')}</ol>`;
const secs = $$('.one-ch'), links = $$('#one-nav a'), navOl = $('#one-nav ol'), navLi = $$('#one-nav li'), says = $$('.one-say'), pills = $$('.one-pills li'), pol = $('.one-pills');
if (TELL) {
  const openingScenes = secs.slice(0, osIndex);
  let gesture;
  addEventListener('touchstart', (event) => {
    gesture = null;
    if (innerWidth >= 821 || lay.design !== 'studio' || lay.msnap !== 'page' || event.touches.length !== 1 ||
        (event.target instanceof Element && event.target.closest('input, textarea, select, button, form, .hero-updates, .hu-field, .one-set, dialog, .st-macwin'))) return;
    // Leave the taller OS comparison scrollable until its final line is visible.
    const atEnd = Math.abs(osChapter.getBoundingClientRect().bottom - innerHeight) < 16;
    const scene = atEnd ? osIndex : openingScenes.findIndex((section) => Math.abs(section.getBoundingClientRect().top) < 16);
    if (scene < 0) return;
    const { clientX, clientY } = event.touches[0];
    gesture = { scene, clientX, clientY, upward: false };
  }, { passive: true });
  addEventListener('touchmove', (event) => {
    if (!gesture || event.touches.length !== 1 || !event.cancelable) { gesture = null; return; }
    const { clientX, clientY } = event.touches[0];
    const distance = gesture.clientY - clientY;
    if (!gesture.upward && (distance < 0 || Math.abs(clientX - gesture.clientX) > Math.abs(distance))) {
      gesture = null;
      return;
    }
    if (distance > 0 || gesture.upward) {
      event.preventDefault();
      gesture.upward = true;
    }
  }, { passive: false });
  addEventListener('touchend', (event) => {
    const swipe = gesture;
    gesture = null;
    if (!swipe?.upward || swipe.clientY - event.changedTouches[0].clientY < 24) return;
    const next = secs[swipe.scene + 1];
    if (next) next.scrollIntoView({ block: 'start', behavior: still ? 'instant' : 'smooth' });
  }, { passive: true });
  addEventListener('touchcancel', () => { gesture = null; }, { passive: true });
}
// Initialize saved custom highlight & ink colors even before settings panel mounts
{ if (/^#[0-9a-f]{6}$/i.test(KEPT.hi || '')) hiOwn = KEPT.hi; try { hiOwn = localStorage.getItem('violet-one-hi') || hiOwn; } catch { /* private window */ }
  let own = /^#[0-9a-f]{6}$/i.test(KEPT.ink || '') ? KEPT.ink : '#ffffff'; try { own = localStorage.getItem('violet-one-ink') || own; } catch { /* private window */ } const q2 = new URLSearchParams(location.search).get('inkc'); if (q2 && /^[0-9a-f]{6}$/i.test(q2)) own = `#${q2}`; document.documentElement.style.setProperty('--tc-own', own); }
let settingsMounted = false, shipLoaded = false, SHIP = null;
function ensureSettingsUI() {
  if (settingsMounted) return;
  settingsMounted = true;
  lookPanel();
  const boxEl = document.createElement('div'); boxEl.className = 'one-set'; boxEl.id = 'one-set'; boxEl.innerHTML = buildSetHtml();
  if (innerWidth < 821) document.body.append(boxEl); else oneHost.append(boxEl);
  layoutKeys(boxEl);
  const k = $('.one-set-key', boxEl), q = new URLSearchParams(location.search).get('set'); let open = q ? q !== '0' : false; try { if (!q && localStorage.getItem('violet-one-set') === '1') open = true; } catch { /* private window */ }
  const put = () => { boxEl.classList.toggle('shut', !open); k.setAttribute('aria-expanded', String(open)); k.textContent = open ? 'close' : 'settings'; }; put();
  { let tab = 'words'; try { tab = localStorage.getItem('violet-one-tab') || tab; } catch { /* private window */ } if (innerWidth < 821 && tab !== 'presets') tab = 'mobile'; const tabs = $$('[data-tab]', boxEl), panes = $$('[data-pane]', boxEl);
    const setTab = (t) => { if (!panes.some((x) => x.dataset.pane === t)) t = 'words'; tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === t))); panes.forEach((x) => { x.hidden = x.dataset.pane !== t; }); try { localStorage.setItem('violet-one-tab', t); } catch { /* private window */ } if (t === 'presets') loadShipPresets(); };
    setTab(tab); boxEl.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); }); }
  { const BG = new Set(PANEL.find(([t]) => t === 'background')[1].flatMap(([, , rows]) => rows.map((r) => String(Array.isArray(r) ? r[0] : r).replace(/^[#!]/, ''))));
    const toPage = (k2) => { if (BG.has(k2) && lay.design === 'studio' && (lay.stground || 'page') !== 'page') setLook({ stground: 'page' });
      if ((k2 === 'tone' || k2 === 'lookfx') && groundSpec(lay).kind !== 'field') setLook({ ground: FIELDS.includes('matte') ? 'matte' : FIELDS[0] }); };
    boxEl.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'), k2 = b && b.parentElement && b.parentElement.dataset.k; if (k2) toPage(k2); }, true);
    boxEl.addEventListener('input', (e) => { const k2 = e.target.dataset && e.target.dataset.n; if (k2) toPage(k2); }, true); }
  { const help = $('.set-help', boxEl), say = (e) => { const r = e.target.closest('[data-h]'), top = e.target.closest('.set-top .layouts'); help.textContent = r ? HELP[r.dataset.h] || '' : top ? HELP.way : help.textContent; }; boxEl.addEventListener('mouseover', say); boxEl.addEventListener('focusin', say); help.textContent = 'Point at a setting to read what it does.'; }
  { let right = false; try { right = localStorage.getItem('violet-one-side') === 'r'; } catch { /* private window */ } boxEl.classList.toggle('right', right); $('.set-side', boxEl).addEventListener('click', () => { right = !right; boxEl.classList.toggle('right', right); try { localStorage.setItem('violet-one-side', right ? 'r' : 'l'); } catch { /* private window */ } }); }
  k.addEventListener('click', () => { open = !open; put(); if (open) loadShipPresets(); try { localStorage.setItem('violet-one-set', open ? '1' : '0'); } catch { /* private window */ } if (!open && innerWidth < 821) dispatchEvent(new Event('violet-setoff')); });
  const keep = (el, v) => { const k2 = el.dataset.n; num[k2] = v; if (k2 === 'mfb') document.documentElement.toggleAttribute('data-noblur', !v); $$(`input[data-n="${k2}"]`, boxEl).forEach((x) => { x.value = v; x.nextElementSibling.textContent = v; }); document.documentElement.style.setProperty(`--n-${k2}`, v); try { localStorage.setItem('violet-one-num', JSON.stringify(num)); } catch { /* private window */ } arcAt = runAt = ''; requestAnimationFrame(measure); box.resize(); if (/^(gblur|gdim|rdz|rdf|rdk|msz|mam|msp|ghue|gsat|glit|gang|gdep|mgr|mgd)$/.test(k2)) setLook(/^rd[fk]$/.test(k2) && lay.rdlook !== 'own' ? { rdlook: 'own' } : {}); };
  boxEl.addEventListener('input', (e) => { const el = e.target.closest('input[data-n]'); if (el) keep(el, +el.value); });
  { const well = $('#one-hi', boxEl); well.value = hiOwn;
    well.addEventListener('input', () => { hiOwn = well.value; try { localStorage.setItem('violet-one-hi', hiOwn); } catch { /* private window */ } if (lay.hi === 'own') setLook({ hi: 'red' }); setLook({ hi: 'own' }); }); }
  { const well = $('#one-ink', boxEl); let own = /^#[0-9a-f]{6}$/i.test(KEPT.ink || '') ? KEPT.ink : '#ffffff'; try { own = localStorage.getItem('violet-one-ink') || own; } catch { /* private window */ } const q2 = new URLSearchParams(location.search).get('inkc'); if (q2 && /^[0-9a-f]{6}$/i.test(q2)) own = `#${q2}`; well.value = own;
    well.addEventListener('input', () => { document.documentElement.style.setProperty('--tc-own', well.value); try { localStorage.setItem('violet-one-ink', well.value); } catch { /* private window */ } if (lay.ink !== 'own') setLook({ ink: 'own' }); }); }
  boxEl.addEventListener('dblclick', (e) => { const el = e.target.closest('input[data-n]'); if (el) keep(el, NUMS.find((n) => n[0] === el.dataset.n)[5]); });
  const pre = $('.one-pre', boxEl), list = $('.one-pre-list', pre), nameEl = $('input', pre); let PRE = {}, OWN = {}; try { OWN = JSON.parse(localStorage.getItem('violet-one-presets') || '{}'); } catch { /* private window */ } PRE = { ...OWN };
  const ship = (body) => { if (import.meta.env && import.meta.env.DEV) fetch('/__presets', { method: 'POST', body: JSON.stringify(body) }).catch(() => {}); };
  const esc = (t) => t.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])), store = () => { try { localStorage.setItem('violet-one-presets', JSON.stringify(PRE)); } catch { /* private window */ } };
  const show = () => { list.innerHTML = Object.keys(PRE).map((n) => `<span class="one-pre-it"><button type="button" data-p="${esc(n)}">${esc(n)}</button><a class="one-pre-view" href="${esc(viewLink(PRE[n], true))}" target="_blank" rel="noopener" aria-label="Open the preset ${esc(n)} as a visitor sees it">view</a><button type="button" data-x="${esc(n)}" aria-label="Forget the preset ${esc(n)}">×</button></span>`).join(''); }; show();
  function loadShipPresets() {
    if (shipLoaded) return;
    shipLoaded = true;
    import('./one.presets.json').then((mod) => {
      SHIP = mod.default || mod || {};
      PRE = { ...SHIP, ...OWN, ...PRE };
      const miss = Object.fromEntries(Object.entries(OWN).filter(([n, v]) => v && v.lay && !SHIP[n]));
      if (Object.keys(miss).length) ship({ set: miss });
      show();
    }).catch(() => {});
  }
  if (open) loadShipPresets();
  pre.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.save !== undefined) { const n = nameEl.value.trim() || `preset ${Object.keys(PRE).length + 1}`; PRE[n] = { lay: Object.fromEntries(LKEYS.map((k2) => [k2, lay[k2]])), num: { ...num }, ink: $('#one-ink', boxEl).value }; nameEl.value = ''; store(); show(); ship({ set: { [n]: PRE[n] } }); }
    else if (b.dataset.x) { delete PRE[b.dataset.x]; store(); show(); ship({ forget: b.dataset.x }); }
    else if (b.dataset.p && PRE[b.dataset.p]) usePreset(PRE[b.dataset.p]); });
  function usePreset(S) { for (const [k2, v] of Object.entries(S.num || {})) { const el = $(`input[data-n="${k2}"]`, boxEl); if (el && Number.isFinite(v)) keep(el, clamp(v, +el.min, +el.max)); }
      if (S.ink) { $('#one-ink', boxEl).value = S.ink; document.documentElement.style.setProperty('--tc-own', S.ink); try { localStorage.setItem('violet-one-ink', S.ink); } catch { /* private window */ } }
      setLook(Object.fromEntries(Object.entries(S.lay || {}).filter(([k2, v]) => LKEYS.includes(k2) && v))); if (S.look) setLook(S.look); }
  { const say = $('.one-def-say', boxEl), all = () => ({ lay: Object.fromEntries(LKEYS.map((k2) => [k2, lay[k2]])), num: { ...num }, ink: $('#one-ink', boxEl).value, hi: hiOwn });
    $('[data-default]', boxEl).addEventListener('click', () => { const S = all(); KEPT = S; try { localStorage.setItem('violet-one-default', JSON.stringify(S)); } catch { /* private window */ } say.textContent = 'saved';
      if (import.meta.env && import.meta.env.DEV) fetch('/__default', { method: 'POST', body: JSON.stringify(S, null, 1) }).then((r) => { say.textContent = r.ok ? 'saved, and written to the project' : 'saved in this browser'; }).catch(() => { say.textContent = 'saved in this browser'; }); setTimeout(() => { say.textContent = ''; }, 3200); });
    $('[data-todefault]', boxEl).addEventListener('click', () => { if (KEPT && KEPT.lay) { usePreset(KEPT); if (/^#[0-9a-f]{6}$/i.test(KEPT.hi || '')) { hiOwn = KEPT.hi; $('#one-hi', boxEl).value = hiOwn; } } }); }
  const BUILT = { 'Studio': { lay: { design: 'studio', story: 'tell', stbox: 'wire blur', stground: 'stone', sthead: 'bare', stmob: 'card', nvhover: 'reach', ground: 'white', lookfx: 'plain', boxtype: 'fade', mob: 'foot', mlook: 'glass', boxin: 'grow', mzoom: 'guide', mturn: 'turn', mfade: 'off', mlabel: 'on', mfocus: 'on', mnav: 'off', msnap: 'page', mfirst: 'free', mend: 'near' }, num: { msm: 6, mfb: 0, mfd: 0.15, mgr: 0, mgd: 1 }, look: { os: 'studio', icons: 'glyph' } },
    'Studio · 9 Dec': { lay: { design: 'studio', story: 'tell', stbox: 'wire blur', stground: 'stone', sthead: 'bare', stmob: 'card', stphone: 'black', stintro: 'melt', compileview: 'screen', stfont: 'site', nvhover: 'reach', ground: 'white', lookfx: 'plain', boxtype: 'fade', mob: 'foot', mlook: 'glass', boxin: 'grow', mzoom: 'guide', mturn: 'turn', mfade: 'off', mlabel: 'on', mfocus: 'on', mnav: 'off', msnap: 'page', mfirst: 'free', mend: 'near' }, num: { msm: 6, mfb: 0, mfd: 0.15, mgr: 0, mgd: 1 }, look: { os: 'studio', icons: 'glyph' } },
    'Claude 2': { lay: { ground: 'look', lookfx: 'plain', mob: 'foot', mlook: 'glass', boxin: 'grow', mzoom: 'guide', mturn: 'turn', mfade: 'off', mlabel: 'on', mfocus: 'on', mnav: 'off', msnap: 'page', mfirst: 'free', mend: 'near' }, num: { msm: 6, mfb: 0, mfd: 0.15, mgr: 0.5, mgd: 0.7 }, look: { sky: 'h', skyHue: -15, skySat: 75, skyLight: 85, skyBlur: 0, os: 'grey', icons: 'stencil' } },
    'Claude 01': { lay: { ground: 'look', lookfx: 'plain', mob: 'foot', mlook: 'glass', boxin: 'grow', mzoom: 'guide', mturn: 'turn', mfade: 'off', mlabel: 'on', mfocus: 'on', mnav: 'right', msnap: 'page', mfirst: 'free' }, num: { msm: 6, mfb: 0, mfd: 0.15, mgr: 0.5 }, look: { sky: 'h', skyHue: -15, skySat: 75, skyLight: 85, skyBlur: 0, os: 'grey' } },
    'arc · as it was': { lay: { way: 'arc', arcshow: 'all', arcdrop: 'step', arcmove: 'one by one', arctext: '2', arcset: 'text', hold: 'rest' }, num: { pace: 1, ak: 0.44, asz: 1, agap: 1, abend: 1, areach: 2.4 } },
    'arc · ramp': { lay: { way: 'arc', arcshow: 'ramp', arcdrop: 'ramp', arcmove: 'one by one', arcset: 'text' }, num: { ak: 0.44 } }, 'arc · one alone': { lay: { way: 'arc', arcshow: 'one', arcmove: 'one by one', arcset: 'text' }, num: {} },
    'phone · lead the eye': { lay: { mob: 'foot', mlook: 'clean', boxin: 'grow', mzoom: 'guide', mturn: 'turn', mfade: 'off', mlabel: 'on', mfocus: 'on', mnav: 'right', msnap: 'page', mfirst: 'free' }, num: { msm: 6, mfb: 0, mfd: 0.15, mgr: 0.5 } },
    'phone · calm': { lay: { mob: 'foot', mlook: 'clean', boxin: 'grow', mzoom: 'whole', mfade: 'off', mlabel: 'on', mfocus: 'off', mnav: 'right', msnap: 'page' }, num: {} },
    'phone · guide': { lay: { mob: 'auto', mlook: 'glass', boxin: 'blur', mzoom: 'guide', mfade: 'melt', mlabel: 'on', mfocus: 'on', mnav: 'right', msnap: 'page' }, num: {} },
    'phone · by the part': { lay: { mob: 'by', mlook: 'frost', boxin: 'grow', mzoom: 'near', mfade: 'off', mlabel: 'on', mfocus: 'off', mnav: 'keys', msnap: 'soft' }, num: {} },
    'phone · film': { lay: { mob: 'foot', mlook: 'plain', boxin: 'blur', mzoom: 'guide', mfade: 'blur', mlabel: 'off', mfocus: 'off', mnav: 'off', msnap: 'page', grainall: 'soft' }, num: {} },
    'phone · top': { lay: { mob: 'top', mlook: 'line', boxin: 'up', mzoom: 'near', mfade: 'melt', mlabel: 'on', mfocus: 'off', mnav: 'left', msnap: 'soft' }, num: {} },
    'box · gather': { lay: { way: 'box', cam: 'orbit focus', intro: 'gather', secview: 'apart', boxparts: 'on' }, num: {} }, 'box · assemble': { lay: { way: 'box', cam: 'orbit focus', intro: 'assemble', secview: 'apart', boxparts: 'on' }, num: {} } };
  { const built = $('.set-built', boxEl); built.innerHTML = Object.keys(BUILT).map((n) => `<span class="one-pre-it"><button type="button" data-b="${n}">${n}</button><a class="one-pre-view" href="${viewLink(BUILT[n], true).replace(/"/g, '&quot;')}" target="_blank" rel="noopener" aria-label="Open ${n} as a visitor sees it">view</a></span>`).join(''); built.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) usePreset(BUILT[b.dataset.b]); }); }
  nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('[data-save]', pre).click(); });
}
{ const q0 = new URLSearchParams(location.search); const clean = q0.get('clean') === '1'; const setOpen = q0.get('set') === '1'; let setOff = innerWidth < 821; try { const v = localStorage.getItem('violet-one-setoff'); if (v === '1' || v === '0') setOff = v === '1'; } catch {} if (!clean && (setOpen || !setOff)) { if (setOpen) ensureSettingsUI(); else setTimeout(ensureSettingsUI, 0); } }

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
const HI = { orange: '#ff6200', red: '#ff3b1f', signal: '#ff6200', coral: '#ff5a45', oxide: '#9c1717', brick: '#b8291f', pink: '#ff2e93', green: '#35e067', acid: '#d8ff2a', blue: '#2f6bff' };   // (round 98: the looks' accents, to choose the handset's highlight from)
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
let way = 'left', lay = {}, arcAt = '', runAt = '', sizes = [], inkNow = '#ffffff', runBox = false;   // (round 232) runBox: the running text in Studio's tell, the handset and its marks as the box way has them
let maxH = 110, maxMore = 90, secTops = [], secHeights = [], secMeasKey = '', bxSays = [], bxMetrics = [];
function measureSecs() { secTops = secs.map((s) => s.offsetTop); secHeights = secs.map((s) => s.offsetHeight || innerHeight); secMeasKey = `${innerWidth}x${innerHeight}:${way}:${lay.msnap || ''}:${num.pace}`; }
function measureBxMetrics() {
  if (!bxSays.length) return;
  const restore = [];
  if (innerWidth < 821) {
    bxSays.forEach((el, q) => {
      const pp = PARTS[CH[q].part], low = lay.mob === 'auto' && pp && CH[q].part !== 'all' && CH[q].part !== 'screen' && (pp[1] + pp[3]) / 2 < -1.2;
      const want = TELL && lay.design === 'studio' && CH[q].mtop ? 'top' : lay.mob === 'auto' ? (low ? 'top' : 'foot') : '';
      if ((el.dataset.at || '') !== want) el.dataset.at = want;
      const hd = el.querySelector('h1, h2'), full = CH[q].bh || CH[q].h;
      if (hd && hd.textContent !== full) { restore.push([hd, hd.textContent]); hd.textContent = full; }
    });
  }
  bxMetrics = bxSays.map((el) => [el.offsetTop, el.offsetHeight]);
  for (const [hd, was] of restore) hd.textContent = was;
}
function measure() {
  if (way === 'arc') { sizes = arcIn.map((el) => ({ h: el.firstElementChild.offsetHeight, more: el.lastElementChild.offsetHeight })); maxH = Math.max(40, ...sizes.map((x) => x.h)); maxMore = Math.max(0, ...sizes.map((x) => x.more)); arcAt = ''; }
  measureSecs();
  measureBxMetrics();
}
addEventListener('resize', () => { if (innerWidth < 821 && document.documentElement.dataset.typing === '1') return; arcAt = runAt = ''; measure(); box.resize(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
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

const oneBoxEl = $('#one-box');
const air = field(), box = boxWay(oneBoxEl, CH, { project: (x, y, z) => h.phone.project(x, y, z) });
bxSays = $$('.bx-say', oneBoxEl);
// (round 203) into the boxes, once they are made: the seconds of the build; on a phone the arrow on to the Mac app in the order's box
const compileIdx = CH.findIndex((c) => c.scene === 'compile'); if (compileIdx >= 0 && bxSays[compileIdx]) bxSays[compileIdx].dataset.compile = '1';
if (false) { const ci = compileIdx, b = ci >= 0 ? $(`.bx-say[data-i="${ci}"]`, oneBoxEl) : null; if (b) { b.insertAdjacentHTML('beforeend', '<p class="st-secs"><b>0</b><small>s</small></p>'); secsEl = $('.st-secs', b); } }
// (round 268: the order is the last stage again: no arrow on to the Mac app in its box)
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
const eqBuild = (name) => { eqNow = name; const V = EQV[name] || EQV.chalk, ki = CH.findIndex((x) => x.id === (NEW ? 'proof' : 'kernel')), host = $(`.bx-say[data-i="${ki}"]`, oneBoxEl); if (!host) return; const old = $('.bx-eq', host); if (old) old.remove(); eqPaths.length = 0;
  let sd = V.seed; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, shake = (d) => d.replace(/-?\d+(\.\d+)?/g, (n) => (+n + (rnd() - 0.5) * 2 * V.jit).toFixed(1));
  let at = 0; const AT = [], paths = EQ.map(([d, wait], q) => { at += wait; const dur = Math.round(70 + EQLEN[q] * 2.6), dd = shake(d), w = V.w[0] + (V.w[1] - V.w[0]) * rnd(); AT.push([at, dur]); at += dur; return `<path d="${dd}" pathLength="1" stroke-width="${w.toFixed(2)}"/>` + (V.dbl ? `<path d="${shake(d)}" pathLength="1" stroke-width="${(w * 0.6).toFixed(2)}" transform="translate(1.6 1.1)" opacity="0.7"/>` : ''); }).join(''); eqTotal = at;
  host.firstElementChild.insertAdjacentHTML('afterend', `<svg class="bx-eq" viewBox="0 0 384 64" role="img" aria-label="|O| ≤ 1 and A ∩ P = ∅"><defs><filter id="bx-ink" x="-6%" y="-30%" width="112%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="${V.f}" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${V.disp}" xChannelSelector="R" yChannelSelector="G" result="d"/>${V.blur ? `<feGaussianBlur in="d" stdDeviation="${V.blur}" result="d"/>` : ''}<feTurbulence type="fractalNoise" baseFrequency="${V.gf}" numOctaves="1" seed="3" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${V.grain[0]} ${V.grain[1]}" result="grain"/><feComposite in="d" in2="grain" operator="in"/></filter></defs><g filter="url(#bx-ink)" fill="none" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`);
  const per = V.dbl ? 2 : 1; $$('.bx-eq path', host).forEach((el, q) => { const a = AT[Math.floor(q / per)]; eqPaths.push([el, a[0] + (q % per) * 18, a[1], '']); }); };
const eqDraw = (ms) => { for (const e of eqPaths) { const v = (1.1 * (1 - clamp((ms - e[1]) / e[2]))).toFixed(3); if (v !== e[3]) { e[3] = v; e[0].style.strokeDashoffset = v; } } };
// (round 124, the owner: "A new standard in consumer OS security, with a nice lock symbol") a lock over the claim, drawn on the OS icons' grid of
// sixteen (their set has none)
{ const bi = CH.findIndex((x) => x.badge === 'lock'), host = bi >= 0 ? $(`.bx-say[data-i="${bi}"]`, oneBoxEl) : null; if (host) host.dataset.badge = 'lock'; }
// (round 146, the owner: "a newsletter button exactly like the team's, inside the window, in place of the order button") the opening's box asks for an email or
// a phone number, as the team's page does; nothing is sent anywhere yet: it says so
let updatesInp = null;
{ const ui = CH.findIndex((x) => x.updates), host = ui >= 0 ? $(`.bx-say[data-i="${ui}"]`, oneBoxEl) : null; if (host) { host.insertAdjacentHTML('beforeend', '<form class="hero-updates" aria-label="Get Violet updates" novalidate><div class="hu-field"><input type="email" name="email" inputmode="email" autocomplete="email" enterkeyhint="send" aria-label="Email for updates" placeholder="Get updates" autocapitalize="none" spellcheck="false" required><i class="hu-caret" aria-hidden="true"></i><button type="submit" class="hu-send">Send</button></div><output class="hero-updates-feedback" role="status"></output></form><svg class="hero-scroll-cue" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v12m-5-5 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  const f = $('.hero-updates', host), inp = $('input', f), sendBtn = $('.hu-send', f), em = Object.assign(document.createElement('input'), { type: 'email', required: true });
  updatesInp = inp;
  const syncVal = () => f.classList.toggle('has-val', inp.value.trim().length > 0);
  let typingGuard = 0;
  const startTyping = (guarded) => {
    clearTimeout(typingGuard);
    document.documentElement.dataset.typing = '1';
    if (guarded) typingGuard = setTimeout(() => { if (document.activeElement !== inp) delete document.documentElement.dataset.typing; }, 600);
  };
  f.addEventListener('pointerdown', () => startTyping(true), { passive: true });
  f.addEventListener('touchstart', () => startTyping(true), { passive: true });
  f.addEventListener('touchmove', () => { if (document.activeElement !== inp) { clearTimeout(typingGuard); delete document.documentElement.dataset.typing; } }, { passive: true });
  sendBtn.addEventListener('mousedown', (e) => e.preventDefault());
  f.addEventListener('click', (e) => { if (e.target.closest('button')) return; startTyping(true); if (e.target !== inp) inp.focus(); });
  let finishTypingT = 0;
  const finishTyping = () => {
    clearTimeout(finishTypingT);
    finishTypingT = setTimeout(() => {
      if (document.activeElement === inp) return;
      if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
      requestAnimationFrame(() => {
        if (document.activeElement !== inp) delete document.documentElement.dataset.typing;
      });
    }, 260);
  };
  inp.addEventListener('focus', () => { clearTimeout(finishTypingT); startTyping(false); document.documentElement.dataset.focused = '1'; inp.placeholder = 'Email'; syncVal(); });
  inp.addEventListener('blur', () => {
    delete document.documentElement.dataset.focused;
    inp.placeholder = 'Get updates';
    syncVal();
    finishTyping();
  });
  inp.addEventListener('input', () => { inp.setCustomValidity(''); syncVal(); });
  // (round 155, the owner: "when I type my phone it should have automatic nice formatting, when I type my plus it should give automatic spaces") a number that
  // begins with + is spaced as it is typed: the country's code, then groups of three (+1: 3 3 4; others: 3 4 4; a last single digit joins the group before it)
  inp.addEventListener('input', () => { const v = inp.value; if (!v.startsWith('+') || !/^\+[\d\s()-]*$/.test(v)) return; const d = v.replace(/\D/g, ''); if (!d) return; const cc = /^[17]/.test(d) ? 1 : /^(2[1-689]|3[578]|42|5[09]|6[789]|8[58]|9[679])/.test(d) ? 3 : 2, rest = d.slice(cc), sizes = cc === 1 ? [3, 3, 4, 4] : [3, 4, 4, 4], g = []; let at = 0; for (const n of sizes) { if (at >= rest.length) break; g.push(rest.slice(at, at + n)); at += n; } if (at < rest.length) g[g.length - 1] += rest.slice(at); if (g.length > 1 && g[g.length - 1].length === 1) g[g.length - 2] += g.pop();
    const nv = '+' + d.slice(0, cc) + (rest ? ' ' + g.join(' ') : ''); if (nv !== v) { const atEnd = inp.selectionStart >= v.length; inp.value = nv; if (atEnd) inp.setSelectionRange(nv.length, nv.length); } });
  // (round 151) a block cursor of its own, as in a terminal: it stands after the letter the caret is at, measured in the field's own type
  { const car = $('.hu-caret', f), mc = document.createElement('canvas').getContext('2d'), put = () => { if (innerWidth < 821) return; const cs = getComputedStyle(inp); mc.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const at = inp.selectionStart ?? inp.value.length, ls = parseFloat(cs.letterSpacing) || 0, x = parseFloat(cs.paddingLeft) + mc.measureText(inp.value.slice(0, at)).width + ls * at - inp.scrollLeft + 1; car.style.transform = `translateX(${Math.max(0, x).toFixed(1)}px)`; car.classList.remove('on'); void car.offsetWidth; car.classList.add('on'); };
    for (const ev of ['input', 'focus', 'keyup', 'click', 'select']) inp.addEventListener(ev, put); document.addEventListener('selectionchange', () => { if (document.activeElement === inp) put(); }); f.addEventListener('animationend', () => f.classList.remove('shake')); }
  let busy = false;
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const v = inp.value.trim();
    em.value = v;
    const okE = em.validity.valid && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    em.value = '';
    if (!okE) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); inp.focus(); return; }
    busy = true;
    try {
      const res = await fetch('/api/updates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: v, source: location.pathname || '/' }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); inp.focus(); return;
      }
      inp.value = '';
      syncVal();
      clearTimeout(typingGuard);
      delete document.documentElement.dataset.focused;
      inp.blur();
      finishTyping();
      $('.hero-updates-feedback', f).textContent = 'You’ll get updates';
      f.classList.add('sent');
      clearTimeout(f.backT);
      f.backT = setTimeout(() => f.classList.remove('sent'), 2200);
    } catch {
      f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); inp.focus();
    } finally {
      busy = false;
    }
  }); } }
// (round 158, the owner: "when I click on the look settings, for that time I am only scrolling in the look settings") while the look's sheet is open the
// wheel scrolls it, wherever the pointer is; the page stands
addEventListener('wheel', (e) => { const sh = document.querySelector('#look-sheet:not([hidden])'); if (!sh || e.ctrlKey) return; if (e.target instanceof Element && e.target.closest('.look')) return; e.preventDefault(); e.stopImmediatePropagation(); sh.scrollTop += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1); }, { passive: false, capture: true });
// (round 147, the owner: "I like how it snaps, you scroll and you are on the next one … you can't skip two", from the team's page) a turn of the wheel or
// one swipe on the trackpad (with the drift that follows it) is one stage: the page goes to the next stage at once, and the handset follows on its own.
// A gesture ends after 110 ms without the wheel, on a change of direction, or with a new push 240 ms after the last stage was taken. "missions": only
// from the opening through the missions, as on the team's page; then the page scrolls as before. "free": the browser's own scroll
{ let acc = 0, lastT = -Infinity, lastD = 0, fired = -Infinity, lastJump = -Infinity; const askI = CH.findIndex((c) => c.id === 'ask');
  addEventListener('wheel', (e) => {
    // Let the browser scroll back from the team to the last phone chapter.
    if (scrollY > secTops[secs.length - 1] + 1) return;
    // On shorter screens allow the whole drawing to scroll into view before advancing.
    if (osChapter) {
      const y = scrollY - secTops[osIndex];
      const overflow = secHeights[osIndex] - innerHeight;
      if (y >= -1 && y <= overflow + 1 && (e.deltaY > 0 ? y < overflow - 1 : y > 1)) return;
    }
    const mode = lay.wheel || 'stage'; if (mode === 'free' || way !== 'box' || innerWidth < 821 || e.defaultPrevented || !e.cancelable || e.ctrlKey || e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX) * 0.8 || (e.target instanceof Element && e.target.closest('.one-set, .look, dialog'))) return;
    const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1), sg = Math.sign(d), now = performance.now(), gap = now - lastT > 110, flip = sg !== Math.sign(lastD) && Math.abs(d) >= 4, again = now - fired > 240 && Math.abs(lastD) <= 3 && Math.abs(d) >= 7;
    if (gap || flip || again) { fired = -Infinity; acc = 0; } lastT = now; lastD = d;
    const lastI = mode === 'missions' && askI > 0 ? askI : secs.length - 1; let near = 0, best = Infinity; for (let k = 0; k <= lastI; k++) { const t = Math.abs(secs[k].getBoundingClientRect().top); if (t < best) { best = t; near = k; } }
    if (sg > 0 && near === 0 && !still && (HEROS.includes(lay.hero) ? lay.hero : 'rise') === 'rise' && riseOf(heroUp) < 0.99) { e.preventDefault(); return; }   /* (round 161: the opening is not left before the handset has risen and turned to the front) */
    if (sg > 0 && on >= 0 && near >= 0 && CH[near].stop && (on < near || (clock < (CH[near].stop > 1 ? CH[near].stop : CH[near].need) && onT < 2.5 + ((CH[near].stop > 1 ? CH[near].stop : CH[near].need ?? CH[near].t[1]) - CH[near].t[0])))) { e.preventDefault(); return; }   /* (round 238, the owner: "sometimes you just can't scroll past the leaderboard": a stop holds the page at most its own length and 2.5 s more, whatever its clock did) */   /* (round 183: also when the page has reached the stop before the handset) */   /* (round 163: a stage marked stop is not left forward before it has played) */
    if (fired === -Infinity) { if (scrollY <= 1 && sg < 0) return; if (mode === 'missions') { const top = secs[lastI].getBoundingClientRect().top; if (top < -1 || (top <= 1 && sg > 0)) return; } else if (near === lastI && sg > 0) return; }
    e.preventDefault(); if (fired !== -Infinity) return; if (Math.sign(acc) !== sg) acc = 0; acc += d; if (Math.abs(acc) < 4) return;
    if (now - lastJump < (CH[near].mac && CH[clamp(near + sg, 0, lastI)].mac ? 260 : num.dwell * 1000)) return;   /* (round 229, the owner: "you have to wait to scroll": between the Mac app's windows the page holds no longer than a gesture) */   /* (round 154: a stage holds the page at least `dwell` seconds) */ fired = now; lastJump = now; secs[clamp(near + sg, 0, lastI)].scrollIntoView({ block: 'start', behavior: 'instant' }); }, { passive: false }); }   // (round 146: the missions picture made ready while the page is idle)   /* (round 127: the lock after the words, as a sign in the line: src/one3.css) */
// (round 127, the owner: "Earn points should sit inside the text field") the boxes the count stands in have room for it at their foot
for (const id of TELL ? (OS_EXP ? ['share'] : ['points']) : ['points', 'rank']) { const k = CH.findIndex((x) => x.id === id), el = k >= 0 ? $(`.bx-say[data-i="${k}"]`, oneBoxEl) : null; if (el) el.classList.add('pts-room'); }
// (round 96) in the order's box: what you get, row by row (the order's own words)
CH.forEach((c, k) => { if (c.mac) { const b = $(`.bx-say[data-i="${k}"]`, oneBoxEl); if (b) b.classList.add('mac-say'); } });   /* (round 216: the page's box for the Mac stages, hidden while the words stand on the windows) */
const ORDER_BULLETS = ['Estimated delivery by Christmas', '30-day return policy', 'No subscription, no account', 'Wi-Fi, prepaid SIM, or reverse tether to your phone'];
for (const oid of ['order', 'order-again']) { const oi = CH.findIndex((x) => x.id === oid), host = oi >= 0 ? $(`.bx-say[data-i="${oi}"]`, oneBoxEl) : null; if (host) { const ul = document.createElement('ul'); ul.className = 'bx-get bx-bullets'; ul.innerHTML = ORDER_BULLETS.map((t, q) => `<li style="--i:${q}"><b>${t}</b></li>`).join(''); (host.querySelector('.key') || host.lastElementChild).before(ul); host.dataset.get = '1'; } }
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
// Lazy grain overlay: hoisted before onLook so non-Studio presets never hit TDZ
let grainEl = null;
function ensureGrainOverlay() {
  if (grainEl) return;
  const n = 192, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), a = im.data; let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let q = 0; q < a.length; q += 4) { const v = 128 + ((rnd() + rnd() + rnd() + rnd()) / 4 - 0.5) * 220; a[q] = a[q + 1] = a[q + 2] = clamp(v, 0, 255); a[q + 3] = 255; } c.putImageData(im, 0, 0);
  grainEl = document.createElement('div'); grainEl.className = 'one-grain'; grainEl.setAttribute('aria-hidden', 'true'); grainEl.style.backgroundImage = `url(${cv.toDataURL('image/png')})`; document.body.append(grainEl);
}
layoutKeys(document);
onLook((L) => { if (!PARTS.row0) { PARTS.row0 = PARTS.row; PARTS.menu0 = PARTS.menu; } PARTS.row = L.layouts.design === 'studio' ? PARTS.rowS : PARTS.row0; PARTS.menu = L.layouts.design === 'studio' ? PARTS.menuS : PARTS.menu0; { const S0 = PARTS.screen, w = S0[2] - S0[0], hh = S0[3] - S0[1]; if (!PARTS.board0) PARTS.board0 = PARTS.board.slice(); PARTS.board = L.layouts.design === 'studio' ? [S0[0] + w * 0.025, S0[3] - hh * 0.985, S0[0] + w * 0.975, S0[3] - hh * 0.142, S0[4]] : PARTS.board0.slice(); }   /* (round 213: the leaderboard's frame starts under its name, just over its points) */   /* (round 207: in Studio your game's row stands lower in the Store, the frame goes round it) */ const d = document.documentElement.dataset, spec = groundSpec(L.layouts); if ((L.layouts.story || 'new') !== STORY && !new URLSearchParams(location.search).get('story')) { location.reload(); return; } if ((L.layouts.compileview || 'screen') !== COMPV && !new URLSearchParams(location.search).get('compileview') && TELL) { location.reload(); return; } lay = L.layouts; way = innerWidth < 821 ? 'box' : lay.way || 'left'; runBox = way === 'run' && TELL && L.layouts.design === 'studio'; document.documentElement.toggleAttribute('data-runbox', runBox); d.design = lay.design || 'now'; { const gm = spec.mode; d.stdark = (gm ? gm.dark : L.dark) ? 'dark' : 'light'; }   /* (round 200: Studio's words go white on a dark ground of the background tab) */ d.stground = ['stone', 'backdrop', 'page', 'grain', 'white'].includes(lay.stground) ? lay.stground : 'stone'; d.stbox = STBOX.includes(lay.stbox) ? lay.stbox : 'wire blur'; d.stintro = lay.stintro === 'box' ? 'box' : 'melt'; d.sttree = ['tree snow', 'tree hill', 'tree', 'tile', 'exact', 'off'].includes(lay.sttree) ? lay.sttree : 'tree snow'; d.stmac = STMAC; d.stphone = lay.stphone === 'white' ? 'white' : 'black'; d.stfont = lay.stfont || 'site'; d.sthead = lay.sthead === 'kit full' || lay.sthead === 'kit' ? lay.sthead : 'bare'; d.stmob = lay.stmob || 'card'; d.type = lay.type;
  for (const k of ['way', 'ink', 'ground', 'intro', 'hold', 'arcat', 'arcdir', 'arcset', 'arcline', 'arcshow', 'arcdrop', 'arctext', 'runat', 'runset', 'runfx', 'runpast', 'runpic', 'pat', 'pfont', 'plook', 'ptext', 'pmove', 'pfade', 'lnav', 'tin', 'tweight', 'bigtext', 'bigcase', 'bigstart', 'navdir', 'boxdot', 'boxfeed', 'boxfit', 'xbody', 'mob', 'mzoom', 'mlook', 'mnav', 'msnap', 'mfocus', 'mfade', 'mlabel', 'navline', 'boxmark', 'boxline', 'boxlook', 'boxin', 'boxcur', 'boxtext', 'boxat', 'grainall']) d[k] = lay[k]; if (innerWidth < 821) { d.way = 'box'; d.boxlook = !lay.mlook || lay.mlook === 'plain' ? 'clean' : lay.mlook; }   /* (round 106: on a phone the page is always in boxes · round 117: and its boxes have a look of their own) */
  document.documentElement.style.setProperty('--pf', FACES[lay.pfont] || 'inherit'); groundOf(spec); document.documentElement.style.setProperty('--hi', hiOf(L)); inkNow = spec.mode ? spec.mode.v.ink : (L.v && L.v.ink) || '#ffffff';
  { const b = document.body.style; if (spec.mode && L.mono) { b.setProperty('--accent', spec.mode.v.ink); b.setProperty('--on-accent', spec.mode.dark ? '#050505' : '#ffffff'); } else { b.removeProperty('--accent'); b.removeProperty('--on-accent'); } } { const fk = RD[lay.rdlook] || [num.rdf, num.rdk]; d.gover = spec.over ? '1' : '0'; const stuStone = (lay.design || 'now') === 'studio' && d.stground !== 'page'; if (spec.kind === 'look' && !stuStone) ensureLookBackdrop(); if (!stuStone && lay.grainall && lay.grainall !== 'off') ensureGrainOverlay(); const fieldOn = !stuStone && (spec.kind === 'field' || !!spec.over); air.set({ on: fieldOn, mode: spec.over || spec.field, tone: spec.over ? { base: '#808080', ink: '#ffffff', light: 0 } : spec.tone, grain: lay.fgrain, gmul: innerWidth < 821 ? num.mgr : 1, bright: innerWidth < 821 ? num.mgd : 1, tex: spec.tex || null, blur: num.gblur, dim: num.gdim, plain: !!spec.plain, rd: { feed: fk[0], kill: fk[1], zoom: num.rdz }, mosaic: { size: num.msz, amt: num.mam, speed: num.msp }, colour: { hue: num.ghue, sat: num.gsat, light: num.glit, angle: num.gang, grad: num.gdep } }); } box.reset(); unstyle(); requestAnimationFrame(drawBlocks); runAt = ''; measure(); wake(); });

// ── the handset. stand: where it stands for a way: x; how near at most; how much of the stage's up and down it takes; its height; how
// much nearer than the stage says
const standOut = [0, 2.0, 1, 0, 1];
const stand = () => {
  if (way === 'box' || runBox) { standOut[0] = 0; standOut[1] = 2.0; standOut[2] = 1; standOut[3] = 0; standOut[4] = 1; }
  else if (way === 'arc') { standOut[0] = ARCX[lay.arcat] ?? ARCX.centre; standOut[1] = lay.arcat === 'centre' ? 1.3 : 1.5; standOut[2] = 0.6; standOut[3] = 0; standOut[4] = 1; }
  else if (way === 'run') { if (lay.runat === 'centre') { standOut[0] = 0; standOut[1] = 0.7; standOut[2] = 0.15; standOut[3] = 3.7; standOut[4] = 1; } else { standOut[0] = 7.3; standOut[1] = 1.7; standOut[2] = 1; standOut[3] = 0; standOut[4] = 1.1; } }
  else if (way === 'big') { standOut[0] = 6.6; standOut[1] = 1.4; standOut[2] = 1; standOut[3] = 0; standOut[4] = 1; }
  else if (way === 'pills') { standOut[0] = lay.pat === 'left' ? 3.6 : -3.4; standOut[1] = 1.6; standOut[2] = 1; standOut[3] = 0; standOut[4] = 1; }
  else { standOut[0] = 2.8; standOut[1] = 1.45; standOut[2] = 1; standOut[3] = 0; standOut[4] = 1; }
  return standOut;
};
// the pose for a place of the page: it rests a little at a stage, then goes to the next (the middle seven tenths of the way between two)
const DEF_KEYS = Object.keys(DEF), camOut = { ...DEF, see: 0, solid: 1 };
function camAt(pos) { const tab = CAMS[lay.cam] || CAMS.orbit, i = clamp(Math.floor(pos), 0, N - 2), t = ease5((pos - i - 0.14) / 0.72), ta = tab[i], tb = tab[i + 1]; for (let k = 0; k < DEF_KEYS.length; k++) { const p = DEF_KEYS[k]; camOut[p] = lerp(ta[p], tb[p], t); }
  // seen through (xray): in the turns the handset is seen through most where it turns most, half way between two stages; its screen stays
  // whole (but for security, where the chip under it is shown)
  const x = lay.xray, f = pos - i, turn = Math.abs(tb.ry - ta.ry) + Math.abs(tb.rx - ta.rx) + Math.abs(tb.s - ta.s) * 0.6;
  camOut.see = x === 'all' || x === 'body' ? 1 : x === 'turns' ? Math.sin(Math.PI * clamp((f - 0.08) / 0.84)) ** 2 * clamp(turn / 0.4, 0.5, 1) : x === 'some' && pos < 1 ? 1 - smooth(pos / 0.9) : 0;
  camOut.solid = x === 'all' ? 0 : 1 - smooth(clamp(1 - (pos < MATHI ? MATHI - pos : pos > SECL ? pos - SECL : 0) / 0.85)); return camOut; }
// the side key, pressed twice before the agent listens (the run's clock: 1.35 and 1.85; the handset goes back to its place from 2.6)
// (round 122, the owner: "it shouldn't just bounce around in y position, flat, with no reason to") up and down only when it must: what is spoken of
// used to be brought to the window's middle exactly, so the handset went up or down for every part. Now it stays where it is while the part lies
// within a band round the middle (the slider, in the handset's own units), and beyond that goes only as far as brings the part to the band's edge.
// A soft band (tanh): no step where it begins
const yNeed = (v) => { const b = lay.ymove === 'centre' ? 0 : num.yb; return b > 0.05 ? v - b * Math.tanh(v / b) : v; };
const camOff = [0, 0], ease5 = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); }, HEROS = ['rise', 'orbit', 'apart', 'near', 'still'], riseOf = (u) => { const t = clamp(u / 3.2); return 0.5 * ease5(t) + 0.5 * (1 - (1 - t) ** 3); };   /* (round 161: the opening's rise, moving from its first frame, 3.2 s) */   // (ease5: from stage to stage, softer at both ends than the cubic)
const dip = (t, a) => { const u = Math.sin(clamp((t - a) / 0.44) * Math.PI); return u * u; }, settle = (x) => { if (x <= 0) return 0; const g = (tau) => 1 - (1 + x / tau) * Math.exp(-x / tau); return 0.7 * g(0.42) + 0.3 * g(1.3); };
// (round 89) A browser can refuse the handset its 3D picture (its graphics process has failed, or too many pages hold one: Chrome then
// gives none to this address until it is started again). The page must not stop there, as it did (the words lay in a heap at the head of
// the window): without the handset the words, the stages and the settings still work, and a line says what is wrong and what helps.
const note = (lost) => { let el = $('#one-nogl'); if (!el) { el = document.createElement('p'); el.id = 'one-nogl'; el.className = 'one-nogl'; el.innerHTML = '<span></span><button type="button">reload</button>'; el.lastChild.addEventListener('click', () => location.reload()); document.body.append(el); }
  el.firstChild.textContent = lost ? 'The browser took the phone’s 3D picture away from this tab (too many open tabs draw one). Close other tabs of this site, then reload.' : 'This browser gives the page no 3D picture right now, so the phone cannot be drawn. Quit and reopen the browser (or use its Relaunch key), then reload.'; };
let h;
try { h = handset($('#stage'), { fix, preloadMedia: false, maxPixels: (() => { const q = parseFloat(new URLSearchParams(location.search).get('px')); return (Number.isFinite(q) ? q : 4.4) * 1e6; })(), antialias: new URLSearchParams(location.search).get('aa') === '1' || (innerWidth < 821 && new URLSearchParams(location.search).get('aa') !== '0'), maxRatio: innerWidth < 821 ? 3 : 2, minRatio: innerWidth < 821 ? 2 : 1 }); const cv = $('#stage'); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!window.__violetWalletOpen) note(true); }); cv.addEventListener('webglcontextrestored', () => { if (!window.__violetWalletOpen && document.documentElement.dataset.typing !== '1') location.reload(); }); addEventListener('violet:wallet', (e) => { if (h) h.idle = !!(e.detail && e.detail.open); wake(); }); }
catch (e) { console.error(e); note(false); h = { phone: { project: () => ({ x: -999, y: -999 }), press() {} }, pose: {}, t: 0, onFrame: null }; let was = 0; frame((time) => { const dt = Math.min(0.1, was ? time - was : 0.016); was = time; if (h.onFrame) h.onFrame(time, dt); }); }
const ptsEl = document.createElement('div'); ptsEl.className = 'one-pts'; ptsEl.setAttribute('aria-hidden', 'true'); ptsEl.innerHTML = '<span><b>0</b><small>pt</small></span>' + '<i></i>'.repeat(BOARD_T.n * 3);   /* (a square and two of its trail) */ document.body.append(ptsEl); const ptsNum = ptsEl.querySelector('b'), ptsDots = [...ptsEl.querySelectorAll('i')];
// (round 106) the navigation line, and the phone's focus box (four soft panes round what is sharp)
const lineEl = document.createElement('nav'); lineEl.className = 'one-line'; lineEl.dataset.at = 'bottom'; document.body.append(lineEl); const line = navLine(lineEl, { names: CH.map((x) => x.nav), sections: secs, still });
const focusEl = document.createElement('div'); focusEl.className = 'one-focus'; focusEl.setAttribute('aria-hidden', 'true'); focusEl.innerHTML = '<i></i><i></i><i></i><i></i>'; document.body.insertBefore(focusEl, $('main.one')); const mfadeEl = document.createElement('div'); mfadeEl.className = 'one-mfade'; mfadeEl.setAttribute('aria-hidden', 'true'); document.body.insertBefore(mfadeEl, $('main.one')); const meltVeilEl = document.createElement('div'); meltVeilEl.className = 'one-melt-veil'; meltVeilEl.setAttribute('aria-hidden', 'true'); meltVeilEl.style.cssText = 'position:fixed;z-index:2;left:0;right:0;bottom:0;height:48svh;pointer-events:none;background:linear-gradient(to bottom,rgba(185,184,179,0) 0%,rgba(185,184,179,0.22) 18%,rgba(185,184,179,0.58) 34%,rgba(185,184,179,0.92) 48%,#b9b8b3 58%,#b9b8b3 100%);opacity:0;visibility:hidden;will-change:opacity;'; document.body.insertBefore(meltVeilEl, $('main.one'));   /* (under the words: the page's own layer comes after it) */ const focusI = [...focusEl.children];
// (round 126, on a phone, the owner: "by is good but sometimes it doesn't make sense: the buy stuff can easily be at the bottom and wider") a box with a key or a
// list is "wide": with the words set as mix it stands at the foot, the whole width; the others stand by the part. byLike: the words stand on the handset
bxSays.forEach((el, q) => el.classList.toggle('wide', q === 0 || !!el.querySelector('.bx-get')));   /* (round 127, "more cohesive: when the apps and security start by, they all should be by": only the opening and the order stand at the foot) */ const byLike = (m, el) => m === 'by' || m === 'over' || m === 'tag' || ((m === 'mix' || m === 'above') && !(el && el.classList.contains('wide')));   /* (round 179: above, like mix, keeps the opening and the order at the foot) */
{ let wasNarrow = innerWidth < 821; addEventListener('resize', () => { const n = innerWidth < 821; if (n !== wasNarrow) { wasNarrow = n; setLook({}); } }); }
const mM = [0.6, 0, 2, 0.5, 0], mMV = [0, 0, 0, 0, 0], stEl = $('#stage'); let mobOn = -1, mobPart = 0, meltWas = '', openWas = -1, blurWas = -2, lineT = 0, mNavTop = innerHeight, mnOn = -1, mnGoal = -1, mnAt = 0;
// (round 110) on a phone: two keys at the foot go from chapter to chapter, the chapter's name between them. The page moves only on the reader's press
const mnav = document.createElement('nav'); mnav.className = 'one-mnav'; mnav.setAttribute('aria-label', 'Chapters'); mnav.innerHTML = '<button type="button" class="key small" data-d="-1">back</button><span class="mn-name" aria-live="polite"></span><button type="button" class="key small" data-d="1">next</button>'; document.body.append(mnav);
const mnName = $('.mn-name', mnav), mnB = $$('button', mnav);
mnav.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const tops = secs.map((x) => x.getBoundingClientRect().top + scrollY); let here = 0; tops.forEach((t, k) => { if (Math.abs(t - scrollY) < Math.abs(tops[here] - scrollY)) here = k; });
  if (mnGoal >= 0 && performance.now() - mnAt < 900) here = mnGoal; const k = clamp(here + +b.dataset.d, 0, tops.length - 1); mnGoal = k; mnAt = performance.now(); window.scrollTo({ top: tops[k], behavior: still ? 'auto' : 'smooth' }); });
const partsEl = document.createElement('div'), partEls = [], partBuf = []; partsEl.className = 'one-parts'; partsEl.setAttribute('aria-hidden', 'true'); document.body.append(partsEl); let partsOn = false;
// (round 96) the back: the ready-made designs stand open in the stage's words; a press has that one lasered into the back, from the top down
const backsEl = document.createElement('div'); backsEl.className = 'one-backs'; const BI = CH.findIndex((x) => x.id === 'back'); let laserT = 0, backsDrawn = false;
{ const n = Math.min(8, BACKS.length); for (let k = 0; k < n; k++) { const b = document.createElement('button'); b.type = 'button'; b.dataset.back = k; b.setAttribute('aria-label', BACKS[k].name || `Back design ${k + 1}`); b.title = BACKS[k].name || ''; backsEl.append(b); }
  document.addEventListener('click', (e) => { const b = e.target.closest('.one-backs button'); if (b && h.phone.setDesign) { h.phone.setDesign(+b.dataset.back, { user: true }); laserT = 0.0001; } }); }
const backsPlace = () => { const host = way === 'box' ? $(`.bx-say[data-i="${BI}"]`, oneBoxEl) : says[BI]; if (!host || backsEl.parentElement === host) return; host.append(backsEl);
  if (!backsDrawn) { backsDrawn = true; [...backsEl.children].forEach((b, k) => { try { const src = drawDesign(BACKS[k]), cv = document.createElement('canvas'); cv.width = 96; cv.height = 218; cv.getContext('2d').drawImage(src, 0, 0, 96, 218); b.style.backgroundImage = `url(${cv.toDataURL('image/png')})`; } catch { /* a design that cannot be drawn keeps an empty key */ } }); }
  box.resize(); arcAt = ''; requestAnimationFrame(measure); };
if (!((lay.design || 'now') === 'studio' && (lay.stground || 'stone') !== 'page') && lay.grainall && lay.grainall !== 'off') ensureGrainOverlay();
const heroEl = document.createElement('div'); heroEl.className = 'one-hero'; heroEl.setAttribute('aria-hidden', 'true'); heroEl.textContent = 'Built different'; document.body.append(heroEl);
// (round 97) presses on the screen that the page shows with its own finger, as glass: the stage, the part, the moment
const TAPS = [['share', 'addkey', 34.82], ['rank', 'bstart', 60 + BOARD_T.press], ['missions', 'row', 49.3]]; let tapGlass = false;
// (round 128) the opening's turn, its time since the page came, the pointer (−1 … 1 across the window, mouse only) and the lean that follows it softly
const MSK = ['s', 'x', 'y', 'ry', 'rx', 'rz'], mobSm = {}, mobSv = {}; let heroSolidPh = 0, heroSolidSm = -1, leapFrom = null, leapT = 9, lastPose = null, heroPale = 0, heroA = 0, heroUp = 0, ptX = 0, ptY = 0, curX = 0, curY = 0, sharpOn = false;
const HV = { scan: { scan: 1, wire: 0, edge: 0, glass: 0, solid: 0, face: 0 }, xscreen: { scan: 1, wire: 0, edge: 0, glass: 0, solid: 0, face: 0 }, real: { scan: 0, wire: 0, edge: 0, glass: 0, solid: 1, face: 1 } }, HVIEW = { orbit: ['scan', 'real', 'xscreen'], apart: ['scan', 'xscreen'] };   /* (the last of a list is the one it opens with) */
const tapEl = document.createElement('div'); tapEl.className = 'agent-tap one-tap'; tapEl.setAttribute('aria-hidden', 'true'); tapEl.innerHTML = '<i></i><i></i><b></b>'; document.body.append(tapEl);
let on = -1, clock = 0, arcPos = 0, arcVel = 0, kick = 0, kickV = 0, ptsWas = '', markOn = -1, mcx = 0, mcy = 0, kernelW = 0, eqT = 0, negAt = 0, markDy = 0, markZ = 1, show = -1, showV = 0, camI = -1, camT = 9, camWas = null, hurry = false, onT = 0; const mS = [0, 0, 0, 1], mV = [0, 0, 0, 0], KI = CH.findIndex((x) => x.id === (NEW ? 'proof' : 'kernel'));   /* (round 124: in the new story the equation is the proof's: "on the one with Verify") */ let backsOn = -1, boardHit = false; const MSI = CH.findIndex((x) => x.id === 'missions' && x.t[1] > 40), RI = CH.findIndex((x) => x.board), PI2 = CH.findIndex((x) => x.pts); const HOLD = parseFloat(new URLSearchParams(location.search).get('clock'));
let slowT = 0, slowN = 0, slowSum = 0, slowRuns = 0;
// (round 124) the points stand under the words' box of their stage ("the points should be below the Earn points text"), going softly to the next box
const ptsSays = $$('.bx-say', oneBoxEl), ptsUnder0 = [0, 0, -9]; const ptsUnder = (q, dt) => { const el = ptsSays[q]; if (!el) return null; const r = el.getBoundingClientRect(), pl = parseFloat(getComputedStyle(el).paddingLeft) || 16, x = r.left + pl, y = r.bottom - Math.min(18, pl), nowT = performance.now();   /* (round 127: inside the box, at its foot) */
  if (nowT - ptsUnder0[2] > 250 || still || lay.design === 'studio') { ptsUnder0[0] = x; ptsUnder0[1] = y; }   /* (round 223, the owner: "the points are moving over the screen": in Studio the count stays in its box, no chase across) */ else { const k = 1 - Math.exp(-dt * 6); ptsUnder0[0] += (x - ptsUnder0[0]) * k; ptsUnder0[1] += (y - ptsUnder0[1]) * k; } ptsUnder0[2] = nowT; return ptsUnder0; };
// (round 124) the frame's way to a new part: [seconds, swing] from a mark (its options' g) or, as a stage begins, from the stage (gl)
const glideOf = (c, mk) => (mk && typeof mk[3] === 'object' && mk[3].g) || (c.gl && clock < c.t[0] + 0.3 ? c.gl : null);
// (round 124) the missions lists' frames go with the screen's scroll (src/agent.js: S.mS, where the lists are now): [top, bottom] in the picture's points
// (round 191) in Studio's Missions only the status line stays at the top (72) and the switch at the foot (from 1440); its name and points go up with the
// lists, so the first stage's frame is round them, in the middle
let MTOP = 184, MBOT = 1572; const MFEED0 = PARTS.missionFeed.slice(), studioParts = (on) => { MTOP = on ? 72 : 184; MBOT = on ? 1440 : 1572; const S0 = PARTS.screen, w = S0[2] - S0[0], hh = S0[3] - S0[1]; PARTS.missionFeed = on ? [S0[0] + w * 0.025, S0[3] - (hh * 524) / 1600, S0[0] + w * 0.975, S0[3] - (hh * 104) / 1600, S0[4]] : MFEED0.slice(); if (!PARTS.board0) PARTS.board0 = PARTS.board.slice(); PARTS.board = on ? [S0[0] + w * 0.025, S0[3] - hh * 0.985, S0[0] + w * 0.975, S0[3] - hh * 0.142, S0[4]] : PARTS.board0.slice();   /* (round 207: the missions frame takes in the line under the points; the leaderboard's starts just over its points) */ Object.assign(MLIST, on ? { missionApps: [532, 960], missionOS: [1040, 1468], missionSecurity: [1548, 1976] } : { missionApps: [620, 1030], missionOS: [1075, 1484], missionSecurity: [1528, 1938] }); };
const MLIST = { missionApps: [620, 1030], missionOS: [1075, 1484], missionSecurity: [1528, 1938] }, mlists = (m) => { { const on = !!osTheme()?.studio || lay.design === 'studio'; if (on !== (MTOP === 72)) studioParts(on); } const S0 = PARTS.screen, w = S0[2] - S0[0], hh = S0[3] - S0[1]; for (const [k, [a, b]] of Object.entries(MLIST)) PARTS[k] = [S0[0] + w * 0.033, S0[3] - (hh * Math.min(MBOT, b - m)) / 1600, S0[0] + w * 0.967, S0[3] - (hh * Math.max(MTOP, a - m)) / 1600, S0[4]]; };
// (round 124, the owner: the order's box "cut off … sit it in the window so it is easier to see") it stands wholly inside the window, its height as it
// is when its headline is written out (so it does not move while that is typed)
let fitWas = '', fitH = '', fitHH = 0; const fitL = new Map(); let fitKey = '', fitN = 0; const fitBox = (i, W, H, narrow) => { { const fk = `${i} ${W} ${H} ${narrow}`; if (fk === fitKey && ++fitN % 8) return; fitKey = fk; }   /* (round 144: measured every eighth frame and when the stage or the window changes, not every frame) */ const on2 = !narrow && way === 'box' && lay.boxat === 'sides';
  // (every box) never past the window's right edge, the navigation line's room kept (the claim's box ran out of the window)
  { const el2 = ptsSays[i]; if (el2 && !CH[i].fit) { const w = el2.offsetWidth, x0 = W * CH[i].say[0], room = lay.design === 'studio' && W >= 1200 ? 230 : 96, k = on2 && x0 + w > W - room ? String(Math.round(Math.max(24, W - room - w))) : '';   /* (round 191: in Studio the list of the stages stands at the right: the tile keeps clear of it) */ if ((fitL.get(i) || '') !== k) { fitL.set(i, k); el2.style.left = k ? `${k}px` : ''; } } }
  const fi = CH.findIndex((x) => x.fit), el = fi >= 0 ? ptsSays[fi] : null; if (!el) return;
  if (on2 && fitH !== `${W} ${H}`) { const hd = el.querySelector('h1, h2'), was = hd.textContent; hd.textContent = CH[fi].bh || CH[fi].h; fitHH = el.offsetHeight; hd.textContent = was; fitH = `${W} ${H}`; }
  const w = el.offsetWidth, x = on2 ? clamp(W * CH[fi].say[0], 24, Math.max(24, W - w - 96)) : 0, y = on2 ? clamp((H - fitHH) / 2 + 12, 76, Math.max(76, H - fitHH - 24)) : 0, k2 = on2 ? `${Math.round(x)} ${Math.round(y)}` : '';
  if (k2 !== fitWas) { fitWas = k2; el.style.left = on2 ? `${Math.round(x)}px` : ''; el.style.top = on2 ? `${Math.round(y)}px` : ''; } };
// Declarative chapter asset manifest (reorder-safe): warm current chapter immediately, next 2 + prev 1 during idle slices
const CHAPTER_ASSETS = {
  phone: { screens: ['side'] },
  math: { os: ['home'], screens: ['side'] },
  kernel: { os: ['home'], die: true },
  proof: { os: ['home'], die: true },
  compile: { os: ['updates', 'updates-busy', 'missions', 'board', 'home-bounties', 'settings-bounties'] },
  'open-source': { os: ['home', 'missions', 'board', 'home-bounties', 'settings-bounties'], screens: ['dark'], die: true },
  missions: { os: ['missions', 'board', 'home-bounties', 'settings-bounties'], feed: true },
  'missions-apps': { os: ['missions', 'home-bounties', 'settings-bounties'], feed: true },
  'missions-os': { os: ['missions', 'home-bounties', 'settings-bounties'], feed: true },
  'missions-security': { os: ['missions'], feed: true },
  ask: { os: ['agent'], screens: ['side', 'agent'] },
  write: { os: ['agent'], screens: ['agent'] },
  build: {},
  home: { os: ['home'], screens: ['dark'] },
  share: { os: ['home'], screens: ['dark'] },
  points: { os: ['store-mix', 'store-mix-games', 'store-mix-long', 'store-add'], screens: ['store', 'storeAdd'] },
  rank: { os: ['board'], faces: true, mac: true },
  order: { screens: ['side'], mac: true },
  mac: { os: ['board'], faces: true, mac: true },
  'mac-models': { mac: true },
  'mac-missions': { mac: true },
  'mac-build': { mac: true },
  'order-again': { screens: ['side'] },
  sentinel: { die: true },
  shield: { die: true },
  back: { back: true },
};
const warmedCh = new Set();
const scheduleWarm = typeof requestIdleCallback === 'function' ? (fn) => requestIdleCallback(fn, { timeout: 300 }) : (fn) => setTimeout(fn, 45);
function warmOneChapter(idx) {
  if (idx < 0 || idx >= N) return;
  const id = CH[idx].id, stu = lay.design === 'studio';
  const key = `${id}:${stu ? 1 : 0}`;
  if (warmedCh.has(key)) return;
  warmedCh.add(key);
  const spec = CHAPTER_ASSETS[id];
  if (!spec) return;
  if (stu) {
    if (spec.os) preloadOsPics(...spec.os);
  } else {
    if (spec.screens) preloadScreens(...spec.screens);
    if (spec.feed) warmFeed();
    if (spec.faces) preloadFaces();
  }
  if (spec.die && h.phone.warmDie) h.phone.warmDie();
  if (spec.back && h.phone.warmBack) h.phone.warmBack();
  if (spec.mac && macDemoApi && macDemoApi.warm) macDemoApi.warm();
}
function prepareChapters(idx) {
  warmOneChapter(idx);
  scheduleWarm(() => { warmOneChapter(idx + 1); warmOneChapter(idx + 2); warmOneChapter(idx - 1); });
}

// Track user activity to throttle idle rendering cleanly (matching violet-web-perf's 1400ms settle grace)
let lastActiveAt = performance.now() - 1000, lastScrollSeen = scrollY, lastPointerAt = 0;
const markActive = () => { lastActiveAt = performance.now(); wake(); };
for (const ev of ['scroll', 'wheel', 'pointermove', 'pointerdown', 'touchstart', 'touchmove', 'keydown', 'resize', 'click', 'hashchange']) addEventListener(ev, markActive, { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastActiveAt = performance.now(); wake(); } });
if (document.fonts) document.fonts.ready.then(wake);
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { ptX = (e.clientX / innerWidth) * 2 - 1; ptY = (e.clientY / innerHeight) * 2 - 1; lastPointerAt = performance.now(); } }, { passive: true });

// Ensure hash deep links (#ch-*) land accurately once chapters are measured
measureSecs();
if (location.hash === '#about' || location.hash === '#violet-os' || /^#ch-/.test(location.hash)) {
  const target = document.getElementById(location.hash.slice(1));
  if (target) {
    const targetTop = target.getBoundingClientRect().top + scrollY;
    if (Math.abs(scrollY - targetTop) > 4) window.scrollTo({ top: targetTop, behavior: 'instant' });
    const hs = document.querySelector('.hero-start'); if (hs) hs.remove();
  }
}

// Atomic first-live-3D handoff from instant Studio shell
let heroLiveDone = false;
h.onDraw = () => {
  if (heroLiveDone) return;
  heroLiveDone = true;
  try { performance.mark('violet:live-hero'); } catch {}
  const d = document.documentElement;
  const hs = document.querySelector('.hero-start');
  if (hs) {
    const firstBox = bxSays[0];
    if (firstBox) {
      const h1 = firstBox.querySelector('h1');
      if (h1 && !h1.textContent) h1.textContent = CH[0].bh || CH[0].h;
      firstBox.classList.add('on', 'typed', 'hero-adopted');
    }
    d.dataset.heroLive = '1';
    hs.remove();
  } else {
    d.dataset.heroLive = '1';
  }
};

// Smart idle cadence: 60 FPS during any motion/spring/animation (1400ms grace); 12.5 FPS on live prompts/mac; 4 FPS on static chapters
h.isIdle = () => {
  if (scrollY !== lastScrollSeen) { lastScrollSeen = scrollY; lastActiveAt = performance.now(); return false; }
  const now = performance.now();
  if (now - lastActiveAt < 600) return false;
  if (on < 0 || !CH[on]) return false;
  if (on === 0 && !still && lay.design === 'studio' && heroUp < 2.2) return false;
  const c = CH[on], narrow = innerWidth < 821, len = c.t[1] - c.t[0];
  if (len > 0 && clock < c.t[1] - 0.001) return false;
  if (leapT < 0.9 || camT < 1.1 || laserT > 0 || ptsWas !== '' || Math.abs(kick) > 0.001 || Math.abs(kickV) > 0.005) return false;
  if (on === KI && eqT * 2200 < eqTotal + 150) return false;
  if (OSI >= 0 && on === OSI && onT < 2.6) return false;
  if (narrow && heroSolidSm > 0.01 && on > 0) return false;
  if (narrow) {
    for (const k of MSK) if (Math.abs(mobSv[k] || 0) > 0.02) return false;
    for (let k = 0; k < 5; k++) if (Math.abs(mMV[k] || 0) > 0.01) return false;
  } else {
    if (on === 0 && (lay.hero || 'rise') !== 'still' && (riseOf(heroUp) < 0.999 || num.hspin > 0 || now - lastPointerAt < 800)) return false;
    if (/^order/.test(c.id) && now - lastPointerAt < 800) return false;
    if (Math.abs(arcVel) > 0.002) return false;
  }
  if (macK.s != null && Math.abs(macK.v) > 0.005) return false;
  const S = h.play && h.play.S;
  if (S && h.phone.screenVisible !== false) {
    if (S.xf != null && S.xf < 1) return false;
    if ((S.bk || 0) > 0 && S.bk < 1) return false;
    if (S.mission != null && S.mS != null && Math.abs(S.mission - S.mS) >= 0.05) return false;
    if (S.scene === 'compile' && (S.sceneK || 0) < 0.999) return false;
  }
  if (c.scene === 'prompts') return on === 0 ? 'slow' : (now - lastActiveAt > 5000 ? 'rest' : 'slow');
  if (c.mac && macK.s != null && macK.s >= 0.998) return 'slow';
  return 'rest';
};

const foA = [0, 0], foB = [0, 0], foCur = [0, 0], mTo = [0, 0, 0, 1], camWasBuf = [0, 0];
let hasCamWas = false;
const mobA = [0, 0, 0, 0, 0, 0], mobB = [0, 0, 0, 0, 0, 0], mobCur = [0, 0, 0, 0, 0, 0];
const poseOut = { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, focus: 0, ex: 0, wire: 0, edge: 0, pulse: 0, scan: 0, xr: 1, band: 0, pal: 0, alert: 0, light: 1, rim: 1, env: 0, face: 0, a: 1 };
const lastPoseObj = { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0 }, leapFromObj = { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0 };
const followBuf = [0, 0], selBuf = [0, 0, 0, 0], spotBuf = [3.75, 1.25, 0, 0];
function lastAt(arr, t) { if (!arr) return null; for (let k = arr.length - 1; k >= 0; k--) if (t >= arr[k][0]) return arr[k]; return null; }

h.onFrame = (time, dt) => {
  // (round 99) if frames still come late (under about 50 a second over two seconds), the handset is drawn a step coarser, once at a time
  if (dt < 0.2 && h.ease && time > 6) { slowT += dt; slowN++; slowSum += dt; if (slowT > 2) { slowRuns = slowSum / slowN > 0.0195 ? slowRuns + 1 : 0; if (slowRuns >= 3) { h.ease(); slowRuns = 0; } slowT = slowN = slowSum = 0; } }   /* (three slow spells of two seconds in a row, and not while the page is still coming) */
  const W = innerWidth, H = innerHeight, narrow = W < 821, runWay = way === 'run', bxW = way === 'box' || runBox;
  const isTyping = document.documentElement.dataset.typing === '1' || !!(updatesInp && document.activeElement === updatesInp);
  const mkKey = `${W}x${H}:${way}:${lay.msnap || ''}:${num.pace}`;
  if (!(narrow && isTyping) && (mkKey !== secMeasKey || secTops.length !== secs.length)) measureSecs();
  const sy = isTyping ? 0 : window.scrollY;
  if (osChapter) {
    const offset = sy + 28 - secTops[osIndex];
    document.body.classList.toggle('over-violet-os', offset >= 0 && offset < secHeights[osIndex]);
  }
  let i = 0, pos = 0;
  if (runWay) { const mid = H * (lay.runat === 'centre' && !narrow ? 0.86 : 0.5); let top = 0, hh = H; for (let k = 0; k < secs.length; k++) { const rt = secTops[k] - sy; if (rt <= mid) { i = k; top = rt; hh = secHeights[k]; } } pos = clamp(i + (mid - top) / Math.max(1, hh) - 0.5, 0, N - 1); }
  else { let k0 = 0, top = 0, hh = H; for (let k = 0; k < secs.length; k++) { const rt = secTops[k] - sy; if (rt <= 1) { k0 = k; top = rt; hh = secHeights[k]; } } pos = clamp(k0 - top / Math.max(1, hh), 0, N - 1); i = Math.round(pos); }
  // (round 99) the show's own place. It goes with the page, softly, but does not leave a stage before what must be seen of it has been
  // (its "need", or its end): the stage then plays on, a little faster, and the view moves on when that is done. Far ahead (a leap
  // through the page) it goes along at once. The scroll moves the show; it never drives a stage's clock (that made it race)
  if (!runWay) { const cq = on >= 0 ? CH[on] : null, open = !cq || cq.t[1] === cq.t[0] || clock >= (cq.need ?? cq.t[1]) - 0.001, mode = lay.stay || 'soft', free = mode === 'off' || narrow || line.scrubbing || show < 0 || still || Number.isFinite(HOLD) || Math.abs(pos - show) > 1.4, past = mode === 'soft' && pos > on + 1.35;   /* (round 105, the owner: harder to skip. Soft: held, and let go only once the page is a third into the stage after the next one's start) */   /* (round 100: by default the show is where the page is, as before; waiting for a stage is the setting "wait") */
    hurry = mode !== 'off' && !open && pos > on + 0.2; if (free) { if (!still && show >= 0 && lastPose && Math.abs(pos - show) > 1.4) { leapFromObj.x = lastPose.x; leapFromObj.y = lastPose.y; leapFromObj.s = lastPose.s; leapFromObj.rx = lastPose.rx; leapFromObj.ry = lastPose.ry; leapFromObj.rz = lastPose.rz; leapFrom = leapFromObj; leapT = 0; } show = pos; showV = 0; }   /* (round 155: a leap of more than a stage and a half: straight there, the handset eased from where it was, below) */ else { const lim = open || past || pos < show ? pos : Math.min(pos, Math.max(show, on + 0.13)), d = lim - show; const capIn = CH[Math.min(N - 1, Math.floor(show) + 1)].slowIn, cap = SECL >= 0 && show > SECL - 0.02 && show < SECL + 1 ? 0.7 : capIn && show < N - 1 ? capIn : 3;   /* (round 149, slowIn: "from open source it to the Store it is too fast and not smooth": the step into such a stage at most so many stages a second) */ show += clamp(d * (1 - Math.exp(-dt * 11)), -cap * dt, Math.min(cap, past && !open ? 1.7 : 3) * dt);   /* (round 135: the last turn, from the proof to the order, is seen: at most 0.7 stages a second there) */ showV = 0; if (Math.abs(lim - show) < 0.0004) show = lim; }   /* (round 131, the owner: "in Farb's the scroll is snappier, which is good": the team's own follow, at most 3 stages a second) */   /* (round 116, measured: let go of a held stage, the show ran after the page at 3 stages a second and the handset with it at 74 units a second. Now at 0.85 at most, taken up and let down softly; far behind, 1.8) */
    pos = show; i = Math.round(pos); }
  const c = CH[i], len = c.t[1] - c.t[0], mk = lastAt(c.marks, clock);
  onT += dt;
  if (i !== on) { const prevId = on >= 0 ? CH[on].id : '', prevEl = on >= 0 ? bxSays[on] : null, goOn = on >= 0 && i === on + 1 && CH[on].t[1] > c.t[0] && clock > c.t[0] && clock < c.t[1]; on = i; onT = 0; if (!goOn) clock = c.t[0];   /* (round 128: a stage that has played on into the next one's time hands it its clock) */ [links, says, pills].forEach((list) => list.forEach((x, k) => x.classList.toggle('on', k === i))); document.documentElement.dataset.ch = c.id; prepareChapters(i);
    if (narrow && !still && prevEl && bxSays[i] && ((prevId === 'missions-apps' && c.id === 'missions-os') || (prevId === 'missions-os' && c.id === 'missions-apps'))) { const el = bxSays[i], dy = prevEl.getBoundingClientRect().top - el.getBoundingClientRect().top; if (Math.abs(dy) > 20) { el.classList.add('bx-fly'); const anim = el.animate([{ transform: `translate3d(0, ${dy.toFixed(1)}px, 0) scale(1)`, offset: 0 }, { transform: `translate3d(0, ${(dy * 0.45).toFixed(1)}px, 0) scale(0.98)`, offset: 0.42 }, { transform: 'translate3d(0, 0, 0) scale(1)', offset: 1 }], { duration: 810, delay: 155, fill: 'backwards', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }); const done = () => el.classList.remove('bx-fly'); anim.onfinish = done; anim.oncancel = done; } } }
  // the handset plays the stage once it is there (a long one a little faster), then waits at its end
  if (len > 0 && clock < c.t[1] && (still || onT > 0.55 || pos > i - (c.side ? 0.3 : c.id === 'share' ? 0.52 : 0.42))) { const slowM = lastAt(c.slows, clock); clock = Math.min(   /* (round 103: a stage that is on plays after half a second wherever the page has stopped; it waited for the page to come nearer, and stood still if it did not) */ c.t[1], clock + (still ? len : dt * (hurry ? 1.6 : 1) * (slowM ? slowM[1] : c.slow || 1) * (c.rate ?? len / clamp(len, 2.4, 7))   /* (slows, round 103: a stage may run slower from a moment on: [[clock, how fast], …]) */)); }
  if (Number.isFinite(HOLD)) clock = HOLD;   // (a link with ?clock=35 holds the run at that moment: for looking at one touch)
  // a mission that is started: the agent again, with the mission's request on it (the run's own agent screen, at its moments 5.25 … 8.3)
  // (round 96: and that agent stays on the screen through security, until the back)
  { const own = c.id === 'missions' && clock > 50.2, tail = own || (!TELL && (MSI >= 0 ? i > MSI : i >= MATHI) && i < N - 1); h.t = own ? lerp(7.5, 7.58, clamp((clock - 50.2) / 4.4)) : tail ? (MSI >= 0 ? 8.3 : 23.6) : c.board ? (clock - c.t[0] < 1.2 ? 40.6 : 48.2) : c.hold ? Math.min(clock, c.hold) : clock;   /* (round 97: the mission's words are there at once; under the leaderboard as it goes, the missions already; a stage may hold the screen while its own clock runs on) */   /* (under the leaderboard: the Store as the points left it) */ if (h.play && h.play.S && h.play.S.R) { h.play.S.mission = c.mission ?? null;   /* (round 132, the owner: "with his it feels like one real swipe … this is more satisfying": the stage's own place; the list swipes there, src/agent.js) */   /* (round 124: the screen scrolls with the page between two lists) */ if (h.play.S.mS != null) mlists(h.play.S.mission ?? h.play.S.mS);   /* (round 133, the owner: "the box lagging too much behind on the missions": the frame's parts where the list will be, so the frame goes straight there while the list swipes into it) */ h.play.S.R.wish = tail && MSI >= 0 ? 'Build a camera app' : null; h.play.S.board = c.board ? Math.max(0, clock - c.t[0]) : null; const keepHero = lay.design === 'studio' && !c.scene && (pos < 1.2 || heroSolidSm > 0.004); h.play.S.scene = c.scene === 'compile' && COMPV === 'x-ray' ? 'clear' : c.scene || (keepHero ? 'prompts' : null); h.play.S.sceneK = c.scene ? clamp((clock - c.t[0]) / Math.max(0.01, c.t[1] - c.t[0])) : 0; h.play.S.heroT = on === 0 ? heroUp : keepHero ? 9 : null; } }
  const tb = on === RI ? clock - CH[RI].t[0] : -1;   // (the leaderboard's own seconds)
  if (way === 'box' && lay.eq !== eqNow) eqBuild(lay.eq);
  if (eqPaths.length && way === 'box') { eqT = on === KI ? eqT + dt : 0; eqDraw(still ? 1e6 : on === KI ? eqT * 2200 : 0); }
  setScreenNeg(!!h.phone.screenNeg); { const cS = CH[on], lS = cS ? cS.t[1] - cS.t[0] : 0; if (lS > 0 && Math.abs(pos - on) < 0.03 && on < N - 1) { followBuf[0] = on; followBuf[1] = clamp((clock - cS.t[0]) / lS) * 0.75; line.follow(followBuf); } else line.follow(null); }   /* (round 158: the line follows the stage's own time while the page rests on it) */ setEdgeWay(lay.agentedge || 'liquid');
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
  { const tab = CAMS[lay.cam] || CAMS.orbit, jj = clamp(Math.floor(pos), 0, N - 2), tt = ease5((pos - jj - 0.14) / 0.72), opt = (m) => (m && typeof m[3] === 'object' ? m[3] : m && m[3] === 0 ? { f: 0 } : null);
    const fo = (q, out) => { const cq = CH[q], m = cq.marks ? (q === i ? mk : q < i ? cq.marks[cq.marks.length - 1] : cq.marks[0]) : null, om = opt(m), pp = m && (!om || om.f !== 0) && m[1] !== 'screen' && m[1] !== 'all' ? PARTS[m[1]] : null; if (pp) { out[0] = (pp[0] + pp[2]) / 2; out[1] = (pp[1] + pp[3]) / 2; } else { out[0] = tab[q].cx; out[1] = tab[q].cy; } return out; };
    // (round 97) on a spring that does not overshoot (it went at once and stopped short): the part in the middle, and what a mark asks
    // besides: dy the handset higher, z it smaller or larger
    const cur = fo(i, foCur), o = opt(mk); mTo[0] = cur[0]; mTo[1] = cur[1]; mTo[2] = (o && o.dy) || 0; mTo[3] = (o && o.z) || 1; if (markOn !== i) { markOn = i; mS[0] = mTo[0]; mS[1] = mTo[1]; mV[0] = mV[1] = 0; }
    { const w = 2.6, hh = Math.min(dt, 0.05), n = Math.max(1, Math.ceil(hh / 0.008)), hs = hh / n; for (let k = 0; k < 4; k++) { if (still) { mS[k] = mTo[k]; mV[k] = 0; continue; } for (let q = 0; q < n; q++) { mV[k] += (w * w * (mTo[k] - mS[k]) - 2 * w * mV[k]) * hs; mS[k] += mV[k] * hs; } } }
    const a = jj === i ? mS : fo(jj, foA), b = jj + 1 === i ? mS : fo(jj + 1, foB), near = 1 - smooth(clamp((Math.abs(pos - i) - 0.3) / 0.2)); C.cx = lerp(a[0], b[0], tt); C.cy = lerp(a[1], b[1], tt);
    // (round 116, measured: 3 units in one frame) half way between two stages the one that counts as "on" changes, and a stage left before its last
    // mark was taken at that mark from then on: the view's middle leapt. What was shown is kept and let go softly
    if (camI !== i) { if (hasCamWas && Math.abs(i - camI) === 1 && !still) { camOff[0] = camWasBuf[0] - C.cx; camOff[1] = camWasBuf[1] - C.cy; camT = 0; } camI = i; }
    camT += dt; if (camT < 1.1) { const ce = 1 - ease5(camT / 1.1); C.cx += camOff[0] * ce; C.cy += camOff[1] * ce; } camWasBuf[0] = C.cx; camWasBuf[1] = C.cy; hasCamWas = true;
    markDy = mS[2] * near + lerp(CH[jj].up || 0, CH[jj + 1].up || 0, tt); markZ = lerp(1, mS[3], near); }
  // in the way "box" the handset stands at the other side of the words' box
  const j = clamp(Math.floor(pos), 0, N - 2), side = runBox ? 2.3 : way === 'box' && lay.boxat === 'sides' ? lerp(CH[j].sx ?? (CH[j].say[0] < 0.5 ? 2.3 : -2.3), CH[j + 1].sx ?? (CH[j + 1].say[0] < 0.5 ? 2.3 : -2.3), smooth(pos - j)) : way === 'box' && lay.boxat === 'log' ? 3.2 : 0;
  // (round 110, after the owner's look on his iPhone: "too zoomed in … wtf is going on on the phone") on a phone the handset is seen WHOLE and
  // stands still: as large as the room between the bar and the words (or the chapters' keys) allows, never wider than four fifths of the window.
  // What is spoken of is shown by the frame. "Near" brings it a little nearer to that part (at most 1.18 times: the handset stays inside the window). The room is read from each
  // stage's own words' box, so a tall box (what you get, the designs) makes the handset smaller instead of lying on it
  poseOut.x = 0; poseOut.y = C.y; poseOut.s = C.s; poseOut.rx = C.rx; poseOut.ry = C.ry; poseOut.rz = C.rz; poseOut.glass = 0; poseOut.focus = C.focus; poseOut.ex = 0; poseOut.wire = 0; poseOut.edge = 0; poseOut.pulse = C.pulse; poseOut.scan = C.scan; poseOut.xr = C.xr; poseOut.band = C.band; poseOut.pal = 0; poseOut.alert = 0; poseOut.light = 1; poseOut.rim = 1; poseOut.env = 0; poseOut.face = 0; poseOut.a = 1;
  const mobPose = () => { const cH = stEl.clientHeight || H, upx = cH / VIEW, uw = W / upx, m = lay.mob || 'foot', zm = lay.mzoom, jj = clamp(Math.floor(pos), 0, N - 2), tt = smooth(clamp((pos - jj - 0.14) / 0.72));
    const nameOf = (q) => { const cq = CH[q], mm = cq.marks ? (q === i ? mk : q < i ? cq.marks[cq.marks.length - 1] : cq.marks[0]) : null; return (mm ? ((mm[3] === 0 || (typeof mm[3] === 'object' && mm[3].f === 0)) ? cq.part : mm[1]) : cq.part) || 'all'; };
    const one = (q, out) => { const name = nameOf(q), scr = name === 'screen', pp = name !== 'all' && !scr ? PARTS[name] : null, el = bxSays[q], bm = bxMetrics[q], ct = bm && bm[1] ? bm[0] : el ? el.offsetTop : H * 0.8, cb = ct + (bm && bm[1] ? bm[1] : el ? el.offsetHeight : H * 0.1);
      const top = m === 'top' || ((m === 'auto' || (TELL && lay.design === 'studio')) && el && el.dataset.at === 'top');   /* (round 203: Studio's story puts some boxes at the top on a phone: the handset then stands under them) */ let rt = 64, rb = mNavTop - 10; if (byLike(m, el)) { /* the words stand on the handset */ } else if (top) rt = Math.max(rt, cb + 14); else rb = Math.min(rb, ct - 14);
      let sc = Math.min(((rb - rt) * 0.96) / (HSH * upx), (W * 0.8) / (HSW * upx)), yp = (rt + rb) / 2, x = 0;
      if (TELL && lay.design === 'studio' && /^order/.test(CH[q].id)) { sc = (W * 0.64) / (HSW * upx); yp = 54 + H * 0.015 + (HSH * sc * upx) / 2; out[0] = sc; out[1] = 0; out[2] = (cH / 2 - yp) / upx; out[3] = 0.6; out[4] = 0; out[5] = -0.3; return out; }   /* (round 213: smaller and higher so the Violet phone card + Apple Pay/Link + Buy button don't cover it) */
      if (q === N - 1 && lay.mend !== 'whole') { sc = (W * 0.9) / (HSW * upx); yp = 64 + H * 0.05 + (HSH * sc * upx) / 2; out[0] = sc; out[1] = 0; out[2] = (cH / 2 - yp) / upx; out[3] = 0.6; out[4] = 0; out[5] = -0.16; return out; }
      if (q === 0 && lay.open !== 'plain' && name === 'all') { sc = (W * 0.72) / (HSW * upx); yp = (top ? cb + cH * 0.03 : 59 + cH * 0.066) + (HSH * sc * upx) / 2; out[0] = sc; out[1] = 0; out[2] = (cH / 2 - yp) / upx; out[3] = 0.6; out[4] = 0; out[5] = -0.48; return out; }
      const xcalm = TELL && lay.design === 'studio' && CH[q].cam && CH[q].cam.scan;   /* (round 206, the owner: the seen-through stages "weirdly cut off": on a phone the handset stays whole, the frame on the kernel) */
      const stuT = TELL && lay.design === 'studio';
      if (stuT && CH[q].id === 'points') sc *= 1.07;   /* (round 252, the owner: "the camera on a phone slightly more zoomed in on that": the Store a little nearer, its head still clear of the bar) */
      if ((zm === 'near' || zm === 'guide' || stuT) && pp && !(stuT && /^missions/.test(CH[q].id))) { const g = stuT || (zm === 'guide' && !xcalm), cx = (pp[0] + pp[2]) / 2, cy = (pp[1] + pp[3]) / 2, z = clamp(((stuT ? 0.5 : g ? 0.64 : 0.7) * uw) / ((pp[2] - pp[0]) * sc), 1, stuT ? 1.7 : g ? 1.9 : 1.18); sc *= z; x = -cx * sc * (g ? 1 : stuT ? 0.4 : 0.75);
        if (g) { yp = rt + (rb - rt) * 0.46 + cy * sc * upx; if (stuT) { const hh = (HSH * sc * upx) / 2; yp = Math.max(Math.min(yp, rt + 16 + hh), rb - 16 - hh); if (CH[q].id === 'kernel') yp -= Math.min(H * 0.068, 56); } } else { const over = Math.max(0, HSH * sc * upx - (rb - rt)) / 2; yp = clamp(yp + cy * sc * upx * 0.75, yp - over, yp + over); } }
      if (stuT && /^missions/.test(CH[q].id)) { sc = (W * 0.93) / (HSW * upx); x = 0; const hh = (HSH * sc * upx) / 2; yp = CH[q].id === 'missions' || CH[q].scene === 'os-apps' || CH[q].scene === 'os-settings' ? rt + 8 + hh : CH[q].id === 'missions-apps' ? Math.max(rt + (rb - rt) * 0.46 + (pp ? (pp[1] + pp[3]) / 2 : 0) * sc * upx, rt + 8 + hh) : Math.min(rt + (rb - rt) * 0.46 + (pp ? (pp[1] + pp[3]) / 2 : 0) * sc * upx, rb - 8 - hh * 0.25);
        if (OS_EXP) {
          if (CH[q].id === 'missions') { x = -0.18; }
          else if (CH[q].scene === 'os-apps') { sc = (W * 0.885) / (HSW * upx); x = 0.24; yp = rt + 16 + (HSH * sc * upx) / 2; }
          else if (CH[q].scene === 'os-settings') { sc = (W * 0.895) / (HSW * upx); x = -0.22; yp = rt + 8 + (HSH * sc * upx) / 2; }
          else if (CH[q].id === 'missions-security') { x = 0.16; }
        } }
      const r = lay.mturn === 'calm' ? CAMS.calm[q].ry : (CAMS[lay.cam] || CAMS.calm)[q].ry;
      let turn = xcalm ? (Math.abs(r) > 0.6 ? r * 0.8 : clamp(r * 0.3, -0.22, 0.22)) : lay.mturn === 'calm' ? (Math.abs(r) < 1 ? r * 0.3 : r) : Math.abs(r) < 1 ? r * 0.75 : r;   /* (round 170: turning, the desktop's own turn for each chapter, so the eye is led) */
      if (OS_EXP && stuT && /^missions/.test(CH[q].id)) {
        turn = CH[q].id === 'missions' ? -0.12 : CH[q].scene === 'os-apps' ? 0.21 : CH[q].scene === 'os-settings' ? -0.19 : 0.14;
      }
      if (xcalm && Math.abs(r) > 0.6 && CH[q].id !== 'open-source') { sc *= 0.8; x = 0; if (stuT && CH[q].id === 'proof') { const hh2 = (HSH * sc * upx) / 2; yp = lerp(yp, rt + 16 + hh2, 0.52); } }   /* (the handset taken apart, turned to show its layers: smaller, so all of them stand in the window) */
      out[0] = sc; out[1] = x; out[2] = (cH / 2 - yp) / upx; out[3] = pp ? 0.3 : 0.6; out[4] = name === 'all' ? 0 : 1; out[5] = turn; return out; };
    const cur = one(i, mobCur); if (mobOn !== i || still) { mobOn = i; for (let k = 0; k < 5; k++) { mM[k] = cur[k]; mMV[k] = 0; } } else { const w = TELL && lay.design === 'studio' ? (num.msm > 0 ? 40 : 17.6) : (num.msm > 0 ? 10 : 3.2), hh = Math.min(dt, 0.05), n = Math.max(1, Math.ceil(hh / 0.008)), hs = hh / n; for (let k = 0; k < 5; k++) for (let q = 0; q < n; q++) { mMV[k] += (w * w * (cur[k] - mM[k]) - 2 * w * mMV[k]) * hs; mM[k] += mMV[k] * hs; } }
    const end = (q, out) => { if (q === i) { out[0] = mM[0]; out[1] = mM[1]; out[2] = mM[2]; out[3] = mM[3]; out[4] = mM[4]; out[5] = cur[5]; return out; } return one(q, out); }, a = end(jj, mobA), b = end(jj + 1, mobB), L = (k) => lerp(a[k], b[k], tt), tilt = L(3); mobPart = L(4);
    const o0 = lay.open !== 'plain' && jj === 0 ? 1 - tt : 0;   /* (how much of the opening's own tilt: the main page's, 0.06 and 0.02) */
    // the melt: in Studio stone mode, use a GPU-composited opacity veil (zero per-frame WebGL canvas mask re-rasterization on iOS); fall back to canvas mask on other grounds
    { const st0 = TELL && lay.design === 'studio', wo = lay.open !== 'plain' ? 1 - smooth(clamp(pos / (st0 ? 1 : 0.6))) : 0, OIm = st0 ? CH.findIndex((c) => c.id === 'order') : -1, msFade = st0 && /^missions-(os|security)$/.test(CH[i]?.id || '') && !(OS_EXP && CH[i]?.scene === 'os-settings') ? 1 : 0, ow = Math.max(lay.mend !== 'whole' ? smooth(clamp(pos - (N - 2))) : 0, OIm >= 0 ? 1 - smooth(clamp((Math.abs(pos - OIm) - 0.3) / 0.4)) : 0, msFade), always = lay.mfade === 'melt', w = always ? 1 : Math.max(wo, ow), bIdx = always || lay.mfade === 'blur' || ow > 0.5 ? i : 0, el = bxSays[bIdx], bm0 = bxMetrics[bIdx], foot = el && !(m === 'top' || byLike(m, el) || el.dataset.at === 'top'), end = (foot ? (bm0 && bm0[1] ? bm0[0] : el.offsetTop) : mNavTop) - 6, off = (1 - w) * (cH - end + cH * 0.24 + 40), mr = (always || lay.mfade === 'blur') && box.rect ? box.rect() : null, keep = mr && mobPart > 0.5 ? Math.round(mr[3] + 8) : 0, a0 = Math.max(end - cH * (st0 ? 0.16 : 0.2), keep), a = a0 + off, b = Math.max(end + (st0 ? 36 : 0), a0 + 120) + off, d = Math.max(1, b - a), useVeil = st0 && document.documentElement.dataset.stground === 'stone', css = !useVeil && w > 0.004 ? `linear-gradient(to bottom, #000 ${a.toFixed(0)}px, rgba(0, 0, 0, 0.92) ${(a + d * 0.16).toFixed(0)}px, rgba(0, 0, 0, 0.74) ${(a + d * 0.34).toFixed(0)}px, rgba(0, 0, 0, 0.48) ${(a + d * 0.52).toFixed(0)}px, rgba(0, 0, 0, 0.22) ${(a + d * 0.72).toFixed(0)}px, rgba(0, 0, 0, 0.06) ${(a + d * 0.88).toFixed(0)}px, transparent ${b.toFixed(0)}px)` : '', wq = Math.round(wo * 200) / 200;
      if (css !== meltWas) { meltWas = css; stEl.style.webkitMaskImage = css; stEl.style.maskImage = css; }
      const vo = useVeil && w > 0.004 ? w.toFixed(3) : '0'; if (meltVeilEl.dataset.o !== vo) { meltVeilEl.dataset.o = vo; meltVeilEl.style.opacity = vo; meltVeilEl.style.visibility = vo === '0' ? 'hidden' : 'visible'; }
      if (wq !== openWas) { openWas = wq; document.documentElement.style.setProperty('--open', String(wq)); }   /* (--open: the frame round the whole handset is not there in the opening; it comes as the page leaves it) */
      // (round 117, a choice) the lower end behind a soft blur that grows towards the words
      { const bt = lay.mfade === 'blur' ? Math.max(Math.round(end - H * 0.17), keep) : -1; if (bt !== blurWas) { blurWas = bt; mfadeEl.style.display = bt < 0 ? 'none' : 'block'; if (bt >= 0) mfadeEl.style.top = `${bt}px`; } } }
    poseOut.s = L(0); poseOut.x = L(1); poseOut.y = L(2); poseOut.ry = L(5) + sway; poseOut.rx = lerp((C.rx || 0) * 0.5 * tilt, 0.06, o0); poseOut.rz = lerp((C.rz || 0) * 0.5 * tilt, 0.02, o0); return poseOut; };
  let P = poseOut;
  if (narrow) { if (runWay) { P.x = 0; P.y = 5.2 + C.y * 0.2; P.s = Math.min(0.58, C.s * 0.5); P.ry = C.ry + sway; } else mobPose(); }
  else { P.x = x0 + side + C.xo - C.cx * s * 0.7 * C.foc; P.y = y0 + C.y * yk * (1 - C.foc) - yNeed(C.cy * s * C.foc) * (y0 ? 0.15 : 1); P.s = s; P.ry = C.ry + sway; }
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
  { const sa = CH[j].sel || 0, sb = CH[j + 1].sel || 0, t = smooth(clamp((pos - j - 0.14) / 0.72)); if (sa || sb) { selBuf[0] = sa || -9; selBuf[1] = sb || -9; selBuf[2] = t; selBuf[3] = lerp(sa ? 1 : 0, sb ? 1 : 0, t); h.phone.sel = selBuf; } else h.phone.sel = null;   /* (-9: no layer; a stage without one lights none of its neighbour's) */ h.phone.chip = lerp(CH[j].chip ? 1 : 0, CH[j + 1].chip ? 1 : 0, t);
    const sw = SHI < 0 ? 0 : 1 - smooth(clamp(Math.abs(pos - SHI) / 0.55)); h.phone.bandT = lerp(0.42, 2.1, sw); if (lay.shield === 'alert') P.alert = sw > 0.5 ? 1 : 0; P.pal = sw > 0.5 ? (lay.shield === 'thermal' ? 1 : lay.shield === 'spectrum' ? 2 : 0) : 0;
    // (round 96) apart: from the claim on, its parts straight out in their order, the handset seen from its side so the whole row is in
    // the window; then near the kernel, whose part stays in the handset; then the processor (Sentinel); and in the turn to the
    // Shield, not before it, the parts come back in. SECV, a stage: turn, tilt, how near, how much the chip is in the middle, how far aside
    h.phone.apartKeep = pos > MATHI - 1.2 && pos < SECL + 1.2;   /* (round 202: security may come before other stages now: the parts come back for them) */ h.phone.apartDepth = pos > MATHI - 1.2 && pos < SECL + 0.5 ? 9.6 : 7.5;
    if (lay.secview === 'apart' && !narrow) { const q = pos - MATHI, tabS = CAMS[lay.cam] || CAMS.orbit, bk = tabS[SECL + 1], SECV = SHI >= 0 ? [[1.84, 0.16, 0.94, 0, 0.3], [2.08, 0.1, 1.5, 1, 0.45], [1.84, 0.17, 1.2, 0.7, 0.4], [-0.96, 0.06, 1.0, 0, 0], [bk.ry, bk.rx, Math.min(bk.s, nearMax), 0, 0, bk.rz, bk.y * yk]] : [[1.84, 0.16, 0.94, 0, 0.3], [2.08, 0.1, 1.5, 1, 0.45], [-0.96, 0.06, 1.05, 0.4, 0.2], [bk.ry, bk.rx, Math.min(bk.s, nearMax), 0, 0, bk.rz, bk.y * yk]]   /* (round 135: a whole turn more from the proof to the order) */, LASTQ = SECV.length - 2;   /* (round 123: the new story's security is the claim, the kernel and the proof; the turn to the proof is the one that closes) */   /* (round 102, the owner: one turn too many. Taken apart it is seen from its other side; from Sentinel it turns once, through its front, about 160 degrees, closing as it goes, and stands for the Shield with its front still seen; it goes on the same way, is seen on edge a little later, and there, where it is thinnest, the scan gives way to the handset itself; then its back) */
      apart = Math.max(apart, smooth(clamp((q + 0.62) / 0.5)) * (SHI < 0 ? 1 - smooth(clamp((q - (LASTQ + 0.04)) / 0.36)) : 1 - smooth(clamp((q - (LASTQ - 1 + 0.2)) / 0.5))));   /* (round 135, the owner: "after the mathematically verified, in this turn all the pieces return to their position and then it flips around") */
      if (q > -1 && q < LASTQ + 1) { const jq = Math.floor(q), tq = SHI < 0 && jq === LASTQ ? smooth(clamp((q - jq - 0.3) / 0.62)) : smooth(clamp((q - jq - 0.14) / 0.72)), far = bxW ? side * 1.1 : 0, at = (S) => (S ? { ry: S[0], rx: S[1], rz: S[5] || 0, s: S[2], x: x0 + side + far * S[4] - S[3] * SOC.x * Math.cos(S[0]) * S[2], y: y0 + (S[6] || 0) - S[3] * SOC.y * S[2] * 0.92 } : P), A = at(SECV[jq]), B2 = at(SECV[jq + 1]);
        for (const k2 of ['ry', 'rx', 'rz', 's', 'x', 'y']) P[k2] = lerp(A[k2], B2[k2], tq); if (SHI < 0 && jq === LASTQ) { const bump = Math.sin(Math.PI * tq); P.rx += 0.16 * bump; P.rz += 0.06 * bump; }   // (round 135: a slight tilt as it turns)
        // on edge: where the turn from the Shield to the back passes a quarter turn, the scan goes and the handset itself comes; the Shield's sheet and colours last until then
        if (jq === LASTQ) { const a0 = SECV[LASTQ][0], b0 = SECV[LASTQ + 1][0], le = b0 > a0 ? Math.floor((b0 - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2 : Math.ceil((b0 - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2, e0 = SHI < 0 && Math.abs(b0 - a0) > Math.PI ? (le - a0) / (b0 - a0) : (-Math.PI / 2 - a0) / (b0 - a0), edge = e0 > 0.05 && e0 < 0.95 ? e0 : 0.5;   /* (round 135: the last edge it passes, so it comes out of that edge as itself) */   /* (round 123: a last turn that never stands on edge, as from the proof to the order, changes half way) */ const stuX = lay.design === 'studio'; C.see = 0; C.solid = stuX ? smooth(clamp((tq - edge) / 0.45)) : 0;   /* (no seeing through in this turn, and no screen in the scan: past the edge it is the handset; round 207, Studio: the screen comes on over the rest of the turn, so it does not appear all at once when the turn ends) */ P.scan = 1 - smooth(clamp((tq - edge + (stuX ? 0.2 : 0.07)) / (stuX ? 0.4 : 0.14))); P.band = SHI < 0 ? 0 : 1 - smooth(clamp(tq / Math.max(0.05, edge - 0.05))); if (SHI >= 0 && tq < edge + 0.08) P.pal = lay.shield === 'thermal' ? 1 : lay.shield === 'spectrum' ? 2 : 0; } } } }
  // taken apart: turned so its depth is seen, and a little farther off; in the way "box" every part can have a box of its own
  // the handset answers every part that lands in it or leaves it: a small push it swings back from (more for a large part)
  if (!h.phone.onSeat && h.phone.partBoxes) h.phone.onSeat = (size, dir) => { kickV += dir * Math.min(2.2, 0.5 + size) * 1.5; };
  { const hh = Math.min(dt, 0.05), n = Math.max(1, Math.ceil(hh / 0.008)), hs = hh / n; for (let q = 0; q < n; q++) { kickV += (-144 * kick - 2 * 0.34 * 12 * kickV) * hs; kick += kickV * hs; } if (lay.design === 'studio') { kick = 0; kickV = 0; }   /* (round 207, the owner: "a janky little wiggle … up and down": the push the handset took as its parts landed, on a soft spring; none in Studio) */ if (Math.abs(kick) > 0.0004) { P.y -= kick * 0.085; P.rx = (P.rx || 0) + kick * 0.013; P.s *= 1 - kick * 0.004; } }
  h.phone.apartStyle = lay.intro === 'gather' && pos < 1 ? 'wide' : ''; if (h.phone.partRect && PARTS.chip) h.phone.partRect(h.phone.partKernel, PARTS.chip);   /* (the kernel's mark is on its part, wherever that is) */
  // (round 127, the owner: "from the leaderboard to the next thing let's try the exploded view, slightly, on phones") the handset apart a little for the claim and
  // the kernel, turned so its layers are seen, a little smaller; whole again for the proof
  let mAp = 0; if (narrow && num.mapart > 0.001 && MATHI >= 0) { const q = pos - MATHI, last = SECL - MATHI, aw = smooth(clamp((q + 0.62) / 0.5)) * (1 - smooth(clamp((q - (last - 0.8)) / 0.5))); mAp = aw * num.mapart; if (aw > 0.001) { P.ry = lerp(P.ry, 0.78, aw); P.rx = lerp(P.rx || 0, 0.1, aw); P.s *= 1 - 0.16 * aw; } }
  // (round 221, the owner: from the leaderboard to the order "turn the phone smoothly into the exploded view and return to the order screen with it
  // perfectly assembled") between the two the parts come off and go back, most apart half way, whole again as the order stands
  if (TELL && lay.design === 'studio') { const RIx = CH.findIndex((c) => c.id === 'rank'), OIx = CH.findIndex((c) => c.id === 'order'); if (RIx >= 0 && OIx === RIx + 1 && pos > RIx && pos < OIx) { const f = Math.sin(Math.PI * smooth(clamp((pos - RIx - 0.06) / 0.88))); apart = Math.max(apart, f); mAp = Math.max(mAp, f * 0.8); h.phone.apartDepth = 7.5; } }
  let osSolid = 0;
  if (OSI >= 0 && Math.abs(pos - OSI) < 0.85) {
    const osW = 1 - smooth(clamp(Math.abs(pos - OSI) / 0.85));
    osSolid = osW;
    P.ex = Math.max(P.ex || 0, osW * (narrow ? 0.68 : 0.86));
    apart = 0; mAp = 0;
    P.ry = lerp(P.ry, 1.08, osW);
    P.rx = lerp(P.rx || 0, 0.08, osW);
    P.s *= 1 + (narrow ? 0.17 : 0.23) * osW;
    P.x += (narrow ? 0.4 : 0.35) * osW;
    if (narrow) P.y -= 1.3 * osW;
    P.scan = Math.max(P.scan || 0, osW);
    selBuf[0] = 4; selBuf[1] = 1; selBuf[2] = 0.5; selBuf[3] = osW; h.phone.sel = selBuf;
  }
  h.phone.apart = narrow ? mAp : apart; if (turnOut > 0.001 && !narrow) { P.ry = lerp(P.ry, (P.ry < 0 ? -0.84 : 0.84), turnOut); P.rx = lerp(P.rx, 0.16, turnOut * 0.7); P.s *= 1 + 0.05 * turnOut; if (C.foc) { P.x = lerp(P.x, x0 + side, turnOut * 0.55); P.y = lerp(P.y, y0, turnOut * lerp(0.55, 0.16, kernelW)); } }
  { const want = way === 'box' && lay.boxparts !== 'off' && apart > 0.02 && !narrow; if (want) { const n = h.phone.partBoxes ? h.phone.partBoxes(partBuf) : 0; while (partEls.length < n) { const el = document.createElement('i'); partsEl.append(el); partEls.push(el); }
      for (let q = 0; q < n; q++) { const [x0b, y0b, x1b, y1b, e] = partBuf[q], st = partEls[q].style; const selN = CH[on].sel || (CH[on].chip ? 4 : 0), mine = selN && (selN === 4 ? q === h.phone.partKernel : (h.phone.partIds[q] || []).includes(selN)); st.opacity = (x1b - x0b > W * 0.24 || y1b - y0b > H * 0.34 ? 0 : smooth(clamp(e * 2)) * (selN ? (mine ? (selN === 4 && lay.boxmark !== 'off' ? 0 : 1) : 0.14) : 0.8)).toFixed(3);   /* (the kernel's part has the mark for a box) */ if (partEls[q].dataset.m !== (mine ? '1' : '')) partEls[q].dataset.m = mine ? '1' : '';   /* (round 158, flash: each box comes in the accent, every third blinks, then softens to white) */ if (lay.boxparts === 'flash' && !partEls[q].dataset.fl && +st.opacity > 0.08) { const el = partEls[q]; el.dataset.fl = '1'; el.style.setProperty('--fd', `${(((q * 0.37) % 1) * 0.7).toFixed(2)}s`); el.classList.toggle('fl2', q % 3 === 0); el.classList.add('fl'); }   /* (not round the few very large parts: their boxes would cover the rest) */ st.translate = `${(x0b - 3).toFixed(1)}px ${(y0b - 3).toFixed(1)}px`; st.width = `${Math.max(4, x1b - x0b + 6).toFixed(1)}px`; st.height = `${Math.max(4, y1b - y0b + 6).toFixed(1)}px`; } }
    if (want !== partsOn) { partsOn = want; partsEl.style.visibility = want ? 'visible' : 'hidden'; if (!want) partEls.forEach((el) => { delete el.dataset.fl; el.classList.remove('fl', 'fl2'); }); } }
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
      P.s = lerp(P.s, zs, n); P.ry = lerp(P.ry, ryK, n); P.rx = lerp(P.rx, 0.05, n); P.rz = lerp(P.rz, 0, n); P.x = lerp(P.x, (narrow ? 1.2 : x0 + side + (way === 'arc' || bxW ? 0.6 : 2.4)) - kx, n); P.y = lerp(P.y, y0 - 1.25 * zs * (narrow ? 0.4 : 0.92), n);
      // seen through until the presses; with the first press the screen is there again (empty: the handset's inside shows through it), the
      // liquid at the key's edge swells with each press, and at the second it comes out of that edge and floods over the whole handset,
      // which is the real one again under it (the first site's own way: wake, lit; src/agent.js draws the liquid when told "clear")
      tint = n; if (lay.xray !== 'off') { const OUT3 = (x) => 1 - (1 - clamp(x)) ** 3, here = on === K1, wake = here ? (lay.keyreveal === 'fade' ? smooth(clamp((clock - 1.9) / 0.9)) : smooth(clamp((clock - 2.9) / 0.45))) : 0,   /* (liquid: seen through until the liquid has covered it; then it is the real one) */ lit = here ? OUT3((clock - 1.25) / 0.3) : 0, sk = (here ? app * leave : n) * (1 - wake);
        P.scan = Math.max(P.scan || 0, sk); P.wire = (P.wire || 0) * (1 - sk); P.glass = (P.glass || 0) * (1 - sk); tint = sk; soft = sk * 0.55; solid = Math.max(solid * (1 - sk), lit); P.face = Math.max(lerp(0.3, 1, wake) * (here ? 1 : 0), solid, 0.26 * sk); P.xr = lerp(P.xr, 0.7, sk); clearScr = here && clock < 3.6; keyGlow = sk; } } }
  // the touch on the key, as on the first site (its own mark, .agent-tap): a finger's soft mark comes to the key from the side, presses
  // twice and goes; a fine ring leaves it at each press
  { const OUTE = (x) => 1 - (1 - clamp(x)) ** 3, kOn = on === K1 && keyN > 0.02, fin = keyN * (on === K1 ? OUTE((clock - 0.3) / 0.8) * (1 - OUTE((clock - 2.3) / 0.6)) : on < K1 ? 0.8 : 0); let tp = null; for (const [st, part, at] of TAPS) if (CH[on].id === st) { const x = (st === 'rank' ? tb + CH[RI].t[0] : clock) - at, f = smooth(clamp((x + 1.15) / 0.55)) * (1 - smooth(clamp((x - 0.62) / 0.5))); if (f > 0.01) tp = [part, x, f]; }
    const hTap = on === 0 && !still && lay.design === 'studio';
    const hPress = hTap ? Math.max(Math.sin(Math.PI * clamp((heroUp - 0.50) / 0.21)), Math.sin(Math.PI * clamp((heroUp - 0.80) / 0.21))) : 0;
    const hFin = hTap ? smooth(clamp((heroUp - 0.30) / 0.16)) * (1 - smooth(clamp((heroUp - 1.10) / 0.22))) : 0;
    if (hPress > 0) press = Math.max(press, hPress);
    tapEl.classList.toggle('hero-tap', hFin > 0.01 && !(fin > 0.01 || kOn || tp));
    tapEl.style.visibility = fin > 0.01 || kOn || tp || hFin > 0.01 ? 'visible' : 'hidden'; if (!!tp !== tapGlass) { tapGlass = !!tp; tapEl.classList.toggle('glass', tapGlass); }
    // (round 98: it comes softly, presses softly, stays a moment, lets go slowly; no rings)
    if (tp) { const pb = PARTS[tp[0]], kp = h.phone.project((pb[0] + pb[2]) / 2, (pb[1] + pb[3]) / 2, pb[4]), ts = tapEl.style; ts.transform = `translate3d(${kp.x.toFixed(1)}px, ${kp.y.toFixed(1)}px, 0) scale(${(0.9 + 0.5 * P.s).toFixed(3)})`; ts.setProperty('--dip', (smooth(clamp(tp[1] / 0.3)) * (1 - smooth(clamp((tp[1] - 0.42) / 0.55)))).toFixed(3)); ts.setProperty('--finger', tp[2].toFixed(3)); }
    if (fin > 0.01 || kOn) { const kp = h.phone.project(3.75 + 0.06, 1.25, 0), ts = tapEl.style; ts.transform = `translate3d(${kp.x.toFixed(1)}px, ${kp.y.toFixed(1)}px, 0) scale(${(0.9 + 0.5 * P.s).toFixed(3)})`; ts.setProperty('--r1', (on === K1 ? OUTE((clock - 1.35) / 0.95) : 1).toFixed(3)); ts.setProperty('--r2', (on === K1 ? OUTE((clock - 1.85) / 0.95) : 1).toFixed(3)); ts.setProperty('--dip', press.toFixed(3)); ts.setProperty('--finger', fin.toFixed(3)); }
    else if (hFin > 0.01) { const kp = h.phone.project(3.75 + 1.45 - 0.45 * hPress, 0.52, 0), ts = tapEl.style; ts.transform = `translate3d(${kp.x.toFixed(1)}px, ${kp.y.toFixed(1)}px, 0) scale(${(0.9 + 0.5 * P.s).toFixed(3)})`; ts.setProperty('--r1', '0'); ts.setProperty('--r2', '0'); ts.setProperty('--dip', hPress.toFixed(3)); ts.setProperty('--finger', hFin.toFixed(3)); } }
  // (round 104) the agent, once the side key has opened it: very slowly a little farther off, so more of it is seen
  if (!narrow && K1 >= 0) { const far = on === K1 ? smooth(clamp((clock - 3.3) / 5.2)) : on > K1 ? 1 : 0, near = 1 - smooth(clamp(Math.abs(pos - K1) / 0.5)); P.s *= 1 - 0.11 * far * near; }
  // the light (lit): even · a pool of it passing over the handset as the page is read · the edges lit from behind, the face dark (rim) ·
  // low · the rim with a glint on an edge (flare). The ground's light goes round with the page
  const a = pos * 0.7 + 2.6, lit = lay.lit === 'auto' ? (bxW ? 'moving' : 'even') : lay.lit; air.frame(time, 0.5 + 0.36 * Math.cos(a), 0.55 + 0.3 * Math.sin(a));
  h.phone.light = lit === 'moving' ? 'sweep' : lit === 'low' ? 'shadow' : lit === 'even' ? lay.light || 'studio' : 'studio';
  if (lit === 'moving') { h.phone.lightAt = 0.5 + 0.4 * Math.sin(pos * 1.3 + 0.4); P.light = 0.82 + 0.3 * Math.sin(pos * 1.9 + 1); P.env = pos * 0.6; }
  else if (lit === 'rim') { P.light = 0.3; P.rim = 2.1; P.env = pos * 0.5 + 1.2; } else if (lit === 'low') { P.light = 0.8; P.rim = 1.5; P.env = pos * 0.4; }
  if (way === 'box' && c.id === 'store') feedLis.forEach((li, q) => li.classList.toggle('in', clock > 40.95 + [0, 1.3, 2.45, 3.45, 4.35, 5.15][q]));   /* (the moments the others' apps come into the Store's list: src/agent.js, ARRIVE) */ fitBox(i, W, H, narrow);
  h.phone.shiftX = runBox && !narrow ? W * 0.2 : 0;   /* (round 232: the running text's handset is the box way's, the whole view moved right of the words) */
  if (way === 'box') { const kernelCallout = narrow && TELL && lay.design === 'studio' && c.id === 'kernel'; const keyOn = c.side && clock < 2.75; box.frame(i, dt, keyOn ? 'key' : mk ? mk[1] : c.part, keyOn ? '' : mk ? mk[2] : c.pname, { at: narrow ? (/^(by|mix|above|over|tag)$/.test(lay.mob) ? 'under' : 'sides') : lay.boxat, place: lay.mob, type: lay.boxtype, line: kernelCallout ? 'label' : runBox || narrow || (c.mac && !['alternate', 'framed'].includes(STMAC)) ? 'off' : lay.boxline, cps: num.bxt, go: lay.boxgo, join: lay.boxjoin, glide: narrow && !still ? 0.6 : 0, vis: (TELL && lay.design === 'studio' && (c.id === 'open-source' || c.id === 'proof' || c.id === 'compile' || (OS_EXP && (c.id === 'missions' || c.id === 'rank' || c.id === 'ask' || c.id === 'build' || c.id === 'share')) || c.scene === 'os-apps' || c.scene === 'os-settings' || (narrow && /^order/.test(c.id)))) || (c.mac && (narrow || !['alternate', 'framed'].includes(STMAC))) ? 0 : i === 0 && !narrow && lay.design !== 'studio' ? 1 - (1 - clamp((heroUp - ((HEROS.includes(lay.hero) ? lay.hero : 'rise') === 'rise' ? 2.1 : 0.4)) / 0.8)) ** 3 : 1, g: glideOf(c, mk), fr: c.fr, limit: mNavTop - 8, sayEl: runBox && runs[i] ? runs[i].p : null }); }
  // the points: while the app goes into the Store they are counted beside the handset, a stream of dots going from the app to the count.
  // (round 96) They stay there into the leaderboard, and there go from the count into your row, the count emptying as your row fills
  { const B = BOARD_T, ND = ptsDots.length, T0 = TELL && lay.design === 'studio' ? (OS_EXP && CH[PI2]?.id === 'share' ? 26.0 : STORE_T.done) : 39.0,   /* (round 238: in Studio the Store goes down to Games first, so your game is in its list a second later) */ GAP = 0.2, FLY = 1.15,   /* (round 97: once the app is in the Store's list, not before) */ w = TELL && lay.design === 'studio' ? (PI2 < 0 ? 0 : 1 - smooth(clamp((Math.abs(pos - PI2) - 0.3) / 0.3))) : PI2 < 0 ? 0 : pos < PI2 ? 1 - smooth(clamp((PI2 - pos) / 0.5)) : on < RI ? 1 : on === RI ? 1 - smooth(clamp((tb - (B.start + (ND / 3) * B.gap + B.fly + 0.15)) / 0.5)) : 0,   /* (round 221: in Studio the count is Earn points' own; the leaderboard's box has none) */ vis = w > 0.02 ? '1' : ''; if (vis !== ptsWas) { ptsWas = vis; ptsEl.style.visibility = vis ? 'visible' : 'hidden'; }
    if (vis) { const pr = OS_EXP && CH[PI2]?.id === 'share' ? PARTS.app : PARTS.row, ry0 = (pr[1] + pr[3]) / 2, from = h.phone.project((pr[0] + pr[2]) / 2, ry0, pr[4]), e1 = h.phone.project(3.75, ry0, 0), e2 = h.phone.project(-3.75, ry0, 0), cs = CH[Math.min(on, RI)], textLeft = way === 'left' || way === 'big' || way === 'run' || (way === 'arc' && lay.arcat === 'left') || (way === 'pills' && lay.pat === 'left') || (way === 'box' && cs.say[0] < 0.5), sx = textLeft ? 1 : -1, db = way === 'box' ? ptsUnder(Math.min(on, RI), dt) : null, nb = narrow && bxSays[Math.min(on, RI)] ? bxSays[Math.min(on, RI)].getBoundingClientRect() : null, tx = nb ? nb.right : textLeft ? Math.max(e1.x, e2.x) + 48 : Math.min(e1.x, e2.x) - 48, under = nb && nb.top < H * 0.4, ty = nb ? (under ? nb.bottom - 1 : nb.top > 40 ? nb.top + 1 : H * 0.72) : from.y;
      const py = PARTS.you, to = h.phone.project(lerp(py[0], py[2], 0.8), lerp(py[1], py[3], 0.154), py[4]), NQ = ND / 3, cnt = { x: nb ? tx - 46 : tx + sx * 22, y: nb ? ty + (under ? 20 : -20) : ty }; if (db) { cnt.x = db[0] + 46; cnt.y = db[1] - 18; } let inN = 0, lastIn = -9, outN = 0;
      // one square's way: it comes out of its place, small, rises, and is drawn into where it goes, faster and smaller towards the end
      const fly = (u, A, B2, hgt, bow) => { if (u <= 0 || u >= 1) return null; const v = clamp((u - 0.08) / 0.92), e0 = v * v * v * (v * (6 * v - 15) + 10), e = e0 ** 1.3, cx = (A.x + B2.x) / 2 + bow, cy = Math.min(A.y, B2.y) - hgt, m = 1 - e; return [m * m * A.x + 2 * m * e * cx + e * e * B2.x, m * m * A.y + 2 * m * e * cy + e * e * B2.y, (0.25 + 0.75 * (1 - (1 - clamp(u / 0.14)) ** 3)) * lerp(1, 0.55, e), clamp((1 - u) / 0.06)]; };
      for (let q = 0; q < NQ; q++) { const r1 = ((q * 7 + 3) % 11) / 10, r2 = ((q * 5 + 1) % 7) / 6, hgt = 30 + 54 * r2, bow = (r1 - 0.5) * 60;
        let u = -1, A = cnt, B2 = cnt; if (on === PI2) { u = (clock - T0 - q * GAP) / FLY; A = h.phone.project(lerp(pr[0], pr[2], 0.12 + 0.76 * r1), ry0, pr[4]); B2 = cnt; if (u >= 1) { inN++; lastIn = Math.max(lastIn, T0 + q * GAP + FLY); } } else if (on === RI) { u = (tb - B.start - q * B.gap) / B.fly; A = cnt; B2 = to; outN += clamp(u * 5); }
        for (let g = 0; g < 3; g++) { const d = ptsDots[q * 3 + g], f = fly(u - g * 0.045, A, B2, hgt, bow), o = f ? f[3] * (g === 0 ? 1 : g === 1 ? 0.42 : 0.18) : 0; if (f) d.style.transform = `translate(${f[0].toFixed(1)}px, ${f[1].toFixed(1)}px) scale(${f[2].toFixed(3)})`; d.style.opacity = o.toFixed(3); } }
      const full = CH[PI2].pts, val = String(on < PI2 ? 0 : on === PI2 ? Math.round((full * inN) / NQ) : Math.round(full * (1 - outN / NQ))), pop = on === PI2 && lastIn > 0 ? Math.exp(-(clock - lastIn) * 7) : 0;
      ptsEl.style.opacity = w.toFixed(3); ptsEl.firstChild.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) translate(${textLeft && !nb ? '0' : '-100%'}, ${nb ? (under ? '0' : '-100%') : '-50%'}) scale(${(1 + 0.1 * pop).toFixed(3)})`; if (db) ptsEl.firstChild.style.transform = `translate(${db[0].toFixed(1)}px, ${db[1].toFixed(1)}px) translate(0, -100%) scale(${(1 + 0.1 * pop).toFixed(3)})`; ptsEl.firstChild.style.setProperty('--pop', pop.toFixed(3)); if (ptsNum.textContent !== val) ptsNum.textContent = val; } }
  // (round 114, the owner, with a picture of the main page's opening: "it should look more like this … the placement of it and how the phone looks and
  // sits there") the page begins as the main page does: the handset large, in the window's middle, turned a little (the main page's own pose), in
  // the scanner's picture with its screen seen through. It leaves that for the first stage's own place as the page goes on
  { const w0 = way === 'box' && lay.open !== 'plain' && (lay.intro || 'none') === 'none' ? 1 - smooth(clamp(pos / 0.85)) : 0; openW = w0; const odk = lay.openlook === 'dark'; setHomeDark(way === 'box' && lay.open !== 'plain' && odk);
    if (w0 > 0.001) { if (!narrow) { P.x = lerp(P.x, -2.6, w0); P.y = lerp(P.y, 0.4, w0);   /* (round 148: a little left of the middle) */ P.s = lerp(P.s, 1.08, w0); P.ry = lerp(P.ry, -0.24, w0); P.rx = lerp(P.rx || 0, 0.1, w0); P.rz = lerp(P.rz || 0, 0.05, w0); }
      if (odk) { solid *= 1 - w0;   /* (as on the main page: the screen as part of the scanner's picture, not laid over it once more) */ P.scan = Math.max(P.scan || 0, w0); P.face = Math.max(P.face || 0, w0); P.glass = (P.glass || 0) * (1 - w0); P.light = lerp(P.light ?? 1, 1.05, w0); P.env = lerp(P.env ?? 0, 0.4, w0); } } }
  // (round 128, the owner: "I want the phone to turn around and orbit and go through slide x-ray views … interactive with the mouse cursor … orbit from
  // itself", and variants: taken apart, coming up the page at the start, nearer as on the main page) the opening's handset turns round by itself (a turn
  // in 14 seconds at speed 1); each time it stands on edge, where it is thinnest, it changes how it is seen: the scanner's picture, that with its screen, itself. It
  // leans toward the pointer. It stops turning as soon as the page moves, and gives way to the first stage's place as the page leaves the opening
  { const hv = HEROS.includes(lay.hero) ? lay.hero : 'rise', hw = !narrow && hv !== 'still' ? 1 - smooth(clamp(pos / 0.7)) : 0, k3 = 1 - Math.exp(-dt * 2.6); heroUp += clamp(dt, 0, 0.034);   /* (round 161: never back, and a stall does not skip the rise) */ curX += (ptX - curX) * k3; curY += (ptY - curY) * k3;
    if (hw > 0.001) { if (!still && pos < 0.03) heroA += dt * num.hspin * ((Math.PI * 2) / 14) * (hv === 'rise' && !still ? smooth(clamp((riseOf(heroUp) - 0.8) / 0.2)) : 1);   /* (round 150: with rise, the turning starts as the handset settles, not while it comes up) */
      const near = hv === 'near', base = near ? -0.24 : 0.3, cu = still ? 0 : num.hcur, rise = hv === 'rise' && !still ? riseOf(heroUp) : 1, a = Math.atan2(Math.sin(heroA), Math.cos(heroA)), lean = curX * 0.5 * cu;
      const tg = { s: near ? 1.2 : hv === 'apart' ? 0.86 * P.s : P.s, x: near ? -1.2 : P.x - 1, y: (near ? 0.3 : P.y) - (1 - rise) * 6, ry: base + a + lean + (1 - rise) * 2.65, rx: 0.07 + 0.05 * Math.sin(heroA * 0.5) + curY * 0.2 * cu - (1 - rise) * 0.5, rz: 0.03 * Math.sin(heroA * 0.37) };
      for (const k of ['s', 'x', 'y', 'ry', 'rx', 'rz']) P[k] = lerp(P[k] || 0, tg[k], hw);
      // the views: the one it shows changes as it passes its edge (a little after, still thin), blended over a few degrees of the turn
      const VW = hv === 'apart' ? HVIEW.apart : HVIEW.orbit, u = (base + heroA + lean + (1 - rise) * 2.65 - Math.PI / 2) / Math.PI + 0.03, kq = Math.floor(u), m = smooth(clamp((u - kq) / 0.08)), at = (q) => HV[VW[((q % VW.length) + VW.length) % VW.length]];
      const A = at(kq - 1), B = at(kq); for (const k of ['scan', 'wire', 'edge', 'glass']) P[k] = lerp(P[k] || 0, lerp(A[k], B[k], m), hw); solid = lerp(solid, lerp(A.solid, B.solid, m), hw); heroPale = hw * lerp(A.scan, B.scan, m);   /* (round 152: the screen pale in the x-ray, as on the main page) */
      if (hv === 'apart') h.phone.apart = Math.max(h.phone.apart || 0, hw * (0.5 + 0.32 * (0.5 - 0.5 * Math.cos(heroA * 0.9))));
      // (round 238, the owner: "on the hero, when frontal, the phone should have more opacity on the screen; right now it is completely see-through")
      // the nearer the handset faces you, the more its screen is there over the x-ray: up to 0.8 when it faces you, nothing past 60 degrees
      { const fr = Math.pow(Math.max(0, Math.cos(P.ry)), 3) * hw * (P.scan || 0); if (fr > 0.001) solid = Math.max(solid, 0.9 * fr); } }
    // (round 247, the owner: "the agent should be more clearly visible here, less see-through on mobile") on a phone's opening the screen is drawn over the x-ray, most at the start, and fades slightly slower into the next section
    if (lay.design === 'studio') { const heroWake = still ? 1 : smooth(clamp((heroUp - 1.06) / 0.36)), heroCam = still ? 1 : smooth(clamp((heroUp - 1.02) / 0.95)), tg = (pos < 1 ? 1 - smooth(clamp((pos - 0.15) / 0.85)) : 0) * heroWake; heroSolidSm = heroSolidSm < 0 || still ? tg : heroSolidSm + (tg - heroSolidSm) * (1 - Math.exp(-Math.min(dt, 0.05) * (heroUp < 2.0 ? 7.5 : 4.5))); if (heroSolidSm < 0.004 && tg === 0) heroSolidSm = 0;
      if (on === 0 && heroCam < 0.999) { const xc = 1 - heroCam; P.ry = lerp(P.ry || 0, -0.98, xc); P.rx = lerp(P.rx || 0, 0.05, xc); }
      if (on === 0 && heroWake < 0.999) { const xw = 1 - heroWake; P.scan = Math.max(P.scan || 0, xw); P.wire = (P.wire || 0) * heroWake; P.glass = (P.glass || 0) * heroWake; P.xr = lerp(P.xr || 0, 0.7, xw); tint = Math.max(tint, xw); soft = Math.max(soft, xw * 0.55); keyGlow = Math.max(keyGlow, xw); solid *= heroWake; P.face = Math.max(P.face || 0, 0.26 * xw); clearScr = true; }
      if (heroSolidSm > 0) { P.scan = (P.scan || 0) * (1 - heroSolidSm); P.wire = (P.wire || 0) * (1 - heroSolidSm); P.edge = (P.edge || 0) * (1 - heroSolidSm); P.glass = (P.glass || 0) * (1 - heroSolidSm); solid = Math.max(solid, heroSolidSm); P.face = Math.max(P.face || 0, heroSolidSm); heroSolidPh = heroSolidSm; } }   /* (transparent x-ray on load -> double-tap -> solid phone + white screen) */
    // (the opening is drawn at the display's own density while it is on: it stands nearly still and is looked at closely)
      // (round 151, the owner: "at the end I want the same effect, that I can with my mouse cursor influence the tilt of the phone") at the order the handset leans toward the pointer
  { const OI0 = CH.findIndex((c) => c.id === 'order'), wo = !narrow && !still ? Math.max(smooth(clamp((pos - (N - 1.6)) / 0.6)), OI0 >= 0 ? 1 - smooth(clamp((Math.abs(pos - OI0) - 0.3) / 0.35)) : 0) : 0;   /* (round 210: the handset follows the pointer at the first order too) */ if (wo > 0.001) { P.ry += curX * 0.32 * num.hcur * wo; P.rx = (P.rx || 0) + curY * 0.22 * num.hcur * wo;
    // (round 238, the owner: "from a specific angle, for a short moment, the x-ray") turned far toward the pointer, past a third of a radian, the handset is seen through, as at the opening
    } }   /* (round 240, the owner: "it shouldn't have this semi-wireframe x-ray view at the very end": the x-ray when turned far is taken out again) */
  /* (round 146: the opening keeps the page's density; switching it, as the page left the opening, rebuilt the handset's buffers and stopped the page) */ }
  if (lay.xbody !== 'plate' && (P.scan || 0) > 0.01) P.face = Math.max(P.face || 0, lay.xbody === 'clear' ? 1 : 0.55);   // (round 102: the scan's plates let through)
  if (OSI >= 0 && Math.abs(pos - OSI) < 0.85) { const osW = 1 - smooth(clamp(Math.abs(pos - OSI) / 0.85)); solid = Math.max(solid, osW * 0.98); P.face = Math.max(P.face || 0, osW * 0.98); }
  { const nk = `${lay.design}|${lay.nvlook}|${lay.nvcol}|${lay.nvname}|${num.nvb}|${num.nvm}|${num.nvl}|${lay.nvhover}|${num.nvw}|${num.nvt}|${num.nvo}|${num.nvh}|${num.nvr}|${num.nvx}`; if (nk !== nvKey) { nvKey = nk; lineEl.dataset.look = lay.nvlook || 'arc'; lineEl.dataset.names = lay.design === 'studio' ? 'hover' : lay.nvname || 'on';   /* (round 193, the owner: in Studio the names show only on hover) */ lineEl.style.setProperty('--nvc', lay.nvcol === 'white' ? 'var(--lc)' : HI[lay.nvcol] || 'var(--hi, var(--accent))'); lineEl.style.setProperty('--nvl', `${num.nvl}px`); line.set({ bend: num.nvb, pull: num.nvm, hover: lay.nvhover || 'magnet', reach: num.nvr }); for (const [k3, v3] of [['--nvw', num.nvw], ['--nvt', `${num.nvt}px`], ['--nvo', num.nvo], ['--nvh', num.nvh], ['--nvx', `${num.nvx}px`]]) lineEl.style.setProperty(k3, String(v3)); }
    const nl = lay.design === 'studio' ? 'right' : lay.navline || 'off', mn = lay.mnav || 'right', at = runWay ? 'off' : narrow ? (mn === 'right' || mn === 'left' ? 'right' : 'off') : nl; if (narrow && lineEl.dataset.side !== mn) lineEl.dataset.side = mn;
    if (narrow && (mnOn !== i || lineT === 0)) { mnOn = i; mnName.textContent = CH[i].nav; mnB[0].disabled = i === 0; mnB[1].disabled = i === N - 1; mNavTop = H - Math.max(mnav.offsetHeight, 6);
      // (round 117, "auto") the words at the foot, or at the top when what the stage is about lies low on the handset
      bxSays.forEach((el, q) => { const pp = PARTS[CH[q].part], low = lay.mob === 'auto' && pp && CH[q].part !== 'all' && CH[q].part !== 'screen' && (pp[1] + pp[3]) / 2 < -1.2, want = TELL && lay.design === 'studio' && CH[q].mtop ? 'top' : lay.mob === 'auto' ? (low ? 'top' : 'foot') : ''; if ((el.dataset.at || '') !== want) el.dataset.at = want; }); } if (lineEl.dataset.at !== at) { lineEl.dataset.at = at; line.measure(); } lineT += dt; if (lineT > 0.9) { lineT = 0; line.measure(); } if (at !== 'off') line.frame(dt); }
  { const fo = (narrow && way === 'box' && lay.mfocus === 'on' && lay.design !== 'studio' ? mobPart : 0) * (1 - clamp((P.scan || 0) * 1.4)),   /* (round 192: no veil in Studio: the frame shows the part) */ r = fo > 0.01 && box.rect ? box.rect() : null; if (r) { const x0f = clamp(r[0], 0, W), y0f = clamp(r[1], 0, H), x1f = clamp(r[2], 0, W), y1f = clamp(r[3], 0, H), set = (el, x, y, w2, h2) => { el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(Math.max(0, w2) / 100).toFixed(4)}, ${(Math.max(0, h2) / 100).toFixed(4)})`; };
      set(focusI[0], 0, 0, W, y0f); set(focusI[1], 0, y1f, W, H - y1f); set(focusI[2], 0, y0f, x0f, y1f - y0f); set(focusI[3], x1f, y0f, W - x1f, y1f - y0f); focusEl.style.opacity = fo.toFixed(3); }
    const vis = r ? 'visible' : 'hidden'; if (focusEl.style.visibility !== vis) focusEl.style.visibility = vis; }
  { const stu = lay.design === 'studio'; h.phone.ink = stu ? (lay.stxray === 'dark' ? '#151515' : '#f6f5f0') : null; h.phone.selDark = stu && /^(pale|white)$/.test(lay.stxray) ? 0 : 1; h.phone.lift = stu && lay.stxray === 'white' ? 1 : 0; h.phone.dimAll = stu && lay.stxray === 'light' ? 1 : 0;   /* (round 268, the owner on his phone: "why is the phone in this white x-ray view and then some in this dark, I want the dark": the drawing as dark on every stage as where a part is picked (the kernel's), not light where nothing is) */   /* (round 265, the owner: "bring back the phone's colour to what it was, this bright white is super ugly": light = round 262's drawing again; round 263's paler rest and round 264's full white kept as pale and white) */   /* (round 263, the owner: "the phone should be white, it is still dark in the exploded view": the layers' own grey pictures faded in the light x-ray) */   /* (round 259: the light x-ray drawn in a light ink, so it stays light whatever screen came before) */   /* (round 258, the owner: "the phone should be light in x-ray mode, like here, so it is easier to see": the light drawing the first again; dark a setting) */ h.phone.finish(stu && lay.stphone === 'white' ? 'white' : 'black');   /* (round 207, the owner: "I don't want the phone to be white": black by default) */ }   /* (round 206) */ h.phone.keyTint = tint; h.phone.soft = soft; h.phone.pale = soft > 0 || heroPale > 0.5 ? 1 : 0; h.phone.xclear = lay.xtone === 'dark' ? 0 : 1 - (lay.openlook === 'dark' ? openW : 0); h.phone.screenSoft(lay.scrgrade !== 'crisp'); if (h.play && h.play.S) { h.play.S.clear = clearScr; h.play.S.wave = clearScr ? lay.keywave : null; } if (keyGlow > 0.02) { spotBuf[3] = keyGlow * 0.9; h.phone.spot = spotBuf; } else h.phone.spot = null; h.phone.solid = Math.max(clearScr ? solid : solid * num.scr, heroSolidPh, osSolid); heroSolidPh = 0;   /* (round 247: on a phone's opening the screen nearly whole over the x-ray, past the screen's own strength #scr) */ h.phone.keyInk = (on === 0 && lay.design === 'studio' && !still && heroUp < 1.45) ? false : lay.keycol !== 'accent'; h.phone.press(press); if (leapT < 0.9 && leapFrom) { leapT += dt; const e = 1 - (1 - clamp(leapT / 0.9)) ** 3; for (const k of ['x', 'y', 's', 'rx', 'rz']) P[k] = lerp(leapFrom[k] ?? P[k] ?? 0, P[k] ?? 0, e); let dr = (P.ry || 0) - (leapFrom.ry || 0); dr = Math.atan2(Math.sin(dr), Math.cos(dr)); P.ry = (P.ry || 0) - dr * (1 - e); }
  lastPoseObj.x = P.x; lastPoseObj.y = P.y; lastPoseObj.s = P.s; lastPoseObj.rx = P.rx; lastPoseObj.ry = P.ry; lastPoseObj.rz = P.rz; lastPose = lastPoseObj;
  // (round 171, the owner on his phone: the movement guides the eye better but is "unsmooth") on a phone the pose followed the page's snap, a fraction of a
  // second a chapter; now the handset's size, place and turn go after it on a soft spring (critically damped, #msm: its speed), so it eases there
  if (narrow && !runWay && !still && num.msm > 0) { const w = TELL && lay.design === 'studio' ? 4 * Math.max(num.msm, 9) : num.msm, hh = Math.min(dt, 0.05), n = Math.max(1, Math.ceil(hh / 0.008)), hs = hh / n;
    for (const k of MSK) { const to = P[k] ?? 0; if (!(k in mobSm) || !Number.isFinite(mobSm[k])) { mobSm[k] = to; mobSv[k] = 0; continue; } for (let q = 0; q < n; q++) { mobSv[k] += (w * w * (to - mobSm[k]) - 2 * w * mobSv[k]) * hs; mobSm[k] += mobSv[k] * hs; } P[k] = mobSm[k]; } }
  { const ci = CH[on] && CH[on].scene === 'compile' ? on : -1;
    if (ci >= 0 && h.play && h.play.S) { const kx = h.play.S.sceneK || 0, kp = clamp(kx / 0.92), prog = kp * kp * (3 - 2 * kp), sec = Math.min(30, Math.round(30 * prog));
      if (bxSays[ci]) bxSays[ci].style.setProperty('--compile-prog', prog.toFixed(4));
      if (secsEl && secsEl.dataset.v !== String(sec)) { secsEl.dataset.v = String(sec); secsEl.firstChild.textContent = String(sec); secsEl.classList.toggle('done', sec >= 30); }
      if (COMPV === 'x-ray') { const wx = clamp(1 - Math.abs(pos - ci) * 1.6), e = 1 - smooth(clamp(kx / 0.9)); P.ex = Math.max(P.ex || 0, e * wx); P.pulse = Math.max(P.pulse || 0, wx); P.band = Math.max(P.band || 0, wx * (1 - smooth(clamp((kx - 0.88) / 0.12)))); h.phone.bandY = 1.5 - 3 * kx; } }
    else if (compileIdx >= 0 && bxSays[compileIdx]) bxSays[compileIdx].style.setProperty('--compile-prog', '0'); }   /* (round 203: the seconds in the box, as on the screen; x-ray: the parts come together one after another, light running through them) */
  // (round 225, the owner: the way from the phone to the Mac app "is not buttery smooth, the easing super linear") the section's coming is eased at
  // both ends (no speed at the start or the end) and then follows on a soft spring of its own, so a step of the scroll is a glide
  if (TELL && macWin) { const mi = MACI[0], mj = MACI[1], dm = pos < mi ? mi - pos : pos > mj ? pos - mj : 0, mkRaw = clamp(1 - dm * 1.1);
      { const goal = mkRaw * mkRaw * mkRaw * (mkRaw * (mkRaw * 6 - 15) + 10); if (still || macK.s == null) { macK.s = goal; macK.v = 0; } else { const w = 7.5, n = Math.max(1, Math.ceil(dt / 0.008)), hh = dt / n; for (let k = 0; k < n; k++) { macK.v += (w * w * (goal - macK.s) - 2 * w * macK.v) * hh; macK.s += macK.v * hh; } } }
      const mk = clamp(macK.s); P.a = (P.a ?? 1) * (1 - mk);   /* (round 268: the handset gives way as the window comes; the window moves itself, src/macfloat.js) */
      if (macDemoApi) macDemoApi.update(mk, pos - mi); h.skipRender = heroLiveDone && mk >= 0.998; } else { h.skipRender = false; }
  { const mo = TELL && (narrow || !['alternate', 'framed'].includes(STMAC)) && CH[on] && CH[on].mac && Math.abs(pos - on) < 0.6 ? '1' : ''; if ((document.documentElement.dataset.macon || '') !== mo) document.documentElement.dataset.macon = mo; }   /* (round 216: no frame or line of the page's own over the windows) */
  if (TELL && moreEl) moreEl.classList.toggle('on', false);
  h.pose = P; if (import.meta.env.DEV) { window.__h = h; window.__st = { on, clock, pos, i, show };   /* (dev only: the stage's state for a test page) */ }   // (dev only: read the pose from a test page)
};
