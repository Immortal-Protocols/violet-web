// "Phone all the way" (/one/; rounds 77 and 81 to 85). One handset for the whole page; the whole demo is the page's spine: every stage of
// it is one screen of scroll, and the handset plays that stage as the page comes to it.
// The ways to set the words (the setting "way"; a link: ?way=arc):
//   left    one headline and one sentence at the left, coming out of a blur; the ladder of the stages at the right
//   pills   the stages are pills at the right (or the left: pat); the one that is on opens and carries the words
//   arc     the headlines stand on a dial and turn with the page; where it stands, which way it bends, how much and how far, how large the
//           words are, how far apart, what is drawn along it, whether the others are shown, and what stands on it are settings (arc…)
//   big     large words at the left, coming out of a blur word by word; nothing else
//   run     one running text in large type that goes by as the page is read, its words turning dark as they are reached; at the left
//           or in the middle (runat), flowing, one paragraph at a time, or small (runset)
//   box     a box follows the part of the handset that matters, another carries the words in one monospace size (src/onebox.js)
//   hand    (round 85, a first trial) the handset laid into a photograph of a hand holding a phone, so a person holds it through the
//           page. The photograph is one of the owner's reference pictures (public/slides/hand1.webp, not in the repository)
// For every way (round 85, after the owner's words of 7 Dec):
//   ground  the look's own, a flat one (white, paper, black), a sheet with a surface (matte, flow, mosaic, beam: src/field.js) in a tone
//           (dark, graphite, navy, blue, or the look's own colour), or one of the studio pictures. The page's ink follows the ground:
//           light on a dark one, dark on a light one
//   cam     how the handset moves: calm (it turns one way through the page), focus (it goes near to the part that matters and puts it in
//           the middle: the code, the button, a mission's row, the chip), orbit (it turns and tilts far from stage to stage)
//   xray    when the handset is seen through: for security only, also for the opening and the side key, or always
//   lit     whether a pool of light passes over the handset as the page is read
// The handset's pose is read off the page's place, with every step between two stages, so it goes with the page and never jumps.
import { BUILD, MATH, ORDER } from './content.js';
import { $, $$, clamp, smooth, lerp, still, css } from './kit.js';
import { ground } from './ground.js';
import { onLook, lookPanel, registerLayouts, layoutKeys, MODES } from './look.js';
import { BACKDROPS } from './backdrops.js';
import { handset, backdrop } from './handset.js';
import { drawRows, still as rowsOf } from './pixels.js';
import { field, TONES, FIELDS } from './field.js';
import { boxWay, PARTS } from './onebox.js';

const R = registerLayouts;
R('way', ['left', 'pills', 'arc', 'big', 'run', 'box', 'hand']);
R('ground', ['auto', 'look', 'white', 'paper', 'black', ...FIELDS, 'picture']); R('tone', ['dark', 'graphite', 'navy', 'blue', 'look']); R('pic', Object.keys(BACKDROPS)); R('fgrain', ['film', 'fine', 'heavy', 'off']);
R('cam', ['focus', 'calm', 'orbit']); R('xray', ['some', 'off', 'all']); R('lit', ['auto', 'moving', 'even']); R('hold', ['rest', 'free']);
R('arcat', ['centre', 'right', 'left']); R('arcdir', ['out', 'in']); R('arcbend', ['strong', 'firm', 'mid', 'soft']); R('arcspan', ['mid', 'short', 'long']); R('arcshow', ['all', 'near', 'one']); R('arcsize', ['m', 's', 'l']); R('arcgap', ['normal', 'tight', 'wide', 'wider']); R('arcline', ['ticks', 'line', 'dots', 'none']); R('arcset', ['text', 'mono', 'pills']);
R('runat', ['left', 'centre']); R('runset', ['flow', 'one', 'small']);
R('pat', ['right', 'left']); R('pfont', ['sans', 'mono', 'sf', 'space', 'valentine']); R('psize', ['m', 's', 'l', 'xl']); R('plook', ['glass', 'solid', 'line', 'block']); R('ptext', ['2', '1', '3']);
R('boxmark', ['on', 'off']); R('boxline', ['off', 'on']); R('boxlook', ['line', 'glass']); R('boxin', ['blur', 'draw', 'grow']); R('boxsize', ['m', 's', 'l']); R('boxgap', ['normal', 'tight', 'airy']);
// the type faces for pills, the dial and the boxes (those installed on the owner's Mac; none is shipped)
const FACES = { sans: '', mono: "'Geist Mono Variable', 'Geist Mono', ui-monospace, monospace", sf: "'SF Mono', ui-monospace, Menlo, monospace", space: "'Space Mono', ui-monospace, monospace", valentine: "'Valentine Trial TT', 'Valentine', sans-serif" };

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
// matters there and its name, and how the handset is tilted when it moves with "focus"
const BOX = { phone: [[0.64, 0.36], 'all', 'Violet phone', { s: 0.86, ry: 0.55, rx: 0.16, rz: -0.07 }], ask: [[0.66, 0.26], 'agent', 'Agent', { rx: 0.04, rz: 0.03 }], write: [[0.07, 0.3], 'code', 'Code', { rx: -0.06, rz: -0.04 }],
  build: [[0.66, 0.5], 'game', 'Game', { rx: 0.1, rz: 0.06 }], home: [[0.07, 0.5], 'screen', 'Home', { s: 1.25, y: -0.4, rx: -0.04, rz: -0.03 }], share: [[0.66, 0.3], 'add', 'Add to the Store', { rx: 0.02, rz: 0.04 }],
  points: [[0.07, 0.34], 'screen', 'Points', { s: 1.14, y: 0.3, rx: 0.08 }], store: [[0.66, 0.52], 'list', 'Store', { rx: -0.03, rz: 0.03 }], missions: [[0.07, 0.3], 'row', 'Mission', { rx: 0.05, rz: -0.03 }],
  math: [[0.66, 0.36], 'chip', 'Chip', { rx: 0.1, rz: 0.05 }], back: [[0.07, 0.42], 'all', 'Your back', { s: 0.98, rx: 0.1, rz: -0.05 }], order: [[0.66, 0.4], 'all', '$199', { s: 0.9, rx: 0.12, rz: 0.05 }] };
CH.forEach((c) => { const [say, part, pname, b] = BOX[c.id]; Object.assign(c, { say, part, pname, b }); });
const N = CH.length, plain = (s) => s.replace(/<[^>]+>/g, '');
const words = (s) => s.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
const key = (c) => (c.key ? `<a class="key ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : '');

// ── how the handset moves (cam). Three tables of poses, one a stage; between two stages the pose is between theirs.
//   s how near · y, xo up and sideways · ry, rx, rz its turn and tilts · scan seen through · cx, cy, foc: a part to put in the middle
const DEF = { s: 1, y: 0, xo: 0, ry: 0, rx: 0, rz: 0, scan: 0, xr: 1, cx: 0, cy: 0, foc: 0 }, VIEW = 22.9;
const CAMS = {
  calm: CH.map((c) => ({ ...DEF, ...c.cam })),
  // focus: as near as lets the part fill about half the window's height (or a third of its width), that part in the middle
  focus: CH.map((c) => { const [x0, y0, x1, y1] = PARTS[c.part] || PARTS.all, whole = c.part === 'all' || c.part === 'screen', s = whole ? c.b.s : clamp(Math.min(0.46 * VIEW / (y1 - y0), 11.5 / (x1 - x0)), 1, 1.9);
    return { ...DEF, ...c.cam, ...c.b, s, y: whole ? c.b.y || 0 : 0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, foc: whole ? 0 : 1 }; }),
  // orbit: the calm places, with far turns and tilts from stage to stage
  orbit: CH.map((c, k) => ({ ...DEF, ...c.cam, ry: c.cam.ry + (k && k < N - 2 ? 0.62 * Math.sin(k * 1.9 + 0.5) : 0), rx: (c.cam.rx || 0) + 0.2 * Math.cos(k * 1.3), rz: 0.1 * Math.sin(k * 2.3) })),
};

ground(); backdrop(0.55); lookPanel();
{ const bar = $('.bar'), set = () => bar.classList.toggle('over', scrollY > 8); addEventListener('scroll', set, { passive: true }); set(); }

// ── the page: a screen of scroll for every stage; the words stand fixed and change with the stage (the running text is in the stage's own
// screen and goes by with it). The settings: [key, its name, what it belongs to]
const sets = [['way', 'way'], ['ground', 'ground'], ['tone', 'tone', 'field'], ['fgrain', 'grain', 'field'], ['pic', 'picture', 'pic'], ['cam', 'phone moves'], ['xray', 'seen through'], ['lit', 'light'], ['hold', 'scroll'],
  ['arcat', 'arc: place', 'arc'], ['arcdir', 'bends', 'arc'], ['arcbend', 'bend', 'arc'], ['arcspan', 'reach', 'arc'], ['arcshow', 'shows', 'arc'], ['arcsize', 'size', 'arc'], ['arcgap', 'spacing', 'arc'], ['arcline', 'line', 'arc'], ['arcset', 'set as', 'arc'],
  ['runat', 'text', 'run'], ['runset', 'as', 'run'], ['pat', 'pills', 'pills'], ['pfont', 'type', 'font'], ['psize', 'size', 'pill'], ['plook', 'look', 'pill'], ['ptext', 'texts', 'pill'],
  ['boxmark', 'box on phone', 'box'], ['boxline', 'joining line', 'box'], ['boxlook', 'boxes', 'box'], ['boxin', 'come in', 'box'], ['boxsize', 'size', 'box'], ['boxgap', 'spacing', 'box']];
$('#one').innerHTML = CH.map((c) => `<section class="one-ch" id="ch-${c.id}" aria-label="${c.nav}">
    <p class="one-run">${words(c.h)}${c.ico ? ` <canvas class="w one-ic" data-px="${c.ico}" width="64" height="64" aria-hidden="true"></canvas>` : ''} ${words(plain(c.p))}${c.key ? ` <a class="key w ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : ''}</p></section>`).join('')
  + `<div class="one-caps">${CH.map((c, i) => { const h = c.big ? `<span class="h-std">${words(c.h)}</span><span class="h-big">${words(c.big)}</span>` : words(c.h); return `<div class="one-say" data-i="${i}">${i ? `<h2>${h}</h2>` : `<h1>${h}</h1>`}<p>${c.p}</p>${key(c)}</div>`; }).join('')}</div>`
  + `<div class="one-arc"><i class="arc-ring"></i>${Array.from({ length: (N - 1) * 4 + 1 }, (_, j) => `<span class="arc-tk${j % 4 ? ' minor' : ''}" data-d="${j / 4}"><i></i></span>`).join('')}${CH.map((c, i) => `<div class="arc-it" data-i="${i}"><div class="arc-in"><a href="#ch-${c.id}"><h2>${c.h}</h2></a><div class="arc-more"><p>${c.p}</p>${key(c)}</div></div></div>`).join('')}</div>`
  + '<div class="one-box" id="one-box"></div>'
  + `<ol class="one-pills">${CH.map((c, i) => `<li data-i="${i}"><a href="#ch-${c.id}"><b>${c.nav}</b><span><strong>${c.h}</strong><em>${plain(c.p)}</em></span></a></li>`).join('')}</ol>`
  + `<div class="one-set" id="one-set"><button type="button" class="one-set-key" aria-expanded="false">more settings</button>${sets.map(([k, name, only]) => `<div class="layouts named${only ? ` only-${only}` : ''}" data-layouts="${k}" data-label="${name}"></div>`).join('')}</div>`;
$('#one-nav').innerHTML = `<ol>${CH.map((c) => `<li><a href="#ch-${c.id}"><span>${c.nav}</span><i></i></a></li>`).join('')}</ol>`;
const secs = $$('.one-ch'), links = $$('#one-nav a'), says = $$('.one-say'), pills = $$('.one-pills li');
// the settings open with their key (and stay as they were left); a link with ?set=1 opens the page with them
{ const boxEl = $('#one-set'), k = $('.one-set-key', boxEl), q = new URLSearchParams(location.search).get('set'); let open = q ? q !== '0' : false; try { if (!q && localStorage.getItem('violet-one-set') === '1') open = true; } catch { /* private window */ }
  const put = () => { boxEl.classList.toggle('shut', !open); k.setAttribute('aria-expanded', String(open)); k.textContent = open ? 'fewer settings' : 'more settings'; }; put();
  k.addEventListener('click', () => { open = !open; put(); try { localStorage.setItem('violet-one-set', open ? '1' : '0'); } catch { /* private window */ } }); }

// ── the ground. What it is decides the page's ink: light on a dark ground, dark on a light one (the colours are set on the body, so the
// look's own stay what they are for every other page; the handset is told the same ground)
const PAPER = { ground: '#ece5d3', box: '#e2dac6', box2: '#d8cfb9', key: '#cdc4ad', ink: '#1a1611', ink2: '#4c4539', ink3: '#7c7464', line: '#cbc2ab', tile: '#e2dac6', onTile: '#1a1611' };
const WHITE = MODES.find((m) => m.id === 'white'), BLACK = MODES.find((m) => m.id === 'black'), FLAT = { white: WHITE, paper: { ...MODES.find((m) => m.id === 'paper'), v: PAPER }, black: BLACK };
const lumOf = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.3 * (n >> 16 & 255) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255)) / 255; };
const BLUEINK = { ink: '#0b1a21', ink2: '#33474f', ink3: '#5f747c', box: '#b8d1da', box2: '#acc7d1', key: '#a1bec8', line: '#a8c3cc', tile: '#b8d1da', onTile: '#0b1a21' };
const modeOn = (base, light, v = {}) => (light ? { ...WHITE, mono: false, v: { ...WHITE.v, ground: base, ...v } } : { ...BLACK, v: { ...BLACK.v, ground: base } });
const HAND = { src: '/slides/hand1.webp', w: 2000, h: 1127, cx: 0.519, cy: 0.49, dw: 0.282, fit: 0.9 };   // the photograph: its size, where the phone in it is, how wide; how much of that width the handset takes
// the tone "look": the ground colour chosen in the look menu (its own, whatever sky or studio lies over it there)
const ownMode = () => { let id = new URLSearchParams(location.search).get('mode'); try { id = id || JSON.parse(localStorage.getItem('violet-look-10') || '{}').mode; } catch { /* private window */ } return MODES.find((m) => m.id === id) || MODES.find((m) => m.id === 'plan3') || BLACK; };
function groundSpec(lay, L) { let g = lay.way === 'hand' ? 'hand' : lay.ground; if (g === 'auto') g = lay.way === 'run' ? 'white' : lay.way === 'box' ? 'matte' : 'look';
  if (FLAT[g]) return { kind: 'flat', mode: FLAT[g] };
  if (FIELDS.includes(g)) { const own = lay.tone === 'look' ? ownMode() : null, tn = own ? { base: own.v.ground, ink: own.dark ? '#eef0f1' : '#ffffff', light: own.dark ? 0 : 1 } : TONES[lay.tone] || TONES.dark; return { kind: 'field', field: g, tone: tn, mode: own || modeOn(tn.base, tn.light, lay.tone === 'blue' ? BLUEINK : {}) }; }
  if (g === 'picture' && BACKDROPS[lay.pic]) { const b = BACKDROPS[lay.pic], light = b.lum > 0.5; return { kind: 'pic', src: b.src, soft: true, mode: modeOn(light ? '#d9d9d9' : '#141414', light) }; }
  if (g === 'hand') return { kind: 'pic', src: HAND.src, soft: false, mode: modeOn('#d8cfc2', true) };
  return { kind: 'look', mode: null }; }
const fix = (L) => { const m = groundSpec(L.layouts, L).mode; return m ? { ...L, ...m, ground: m.dark ? BLACK.v.ground : m.v.ground, layouts: L.layouts } : L; };   // (the handset's screen takes its tint from its ground: on a dark ground it is given plain black)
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
const ARCX = { centre: -5.4, right: -1.6, left: 5.7 }, BEND = { strong: 1, firm: 1.6, mid: 2.5, soft: 5.5 }, SPAN = { short: [1.2, 0.9], mid: [2.4, 1.3], long: [3.7, 1.6] }, GAPK = { tight: 0.8, normal: 1, wide: 1.35, wider: 1.8 }, SIZEK = { s: 0.8, m: 1, l: 1.22 };
const SET = { text: { gap: 66, k: 0.44, o: 0.56, nb: 10 }, mono: { gap: 46, k: 0.78, o: 0.5, nb: 12 }, pills: { gap: 66, k: 0.82, o: 0.72, nb: 22 } };   // gap: from one to the next along the dial · k, o: how small and how faint the others are · nb: half a neighbour's height
let way = 'left', lay = {}, arcAt = '', runAt = '', sizes = [];
function measure() { sizes = arcIn.map((el) => ({ h: el.firstElementChild.offsetHeight, more: el.lastElementChild.offsetHeight })); }
addEventListener('resize', () => { arcAt = runAt = ''; measure(); box.resize(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { arcAt = ''; measure(); });
function arc(pos) { const W = innerWidth, H = innerHeight, at = `${pos.toFixed(4)} ${W} ${H}`; if (at === arcAt) return; arcAt = at;
  const set = SET[lay.arcset] || SET.text, out = lay.arcdir !== 'in', pillsOn = lay.arcset === 'pills', sk = SIZEK[lay.arcsize] || 1, gap = set.gap * (GAPK[lay.arcgap] || 1) * (pillsOn ? 1 : sk), R0 = clamp(H * 0.4, 290, 440), R = R0 * (BEND[lay.arcbend] || 1), cy = H / 2;
  // ax: where the level headline begins: the middle of the window, its right part, or its left edge
  const ax = lay.arcat === 'right' ? W * 0.68 : lay.arcat === 'left' ? Math.max(96, W * 0.075) : W * 0.52, cx = out ? ax - R : ax + R;
  const near = Math.round(pos), nearK = 1 - smooth(clamp(Math.abs(pos - near) / 0.5)), hNow = pillsOn ? arcIn[near].offsetHeight : (sizes[near] || { h: 110 }).h, more = pillsOn ? 0 : (sizes[near] || { more: 90 }).more;
  // the headline that is on needs room: half its height above, half of it and its sentence below; the neighbours stand off by that much (along the dial)
  const up = Math.max(8, lerp(24, hNow / 2 + 24 + set.nb - gap, nearK)), down = Math.max(8, lerp(24, hNow / 2 + more + (more ? 30 : 24) + set.nb - gap, nearK));
  const th = (d) => clamp((d * gap + (d < 0 ? -up : down) * smooth(Math.min(Math.abs(d), 1))) / R, -1.25, 1.25) * 57.2958;
  const [f0, f1] = SPAN[lay.arcspan] || SPAN.mid, show = lay.arcshow, fade = (a) => (show === 'one' ? 1 - smooth(clamp((a - 0.12) / 0.45)) : show === 'near' ? 1 - smooth(clamp((a - 1.05) / 0.5)) : a > f0 + f1 ? 0 : 1 - smooth(clamp((a - f0) / f1)));
  // a place on the dial at d steps from the level one, r from its middle. Bending in, the places lie on the other side of the middle; the
  // words there still fan outward (turn: 1), so their far ends do not run into each other; the ticks follow the dial itself (turn: 0)
  const put = (d, r, turn) => (out ? `translate(${cx.toFixed(1)}px, ${cy}px) rotate(${th(d).toFixed(3)}deg) translateX(${r.toFixed(1)}px)` : `translate(${cx.toFixed(1)}px, ${cy}px) rotate(${(-th(d)).toFixed(3)}deg) translateX(${(-2 * R + r).toFixed(1)}px)${turn ? ` rotate(${(th(d) * 1.6).toFixed(3)}deg)` : ''}`);
  arcItems.forEach((el, k) => { const d = k - pos, a = Math.abs(d), o = fade(a) * lerp(1, set.o, smooth(clamp(a / 0.8))), s = el.style; if (o <= 0.01) { s.visibility = 'hidden'; return; }
    s.visibility = 'visible'; s.opacity = o.toFixed(3); s.setProperty('--near', (1 - smooth(clamp(a / 0.42))).toFixed(3)); s.transform = `${put(d, R, 1)} scale(${lerp(1, set.k, smooth(Math.min(a, 1))).toFixed(4)})`; el.classList.toggle('here', a < 0.5); });
  const tf = (a) => (a > f0 + f1 ? 0 : 1 - smooth(clamp((a - f0) / f1)));
  ticks.forEach((el) => { const d = +el.dataset.d - pos, a = Math.abs(d), o = tf(a), s = el.style; if (o <= 0.01) { s.visibility = 'hidden'; return; } const nk = 1 - smooth(clamp(a / 0.5));
    s.visibility = 'visible'; s.opacity = (o * (el.classList.contains('minor') ? 0.5 : lerp(0.8, 1, nk))).toFixed(3); s.transform = put(d, R - 24, 0); if (!el.classList.contains('minor')) { el.firstChild.style.transform = lay.arcline === 'ticks' ? `scaleX(${(1 + 2.4 * nk).toFixed(3)})` : `scale(${(1 + 0.9 * nk).toFixed(3)})`; el.classList.toggle('here', nk > 0.5); } });
  // the dial drawn as one line (arcline: line): a circle about the dial's middle, through the ticks' places
  const rr = out ? R - 24 : R + 24; ring.style.width = ring.style.height = `${(2 * rr).toFixed(1)}px`; ring.style.transform = `translate(${(cx - rr).toFixed(1)}px, ${(cy - rr).toFixed(1)}px)`; }

// ── run: the words of the running text turn dark as the page reaches them (a paragraph's share of the way past the reading line). In the
// middle the text is read in the lower half of the window, under the handset: a paragraph is gone before it would reach it. Set as "one",
// only the paragraph of the stage that is on is there
const runs = $$('.one-run').map((p) => ({ p, w: $$('.w', p), n: 0, o: '' }));
function run(i) { const H = innerHeight, mid = lay.runat === 'centre', one = lay.runset === 'one', at = `${Math.round(scrollY)} ${H} ${i} ${mid} ${one}`; if (at === runAt) return; runAt = at; const line = H * (mid ? 0.94 : 0.62);
  runs.forEach((r, k) => { const b = r.p.getBoundingClientRect(), n = b.top > H ? 0 : b.bottom < 0 ? r.w.length : Math.round(clamp((line - b.top) / Math.max(1, b.height)) * r.w.length);
    if (n !== r.n) { for (let j = Math.min(n, r.n); j < Math.max(n, r.n); j++) r.w[j].classList.toggle('lit', j < n); r.n = n; } secs[k].classList.toggle('past', !mid && k < i);
    const o = mid ? clamp((b.top - H * 0.6) / (H * 0.07)).toFixed(2) : one ? (k === i ? '1.00' : '0.00') : ''; if (o !== r.o) { r.o = o; r.p.style.opacity = o; r.p.style.visibility = o === '0.00' && mid ? 'hidden' : ''; } }); }

const air = field(), box = boxWay($('#one-box'), CH, { project: (x, y, z) => h.phone.project(x, y, z) });
layoutKeys(document);
onLook((L) => { const d = document.documentElement.dataset, spec = groundSpec(L.layouts, L); lay = L.layouts; way = lay.way || 'left'; d.type = lay.type;
  for (const k of ['way', 'hold', 'arcat', 'arcdir', 'arcbend', 'arcset', 'arcsize', 'arcline', 'runat', 'runset', 'pat', 'pfont', 'psize', 'plook', 'ptext', 'boxmark', 'boxline', 'boxlook', 'boxin', 'boxsize', 'boxgap']) d[k] = lay[k];
  document.documentElement.style.setProperty('--pf', FACES[lay.pfont] || 'inherit'); groundOf(spec); air.set({ on: spec.kind === 'field', mode: spec.field, tone: spec.tone, grain: lay.fgrain }); box.reset(); requestAnimationFrame(drawBlocks); arcAt = runAt = ''; measure(); });

// ── the handset. stand: where it stands for a way: x; how near at most; how much of the stage's up and down it takes; its height; how
// much nearer than the stage says
const stand = () => (way === 'box' ? [0, 2.0, 1] : way === 'arc' ? [ARCX[lay.arcat] ?? ARCX.centre, lay.arcat === 'centre' ? 1.3 : 1.5, 0.6] : way === 'run' ? (lay.runat === 'centre' ? [0, 0.7, 0.15, 3.7] : [7.3, 1.7, 1, 0, 1.1]) : way === 'big' ? [6.6, 1.4, 1] : way === 'pills' ? [lay.pat === 'left' ? 3.6 : -3.4, 1.6, 1] : [2.8, 1.45, 1]);
function camAt(pos) { const tab = CAMS[lay.cam] || CAMS.calm, i = clamp(Math.floor(pos), 0, N - 2), t = smooth(pos - i), out = {}; for (const p in DEF) out[p] = lerp(tab[i][p], tab[i + 1][p], t);
  if (way === 'hand') out.scan = 0; else if (lay.xray === 'all') out.scan = 1; else if (lay.xray === 'some' && pos < 1) out.scan = Math.max(out.scan, 1 - smooth(pos / 0.9)); return out; }
// the side key, pressed twice before the agent listens (the run's clock: 1.35 and 1.85; the handset goes back to its place by 2.6)
const dip = (t, a) => { const u = Math.sin(clamp((t - a) / 0.44) * Math.PI); return u * u; }, settle = (x) => { if (x <= 0) return 0; const g = (tau) => 1 - (1 + x / tau) * Math.exp(-x / tau); return 0.7 * g(0.36) + 0.3 * g(1.2); };
const h = handset($('#stage'), { fix });
let on = -1, clock = 0;
h.onFrame = (time, dt) => {
  const W = innerWidth, H = innerHeight, narrow = W < 821, mid = H * (way === 'run' && lay.runat === 'centre' && !narrow ? 0.86 : 0.5);
  // the stage under the middle of the window, and the page's place with every step between (0 … N-1)
  let i = 0, top = 0, hh = H; for (let k = 0; k < secs.length; k++) { const r = secs[k].getBoundingClientRect(); if (r.top <= mid) { i = k; top = r.top; hh = r.height; } }
  const pos = clamp(i + (mid - top) / Math.max(1, hh) - 0.5, 0, N - 1), c = CH[i], len = c.t[1] - c.t[0];
  if (i !== on) { on = i; clock = c.t[0]; [links, says, pills].forEach((list) => list.forEach((x, k) => x.classList.toggle('on', k === i))); document.documentElement.dataset.ch = c.id; }
  // the handset plays the stage once (a long one a little faster), then waits at its end
  if (len > 0 && clock < c.t[1]) clock = Math.min(c.t[1], clock + (still ? len : dt * (len / clamp(len, 2.4, 7))));
  h.t = clock;
  if (way === 'arc' && !narrow) arc(pos); else if (way === 'run') run(i);
  const C = camAt(pos), [x0, nearMax, yk, y0 = 0, zoom = 1] = stand(), sway = still ? 0 : 0.03 * Math.sin(time * 0.6), s = Math.min(C.s * zoom, nearMax);
  // in the way "box" the handset stands at the other side of the words' box
  const j = clamp(Math.floor(pos), 0, N - 2), side = way === 'box' ? lerp(CH[j].say[0] < 0.5 ? 2.3 : -2.3, CH[j + 1].say[0] < 0.5 ? 2.3 : -2.3, smooth(pos - j)) : 0;
  let P = narrow ? { ...C, x: 0, y: (way === 'run' ? 5.2 : 2.8) + C.y * (way === 'run' ? 0.2 : 0.5), s: Math.min(way === 'run' ? 0.58 : 0.95, C.s * (way === 'run' ? 0.5 : 0.68)), ry: C.ry + sway }
    : { ...C, x: x0 + side + C.xo - C.cx * s * 0.7 * C.foc, y: y0 + C.y * yk * (1 - C.foc) - C.cy * s * C.foc * (y0 ? 0.15 : 1), s, ry: C.ry + sway };
  // the way "hand": the handset lies in the hand of the photograph, where the phone in it is (the photograph covers the window)
  if (way === 'hand' && !narrow) { const k = Math.max(W / HAND.w, H / HAND.h), u = VIEW / H; P = { ...P, s: HAND.fit * HAND.dw * HAND.w * k * u / 7.5, x: (HAND.cx - 0.5) * HAND.w * k * u, y: -(HAND.cy - 0.5) * HAND.h * k * u, ry: (C.ry > -1 ? C.ry * 0.12 : C.ry) + sway * 0.5, rx: 0.02, rz: 0.012 }; }
  // the side key: the handset turns its edge to the reader and comes near, the key goes in twice, then it goes back. Seen through, the key is marked
  let press = 0, tint = 0; if (c.side && !still && clock < 4.4 && way !== 'hand') { const n = 1 - settle(clock - 2.6), zs = narrow ? 1.3 : 1.42; press = Math.max(dip(clock, 1.35), dip(clock, 1.85));
    P = { ...P, s: lerp(P.s, zs, n), ry: lerp(P.ry, -0.62, n), x: lerp(P.x, x0 + side + (narrow ? 2.6 : 1.2) - 3.05 * zs * 0.62, n), y: lerp(P.y, y0 - 1.25 * zs * (narrow ? 0.4 : 0.8), n) }; if (lay.xray !== 'off') { P.scan = Math.max(P.scan, n); tint = n; } }
  for (const k of ['xo', 'cx', 'cy', 'foc']) delete P[k];
  // the light: a pool of it passes over the handset as the page is read, the room's reflections turn, it is lit more and less; the
  // ground's light goes round with it
  const a = pos * 0.7 + 2.6, moving = lay.lit === 'moving' || (lay.lit === 'auto' && way === 'box'); air.frame(time, 0.5 + 0.36 * Math.cos(a), 0.55 + 0.3 * Math.sin(a));
  h.phone.light = moving ? 'sweep' : lay.light || 'studio'; if (moving) { h.phone.lightAt = 0.5 + 0.4 * Math.sin(pos * 1.3 + 0.4); P.light = 0.82 + 0.3 * Math.sin(pos * 1.9 + 1); P.env = pos * 0.6; }
  if (way === 'box') { const keyOn = c.side && clock < 2.75; box.frame(i, dt, keyOn ? 'key' : c.part, keyOn ? 'Side key' : c.pname); }
  h.phone.keyTint = tint; h.phone.press(press); h.pose = P;
};
