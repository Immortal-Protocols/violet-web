// The agent, shown at work: a scripted run drawn onto a handset's screen (720 by 1600), in the system's own design.
// Its screens are the system's reference pictures (Home with the agent's liquid at the edge, the ring of dots coming,
// the agent's dark screen, the Store); what happens on them is drawn over these in the same colours and measures.
// Three parts, one after the other, each a part of the page's telling:
//   build   Home; two presses of the power key; the ring runs round the screen; the agent's screen opens out of the
//           liquid; you say what you want; it plans, writes (real lines of code), builds and installs; the app opens
//           and is played; you ask for a change and the running app changes; you swipe it away: on Home the new app
//           stands at the top
//   share   you hold the new tile; "Share to the Store"; the Store opens, the agent publishes it; it is in the list
//   store   the Store: what people have built, with who built it; one is fetched
// The app is a small game of our own in the maze-and-dots kind (its own shapes; nobody else's characters).
// Everything here is a simulation: nothing is built while you watch, and the code shown is an example.
// The handset is either the stage's (layouts a, b: main.js asks for draw() and view()) or one drawn into the cards of
// this file (c: one large card for each part, in a row; d: one box and a pill of the three parts).
import { $, $$, clamp, smooth, lerp, still, liquid } from './kit.js';
import { xrayView } from './xray.js';

const W = 720, H = 1600, G = '#e0dfd8', CARD = '#f3f2ed', INK = '#292827', INK2 = '#77756f', HOT = '#ff5a14', NIGHT = '#292827', NCARD = '#4a4947', NTEXT = '#f3f2ed', NTEXT2 = '#a3a19b', FONT = '"Space Grotesk Variable", system-ui, sans-serif', MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const pic = (n) => Object.assign(new Image(), { src: `/screens/${n}.png` }), IM = { home: pic('home-agent-liquid'), coming: pic('agent-around-coming'), around: pic('agent-around'), agent: pic('agent-around-open'), store: pic('store') };
const ok = (im) => im.complete && im.naturalWidth > 0;
const ASK = 'Build a maze game where I collect dots', FIX = 'Add power-ups that freeze the chasers', APP = 'Dot maze';

// ── the script: seconds within each part
const B = { press: 1.5, ring: 2.0, open: 3.0, say: 4.4, said: 8.0, send: 8.6, plan: 9.4, write: 11.2, wrote: 21.6, built1: 24.0, built: 25.2, app: 26.0, call2: 30.4, say2: 31.2, said2: 34.2, changed: 36.6, close: 40.6, len: 44 };
const S = { press: 1.2, menu: 2.0, tap: 3.8, store: 4.4, sheet: 5.2, hand: 7.4, done: 10.6, len: 14.5 };
const U = { scroll: 1.4, rest: 7.6, tap: 8.8, got: 9.8, len: 13 };
export const PARTS = [
  { len: B.len, rest: B.app + 3.4, name: 'Build any app', text: 'Say what you want. The agent writes it, builds it and puts it on your Home.' },
  { len: S.len, rest: S.done + 1.6, name: 'Share it', text: 'Hold your app and share it. It becomes a public repository, and the Store lists it.' },
  { len: U.len, rest: 3, name: 'Get what others built', text: 'The Store is what people with a Violet phone have made. Get an app, or change it into your own.' },
];
const STARTS = PARTS.map((p, i) => PARTS.slice(0, i).reduce((s, x) => s + x.len, 0)), TOTAL = STARTS[2] + PARTS[2].len;

// ── the code that is written (an example of what such an app's code looks like)
const CODE = ['// maze.rs', 'use violet::{App, Canvas, Swipe};', '', 'const MAZE: [&str; 13] = [', '    "###########",', '    "#....#....#",', '    "#.##.#.##.#",', '    "#.........#",', '    // …', '];', '', 'struct Game {', '    player: Cell,', '    chasers: [Chaser; 3],', '    dots: Vec<Cell>,', '    score: u32,', '}', '', 'impl App for Game {', '    fn swipe(&mut self, s: Swipe) {', '        self.player.turn(s.direction());', '    }', '', '    fn tick(&mut self) {', '        self.player.step(&MAZE);', '        if self.dots.eat(self.player.at) {', '            self.score += 10;', '        }', '        for c in &mut self.chasers {', '            c.follow(self.player.at, &MAZE);', '        }', '    }', '', '    fn draw(&self, c: &mut Canvas) {', '        c.walls(&MAZE);', '        c.dots(&self.dots);', '        c.sprite(self.player.at);', '    }', '}'];

// ── the game: a maze, the dots in it, the way through it (planned once: always to the nearest dot)
const MAZE = ['###########', '#....#....#', '#.##.#.##.#', '#.........#', '#.##.#.##.#', '#....#....#', '###.###.###', '#....#....#', '#.##.#.##.#', '#.........#', '#.##.#.##.#', '#....#....#', '###########'];
const free = (x, y) => !!MAZE[y] && MAZE[y][x] === '.', wall = (x, y) => !!MAZE[y] && MAZE[y][x] === '#', id = (x, y) => y * 16 + x, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function way(from, want, first = 0) {
  const q = [from], prev = new Map([[id(...from), null]]);
  while (q.length) { const c = q.shift(); if (c !== from && want(c[0], c[1])) { const out = []; for (let k = c; k !== from; k = prev.get(id(...k))) out.unshift(k); return out; }
    for (let i = 0; i < 4; i++) { const d = DIRS[(i + first) % 4], n = [c[0] + d[0], c[1] + d[1]]; if (free(n[0], n[1]) && !prev.has(id(...n))) { prev.set(id(...n), c); q.push(n); } } }
  return [];
}
const PACE = 5, GP = B.changed - B.app;   // cells a second; when (in the game's own seconds) the power-ups arrive
const GAME = (() => {
  const path = [[1, 1]], eaten = new Map([[id(1, 1), 0]]); let dir = 0;
  while (path.length < 190) { const at = path[path.length - 1], next = way(at, (x, y) => !eaten.has(id(x, y)), dir); if (!next.length) break;
    for (const c of next) { const p = path[path.length - 1]; dir = DIRS.findIndex((d) => d[0] === c[0] - p[0] && d[1] === c[1] - p[1]); path.push(c); if (!eaten.has(id(...c))) eaten.set(id(...c), path.length - 1); } }
  // three chasers at half the pace, each after where the player was a moment ago: they come near and never arrive
  const chase = (start, lag, back) => { const out = [start]; for (let i = 1; i < path.length; i++) { let c = out[i - 1]; if (i % 2 === lag) { const goal = path[Math.max(0, i - back)], n = way(c, (x, y) => x === goal[0] && y === goal[1])[0], me = path[i], soon = path[Math.min(path.length - 1, i + 1)];
        if (n && Math.abs(n[0] - me[0]) + Math.abs(n[1] - me[1]) > 1 && Math.abs(n[0] - soon[0]) + Math.abs(n[1] - soon[1]) > 1) c = n; } out.push(c); } return out; };
  const dots = []; MAZE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') dots.push([x, y, eaten.get(id(x, y)) ?? 1e9]); }));
  // the power-ups lie on the player's way, a little after they were asked for and once more later
  const s0 = Math.ceil(GP * PACE), ups = [s0 + 7, s0 + 30].filter((e) => e < path.length - 2);
  return { path, dots, chasers: [chase([9, 11], 0, 3), chase([9, 1], 1, 4), chase([1, 11], 0, 6)], ups, FREEZE: 16 };
})();
const at = (list, s) => { const i = Math.max(0, Math.min(list.length - 2, Math.floor(s))), f = smooth(Math.min(1, s - i)), a = list[i], b = list[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };

// ── drawing
const out3 = (x) => 1 - Math.pow(1 - clamp(x), 3), box = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
const font = (c, px, weight = 400, face = FONT) => { c.font = `${weight} ${px}px ${face}`; };
const dot = (c, x, y, r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const img = (c, im, fill = G) => { if (ok(im)) c.drawImage(im, 0, 0, W, H); else { c.fillStyle = fill; c.fillRect(0, 0, W, H); } };
function lines(c, text, max) { const out = []; let line = ''; for (const w of text.split(' ')) { const next = line ? line + ' ' + w : w; if (c.measureText(next).width > max && line) { out.push(line); line = w; } else line = next; } if (line) out.push(line); return out; }
function typed(c, text, part, x, y, px, max, colour, weight = 300) { font(c, px, weight); c.fillStyle = colour; c.textBaseline = 'alphabetic'; const all = lines(c, text, max); let left = Math.floor(text.length * clamp(part));
  all.forEach((l, i) => { const show = l.slice(0, Math.max(0, left)); left -= l.length + 1; if (show) c.fillText(show, x, y + i * px * 1.16); }); return all.length; }
const tick = (c, x, y, k, colour = NIGHT, s = 1) => { c.strokeStyle = colour; c.lineWidth = 4 * s; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 8 * s, y + 1 * s); c.lineTo(x - 2 * s, y + 7 * s); c.lineTo(x - 2 * s + 11 * s * k, y + 7 * s - 13 * s * k); c.stroke(); };
// the agent's own mark while it works: a ring of fine points going round
const grains = (c, x, y, r, t, colour = NTEXT) => { for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.2832 + t * 2.2, j = Math.sin(i * 12.9898) * 43758.5453, n = j - Math.floor(j); dot(c, x + Math.cos(a) * (r + (n - 0.5) * r * 0.22), y + Math.sin(a) * (r + (n - 0.5) * r * 0.22), 1.3 + n * 1.4, colour); } };
// a small picture of dots for an app, made from its name (five by five, the same left and right)
function icon(c, name, x, y, cell, colour) { let h = 2166136261; for (const ch of name) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if ((h >> (j * 3 + i)) & 1 || (i === 2 && j === 2)) { dot(c, x + (i + 0.5) * cell, y + (j + 0.5) * cell, cell * 0.36, colour); if (i < 2) dot(c, x + (4 - i + 0.5) * cell, y + (j + 0.5) * cell, cell * 0.36, colour); } }
// the agent's ring: two rows of dots round the whole screen, coming out of the liquid beside the power key
const RING = [10, 21].map((inset) => { const r = 78 - inset * 0.5, x0 = inset, y0 = inset, x1 = W - inset, y1 = H - inset, pts = [], step = 10.5;
  const line = (ax, ay, bx, by) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step)); for (let i = 0; i < n; i++) pts.push([ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n]); };
  const arc = (cx, cy, a0) => { const n = Math.max(2, Math.round((r * Math.PI) / 2 / step)); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * (Math.PI / 2); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  line(x1, 600, x1, y1 - r); arc(x1 - r, y1 - r, 0); line(x1 - r, y1, x0 + r, y1); arc(x0 + r, y1 - r, Math.PI / 2); line(x0, y1 - r, x0, y0 + r); arc(x0 + r, y0 + r, Math.PI); line(x0 + r, y0, x1 - r, y0); arc(x1 - r, y0 + r, -Math.PI / 2); line(x1, y0 + r, x1, 600);
  return pts; });
function ring(c, k, t) { if (k <= 0.003) return; for (const pts of RING) { const n = pts.length, half = n / 2; for (let i = 0; i < n; i++) { const d = Math.min(i, n - i) / half; if (d > k) continue; c.globalAlpha = (0.5 + 0.5 * Math.sin(i * 0.09 - t * 5)) * Math.min(1, (k - d) * 8); dot(c, pts[i][0], pts[i][1], 2.5, HOT); } } c.globalAlpha = 1; }
const toast = (c, text, k) => { if (k <= 0.003) return; font(c, 26); const w = c.measureText(text).width + 64; c.globalAlpha = k; c.fillStyle = CARD; box(c, 360 - w / 2, 22 - (1 - k) * 26, w, 60, 30); c.fill(); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 360, 53 - (1 - k) * 26); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha = 1; };
const pulse = (t, a, b) => smooth((t - a) / 0.35) * (1 - smooth((t - b) / 0.35));

// the game: dark, the walls as rounded lines, the dots light; the player in the accent, the chasers as small faces
function game(c, g) {
  const s = Math.min(GAME.path.length - 1.01, Math.max(0, g) * PACE), C = 60, X = 30, Y = 262, px = (x) => X + (x + 0.5) * C, py = (y) => Y + (y + 0.5) * C;
  const frozen = GAME.ups.reduce((n, e) => n + clamp(s - e, 0, GAME.FREEZE), 0), cold = GAME.ups.some((e) => s >= e && s < e + GAME.FREEZE), score = GAME.dots.filter((d) => d[2] <= s).length;
  c.fillStyle = '#1c1b1a'; c.fillRect(0, 0, W, H);
  font(c, 56, 300); c.fillStyle = NTEXT; c.textBaseline = 'alphabetic'; c.fillText(APP, 40, 176);
  font(c, 40, 400, MONO); c.textAlign = 'right'; c.fillText(String(score * 10).padStart(4, '0'), 680, 174); c.textAlign = 'left';
  c.strokeStyle = '#5d5b57'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath();
  MAZE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '#') return; const r = wall(x + 1, y), d = wall(x, y + 1); if (r) { c.moveTo(px(x), py(y)); c.lineTo(px(x + 1), py(y)); } if (d) { c.moveTo(px(x), py(y)); c.lineTo(px(x), py(y + 1)); } if (!r && !d && !wall(x - 1, y) && !wall(x, y - 1)) { c.moveTo(px(x), py(y)); c.lineTo(px(x) + 0.1, py(y)); } })); c.stroke();
  const upCells = GAME.ups.map((e) => GAME.path[e]);
  for (const [x, y, when] of GAME.dots) { if (g >= GP && upCells.some((u) => u[0] === x && u[1] === y)) continue; const gone = clamp((s - when + 0.5) * 3); if (gone < 1) dot(c, px(x), py(y), 5.5 * (1 - gone), NTEXT); }
  if (g >= GP) GAME.ups.forEach((e, i) => { if (s >= e) return; const [x, y] = GAME.path[e], k = out3((g - GP - i * 0.25) / 0.5); if (k > 0) { c.globalAlpha = 0.25; dot(c, px(x), py(y), (22 + 5 * Math.sin(g * 5 + i)) * k, HOT); c.globalAlpha = 1; dot(c, px(x), py(y), 12 * k, HOT); } });
  GAME.chasers.forEach((list, n) => { const [x, y] = at(list, s - frozen), cx = px(x), cy = py(y) + (cold ? 0 : 2 * Math.sin(g * 6 + n * 2)); c.globalAlpha = cold ? 0.45 : 1; c.fillStyle = cold ? '#77756f' : NTEXT; box(c, cx - 19, cy - 19, 38, 38, 11); c.fill(); dot(c, cx - 7, cy - 3, 4.2, '#1c1b1a'); dot(c, cx + 7, cy - 3, 4.2, '#1c1b1a'); c.globalAlpha = 1; });
  for (let i = 3; i >= 1; i--) { const [x, y] = at(GAME.path, Math.max(0, s - i * 0.42)); c.globalAlpha = 0.34 - i * 0.08; dot(c, px(x), py(y), 20 - i * 4, HOT); } c.globalAlpha = 1;
  { const [x, y] = at(GAME.path, s), [x2, y2] = at(GAME.path, Math.min(GAME.path.length - 1.01, s + 0.4)), dx = Math.sign(Math.round((x2 - x) * 10)), dy = Math.sign(Math.round((y2 - y) * 10)); dot(c, px(x), py(y), 21, HOT); dot(c, px(x) + dx * 8, py(y) + dy * 8, 5.5, '#1c1b1a'); }
  [['collected', String(score)], ['chasers', cold ? 'frozen' : '3']].forEach(([name, val], i) => { const bx = 30 + i * 336; c.fillStyle = '#2f2e2c'; box(c, bx, 1080, 324, 176, 14); c.fill(); font(c, 28); c.fillStyle = NTEXT2; c.fillText(name, bx + 28, 1134); font(c, 66, 300); c.fillStyle = i && cold ? HOT : NTEXT; c.fillText(val, bx + 26, 1222); });
  font(c, 28); c.fillStyle = NTEXT2; c.textAlign = 'center'; c.fillText('swipe to steer', 360, 1340); c.textAlign = 'left';
}

// the agent's screen: listening, then at work
function agentScreen(c, t) {
  img(c, IM.agent, NIGHT);
  const say = clamp((t - B.say) / (B.said - B.say));
  if (t >= B.say && t < B.send + 0.5) { c.fillStyle = NCARD; c.fillRect(40, 1420, 540, 70); typed(c, ASK, say, 56, 1466, 30, 560, NTEXT, 400); }
  const k = smooth((t - B.send) / 0.55); if (k <= 0) return;
  c.globalAlpha = k; c.fillStyle = NIGHT; c.fillRect(30, 96, 660, 1300);
  const done = t >= B.built, word = t < B.plan ? 'thinking' : done ? 'built' : 'building', el = Math.min(t, B.built) - B.send;
  if (done) { dot(c, 74, 200, 20, HOT); tick(c, 74, 197, out3((t - B.built) / 0.3), NIGHT, 1.2); } else grains(c, 74, 200, 26, t);
  font(c, 30); c.fillStyle = NTEXT2; c.fillText(word, 122, 211); c.textAlign = 'right'; c.fillText(`0:${String(Math.floor(el)).padStart(2, '0')}`, 672, 211); c.textAlign = 'left';
  typed(c, ASK, 1, 48, 330, 46, 620, NTEXT);
  [['plan', 'a maze, a player, three chasers', B.plan, B.write], ['write', 'src/maze.rs', B.write, B.wrote], ['build', 'for the phone', B.wrote, B.built1], ['install', 'on Home', B.built1, B.built]].forEach(([name, what, a, b], i) => { const y = 500 + i * 60, on = smooth((t - a) / 0.3); if (on <= 0) return; c.globalAlpha = k * on;
    if (t >= b) { dot(c, 62, y, 13, NTEXT); tick(c, 62, y - 3, out3((t - b) / 0.25), NIGHT, 0.8); } else { c.strokeStyle = NTEXT2; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(62, y, 11, t * 7, t * 7 + 4.4); c.stroke(); }
    font(c, 30); c.fillStyle = NTEXT; c.fillText(name, 96, y + 10); font(c, 25); c.fillStyle = NTEXT2; c.textAlign = 'right'; c.fillText(what, 672, y + 9); c.textAlign = 'left'; });
  // the code as it is written: real lines, the newest at the foot
  const cw = smooth((t - B.write + 0.2) / 0.4); if (cw > 0) { c.globalAlpha = k * cw; c.fillStyle = '#353432'; box(c, 40, 730, 640, 650, 14); c.fill(); c.save(); box(c, 40, 730, 640, 650, 14); c.clip();
    const wrote = clamp((t - B.write) / (B.wrote - B.write)) * CODE.length, n = Math.min(CODE.length - 1, Math.floor(wrote)), LH = 34, room = 17, off = Math.max(0, n - room + 1) * LH; font(c, 21, 400, MONO); c.textBaseline = 'alphabetic';
    for (let i = 0; i <= n; i++) { const y = 782 + i * LH - off; if (y < 740 || y > 1380) continue; const line = CODE[i], show = i === n && wrote < CODE.length ? line.slice(0, Math.ceil(line.length * (wrote - n))) : line; c.fillStyle = line.trimStart().startsWith('//') ? NTEXT2 : /^(use|const|struct|impl|\s+fn|\s+for|\s+if)\b/.test(line) ? '#ffb38f' : NTEXT; c.fillText(show, 64, y);
      if (i === n && t < B.wrote && Math.floor(t * 3) % 2) { c.fillStyle = HOT; c.fillRect(64 + c.measureText(show).width + 3, y - 20, 11, 24); } }
    c.restore(); }
  c.globalAlpha = 1;
}

// Home after the app was made: the new tile at the top, everything else a row lower
function home2(c, k, t) {
  c.fillStyle = G; c.fillRect(0, 0, W, H); const shift = 176 * out3(k);
  if (ok(IM.home)) { c.drawImage(IM.home, 0, 0, 720, 80, 0, 0, 720, 80); c.drawImage(IM.home, 0, 80, 720, 1520, 0, 80 + shift, 720, 1520); }
  const a = out3((k - 0.25) / 0.6); if (a <= 0) return; c.save(); c.translate(360, 162); c.scale(0.94 + 0.06 * a, 0.94 + 0.06 * a); c.translate(-360, -162); c.globalAlpha = a;
  c.fillStyle = CARD; box(c, 24, 80, 672, 164, 12); c.fill(); font(c, 34); c.fillStyle = INK; c.textBaseline = 'alphabetic'; c.fillText(APP, 48, 134); icon(c, APP, 48, 164, 11, INK);
  dot(c, 656, 122, 9 + 2 * Math.sin(t * 4), HOT); font(c, 24); c.fillStyle = INK2; c.textAlign = 'right'; c.fillText('new', 636, 130); c.textAlign = 'left'; c.restore();
  // once, as it lands: a ring of the accent leaves the tile
  const r = clamp((k - 0.5) / 0.5); if (r > 0 && r < 1) { c.globalAlpha = (1 - r) * 0.8; c.strokeStyle = HOT; c.lineWidth = 5; box(c, 24 - r * 16, 80 - r * 16, 672 + r * 32, 164 + r * 32, 12 + r * 16); c.stroke(); c.globalAlpha = 1; }
}

// the Store: the reference's head and foot, and between them the list (who built each one is said)
const APPS = [[APP, 'you', 'just now'], ['Moon Lander', 'wonderdawg', '21k fetched'], ['Weather', 'maya-r', '18k fetched'], ['Hypernova', 'emre.k', '17k fetched'], ['Browser', 'anika.s', '15k fetched'], ['Stack', 'tobi-w', '15k fetched'], ['Camera', 'maya-r', '13k fetched'], ['Orbit', 'lucia.m', '11k fetched'], ['Scorekeeper', 'kenji-o', '9k fetched'], ['Tides', 'sam.ade', '8k fetched'], ['Mixtape', 'ines-p', '7k fetched'], ['Field notes', 'hao.l', '6k fetched'], ['Chess', 'nora-v', '5k fetched']];
function store(c, { from = 0, scroll = 0, got = -1, gotK = 0, t = 0 }) {
  c.fillStyle = G; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.rect(0, 420, W, 990); c.clip();
  APPS.slice(from).forEach(([name, who, n], i) => { const y = 436 + i * 136 - scroll; if (y < 280 || y > 1420) return; const mine = name === APP;
    c.fillStyle = CARD; box(c, 24, y, 672, 128, 12); c.fill(); font(c, 24); c.fillStyle = INK2; c.textAlign = 'center'; c.fillText(String(i + 1), 62, y + 72); c.textAlign = 'left';
    icon(c, name, 104, y + 37, 11, INK); font(c, 34); c.fillStyle = INK; c.fillText(name, 196, y + 60); font(c, 22); c.fillStyle = INK2; c.fillText(`by ${who} · ${n}`, 196, y + 96);
    if (mine) { dot(c, 632, y + 64, 9 + 2 * Math.sin(t * 4), HOT); return; }
    const on = i + from === got ? gotK : 0; c.fillStyle = on > 0.5 ? INK : G; box(c, 588, y + 24, 80, 80, 10); c.fill();
    if (on > 0.5) tick(c, 628, y + 60, out3((on - 0.5) * 2), CARD, 1.3); else { c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(628, y + 44); c.lineTo(628, y + 76); c.moveTo(616, y + 64); c.lineTo(628, y + 76); c.lineTo(640, y + 64); c.moveTo(612, y + 88); c.lineTo(644, y + 88); c.stroke(); } });
  c.restore();
  if (ok(IM.store)) { c.drawImage(IM.store, 0, 0, 720, 420, 0, 0, 720, 420); c.drawImage(IM.store, 0, 1400, 720, 200, 0, 1400, 720, 200); }
  else { font(c, 60, 300); c.fillStyle = INK; c.fillText('Store', 48, 160); c.fillStyle = HOT; box(c, 24, 1414, 672, 162, 12); c.fill(); }
}

const PART = [
  // build
  (c, t) => {
    const app = out3((t - B.app) / 0.7), close = smooth((t - B.close) / 0.9);
    if (close > 0) home2(c, smooth((t - B.close - 0.15) / 1.2), t);
    else if (app < 1) { img(c, IM.home);
      const co = smooth((t - B.ring) / 0.4), ar = smooth((t - B.ring - 0.3) / 0.5); if (co > 0 && ok(IM.coming)) { c.globalAlpha = co; c.drawImage(IM.coming, 0, 0, W, H); c.globalAlpha = 1; } if (ar > 0 && ok(IM.around)) { c.globalAlpha = ar; c.drawImage(IM.around, 0, 0, W, H); c.globalAlpha = 1; }
      // the two presses of the power key: two rings of the accent out of the edge where the liquid waits
      for (const at0 of [B.press, B.press + 0.24]) { const r = clamp((t - at0) / 0.5); if (r > 0 && r < 1) { c.globalAlpha = (1 - r) * 0.9; c.strokeStyle = HOT; c.lineWidth = 6; c.beginPath(); c.arc(724, 600, 30 + r * 120, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.globalAlpha = 1; } }
      const op = out3((t - B.open) / 0.9); if (op > 0) { c.save(); c.beginPath(); c.arc(720, 600, op * 1800, 0, 7); c.clip(); agentScreen(c, t); c.restore(); } }
    if (app > 0 && close < 1) { c.save(); const sc = (0.9 + 0.1 * app) * (1 - 0.1 * close); c.translate(360, 800 - close * H * 1.02); c.scale(sc, sc); c.translate(-360, -800); c.globalAlpha = app; box(c, 0, 0, W, H, 60 * Math.max(1 - app, close)); c.clip();
      game(c, t - B.app);
      // the change, asked for while it runs: the ring comes round the app; the words are written into a black bar at the foot
      const lis = pulse(t, B.call2, B.changed + 0.9); if (lis > 0.003) { ring(c, lis, t); const y = 1470 + (1 - lis) * 140, work = t >= B.said2 + 0.4, done = t >= B.changed; c.globalAlpha = lis; c.fillStyle = '#0d0d0c'; box(c, 24, y, 568, 100, 14); c.fill();
        if (!work) typed(c, FIX, (t - B.say2) / (B.said2 - B.say2), 52, y + 61, 27, 520, NTEXT, 400); else { if (done) { dot(c, 70, y + 50, 16, HOT); tick(c, 70, y + 47, out3((t - B.changed) / 0.3), '#0d0d0c'); } else { c.strokeStyle = HOT; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(70, y + 50, 13, t * 7, t * 7 + 4.4); c.stroke(); } font(c, 27); c.fillStyle = NTEXT; c.fillText(done ? 'changed' : 'adding power-ups', 104, y + 60); }
        c.fillStyle = HOT; box(c, 604, y, 92, 100, 14); c.fill(); c.fillStyle = '#0d0d0c'; for (let i = 0; i < 4; i++) { const hgt = work ? 8 : 12 + 26 * Math.abs(Math.sin(t * 9 + i * 1.9)); box(c, 628 + i * 12, y + 50 - hgt / 2, 6, hgt, 3); c.fill(); } c.globalAlpha = 1; }
      c.restore(); c.globalAlpha = 1; }
    toast(c, `${APP} is on Home`, pulse(t, B.built + 0.3, B.built + 3.0));
  },
  // share
  (c, t) => {
    const st = smooth((t - S.store) / 0.5);
    if (st < 1) { home2(c, 1, t); const hold = pulse(t, S.press, S.store);
      if (hold > 0) { c.globalAlpha = 0.07 * hold; c.fillStyle = INK; box(c, 24, 80, 672, 164, 12); c.fill(); c.globalAlpha = 0.2 * (1 - smooth((t - S.menu) / 0.4)); dot(c, 380, 162, 34, INK); c.globalAlpha = 1; }
      const m = out3((t - S.menu) / 0.4) * (1 - smooth((t - S.store + 0.2) / 0.3)); if (m > 0) { c.save(); c.translate(680, 256); c.scale(0.9 + 0.1 * m, 0.9 + 0.1 * m); c.translate(-680, -256); c.globalAlpha = m; c.fillStyle = NIGHT; box(c, 300, 256, 396, 264, 14); c.fill();
        [['Open', 0], ['Share to the Store', 1], ['Remove', 2]].forEach(([w, i]) => { const y = 256 + 16 + i * 78, hit = i === 1 && t >= S.tap; if (hit) { c.fillStyle = HOT; box(c, 312, y, 372, 74, 10); c.fill(); } font(c, 30); c.fillStyle = hit ? NIGHT : NTEXT; c.fillText(w, 336, y + 47); }); c.restore(); c.globalAlpha = 1; } }
    if (st > 0) { c.globalAlpha = st; const pub = t >= S.done; store(c, { from: pub ? 0 : 1, t });
      // the sheet: where the app lies, and the key that hands it to the agent
      const sh = out3((t - S.sheet) / 0.5) * (1 - smooth((t - S.done) / 0.4)); if (sh > 0) { c.globalAlpha = st * sh * 0.5; c.fillStyle = NIGHT; c.fillRect(0, 0, W, H); c.globalAlpha = st * sh; const y = 1216 + (1 - sh) * 80; c.fillStyle = CARD; box(c, 24, y, 672, 184, 12); c.fill(); font(c, 22); c.fillStyle = INK2; c.fillText('GitHub', 48, y + 52); typed(c, 'github.com/you/dot-maze', (t - S.sheet - 0.4) / 1.4, 48, y + 124, 36, 620, INK, 400);
        const hand = t >= S.hand; c.fillStyle = HOT; box(c, 24, y + 198, 672, 162, 12); c.fill(); font(c, 40); c.fillStyle = INK; c.textAlign = 'center'; c.fillText(hand ? 'publishing' : 'Hand to the agent', hand ? 380 : 360, y + 292); c.textAlign = 'left'; if (hand) { c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.arc(246, y + 279, 15, t * 7, t * 7 + 4.4); c.stroke(); } }
      c.globalAlpha = 1; toast(c, `${APP} is in the Store`, pulse(t, S.done + 0.2, S.done + 3.2)); }
  },
  // the store
  (c, t) => { const sc = smooth((t - U.scroll) / (U.rest - U.scroll)) * 4.6 * 136, gk = clamp((t - U.tap) / 0.8); store(c, { from: 0, scroll: sc, got: 9, gotK: gk, t });
    if (t >= U.tap - 0.25 && t < U.tap + 0.5) { c.globalAlpha = 0.2; dot(c, 628, 436 + 9 * 136 - sc + 64, 34, INK); c.globalAlpha = 1; } toast(c, 'Tides is on Home', pulse(t, U.got, U.got + 2.6)); },
];

export function agentDemo(root) {
  let t = still ? B.app + 3.4 : 0, layout = '', xr = false, views = [], onCard = 0, local = PARTS.map((p) => p.rest);
  try { const v = new URLSearchParams(location.search).get('agent-phone') || localStorage.getItem('violet-agent-phone'); xr = v === 'x-ray'; } catch { /* no store */ }
  const list = $('#agent-steps', root), cards = $('#agent-cards', root), set = $('.agent-set', root); let on = -1, keys = [], bars = [], pillSet = null, capEl = null;
  const where = (tt = t) => { const i = tt >= STARTS[2] ? 2 : tt >= STARTS[1] ? 1 : 0; return [i, tt - STARTS[i]]; };
  if (list) { list.innerHTML = PARTS.map((p, i) => `<li><button type="button" class="agent-step" data-i="${i}"><i aria-hidden="true"></i><b>${p.name}</b><p><span>${p.text}</span></p><u aria-hidden="true"></u></button></li>`).join('');
    list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) t = STARTS[+b.dataset.i] + 0.01; }); keys = $$('.agent-step', list); bars = $$('.agent-step u', list); }
  const showX = () => { root.dataset.phone = xr ? 'x-ray' : 'built'; if (set) $$('button', set).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.to === 'x-ray') === xr))); };
  if (set) set.addEventListener('click', (e) => { const b = e.target.closest('button[data-to]'); if (!b) return; xr = b.dataset.to === 'x-ray'; try { localStorage.setItem('violet-agent-phone', b.dataset.to); } catch { /* private window */ } showX(); }); showX();
  const draw = (c, tt = t) => { c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const [i, lt] = where(tt); PART[i](c, lt); c.globalAlpha = 1; };
  // what the handset is while this runs: built, or seen through. Seen through, the two presses send light to the main
  // chip and on through the board, and the screen comes up with it.
  const view = (tt = t) => { if (!xr) return { scan: 0, face: 0, sel: null }; const [i, lt] = where(tt); if (i) return { scan: 1, face: 1, sel: null };
    const lit = smooth((lt - B.press) / 0.45) * (1 - smooth((lt - B.open - 0.6) / 0.9)); return { scan: 1, face: 0.22 + 0.78 * smooth((lt - B.ring) / 1.4), sel: lit > 0.01 ? [4, 1, smooth((lt - B.press - 0.5) / 1.0), lit] : null }; };
  // a handset of its own in a card: the shared scanner's handset, with this run on its screen
  const seat = (cv, time, big) => { let v = null; v = xrayView(cv, { pose: (now) => { const tt = time(), w = view(tt); v.phone.onScreen = (sc) => draw(sc, tt); v.phone.sel = w.sel; v.phone.glare = 0.1; v.phone.rawScreen(true);
      return { x: 0, y: 0, s: big ? 1.24 : 1.2, rx: 0.02, ry: (still ? -0.16 : -0.16 + 0.05 * Math.sin(now * 0.4)), scan: w.scan, xr: 1, pal: 0, face: w.scan ? w.face : 0, light: 1 }; } });
    const real = v.ctx; v.ctx = { clearRect: (...a) => real.clearRect(...a), drawImage: (...a) => { real.drawImage(...a); v.phone.onScreen = null; v.phone.sel = null; v.phone.glare = 1; v.phone.rawScreen(false); } }; views.push(v); };
  const pad = (d) => `<button type="button" class="paddle${d < 0 ? ' back' : ''}" aria-label="${d < 0 ? 'the part before' : 'the next part'}" data-d="${d}"></button>`;
  function build(v) {
    for (const x of views) x.remove(); views = []; pillSet = null; capEl = null; if (!cards) return; cards.innerHTML = '';
    if (v === 'c') {
      cards.innerHTML = `<div class="agent-row">${PARTS.map((p, i) => `<article class="media agent-card" data-i="${i}"><div class="agent-text"><h3>${p.name}</h3><p>${p.text}</p></div><div class="agent-pic"><canvas aria-hidden="true"></canvas></div></article>`).join('')}</div><div class="agent-nav"><div class="agent-dots" aria-hidden="true">${PARTS.map(() => '<i></i>').join('')}</div><div class="agent-pads">${pad(-1)}${pad(1)}</div></div>`;
      const row = $('.agent-row', cards), els = $$('.agent-card', cards), dots = $$('.agent-dots i', cards), pads = $$('.paddle', cards); onCard = -1;
      els.forEach((el, i) => seat($('canvas', el), () => STARTS[i] + Math.min(local[i], PARTS[i].len - 0.01), false));
      const mark = () => { const m = row.scrollLeft + row.clientWidth / 2; let best = 0, d = 1e9; els.forEach((c, i) => { const x = Math.abs(c.offsetLeft + c.offsetWidth / 2 - m); if (x < d) { d = x; best = i; } }); if (best !== onCard) { if (onCard >= 0) local[onCard] = PARTS[onCard].rest; onCard = best; local[best] = 0; els.forEach((c, j) => c.classList.toggle('on', j === best)); dots.forEach((x, j) => x.classList.toggle('on', j === best)); } pads[0].disabled = best === 0; pads[1].disabled = best === els.length - 1; };
      const to = (i) => { const c = els[Math.max(0, Math.min(els.length - 1, i))]; row.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - row.clientWidth / 2, behavior: still ? 'auto' : 'smooth' }); };
      row.addEventListener('scroll', mark, { passive: true }); new ResizeObserver(mark).observe(row); mark(); pads.forEach((b) => b.addEventListener('click', () => to(onCard + +b.dataset.d))); els.forEach((c, i) => c.addEventListener('click', () => { if (i !== onCard) to(i); }));
    } else if (v === 'd') {
      cards.innerHTML = `<div class="agent-box media"><div class="agent-pic"><canvas aria-hidden="true"></canvas></div></div><div class="agent-tabs"><div class="agent-pill">${PARTS.map((p) => `<button type="button" class="chip">${p.name}</button>`).join('')}</div></div><p class="agent-cap"></p>`;
      seat($('canvas', cards), () => t, true); const pill = $('.agent-pill', cards); pillSet = liquid(pill, (i) => { t = STARTS[i] + 0.01; }); $$('button', pill).forEach((b, i) => b.addEventListener('click', () => { t = STARTS[i] + 0.01; })); capEl = $('.agent-cap', cards);
    }
    on = -1;
  }
  let seen = false, last = 0; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(root);
  const api = {
    layout(v) { if (v === layout) return; layout = v; build(v); },
    tick(dt, run) { if (run && !still) { t += dt; if (t >= TOTAL) t = 0; } if (!(t >= 0 && t < TOTAL)) t = 0;
      const [i, lt] = where(), p = clamp(lt / PARTS[i].len);
      if (i !== on) { on = i; keys.forEach((k, j) => { k.classList.toggle('on', j === i); k.classList.toggle('was', j < i); }); if (pillSet) pillSet(i); if (capEl) capEl.textContent = PARTS[i].text; }
      bars.forEach((b, j) => { b.style.transform = `scaleX(${j === i ? p.toFixed(4) : 0})`; }); },
    draw, view,
  };
  // in the layouts with cards the run is not driven by the stage: it runs by itself while the section is in view
  const self = (now) => { requestAnimationFrame(self); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!seen || still) return;
    if (layout === 'c' && onCard >= 0) { local[onCard] += dt; if (local[onCard] >= PARTS[onCard].len) local[onCard] = 0; } else if (layout === 'd') api.tick(dt, true); };
  requestAnimationFrame(self);
  return api;
}
