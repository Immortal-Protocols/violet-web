// The agent, shown at work: one scripted run drawn onto the stage handset's screen (720 by 1600), in the system's own
// design, and told beside it in four steps that are there from the start.
//   1  the agent is called. Two ways (a setting): the side key pressed twice (the stage comes near for it, the liquid
//      at that edge of Home swells and opens), or the wide "Talk to build" key at the foot of Home (Home's tiles come
//      one after another, the key comes like a drop, it is pressed, the agent's screen opens out of it)
//   2  you speak. There is no sound on a page, so the voice is shown as the system shows it: the dots in the upper
//      corners (left the agent, in the accent; right you, in ink: your voice runs along the edge), the agent's ring of
//      dust moving with every syllable, and your words standing where "Ask, or say what to build" stood
//   3  the agent builds: the ring goes to the top and a comet runs round it, the timer, the request, plan / write /
//      build / install, and the code as it is written (real lines)
//   4  the app opens and is played (a small shooter of our own: src/raid.js); it is swiped away: on Home the new app stands at the top
// Home, the agent's screen and the key are the system's reference pictures; the dots, the ring, the liquid's outline and
// the curve it opens on are the system's own (src/osagent.js). It is a simulation: nothing is built while you watch.
// The code that is written on the screen is the shooter's own: src/raid.js, read as text, line for line what runs the game.
import { $, $$, clamp, lerp, still } from './kit.js';
import { edge, ring, opened, bump, OUT, INOUT, spring } from './osagent.js';
import { DOTS, GLYPHS, STORE_APPS } from './storeapps.js';
import { iconStyle, drawRows, styled, frame, frames, fps, moves } from './pixels.js';
import { artSet, drawArt, drawIcon, drawGlyph, drawArtRows, drawMarker, drawArtOver, DOTS_ROWS } from './articons.js';
import { setRaidArt, setRaidBlast } from './raid.js';
import { raid as RAIDG } from './raid.js';
import RAID_SRC from './raid.js?raw';

const W = 720, H = 1600; let NIGHT = '#141414', NTEXT = '#f3f2ed', NTEXT2 = '#9b9b98'; const FONT0 = '"Space Grotesk Variable", system-ui, sans-serif', MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const SCREEN_FILES = { side: 'home-agent-liquid', talk: 'home-agent-talk', talkL: 'home-agent-talk-listening', agent: 'agent-app-talking', dark: 'home-liquid-dark', store: 'store-all-dark', storeAdd: 'store-all-add-dark' };
const IM = {};
const assetListeners = new Set();
export function onAsset(fn) { assetListeners.add(fn); return () => assetListeners.delete(fn); }
let assetVer = 0;
const bumpAsset = () => { assetVer++; for (const fn of assetListeners) fn(); };
const scheduleSlice = typeof requestIdleCallback === 'function'
  ? (fn) => requestIdleCallback(fn)
  : (fn) => setTimeout(() => fn({ timeRemaining: () => 5 }), 0);
function screenImage(name) {
  if (!IM[name]) {
    const image = IM[name] = new Image();
    image.decoding = 'async';
    image.addEventListener('load', () => {
      bumpAsset();
      if (image.decode) image.decode().catch(() => {}).finally(() => { bumpAsset(); skin(name); });
      else skin(name);
    }, { once: true });
    image.src = `/screens/${SCREEN_FILES[name]}.png`;
  }
  return IM[name];
}
export function preloadScreens(...names) {
  for (const n of names) if (SCREEN_FILES[n]) screenImage(n);
}
const ok = (im) => !!im && (im instanceof HTMLCanvasElement || (im.complete && im.naturalWidth > 0));
let HOT = '#ff5a14', KEYW = '#ffb38f';
// Home's own light colours. They are the system's (a warm ivory); on a page whose ground has another cast (the cool grey
// of the plan looks, a neutral black) they take that cast, so the handset's screen and the page are one light: TONE is
// what each channel is multiplied by (1, 1, 1 on the first look, stone, where the system's colours are kept as they are)
const OWN = { G: [224, 223, 216], CARD: [243, 242, 237], INK: [41, 40, 39], INK2: [119, 117, 111] }, STONE = [0xd8, 0xd4, 0xcc]; let TONE = [1, 1, 1];
const hex3 = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), toned = (c) => hex3(c.map((v, i) => v * TONE[i]));
let G = toned(OWN.G), CARD = toned(OWN.CARD), INK = toned(OWN.INK), INK2 = toned(OWN.INK2);
// The pictures as they are drawn. The agent's screen in the reference is a warm dark grey; here it is black (the owner:
// "more black and less brown"): grey for grey onto that black. And what is in the system's orange takes the page's
// accent when that is another colour (a red tone, the blue of mist), so the handset belongs to the look around it.
const SK = {}, SK_GEN = {}, ORANGE = [255, 90, 20];
function skin(name) {
  const im = IM[name], black = name === 'agent';
  const h0 = parseInt(HOT.slice(1, 3), 16), h1 = parseInt(HOT.slice(3, 5), 16), h2 = parseInt(HOT.slice(5, 7), 16);
  const same = h0 === ORANGE[0] && h1 === ORANGE[1] && h2 === ORANGE[2];
  const plain = TONE[0] > 0.996 && TONE[1] > 0.996 && TONE[2] > 0.996;
  delete SK[name];
  const gen = (SK_GEN[name] = (SK_GEN[name] || 0) + 1);
  if (!ok(im) || (same && plain && !black)) return;
  try {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H), d = px.data, n = d.length;
    const t0 = TONE[0], t1 = TONE[1], t2 = TONE[2], dr = h0 - ORANGE[0], dg = h1 - ORANGE[1], db = h2 - ORANGE[2];
    let i = 0;
    const step = (dl) => {
      if (SK_GEN[name] !== gen) return;
      const start = performance.now();
      while (i < n) {
        const end = Math.min(n, i + 4 * W * 32);
        for (; i < end; i += 4) {
          const r = d[i], gr = d[i + 1], b = d[i + 2];
          let o = (r - b - 14) / 220; if (o < 0) o = 0; else if (o > 1) o = 1;
          if (black && o < 0.06) {
            const l = (r + gr + b) / 3, v = l <= 41 ? 20 : Math.min(255, 20 + (l - 41) * 1.1);
            d[i] = v; d[i + 1] = v; d[i + 2] = v;
          } else {
            let rr = r, gg = gr, bb = b;
            if (!black && !plain && o < 0.5) { rr *= t0; gg *= t1; bb *= t2; }
            if (o > 0 && !same) { rr += o * dr; gg += o * dg; bb += o * db; }
            d[i] = rr < 0 ? 0 : rr > 255 ? 255 : rr;
            d[i + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg;
            d[i + 2] = bb < 0 ? 0 : bb > 255 ? 255 : bb;
          }
        }
        if (performance.now() - start > 3 || (dl && dl.timeRemaining() < 2)) break;
      }
      if (i < n) { scheduleSlice(step); return; }
      g.putImageData(px, 0, 0);
      SK[name] = cv;
      bumpAsset();
    };
    scheduleSlice(step);
  } catch { /* the picture stays as it is */ }
}
const P = { get side() { return drawnHome('side') || SK.side || screenImage('side'); }, get talk() { return SK.talk || screenImage('talk'); }, get talkL() { return SK.talkL || screenImage('talkL'); }, get agent() { return SK.agent || screenImage('agent'); }, get dark() { return drawnHome('dark') || SK.dark || screenImage('dark'); }, get store() { return (STUDIO && (ok(osPic('store')) ? osPic('store') : studioStore())) || SK.store || screenImage('store'); }, get storeAdd() { return SK.storeAdd || screenImage('storeAdd'); } };
// the page's accent, for everything in the handset that is in the system's orange
// (a dark accent, like the red of the drawn plan, would be lost on the handset's black: there it is the same hue, as bright as it goes)
export function setAccent(hex, ground) { let v = /^#[0-9a-f]{6}$/i.test(hex || '') ? (hex.toLowerCase() === '#ff6200' ? '#ff5a14' : hex.toLowerCase()) : '#ff5a14';
  { const c = [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)), top = Math.max(...c); if (top < 200 && top > 0) v = '#' + c.map((x) => Math.round((x * 236) / top).toString(16).padStart(2, '0')).join(''); }
  let tone = [1, 1, 1]; if (/^#[0-9a-f]{6}$/i.test(ground || '')) { const g = [1, 3, 5].map((i) => parseInt(ground.slice(i, i + 2), 16)), top = Math.max(...g), f = top < 24 ? [1, 1, 1] : g.map((x) => x / top), c = f.map((x, i) => x / (STONE[i] / STONE[0])), m = Math.max(...c); tone = c.map((x) => x / m); }
  if (v === HOT && tone.every((x, i) => Math.abs(x - TONE[i]) < 0.002)) return; HOT = v; TONE = tone; KEYW = mixc(HOT, '#ffffff', 0.52); G = toned(OWN.G); CARD = toned(OWN.CARD); INK = toned(OWN.INK); INK2 = toned(OWN.INK2); bumpAsset(); for (const n in IM) skin(n); if (!STUDIO && MFEED) warmFeed(); }
// the run's clock: seconds, and hundredths of them
const stamp = (t) => t.toFixed(2).padStart(5, '0');
const ASK = 'Build me a game', APP = 'Dots', WORDS = ASK.split(' ');

// ── the script, in seconds. How the agent is called differs; from the first word on the two ways are one.
const SIDE = { p1: 1.35, p2: 1.85, open: 2.3, far: 2.6 }, TALK = { tiles: 0.1, key: 0.6, press: 1.6, open: 2.3 };
const T = { say: 5.4, said: 7.6, send: 8.5, plan: 9.0, write: 9.7, wrote: 13.7, built1: 14.6, built: 15.3, app: 16.6, close: 21.4, home: 22.6, len: 53.2 };   // (len: the whole round, with the share act that follows Home; that act's own moments are SH, further down)
const heard = (t) => (t < T.say ? 0 : Math.min(WORDS.length, Math.floor(((t - T.say) / (T.said - T.say)) * WORDS.length + 0.999)));
const voice = (t) => { if (t < T.say || t > T.said + 0.15) return 0; const u = ((t - T.say) / (T.said - T.say)) * WORDS.length, w = u - Math.floor(u), syll = Math.sin(Math.min(1, w * 1.3) * Math.PI); return Math.min(1, 0.16 + 0.84 * syll * (0.6 + 0.4 * Math.abs(Math.sin(t * 13.7)))); };
const STEPS = (start) => [
  { at: 0, name: 'Activate the agent', text: () => (start === 'talk' ? 'Press Talk to build on Home.' : 'Press the side key twice.') },
  { at: (start === 'talk' ? TALK.open : SIDE.open) + 1.0, name: 'Say what you want to build', text: (t) => { const n = heard(t); return n ? `“${WORDS.slice(0, n).join(' ')}${n < WORDS.length ? ' …' : ''}”` : 'It is listening.'; } },
  { at: T.send, name: 'The agent builds it', text: (t) => (t < T.plan ? 'thinking' : t < T.write ? 'planning' : t < T.wrote ? 'writing the code' : t < T.built1 ? 'building it for the phone' : 'installing') },
  { at: T.app, name: 'Your app is ready', text: (t) => (t < T.close ? `${APP} opens. Play it.` : `${APP} stands at the top of your Home.`) },   // (it said "The app is on your Home" from the moment the game opened, seven seconds before Home was seen)
];

// ── the code that is written (an example of what such an app's code looks like)
const CODE = ['// maze.rs', 'use violet::{App, Canvas, Swipe};', '', 'const MAZE: [&str; 19] = [', '    "###########",', '    "#....#....#",', '    "#.##.#.##.#",', '    "#.........#",', '    // …', '];', '', 'struct Game {', '    player: Cell,', '    chasers: [Chaser; 3],', '    dots: Vec<Cell>,', '    score: u32,', '}', '', 'impl App for Game {', '    fn swipe(&mut self, s: Swipe) {', '        self.player.turn(s.direction());', '    }', '', '    fn tick(&mut self) {', '        self.player.step(&MAZE);', '        if self.dots.eat(self.player.at) {', '            self.score += 10;', '        }', '        for c in &mut self.chasers {', '            c.follow(self.player.at, &MAZE);', '        }', '    }', '', '    fn draw(&self, c: &mut Canvas) {', '        c.walls(&MAZE);', '        c.dots(&self.dots);', '        c.sprite(self.player.at);', '    }', '}'];
// where each line begins when the code is counted in letters (a line's end counts as five: the pause of a return)
const cumOf = (code) => { const out = []; let n = 0; for (const l of code) { out.push(n); n += l.length + 5; } out.push(n); return out; }, CUM = cumOf(CODE);
// the shooter's own code, as it is in src/raid.js (the owner: "the actual code of the game, the whole set of lines")
// (round 69: the part of the file that draws the game, from its heading to the file's end: all 530 lines in four seconds ran too fast to be anything
// but a blur. The lines keep the numbers they have in the file.)
const RAIDALL = RAID_SRC.replace(/\s+$/, '').split('\n'), RAIDFROM = Math.max(0, RAIDALL.findIndex((l) => l.startsWith('// ── drawing'))), RAIDCODE = RAIDALL.slice(RAIDFROM), CUMR = cumOf(RAIDCODE);
// what the plan says and what the file is called, for each game
const PLAN = { raid: ['a ship, sixteen raiders, a score', 'src/raid.js'], maze: ['a maze, a player, three chasers', 'src/maze.rs'], snake: ['a line of dots, a field, a score', 'src/maze.rs'], breaker: ['a ball, a bar, six rows of blocks', 'src/maze.rs'], rings: ['five rings, a dot, the way in', 'src/maze.rs'] };
const TOK = /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(use|const|struct|impl|fn|for|in|of|if|else|let|mut|self|function|return|while|continue|export|import|new|null)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Z][A-Za-z0-9_]*)\b/g;

// ── the game: a maze, the dots in it, the way through it (planned once: always to the nearest dot)
const MAZE = ['###########', '#....#....#', '#.##.#.##.#', '#.........#', '#.##.#.##.#', '#....#....#', '###.###.###', '#.........#', '#.#.###.#.#', '#.#.....#.#', '#.#.###.#.#', '#.........#', '###.###.###', '#....#....#', '#.##.#.##.#', '#.........#', '#.##.#.##.#', '#....#....#', '###########'];
const free = (x, y) => !!MAZE[y] && MAZE[y][x] === '.', wall = (x, y) => !!MAZE[y] && MAZE[y][x] === '#', id = (x, y) => y * 16 + x, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function way(from, want, first = 0) {
  const q = [from], prev = new Map([[id(...from), null]]);
  while (q.length) { const c = q.shift(); if (c !== from && want(c[0], c[1])) { const out = []; for (let k = c; k !== from; k = prev.get(id(...k))) out.unshift(k); return out; }
    for (let i = 0; i < 4; i++) { const d = DIRS[(i + first) % 4], n = [c[0] + d[0], c[1] + d[1]]; if (free(n[0], n[1]) && !prev.has(id(...n))) { prev.set(id(...n), c); q.push(n); } } }
  return [];
}
const PACE = 5;
let _GAME = null, _CAUGHT = null;
function getMazeGame() {
  if (_GAME) return _GAME;
  const path = [[1, 1]], eaten = new Map([[id(1, 1), 0]]); let dir = 0;
  while (path.length < 190) { const at = path[path.length - 1], next = way(at, (x, y) => !eaten.has(id(x, y)), dir); if (!next.length) break;
    for (const c of next) { const p = path[path.length - 1]; dir = DIRS.findIndex((d) => d[0] === c[0] - p[0] && d[1] === c[1] - p[1]); path.push(c); if (!eaten.has(id(...c))) eaten.set(id(...c), path.length - 1); } }
  const chase = (start, lag, back) => { const out = [start]; for (let i = 1; i < path.length; i++) { let c = out[i - 1]; if (i % 2 === lag) { const goal = path[Math.max(0, i - back)], n = way(c, (x, y) => x === goal[0] && y === goal[1])[0], me = path[i], soon = path[Math.min(path.length - 1, i + 1)];
        if (n && Math.abs(n[0] - me[0]) + Math.abs(n[1] - me[1]) > 1 && Math.abs(n[0] - soon[0]) + Math.abs(n[1] - soon[1]) > 1) c = n; } out.push(c); } return out; };
  const dots = []; MAZE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') dots.push([x, y, eaten.get(id(x, y)) ?? 1e9]); }));
  return (_GAME = { path, dots, chasers: [chase([9, 17], 0, 3), chase([9, 1], 1, 4), chase([1, 17], 0, 6)] });
}
function getCaught() {
  if (_CAUGHT !== null) return _CAUGHT;
  const GAME = getMazeGame(), s = GAME_OVER * PACE, p = at(GAME.path, s); let best = 0, d = 1e9;
  GAME.chasers.forEach((l, n) => { const q = glide(l, s, LAGS[n]), k = Math.hypot(q[0] - p[0], q[1] - p[1]); if (k < d) { d = k; best = n; } });
  return (_CAUGHT = best);
}
const sp = (x, z, r) => { if (x <= 0) return 0; if (STUDIO) z = Math.max(z, 1);   /* (round 207, the owner: "weird bounces": in Studio nothing goes past where it lands) */ const w = 6.2832 / r; if (z >= 1) return 1 - Math.exp(-w * x) * (1 + w * x); const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + ((z * w) / wd) * Math.sin(wd * x)); };   // a spring as Apple sets one (damping, response in s): where it stands x s after it was let go
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, softer = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };   // (softer: it starts and ends with no speed and no push)
// where something is on its way at the moment s: at an even speed along it (it used to ease from square to square, which read as stop and go)
const at = (list, s) => { const i = Math.max(0, Math.min(list.length - 2, Math.floor(s))), f = Math.min(1, Math.max(0, s - i)), a = list[i], b = list[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };
// a chaser takes a step every second moment (lag says which): between them it glides, half as fast as the player, and never stands
const glide = (list, s, lag) => { const j = Math.max(0, Math.floor((s - lag) / 2) * 2 + lag), a = list[Math.min(list.length - 1, j)], b = list[Math.min(list.length - 1, j + 2)], f = clamp((s - j) / 2); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; }, LAGS = [0, 1, 0];

// ── drawing
// (round 191) the OS's Studio: its face (SF Pro where the reader has it, Inter elsewhere), its corners (19 pt on a tile, 23 on a row: 38 and 46 here),
// its own Home and Missions. Everything else on the handset is drawn as before and takes Studio's colours from its grade (look.js, OSTHEMES.studio).
const OSP = {};
const osPic = (n) => {
  if (!OSP[n]) {
    const im = OSP[n] = new Image();
    im.decoding = 'async';
    im.addEventListener('load', () => {
      bumpAsset();
      if (im.decode) scheduleSlice(() => { im.decode().catch(() => {}).finally(bumpAsset); });
    }, { once: true });
    im.src = `/screens/os/${n}.png`;
  }
  return OSP[n];
};
export function preloadOsPics(...names) {
  for (const n of names) if (n) osPic(n);
}
let STUDIO = false, FONT = FONT0; const SFONT = '"SF Pro Text", -apple-system, system-ui, "Inter Variable", Inter, sans-serif', SROUND = '"SF Pro Rounded", ui-rounded, -apple-system, system-ui, "Inter Variable", Inter, sans-serif';
export function setStudio(v) { v = !!v; if (v === STUDIO) return; STUDIO = v; FONT = v ? SFONT : FONT0; NIGHT = v ? '#ffffff' : '#141414'; NTEXT = v ? '#0f0f0f' : '#f3f2ed'; NTEXT2 = v ? '#6b6b6b' : '#9b9b98'; fitted.clear(); MINE = MINE0 && !v; Object.assign(DK, v ? DKS : DK0); tonedHex.clear(); for (const k in HOMECV) delete HOMECV[k]; SSTORE = null; bumpAsset();
  // (round 203) the game's ships and raiders in the OS's rough marker, as every other picture
  setRaidArt(v ? (c, rows, x, y, gap, colour, turn) => { const k = SHIPS[rows[0]] || SHIPS['.#.#.'], sz = gap * 5 * (k.big || 1.3);
    c.save(); c.translate(x, y); if (turn) c.rotate(turn); const done = drawMarker(c, k.key, k.d, k.dots, -sz / 2, -sz / 2, sz, '#0f0f0f'); c.restore(); return done; } : null)
  setRaidBlast(v ? shipBreak : null);
  if (!v) warmFeed(); }
// (round 206, the owner: "the burst when you lost is not looking great") your ship breaks along its own lines: its four quarters fly apart and turn,
// short marker strokes shoot out round it and a rough ring goes out and fades; all in the ink, on the game's white
const BREAK = [[-1, -1, -0.9], [1, -1, 1.1], [-1, 1, 1.3], [1, 1, -0.8]], DASH = Array.from({ length: 9 }, (_, k) => [(k / 9) * Math.PI * 2 + 0.35 + Math.sin(k * 7.1) * 0.18, 0.8 + 0.4 * ((k * 5) % 3) / 2]);
function shipBreak(c, x, y, late, A) { const u = clamp(late / 0.9), e = 1 - (1 - u) ** 3, sz = 90, k = SHIPS['..#..'];
  if (!shipBreak.cv) { const cv = document.createElement('canvas'); cv.width = cv.height = sz * 2; const g = cv.getContext('2d'); g.scale(2, 2); if (!drawMarker(g, k.key, k.d, k.dots, 0, 0, sz, '#0f0f0f')) return false; shipBreak.cv = cv; }
  const fade = 1 - smooth(clamp((u - 0.35) / 0.65)); c.save(); c.globalAlpha = A * fade;
  for (const [dx, dy, spin] of BREAK) { c.save(); c.translate(x + dx * (8 + 74 * e), y + dy * (6 + 58 * e) + 30 * u * u); c.rotate(spin * 1.5 * e); c.beginPath(); c.rect(dx < 0 ? -sz / 2 : 0, dy < 0 ? -sz / 2 : 0, sz / 2, sz / 2); c.clip(); c.drawImage(shipBreak.cv, -sz / 2, -sz / 2, sz, sz); c.restore(); }
  c.strokeStyle = '#0f0f0f'; c.lineCap = 'round'; for (const [a, l] of DASH) { const r0 = 34 + 92 * e * l, r1 = r0 + 30 * (1 - u) * l; c.lineWidth = 1.2 + 4.4 * (1 - u); c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a + 0.03) * r1, y + Math.sin(a + 0.03) * r1); c.stroke(); }
  const ru = clamp(u / 0.45); if (ru < 1) { c.globalAlpha = A * (1 - ru) * 0.7; c.lineWidth = 3; for (let n = 0; n < 2; n++) { c.beginPath(); c.ellipse(x + n * 2, y - n, 24 + 86 * (1 - (1 - ru) ** 2) + n * 3, 20 + 74 * (1 - (1 - ru) ** 2), n * 0.2, n * 0.4, Math.PI * 2 - 0.3 + n * 0.3); c.stroke(); } }
  c.restore(); return true; }
// the ships of the game, drawn as the OS's marker draws a picture (on 100): yours a fighter; the raiders a saucer, a winged bug and a squid
const SHIPS = { '..#..': { key: 'fighter', big: 1.5, d: 'M50 10 L60 44 L60 60 L84 76 L84 84 L60 78 L56 90 L44 90 L40 78 L16 84 L16 76 L40 60 L40 44 Z M50 26 L50 50 M30 70 L30 80 M70 70 L70 80', dots: [[50, 40, 4]] },
  '.#.#.': { key: 'saucer', d: 'M12 54 C20 36 80 36 88 54 C80 66 20 66 12 54 Z M34 42 C36 26 64 26 66 42 M28 64 L20 80 M50 66 L50 84 M72 64 L80 80', dots: [[34, 54, 4], [50, 54, 4], [66, 54, 4]] },
  '#...#': { key: 'bug', d: 'M50 26 L32 42 L12 30 L18 62 L36 58 L50 76 L64 58 L82 62 L88 30 L68 42 Z M40 50 L60 50 M44 76 L40 88 M56 76 L60 88', dots: [[42, 42, 4], [58, 42, 4]] },
  '.###.': { key: 'squid', d: 'M28 52 C28 22 72 22 72 52 L72 60 L28 60 Z M32 60 L24 82 M44 60 L40 86 M56 60 L60 86 M68 60 L76 82', dots: [[41, 44, 5], [59, 44, 5]] } };
// (round 203) Studio's own palette, drawn as it is (the screen has no grade in Studio): the OS's white, its tiles, its inks; the menu black for contrast
const DKS = { G: '#ffffff', BOX: '#f0f0f0', INK: '#0f0f0f', INK2: '#5c5c5c', INK3: '#8a8a8a', FIELD: '#f0f0f0', FILL: '#e2e2e2', SCRIM: '#000000', GAP: '#ffffff', MENU: '#0f0f0f', MENUP: '#3c3c3c', MENUINK: '#ffffff', FAULT: '#b8402f', NOTE: '#0f0f0f' };   /* (in Studio your app is a tile like the others, not a slab of the accent; the menu a white plate with ink, not a light one turned round by the grade) */
const corner = (w, h, r) => { if (!STUDIO || r >= Math.min(w, h) / 2 - 1) return r; const m = Math.min(w, h); return m >= 96 ? Math.min(m / 2, Math.max(r, 38)) : m >= 48 ? Math.max(r, 22) : r; };
const box = (c, x, y, w, h, r) => { r = corner(w, h, r); c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
const font = (c, px, weight = 400, face = FONT) => { c.font = `${weight} ${px}px ${face}`; };
const dot = (c, x, y, r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const img = (c, im, fill = G) => { if (ok(im)) c.drawImage(im, 0, 0, W, H); else { c.fillStyle = fill; c.fillRect(0, 0, W, H); } };
function lines(c, text, max) { const out = []; let line = ''; for (const w of text.split(' ')) { const next = line ? line + ' ' + w : w; if (c.measureText(next).width > max && line) { out.push(line); line = w; } else line = next; } if (line) out.push(line); return out; }
const tick = (c, x, y, k, colour = NIGHT, s = 1) => { if (k <= 0) return; const a = clamp(k / 0.32), b = clamp((k - 0.32) / 0.68); c.strokeStyle = colour; c.lineWidth = 4 * s; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 8.5 * s, y + 0.5 * s); c.lineTo(x - 8.5 * s + 6 * s * a, y + 0.5 * s + 6 * s * a); if (b > 0) c.lineTo(x - 2.5 * s + 11 * s * b, y + 6.5 * s - 13 * s * b); c.stroke(); };   // (its box is 17 by 13 round x, y)
// (round 184, the owner: "all the app icons in there" in the chosen style) an application's picture in the look's set when one is chosen:
// the film of that application if Faceplate has one, else its own bitmap (or the Dots game's) through the set's drawing; false: draw as before
function appArt(c, name, rows, x, y, size, colour) { const set = artSet(); if (!set) return false; return drawIcon(c, name, rows || (name === APP ? DOTS_ROWS : null), set, performance.now() / 1000, x, y, size, colour, !still); }   /* (round 185: by articons.js's drawIcon: the spaceship, the stencil pieces, the films) */
const appDots = (c, name, rows, x, y, pitch, r, colour) => { if (!appArt(c, name, rows, x, y, pitch * (rows ? rows.length : 16), colour)) dots16(c, rows, x, y, pitch, r, colour); };
function icon(c, name, x, y, cell, colour) { if (appArt(c, name, null, x - cell * 0.1, y - cell * 0.1, cell * 5.2, colour)) return; let h = 2166136261; for (const ch of name) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if ((h >> (j * 3 + i)) & 1 || (i === 2 && j === 2)) { dot(c, x + (i + 0.5) * cell, y + (j + 0.5) * cell, cell * 0.36, colour); if (i < 2) dot(c, x + (4 - i + 0.5) * cell, y + (j + 0.5) * cell, cell * 0.36, colour); } }
const toast = (c, text, k) => { if (k <= 0.003) return; font(c, 26); const w = c.measureText(text).width + 64; c.globalAlpha = k; c.fillStyle = INK; box(c, 360 - w / 2, 96 - (1 - k) * 26, w, 60, 30); c.fill(); c.fillStyle = CARD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 360, 127 - (1 - k) * 26); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha = 1; };
const mixc = (a, b, k) => { const hx = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), x = hx(a), y = hx(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], clamp(k)))).join(', ')})`; };

// ── the game the agent builds: three games, each played by itself for a little over three seconds and then lost (setting "game")
// (the owner did not want the maze with its chasers, whatever was put into it: "give me 3 complete redesigns of this game entirely")
//   snake    a line of dots that goes after one dot at a time and grows by one with each; it ends against the wall
//   breaker  a ball, a bar and five rows of blocks; the ball takes blocks away; it ends when the bar is too late
//   rings    five rings of dots that turn, each with one gap; a dot at the top hops inward through the gaps; it ends on a ring
// Every one is worked out once (where everything is at every moment), so it plays the same at any speed and both ways.
const GAME_OVER = 4.4, FX = 30, FY = 276, FW = 660, FH = 1020;
const SNK = (() => { const foods = [[7, 8], [8, 3], [3, 4], [2, 11]], path = [[1, 8], [2, 8]], eat = [];
  for (const f of foods) { let [x, y] = path[path.length - 1]; const [ax, ay] = path[path.length - 2], dx = x - ax, dy = y - ay;
    const goX = () => { while (x !== f[0]) { x += Math.sign(f[0] - x); path.push([x, y]); } }, goY = () => { while (y !== f[1]) { y += Math.sign(f[1] - y); path.push([x, y]); } };
    if (dx !== 0) { if (Math.sign(f[0] - x) === -dx) { goY(); goX(); } else { goX(); goY(); } } else if (Math.sign(f[1] - y) === -dy) { goX(); goY(); } else { goY(); goX(); }
    eat.push(path.length - 1); }
  path.push([1, 11], [0, 11]);   // and on, into the wall at the left
  return { foods, path, eat, speed: (path.length - 1) / GAME_OVER }; })();
const BRK = (() => { const cols = 7, rows = 6, bw = 84, bh = 34, gap = 8, left = (FW - (cols * bw + (cols - 1) * gap)) / 2, top = 84, R = 13, PW = 150, PY = FH - 84, V = 1150, DT = 1 / 240;
  const gone = new Array(rows * cols).fill(1e9), fr = []; let x = FW / 2, y = PY - R - 2, vx = Math.cos(-0.8) * V, vy = Math.sin(-0.8) * V, px = FW / 2, t = 0, over = null, run = 0, met = 0;
  while (t < 7 && over == null) { t += DT; x += vx * DT; y += vy * DT;
    if (x < R) { x = R; vx = Math.abs(vx); } if (x > FW - R) { x = FW - R; vx = -Math.abs(vx); } if (y < R) { y = R; vy = Math.abs(vy); run = 0; }
    // a block that is met is taken; the ball goes through the first of a run and turns on the second (so a way up takes several)
    for (let i = 0; i < rows * cols; i++) if (gone[i] > t) { const bx = left + (i % cols) * (bw + gap), by = top + Math.floor(i / cols) * (bh + gap);
      if (x > bx - R && x < bx + bw + R && y > by - R && y < by + bh + R) { gone[i] = t; run++; if (run > 1) { run = 0; if (Math.min(x - (bx - R), bx + bw + R - x) < Math.min(y - (by - R), by + bh + R - y)) vx = -vx; else vy = -vy; } break; } }
    // the bar follows the ball; after a good two seconds it is always a little behind it, so the next ball that comes down is lost
    const want = t > 2.2 ? x - Math.sign(vx || 1) * PW * 0.92 : x; px += Math.max(-1400 * DT, Math.min(1400 * DT, want - px)); px = Math.max(PW / 2, Math.min(FW - PW / 2, px));
    if (vy > 0 && y > PY - R && y < PY + 14 && Math.abs(x - px) < PW / 2 + R) { y = PY - R; met++; run = 0; const a = -Math.PI / 2 + ((x - px) / (PW / 2)) * 0.95 + (met % 2 ? 0.35 : -0.3); vx = Math.cos(a) * V; vy = Math.sin(a) * V; }
    if (y > FH + 60) over = t; fr.push(x, y, px); }
  return { cols, rows, bw, bh, gap, left, top, R, PW, PY, DT, gone, fr, over: over || t }; })();
const RNG = (() => { const R = [310, 250, 190, 130, 70], W = [0.9, -1.25, 1.5, -1.1, 1.7], hops = [0.6, 1.5, 2.4, 3.3, GAME_OVER - 0.2];
  // each ring's gap stands at the top at the moment the dot hops through it; the last one's does not
  const P = R.map((_, i) => -Math.PI / 2 - W[i] * hops[i] + (i === 4 ? Math.PI * 0.9 : 0)), rest = [344, 280, 220, 160, 100];   // where the dot waits: outside the first ring, then between each two
  return { R, W, P, hops, rest }; })();

// the maze: which chaser reaches the player at the end (computed lazily via getCaught)
// raid: a fixed shooter of our own, set in the system's dots. It is a file of its own, src/raid.js (how it flies in, who dives, how the
// ship aims and gets out of the way, how it ends, and how all of it is drawn): that file is also what the agent is seen to write.
const RAID = RAIDG;
function game(c, g0, kind = 'maze') {
  const END = kind === 'raid' ? RAID.over : GAME_OVER, g = Math.min(Math.max(0, g0), END), over = g0 - END, lit = kind === 'raid' ? over < 0.62 || over > 1.18 || Math.floor((over - 0.62) * 7.2) % 2 === 1 : over < 0 || over > 0.84 || Math.floor(over * 7.2) % 2 === 1, BG = STUDIO ? '#ffffff' : '#0c0c0c', PALE = STUDIO ? '#0f0f0f' : '#d9d7d1', GI = STUDIO ? '#0f0f0f' : NTEXT, GS = STUDIO ? '#8a8a8a' : NTEXT2; let score = 0;
  c.fillStyle = BG; c.fillRect(0, 0, W, H); c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  // the field: a fine line round it
  if (kind !== 'maze') { c.strokeStyle = STUDIO ? '#e2e2e2' : '#3a3936'; c.lineWidth = 3; box(c, FX, FY, FW, FH, 26); c.stroke(); c.beginPath(); c.rect(FX, FY, FW, FH + 80); c.clip(); } if (!lit) c.globalAlpha = 0.22;   // lost: everything blinks
  const A0 = c.globalAlpha;
  if (kind === 'maze') {
    const GAME = getMazeGame(), CAUGHT = getCaught();
    // the maze (the game the owner liked): hollow rounded walls, dots to collect, a round creature in the accent that looks where it goes,
    // three chasers with feelers. Everything moves evenly; a dot that is eaten goes out as a ring; in the end a chaser reaches the creature
    const s = Math.min(GAME.path.length - 1.01, g * PACE), C = 60, px = (x) => FX + (x + 0.5) * C, py = (y) => FY + (y + 0.5) * C; score = GAME.dots.filter((d) => d[2] <= s).length * 10;
    const walls = () => { c.beginPath(); MAZE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '#') return; const r = wall(x + 1, y), d = wall(x, y + 1); if (r) { c.moveTo(px(x), py(y)); c.lineTo(px(x + 1), py(y)); } if (d) { c.moveTo(px(x), py(y)); c.lineTo(px(x), py(y + 1)); } if (!r && !d && !wall(x - 1, y) && !wall(x, y - 1)) { c.moveTo(px(x), py(y)); c.lineTo(px(x) + 0.1, py(y)); } })); };
    c.globalAlpha = 1; walls(); c.strokeStyle = '#8d8b86'; c.lineWidth = 24; c.stroke(); walls(); c.strokeStyle = BG; c.lineWidth = 17; c.stroke(); c.globalAlpha = A0;
    for (const [x, y, when] of GAME.dots) { const u = (s - when + 0.3) * 2.4; if (u <= 0) dot(c, px(x), py(y), 5, PALE); else if (u < 1) { c.globalAlpha = A0 * (1 - u); c.strokeStyle = HOT; c.lineWidth = 3; c.beginPath(); c.arc(px(x), py(y), 6 + 15 * OUT(u), 0, 7); c.stroke(); c.globalAlpha = A0; } }
    const here = at(GAME.path, s), near = smooth((g - (GAME_OVER - 0.75)) / 0.75);
    GAME.chasers.forEach((list, n) => { let [x, y] = glide(list, s, LAGS[n]); if (n === CAUGHT) { x = lerp(x, here[0], near); y = lerp(y, here[1], near); }
      const cx = px(x), cy = py(y) + 2 * Math.sin(g * 6 + n * 2), col = ['#f3f2ed', '#a9a7a2', '#6f6d69'][n], d = Math.hypot(here[0] - x, here[1] - y) || 1, ex = ((here[0] - x) / d) * 2.6, ey = ((here[1] - y) / d) * 2.6, sway = 2 * Math.sin(g * 9 + n);
      c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 7, cy - 14); c.lineTo(cx - 11 + sway, cy - 24); c.moveTo(cx + 7, cy - 14); c.lineTo(cx + 11 + sway, cy - 24); c.stroke();
      c.fillStyle = col; box(c, cx - 18, cy - 16, 36, 34, [16, 16, 8, 8]); c.fill(); dot(c, cx - 7 + ex, cy - 2 + ey, 4, BG); dot(c, cx + 7 + ex, cy - 2 + ey, 4, BG); });
    { const [x, y] = here, [x2, y2] = at(GAME.path, Math.min(GAME.path.length - 1.01, s + 0.4)), d = Math.hypot(x2 - x, y2 - y) || 1, ux = (x2 - x) / d, uy = (y2 - y) / d, bob = over > 0 ? 1 : 1 + 0.06 * Math.sin(g * 14);
      dot(c, px(x), py(y), 21 * bob, HOT); dot(c, px(x) + ux * 7 - uy * 7, py(y) + uy * 7 + ux * 7 - 1, 4.4, BG); dot(c, px(x) + ux * 7 + uy * 7, py(y) + uy * 7 - ux * 7 - 1, 4.4, BG); }
  } else if (kind === 'raid') {
    c.save(); c.translate(FX, FY); c.beginPath(); c.rect(0, 0, FW, FH); c.clip(); score = RAID.draw(c, g, over, { hot: STUDIO ? '#0f0f0f' : HOT, pale: PALE, shot: GI, tail: GS }); c.restore();   // (cut by the field: the burst of the ship went over its frame)
  } else if (kind === 'breaker') {
    const B = BRK, tau = g * (B.over / GAME_OVER), i = Math.min(B.fr.length / 3 - 1, Math.floor(tau / B.DT)) * 3, bx = B.fr[i], by = B.fr[i + 1], pxr = B.fr[i + 2];
    for (let k = 0; k < B.rows * B.cols; k++) { const x = FX + B.left + (k % B.cols) * (B.bw + B.gap), y = FY + B.top + Math.floor(k / B.cols) * (B.bh + B.gap), u = (tau - B.gone[k]) / 0.2, row = Math.floor(k / B.cols);
      if (u >= 1) { score += 10; continue; } if (u > 0) { score += 10; c.globalAlpha = A0 * (1 - u); c.fillStyle = HOT; box(c, x - 6 * u, y - 5 * u, B.bw + 12 * u, B.bh + 10 * u, 10); c.fill(); c.globalAlpha = A0; continue; }
      c.fillStyle = ['#f3f2ed', '#d9d7d1', '#bebcb6', '#a19f9a', '#86847f', '#6f6d69'][row]; box(c, x, y, B.bw, B.bh, 10); c.fill(); }
    for (let k = 3; k >= 1; k--) { const j = Math.max(0, i - k * 18 * 3); c.globalAlpha = A0 * (0.28 - k * 0.07); dot(c, FX + B.fr[j], FY + B.fr[j + 1], B.R - k * 2, HOT); } c.globalAlpha = A0;
    dot(c, FX + bx, FY + by, B.R, HOT); c.fillStyle = PALE; box(c, FX + pxr - B.PW / 2, FY + B.PY, B.PW, 22, 11); c.fill();
  } else if (kind === 'rings') {
    const G = RNG, cx = FX + FW / 2, cy = FY + FH / 2; let at = 0, hopK = 0; for (let k = 0; k < G.hops.length; k++) { const u = (g - G.hops[k]) / 0.24; if (u >= 1) at = k + 1; else if (u > 0) { at = k; hopK = u; } }
    score = Math.min(at, 4) * 50;
    G.R.forEach((r, k) => { const n = Math.round((Math.PI * 2 * r) / 27), turn = G.P[k] + G.W[k] * g, passed = g - G.hops[k], flash = k < 4 && passed > 0 && passed < 0.5 ? 1 - passed / 0.5 : 0;
      c.fillStyle = flash > 0 ? mixc(['#6f6d69', '#86847f', '#a9a7a2', '#c9c7c1', '#f3f2ed'][k], HOT, flash) : ['#6f6d69', '#86847f', '#a9a7a2', '#c9c7c1', '#f3f2ed'][k]; c.beginPath();
      for (let j = 0; j < n; j++) { const a = turn + (j / n) * Math.PI * 2, off = Math.atan2(Math.sin(a - turn), Math.cos(a - turn)); if (Math.abs(off) < 0.2 + 22 / r) continue; c.moveTo(cx + Math.cos(a) * r + 5.2, cy + Math.sin(a) * r); c.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5.2, 0, 7); } c.fill(); });
    // the middle, where the dot is going
    c.strokeStyle = HOT; c.lineWidth = 3; c.globalAlpha = A0 * (0.5 + 0.3 * Math.sin(g * 5)); c.beginPath(); c.arc(cx, cy, 22 + 3 * Math.sin(g * 5), 0, 7); c.stroke(); c.globalAlpha = A0;
    // the dot: it waits at the top, between two rings, and hops inward (the last hop ends on the ring)
    { const from = G.rest[Math.min(4, at)], to = at >= 4 ? G.R[4] + 14 : G.rest[at + 1], e = hopK * hopK * (3 - 2 * hopK), r = at >= 5 ? G.R[4] + 14 : lerp(from, to, e), y = cy - r;
      for (let k = 3; k >= 1; k--) { const rr = lerp(from, to, Math.max(0, e - k * 0.14)); if (hopK > 0) { c.globalAlpha = A0 * (0.3 - k * 0.07); dot(c, cx, cy - rr, 15 - k * 2.5, HOT); } } c.globalAlpha = A0; dot(c, cx, y, 15 + (hopK > 0 ? 2 * Math.sin(hopK * Math.PI) : Math.sin(g * 6)), HOT); }
  } else {
    // the snake as the system would show it: the field is a matrix of fine dots, and whatever is there is dots of it lit (two by two for a square of the
    // field): the line in the light ink, its head and the dot it is after in the accent. It goes on evenly: a square's dots come up as the head
    // enters it and go down as the end leaves it.
    const S = SNK, P = 30, s = Math.min(S.path.length - 1, g * S.speed), eaten = S.eat.filter((e) => e <= s).length, len = 4 + eaten, on = new Map(); score = eaten * 10;
    for (let i = Math.max(0, Math.floor(s - len) - 1); i <= Math.min(S.path.length - 1, Math.ceil(s)); i++) { const b = clamp(s - i + 1) * clamp(i - (s - len)); if (b > 0) on.set(S.path[i][1] * 11 + S.path[i][0], [b, s - i < 1.2 ? 1 : 0]); }
    const food = S.foods[eaten], fk = food ? food[1] * 11 + food[0] : -1, born = eaten ? clamp((s - S.eat[eaten - 1]) / 1.6) : 1;
    for (let gy = 0; gy < 34; gy++) for (let gx = 0; gx < 22; gx++) { const id = (gy >> 1) * 11 + (gx >> 1), x = FX + (gx + 0.5) * P, y = FY + (gy + 0.5) * P, v = on.get(id);
      if (v) dot(c, x, y, 4 + 7.5 * v[0], v[1] ? HOT : mixc('#3a3936', '#f3f2ed', v[0])); else if (id === fk) dot(c, x, y, 4 + 6 * born * (0.75 + 0.25 * Math.sin(g * 8)), HOT); else dot(c, x, y, 3.2, '#262624'); }
    S.foods.forEach((f, k) => { const u = (s - S.eat[k]) / 2.2; if (u > 0 && u < 1) { c.globalAlpha = A0 * (1 - u); c.strokeStyle = HOT; c.lineWidth = 3; c.beginPath(); c.arc(FX + (f[0] + 0.5) * 60, FY + (f[1] + 0.5) * 60, 26 + 30 * OUT(u), 0, 7); c.stroke(); c.globalAlpha = A0; } });
  }
  c.restore(); c.globalAlpha = 1;
  if (over > 0 && over < 0.18 && kind !== 'raid') { c.globalAlpha = 0.2 * (1 - over / 0.18); c.fillStyle = '#fff'; c.fillRect(FX, FY, FW, FH); c.globalAlpha = 1; }   // the moment it is lost: a short flash
  font(c, 24, 400, MONO); c.fillStyle = GS; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillText('score', 44, 150); c.textAlign = 'right'; c.fillText('best', 676, 150); c.textAlign = 'left';
  font(c, 58, 400, MONO); c.fillStyle = GI; c.fillText(String(score).padStart(4, '0'), 42, 220); c.textAlign = 'right'; c.fillStyle = GS; c.fillText('2480', 678, 220); c.textAlign = 'center'; font(c, 30, 300); c.fillStyle = NTEXT2; c.fillText(APP.toLowerCase(), 360, 214); c.textAlign = 'left';
  // under the field: the lives, the level
  for (let i = 0; i < 3; i++) dot(c, 60 + i * 44, 1484, 14, i < (over > 0 ? 1 : 2) ? (STUDIO ? '#0f0f0f' : HOT) : (STUDIO ? '#e2e2e2' : '#3a3a3a'));
  font(c, 24, 400, MONO); c.fillStyle = GS; c.textAlign = 'right'; c.fillText('level 1', 676, 1493); c.textAlign = 'left';
}

// Home after the app was made: the new tile at the top, everything else a row lower
function home2(c, k, t, base, liquid, held = 0, under = null, osDone = 0) {
  c.fillStyle = dk('G'); c.fillRect(0, 0, W, H); const shift = 176 * smooth(k);
  if (ok(base)) { c.drawImage(base, 0, 0, 720, 80, 0, 0, 720, 80); c.drawImage(base, 0, 80, 720, 1340, 0, 80 + shift, 720, 1340); c.drawImage(base, 0, 1420, 720, 180, 0, 1420, 720, 180); }
  // the liquid at the side key is the edge's, not Home's: Home's tiles move down under it and it stays where it is
  // (the picture's own, which would go down with the tiles, is painted out; the same one is drawn in its place)
  if (liquid) { c.fillStyle = dk('G'); c.fillRect(697, 80, 23, 1340); c.scale(2, 2); bump(c, { out: 10.4, half: 24, shoulder: 27, cy: 298 }); c.scale(0.5, 0.5); c.fillStyle = '#000'; c.fill(); for (let i = -1; i <= 1; i++) dot(c, 2 * (360 - 10.4 * 0.56), 2 * (298 + i * 7), 2.7, STUDIO ? '#ffffff' : HOT); }
  if (under) under();   // (the app on its way into the tile is drawn here: over Home, under its own tile)
  const a = smooth((k - 0.62) / 0.34); if (a <= 0) return; const sc = (1 + 0.018 * Math.sin(Math.PI * clamp((t - T.close - 0.86) / 0.55))) * (1 - 0.045 * held), glow = clamp(1 - (t - T.close - 1.0) / 2.6); c.save(); c.translate(360, 162); c.scale(sc, sc); c.translate(-360, -162); c.globalAlpha = clamp(a * 1.6);
  if (STUDIO) { c.fillStyle = '#f0f0f0'; box(c, 24, 80, 672, 164, 38); c.fill();
    font(c, 34); c.fillStyle = '#0f0f0f'; c.textBaseline = 'alphabetic'; c.fillText(APP, 56, 134); drawIcon(c, APP, DOTS_ROWS, 'rough', 0, 54, 152, 72, '#0f0f0f', false); if (osDone < 0.99) { font(c, 24); c.fillStyle = `rgba(15,15,15,${(0.56 * (1 - osDone)).toFixed(3)})`; c.textAlign = 'right'; c.fillText('new', 636, 130); c.textAlign = 'left'; } c.restore(); return; }
  c.fillStyle = MINE ? HOT : dk('BOX'); box(c, 24, 80, 672, 164, 12); c.fill(); if (glow > 0 || held > 0) { c.globalAlpha = clamp(a * 1.6) * Math.max(0.5 * smooth(glow), 0.4 * held); c.fillStyle = dk('FILL'); box(c, 24, 80, 672, 164, 12); c.fill(); c.globalAlpha = clamp(a * 1.6); } font(c, 34); c.fillStyle = MINE ? NIGHT : dk('INK2'); c.textBaseline = 'alphabetic'; c.fillText(APP, 56, 134); icon(c, APP, 56, 164, 11, MINE ? NIGHT : dk('INK2'));
  dot(c, 656, 122, 9 + 2 * Math.sin(t * 4), MINE ? NIGHT : HOT); font(c, 24); c.fillStyle = MINE ? NIGHT : dk('INK3'); c.textAlign = 'right'; c.fillText('new', 636, 130); c.textAlign = 'left'; c.restore();
  for (const d of [0]) { const r = clamp((t - T.close - 0.8 - d) / 1.0); if (r > 0 && r < 1) { c.globalAlpha = (1 - r) * 0.85; c.strokeStyle = HOT; c.lineWidth = 5; box(c, 24 - OUT(r) * 22, 80 - OUT(r) * 22, 672 + OUT(r) * 44, 164 + OUT(r) * 44, 12 + OUT(r) * 22); c.stroke(); c.globalAlpha = 1; } }
}

// (round 76) Home, drawn here instead of taken from its picture whenever the pictures are not the dots: the same tiles in the same places, each with
// its picture in the look's way of drawing, playing as on the phone (once through, then three seconds of rest; one tile after the other). So every
// picture on the handset is in blocks, and moves. (The owner: "I want blocks as icons but I want all to work, all animations, all icons".)
const HOMEAPPS = [['Music', 'music'], ['Recorder', 'recorder'], ['Calculator', 'calculator'], ['Compass', 'compass'], ['Notes', 'notes'], ['Maps', 'maps'], ['Arcade', 'chess'], ['Health', 'health'], ['Icons', 'pixels'], ['Store', 'store'], ['Settings', 'settings'], ['Community', 'globe'], ['Browser', 'browser']];
const HOMEAT = [[24, 80, 672, 331], [24, 420, 332, 331], [364, 420, 332, 331], ...[760, 930, 1100, 1270, 1440].flatMap((y) => [[24, y, 332, 160], [364, y, 332, 160]])], HOMECV = {}, WIFI = ['#########', '.#######.', '..#####..', '...###...', '....#....'];
// (round 123) the missions screen of the team's page (/screens/missions-feed.png, a picture of Violet OS in its light look): drawn in the screen's
// own dark colours, the title and the status line kept, the lists under them scrolled (S.mission: how far, in the picture's points), and
// below its end two more rows of the security missions, as the team's page has them
let MFEED = null, MFEEDCV = null, MFEEDKEY = '', MFEEDPILL = 'rgb(44,44,46)', MFEED_WARMING = '';
const MFEED_MORE = [['File Safety', 'Boss · File Access', '+480 pt'], ['App Sandbox', 'Medium · App Permissions', '+300 pt']];
function buildFeedLUT() {
  const hex = (n) => { const h = dk(n); return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
  const G0 = hex('G'), B0 = hex('BOX'), I0 = hex('INK'), I2 = hex('INK2');
  const A = [[0, I0], [30, I0], [94, I2], [221, G0], [242, B0], [255, [B0[0] + 8, B0[1] + 8, B0[2] + 8]]];
  const lutR = new Uint8Array(256), lutG = new Uint8Array(256), lutB = new Uint8Array(256);
  for (let l = 0; l < 256; l++) {
    let q = A[A.length - 1][1];
    for (let k = 1; k < A.length; k++) {
      if (l <= A[k][0]) {
        const u = (l - A[k - 1][0]) / (A[k][0] - A[k - 1][0]);
        q = [A[k - 1][1][0] + (A[k][1][0] - A[k - 1][1][0]) * u, A[k - 1][1][1] + (A[k][1][1] - A[k - 1][1][1]) * u, A[k - 1][1][2] + (A[k][1][2] - A[k - 1][1][2]) * u];
        break;
      }
    }
    lutR[l] = Math.max(0, Math.min(255, Math.round(q[0])));
    lutG[l] = Math.max(0, Math.min(255, Math.round(q[1])));
    lutB[l] = Math.max(0, Math.min(255, Math.round(q[2])));
  }
  return [lutR, lutG, lutB];
}
function feedMapper() {
  const [lutR, lutG, lutB] = buildFeedLUT();
  return (p, i0, i1) => {
    for (let i = i0; i < i1; i += 4) {
      const r = p[i], g = p[i + 1], b = p[i + 2];
      const l = (77 * r + 151 * g + 28 * b) >> 8;
      const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
      const ch = mx - mn;
      if (ch === 0) {
        p[i] = lutR[l]; p[i + 1] = lutG[l]; p[i + 2] = lutB[l];
      } else {
        const k = ch >= 60 ? 1 : ch / 60;
        const rr = lutR[l] + (r - l) * k, gg = lutG[l] + (g - l) * k, bb = lutB[l] + (b - l) * k;
        p[i] = rr < 0 ? 0 : rr > 255 ? 255 : rr;
        p[i + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg;
        p[i + 2] = bb < 0 ? 0 : bb > 255 ? 255 : bb;
      }
    }
  };
}
function cachePillColor(d) {
  const idx = (736 * W + 512) * 4;
  if (idx + 2 < d.length) MFEEDPILL = `rgb(${d[idx]},${d[idx + 1]},${d[idx + 2]})`;
}
function feedDark() {
  if (!MFEED) { MFEED = Object.assign(new Image(), { decoding: 'async', src: '/screens/missions-feed.png' }); MFEED.addEventListener('load', () => { warmFeed(); }, { once: true }); }
  if (!ok(MFEED)) return null;
  const key = TONE.join();
  if (MFEEDCV && MFEEDKEY === key) return MFEEDCV;
  warmFeed();
  return null;
}

// (round 146) the same recolouring, in pieces: feedMapper() gives a function that recolours the picture's points from i0 to i1, and warmFeed()
// does the whole picture in small chunks (with a Safari fallback where requestIdleCallback is unavailable)
export function warmFeed() {
  if (STUDIO) return;
  if (!MFEED) MFEED = Object.assign(new Image(), { decoding: 'async', src: '/screens/missions-feed.png' });
  const k0 = TONE.join();
  if ((MFEEDCV && MFEEDKEY === k0) || MFEED_WARMING === k0) return;
  MFEED_WARMING = k0;
  let cv = null, x = null, d = null, run = null, i = 0, key = '';
  const step = (dl) => {
    if (STUDIO) { MFEED_WARMING = ''; return; }
    const k = TONE.join();
    if (MFEEDCV && MFEEDKEY === k) { MFEED_WARMING = ''; return; }
    if (!ok(MFEED)) { MFEED_WARMING = ''; return; }
    if (!cv || key !== k) {
      key = k; cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(MFEED, 0, 0, W, H);
      d = x.getImageData(0, 0, W, H); run = feedMapper(); i = 0; scheduleSlice(step); return;
    }
    const n = d.data.length, start = performance.now();
    while (i < n) {
      const j = Math.min(n, i + 4 * W * 32);
      run(d.data, i, j); i = j;
      if (performance.now() - start > 3 || (dl && dl.timeRemaining() < 2)) break;
    }
    if (i < n) { scheduleSlice(step); return; }
    cachePillColor(d.data);
    x.putImageData(d, 0, 0); MFEEDCV = cv; MFEEDKEY = key; MFEED_WARMING = ''; bumpAsset();
  };
  const go = () => {
    if (MFEED.decode) MFEED.decode().catch(() => {}).finally(() => scheduleSlice(step));
    else scheduleSlice(step);
  };
  if (ok(MFEED)) go();
  else MFEED.addEventListener('load', go, { once: true });
}
// (round 191) Studio's Missions (Faceplate studio-missions-icon): its name small at the top, your points large and thin under it, then the
// kinds, each two rows: the mission's picture at the left, its name and size, the points large at the right; Missions · Leaderboard · Built at the foot.
// The lists stand where the page's frames look for them (one.js MLIST in Studio: Apps 470–876, OS 900–1306, Security 1330–1736, in the picture's points),
// so each is whole between the status line and the switch at the scroll its stage gives (0, 180, 390).
const SMISS = [['Apps', 470, [['Focus Timer', 'Medium', 220, 'timer'], ['Converter', 'Small', 120, 'converter']]], ['OS', 900, [['Keyboard', 'Small', 140, 'keyboard'], ['Battery Monitor', 'Medium', 250, 'battery']]], ['Security', 1330, [['File Safety', 'Boss', 480, 'files'], ['App Sandbox', 'Medium', 300, 'sandbox']]]];
export const STUDIO_BAR = 1440;
// the large figure at the head of Missions and the leaderboard, as the OS sets it: the number in the thin rounded face, pt in grey, a line under it
function pointsHead(c, dy, v, line) { c.fillStyle = '#ffffff'; c.fillRect(0, 236 + dy, W, 220); font(c, 128, 300, SROUND); c.textBaseline = 'alphabetic'; const n = v.toLocaleString('en-US'), nw = c.measureText(n).width, pw = c.measureText('pt').width, x0 = 360 - (nw + 14 + pw) / 2;
  c.textAlign = 'left'; c.fillStyle = '#000000'; c.fillText(n, x0, 362 + dy); c.fillStyle = '#8e8e8e'; c.fillText('pt', x0 + nw + 14, 362 + dy); font(c, 28, 400, SFONT); c.textAlign = 'center'; c.fillStyle = '#7a7a7a'; c.fillText(line, 360, 422 + dy); c.textAlign = 'left'; }
// (round 238, the owner: "the Missions / Leaderboard / Built switcher needs to be slightly more down so it has equal padding left, right and
// bottom") the switch as the OS has it now (Faceplate os/apps/missions.js .ms-seg: 56 high, 12 in from the sides and the foot, 4 inside,
// corner 23, its white thumb corner 19), drawn over the older picture's foot
function osSeg(c, on) { const y = H - 24 - 112, x = 24, w = 672, cw = (w - 16) / 3; c.fillStyle = '#ffffff'; c.fillRect(0, H - 168, W, 168);
  c.fillStyle = '#f0f0f0'; box(c, x, y, w, 112, 46); c.fill(); c.fillStyle = '#ffffff'; box(c, x + 8 + on * cw, y + 8, cw, 96, 38); c.fill();
  font(c, 30, 400, SFONT); c.textAlign = 'center'; c.textBaseline = 'middle'; ['Missions', 'Leaderboard', 'Built'].forEach((n, k) => { c.fillStyle = k === on ? '#000000' : 'rgba(0, 0, 0, 0.56)'; c.fillText(n, x + 8 + cw * (k + 0.5), y + 57); });
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#b5b5b5'; box(c, 312, H - 14, 96, 6, 3); c.fill(); }
function missionsStudio(c, scroll) {
  { const im = osPic('missions'); if (ok(im)) { const PH = im.naturalHeight * (W / im.naturalWidth), bar = PH - 168, top = 72, foot = H - 168;   /* (round 203: the picture is the OS's own at 1240 points: lists, then its switch) */
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.rect(0, top, W, foot - top); c.clip(); c.drawImage(im, 0, top + scroll, W, foot - top, 0, top, W, foot - top);
      { const bim = osPic('board'); const isOs = true;
        c.fillStyle = '#ffffff'; c.fillRect(0, 174 - scroll, W, 380);
        if (isOs) {
          c.fillStyle = '#ffffff'; c.fillRect(0, 72 - scroll, W, 120);
          c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#0f0f0f';
          c.font = '300 68px "Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif';
          if ('letterSpacing' in c) c.letterSpacing = '-2.4px';
          c.fillText('Missions', 34, 147 - scroll); c.restore();
          c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#8e8e93'; font(c, 27, 400, SFONT); c.fillText('Leaderboard', 76, 224 - scroll);
          BROWS.slice(0, 3).forEach(([nm, v, face], idx) => { const y = 244 - scroll + idx * 104, h = 96; c.save(); box(c, 24, y, 672, h, 28); c.clip(); c.fillStyle = '#f0f0f0'; c.fillRect(24, y, 672, h);
            if (ok(bim) && face != null) { c.save(); c.beginPath(); c.arc(632, y + h / 2, 30, 0, Math.PI * 2); c.clip(); c.drawImage(bim, 554, 544 + face * 180 + 40, 92, 92, 602, y + h / 2 - 30, 60, 60); c.restore(); }
            c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000000'; font(c, 38, 300, SFONT); c.fillText(String(idx + 1), 82, y + h / 2 + 2);
            c.textAlign = 'left'; c.textBaseline = 'alphabetic'; font(c, 22, 400, SFONT); c.fillText('@' + nm, 150, y + 38); font(c, 32, 300, SFONT); const vs = v.toLocaleString('en-US'); c.fillText(vs, 150, y + 74); c.fillText('pt', 150 + c.measureText(vs).width + 7, y + 74); c.restore(); });
          c.fillStyle = '#ffffff'; c.fillRect(0, 556 - scroll, W, PH - 556);
          const osSecs = [[560, 594, 638], [1068, 1040, 1084], [1576, 1480, 1524]];
          for (const [y0, hy, cy] of osSecs) {
            c.drawImage(im, 0, y0, W, 62, 0, hy - scroll, W, 62);
            c.drawImage(im, 0, y0 + 62, W, 370, 0, cy - scroll, W, 370);
            for (const mid of [100, 280]) {
              const my = cy - scroll + mid;
              c.fillStyle = '#f0f0f0';
              c.fillRect(540, my - 46, 130, 92);
              c.fillStyle = '#ff6200';
              box(c, 542, my - 28, 120, 56, 28);
              c.fill();
              c.fillStyle = '#ffffff';
              c.font = '500 24px "Geist Mono Variable", "Geist Mono", ui-monospace, monospace';
              c.textAlign = 'center';
              c.textBaseline = 'middle';
              c.fillText('Build', 602, my + 1);
            }
          }
          c.textAlign = 'left';
          c.textBaseline = 'alphabetic';
        } else {
          c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#7a7a7a'; font(c, 27, 400, SFONT); c.fillText('Leaderboard', 48, 200 - scroll);
          BROWS.slice(0, 3).forEach(([nm, v, face], idx) => { const y = 216 - scroll + idx * 104, h = 96; c.save(); box(c, 24, y, 672, h, 28); c.clip(); c.fillStyle = '#f0f0f0'; c.fillRect(24, y, 672, h);
            if (ok(bim) && face != null) { c.save(); c.beginPath(); c.arc(632, y + h / 2, 30, 0, Math.PI * 2); c.clip(); c.drawImage(bim, 554, 544 + face * 180 + 40, 92, 92, 602, y + h / 2 - 30, 60, 60); c.restore(); }
            c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000000'; font(c, 38, 300, SFONT); c.fillText(String(idx + 1), 82, y + h / 2 + 2);
            c.textAlign = 'left'; c.textBaseline = 'alphabetic'; font(c, 22, 400, SFONT); c.fillText('@' + nm, 150, y + 38); font(c, 32, 300, SFONT); const vs = v.toLocaleString('en-US'); c.fillText(vs, 150, y + 74); c.fillText('pt', 150 + c.measureText(vs).width + 7, y + 74); c.restore(); });
          c.fillStyle = '#ffffff'; c.fillRect(0, 524 - scroll, W, PH - 524);
          for (const y0 of [560, 1068, 1576]) {
            c.drawImage(im, 0, y0, W, 62, 0, y0 - 20 - scroll, W, 62);
            c.drawImage(im, 0, y0 + 62, W, 380, 0, y0 + 26 - scroll, W, 380);
          }
        } }
      c.restore();
      c.drawImage(im, 0, 0, W, top, 0, 0, W, top); c.drawImage(im, 0, bar, W, PH - bar, 0, foot, W, H - foot); osSeg(c, 0); return true; } }
  const ground = dk('G'), tile = dk('BOX'), soft = dk('INK2'), ink = dk('INK'), top = 72; c.fillStyle = ground; c.fillRect(0, 0, W, H);
  c.save(); c.beginPath(); c.rect(0, top, W, STUDIO_BAR - top); c.clip(); c.translate(0, -scroll); c.textBaseline = 'alphabetic';
  c.textAlign = 'center'; c.fillStyle = ink; font(c, 30); c.fillText('Missions', 360, 150);
  font(c, 150, 300, SROUND); const n = '630', nw = c.measureText(n).width, pw = c.measureText('pt').width; c.textAlign = 'left'; c.fillText(n, 360 - (nw + pw) / 2, 352); c.fillStyle = soft; c.fillText('pt', 360 - (nw + pw) / 2 + nw, 352);   /* (round 202: the figure and its unit one size, the unit soft, as the OS sets it now) */
  c.textAlign = 'center'; font(c, 26); c.fillText('your points, 351 more to pass @kalto-n', 360, 410);
  for (const [kind, y0, rows] of SMISS) { c.textAlign = 'left'; c.fillStyle = soft; font(c, 27); c.fillText(kind, 48, y0 + 40); c.textAlign = 'right'; c.fillStyle = ink; c.fillText('See all', 672, y0 + 40); c.textAlign = 'left';
    rows.forEach(([name, size, pts, pic], j) => { const y = y0 + 70 + j * 168; c.fillStyle = tile; box(c, 24, y, 672, 162, 46); c.fill();   /* (round 202: the name, then the points and the size under it; the picture at the right) */
      c.fillStyle = ink; font(c, 29); c.fillText(name, 64, y + 72); c.fillStyle = soft; font(c, 26); c.fillText(`+${pts} pt · ${size}`, 64, y + 112); drawGlyph(c, pic, 616, y + 59, 44, ink); }); }
  c.restore(); studioBar(c, ground, ink, soft);
  // the switch at the foot: one tile, the place you are on a step lighter (the ground's colour) inside it
  c.fillStyle = ground; c.fillRect(0, STUDIO_BAR, W, H - STUDIO_BAR); c.fillStyle = tile; box(c, 24, 1460, 672, 100, 50); c.fill(); c.fillStyle = ground; box(c, 32, 1468, 216, 84, 42); c.fill();
  font(c, 27); c.textAlign = 'center'; c.textBaseline = 'middle'; [['Missions', 140, ink], ['Leaderboard', 360, soft], ['Built', 580, soft]].forEach(([w, x, col]) => { c.fillStyle = col; c.fillText(w, x, 1511); }); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  return true; }
function missionsScreen(c, scroll) { if (STUDIO) return missionsStudio(c, scroll); const cv = feedDark(); if (!cv) return false; const top = 184, bot = 1572;
  c.drawImage(cv, 0, 0, W, top, 0, 0, W, top); if (ok(P.store)) c.drawImage(P.store, 0, 0, W, 72, 0, 0, W, 72);   /* (the status line of the page's own screens) */
  c.save(); c.beginPath(); c.rect(0, top, W, bot - top); c.clip(); c.fillStyle = dk('G'); c.fillRect(0, top, W, bot - top); c.translate(0, -scroll); c.drawImage(cv, 0, top, W, bot - top, 0, top, W, bot - top);
  // the rows past the picture's end, drawn as its rows are (a card, a name, a line, the points in a pill)
  MFEED_MORE.forEach(([a, b2, pt], k) => { const y = 1568 + k * 190; c.fillStyle = dk('BOX'); box(c, 24, y, 672, 178, 22); c.fill(); c.fillStyle = dk('INK'); font(c, 40); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(a, 48, y + 82);
    c.fillStyle = dk('INK2'); font(c, 29); c.fillText(b2, 48, y + 128); c.fillStyle = MFEEDPILL; box(c, 502, y + 66, 126, 48, 24); c.fill(); c.fillStyle = dk('INK'); font(c, 29); c.textAlign = 'center'; c.fillText(pt, 565, y + 100); c.textAlign = 'left'; });
  c.restore(); c.drawImage(cv, 0, bot, W, H - bot, 0, bot, W, H - bot); return true; }
let BOARDKEY = true; export function setBoardKey(v) { if (BOARDKEY !== !!v) { BOARDKEY = !!v; bumpAsset(); } }
let EDGEWAY = 'liquid'; export function setEdgeWay(v) { const nv = v === 'dots' ? 'dots' : 'liquid'; if (EDGEWAY !== nv) { EDGEWAY = nv; bumpAsset(); } }
let THEMED = false, HOMEDARK = false; export function setThemed(v) { if (THEMED !== !!v) { THEMED = !!v; bumpAsset(); } } export function setHomeDark(v) { if (HOMEDARK !== !!v) { HOMEDARK = !!v; bumpAsset(); } }
// (round 191) Studio's Home, as the OS sets it (Faceplate handoff/screens/studio-home.json, its logical points doubled): Missions first and wide,
// two square tiles, then the small ones in pairs; the name at the top left in the soft ink, the picture in one line under it or at the right
const SHOME = [['Missions', 'missions', 24, 80, 672, 333, 1], ['Music', 'music', 24, 419, 333, 333, 1], ['Recorder', 'recorder', 363, 419, 333, 333, 1], ...[['Compass', 'compass'], ['Calculator', 'calculator'], ['Notes', 'notes'], ['Arcade', 'arcade'], ['Health', 'health'], ['Store', 'store'], ['Settings', 'settings'], ['Browser', 'browser'], ['Camera', 'camera'], ['Messages', 'messages']].map(([a, b], i) => [a, b, i % 2 ? 363 : 24, 758 + Math.floor(i / 2) * 169.5, 333, 163.5, 0])];   /* (round 202: the apps of the OS's Home as it is now, Faceplate owner-home) */
function studioBar(c, ground, ink, soft) { font(c, 28); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = ink; c.fillText('8:51', 48, 44); drawRows(c, WIFI, 572, 22, 22, 'bold');
  c.fillStyle = soft; box(c, 620, 20, 48, 24, 12); c.fill(); c.fillStyle = ground; font(c, 19, 600); c.textAlign = 'center'; c.fillText('91', 644, 39); c.textAlign = 'left'; }
// (round 206, the owner: Home's icons "should also animate") each of the OS's marker icons plays its own film, then rests, one after another
function homeFilms(c) { const now = performance.now() / 1000;
  SHOME.forEach(([, pic, x, y, w, h, big], i) => { if (pic === 'missions') return; const s = big ? 96 : 64;   /* (Missions keeps the picture's flag: the set's film for it is another drawing) */ drawArtOver(c, pic, 'rough', now + i * 0.41, big ? x + 48 : x + w - 48 - 64, big ? y + h - 64 - 96 : y + h / 2 - 32, s, '#333333', '#f0f0f0', 12, !still); }); }
function studioHome(name) {
  const cv = HOMECV['s' + name] || (HOMECV['s' + name] = Object.assign(document.createElement('canvas'), { width: W, height: H })), c = cv.getContext('2d');
  { const im = osPic('home'); if (ok(im)) { c.globalAlpha = 1; c.drawImage(im, 0, 0, W, H); homeFilms(c); if (name === 'side') { c.save(); c.scale(2, 2); bump(c, { out: 10.4, half: 24, shoulder: 27, cy: 298 }); c.restore(); c.fillStyle = '#000'; c.fill(); } return cv; } }   /* (round 203: the owner's Home, as the OS draws it) */
  const ground = dk('G'), tile = dk('BOX'), soft = dk('INK2'), ink = dk('INK'); c.globalAlpha = 1; c.fillStyle = ground; c.fillRect(0, 0, W, H); studioBar(c, ground, ink, soft);
  for (const [label, pic, x, y, w, h, big] of SHOME) { c.fillStyle = tile; box(c, x, y, w, h, 38); c.fill(); c.fillStyle = soft; c.textBaseline = 'alphabetic';
    if (big) { font(c, pic === 'missions' ? 34 : 28); c.fillText(label, x + 48, y + (pic === 'missions' ? 83 : 77)); drawGlyph(c, pic, x + 48, y + h - 64 - 96, 96, soft); }
    else { font(c, 28); c.textBaseline = 'middle'; c.fillText(label, x + 48, y + h / 2 + 2); c.textBaseline = 'alphabetic'; drawGlyph(c, pic, x + w - 48 - 64, y + h / 2 - 32, 64, soft); } }
  if (name === 'side') { c.save(); c.scale(2, 2); bump(c, { out: 10.4, half: 24, shoulder: 27, cy: 298 }); c.restore(); c.fillStyle = '#000'; c.fill(); for (let i = -1; i <= 1; i++) dot(c, 2 * (360 - 10.4 * 0.56), 2 * (298 + i * 7), 2.7, STUDIO ? '#ffffff' : HOT); }
  return cv;
}
function drawnHome(name) {
  if (STUDIO) return studioHome(name);
  const st = iconStyle(); if (st === 'dots' && !THEMED) return null;
  const dark = name === 'dark' || THEMED || HOMEDARK, cv = HOMECV[name] || (HOMECV[name] = Object.assign(document.createElement('canvas'), { width: W, height: H })), c = cv.getContext('2d'), now = performance.now() / 1000;
  const ground = dark ? dk('G') : G, tile = dark ? dk('BOX') : CARD, ink = dark ? dk('INK2') : INK2, strong = dark ? dk('INK') : INK;
  c.globalAlpha = 1; c.fillStyle = ground; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  font(c, 25, 500); c.fillStyle = strong; c.fillText('3:20', 48, 41); drawRows(c, WIFI, 574, 22, 20, 'bold');   // the bar at the head: the time, the signal, the battery as a plate with its figure
  box(c, 620, 20, 48, 24, 6); c.fill(); c.fillStyle = ground; font(c, 19, 600, MONO); c.textAlign = 'center'; c.fillText('91', 644, 39); c.textAlign = 'left';
  HOMEAPPS.forEach(([label, pic], i) => { const [x, y, w, h] = HOMEAT[i], f = frames(pic), n = f ? f.length : 1, per = n / fps(pic), local = (now + i * 0.41) % (per + 3), fi = !still && moves(st) && local < per ? Math.floor(local * fps(pic)) : 0;
    c.fillStyle = tile; box(c, x, y, w, h, 12); c.fill(); c.fillStyle = ink; font(c, 38);
    const art = artSet(), artName = pic === 'globe' ? 'community' : pic === 'chess' ? 'arcade' : pic;   /* (round 181: the OS's own films where the set has one) */
    if (h > 200) { c.fillText(label, x + 32, y + 68); if (!(art && drawArt(c, artName, art, now + i * 0.41, x + 32, y + h - 32 - 96, 96, ink, !still))) drawRows(c, frame(pic, fi, st), x + 32, y + h - 32 - 96, 96, st); }
    else { c.textBaseline = 'middle'; c.fillText(label, x + 32, y + h / 2 + 2); c.textBaseline = 'alphabetic'; if (!(art && drawArt(c, artName, art, now + i * 0.41, x + w - 32 - 64, y + h / 2 - 32, 64, ink, !still))) drawRows(c, frame(pic, fi, st), x + w - 32 - 64, y + h / 2 - 32, 64, st); } });
  if (name === 'side') { c.save(); c.scale(2, 2); bump(c, { out: 10.4, half: 24, shoulder: 27, cy: 298 }); c.restore(); c.fillStyle = '#000'; c.fill(); for (let i = -1; i <= 1; i++) dot(c, 2 * (360 - 10.4 * 0.56), 2 * (298 + i * 7), 2.7, STUDIO ? '#ffffff' : HOT); }   // the liquid at the side key, as in the picture
  return cv;
}

// Home as the run begins. With the side key: as it is, the liquid at its edge answering the presses. With the talk key:
// its tiles come one after another, then the key like a drop; pressed, it listens.
const TILES = [[24, 80, 672, 331], [24, 420, 332, 331], [364, 420, 332, 331], ...[760, 930, 1100, 1270].flatMap((y) => [[24, y, 332, 160], [364, y, 332, 160]])];
function home(c, t, start) {
  if (start !== 'talk') { img(c, P.side); return; }
  c.fillStyle = G; c.fillRect(0, 0, W, H); if (!ok(P.talk)) return;
  c.globalAlpha = OUT(t / 0.5); c.drawImage(P.talk, 0, 0, 720, 78, 0, 0, 720, 78);
  TILES.forEach(([x, y, w, h], i) => { const a = OUT((t - TALK.tiles - i * 0.06) / 0.62); if (a <= 0) return; c.globalAlpha = Math.min(1, a * 1.4); c.drawImage(P.talk, x - 4, y - 4, w + 8, h + 8, x - 4, y - 4 + (1 - a) * 46, w + 8, h + 8); });
  // the key: it comes like a drop set down (a spring that goes a little too far), from the middle of its place
  const k = spring((t - TALK.key) / 0.9, 0.3); if (k > 0) { const kw = 672 * (0.24 + 0.76 * Math.min(1.04, k)), kh = 128 * (0.5 + 0.5 * Math.min(1.06, k)), kx = 360 - kw / 2, ky = 1496 - kh / 2, on = t >= TALK.press, im = on && ok(P.talkL) ? P.talkL : P.talk;
    c.save(); c.globalAlpha = clamp(k * 2.2); box(c, kx, ky, kw, kh, Math.min(14, kh / 2)); c.clip(); c.fillStyle = HOT; c.fillRect(kx, ky, kw, kh); c.globalAlpha = clamp((k - 0.55) * 3); c.drawImage(im, 24, 1432, 672, 128, 24, 1432, 672, 128);
    const down = Math.sin(clamp((t - TALK.press) / 0.3) * Math.PI); if (down > 0) { c.globalAlpha = 0.16 * down; c.fillStyle = '#000'; c.fillRect(kx, ky, kw, kh); } c.restore(); }
  c.globalAlpha = 1;
  const touch = clamp((t - TALK.press + 0.2) / 0.75); if (touch > 0 && touch < 1) { c.globalAlpha = 0.26 * Math.sin(touch * Math.PI); dot(c, 430, 1500, 42, INK); c.globalAlpha = 1; }
}

// The foot of the agent's screen while it listens: no field to write in, one key. At its left the system's word,
// "Listening"; at its right the voice, in the system's own language of dots: a row of columns, each as many dots high as
// that moment was loud (one dot when it was silent, so at rest it is a dotted line), the newest at the right, each push
// moving them one place on, the level eased by 0.35 as the system's voice display does (src/components/voice.js).
// It stands where the wide key of Home stands, so with that start the screen opens out of it.
const WAVE = 22;
function hearing(c, R) {
  c.fillStyle = NIGHT; c.fillRect(0, 1396, W, 204); c.fillStyle = '#373737'; box(c, 24, 1432, 672, 128, 14); c.fill();
  const B = R.bars, y = 1496, pitch = 12, r = 3.5, x0 = 696 - 44 - (WAVE - 1) * pitch;
  font(c, 30); c.fillStyle = NTEXT; c.textBaseline = 'middle'; c.fillText('Listening', 68, y + 2); c.textBaseline = 'alphabetic';
  for (let i = 0; i < WAVE; i++) { const l = B ? B.h[i] || 0 : 0, half = l * 3.4, x = x0 + i * pitch; dot(c, x, y, r, half > 0.2 ? NTEXT : NTEXT2);
    for (let n = 1; n <= 3; n++) { const k = clamp(half - n + 1); if (k > 0.12) { dot(c, x, y - n * pitch, r * k, NTEXT); dot(c, x, y + n * pitch, r * k, NTEXT); } } }
  c.fillStyle = NIGHT;
}

// the agent's screen: listening (the voice shown as the system shows it), then at work
function agentScreen(c, t, R) {
  const go = softer((t - T.said - 0.2) / 1.2), k = softer((t - T.send) / 0.85);
  c.fillStyle = NIGHT; c.fillRect(0, 0, W, H);   // the agent's screen is drawn whole here (nothing of the reference picture is left on it: its heading and suggestions used to show through for a moment as the screen opened)
  if (!STUDIO) hearing(c, R);   // (round 203: Studio has no listening bar; the agent's edge shows that it listens)
  if (k > 0) { c.globalAlpha = k; c.fillRect(0, 124, W, H - 124); c.globalAlpha = 1; }           // … and the whole page to the work
  // the ring: it moves with your voice; when you have spoken it goes up to where the state stands, and a comet runs round it
  const mid = R.talk === 'centre', RX = mid ? 360 : 160, RY = mid ? 610 : 628, RS = mid ? 300 : 250;
  const done = t >= T.built, fin = t - T.built; if (fin < 0.3) R.draw(c, lerp(RX, 74, go), lerp(RY, 200, go), lerp(RS, 96, go), NTEXT, 1 - OUT(fin / 0.3)); if (done) { c.globalAlpha = clamp(fin / 0.14); dot(c, 74, 200, 20 * (0.5 + 0.5 * spring(fin / 0.55, 0.2)), STUDIO ? '#0f0f0f' : HOT);   /* (round 234, the owner: the built check black, not orange) */ c.globalAlpha = 1; tick(c, 74, 200, OUT((fin - 0.14) / 0.36), NIGHT, 1.2); }
  // your words, as they are said: each one comes as it is spoken; then they are the request
  { const ask = R.wish || ASK, words = ask.split(' ').length, n = t >= T.send ? words : R.wish ? Math.min(words, Math.floor(((t - T.say) / (T.said - T.say)) * words + 0.999)) : heard(t), px = lerp(mid ? 62 : 58, 46, go), x = lerp(50, 48, go), y = lerp(mid ? 900 : 872, 330, go); font(c, px, 300, FONT0);   /* (round 223, the owner, showing the earlier agent screen: "I want that font": Space Grotesk, light, as the agent's words were set before Studio) */ c.textBaseline = 'alphabetic'; const all = lines(c, ask, 620); let i = 0;   /* (R.wish, round 94: another request than the run's own, for a mission that is started) */
    all.forEach((l, li) => { let lx = mid ? lerp(360 - c.measureText(l).width / 2, 48, go) : x; for (const w of l.split(' ')) { if (i < n) { const age = t >= T.send ? 1 : clamp(((t - T.say) / (T.said - T.say)) * words - i); c.globalAlpha = OUT(age * 1.5); c.fillStyle = NTEXT; c.fillText(w, lx, y + li * px * 1.16 + (1 - OUT(age * 1.5)) * 14); } lx += c.measureText(w + ' ').width; i++; } }); c.globalAlpha = 1; }
  if (k <= 0) return; c.globalAlpha = k;
  const word = t < T.plan ? 'thinking' : done ? 'built' : 'building', el = Math.min(t, T.built) - T.send, PL = PLAN[R.game] || PLAN.maze, real = R.game === 'raid', LIST = real ? RAIDCODE : CODE, SUM = real ? CUMR : CUM, PH = [['plan', PL[0], T.plan, T.write], ['write', PL[1], T.write, T.wrote], ['build', 'for the phone', T.wrote, T.built1], ['install', 'on Home', T.built1, T.built]];
  const code = (top, high, size, lh) => { const cw = STUDIO ? OUT((t - T.plan) / 0.9) : OUT((t - T.write + 0.25) / 0.5); if (cw <= 0) return; c.globalAlpha = k * cw; const y0 = top + (1 - cw) * 40, PANEL = STUDIO ? '#f0f0f0' : '#1e1e1e'; c.fillStyle = PANEL; box(c, 40, y0, 640, high, STUDIO ? 38 : 14); c.fill(); c.save(); box(c, 40, y0, 640, high, 14); c.clip();
    /* the shooter's file is 530 lines and is written in the same four seconds: its first lines are seen as they are typed, then it runs (the lines paler the faster they go by, so it does not flicker), and it comes to rest on its last lines */
    const wu = clamp((t - T.write) / (T.wrote - T.write)), glide = 1 - (1 - wu ** 1.4) ** 3.4, fast = real ? clamp(9 * wu * (1 - wu) ** 2.2) * 0.8 : 0, pos = (real ? 0.08 * wu + 0.92 * glide : wu) * SUM[LIST.length];   /* (it gathers speed over its first third and takes the rest of its time to come to rest) */ let n = 0; while (n < LIST.length - 1 && pos >= SUM[n + 1]) n++; const part = clamp((pos - SUM[n]) / Math.max(1, LIST[n].length)), wrote = n + part, room = Math.floor((high - 70) / lh), slide = Math.max(0, wrote - room + 1) * lh, busy = t < T.wrote;
    font(c, size, STUDIO ? 500 : 400, MONO); c.textBaseline = 'alphabetic'; const ch = c.measureText('M').width, X = STUDIO ? (real ? 124 : 130) : real ? 98 : 104, dim = 1 - 0.6 * fast;
    for (let i = Math.max(0, n - room - 3); i <= n; i++) { const y = y0 + 54 + i * lh - slide; if (y < y0 - 4 || y > y0 + high + lh) continue; const text = LIST[i]; c.globalAlpha = k * cw * (i === n ? 1 : dim); const shown = i === n && busy ? Math.ceil(text.length * part) : text.length;
      if (i === n && busy) { c.fillStyle = STUDIO ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.05)'; c.fillRect(40, y - size - 5, 640, lh); }
      c.textAlign = 'right'; c.fillStyle = i === n && busy ? NTEXT2 : STUDIO ? '#8a8a85' : '#55554f'; c.fillText(String(i + 1 + (real ? RAIDFROM : 0)), X - 22, y); c.textAlign = 'left';
      let at = 0; const put = (s, colour) => { const from = at; at += s.length; if (from >= shown || !s.trim()) return; c.fillStyle = colour; c.fillText(s.slice(0, shown - from), X + from * ch, y); };
      TOK.lastIndex = 0; let m, last = 0; while ((m = TOK.exec(text))) { if (m.index > last) put(text.slice(last, m.index), STUDIO ? '#1a1a1a' : '#c4c3be'); put(m[0], m[1] ? (STUDIO ? '#6e6e6a' : '#74736e') : m[2] ? (STUDIO ? '#3a3a3a' : '#e9e2d2') : m[3] || m[4] ? (STUDIO ? '#000000' : KEYW) : NTEXT); last = m.index + m[0].length; if (!m[0].length) TOK.lastIndex++; } if (last < text.length) put(text.slice(last), STUDIO ? '#1a1a1a' : '#c4c3be');
      if (i === n && busy) { c.fillStyle = STUDIO ? '#0f0f0f' : HOT; c.fillRect(X + shown * ch + 2, y - size + 2, ch * 0.8, size + 2); } }
    // the lines leave softly at the top, and come softly at the foot
    for (const [ya, yb] of [[y0, y0 + 46], [y0 + high, y0 + high - 46]]) { const g = c.createLinearGradient(0, ya, 0, yb); g.addColorStop(0, PANEL); g.addColorStop(1, STUDIO ? 'rgba(240, 240, 240, 0)' : 'rgba(30, 30, 30, 0)'); c.fillStyle = g; c.fillRect(40, Math.min(ya, yb), 640, 46); }
    if (STUDIO) { const g = c.createLinearGradient(632, 0, 680, 0); g.addColorStop(0, 'rgba(240, 240, 240, 0)'); g.addColorStop(0.7, PANEL); c.fillStyle = g; c.fillRect(632, y0, 48, high); }   /* (round 231: and as much room at the right: a long line goes out softly 48 before the edge) */
    c.restore(); c.globalAlpha = k; };
  font(c, 30); c.fillStyle = NTEXT2; c.fillText(word, 126, 211); c.textAlign = 'right'; font(c, 26, 400, MONO); c.fillText(`${stamp(t)} s`, 672, 210); c.textAlign = 'left';
  if (R.view === 'code') {
    // the other arrangement: the four parts of the work as one line of four pieces, and the code large under it
    PH.forEach(([name, , a, b], i) => { const x = 48 + i * 158, w = 150, on = OUT((t - T.send - i * 0.07) / 0.5), part = clamp((t - a) / (b - a)); c.globalAlpha = k * on; c.fillStyle = '#2e2e2e'; box(c, x, 430, w, 8, 4); c.fill(); if (part > 0) { c.fillStyle = t >= b ? NTEXT : HOT; box(c, x, 430, w * part, 8, 4); c.fill(); }
      font(c, 24); c.fillStyle = t >= a ? NTEXT : NTEXT2; c.fillText(name, x, 474); });
    c.globalAlpha = k; if (real) code(520, 1010, STUDIO ? 19 : 17, STUDIO ? 30 : 27); else code(520, 1010, 21, 35);
  } else {
    PH.forEach(([name, what, a, b], i) => { const y = 470 + i * 60, on = OUT((t - a) / 0.4); if (on <= 0) return; c.globalAlpha = k * on; const dy = (1 - on) * 16;
      { const fin = t - b, shut = OUT(fin / 0.3), A = k * on, gone = OUT((fin - 0.14) / 0.22);
        if (gone < 1) { c.globalAlpha = A * (1 - gone); c.strokeStyle = NTEXT2; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(62, y + dy, 11, t * 7, t * 7 + 4.4 + (Math.PI * 2 - 4.4) * shut); c.stroke(); }
        if (fin > 0) { c.globalAlpha = A * clamp(fin / 0.18); dot(c, 62, y + dy, 13 * (0.6 + 0.4 * spring(fin / 0.5, 0.18)), NTEXT); c.globalAlpha = A; tick(c, 62, y + dy, OUT((fin - 0.12) / 0.34), NIGHT, 0.8); } c.globalAlpha = A; }
      font(c, 30); c.fillStyle = NTEXT; c.fillText(name, 96, y + 10 + dy); font(c, 25); c.fillStyle = NTEXT2; c.textAlign = 'right'; c.fillText(what, 672, y + 9 + dy); c.textAlign = 'left'; });
    c.globalAlpha = k; if (real) code(716, 820, STUDIO ? 19 : 17, STUDIO ? 30 : 27); else code(716, 820, 20, 33);
  }
  c.globalAlpha = 1;
}

// ── the share act (round 47): the app that was built goes to the Store, and other people's apps keep arriving there
// Everything on the screen is the system's own, in its dark appearance: Home (home-liquid-dark), the Store on its list "All",
// where under each name stands who made it (store-all-dark), the sheet that takes a GitHub address on its keyboard
// (store-all-add-dark), the menu's plate, the bars of the list: measured from the system's reference pictures.
// One thing is NOT in the system yet and is drawn here in its parts: the menu that a held tile opens on Home, with the
// line "Open source it" (the owner's wording; it first said "Share to the Store") (on the phone, holding a tile begins edit mode; the Store's own way is its key "Add an app").
const DK = { G: '#1f1d1c', BOX: '#353431', INK: '#f3f2ed', INK2: '#bebdb4', INK3: '#a5a49b', FIELD: '#2a2826', FILL: '#4b4a46', SCRIM: '#141312', GAP: '#161413', MENU: '#d3d2ca', MENUP: '#bebdb4', MENUINK: '#1f1d1c', FAULT: '#b8402f', NOTE: '#131211' }, DK0 = { ...DK };
const tonedHex = new Map(), dk = (n) => { if (STUDIO) return DK[n]; const k = n + TONE.join(); let v = tonedHex.get(k); if (!v) { const h = DK[n]; v = toned([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))); tonedHex.set(k, v); } return v; };
const SH = { t0: 25.0, touch: 26.1, menu: 27.1, lift: 27.6, pick: 28.9, store: 29.3, sheet: 30.5, type: 31.5, typed: 34.2, add: 35.0, shut: 35.35, mine: 36.1, popped: 38.7, listed: 39.1, others: 40.8, miss: 47.3, mpick: 49.3, end: 50.2 };   // (miss, round 67: Missions is pressed in the Store's switch)   // (round 58: all half a second sooner, the game being shorter)   // (round 54: all 1.1 later, the game being played longer)
const REPO = 'github.com/you/dots';
// other people's apps (made up, as the leaderboard's names are; the pictures of dots are the system's own)
const OTHERS = [['Tide clock', 'maya-r', 'clock'], ['Trail log', 'emre.k', 'trail'], ['Field notes', 'anika.s', 'notes-quill'], ['Star globe', 'tobi-w', 'globe'], ['Pocket files', 'kenji-o', 'files'], ['Rain radar', 'sam.ade', 'weather'], ['Chess clock', 'ines-p', 'chess'], ['Pulse', 'hao.l', 'health'], ['Postcard', 'nora-v', 'camera'], ['Day planner', 'lucia.m', 'calendar']];
const ARRIVE = (() => { const out = [SH.mine]; let at = SH.others; for (const gap of [0, 1.3, 1.15, 1.0, 0.9, 0.8]) { at += gap; out.push(at); } return out; })();   // when each bar comes into the list: yours, then the others, a little faster each time
export const FEED = [{ name: APP, by: 'you', icon: null, mine: true }, ...OTHERS.slice(0, 6).map(([name, by, icon]) => ({ name, by, icon: DOTS[icon] || null }))];
const arrived = (t) => { let n = 0; for (const a of ARRIVE) if (t >= a) n++; return n; };
// a letter size that makes a text as wide as it is in the reference picture (so what is drawn here stands where the system sets it)
let fontsVer = 0; if (typeof document !== 'undefined' && document.fonts) { document.fonts.ready.then(() => { fontsVer++; bumpAsset(); }); document.fonts.addEventListener?.('loadingdone', () => { fontsVer++; bumpAsset(); }); }
const fitted = new Map(), fit = (c, text, width, weight = 400) => { const k = `${text}|${width}|${weight}|${fontsVer}|${FONT}`; let v = fitted.get(k); if (!v) { c.font = `${weight} 100px ${FONT}`; v = (width / c.measureText(text).width) * 100; fitted.set(k, v); } return v; };
const dots16 = (c, rows, x, y, pitch, r, colour) => { const st = iconStyle(); if (st !== 'dots') { c.fillStyle = colour; const n = rows.length; drawRows(c, styled(rows, st), x, y, pitch * n, st === 'cells' ? 'cells' : 'bold'); return; }   /* (round 75: blocks) */ c.fillStyle = colour; c.beginPath(); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') { c.moveTo(x + (i + 0.5) * pitch + r, y + (j + 0.5) * pitch); c.arc(x + (i + 0.5) * pitch, y + (j + 0.5) * pitch, r, 0, 7); } }); c.fill(); };
const touchAt = (c, x, y, k, r = 44) => { if (k <= 0.003) return; c.globalAlpha = 0.2 * k; dot(c, x, y, r * (0.86 + 0.14 * k), '#ffffff'); c.globalAlpha = 1; };
const note = (c, text, k) => { if (k <= 0.003) return; font(c, 26); const w = c.measureText(text).width + 64; c.globalAlpha = k; c.fillStyle = dk('NOTE'); box(c, 360 - w / 2, 96 - (1 - k) * 26, w, 60, 30); c.fill(); c.fillStyle = STUDIO ? '#ffffff' : dk('INK'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 360, 127 - (1 - k) * 26); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha = 1; };

// one bar of the Store's list, as the list "All" sets it: the picture of dots, the name, under it who made it, the key
function bar(c, y, app, k, t, age = 9) {
  const a = clamp(k * 1.5), fillK = app.mine ? clamp((t - SH.mine - 0.3) / (SH.popped - SH.mine - 0.3)) : 1, busy = app.mine && fillK < 1, since = t - SH.popped, pop = app.mine && since > 0 ? Math.sin(clamp(since / 0.5) * Math.PI) * 0.04 : 0;
  c.save(); c.globalAlpha = a; if (age < 1.4) { const z = 0.84 + 0.16 * sp(age, 0.68, 0.3); c.translate(360, y + 64); c.scale(z, z); c.translate(-360, -(y + 64)); } if (pop > 0) { c.translate(360, y + 64); c.scale(1 + pop, 1 + pop); c.translate(-360, -(y + 64)); } const hot = MINE && app.mine; box(c, 24, y, 672, 128, 12); c.fillStyle = hot && !busy ? HOT : dk('BOX'); c.fill();
  if (app.mine && since > 0 && since < 1.4) { c.globalAlpha = a * 0.55 * (1 - smooth(since / 1.4)); c.fillStyle = dk('FILL'); box(c, 24, y, 672, 128, 12); c.fill(); c.globalAlpha = a; }
  if (busy && fillK > 0) { c.save(); box(c, 24, y, 672, 128, 12); c.clip(); c.fillStyle = hot ? HOT : dk('FILL'); c.fillRect(24, y, 672 * (0.12 * OUT(fillK * 4) + 0.88 * INOUT(fillK)), 128); c.restore(); }
  if (!app.mine && age < 1.5) { c.globalAlpha = a * 0.5 * (1 - smooth(age / 1.5)); c.fillStyle = dk('FILL'); box(c, 24, y, 672, 128, 12); c.fill(); c.globalAlpha = a; }
  if (!app.mine && age < 2.8) { const al = clamp(age / 0.3) * (1 - smooth((age - 2.2) / 0.6)); c.globalAlpha = a * al; font(c, 24); c.fillStyle = HOT; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillText('new', 548, y + 72); c.textAlign = 'left'; dot(c, 568, y + 64, 8, HOT); c.globalAlpha = a; }
  const ink = hot && !busy ? NIGHT : app.mine ? dk('INK') : dk('INK3'); if (app.icon) appDots(c, app.name, app.icon, 56, y + 32, 4, 1.55, ink); else icon(c, app.name, 58, y + 34, 12, ink);
  font(c, fit(c, 'Weather', 131.5)); c.fillStyle = hot && !busy ? NIGHT : dk('INK'); c.textBaseline = 'alphabetic'; c.fillText(app.name, 153, y + 63);
  font(c, fit(c, 'by the agent', 127.5)); c.fillStyle = hot && !busy ? NIGHT : dk('INK2'); c.fillText(`by ${app.by}`, 153, y + 91);
  // (round 98) while it loads in the accent: what the accent has reached is written in the accent's own ink, so it is read at every moment
  if (hot && busy && fillK > 0) { const fw = 672 * (0.12 * OUT(fillK * 4) + 0.88 * INOUT(fillK)); c.save(); c.beginPath(); c.rect(24, y, fw, 128); c.clip(); box(c, 24, y, 672, 128, 12); c.fillStyle = HOT; c.fill();
    if (app.icon) appDots(c, app.name, app.icon, 56, y + 32, 4, 1.55, NIGHT); else icon(c, app.name, 58, y + 34, 12, NIGHT); font(c, fit(c, 'Weather', 131.5)); c.fillStyle = NIGHT; c.textBaseline = 'alphabetic'; c.fillText(app.name, 153, y + 63); font(c, fit(c, 'by the agent', 127.5)); c.fillText(`by ${app.by}`, 153, y + 91); c.restore(); }
  c.fillStyle = dk('FIELD'); box(c, 593, y + 26, 78, 76, 10); c.fill();
  if (busy) { c.strokeStyle = dk('INK2'); c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(632, y + 64, 12, t * 7, t * 7 + 4.4); c.stroke(); }
  else if (app.mine && since < 1.5) { c.globalAlpha = a * clamp(since / 0.14); dot(c, 632, y + 64, 22 * (0.5 + 0.5 * spring(since / 0.55, 0.24)), HOT); c.globalAlpha = a; tick(c, 632, y + 64, OUT((since - 0.12) / 0.36), NIGHT, 1.2); }   // it has arrived: the system's check, as when something has been fetched
  else { const g = GLYPHS[app.mine ? 'open' : 'download']; if (g) dots16(c, g, 632 - 16.2, y + 64 - 16.2, 3.6, 1.45, dk('INK')); }
  if (app.mine && !busy) for (const d of [0]) { const r = clamp((since - d) / 0.9); if (r > 0 && r < 1) { c.globalAlpha = a * (1 - r) * 0.85; c.strokeStyle = HOT; c.lineWidth = 5; box(c, 24 - OUT(r) * 16, y - OUT(r) * 16, 672 + OUT(r) * 32, 128 + OUT(r) * 32, 12 + OUT(r) * 16); c.stroke(); } }
  c.restore(); c.globalAlpha = 1;
}

// round 67 (the owner): the Store's row of kinds is a switch with two keys of one width, Apps and Missions. It is drawn over the system's own row
// ("Top Games Tools Media All") in that row's colours and letters. When the others' apps have come, Missions is pressed: the plate goes over, and the list
// goes over with it. The missions and their points are the page's own (sections/build.js), with short names.
const MISSIONS = [['A camera app', 'camera', 450], ['A messages app', 'messages', 400], ['Whatever you want', 'build', 300], ['Phone internet', 'browser', 800], ['All eight cores', 'pixels', 700], ['Verified boot', 'settings', 600], ['Encrypted storage', 'files', 550]];
// The key is pressed first, to be seen: the finger's mark stands on it for a third of a second and the word gives a little. Then the plate goes
// over on a spring: its leading edge is quicker than its trailing one, so it is longer on its way and whole again where it lands.
function kinds(c, t) { const x = t - SH.miss - 0.12, lead = sp(x, 1, 0.42), trail = sp(x - 0.02, 1, 0.5), press = Math.sin(clamp((t - SH.miss + 0.36) / 0.5) * Math.PI), k = clamp(lead);
  c.fillStyle = dk('G'); c.fillRect(0, 300, W, 112); c.fillStyle = dk(STUDIO ? 'BOX' : 'FIELD'); box(c, 24, 308, 672, 96, STUDIO ? 48 : 12); c.fill(); c.fillStyle = dk(STUDIO ? 'G' : 'BOX'); const x0 = 32 + 328 * Math.min(trail, lead), x1 = 360 + 328 * Math.max(trail, lead); box(c, x0, 316, x1 - x0, 80, STUDIO ? 40 : 8); c.fill();
  font(c, fit(c, 'Games', 90)); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = k < 0.5 ? dk('INK') : dk('INK2'); c.fillText('Apps', 196, 357);
  c.save(); c.translate(524, 357); c.scale(1 - 0.06 * press, 1 - 0.06 * press); c.fillStyle = k < 0.5 ? dk('INK2') : dk('INK'); c.fillText('Missions', 0, 0); c.restore(); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  touchAt(c, 524, 356, press, 56); }
function mrow(c, y, [name, pic, pts], sel = 0) { box(c, 24, y, 672, 128, 12); c.fillStyle = dk('BOX'); c.fill(); if (sel > 0.003) { const al = c.globalAlpha; c.globalAlpha = al * 0.55 * sel; c.fillStyle = dk('FILL'); box(c, 24, y, 672, 128, 12); c.fill(); c.globalAlpha = al; } const g = DOTS[pic]; if (g) appDots(c, pic, g, 56, y + 32, 4, 1.55, dk('INK3')); else icon(c, name, 58, y + 34, 12, dk('INK3'));
  font(c, fit(c, 'Weather', 131.5)); c.fillStyle = dk('INK'); c.textBaseline = 'alphabetic'; c.fillText(name, 153, y + 59); font(c, 27, 500); c.fillStyle = HOT; c.fillText(`+${pts} pt`, 153, y + 97);
  c.fillStyle = dk('FIELD'); box(c, 593, y + 26, 78, 76, 10); c.fill(); if (sel > 0.003) { const al = c.globalAlpha; c.globalAlpha = al * sel; c.fillStyle = HOT; box(c, 593, y + 26, 78, 76, 10); c.fill(); c.globalAlpha = al; } const o = GLYPHS.open; if (o) dots16(c, o, 632 - 16.2, y + 64 - 16.2, 3.6, 1.45, sel > 0.5 ? NIGHT : dk('INK')); }
// the Store: its list, what has arrived in it, and the sheet that takes the address
// (round 203) the OS's Store (the owner's, capture-os.mjs, its rows 90 points apart from 254), your app coming in at the top as one of its rows:
// its picture in the rough marker, its name, by you, and Open; the rows under it give way. The sheet that takes your GitHub is the OS's own.
const SROW = { y: 300, h: 172, pitch: 180 };   /* (round 230: the Store mix's Games list, scrolled to its switch: the switch at 110, its rows from 230, 180 apart) */
function osRow(c, y, k, t) { const a = clamp(k * 1.5), fillK = clamp((t - SH.mine - 0.3) / (SH.popped - SH.mine - 0.3)), busy = fillK < 1, since = t - SH.popped, pop = since > 0 && !STUDIO ? Math.sin(clamp(since / 0.5) * Math.PI) * 0.03 : 0;
  c.save(); c.globalAlpha = a; if (pop > 0) { c.translate(360, y + 86); c.scale(1 + pop, 1 + pop); c.translate(-360, -(y + 86)); }
  c.fillStyle = '#f0f0f0'; box(c, 24, y, 672, SROW.h, 38); c.fill(); if (busy && fillK > 0) { c.save(); box(c, 24, y, 672, SROW.h, 38); c.clip(); c.fillStyle = '#e0e0e0'; c.fillRect(24, y, 672 * (0.12 * OUT(fillK * 4) + 0.88 * INOUT(fillK)), SROW.h); c.restore(); }
  drawIcon(c, APP, DOTS_ROWS, 'rough', 0, 70, y + 64, 52, '#0f0f0f', false); c.textBaseline = 'alphabetic'; c.fillStyle = '#0f0f0f'; font(c, 30); c.fillText(APP, 158, y + 76); c.fillStyle = '#7a7a7a'; font(c, 26); c.fillText(busy ? 'Adding …' : 'Games · by you', 158, y + 114);
  c.fillStyle = '#0f0f0f'; box(c, 548, y + 50, 116, 72, 36); c.fill(); c.fillStyle = '#ffffff'; font(c, 26); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Open', 606, y + 87); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.restore(); }
// the Store's tabs as the OS draws them (measured in its picture), with the one chosen given its white pill: 1 Games
function storeTabs(c, on) { const X = [98, 228, 360, 491, 622], N = ['Top', 'Games', 'Tools', 'Media', 'All']; c.fillStyle = '#f0f0f0'; box(c, 24, 364, 672, 112, 56); c.fill();
  c.fillStyle = '#ffffff'; box(c, X[on] - 66, 372, 132, 96, 40); c.fill(); font(c, 28, 400, SFONT); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  N.forEach((n, i) => { c.fillStyle = i === on ? '#0f0f0f' : '#5f5f5f'; c.fillText(n, X[i], 430); }); c.textAlign = 'left'; }
// (round 249, the owner: "the agent's game should load in not in Yours but on a screen where you see more games, and pop up with a loading
// animation like it did before, now in our new design language") the Store's games (the OS's mix with Games chosen), roomy: the switch under the
// bar, the list under it; your game's row comes in at the top, the rows under it giving way, and loads: "Adding …" and the agent's ring turning
// in its key, then Open. STORE_T: when it comes and when it is done (the points begin then, one.js)
export const STORE_T = { come: 36.2, done: 37.7 };
const SR = ring(60); let srT = -1;
function studioRow(c, y, a, k) { const now = performance.now() / 1000, dt = srT < 0 ? 0 : Math.min(0.05, now - srT); srT = now; const busy = k < 1;
  c.save(); c.globalAlpha = clamp(a * 1.6); const s = 0.97 + 0.03 * OUT(a); c.translate(360, y + 86); c.scale(s, s); c.translate(-360, -(y + 86));
  c.fillStyle = '#f0f0f0'; box(c, 24, y, 672, 172, 38); c.fill();
  if (busy && k > 0) { c.save(); box(c, 24, y, 672, 172, 38); c.clip(); c.fillStyle = 'rgba(0, 0, 0, 0.035)'; c.fillRect(24, y, 672 * OUT(k), 172); c.restore(); }
  drawIcon(c, APP, DOTS_ROWS, 'rough', 0, 70, y + 64, 52, '#0f0f0f', false); c.textBaseline = 'alphabetic'; c.fillStyle = '#0f0f0f'; font(c, 30, 400, SFONT); c.fillText(APP, 158, y + 76); c.fillStyle = '#7a7a7a'; font(c, 26, 400, SFONT); c.fillText(busy ? 'Adding …' : 'Games · by you', 158, y + 114);
  if (busy) { c.fillStyle = '#e4e4e4'; box(c, 548, y + 50, 116, 72, 36); c.fill(); SR.set('think'); SR.step(still ? 1 / 60 : dt); c.save(); c.translate(606, y + 86); c.scale(0.32, 0.32); for (let q = 0; q < 5; q++) SR.draw(c, 0, 0, 200, '#000000', 1);   /* (round 261: the loading ring darker still) */ c.restore(); }
  else { const pop = 1 + 0.06 * Math.sin(Math.PI * clamp((k - 1) * 4)); c.save(); c.translate(606, y + 86); c.scale(pop, pop); c.fillStyle = '#0f0f0f'; box(c, -58, -36, 116, 72, 36); c.fill(); c.fillStyle = '#ffffff'; font(c, 26, 500, SFONT); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Open', 0, 1); c.restore(); }
  c.restore(); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; }
function storeOS(c, t) { const mix = osPic('store-mix'), gm = osPic('store-mix-games'), sheet = osPic('store-add'); if (!ok(mix) || !ok(gm)) return false;
  // (round 230) opened, the Store is the OS's "mix" as it is on the phone
  if (t <= 0) { c.drawImage(mix, 0, 0, W, H); return true; }
  const top0 = 226, rowY = 392, foot = 1400,   /* (round 261, the owner: more room under the Store's name) */ keyY = H - 52 - 126, a = clamp((t - STORE_T.come) / 0.5), k = clamp((t - STORE_T.come - 0.3) / (STORE_T.done - STORE_T.come - 0.3)), give = 180 * OUT(clamp((t - STORE_T.come) / 0.55));
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.drawImage(mix, 0, 0, W, 186, 0, 0, W, 186); c.drawImage(gm, 0, 0, W, 116, 0, top0, W, 116);   /* (round 251, the owner: "on top the Store's name, then everything lower, so Add an app at the foot has less room under it") */
  c.save(); c.beginPath(); c.rect(0, rowY - 8, W, foot - rowY + 8); c.clip(); c.drawImage(gm, 0, 116, W, foot - rowY, 0, rowY - 4 + give, W, foot - rowY);
  if (a > 0) studioRow(c, rowY, a, t < STORE_T.done ? k : 1 + (t - STORE_T.done)); c.restore();
  { const g = c.createLinearGradient(0, foot - 56, 0, foot); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, '#ffffff'); c.fillStyle = g; c.fillRect(0, foot - 56, W, 56); }
  c.drawImage(gm, 0, 1340, W, 138, 0, keyY - 6, W, 138); c.fillStyle = '#b5b5b5'; box(c, 312, H - 16, 96, 6, 3); c.fill();
  const up = OUT((t - SH.sheet) / 0.62) * (1 - INOUT((t - SH.shut) / 0.5)); if (up > 0.002 && ok(sheet)) { const cut = 1180; c.globalAlpha = up; c.drawImage(sheet, 0, 0, W, cut, 0, 0, W, cut); c.globalAlpha = 1; c.drawImage(sheet, 0, cut, W, H - cut, 0, cut + (1 - up) * (H - cut), W, H - cut);
    const shown = t < SH.type ? 0 : Math.min(REPO.length, Math.ceil(clamp((t - SH.type) / (SH.typed - SH.type)) * REPO.length)); if (shown > 0 && up > 0.98) { c.fillStyle = '#f0f0f0'; c.fillRect(48, 1316, 560, 46); c.fillStyle = '#0f0f0f'; font(c, 28); c.textBaseline = 'middle'; c.fillText(REPO.slice(0, shown), 52, 1340); c.textBaseline = 'alphabetic'; }
    const u = (t - SH.add) / 0.46, down = u > 0 && u < 1 ? Math.sin(Math.PI * Math.min(1, u)) : 0; if (down > 0) touchAt(c, 360, 1490, down); }
  if (!STUDIO) note(c, `${APP} is in the Store`, OUT((t - SH.popped - 0.15) / 0.5) * (1 - OUT((t - SH.others + 0.5) / 0.5)));
  return true; }
// (round 191) the Store's picture, drawn in Studio (Faceplate studio-store): its name small in the middle, the search field, the rows of its list where
// the picture's rows were (436 + 136 a row), each a tile with the app's picture, its name, who made it and the key Get; the switch is kinds()'s
let SSTORE = null;
function studioStore() { if (SSTORE) return SSTORE; const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d'); const ground = dk('G'), tile = dk('BOX'), soft = dk('INK2'), ink = dk('INK');
  c.fillStyle = ground; c.fillRect(0, 0, W, H); studioBar(c, ground, ink, soft); c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.fillStyle = ink; font(c, 30); c.fillText('Store', 360, 150); c.textAlign = 'left';
  c.fillStyle = tile; box(c, 24, 196, 672, 92, 46); c.fill(); c.fillStyle = soft; font(c, 27); c.textBaseline = 'middle'; c.fillText('Search applications', 64, 243);
  STORE_APPS.slice(0, 8).forEach((app, j) => { const y = 436 + 136 * j; c.fillStyle = tile; box(c, 24, y, 672, 128, 38); c.fill(); c.textBaseline = 'alphabetic'; c.fillStyle = ink; font(c, 29); c.fillText(app.name, 153, y + 60); c.fillStyle = soft; font(c, 25); c.fillText(`by ${app.maker}`, 153, y + 96);
    c.fillStyle = dk('FILL'); box(c, 572, y + 34, 96, 60, 30); c.fill(); c.fillStyle = ink; font(c, 26); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Get', 620, y + 65); c.textAlign = 'left'; });
  return (SSTORE = cv); }
function storeScreen(c, t) { if (STUDIO) { if (!storeOS(c, t)) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); } return; }
  if (ok(P.store)) c.drawImage(P.store, 0, 0, W, H); else { c.fillStyle = dk('G'); c.fillRect(0, 0, W, H); }
  const n = arrived(t), restyle = (j, y) => { const app = STORE_APPS[j]; if (!app || !artSet()) return; c.fillStyle = dk('BOX'); c.fillRect(50, y + 26, 76, 76); if (!appArt(c, app.name, app.icon, 56, y + 32, 64, dk('INK3'))) dots16(c, app.icon, 56, y + 32, 4, 1.55, dk('INK3')); };   /* (round 184: the Store picture's own rows, their icons in the chosen set) */
  if (ok(P.store) && artSet()) for (let j = 0; j < 7; j++) restyle(j, 436 + 136 * j);
  const mx = t - SH.miss - 0.12, mk = mx > 0 ? 1 : 0, gone = sp(mx, 1, 0.5);   /* (round 69: the plate, the apps and the missions are on one spring that does not overshoot: one movement) */   // mx: how long ago the list began to go over to the missions
  kinds(c, t);
  // (round 94) with the missions the screen's title is theirs: "Missions" is written over "Store"
  if (mk > 0) { const a = smooth(clamp(mx / 0.4)); c.save(); c.globalAlpha = a; c.fillStyle = dk('G'); c.fillRect(0, 96, W, 96); c.fillStyle = dk('INK'); c.textBaseline = 'alphabetic'; if (STUDIO) { font(c, 30); c.textAlign = 'center'; c.fillText('Missions', 360, 150); c.textAlign = 'left'; } else { font(c, 62, 300); c.fillText('Missions', 48, 178); } c.restore(); }
  if (n > 0 || mk > 0) { c.save(); c.beginPath(); c.rect(0, 430, W, 976); c.clip(); c.fillStyle = dk('G'); c.fillRect(0, 430, W, 976);
    if (gone < 0.999) { c.save(); c.globalAlpha = 1 - smooth(gone * 1.25); c.translate(-gone * 720, 0);   /* (the apps leave to the left, all at once, quickly) */
      // a newcomer takes the first place; every row under it goes down one. They do not go as one block: a row starts a moment after the one above it (22 ms,
      // no more than six rows' worth), and each goes softly (no speed at its start or its end), so the list gives way as a wave
      const give = (m, depth) => { const d = Math.min(6, depth); return 136 * sp(t - ARRIVE[m] - 0.005 * d, 0.82 + 0.006 * d, 0.4 + 0.008 * d); };   /* (the rows nearest the newcomer are the quickest and bounce a hair; the ones further down are softer) */
      for (let i = n - 1; i >= 0; i--) { let y = 436; for (let m = i + 1; m < ARRIVE.length; m++) y += give(m, m - i); if (y < 1420) bar(c, y, FEED[i], clamp((t - ARRIVE[i]) / 0.16), t, t - ARRIVE[i]); }
      if (ok(P.store)) for (let j = 0; j < 8; j++) { let y = 436 + 136 * j; for (let m = 0; m < ARRIVE.length; m++) y += give(m, m + 1 + j); if (y < 1420) { c.drawImage(P.store, 0, 436 + 136 * j, W, 136, 0, y, W, 136); restyle(j, y); } }
      c.restore(); }
    // the missions come in from the right, where their key is, as one list
    // the missions come in from the right, where their key is: each row on a spring, a row a moment after the one above it (the gaps grow shorter)
    if (mk > 0) MISSIONS.forEach((m, j) => { const x = mx - 0.01 * j, k = sp(x, 1, 0.5 + 0.012 * j); if (x <= 0) return; c.save(); c.globalAlpha = clamp(x / 0.1); c.translate((1 - k) * 720, 0); if (j === 0) { const press = Math.sin(clamp((t - SH.mpick + 0.32) / 0.5) * Math.PI), z = 1 - 0.03 * press; c.translate(360, 500); c.scale(z, z); c.translate(-360, -500); mrow(c, 436, m, sp(t - SH.mpick, 1, 0.3)); touchAt(c, 360, 500, press, 56); } else mrow(c, 436 + 136 * j, m); c.restore(); });   /* (round 72: the first mission is chosen: pressed, then lit) */
    c.restore(); }
  const up = OUT((t - SH.sheet) / 0.62) * (1 - INOUT((t - SH.shut) / 0.5));
  if (up > 0.002) { c.globalAlpha = 0.82 * up; c.fillStyle = dk('SCRIM'); c.fillRect(0, 56, W, H - 56); c.globalAlpha = 1; const oy = (1 - up) * 800;
    if (ok(P.storeAdd)) c.drawImage(addPic(), 0, 808, W, 792, 0, 808 + oy, W, 792);
    // the address, as it is typed
    const shown = t < SH.type ? 0 : Math.min(REPO.length, Math.ceil(clamp((t - SH.type) / (SH.typed - SH.type)) * REPO.length));
    if (shown > 0) { c.fillStyle = dk('BOX'); c.fillRect(40, 882 + oy, 640, 46); font(c, fit(c, 'github.com/you/dot-maze', 371.5)); c.fillStyle = dk('INK'); c.textBaseline = 'alphabetic'; const s = REPO.slice(0, shown); c.fillText(s, 50, 911 + oy);
      if (t < SH.add && Math.sin(t * 9) > -0.3) { c.fillStyle = HOT; c.fillRect(52 + c.measureText(s).width, 886 + oy, 3, 32); } }
    const u = (t - SH.add) / 0.46, down = u > 0 && u < 1 ? Math.pow(Math.sin(Math.min(1, u * 1.25) * Math.PI / 2), 2) * (u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1) : 0, back = u >= 1 ? Math.sin(clamp((u - 1) / 0.75) * Math.PI) * Math.exp(-(u - 1) * 2.2) : 0, sc = 1 - 0.055 * down + 0.022 * back;
    if ((down > 0 || back > 0.002) && ok(P.storeAdd)) { const kw = 672 * sc, kh = 162 * sc, kx = 360 - kw / 2, ky = 1031 + oy - kh / 2 + 3 * down; c.fillStyle = dk('GAP'); c.fillRect(16, 946 + oy, 688, 172); c.drawImage(addPic(), 24, 950, 672, 162, kx, ky, kw, kh);
      if (down > 0) { c.globalAlpha = 0.2 * down; c.fillStyle = '#000'; box(c, kx, ky, kw, kh, 12 * sc); c.fill(); c.globalAlpha = 1; touchAt(c, 430, 1031 + oy + 3 * down, down); } } }
  note(c, `${APP} is in the Store`, OUT((t - SH.popped - 0.15) / 0.5) * (1 - OUT((t - SH.others + 0.5) / 0.5)));
}

// the act on Home: the new tile is held, a menu opens at the finger, "Open source it" is chosen, the Store comes from the right
// (round 210, the owner: the menu "is not the design language we created for the OS": no arrow, no icons) the OS's own long-hold menu (Faceplate
// taste/studio-os, "Menu · a long hold on a tile"), its points doubled: a black plate, the tile's three sizes as pictures of the grid (Wide chosen,
// as Dots stands on Home), then Rename, Open source, Edit Home, Take it off Home; Open source pressed, with what it brings
// (round 238, the owner: "not up to date with the OS's redesign … just Open source and Edit Home, that's it") the OS's hold menu (Faceplate
// os/shell.js holdMenu, os.css .os-hold-*): black, 268 wide, 6 in, corner 27, rows 52 high with their mark at the right; no sizes on top
const HOLDROWS = [['Open source', 'M9 18l-6-6 6-6M15 6l6 6-6 6'], ['Edit Home', 'M4 8h16M4 16h16']];
function holdMenu(c, t, mk) { const MW = 536, MX = 360 - MW / 2, MY = 268, P = 12, RH = 104, MH = P + HOLDROWS.length * RH + P, pressed = t >= SH.pick - 0.02 && t < SH.store + 0.4;
  c.save(); c.globalAlpha = clamp(mk * 1.4) * 0.14; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = clamp(mk * 1.4);
  c.translate(360, MY); c.scale(0.92 + 0.08 * mk, 0.92 + 0.08 * mk); c.translate(-360, -MY);
  c.fillStyle = '#000000'; box(c, MX, MY, MW, MH, 54); c.fill(); c.textAlign = 'left';
  HOLDROWS.forEach(([n, d], i) => { const y = MY + P + i * RH; if (i === 0 && pressed) { c.fillStyle = '#262626'; box(c, MX + P, y, MW - 2 * P, RH, 42); c.fill(); }
    c.fillStyle = '#ffffff'; font(c, 30); c.textBaseline = 'middle'; c.fillText(n, MX + P + 40, y + RH / 2 + 1);
    if (i === 0) { c.textAlign = 'right'; c.fillStyle = 'rgba(255,255,255,0.62)'; font(c, 26); c.fillText('+300 pt', MX + MW - P - 36 - 36 - 28, y + RH / 2 + 1); c.textAlign = 'left'; }   /* (round 240: what it brings, as before) */
    c.save(); c.translate(MX + MW - P - 36 - 36, y + RH / 2 - 18); c.scale(1.5, 1.5); c.globalAlpha *= 0.8; c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(new Path2D(d)); c.restore(); });
  c.textBaseline = 'alphabetic'; c.restore(); c.globalAlpha = 1; touchAt(c, 360, MY + P + RH / 2, Math.sin(clamp((t - SH.pick) / 0.34) * Math.PI)); }
function share(c, t) {
  if (t < SH.touch - 0.2) return; const tx = 236, ty = 166, held = OUT((t - SH.touch) / 0.25) * (1 - OUT((t - SH.lift) / 0.3)), sk = STUDIO && t < 39 ? 0 : OUT((t - SH.store) / 0.72);
  if (sk < 1) {
    if (held > 0) { touchAt(c, tx, ty, held);
      const ring = clamp((t - SH.touch) / (SH.menu - SH.touch)); if (ring < 1) { c.globalAlpha = 0.6 * held; c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(tx, ty, 58, -Math.PI / 2, -Math.PI / 2 + ring * Math.PI * 2); c.stroke(); c.globalAlpha = 1; } }
    const mk = OUT((t - SH.menu) / 0.42) * (1 - OUT((t - SH.store + 0.05) / 0.36));
    if (mk > 0.003 && STUDIO) { holdMenu(c, t, mk); }
    else if (mk > 0.003) { const MX = tx + 8, MY = ty + 8, MW = 436, IH = 88, items = [['Open', 'open'], ['Open source it', 'share'], ['Remove', null]], pressed = t >= SH.pick - 0.02 && t < SH.store + 0.4;
      c.save(); c.translate(MX, MY); c.scale(0.9 + 0.1 * mk, 0.9 + 0.1 * mk); c.translate(-MX, -MY); c.globalAlpha = clamp(mk * 1.4); box(c, MX, MY, MW, IH * items.length, 12); c.fillStyle = DK.MENU; c.fill();
      if (pressed) { c.save(); box(c, MX, MY, MW, IH * items.length, 12); c.clip(); c.fillStyle = DK.MENUP; c.fillRect(MX, MY + IH, MW, IH); c.restore(); }
      font(c, fit(c, 'Remove', 100.5)); c.textBaseline = 'alphabetic';
      items.forEach(([name, g], i) => { const y = MY + i * IH; if (g && GLYPHS[g]) dots16(c, GLYPHS[g], MX + 52 - 15.3, y + 44 - 15.3, 3.4, 1.35, DK.MENUINK); else dot(c, MX + 52, y + 44, 6, STUDIO ? DK.MENUINK : DK.FAULT); c.fillStyle = DK.MENUINK; c.fillText(name, MX + 98, y + 55); if (name === 'Open source it') { c.save(); font(c, 25); c.textAlign = 'right'; c.fillStyle = MINE || STUDIO ? DK.MENUINK : HOT; c.fillText('+300 pt', MX + MW - 22, y + 54);   /* (MINE: in the menu's ink, read in every look) */ c.restore(); } });
      c.restore(); c.globalAlpha = 1; touchAt(c, MX + 250, MY + IH * 1.5, Math.sin(clamp((t - SH.pick) / 0.34) * Math.PI)); }
  }
  if (sk > 0) { c.globalAlpha = 0.4 * sk; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.save(); c.translate((1 - sk) * W, 0); storeScreen(c, STUDIO && t >= SH.store && t < 39 ? t + 6.2 : t); c.restore(); }
}
// what stands beside the handset during the share act (when it is told in steps)
const SHARE = [
  { at: SH.t0, name: 'Open source it', text: (t) => (t < SH.menu ? `Hold ${APP} on Home.` : 'Choose Open source it.') },
  { at: SH.sheet, name: 'Add your GitHub', text: (t) => { const n = t < SH.type ? 0 : Math.min(REPO.length, Math.ceil(clamp((t - SH.type) / (SH.typed - SH.type)) * REPO.length)); return t >= SH.add ? 'The agent takes it from there.' : n ? REPO.slice(0, n) : 'Type where its code lives.'; } },
  { at: SH.mine, name: 'It is in the Store', text: (t) => (t < SH.popped ? 'Adding it …' : 'Anyone with a Violet phone can get it.') },
  { at: SH.others, name: 'See what others build', text: () => 'New apps arrive all the time.' },
];
// round 62 (the owner): the pills can say what you get instead of what happens (setting "pills say": benefits). Three, over both acts: the first while
// your app is asked for, built and opened; the second while you share it; the third when the others' apps arrive.
const GAINS = [
  { at: 0, name: 'Unlimited free software', text: (t) => (t < T.send ? 'Say what you want.' : t < T.app ? 'The agent builds it.' : 'It is yours.') },
  { at: SH.t0, name: 'Contribute and earn points', short: 'Earn points', pts: true, text: (t) => (t < SH.sheet ? 'Open source your app.' : t < SH.mine ? 'Add your GitHub.' : 'It is in the Store.') },
  { at: SH.others + 0.3, name: 'Get every app others build', text: () => 'New apps arrive all the time.' },
  { at: SH.miss - 0.3, name: 'Start a mission', text: () => 'Pick one. Your agent builds it.' },   // (round 68, the owner: the Store goes over to its missions here)
];
// the second pill's points: three bursts [when, how long, how many], each a quick count that comes to rest: you chose Open source it, your GitHub is
// added, it is in the Store. 300 in all: what the missions give for "Whatever you want on it" (sections/build.js; a proposal there too). A pure function
// of the clock, so the count is right after a seek or a pressed pill. kick: how hard the figure is being counted right now (0..1), for its small swell.
// (round 63: the points come as dots that fly from the handset into the counter, five points each (reward.js draws them). at: when the first leaves;
// d: over how long they leave, closer together toward the end; from: where on the screen the thing was done; lands: when each one is in.)
let PLEAD = 0;   // (round 65: when no dot flies, the count begins this much sooner: there is nothing to wait for)
// (round 69, the owner: "it shouldn't have multiple stages of points": the 300 come once, when "Add to the Store" is pressed)
const FLY = 0.62, BURSTS = [{ at: SH.add + 0.12, d: 1.3, v: 300, n: 50, from: [360, 1031] }];
for (const b of BURSTS) { b.lands = Array.from({ length: b.n }, (_, j) => b.at + FLY + b.d * ((j + 0.5) / b.n) ** 0.7); b.end = b.at + FLY + b.d; }
const ptsAt = (t) => { let n = 0; for (const b of BURSTS) { if (t <= b.at + FLY) continue; if (t >= b.end) { n += b.v; continue; } const each = b.v / b.n; for (const l of b.lands) if (t >= l) n += each; } return n; };   // what has landed by now
const ptsBusy = (t) => BURSTS.some((b) => t > b.at + FLY - 0.05 && t < b.end + 0.12);   // dots are landing
// how much larger the figure stands right now: a knock for every dot that lands, and when the last one is in a swell that settles (the more points, the more)
const ptsKick = (t) => { let k = 0, pop = 0; for (const b of BURSTS) { if (t < b.at + FLY || t > b.end + 1.3) continue; for (const l of b.lands) { const x = t - l; if (x >= 0 && x < 0.6) k += Math.exp(-x / 0.1); } const x = (t - b.end) / 0.9; if (x > 0 && x < 1.4) pop += Math.sqrt(b.v / 200) * Math.exp(-x * 3.4) * Math.sin(x * 8.5); } return 0.05 * Math.min(k, 2.4) + 0.2 * pop; };
// the Store's sheet is the system's own picture, and its key says "Hand to the agent". The owner: simpler. The words are drawn over, in the key's own colour and letters.
let addCv = null, addOf = null, addHot = '';
const addPic = () => { const src = P.storeAdd; if (!ok(src)) return src; if (addOf !== src || addHot !== HOT) { try { addOf = src; addHot = HOT; addCv = addCv || document.createElement('canvas'); addCv.width = W; addCv.height = H; const g = addCv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, W, H);
    const key = g.getImageData(60, 1031, 1, 1).data; g.fillStyle = `rgb(${key[0]}, ${key[1]}, ${key[2]})`; g.fillRect(120, 990, 480, 84); font(g, fit(g, 'Hand to the agent', 337)); const say = 'Add to the Store', w = g.measureText(say).width, x0 = 360 - (w + 73) / 2;
    g.fillStyle = '#1c1c1c'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(say, x0, 1046); g.drawImage(src, 508, 1004, 62, 56, x0 + w + 19, 1004, 62, 56); } catch { addCv = null; return src; } } return addCv || src; };
// the counter: three windows, in each a strip of the figures 0 to 9 and 0 again, moved so that a figure rolls into the next as on a meter
const BLUR = (() => { if (typeof document === 'undefined') return []; document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[0, 1, 2].map((k) => `<filter id="odo-blur-${k}" x="-10%" y="-60%" width="120%" height="220%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0 0"/></filter>`).join('')}</svg>`); return [0, 1, 2].map((k) => document.querySelector(`#odo-blur-${k} feGaussianBlur`)); })();
const PTS = `<em class="agent-pts" aria-hidden="true"><span class="pts-in"><span class="odo">${'<span class="odo-d"><span class="odo-s">0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9<br>0</span></span>'.repeat(3)}</span><small>pt</small></span><span class="pts-track">${'<i></i>'.repeat(BURSTS.length)}</span></em>`;
// which view the stage takes after the app has closed: 5 Home (the new tile, the hold, the menu), 6 the Store, 7 its sheet, 8 the top of its list, 9 the whole handset while others arrive
const scLate = (t) => (t < SH.store + 0.1 ? 5 : t < SH.sheet - 0.2 ? 6 : t < SH.shut + 0.15 ? 7 : t < SH.others - 0.3 ? 8 : 9);

// one run: Home, the call, the agent's screen opening, the build, the app, Home again, and then the share act
// The liquid beside the side key is the picture's own (it stands 10 out of the edge, its flat part 48 high, its shoulders
// 27 long) and is drawn here from the first moment, so that nothing changes shape when it begins to move. A press makes it
// swell on a spring and come back; after the second it stays out and, as ONE outline, grows into the whole screen.
function run(c, t, S) {
  const { start, E, R } = S, talk = start === 'talk', open0 = talk ? TALK.open : SIDE.open, p = opened((t - open0) * (talk ? 400 : 430)), app = smooth((t - T.app) / 1.0), close = smooth((t - T.close) / 0.95), isOs = true, ts = isOs && t >= T.close && t < 34.5 ? t + 3.5 : t, held = OUT((ts - SH.touch) / 0.25) * (1 - OUT((ts - SH.lift) / 0.3));
  // the app goes into its tile as one shape: the whole screen draws together to the tile's place, the game going pale in it as it becomes the tile
  const morph = close > 0 && close < 1 ? () => { const k = close, rx = 24 * k, ry = 80 * k, rw = W - 48 * k, rh = lerp(H, 164, k), rr = 12 + 40 * Math.sin(Math.PI * Math.min(1, k * 1.3));
    c.save(); box(c, rx, ry, rw, rh, STUDIO ? lerp(66, 38, k) : rr); c.clip(); c.fillStyle = STUDIO ? '#f0f0f0' : dk('BOX'); c.fillRect(rx, ry, rw, rh); c.globalAlpha = 1 - smooth((k - 0.4) / 0.42); c.translate(rx, ry); c.scale(rw / W, rw / W); game(c, t + (S.gameOff || 0) - T.app, S.game); c.restore(); c.globalAlpha = 1; } : null;
  if (close > 0) { const osDone = STUDIO && isOs ? smooth(clamp((ts - SH.pick - 0.12) / 0.42)) : 0; if ((STUDIO && t < 34.5) || ts < SH.store + 0.9) home2(c, clamp((t - T.close) / 0.95), t, P.dark, !talk, held, morph, osDone); }
  // S.clear: the handset is seen through when the key is pressed. Then no Home is drawn (the screen is left empty, so the
  // handset's inside shows), nothing stands at the edge before the press, and the agent's screen comes out of that edge and
  // over the whole handset
  else if (app < 1) { const clear = S.clear && !talk; if (clear) c.clearRect(0, 0, W, H); else home(c, t, start);
    c.save();
    if (talk) { if (p > 0) { box(c, lerp(24, 0, p), lerp(1432, 0, p), lerp(672, W, p), lerp(128, H, p), lerp(14, 66, p)); c.fillStyle = mixc(HOT, NIGHT, (p - 0.1) / 0.16); c.fill(); } }
    else { const s1 = spring((t - SIDE.p1) / 0.7, 0.26) * (1 - OUT((t - SIDE.p1 - 0.22) / 0.6)), s2 = spring((t - SIDE.p2) / 0.7, 0.26), swell = Math.max(0, Math.min(1.15, Math.max(s1, s2))), out = clear ? 26 * swell : 10.4 + 12 * swell;
      c.scale(2, 2); bump(c, { out: lerp(out, 374, p), half: lerp(24 + 3 * swell, 440, p), shoulder: 27 + 8 * swell + 130 * Math.sin(Math.PI * p), cy: lerp(341, 400, p) }); c.scale(0.5, 0.5); c.fillStyle = clear && S.wave && S.wave !== 'black' ? mixc(S.wave === 'accent' ? HOT : '#f4f3ee', NIGHT, smooth((p - 0.52) / 0.44)) : p > 0 ? mixc('#000000', NIGHT, p * 1.5) : '#000'; if (!clear || out > 0.6 || p > 0) c.fill();   /* (S.white, round 93: over the handset seen through the liquid is light, a white wave, and darkens into the agent's screen as it settles) */
      if (p < 0.2 && (!clear || swell > 0.25)) { c.globalAlpha = 1 - p * 5; for (let i = -1; i <= 1; i++) dot(c, 2 * (360 - out * 0.56), 2 * (341 + i * 7), 2.7, HOT); c.globalAlpha = 1; } }
    // what is on the agent's screen is seen only near the end of the way, and comes a very little larger as it does
    const seen = OUT((p - 0.8) / 0.2); if (p > 0 && seen > 0) { c.clip(); const sc = 0.955 + 0.045 * seen; c.translate(360, 800); c.scale(sc, sc); c.translate(-360, -800); c.globalAlpha = seen; agentScreen(c, t, R); const sink = INOUT((t - T.app + 0.55) / 0.6); if (sink > 0) { c.globalAlpha = sink; c.fillStyle = NIGHT; c.fillRect(0, 0, W, H); } }
    c.restore(); c.globalAlpha = 1;
    // the dots in the upper corners, over whatever is under them
    if (!STUDIO && (!clear || p > 0.06)) { c.save(); c.scale(2, 2); if (EDGEWAY === 'liquid' && !STUDIO) E.liquid(c, '#000'); else E.draw(c, p > 0.9 || clear ? NTEXT : INK, HOT); c.restore(); } }
  if (app > 0 && close <= 0) { c.save(); const sc = 0.965 + 0.035 * app; c.translate(360, 800); c.scale(sc, sc); c.translate(-360, -800); c.globalAlpha = app; game(c, t + (S.gameOff || 0) - T.app, S.game); c.restore(); c.globalAlpha = 1; }

  // (with the screen left empty at the start, Home goes out softly before the round begins again)
  if (close > 0) { if (!isOs) note(c, `${APP} is on Home`, OUT((t - T.home) / 0.5) * (1 - OUT((t - SH.t0 + 0.3) / 0.5))); share(c, ts);
    if (S.clear && !talk && t > T.len - 1.7) { c.save(); c.globalCompositeOperation = 'destination-in'; c.fillStyle = `rgba(0, 0, 0, ${(1 - INOUT((t - (T.len - 1.7)) / 1.5)).toFixed(3)})`; c.fillRect(0, 0, W, H); c.restore(); } }
}

export function agentDemo(root) {
  const S = { start: 'side', E: edge(33), R: ring(90) }; S.R.view = 'list'; S.R.bars = { h: new Array(WAVE).fill(0), l: 0, acc: 0 }; S.R.talk = 'left'; let t = still ? T.app + 3.4 : 0, xr = false, zm = 'wide', scrub = null, holdAt = null, rate = 1, rateTo = 1, on = -1, shown = '', steps = STEPS(S.start), gains = false, odo = [], ptsEl = null, plusEl = null, plusWas = '', track = [], trackWas = [], ptsWas = -1, kickWas = -1, ptsNow = 0, ptsVel = 0, swell = 0, ptsIn = null, ptsSize = 0, blurWas = ['', '', ''], posWas = [0, 0, 0], spd = [0, 0, 0], act = 0, wantAct = 0, swapping = false, feedN = -1; const agSteps = STEPS(S.start);
  try { const q = new URLSearchParams(location.search), v = null, s = null, b = null; {   /* (settled: called with the side key, the build as a list, the built phone; what was once chosen for them is no longer read) */ const z0 = q.get('agent-zoom') || localStorage.getItem('violet-agent-zoom2'); if (['near', 'wide', 'close'].includes(z0)) zm = z0; } if (s === 'talk' || s === 'side') S.start = s; if (b === 'code' || b === 'list') S.R.view = b; } catch { /* no store */ }
  const list = $('#agent-steps', root), sets = $$('.agent-set', root); let keys = [], says = [], rail = null; const time = $('#agent-time', root), clockEl = time && $('.agent-clock span', time), dotsEl = time && $('.agent-dots', time), pauseEl = time && $('.agent-pause', time); let dots = [], paused = false;
  if (pauseEl) pauseEl.addEventListener('click', () => { paused = !paused; pauseEl.setAttribute('aria-pressed', String(paused)); pauseEl.setAttribute('aria-label', paused ? 'Play the run' : 'Pause the run'); });
  const measure = () => { if (!list) return; for (const k of keys) { const b = k.querySelector('b'); if (b && b.offsetWidth) k.style.setProperty('--w', `${Math.ceil(b.offsetLeft + b.offsetWidth + (parseFloat(getComputedStyle(k).paddingRight) || 0))}px`); } if (ptsEl && ptsEl.offsetHeight) list.style.setProperty('--pts-h', `${ptsEl.offsetHeight}px`); };
  if (list) { new ResizeObserver(measure).observe(list); document.fonts.ready.then(measure); }
  const fill = (a = act) => { act = a; steps = gains ? GAINS : a ? SHARE : STEPS(S.start); if (!list) return; list.innerHTML = steps.map((p, i) => `<li><button type="button" class="agent-step${p.pts ? ' has-pts' : ''}" data-i="${i}"><i aria-hidden="true">${i + 1 + (a && !gains ? 4 : 0)}</i><b>${p.short ? `<span class="n-l">${p.name}</span><span class="n-s">${p.short}</span>` : p.name}</b>${p.pts ? PTS : ''}<p><span></span></p></button></li>`).join('');
    ptsEl = $('.agent-pts', list); plusEl = null; ptsIn = $('.pts-in', list); ptsNow = ptsAt(t + PLEAD); ptsVel = 0; ptsSize = 0; blurWas = ['', '', '']; track = $$('.pts-track i', list); trackWas = []; odo = $$('.odo-s', list); ptsWas = -1; kickWas = -1;
    keys = $$('.agent-step', list); says = $$('.agent-step p span', list); if (time) { $('.agent-bar', time).innerHTML = `<b></b>${steps.slice(1).map((p) => `<i style="left:${((p.at / T.len) * 100).toFixed(2)}%"></i>`).join('')}`; rail = $('.agent-bar b', time); if (dotsEl) { dotsEl.innerHTML = steps.map(() => '<i><u></u></i>').join(''); dots = $$('i', dotsEl); } } says.forEach((el, i) => { el.textContent = steps[i].text(steps[i].at); }); on = -1; shown = ''; measure(); };
  // a step's plate takes the run to that step: the picture on the screen passes softly from where it was to where it is now
  // (the old picture is kept for a moment and fades as the new one comes; the handset itself goes to its new place by its own ease)
  let lastC = null, snapCv = null, xf = 1, api = null;
  if (list) list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i;
    if (lastC && !still) { if (!snapCv) { snapCv = document.createElement('canvas'); snapCv.width = W; snapCv.height = H; } const sx = snapCv.getContext('2d'); sx.clearRect(0, 0, W, H); sx.drawImage(lastC.canvas, 0, 0); xf = 0; }
    t = steps[i].at + 0.01; paused = false; if (pauseEl) pauseEl.setAttribute('aria-pressed', 'false'); if (api && api.onStep) api.onStep(gains ? (i ? 4 : 0) : act ? 4 : i); });
  const show = () => { root.dataset.phone = xr ? 'x-ray' : 'built'; root.dataset.start = S.start; for (const set of sets) $$('button', set).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.to === (set.dataset.k === 'start' ? S.start : set.dataset.k === 'build' ? S.R.view : set.dataset.k === 'zoom' ? zm : xr ? 'x-ray' : 'built')))); };
  for (const set of sets) set.addEventListener('click', (e) => { const b = e.target.closest('button[data-to]'); if (!b) return; if (set.dataset.k === 'start') { S.start = b.dataset.to; t = 0; fill(); } else if (set.dataset.k === 'build') { S.R.view = b.dataset.to; t = T.send - 0.4; } else if (set.dataset.k === 'zoom') { zm = b.dataset.to; t = 0; } else xr = b.dataset.to === 'x-ray'; try { localStorage.setItem(`violet-agent-${set.dataset.k === 'zoom' ? 'zoom2' : set.dataset.k}`, b.dataset.to); } catch { /* private window */ } show(); });
  fill(); show(); root.dataset.act = '0'; root.dataset.swap = '0';
  // Other people's apps, beside the handset, as they arrive in the Store: each a small plate with the app's picture of dots, its
  // name and who made it (as a photograph, as a name, or both: the setting "makers"). The names are made up, as the leaderboard's
  // are; the photographs are that board's placeholders (public/people, not in the repository: without them a mark of dots stands).
  const feedEl = $('#agent-feed', root), EXN = ['emre.k', 'maya-r', 'anika.s', 'tobi-w', 'lucia.m', 'kenji-o', 'sam.ade', 'ines-p', 'hao.l', 'nora-v']; let cards = [], FACES = [];
  const svgDots = (rows) => `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" aria-hidden="true">${rows.map((row, j) => [...row].map((ch, i) => (ch === '#' ? `<circle cx="${i + 0.5}" cy="${j + 0.5}" r="0.38"/>` : '')).join('')).join('')}</svg>`;
  const markRows = (name) => { let h = 2166136261; for (const ch of name) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0; return Array.from({ length: 5 }, (_, j) => Array.from({ length: 5 }, (_, x) => { const i = x < 3 ? x : 4 - x; return (h >> (j * 3 + i)) & 1 || (i === 2 && j === 2) ? '#' : '.'; }).join('')); };
  const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const TODAY = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });   // (they arrive as you watch: the day is today)
  const buildFeed = () => { if (!feedEl) return; feedEl.innerHTML = FEED.map((a, i) => { const f = FACES[EXN.indexOf(a.by)], face = a.mine ? '<i class="feed-face feed-you"></i>' : f ? `<i class="feed-face"><img src="${esc(f.src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" style="object-position:${esc(f.pos || '50% 24%')}" onerror="this.remove()"></i>` : `<i class="feed-face feed-mark">${svgDots(markRows(a.by))}</i>`;
      return `<div class="feed-card${a.mine ? ' mine' : ''}" style="--i:${i}"><i class="feed-icon">${svgDots(a.icon || markRows(a.name))}</i><span class="feed-txt"><b>${esc(a.name)}</b><span>${TODAY}</span></span><span class="feed-by">${face}<span>${esc(a.by)}</span></span></div>`; }).join(''); cards = $$('.feed-card', feedEl); feedN = -1; };
  const feed = (n) => { if (!feedEl) return; cards.forEach((el, i) => { el.classList.toggle('in', i < n); el.style.setProperty('--age', Math.max(0, n - 1 - i)); }); feedEl.style.setProperty('--n', n); };
  buildFeed(); fetch('/people/list.json').then((r) => (r.ok ? r.json() : [])).then((l) => { if (Array.isArray(l) && l.length) { FACES = l; buildFeed(); } }).catch(() => {});
  const step = () => { let i = 0; for (let k = 0; k < steps.length; k++) if (t >= steps[k].at) i = k; return i; };
  api = {
    onStep: null,   // the page hears which step was asked for
    points: { bursts: BURSTS, fly: FLY, get lead() { return PLEAD; } },   // for the page: the dots of the points (reward.js)
    layout() {},
    // what the page's settings say: where the ring stands while it listens
    opt(o) { if (o.ptsfx) { const l = o.ptsfx === 'roll' || o.ptsfx === 'track' ? FLY - 0.14 : 0; if (l !== PLEAD) { PLEAD = l; ptsWas = -1; requestAnimationFrame(measure); } } if (o.says && (o.says === 'benefits') !== gains) { gains = o.says === 'benefits'; fill(wantAct); } if (o.talk) S.R.talk = o.talk; if ('clear' in o) S.clear = !!o.clear; if (o.game) { S.game = o.game; S.R.game = o.game; } },
    // seek(v): the page leads the run (v the moment it should stand at; null gives it back to the clock). marks(): where the run's parts begin
    // hold(v): the run goes no further than the moment v (the agent open and listening) until it is let go with hold(null):
    // so nothing is said or built while the handset is still on its way
    hold(v) { holdAt = v; },
    // pace(v): how fast the clock goes (1 as it is; more when the reader is ahead of the run and it has to come after them)
    pace(v) { rateTo = v; },
    seek(v) { scrub = v; }, restart() { if (!still) t = 0; },
    // end(): the run is taken to its last moments (the way out "end"): the picture passes softly, as when a step's plate is pressed
    end() { if (lastC && !still) { if (!snapCv) { snapCv = document.createElement('canvas'); snapCv.width = W; snapCv.height = H; } const sx = snapCv.getContext('2d'); sx.clearRect(0, 0, W, H); sx.drawImage(lastC.canvas, 0, 0); xf = 0; } t = Math.max(t, T.len - 1.85 - 0.6); paused = false; }, marks() { return { miss: SH.miss, mpick: SH.mpick, g0: 0.22, g1: agSteps[1].at + 1.3, g2: T.send - 0.2, g3: T.app - 0.25, home: T.home + 1.4, menu: SH.menu + 0.5, typed: SH.typed, mine: SH.mine + 0.5, others: SH.others, hold: agSteps[1].at + 0.6, far: S.start === 'talk' ? TALK.open + 0.7 : SIDE.far, send: T.send, app: T.app, close: T.close, end: T.len - 1.85 }; },
    tick(dt, go) { if (xf < 1) xf = Math.min(1, xf + (dt || 0.016) / 0.5); if (scrub != null && !still) t += (scrub - t) * (1 - Math.exp(-(dt || 0.016) / 0.14)); else if (go && !still && !paused && !(holdAt != null && t >= holdAt)) { rate += (rateTo - rate) * (1 - Math.exp(-dt / 0.35)); t += dt * rate * (S.game === 'raid' ? 1 - 0.35 * smooth((t - T.app) / 0.3) * (1 - smooth((t - T.app - RAID.over + 0.04) / 0.25)) : 1);   /* (the shooter is played at 0.65 of the clock: at 0.5 it was 2 s longer than the owner wanted) */ if (holdAt != null && t > holdAt) t = holdAt; if (t >= T.len) t = 0; } if (!(t >= 0 && t < T.len)) t = 0;
      // the system's own dots and ring follow the run: called, listening (your voice), thinking, still
      const called = S.start === 'talk' ? TALK.press : SIDE.p2, v = voice(t);
      if (t < called || t >= T.app) S.E.set('idle'); else if (t < T.send) S.E.set('listening'); else if (t < T.built) S.E.set('thinking'); else S.E.set('listening');
      { const B = S.R.bars; B.acc += dt || 0.016; while (B.acc >= 0.08) { B.acc -= 0.08; B.l += ((t < T.send ? v : 0) - B.l) * 0.35; B.h.push(B.l); B.h.shift(); } }
      S.E.push(0, v); S.R.set(t < T.say ? 'idle' : t < T.send ? 'listen' : t < T.built ? 'think' : 'idle'); S.R.push(v); S.E.step(dt || 0.016); S.R.step(dt || 0.016);
      // the second act: when the run comes to it, what stands beside the handset goes softly and comes back as its steps
      { const want = t >= SH.t0 ? 1 : 0; if (want !== wantAct) { wantAct = want; root.dataset.act = want; } if (gains) act = wantAct;   /* (the three pills stand through both acts: nothing is exchanged) */ else if (act !== wantAct && !swapping && list) { swapping = true; root.dataset.swap = '1'; setTimeout(() => { fill(wantAct); root.dataset.swap = '0'; swapping = false; }, still ? 0 : 480); }
        const n = arrived(t); if (n !== feedN) { feedN = n; feed(n); } const oth = t >= SH.typed + 0.2 ? '1' : '0';   /* (well before the first card: also when the run is hurried by the scroll) */ if (root.dataset.others !== oth) root.dataset.others = oth; }
      const i = step(), end = i < steps.length - 1 ? steps[i + 1].at : act || gains ? T.len : SH.t0, p = clamp((t - steps[i].at) / (end - steps[i].at));
      if (i !== on) { on = i; keys.forEach((k, j) => { k.classList.toggle('on', j === i); k.classList.toggle('was', j < i); }); dots.forEach((d, j) => { d.classList.toggle('on', j === i); d.classList.toggle('was', j < i); }); }
      const say = steps[i].text(t); if (say !== shown && says[i]) { shown = say; says[i].textContent = say; }
      // the points: each window's strip stands at its figure; the last one runs with the count, and one before it turns only while the one after it passes from 9 to 0
      // the points. The figure follows what has landed in one soft movement (its distance falls by the same share in every moment), so it runs fast
      // while dots land and comes to rest by itself. A window's strip stands at its figure; the tens and the hundreds turn over while the place under
      // them goes through its last third, not in its last instant. While a strip runs it is blurred along its way, the more the faster (an SVG filter
      // that blurs downward only); at rest no filter is on it. The swell is one slow breath: 4 % while dots land, back when they have.
      if (ptsEl) { const want = ptsAt(t + PLEAD), step = dt || 0.016; let v = ptsNow; if (want < ptsNow - 0.5 || still) { v = want; ptsVel = 0; } else for (let left = Math.min(step, 0.1); left > 0; left -= 0.008) { const h = Math.min(0.008, left); ptsVel += (121 * (want - v) - 22 * ptsVel) * h; v += ptsVel * h; } if (Math.abs(want - v) < 0.02 && Math.abs(ptsVel) < 0.6) { v = want; ptsVel = 0; } const speed = Math.abs(v - ptsNow) / step; ptsNow = v;
        if (track.length) { let acc = 0; BURSTS.forEach((b, k) => { const f = clamp((v - acc) / b.v).toFixed(3); acc += b.v; if (f !== trackWas[k]) { trackWas[k] = f; track[k].style.setProperty('--f', f); } }); }
        if (v !== ptsWas) { ptsWas = v; const turn = (x, from) => softer((x - from) / (1 - from)), u = v % 10, ten = (v / 10) % 10, hun = (v / 100) % 10, pos = [Math.floor(hun) + turn(hun % 1, 0.7), Math.floor(ten) + turn(ten % 1, 0.62), u];
          odo.forEach((s, k) => { const d = Math.abs(pos[k] - posWas[k]); spd[k] = Math.min(d, 10 - d) / step; posWas[k] = pos[k]; s.style.transform = `translate3d(0, ${(-pos[k] / 11 * 100).toFixed(3)}%, 0)`; const off = k === 0 ? v < 70 : k === 1 ? v < 6.2 : false; if (s.parentNode.hidden !== off) s.parentNode.hidden = off; }); } else spd[0] = spd[1] = spd[2] = 0;
        { const size = ptsSize || (ptsSize = (odo[2] && odo[2].parentNode.offsetHeight) || 56); odo.forEach((s, k) => { const sd = Math.min(6, (spd[k] * size) / 60 / 3.2), key = sd < 0.35 || speed < 1 ? '' : sd.toFixed(1); if (key !== blurWas[k]) { blurWas[k] = key; if (key) BLUR[k].setAttribute('stdDeviation', `0 ${key}`); s.style.filter = key ? `url(#odo-blur-${k})` : ''; s.style.opacity = key ? (1 - 0.07 * sd).toFixed(2) : ''; } }); }   /* (a strip that runs is also a little paler, so it reads as a streak, not as a bar) */
        swell += ((ptsBusy(t + PLEAD) ? 0.04 : 0) - swell) * (1 - Math.exp(-step / 0.24)); const kick = Math.round(swell * 2000) / 2000; if (kick !== kickWas && ptsIn) { kickWas = kick; ptsIn.style.transform = kick ? `scale(${1 + kick})` : ''; }
        const gn = root.dataset.pills === '0' ? 0 : t >= SH.miss - 0.3 ? 4 : t >= SH.others + 0.3 ? 3 : t >= SH.t0 ? 2 : 1; if (root.dataset.gains !== String(gn)) root.dataset.gains = gn; }
      if (rail) rail.style.transform = `scaleX(${(t / T.len).toFixed(4)})`; if (dots[i]) dots[i].firstChild.style.transform = `scaleX(${p.toFixed(3)})`; const sec = stamp(t); if (clockEl && clockEl.textContent !== sec) clockEl.textContent = sec; },
    draw(c) { lastC = c; c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; run(c, t, S); c.globalAlpha = 1;
      if (xf < 1 && snapCv) { const k = xf * xf * (3 - 2 * xf); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.fillStyle = `rgba(0,0,0,${k.toFixed(3)})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k; c.drawImage(snapCv, 0, 0); c.restore(); c.globalAlpha = 1; } },
    // built, or seen through: seen through, the call sends light to the main chip and on, and the screen comes up with it
    view() { if (!xr) return { scan: 0, face: 0, sel: null }; const a = S.start === 'talk' ? TALK.press : SIDE.p1, lit = OUT((t - a) / 0.6) * (1 - OUT((t - a - 2.6) / 1.0)); return { scan: 1, face: 0.22 + 0.78 * OUT((t - a - 0.3) / 1.4), sel: lit > 0.01 ? [4, 1, INOUT((t - a - 0.5) / 1.0), lit] : null }; },
    // for the stage: how near it is to the side key (1 near, 0 the whole handset), how far the key is in, and the two rings of the two presses
    stage() { const called = t >= (S.start === 'talk' ? TALK.press : SIDE.p2) + 0.25, a1 = agSteps[1].at, late = { act: wantAct, pills: SHARE.reduce((n, p) => n + (t >= p.at ? 1 : 0), 0) }, ph = still ? 4 : t < a1 ? 0 : t < a1 + 1.1 ? 1 : t < T.send ? 2 : t < T.app ? 3 : 4;   // ph: 0 before the agent is there, 1 it has been called, 2 you speak, 3 it builds, 4 the app
      if (S.start === 'talk' || still) return { near: 0, press: 0, r1: 1, r2: 1, hint: 0, finger: 0, zoom: 1, wake: 1, called, ph, tapped: true, t, ...late, sc: t < T.say - 0.4 ? 1 : t < T.send ? 2 : t < T.app ? 3 : t < T.close ? 4 : scLate(t) };
      const dip = (a) => { const u = Math.sin(clamp((t - a) / 0.44) * Math.PI); return u * u; }, tap = (a) => OUT(clamp((t - a) / 0.95)), back = INOUT((t - (T.len - 1.7)) / 1.7), settle = (x) => { if (x <= 0) return 0; const g = (tau) => 1 - (1 + x / tau) * Math.exp(-x / tau); return 0.7 * g(0.36) + 0.3 * g(1.2); };
      return { near: Math.max(1 - settle(t - SIDE.far), back), zoom: zm === 'wide' ? 0.55 : zm === 'close' ? 1.24 : 1, ph, tapped: t >= SIDE.far, t, ...late, sc: t < SIDE.far ? 0 : t < T.say - 0.4 ? 1 : t < T.send ? 2 : t < T.app ? 3 : t < T.close ? 4 : scLate(t), wake: Math.min(S.clear ? smooth((t - SIDE.p2 - 0.05) / 0.9) : OUT((t - SIDE.p1 + 0.04) / 0.8), 1 - back), lit: S.clear ? OUT((t - SIDE.p1 + 0.1) / 0.3) : 0, called, press: Math.max(dip(SIDE.p1), dip(SIDE.p2)), r1: tap(SIDE.p1), r2: tap(SIDE.p2), hint: t < SIDE.far ? 1 : 0, finger: OUT((t - SIDE.p1 + 1.05) / 0.8) * (1 - OUT((t - SIDE.p2 - 0.45) / 0.6)) }; },
  };
  return api;
}

// for checking by eye: one moment of the run on a canvas of its own (the dots and the ring stand still in it)
export function frameAt(t, start = 'side', view = 'list', talk = 'left', game = 'maze') {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), S = { start, E: edge(33), R: ring(90) }; S.R.view = view; S.R.bars = { h: Array.from({ length: WAVE }, (_, i) => (i < 5 ? 0 : 0.5 + 0.45 * Math.sin(i * 1.7) * Math.sin(i * 0.6))), l: 0.34, acc: 0 }; S.R.talk = talk; S.game = game; S.R.game = game;
  S.E.set(t < T.send ? 'listening' : 'thinking'); S.R.set(t < T.say ? 'idle' : t < T.send ? 'listen' : 'think'); for (let i = 0; i < 30; i++) { S.E.push(0, 0.4); S.R.push(0.4); S.E.step(0.016); S.R.step(0.016); }
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; run(c, t, S); return cv;
}

// (round 77) the run's screen for any page: const play = screenPlayer(); play(ctx, t) draws the screen at the run's moment t (0 … RUNTIMES.len)
// into a 720 × 1600 context (the handset's own screen, or any canvas of that size)
// (round 96) the leaderboard: everyone who builds Violet (an example, as on the page), you among them. t: seconds since it came.
// Its moments are BOARD_T, which the page shares: your points come from outside as dots (n of them, the first landing at start + fly,
// then one every gap), your row goes over the one above it at scoop, the key at the foot is pressed at press.
export const BOARD_T = { n: 16, start: 1.0, gap: 0.12, fly: 0.75, scoop: 3.95, scoop2: 4.9, key: 6.3, press: 8.6, len: 9.9 };   /* (round 99: scoop, scoop2: past the one above, then past the next) */   /* (key: the view goes to the key at the foot) */
// (round 97) what a page may ask of the screens: the app you made in the accent wherever it is shown (MINE); portraits drawn as negatives,
// because a light grade turns the screen's dark and light round and they must come out of it as they are (NEG)
let MINE = false, MINE0 = false, NEG = false; export function setMineTint(v) { MINE0 = !!v; const nm = MINE0 && !STUDIO; if (MINE !== nm) { MINE = nm; bumpAsset(); } } export function setScreenNeg(v) { if (NEG !== !!v) { NEG = !!v; bumpAsset(); } }
const ME = 4, BOARD = [['emre.k', 5300], ['maya-r', 3700], ['anika.s', 2425], ['tobi-w', 2325], ['you', 2200],   /* (round 98: your 300 take you two places up, from fifth to third) */ ['lucia.m', 1525], ['kenji-o', 1200], ['sam.ade', 975], ['ines-p', 775], ['hao.l', 650], ['nora-v', 475], ['dmitri.z', 350], ['priya-n', 300]];
const ORD = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
// the portraits: the placeholders of the page's own leaderboard (public/people/list.json; not in the repository, and then there are none)
const FACES = []; let facesAsked = false;
function askFaces() { if (facesAsked || typeof fetch === 'undefined') return; facesAsked = true;
  fetch('/people/list.json').then((r) => (r.ok ? r.json() : [])).then((l) => { (Array.isArray(l) ? l : []).slice(0, 14).forEach((f, i) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.addEventListener('load', bumpAsset, { once: true }); im.src = f.src; const [px = '50%', py = '50%'] = String(f.pos || '').split(' '); FACES[i] = { im, px: parseFloat(px) / 100 || 0.5, py: parseFloat(py) / 100 || 0.5, zoom: f.zoom || 1 }; }); }).catch(() => {}); }
export function preloadFaces() { askFaces(); }
// (round 100) a portrait is cut, greyed (and turned for a light grade) once and kept: doing it every frame cost several ms a frame
function face(c, f, x, y, sz, letter, me) { if (f && ok(f.im)) { const key = `${NEG ? 1 : 0}|${sz}`; f.cvs = f.cvs || {}; let cv = f.cvs[key];
    if (!cv) { cv = f.cvs[key] = document.createElement('canvas'); const px = Math.round(sz * 2); cv.width = cv.height = px; const g = cv.getContext('2d'); g.scale(2, 2); box(g, 0, 0, sz, sz, sz * 0.2); g.clip(); const k = Math.max(sz / f.im.naturalWidth, sz / f.im.naturalHeight) * f.zoom, dw = f.im.naturalWidth * k, dh = f.im.naturalHeight * k; try { g.filter = NEG ? 'grayscale(1) invert(1)' : 'grayscale(1)'; } catch { /* in its colours then */ } try { g.drawImage(f.im, (sz - dw) * f.px, (sz - dh) * f.py, dw, dh); } catch { /* a picture that may not be drawn: the letter stands in */ f.im = null; } }
    if (f.im) { c.drawImage(cv, x, y, sz, sz); return; } }
  c.save(); box(c, x, y, sz, sz, sz * 0.2); c.fillStyle = dk('FIELD'); c.fill(); c.fillStyle = me ? HOT : dk('INK2'); font(c, sz * 0.46, 400); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(letter, x + sz / 2, y + sz / 2 + 2); c.restore(); }
const FAR = {};
// (round 203) the OS's leaderboard (capture-os.mjs: 13 rows of 86 points, 90 apart from 272; you in the fourth row). You come in lower and
// climb to that row as your points land: the rows are the picture's own, moved
// (round 210, the owner: the numbers have to add up, and "it should say @you … the third place was Leanderlorenzo and was taken over by you") the OS's
// leaderboard (its picture: the page, the pills, the faces), its words drawn here: you come in fifth at 4,380 pt, the points you earned land and
// you pass @tovalind (4,410) and @Leanderlorenzo (4,620) to stand third at 4,680; the figure at the top always counts to the next one above you
const BROWS = [['nskpaun', 26176, 0], ['wonderdawg', 8686, 1], ['Leanderlorenzo', 4620, 3], ['tovalind', 4410, 2], ['okonkwo-e', 3275, 4]], YOU0 = 4380, YOU1 = 4680;
function boardOS(c, t) { const im = osPic('board'); if (!ok(im)) return false; const B = BOARD_T, PH = im.naturalHeight * (W / im.naturalWidth), top = 540, foot = H - 168, y0 = 544, P = 180, rowsY = (j) => y0 + j * P;
  // (round 213, "moving up is janky": one even climb) the points come in over the whole run; each pass is its own soft move of 0.9 s, begun as your points reach the one above
  const cl = softer(clamp((t - B.start - 0.3) / 2.6)), pts = Math.round(lerp(YOU0, YOU1, cl)), p1 = smooth(clamp((pts - 4395) / 30)), p2 = smooth(clamp((pts - 4605) / 30)), at = 4 - 2 * cl, lift = Math.sin(Math.PI * cl);
  const grey = '#f0f0f0', ink = '#000000';
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.drawImage(im, 0, 0, W, top, 0, 0, W, top);
  // the figure: the points still to come to pass the one above you
  { const [nm, v] = pts < 4410 ? ['tovalind', 4410] : pts < 4620 ? ['Leanderlorenzo', 4620] : ['wonderdawg', 8686]; pointsHead(c, 0, pts, `your points, ${(v - pts).toLocaleString('en-US')} more to pass @${nm}`); }   /* (round 214: the figure is your points; under it what it takes to pass the next one) */
  const row = (y, place, name, v, face, me) => { c.save(); box(c, 16, y, 688, 172, 40); c.clip(); c.fillStyle = me ? '#e6e6e6' : grey; c.fillRect(16, y, 688, 172);
      if (face != null) { c.save(); c.beginPath(); c.arc(600, y + 86, 46, 0, Math.PI * 2); c.clip(); c.drawImage(im, 554, rowsY(face) + 40, 92, 92, 554, y + 40, 92, 92); c.restore(); } else { c.fillStyle = ink; c.beginPath(); c.arc(600, y + 86, 44, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ffffff'; font(c, 34, 400, SFONT); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Y', 600, y + 88); }
      c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = ink; font(c, 64, 300, SFONT); c.fillText(String(place), 100, y + 110);
      c.textAlign = 'left'; font(c, 27, 400, SFONT); c.fillText('@' + name, 205, y + 66); font(c, 46, 300, SFONT); const vs = v.toLocaleString('en-US'); c.fillText(vs, 205, y + 124); c.fillText('pt', 205 + c.measureText(vs).width + 10, y + 124); c.restore(); };
  c.save(); c.beginPath(); c.rect(0, top, W, foot - top); c.clip();
  BROWS.forEach(([nm, v, face], n) => { const slot = n + clamp(n + 1 - at), y = rowsY(slot); row(y, Math.round(slot) + 1, nm, v, face, false); });
  for (let j = 5; j < 8; j++) { const y = rowsY(j + 1); c.drawImage(im, 0, rowsY(j), W, 172, 0, y, W, 172); c.fillStyle = grey; c.fillRect(40, y + 36, 110, 100); c.fillStyle = ink; font(c, 64, 300, SFONT); c.textAlign = 'center'; c.fillText(String(j + 2), 100, y + 110); c.textAlign = 'left'; }
  { const my = rowsY(at), g = 1 + 0.012 * lift; c.save(); c.translate(360, my + 86); c.scale(g, g); c.translate(-360, -(my + 86)); row(my, Math.round(at) + 1, 'you', pts, null, true); c.restore(); }
  c.restore(); c.drawImage(im, 0, PH - 168, W, 168, 0, foot, W, 168); osSeg(c, 1); return true; }
function boardScreen(c, t) { if (STUDIO) { if (!boardOS(c, t)) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); } return; } askFaces(); const B = BOARD_T, cMain = c; c.fillStyle = dk('G'); c.fillRect(0, 0, W, H); if (ok(P.store)) c.drawImage(P.store, 0, 0, W, 96, 0, 0, W, 96);
  c.fillStyle = dk('INK'); c.textBaseline = 'alphabetic'; if (STUDIO) { c.textAlign = 'center'; font(c, 30); c.fillText('Leaderboard', 360, 150); font(c, 26); c.fillStyle = dk('INK2'); c.fillText('Everyone who builds Violet', 360, 206); } else { font(c, 62, 300); c.textAlign = 'left'; c.fillText('Leaderboard', 48, 168); font(c, 30); c.fillStyle = dk('INK2'); c.fillText('Everyone who builds Violet', 48, 222); } c.textAlign = 'left';
  let landed = 0, last = -9; for (let q = 0; q < B.n; q++) { const at = B.start + q * B.gap + B.fly, k = clamp((t - at) / 0.1); landed += k; if (k > 0) last = at; }
  const pts = Math.round(2200 + (300 * landed) / B.n), pulse = last > 0 && landed < B.n + 1 ? Math.exp(-(t - last) * 9) : 0, ux = clamp((t - B.scoop) / 1.5), up = ux * ux * ux * (ux * (6 * ux - 15) + 10), up1 = smooth(clamp((up - 0.08) / 0.5)), up2 = smooth(clamp((up - 0.46) / 0.5)), hit = t - B.scoop - 1.5, lift = Math.sin(Math.PI * ux);   /* (round 100: one movement past both, begun and ended softly; each of the two gives way as it is passed) */
  const rowY = (k) => (k === 0 ? 268 : 418 + (k - 1) * 104), rowH = (k) => (k === 0 ? 136 : 92);   /* (round 97: more room between the rows) */
  const row = (i, y, cx) => { const c = cx || cMain, [name, p0] = BOARD[i], me = name === 'you', first = i === 0, h = rowH(first ? 0 : 1), inn = cx ? 1 : sp(t - 0.1 - 0.035 * i, 1, 0.45); if (inn <= 0) return;
    const place = me ? (up > 0.75 ? 3 : up > 0.28 ? 4 : 5) : i === 3 ? (up1 > 0.5 ? 5 : 4) : i === 2 ? (up2 > 0.5 ? 4 : 3) : i + 1, far = place > 10;
    if (far && !cx) { const key = `${NEG ? 1 : 0}|${dk('BOX')}|${HOT}|${FACES[i > ME ? i - 1 : i] && ok(FACES[i > ME ? i - 1 : i].im) ? 1 : 0}`; let cv = FAR[i]; if (!cv || cv.k !== key) { cv = FAR[i] = document.createElement('canvas'); cv.width = 720 * 2; cv.height = 150 * 2; cv.k = key; const g = cv.getContext('2d'); g.scale(2, 2); try { g.filter = 'blur(5px)'; } catch { /* unblurred then */ } row(i, 24, g); }
      c.save(); c.globalAlpha = clamp(inn * 1.4) * 0.6; c.drawImage(cv, 0, y - 24 + (1 - inn) * 46, 720, 150); c.restore(); return; }
    c.save(); c.globalAlpha = clamp(inn * 1.4); c.translate(0, (1 - inn) * 46);
    if (me && lift > 0.002) { const g = 1 + 0.024 * lift; c.translate(360, y + h / 2); c.scale(g, g); c.translate(-360, -(y + h / 2)); }
    if (STUDIO) {   /* (round 202) the OS's leaderboard (Faceplate owner-missions-board): tiles alike, the place as a figure, the name and its points, the face at the right; yours a tone darker */
      box(c, 24, y, 672, h, 38); c.fillStyle = dk(me ? 'FILL' : 'BOX'); c.fill(); if (me && hit > 0 && hit < 0.7) { c.globalAlpha *= 0.3 * (1 - hit / 0.7) ** 2; c.fillStyle = dk('INK'); box(c, 24, y, 672, h, 38); c.fill(); c.globalAlpha = clamp(inn * 1.4); }
      const cy = y + h / 2, fs = first ? 76 : 58; c.textBaseline = 'alphabetic'; c.textAlign = 'center'; font(c, first ? 54 : 44, 300, SROUND); c.fillStyle = dk('INK'); c.fillText(String(place), 84, cy + (first ? 19 : 15));
      c.textAlign = 'left'; font(c, first ? 32 : 28); c.fillText(me ? '@you' : '@' + name, 150, cy - 4); font(c, (first ? 30 : 26) * (me ? 1 + 0.07 * pulse : 1)); c.fillStyle = dk('INK2'); c.fillText(`${(me ? pts : p0).toLocaleString('en-US')} pt`, 150, cy + (first ? 34 : 28));
      face(c, me ? null : FACES[i > ME ? i - 1 : i], 664 - fs, cy - fs / 2, fs, name[0].toUpperCase(), me); c.restore(); return; }
    box(c, 24, y, 672, h, 14); c.fillStyle = dk(first ? 'FILL' : 'BOX'); c.fill(); if (me) { c.strokeStyle = HOT; c.lineWidth = 4 + 3 * Math.max(pulse, lift); box(c, 26, y + 2, 668, h - 4, 12); c.stroke(); if (hit > 0 && hit < 0.7) { c.globalAlpha *= 0.3 * (1 - hit / 0.7) ** 2; c.fillStyle = HOT; box(c, 24, y, 672, h, 14); c.fill(); c.globalAlpha = clamp(inn * 1.4); } }
    const cy = y + h / 2, fs = first ? 92 : 64; c.textBaseline = 'middle'; c.textAlign = 'left'; font(c, first ? 34 : 28); c.fillStyle = first || me ? dk('INK') : dk('INK2'); c.fillText(ORD(place), 52, cy + 1);
    face(c, me ? null : FACES[i > ME ? i - 1 : i], 144, cy - fs / 2, fs, name[0].toUpperCase(), me);
    font(c, first ? 46 : 38); c.fillStyle = dk('INK'); c.fillText(name, 144 + fs + 30, cy + 1);
    c.textAlign = 'right'; font(c, (first ? 46 : 38) * (me ? 1 + 0.07 * pulse : 1), 300); c.fillStyle = me ? HOT : dk('INK'); c.fillText((me ? pts : p0).toLocaleString('en-US'), 636, cy + 1); c.textAlign = 'left'; font(c, 22); c.fillStyle = dk('INK2'); c.fillText('pt', 646, cy + 7); c.restore(); };
  for (let i = 0; i < BOARD.length; i++) { if (i === ME) continue; row(i, i === 3 ? lerp(rowY(3), rowY(4), up1) : i === 2 ? lerp(rowY(2), rowY(3), up2) : rowY(i)); } row(ME, lerp(rowY(4), rowY(2), up));
  // more of them under the tenth, lost in the ground; then the key
  c.fillStyle = dk('G'); for (let q = 0; q < 14; q++) { c.globalAlpha = ((q + 1) / 14) ** 1.6; c.fillRect(0, 1336 + q * 8, W, 9); } c.globalAlpha = 1; c.fillRect(0, 1444, W, H - 1444);
  { const inn = sp(t - 0.55, 1, 0.5), pr = clamp((t - B.press) / 0.14) * (1 - clamp((t - B.press - 0.3) / 0.3)); if (inn > 0 && BOARDKEY) { c.save(); c.globalAlpha = clamp(inn * 1.4); c.translate(0, (1 - inn) * 46); const g = 1 - 0.022 * pr; c.translate(360, 1500); c.scale(g, g); c.translate(-360, -1500);
      box(c, 24, 1440, 672, 120, 16); c.fillStyle = HOT; c.fill(); if (pr > 0) { c.globalAlpha *= 0.22 * pr; c.fillStyle = '#000'; c.fill(); c.globalAlpha = clamp(inn * 1.4); }
      c.fillStyle = NIGHT; c.textBaseline = 'middle'; c.textAlign = 'left'; font(c, 44); c.fillText('Pick a mission', 60, 1502); c.textAlign = 'right'; font(c, 34, 300); c.fillText('+ pt', 660, 1502); c.restore(); } }
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; }

export function screenPlayer({ game = 'raid', preloadMedia = true } = {}) {
  const S = { start: 'side', E: edge(33), R: ring(90) }; S.R.view = 'list'; S.R.bars = { h: Array.from({ length: WAVE }, (_, i) => (i < 5 ? 0 : 0.5 + 0.45 * Math.sin(i * 1.7) * Math.sin(i * 0.6))), l: 0.34, acc: 0 }; S.R.talk = 'centre'; S.game = game; S.R.game = game;
  let lastSig = '', lastHomeAt = 0;
  const snapCrossfade = (c) => {
    if (!S.xCv) S.xCv = document.createElement('canvas');
    if (S.xCv.width !== c.canvas.width || S.xCv.height !== c.canvas.height) { S.xCv.width = c.canvas.width; S.xCv.height = c.canvas.height; }
    const xg = S.xCv.getContext('2d'); xg.clearRect(0, 0, S.xCv.width, S.xCv.height); xg.drawImage(c.canvas, 0, 0);
    S.xf = 0;
  };
  const f = (c, t) => { S.E.set(t < T.send ? 'listening' : 'thinking'); S.R.set(t < T.say ? 'idle' : t < T.send ? 'listen' : 'think'); S.E.push(0, 0.4); S.R.push(0.4); S.E.step(0.016); S.R.step(0.016);
    // (round 99) a cut in what the screen shows (its time leaping) is let go softly: what was there stays over the new for half a second
    { const nx = performance.now(), dtx = Math.min(0.1, (nx - (S.xAt || nx)) / 1000); S.xAt = nx; const curSc = S.scene || ''; const liveGameToClose = S.tWas != null && S.tWas >= T.app && S.tWas < T.close - 0.05 && t >= T.close && t < T.close + 1.5 && S.mission == null && !S.mWas && !curSc && !S.sWas && S.board == null && !S.bk; if (liveGameToClose) { S.gameOff = S.tWas - t; } else if (t < T.close || t >= T.close + 1.05 || curSc || S.mission != null || S.board != null) { S.gameOff = 0; } if (!liveGameToClose && S.tWas != null && S.hasFrame && (STUDIO || nx - (S.drawnAt || 0) < 200) && (Math.abs(t - S.tWas) > 1.6 || S.mWas !== (S.mission != null) || (S.sWas != null && S.sWas !== curSc)) && S.board == null && !S.bk && typeof document !== 'undefined') { snapCrossfade(c); } S.tWas = t; S.mWas = S.mission != null; S.sWas = curSc; S.xDt = dtx; }   /* (mWas, round 123: to and from the missions screen it crossfades too) */
    c.save(); c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; // (S.board 0…1, round 95: the leaderboard over the run; it comes and goes in a short fade of its own, whichever way the page is going)
    { const now = performance.now(), dtb = Math.min(0.1, (now - (S.bAt || now)) / 1000), on = S.board != null; S.bAt = now; if (on) S.bU = S.board; let k = S.bk || 0; k += ((on ? 1 : 0) - k) * (1 - Math.exp(-dtb * 4.6)); if (STUDIO) { if (S.bWas != null && S.bWas !== on && S.hasFrame && typeof document !== 'undefined') { snapCrossfade(c); }   /* (round 264: from the last finished picture on c.canvas, not a blank canvas) */ S.bWas = on; k = on ? 1 : 0; }   /* (round 213, the owner: the leaderboard comes as the other screens do: the old one let go over half a second, no wipe, no long fade) */   /* (round 98: a slower change) */ if (on && k > 0.985) k = 1; if (!on && k < 0.015) k = 0; S.bk = k;
      if (k < 1) { let shown = false; if (S.scene) shown = sceneScreen(c, S.scene, S.sceneK || 0, S); else if (S.mission != null) { if (S.mS == null || still) { S.mS = S.mission; S.mV = 0; } else { const hh = Math.min(0.1, S.xDt || 0.016); S.mS += (S.mission - S.mS) * (1 - Math.exp(-8 * hh)); S.mV = 0; if (Math.abs(S.mission - S.mS) < 0.05) S.mS = S.mission; }   /* (round 132: as the team's page, a swipe to the stage's place) */   /* (round 124: the page sets the scroll as it goes; this only takes the edge off) */ shown = missionsScreen(c, S.mS); } else S.mS = null; if (!shown) run(c, t, S); } if (k >= 1) boardScreen(c, S.bU); else if (k > 0) { if (!S.bCv) { S.bCv = document.createElement('canvas'); S.bCv.width = W; S.bCv.height = H; } const bc = S.bCv.getContext('2d'); bc.save(); boardScreen(bc, S.bU); bc.restore(); if (STUDIO) { const e = smooth(k); c.drawImage(S.bCv, (1 - e) * W, 0); } else { c.globalAlpha = k; c.drawImage(S.bCv, 0, 0); c.globalAlpha = 1; } } }   /* (round 210, the owner: the Store seen through the leaderboard as it fades: in Studio the leaderboard comes in whole from the right, over the Store) */
    c.restore(); if (S.xf != null && S.xf < 1) { S.xf += Math.min(0.034, S.xDt) / 0.62; c.save(); c.globalAlpha = 1 - smooth(clamp(S.xf)); c.drawImage(S.xCv, 0, 0, W, H); c.restore(); } S.drawnAt = performance.now(); S.hasFrame = true; };
  f.isCut = (t) => {
    if (!S.hasFrame) return false;
    const curSc = S.scene || '';
    const liveGameToClose = S.tWas != null && S.tWas >= T.app && S.tWas < T.close - 0.05 && t >= T.close && t < T.close + 1.5 && S.mission == null && !S.mWas && !curSc && !S.sWas && S.board == null && !S.bk;
    if (!liveGameToClose && S.tWas != null && (Math.abs(t - S.tWas) > 1.6 || S.mWas !== (S.mission != null) || (S.sWas != null && S.sWas !== curSc)) && S.board == null && !S.bk) return true;
    if (STUDIO && S.bWas != null && S.bWas !== (S.board != null)) return true;
    return false;
  };
  f.needsRedraw = (t, resting = false) => {
    const now = performance.now();
    const mS = S.mS == null ? '' : S.mS.toFixed(1);
    const bKey = S.board == null ? '' : STUDIO ? clamp((S.board - (BOARD_T.start + 0.3)) / 2.6).toFixed(4) : S.board.toFixed(3);
    const sig = `${t.toFixed(4)}|${S.scene || ''}|${(S.sceneK || 0).toFixed(3)}|${S.mission ?? ''}|${mS}|${bKey}|${(S.bk || 0).toFixed(3)}|${S.clear ? 1 : 0}|${S.wave || ''}|${S.R.wish || ''}|${assetVer}|${STUDIO ? 1 : 0}|${THEMED ? 1 : 0}|${HOMEDARK ? 1 : 0}|${HOT}|${NEG ? 1 : 0}|${EDGEWAY}|${BOARDKEY ? 1 : 0}|${fontsVer}|${iconStyle()}`;
    if (sig !== lastSig) { lastSig = sig; return true; }
    if (S.xf != null && S.xf < 1) return true;
    if ((S.bk || 0) > 0 && S.bk < 1) return true;
    if (S.scene === 'prompts') return !resting;
    if (S.scene === 'compile' && (S.sceneK || 0) < 0.999) return true;
    if (S.mission != null && S.mS != null && Math.abs(S.mission - S.mS) >= 0.05) return true;
    if (S.board == null && S.mission == null && !S.scene) {
      if (t >= 2.3 && t < 15.6) return true;
      if (!resting && t < 0.6 && !S.clear && !still && (STUDIO || moves(iconStyle()) || artSet()) && now - lastHomeAt > 95) { lastHomeAt = now; return true; }
    }
    return false;
  };
  f.S = S; return f;   // (f.S.clear, round 93: the page says when the handset is seen through)
}
export const RUNTIMES = { ...T, ...SH };
// (round 202) the screens of the two stages the team's new story adds (one.js CH_TELL), drawn as the OS draws its pages in Studio: the name small at
// the top, one figure large and thin, what it counts under it, then rows. k: how far the stage is, 0 … 1.
//   compile: Violet OS built from its source: the seconds count up to 30 and each part of the build is ticked as it is done
//   open: the Store, every app with who made it, and its source a press away
const BUILD_STEPS = [['seL4 kernel', 'verified', 0.18], ['Violet OS', 'system and services', 0.5], ['Apps', '24 open source', 0.78], ['Image', 'signed for your phone', 1]];
// (round 206, the owner: the order's screen is the agent's, "flipping through different prompts": strengthen the security, optimize the OS,
// build the apps, one after another). The ring listens as each is said word by word, holds it, and it goes up and out for the next
const SMONO = '"Space Mono", ui-monospace, "SF Mono", Menlo, monospace', PROMPTS = ['Build any app', 'Modify the OS', 'Control the security'],   /* (round 210: the page's mono face, as the agent's words are set everywhere in Studio) */ PR = ring(132); let prT = -1;
const AGENT_OPEN = [[0, 0], [0.017, 0.19], [0.033, 0.3], [0.05, 0.42], [0.067, 0.52], [0.083, 0.6], [0.1, 0.68], [0.133, 0.79], [0.167, 0.87], [0.2, 0.92], [0.25, 0.962], [0.3, 0.983], [0.35, 0.992], [0.4, 0.996], [0.483, 1]];
function osOpen(dt) { if (dt <= 0) return 0; if (dt >= 0.483) return 1; for (let i = 1; i < AGENT_OPEN.length; i++) if (dt <= AGENT_OPEN[i][0]) { const a = AGENT_OPEN[i - 1], b = AGENT_OPEN[i]; return lerp(a[1], b[1], (dt - a[0]) / (b[0] - a[0])); } return 1; }
function promptsScreen(c, S) { const now = performance.now() / 1000, dt = prT < 0 ? 0 : Math.min(0.05, now - prT); prT = now;
  PR.set('listen'); PR.push(0.4); PR.step(still ? 1 / 60 : dt);
  const ht = S && S.heroT != null && !still ? S.heroT : 9;
  const aScr = smooth(clamp((ht - 1.06) / 0.34));
  if (aScr < 0.999) {
    c.clearRect(0, 0, W, H);
    if (aScr > 0.004) { c.save(); c.globalAlpha = aScr; c.fillStyle = NIGHT; c.fillRect(0, 0, W, H); c.restore(); }
  } else {
    c.fillStyle = NIGHT; c.fillRect(0, 0, W, H);
  }
  if (ht > 0.44 && ht < 1.72) {
    const s1 = spring((ht - 0.50) / 0.50, 0.26) * (1 - OUT((ht - 0.68) / 0.40));
    const s2 = spring((ht - 0.80) / 0.50, 0.26) * (1 - OUT((ht - 1.04) / 0.34));
    const swell = Math.max(0, Math.min(1.15, Math.max(s1, s2))), out = 18 * swell;
    if (out > 0.4) {
      c.save(); c.scale(2, 2);
      bump(c, { out, half: 24 + 3 * swell, shoulder: 27 + 8 * swell, cy: 341 });
      c.scale(0.5, 0.5); c.fillStyle = '#000000'; c.fill();
      if (swell > 0.25) { c.globalAlpha = clamp((swell - 0.25) / 0.3); for (let i = -1; i <= 1; i++) dot(c, 2 * (360 - out * 0.54), 2 * (341 + i * 7), 2.5, HOT); c.globalAlpha = 1; }
      c.restore();
    }
  }
  const aRing = smooth(clamp((ht - 1.18) / 0.46));
  if (aRing > 0.004) {
    PR.draw(c, 360, 505, 500, NTEXT, aRing, 300 / 500);
    c.save(); c.globalAlpha = aRing; c.fillStyle = NTEXT; c.font = '300 48px "Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif';
    if ('letterSpacing' in c) c.letterSpacing = '-1px';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('What should we build?', 360, 812); c.restore();
  } }
// (round 230, the owner: "update the compile screen once the operating system chat designed it") the compile screen is the OS's own Settings ›
// Updates (Faceplate, live as VioletOS studio-final19; research/round230/capture-os.mjs at the site's 720 wide): the picture at rest, each step's disc
// in turn grey, turning while it is built, then ticked (a small pop), and at the foot the OS's busy card ("Updating") until the last tick, then its
// black "Up to date"
const UR = ring(90); let updT = -1;
const UPD = { y: 632, pitch: 164, cx: 620, dy: 78, r: 36, foot: [24, 1328, 672, 144], fx: 112, fy: 1400 };
function compileOS(c, k) { const im = osPic('updates'), bz = osPic('updates-busy'); if (!ok(im) || !ok(bz)) return false; c.drawImage(im, 0, 0, W, H);
  // (round 240, the owner: "compiles in seconds: instead of this update 0.9.2 it should have the 30 second counter") the seconds counted to 30
  // where the version stood, in the same rounded light figure, the unit small and soft beside it; under it what is being done
  { c.fillStyle = '#ffffff'; c.fillRect(30, 300, 660, 250); const sec = Math.min(30, Math.round(30 * INOUT(clamp(k / 0.92)))), n = String(sec); c.textBaseline = 'alphabetic'; font(c, 136, 300, SROUND); const nw = c.measureText(n).width; font(c, 34, 400, SFONT); const sw = c.measureText('s').width; const x0 = 360 - (nw + 12 + sw) / 2;
    font(c, 136, 300, SROUND); c.fillStyle = '#000000'; c.textAlign = 'left'; c.fillText(n, x0, 451); font(c, 34, 400, SFONT); c.fillStyle = '#9a9a9a'; c.fillText('s', x0 + nw + 12, 451);
    font(c, 28, 400, SFONT); c.fillStyle = '#7a7a7a'; c.textAlign = 'center'; c.fillText(k >= 0.999 ? 'Violet OS, built from its source' : 'building Violet OS from its source', 360, 508); c.textAlign = 'left'; }
  const a0 = performance.now() / 160;
  BUILD_STEPS.forEach(([, , at], j) => { const y = UPD.y + j * UPD.pitch, cy = y + UPD.dy, from = j ? BUILD_STEPS[j - 1][2] : 0, done = k >= at, on = !done && k >= from, R = UPD.r, sx = UPD.cx - R, sy = cy - R;
    if (!done) { c.drawImage(bz, sx, UPD.y + 3 * UPD.pitch + UPD.dy - R, 2 * R, 2 * R, sx, sy, 2 * R, 2 * R);   /* the grey disc of a step still to come (the OS's last row while it builds) */
      if (on) { c.fillStyle = '#f0f0f0'; c.beginPath(); c.arc(UPD.cx, cy, R - 2, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#0f0f0f'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(UPD.cx, cy, 19, a0, a0 + 4.4); c.stroke(); } }
    else { const pop = Math.sin(Math.PI * clamp((k - at) / 0.07)) * 0.16; if (pop > 0.001) { c.fillStyle = '#f0f0f0'; c.fillRect(sx - 8, sy - 8, 2 * R + 16, 2 * R + 16); const s = 1 + pop; c.drawImage(im, sx, sy, 2 * R, 2 * R, UPD.cx - R * s, cy - R * s, 2 * R * s, 2 * R * s); } } });
  const dn = OUT(clamp((k - 0.95) / 0.05)); if (dn < 1) { const [fx, fy, fw, fh] = UPD.foot; c.globalAlpha = 1 - dn; c.drawImage(bz, fx, fy, fw, fh, fx, fy, fw, fh); c.fillStyle = '#000'; c.beginPath(); c.arc(UPD.fx, UPD.fy, 30, 0, Math.PI * 2); c.fill();
    // (round 233, the owner: "make the loading animation on this black thing our agent ring that loads … say: Violet is updating") the agent's
    // ring, thinking (its comet going round), in place of the turning arc; one line in place of the card's two
    { const now = performance.now() / 1000, dt2 = updT < 0 ? 0 : Math.min(0.05, now - updT); updT = now; UR.set('think'); UR.step(still ? 1 / 60 : dt2); c.save(); c.translate(UPD.fx, UPD.fy); c.scale(0.42, 0.42); for (let q = 0; q < 3; q++) UR.draw(c, 0, 0, 230, '#ffffff', 1 - dn); c.restore(); }   /* (drawn large and made small, three times over: at this size its fine dots were too faint) */
    c.globalAlpha = 1 - dn; c.fillStyle = '#000'; c.fillRect(156, UPD.foot[1] + 10, 470, UPD.foot[3] - 20); c.fillStyle = '#ffffff'; font(c, 32); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('Violet is updating.', 172, UPD.fy + 1); c.textBaseline = 'alphabetic'; c.globalAlpha = 1; }
  return true; }
function sceneScreen(c, scene, k, S) {
  if (scene === 'prompts') { if (!STUDIO) return false; promptsScreen(c, S); return true; }
  if (scene === 'os-settings' || scene === 'os-apps') { const im = osPic(scene === 'os-apps' ? 'home-bounties' : 'settings-bounties'); if (!ok(im)) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); } else c.drawImage(im, 0, 0, W, H); return true; }
  const ground = dk('G'), tile = dk('BOX'), soft = dk('INK2'), ink = dk('INK');
  if (scene === 'open') { if (STUDIO) { if (!storeOS(c, 0)) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); } } else { if (ok(P.store)) c.drawImage(P.store, 0, 0, W, H); else { c.fillStyle = ground; c.fillRect(0, 0, W, H); } kinds(c, 0); }
    const a = OUT(clamp((k - 0.15) / 0.4)); if (a > 0) { c.globalAlpha = a; c.fillStyle = ground; c.fillRect(0, 1424, W, 176); c.fillStyle = tile; box(c, 24, 1440, 672, 112, 56); c.fill(); font(c, 27); c.fillStyle = soft; c.textBaseline = 'middle'; c.fillText('Source', 64, 1497); c.fillStyle = ink; c.textAlign = 'right'; c.fillText('github.com/Immortal-Protocols', 656, 1497); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha = 1; }
    return true; }
  if (scene === 'clear') { c.clearRect(0, 0, W, H); return true; }   // (round 203: the x-ray build: the screen gives way so the handset's inside is seen)
  if (scene !== 'compile') return false;
  if (STUDIO) { if (!compileOS(c, k)) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); } return true; }
  c.fillStyle = ground; c.fillRect(0, 0, W, H); if (STUDIO) studioBar(c, ground, ink, soft); c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.fillStyle = ink; font(c, 30); c.fillText('Build', 360, 150);
  const sec = Math.min(30, Math.round(30 * INOUT(clamp(k / 0.92)))), n = String(sec); font(c, 168, 300, STUDIO ? SROUND : FONT); const nw = c.measureText(n).width; c.fillText(n, 360, 372); c.textAlign = 'left'; c.fillStyle = soft; font(c, 28); c.fillText('s', 360 + nw / 2 + 12, 372);
  c.textAlign = 'center'; font(c, 26); c.fillText(k >= 0.999 ? 'Violet OS, built from its source' : 'building Violet OS from its source', 360, 432); c.textAlign = 'left';
  BUILD_STEPS.forEach(([name, what, at], j) => { const y = 520 + j * 168, done = k >= at, from = j ? BUILD_STEPS[j - 1][2] : 0, busy = !done && k >= from;
    c.fillStyle = tile; box(c, 24, y, 672, 156, 46); c.fill(); { const fl = done ? 1 - clamp((k - at) / 0.12) : 0; if (fl > 0) { c.globalAlpha = 0.5 * fl; c.fillStyle = dk('FILL'); box(c, 24, y, 672, 156, 46); c.fill(); c.globalAlpha = 1; } } c.fillStyle = done || busy ? ink : soft; font(c, 29); c.fillText(name, 64, y + 68); c.fillStyle = soft; font(c, 25); c.fillText(what, 64, y + 106);
    const cx = 632, cy = y + 78, pop = Math.sin(Math.PI * clamp((k - at) / 0.07)); if (done) { dot(c, cx, cy, 22 * (1 + 0.28 * pop), ink); tick(c, cx, cy, 1, ground, 1); } else if (busy) { c.strokeStyle = ink; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); const a0 = performance.now() / 160; c.arc(cx, cy, 18, a0, a0 + 4.4); c.stroke(); } else { c.strokeStyle = soft; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, 18, 0, Math.PI * 2); c.stroke(); } });
  // the line of the whole build at the foot
  const dn = OUT(clamp((k - 0.93) / 0.06));   // (round 206, the owner: "no feedback that it's now updated": when the line is full it gives way to a black card, done)
  c.globalAlpha = 1 - dn; c.fillStyle = tile; box(c, 48, 1240, 624, 10, 5); c.fill(); c.fillStyle = ink; box(c, 48, 1240, 624 * clamp(k / 0.92), 10, 5); c.fill(); c.globalAlpha = 1;
  if (dn > 0) { const y = 1196 + (1 - dn) * 48, pop = Math.sin(Math.PI * clamp((k - 0.95) / 0.05)); c.globalAlpha = dn; c.fillStyle = ink; box(c, 24, y, 672, 140, 46); c.fill();
    dot(c, 102, y + 70, 30 * (1 + 0.22 * pop), ground); tick(c, 102, y + 70, clamp((k - 0.95) / 0.04), ink, 1.3); c.textAlign = 'left'; c.fillStyle = ground; font(c, 32); c.fillText('Up to date', 160, y + 62); c.globalAlpha = dn * 0.62; font(c, 24); c.fillText('Violet OS, installed on this phone', 160, y + 100); c.globalAlpha = 1; }
  return true; }
