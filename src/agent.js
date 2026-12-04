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
//   4  the app opens and is played (a small maze game of our own); it is swiped away: on Home the new app stands at the top
// Home, the agent's screen and the key are the system's reference pictures; the dots, the ring, the liquid's outline and
// the curve it opens on are the system's own (src/osagent.js). It is a simulation: nothing is built while you watch,
// and the code shown is an example.
import { $, $$, clamp, lerp, still } from './kit.js';
import { edge, ring, opened, bump, OUT, INOUT, spring } from './osagent.js';

const W = 720, H = 1600, G = '#e0dfd8', CARD = '#f3f2ed', INK = '#292827', INK2 = '#77756f', HOT = '#ff5a14', NIGHT = '#141414', NTEXT = '#f3f2ed', NTEXT2 = '#9b9b98', FONT = '"Space Grotesk Variable", system-ui, sans-serif', MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const pic = (n) => Object.assign(new Image(), { src: `/screens/${n}.png` }), IM = { side: pic('home-agent-liquid'), talk: pic('home-agent-talk'), talkL: pic('home-agent-talk-listening'), agent: pic('agent-app-talking') };
const ok = (im) => im.complete && im.naturalWidth > 0;
// the agent's screen in the reference is a warm dark grey; here it is black (the owner: "more black and less brown"): its
// picture is taken over once, grey for grey, onto that black; what is in the accent stays as it is
let AGENT = null; IM.agent.addEventListener('load', () => { try { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(IM.agent, 0, 0, W, H); const im = g.getImageData(0, 0, W, H), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (d[i] > 170 && d[i + 2] < 120 && d[i] - d[i + 2] > 90) continue; const l = (d[i] + d[i + 1] + d[i + 2]) / 3, v = l <= 41 ? 20 : Math.min(255, 20 + (l - 41) * 1.1); d[i] = d[i + 1] = d[i + 2] = v; } g.putImageData(im, 0, 0); AGENT = cv; } catch { /* the picture stays as it is */ } });
const ASK = 'Build me a game', APP = 'Dot maze', WORDS = ASK.split(' ');

// ── the script, in seconds. How the agent is called differs; from the first word on the two ways are one.
const SIDE = { p1: 1.3, p2: 1.7, open: 1.9, far: 2.0 }, TALK = { tiles: 0.2, key: 1.0, press: 2.15, open: 2.6 };
const T = { say: 3.5, said: 5.3, send: 5.9, plan: 6.3, write: 6.9, wrote: 10.1, built1: 10.8, built: 11.4, app: 12.0, close: 15.6, home: 16.7, len: 19.1 };
const heard = (t) => (t < T.say ? 0 : Math.min(WORDS.length, Math.floor(((t - T.say) / (T.said - T.say)) * WORDS.length + 0.999)));
const voice = (t) => { if (t < T.say || t > T.said + 0.15) return 0; const u = ((t - T.say) / (T.said - T.say)) * WORDS.length, w = u - Math.floor(u), syll = Math.sin(Math.min(1, w * 1.3) * Math.PI); return Math.min(1, 0.16 + 0.84 * syll * (0.6 + 0.4 * Math.abs(Math.sin(t * 13.7)))); };
const STEPS = (start) => [
  { at: 0, name: 'Activate the agent', text: () => (start === 'talk' ? 'Press Talk to build on Home.' : 'Press the side key twice.') },
  { at: (start === 'talk' ? TALK.open : SIDE.open) + 0.3, name: 'Say what you want', text: (t) => { const n = heard(t); return n ? `“${WORDS.slice(0, n).join(' ')}${n < WORDS.length ? ' …' : ''}”` : 'It is listening.'; } },
  { at: T.send, name: 'The agent builds it', text: (t) => (t < T.plan ? 'thinking' : t < T.write ? 'planning' : t < T.wrote ? 'writing the code' : t < T.built1 ? 'building it for the phone' : 'installing') },
  { at: T.app, name: 'It is on your Home', text: (t) => (t < T.close ? `${APP} opens.` : `${APP} stands at the top of your Home.`) },
];

// ── the code that is written (an example of what such an app's code looks like)
const CODE = ['// maze.rs', 'use violet::{App, Canvas, Swipe};', '', 'const MAZE: [&str; 19] = [', '    "###########",', '    "#....#....#",', '    "#.##.#.##.#",', '    "#.........#",', '    // …', '];', '', 'struct Game {', '    player: Cell,', '    chasers: [Chaser; 3],', '    dots: Vec<Cell>,', '    score: u32,', '}', '', 'impl App for Game {', '    fn swipe(&mut self, s: Swipe) {', '        self.player.turn(s.direction());', '    }', '', '    fn tick(&mut self) {', '        self.player.step(&MAZE);', '        if self.dots.eat(self.player.at) {', '            self.score += 10;', '        }', '        for c in &mut self.chasers {', '            c.follow(self.player.at, &MAZE);', '        }', '    }', '', '    fn draw(&self, c: &mut Canvas) {', '        c.walls(&MAZE);', '        c.dots(&self.dots);', '        c.sprite(self.player.at);', '    }', '}'];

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
const GAME = (() => {
  const path = [[1, 1]], eaten = new Map([[id(1, 1), 0]]); let dir = 0;
  while (path.length < 190) { const at = path[path.length - 1], next = way(at, (x, y) => !eaten.has(id(x, y)), dir); if (!next.length) break;
    for (const c of next) { const p = path[path.length - 1]; dir = DIRS.findIndex((d) => d[0] === c[0] - p[0] && d[1] === c[1] - p[1]); path.push(c); if (!eaten.has(id(...c))) eaten.set(id(...c), path.length - 1); } }
  const chase = (start, lag, back) => { const out = [start]; for (let i = 1; i < path.length; i++) { let c = out[i - 1]; if (i % 2 === lag) { const goal = path[Math.max(0, i - back)], n = way(c, (x, y) => x === goal[0] && y === goal[1])[0], me = path[i], soon = path[Math.min(path.length - 1, i + 1)];
        if (n && Math.abs(n[0] - me[0]) + Math.abs(n[1] - me[1]) > 1 && Math.abs(n[0] - soon[0]) + Math.abs(n[1] - soon[1]) > 1) c = n; } out.push(c); } return out; };
  const dots = []; MAZE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') dots.push([x, y, eaten.get(id(x, y)) ?? 1e9]); }));
  return { path, dots, chasers: [chase([9, 17], 0, 3), chase([9, 1], 1, 4), chase([1, 17], 0, 6)] };
})();
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const at = (list, s) => { const i = Math.max(0, Math.min(list.length - 2, Math.floor(s))), f = smooth(Math.min(1, s - i)), a = list[i], b = list[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };

// ── drawing
const box = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
const font = (c, px, weight = 400, face = FONT) => { c.font = `${weight} ${px}px ${face}`; };
const dot = (c, x, y, r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const img = (c, im, fill = G) => { if (ok(im)) c.drawImage(im, 0, 0, W, H); else { c.fillStyle = fill; c.fillRect(0, 0, W, H); } };
function lines(c, text, max) { const out = []; let line = ''; for (const w of text.split(' ')) { const next = line ? line + ' ' + w : w; if (c.measureText(next).width > max && line) { out.push(line); line = w; } else line = next; } if (line) out.push(line); return out; }
const tick = (c, x, y, k, colour = NIGHT, s = 1) => { c.strokeStyle = colour; c.lineWidth = 4 * s; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 8 * s, y + 1 * s); c.lineTo(x - 2 * s, y + 7 * s); c.lineTo(x - 2 * s + 11 * s * k, y + 7 * s - 13 * s * k); c.stroke(); };
function icon(c, name, x, y, cell, colour) { let h = 2166136261; for (const ch of name) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if ((h >> (j * 3 + i)) & 1 || (i === 2 && j === 2)) { dot(c, x + (i + 0.5) * cell, y + (j + 0.5) * cell, cell * 0.36, colour); if (i < 2) dot(c, x + (4 - i + 0.5) * cell, y + (j + 0.5) * cell, cell * 0.36, colour); } }
const toast = (c, text, k) => { if (k <= 0.003) return; font(c, 26); const w = c.measureText(text).width + 64; c.globalAlpha = k; c.fillStyle = INK; box(c, 360 - w / 2, 96 - (1 - k) * 26, w, 60, 30); c.fill(); c.fillStyle = CARD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 360, 127 - (1 - k) * 26); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha = 1; };
const mixc = (a, b, k) => { const hx = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), x = hx(a), y = hx(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], clamp(k)))).join(', ')})`; };

// the game: an arcade screen. The maze as hollow rounded walls (a light line round each block of wall), small dots to
// collect, the player a round creature in the accent that looks where it goes, three chasers with antennae; the score
// and the best above, the lives and the level under it
function game(c, g) {
  const s = Math.min(GAME.path.length - 1.01, Math.max(0, g) * PACE), C = 60, X = 30, Y = 276, px = (x) => X + (x + 0.5) * C, py = (y) => Y + (y + 0.5) * C, score = GAME.dots.filter((d) => d[2] <= s).length, BG = '#0c0c0c';
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  font(c, 24, 400, MONO); c.fillStyle = NTEXT2; c.textBaseline = 'alphabetic'; c.fillText('SCORE', 44, 150); c.textAlign = 'right'; c.fillText('BEST', 676, 150); c.textAlign = 'left';
  font(c, 58, 400, MONO); c.fillStyle = NTEXT; c.fillText(String(score * 10).padStart(4, '0'), 42, 220); c.textAlign = 'right'; c.fillStyle = NTEXT2; c.fillText('2480', 678, 220); c.textAlign = 'center'; font(c, 30, 300); c.fillStyle = NTEXT2; c.fillText(APP.toLowerCase(), 360, 214); c.textAlign = 'left';
  // the walls: every run of wall is one thick light line with a dark one inside it, so what is seen is its outline
  const walls = () => { c.beginPath(); MAZE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '#') return; const r = wall(x + 1, y), d = wall(x, y + 1); if (r) { c.moveTo(px(x), py(y)); c.lineTo(px(x + 1), py(y)); } if (d) { c.moveTo(px(x), py(y)); c.lineTo(px(x), py(y + 1)); } if (!r && !d && !wall(x - 1, y) && !wall(x, y - 1)) { c.moveTo(px(x), py(y)); c.lineTo(px(x) + 0.1, py(y)); } })); };
  c.lineCap = 'round'; c.lineJoin = 'round'; walls(); c.strokeStyle = '#8d8b86'; c.lineWidth = 24; c.stroke(); walls(); c.strokeStyle = BG; c.lineWidth = 17; c.stroke();
  for (const [x, y, when] of GAME.dots) { const gone = clamp((s - when + 0.5) * 3); if (gone < 1) dot(c, px(x), py(y), 5 * (1 - gone), '#d9d7d1'); }
  GAME.chasers.forEach((list, n) => { const [x, y] = at(list, s), cx = px(x), cy = py(y) + 2 * Math.sin(g * 6 + n * 2), col = ['#f3f2ed', '#a9a7a2', '#6f6d69'][n]; c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 7, cy - 14); c.lineTo(cx - 11, cy - 24); c.moveTo(cx + 7, cy - 14); c.lineTo(cx + 11, cy - 24); c.stroke();
    c.fillStyle = col; box(c, cx - 18, cy - 16, 36, 34, [16, 16, 8, 8]); c.fill(); dot(c, cx - 7, cy - 2, 4, BG); dot(c, cx + 7, cy - 2, 4, BG); });
  for (let i = 3; i >= 1; i--) { const [x, y] = at(GAME.path, Math.max(0, s - i * 0.42)); c.globalAlpha = 0.3 - i * 0.07; dot(c, px(x), py(y), 20 - i * 4, HOT); } c.globalAlpha = 1;
  { const [x, y] = at(GAME.path, s), [x2, y2] = at(GAME.path, Math.min(GAME.path.length - 1.01, s + 0.4)), dx = Math.sign(Math.round((x2 - x) * 10)), dy = Math.sign(Math.round((y2 - y) * 10)), bob = 1 + 0.06 * Math.sin(g * 14); dot(c, px(x), py(y), 21 * bob, HOT); const ex = px(x) + dx * 7, ey = py(y) + dy * 7 - 2, sx = dy ? 7 : 0, sy = dx ? 7 : 0; dot(c, ex - sx - (dx ? 0 : 0), ey - sy, 4.4, BG); dot(c, ex + sx, ey + sy, 4.4, BG); }
  // under the maze: the lives, the level
  for (let i = 0; i < 3; i++) dot(c, 60 + i * 44, 1484, 14, i < 2 ? HOT : '#3a3a3a');
  font(c, 24, 400, MONO); c.fillStyle = NTEXT2; c.textAlign = 'right'; c.fillText('LEVEL 1', 676, 1493); c.textAlign = 'left';
}

// Home after the app was made: the new tile at the top, everything else a row lower
function home2(c, k, t, base) {
  c.fillStyle = G; c.fillRect(0, 0, W, H); const shift = 176 * OUT(k);
  if (ok(base)) { c.drawImage(base, 0, 0, 720, 80, 0, 0, 720, 80); c.drawImage(base, 0, 80, 720, 1340, 0, 80 + shift, 720, 1340); c.drawImage(base, 0, 1420, 720, 180, 0, 1420, 720, 180); }
  const a = spring((k - 0.2) / 0.8, 0.18); if (a <= 0) return; c.save(); c.translate(360, 162); c.scale(0.9 + 0.1 * a, 0.9 + 0.1 * a); c.translate(-360, -162); c.globalAlpha = clamp(a * 1.6);
  c.fillStyle = CARD; box(c, 24, 80, 672, 164, 12); c.fill(); font(c, 34); c.fillStyle = INK; c.textBaseline = 'alphabetic'; c.fillText(APP, 48, 134); icon(c, APP, 48, 164, 11, INK);
  dot(c, 656, 122, 9 + 2 * Math.sin(t * 4), HOT); font(c, 24); c.fillStyle = INK2; c.textAlign = 'right'; c.fillText('new', 636, 130); c.textAlign = 'left'; c.restore();
  const r = clamp((k - 0.45) / 0.55); if (r > 0 && r < 1) { c.globalAlpha = (1 - r) * 0.8; c.strokeStyle = HOT; c.lineWidth = 5; box(c, 24 - OUT(r) * 18, 80 - OUT(r) * 18, 672 + OUT(r) * 36, 164 + OUT(r) * 36, 12 + OUT(r) * 18); c.stroke(); c.globalAlpha = 1; }
}

// Home as the run begins. With the side key: as it is, the liquid at its edge answering the presses. With the talk key:
// its tiles come one after another, then the key like a drop; pressed, it listens.
const TILES = [[24, 80, 672, 331], [24, 420, 332, 331], [364, 420, 332, 331], ...[760, 930, 1100, 1270].flatMap((y) => [[24, y, 332, 160], [364, y, 332, 160]])];
function home(c, t, start) {
  if (start !== 'talk') { img(c, IM.side); return; }
  c.fillStyle = G; c.fillRect(0, 0, W, H); if (!ok(IM.talk)) return;
  c.globalAlpha = OUT(t / 0.5); c.drawImage(IM.talk, 0, 0, 720, 78, 0, 0, 720, 78);
  TILES.forEach(([x, y, w, h], i) => { const a = OUT((t - TALK.tiles - i * 0.06) / 0.62); if (a <= 0) return; c.globalAlpha = Math.min(1, a * 1.4); c.drawImage(IM.talk, x - 4, y - 4, w + 8, h + 8, x - 4, y - 4 + (1 - a) * 46, w + 8, h + 8); });
  // the key: it comes like a drop set down (a spring that goes a little too far), from the middle of its place
  const k = spring((t - TALK.key) / 0.9, 0.3); if (k > 0) { const kw = 672 * (0.24 + 0.76 * Math.min(1.04, k)), kh = 128 * (0.5 + 0.5 * Math.min(1.06, k)), kx = 360 - kw / 2, ky = 1496 - kh / 2, on = t >= TALK.press, im = on && ok(IM.talkL) ? IM.talkL : IM.talk;
    c.save(); c.globalAlpha = clamp(k * 2.2); box(c, kx, ky, kw, kh, Math.min(14, kh / 2)); c.clip(); c.fillStyle = HOT; c.fillRect(kx, ky, kw, kh); c.globalAlpha = clamp((k - 0.55) * 3); c.drawImage(im, 24, 1432, 672, 128, 24, 1432, 672, 128);
    const down = Math.sin(clamp((t - TALK.press) / 0.3) * Math.PI); if (down > 0) { c.globalAlpha = 0.16 * down; c.fillStyle = '#000'; c.fillRect(kx, ky, kw, kh); } c.restore(); }
  c.globalAlpha = 1;
  const touch = clamp((t - TALK.press + 0.2) / 0.75); if (touch > 0 && touch < 1) { c.globalAlpha = 0.26 * Math.sin(touch * Math.PI); dot(c, 430, 1500, 42, INK); c.globalAlpha = 1; }
}

// the agent's screen: listening (the voice shown as the system shows it), then at work
function agentScreen(c, t, R) {
  const go = INOUT((t - T.said - 0.25) / 0.85), k = OUT((t - T.send) / 0.6), said = OUT((t - T.say + 0.1) / 0.4);
  if (AGENT) c.drawImage(AGENT, 0, 0); else img(c, IM.agent, NIGHT);
  c.fillStyle = NIGHT; c.fillRect(0, 0, W, 124); c.fillRect(50, 500, 230, 250);   // (the picture's own dots and ring: drawn live instead)
  if (said > 0) { c.globalAlpha = said; c.fillRect(14, 790, 692, 560); c.globalAlpha = 1; }      // "Ask, or say what to build" and the four suggestions give way to what you say
  if (k > 0) { c.globalAlpha = k; c.fillRect(0, 124, W, H - 124); c.globalAlpha = 1; }           // … and the whole page to the work
  // the ring: it moves with your voice; when you have spoken it goes up to where the state stands, and a comet runs round it
  const done = t >= T.built; if (!done) R.draw(c, lerp(160, 74, go), lerp(628, 200, go), lerp(250, 96, go), NTEXT); else { dot(c, 74, 200, 20, HOT); tick(c, 74, 197, OUT((t - T.built) / 0.35), NIGHT, 1.2); }
  // your words, as they are said: each one comes as it is spoken; then they are the request
  { const n = t >= T.send ? WORDS.length : heard(t), px = lerp(58, 46, go), x = lerp(50, 48, go), y = lerp(872, 330, go); font(c, px, 300); c.textBaseline = 'alphabetic'; const all = lines(c, ASK, 620); let i = 0;
    all.forEach((l, li) => { let lx = x; for (const w of l.split(' ')) { if (i < n) { const age = t >= T.send ? 1 : clamp(((t - T.say) / (T.said - T.say)) * WORDS.length - i); c.globalAlpha = OUT(age * 1.5); c.fillStyle = NTEXT; c.fillText(w, lx, y + li * px * 1.16 + (1 - OUT(age * 1.5)) * 14); } lx += c.measureText(w + ' ').width; i++; } }); c.globalAlpha = 1; }
  if (k <= 0) return; c.globalAlpha = k;
  const word = t < T.plan ? 'thinking' : done ? 'built' : 'building', el = Math.min(t, T.built) - T.send, PH = [['plan', 'a maze, a player, three chasers', T.plan, T.write], ['write', 'src/maze.rs', T.write, T.wrote], ['build', 'for the phone', T.wrote, T.built1], ['install', 'on Home', T.built1, T.built]];
  const code = (top, high, size, lh) => { const cw = OUT((t - T.write + 0.25) / 0.5); if (cw <= 0) return; c.globalAlpha = k * cw; const y0 = top + (1 - cw) * 40; c.fillStyle = '#202020'; box(c, 40, y0, 640, high, 14); c.fill(); c.save(); box(c, 40, y0, 640, high, 14); c.clip();
    const wrote = clamp((t - T.write) / (T.wrote - T.write)) * CODE.length, n = Math.min(CODE.length - 1, Math.floor(wrote)), room = Math.floor((high - 60) / lh), slide = Math.max(0, wrote - room + 1) * lh; font(c, size, 400, MONO); c.textBaseline = 'alphabetic';
    for (let i = 0; i <= n; i++) { const y = y0 + 52 + i * lh - slide; if (y < y0 + 10 || y > y0 + high - 10) continue; const line = CODE[i], show = i === n && wrote < CODE.length ? line.slice(0, Math.ceil(line.length * (wrote - n))) : line; c.fillStyle = line.trimStart().startsWith('//') ? NTEXT2 : /^(use|const|struct|impl|\s+fn|\s+for|\s+if)\b/.test(line) ? '#ffb38f' : NTEXT; c.fillText(show, 64, y);
      if (i === n && t < T.wrote) { c.fillStyle = HOT; c.fillRect(64 + c.measureText(show).width + 3, y - size + 1, size * 0.52, size + 3); } }
    c.restore(); c.globalAlpha = k; };
  font(c, 30); c.fillStyle = NTEXT2; c.fillText(word, 126, 211); c.textAlign = 'right'; c.fillText(`0:${String(Math.floor(t)).padStart(2, '0')}`, 672, 211); c.textAlign = 'left';
  if (R.view === 'code') {
    // the other arrangement: the four parts of the work as one line of four pieces, and the code large under it
    PH.forEach(([name, , a, b], i) => { const x = 48 + i * 158, w = 150, on = OUT((t - T.send - i * 0.07) / 0.5), part = clamp((t - a) / (b - a)); c.globalAlpha = k * on; c.fillStyle = '#2e2e2e'; box(c, x, 430, w, 8, 4); c.fill(); if (part > 0) { c.fillStyle = t >= b ? NTEXT : HOT; box(c, x, 430, w * part, 8, 4); c.fill(); }
      font(c, 24); c.fillStyle = t >= a ? NTEXT : NTEXT2; c.fillText(name, x, 474); });
    c.globalAlpha = k; code(520, 1010, 23, 37);
  } else {
    PH.forEach(([name, what, a, b], i) => { const y = 470 + i * 60, on = OUT((t - a) / 0.4); if (on <= 0) return; c.globalAlpha = k * on; const dy = (1 - on) * 16;
      if (t >= b) { dot(c, 62, y + dy, 13, NTEXT); tick(c, 62, y - 3 + dy, OUT((t - b) / 0.25), NIGHT, 0.8); } else { c.strokeStyle = NTEXT2; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(62, y + dy, 11, t * 7, t * 7 + 4.4); c.stroke(); }
      font(c, 30); c.fillStyle = NTEXT; c.fillText(name, 96, y + 10 + dy); font(c, 25); c.fillStyle = NTEXT2; c.textAlign = 'right'; c.fillText(what, 672, y + 9 + dy); c.textAlign = 'left'; });
    c.globalAlpha = k; code(716, 820, 21, 34);
  }
  c.globalAlpha = 1;
}

// one run: Home, the call, the agent's screen opening, the build, the app, Home again
// The liquid beside the side key is the picture's own (it stands 10 out of the edge, its flat part 48 high, its shoulders
// 27 long) and is drawn here from the first moment, so that nothing changes shape when it begins to move. A press makes it
// swell on a spring and come back; after the second it stays out and, as ONE outline, grows into the whole screen.
function run(c, t, S) {
  const { start, E, R } = S, talk = start === 'talk', open0 = talk ? TALK.open : SIDE.open, p = opened((t - open0) * (talk ? 700 : 760)), app = OUT((t - T.app) / 0.7), close = t >= T.close ? 1 - Math.exp(-(t - T.close) / 0.16) : 0;
  if (close > 0) home2(c, clamp((t - T.close - 0.1) / 1.2), t, talk ? IM.talk : IM.side);
  else if (app < 1) { home(c, t, start);
    c.save();
    if (talk) { if (p > 0) { box(c, lerp(24, 0, p), lerp(1432, 0, p), lerp(672, W, p), lerp(128, H, p), lerp(14, 66, p)); c.fillStyle = mixc(HOT, NIGHT, (p - 0.1) / 0.16); c.fill(); } }
    else { const s1 = spring((t - SIDE.p1) / 0.5, 0.26) * (1 - OUT((t - SIDE.p1 - 0.16) / 0.5)), s2 = spring((t - SIDE.p2) / 0.5, 0.26), swell = Math.max(0, Math.min(1.15, Math.max(s1, s2))), out = 10.4 + 12 * swell;
      c.scale(2, 2); bump(c, { out: lerp(out, 374, p), half: lerp(24 + 3 * swell, 440, p), shoulder: 27 + 8 * swell + 130 * Math.sin(Math.PI * p), cy: lerp(298, 400, p) }); c.scale(0.5, 0.5); c.fillStyle = p > 0 ? mixc('#000000', NIGHT, p * 1.5) : '#000'; c.fill();
      if (p < 0.2) { c.globalAlpha = 1 - p * 5; for (let i = -1; i <= 1; i++) dot(c, 2 * (360 - out * 0.56), 2 * (298 + i * 7), 2.7, HOT); c.globalAlpha = 1; } }
    // what is on the agent's screen is seen only near the end of the way, and comes a very little larger as it does
    const seen = OUT((p - 0.8) / 0.2); if (p > 0 && seen > 0) { c.clip(); const sc = 0.955 + 0.045 * seen; c.translate(360, 800); c.scale(sc, sc); c.translate(-360, -800); c.globalAlpha = seen; agentScreen(c, t, R); }
    c.restore(); c.globalAlpha = 1;
    // the dots in the upper corners, over whatever is under them
    c.save(); c.scale(2, 2); E.draw(c, p > 0.9 ? NTEXT : INK, HOT); c.restore(); }
  if (app > 0 && close < 1) { c.save(); const sc = (0.88 + 0.12 * app) * (1 - 0.12 * close); c.translate(360, 800 - close * H * 1.04); c.scale(sc, sc); c.translate(-360, -800); c.globalAlpha = Math.min(1, app * 1.5); box(c, 0, 0, W, H, 66 * Math.max(1 - app, close)); c.clip(); game(c, t - T.app); c.restore(); c.globalAlpha = 1; }
  toast(c, `${APP} is on Home`, OUT((t - T.home) / 0.5) * (1 - OUT((t - T.len + 0.8) / 0.5)));
}

export function agentDemo(root) {
  const S = { start: 'side', E: edge(33), R: ring(90) }; S.R.view = 'list'; let t = still ? T.app + 3.4 : 0, xr = false, on = -1, shown = '', steps = STEPS(S.start);
  try { const q = new URLSearchParams(location.search), v = q.get('agent-phone') || localStorage.getItem('violet-agent-phone'), s = q.get('agent-start') || localStorage.getItem('violet-agent-start'), b = q.get('agent-build') || localStorage.getItem('violet-agent-build'); xr = v === 'x-ray'; if (s === 'talk' || s === 'side') S.start = s; if (b === 'code' || b === 'list') S.R.view = b; } catch { /* no store */ }
  const list = $('#agent-steps', root), sets = $$('.agent-set', root); let keys = [], says = [], rail = null; const time = $('#agent-time', root), clockEl = time && $('span', time);
  const fill = () => { steps = STEPS(S.start); if (!list) return; list.innerHTML = steps.map((p, i) => `<li><button type="button" class="agent-step" data-i="${i}"><i aria-hidden="true">${i + 1}</i><b>${p.name}</b><p><span></span></p></button></li>`).join('');
    keys = $$('.agent-step', list); says = $$('.agent-step p span', list); if (time) { $('.agent-bar', time).innerHTML = `<b></b>${steps.slice(1).map((p) => `<i style="left:${((p.at / T.len) * 100).toFixed(2)}%"></i>`).join('')}`; rail = $('.agent-bar b', time); } says.forEach((el, i) => { el.textContent = steps[i].text(steps[i].at); }); on = -1; shown = ''; };
  if (list) list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) t = steps[+b.dataset.i].at + 0.01; });
  const show = () => { root.dataset.phone = xr ? 'x-ray' : 'built'; root.dataset.start = S.start; for (const set of sets) $$('button', set).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.to === (set.dataset.k === 'start' ? S.start : set.dataset.k === 'build' ? S.R.view : xr ? 'x-ray' : 'built')))); };
  for (const set of sets) set.addEventListener('click', (e) => { const b = e.target.closest('button[data-to]'); if (!b) return; if (set.dataset.k === 'start') { S.start = b.dataset.to; t = 0; fill(); } else if (set.dataset.k === 'build') { S.R.view = b.dataset.to; t = T.send - 0.4; } else xr = b.dataset.to === 'x-ray'; try { localStorage.setItem(`violet-agent-${set.dataset.k}`, b.dataset.to); } catch { /* private window */ } show(); });
  fill(); show();
  const step = () => { let i = 0; for (let k = 0; k < steps.length; k++) if (t >= steps[k].at) i = k; return i; };
  return {
    layout() {},
    tick(dt, go) { if (go && !still) { t += dt; if (t >= T.len) t = 0; } if (!(t >= 0 && t < T.len)) t = 0;
      // the system's own dots and ring follow the run: called, listening (your voice), thinking, still
      const called = S.start === 'talk' ? TALK.press : SIDE.p2, v = voice(t);
      if (t < called || t >= T.app) S.E.set('idle'); else if (t < T.send) S.E.set('listening'); else if (t < T.built) S.E.set('thinking'); else S.E.set('listening');
      S.E.push(0, v); S.R.set(t < T.say ? 'idle' : t < T.send ? 'listen' : t < T.built ? 'think' : 'idle'); S.R.push(v); S.E.step(dt || 0.016); S.R.step(dt || 0.016);
      const i = step(), end = i < steps.length - 1 ? steps[i + 1].at : T.len, p = clamp((t - steps[i].at) / (end - steps[i].at));
      if (i !== on) { on = i; keys.forEach((k, j) => { k.classList.toggle('on', j === i); k.classList.toggle('was', j < i); }); }
      const say = steps[i].text(t); if (say !== shown && says[i]) { shown = say; says[i].textContent = say; }
      if (rail) rail.style.transform = `scaleX(${(t / T.len).toFixed(4)})`; const sec = `0:${String(Math.floor(t)).padStart(2, '0')}`; if (clockEl && clockEl.textContent !== sec) clockEl.textContent = sec; },
    draw(c) { c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; run(c, t, S); c.globalAlpha = 1; },
    // built, or seen through: seen through, the call sends light to the main chip and on, and the screen comes up with it
    view() { if (!xr) return { scan: 0, face: 0, sel: null }; const a = S.start === 'talk' ? TALK.press : SIDE.p1, lit = OUT((t - a) / 0.6) * (1 - OUT((t - a - 2.6) / 1.0)); return { scan: 1, face: 0.22 + 0.78 * OUT((t - a - 0.3) / 1.4), sel: lit > 0.01 ? [4, 1, INOUT((t - a - 0.5) / 1.0), lit] : null }; },
    // for the stage: how near it is to the side key (1 near, 0 the whole handset), how far the key is in, and the two rings of the two presses
    stage() { if (S.start === 'talk' || still) return { near: 0, press: 0, r1: 1, r2: 1, hint: 0, finger: 0 };
      const dip = (a) => Math.sin(clamp((t - a) / 0.2) * Math.PI), tap = (a) => OUT(clamp((t - a) / 0.7)), back = INOUT((t - (T.len - 1.1)) / 1.1);
      return { near: Math.max(1 - INOUT((t - SIDE.far) / 1.15), back), press: Math.max(dip(SIDE.p1), dip(SIDE.p2)), r1: tap(SIDE.p1), r2: tap(SIDE.p2), hint: t < SIDE.far ? 1 : 0, finger: OUT((t - SIDE.p1 + 0.75) / 0.6) * (1 - OUT((t - SIDE.p2 - 0.3) / 0.45)) }; },
  };
}

// for checking by eye: one moment of the run on a canvas of its own (the dots and the ring stand still in it)
export function frameAt(t, start = 'side', view = 'list') {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), S = { start, E: edge(33), R: ring(90) }; S.R.view = view;
  S.E.set(t < T.send ? 'listening' : 'thinking'); S.R.set(t < T.say ? 'idle' : t < T.send ? 'listen' : 'think'); for (let i = 0; i < 30; i++) { S.E.push(0, 0.4); S.R.push(0.4); S.E.step(0.016); S.R.step(0.016); }
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; run(c, t, S); return cv;
}
