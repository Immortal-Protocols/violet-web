// The agent, shown at work: one scripted run drawn onto the stage handset's screen (720 by 1600), in the system's own
// design, and told beside it in five steps that are there from the start.
//   1  the side key is pressed twice (the stage comes near for it: main.js asks stage() how near, and how far the key is in)
//   2  the agent's liquid, which waits at that edge of Home, opens into the agent's screen. You speak: there is no sound
//      on a page, so the voice is shown: the dots in the upper corners (left: you, in the accent; right: the agent) and
//      a row at the top move with it, a field of dots in the middle is the voice itself, and the words stand as they are said
//   3  the agent builds: the timer, the request, plan / write / build / install, and the code as it is written (real lines)
//   4  the app opens and is played (a small maze game of our own)
//   5  it is swiped away: on Home the new app stands at the top
// Home is the system's reference picture; everything else is drawn here in its colours and measures.
// It is a simulation: nothing is built while you watch, and the code shown is an example.
import { $, $$, clamp, smooth, lerp, still } from './kit.js';

const W = 720, H = 1600, G = '#e0dfd8', CARD = '#f3f2ed', INK = '#292827', INK2 = '#77756f', HOT = '#ff5a14', NIGHT = '#292827', NCARD = '#4a4947', NTEXT = '#f3f2ed', NTEXT2 = '#a3a19b', FONT = '"Space Grotesk Variable", system-ui, sans-serif', MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const pic = (n) => Object.assign(new Image(), { src: `/screens/${n}.png` }), IM = { home: pic('home-agent-liquid') };
const ok = (im) => im.complete && im.naturalWidth > 0;
const ASK = 'Build a maze game where I collect dots', APP = 'Dot maze', WORDS = ASK.split(' ');

// ── the script, in seconds
const B = { p1: 1.5, p2: 1.86, open: 2.2, far: 2.5, say: 3.6, said: 7.4, send: 8.2, plan: 9.0, write: 10.6, wrote: 20.0, built1: 22.0, built: 23.0, app: 23.8, close: 31.0, home: 32.4, len: 36.5 };
export const STEPS = [
  { at: 0, name: 'Press the side key twice', text: () => 'It calls the agent from anywhere.' },
  { at: B.open + 0.5, name: 'Say what you want', text: (t) => { const n = heard(t); return n ? `“${WORDS.slice(0, n).join(' ')}${n < WORDS.length ? ' …' : ''}”` : 'It is listening.'; } },
  { at: B.send, name: 'The agent builds it', text: (t) => `${t < B.plan ? 'thinking' : t < B.write ? 'planning' : t < B.wrote ? 'writing the code' : t < B.built1 ? 'building it for the phone' : 'installing'} · 0:${String(Math.floor(Math.min(t, B.built) - B.send)).padStart(2, '0')}` },
  { at: B.app, name: 'It opens', text: () => `${APP}, running on the phone.` },
  { at: B.close, name: 'It is on your Home', text: () => `${APP} stands at the top, ready the next time.` },
];
// how many of the words have been said, and how loud the voice is, at a time
const heard = (t) => Math.max(0, Math.min(WORDS.length, Math.floor(((t - B.say) / (B.said - B.say)) * WORDS.length + 0.999))) * (t >= B.say ? 1 : 0);
const voice = (t) => { if (t < B.say || t > B.said + 0.2) return 0.04; const u = ((t - B.say) / (B.said - B.say)) * WORDS.length, w = u - Math.floor(u), syll = Math.sin(Math.min(1, w * 1.25) * Math.PI); return 0.12 + 0.88 * syll * (0.55 + 0.45 * Math.abs(Math.sin(t * 13.7))); };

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
const PACE = 5, GP = 1e9;   // cells a second (no power-ups in this run)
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
const toast = (c, text, k) => { if (k <= 0.003) return; font(c, 26); const w = c.measureText(text).width + 64; c.globalAlpha = k; c.fillStyle = INK; box(c, 360 - w / 2, 96 - (1 - k) * 26, w, 60, 30); c.fill(); c.fillStyle = CARD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 360, 127 - (1 - k) * 26); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha = 1; };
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

// the dots of the agent's edge that this run uses: the two upper corners and a row at the middle of the top
const EDGE = (() => { const all = RING.flat(), near = (px, py) => all.filter(([x, y]) => Math.hypot(x - px, y - py) < 250 && y < 190).map(([x, y]) => [x, y, Math.hypot(x - px, y - py)]);
  return { left: near(0, 0), right: near(W, 0), mid: all.filter(([x, y]) => y < 30 && Math.abs(x - 360) < 120).map(([x, y]) => [x, y, Math.abs(x - 360) * 2]) }; })();
const edge = (c, pts, level, colour) => { for (const [x, y, d] of pts) { c.globalAlpha *= 1; const on = d < 40 + level * 215; dot(c, x, y, on ? 2.9 : 2.2, on ? colour : '#5a5856'); } };
// the agent's screen: listening (the voice is shown, since nothing is heard), then at work
function agentScreen(c, t) {
  c.fillStyle = NIGHT; c.fillRect(0, 0, W, H);
  const v = voice(t), working = t >= B.send, think = working && t < B.built ? 0.35 + 0.3 * Math.sin(t * 5) : 0.05;
  edge(c, EDGE.left, working ? 0.03 : v, HOT); edge(c, EDGE.mid, working ? 0.03 : v * 0.9, HOT); edge(c, EDGE.right, think, NTEXT);
  const go = smooth((t - B.said - 0.25) / 0.7);   // the words go up to where the request stands while it is built
  if (go < 1) {
    // the voice itself: a field of dots, tallest in its middle, moving with every syllable
    const quiet = 1 - go; c.globalAlpha = quiet; for (let i = 0; i < 25; i++) { const bell = Math.exp(-Math.pow((i - 12) / 6.4, 2)), n = Math.max(1, Math.round(1 + 13 * v * bell * (0.5 + 0.5 * Math.abs(Math.sin(t * 9.3 + i * 1.37) * Math.cos(t * 4.1 + i * 0.61))))), x = 360 + (i - 12) * 24;
      for (let j = 0; j < n; j++) { const dy = (j - (n - 1) / 2) * 17; dot(c, x, 540 + dy, 5.2, t >= B.say && t < B.said + 0.2 ? HOT : '#6d6b67'); } }
    font(c, 28); c.fillStyle = NTEXT2; c.textAlign = 'center'; c.fillText(t < B.say ? 'say what to build' : t < B.said ? 'listening' : 'heard', 360, 770); c.textAlign = 'left'; c.globalAlpha = 1;
  }
  // the words as they are said: each one comes as it is spoken
  { const n = working ? WORDS.length : heard(t), px = lerp(54, 46, go), x = lerp(56, 48, go), y = lerp(900, 330, go); font(c, px, 300); c.textBaseline = 'alphabetic'; const all = lines(c, ASK, lerp(610, 620, go)); let k = 0;
    all.forEach((l, i) => { let lx = x; for (const w of l.split(' ')) { const age = working ? 1 : clamp(((t - B.say) / (B.said - B.say)) * WORDS.length - k); if (k < n) { c.globalAlpha = 0.25 + 0.75 * smooth(age * 1.6); c.fillStyle = NTEXT; c.fillText(w, lx, y + i * px * 1.16); } lx += c.measureText(w + ' ').width; k++; } }); c.globalAlpha = 1; }
  const k = smooth((t - B.send) / 0.55); if (k <= 0) return;
  c.globalAlpha = k;
  const done = t >= B.built, word = t < B.plan ? 'thinking' : done ? 'built' : 'building', el = Math.min(t, B.built) - B.send;
  if (done) { dot(c, 74, 200, 20, HOT); tick(c, 74, 197, out3((t - B.built) / 0.3), NIGHT, 1.2); } else grains(c, 74, 200, 26, t);
  font(c, 30); c.fillStyle = NTEXT2; c.fillText(word, 122, 211); c.textAlign = 'right'; c.fillText(`0:${String(Math.floor(el)).padStart(2, '0')}`, 672, 211); c.textAlign = 'left';
  [['plan', 'a maze, a player, three chasers', B.plan, B.write], ['write', 'src/maze.rs', B.write, B.wrote], ['build', 'for the phone', B.wrote, B.built1], ['install', 'on Home', B.built1, B.built]].forEach(([name, what, a, b], i) => { const y = 500 + i * 60, on = smooth((t - a) / 0.3); if (on <= 0) return; c.globalAlpha = k * on;
    if (t >= b) { dot(c, 62, y, 13, NTEXT); tick(c, 62, y - 3, out3((t - b) / 0.25), NIGHT, 0.8); } else { c.strokeStyle = NTEXT2; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(62, y, 11, t * 7, t * 7 + 4.4); c.stroke(); }
    font(c, 30); c.fillStyle = NTEXT; c.fillText(name, 96, y + 10); font(c, 25); c.fillStyle = NTEXT2; c.textAlign = 'right'; c.fillText(what, 672, y + 9); c.textAlign = 'left'; });
  // the code as it is written: real lines, the newest at the foot
  const cw = smooth((t - B.write + 0.2) / 0.4); if (cw > 0) { c.globalAlpha = k * cw; c.fillStyle = '#353432'; box(c, 40, 730, 640, 800, 14); c.fill(); c.save(); box(c, 40, 730, 640, 800, 14); c.clip();
    const wrote = clamp((t - B.write) / (B.wrote - B.write)) * CODE.length, n = Math.min(CODE.length - 1, Math.floor(wrote)), LH = 34, room = 21, off = Math.max(0, n - room + 1) * LH; font(c, 21, 400, MONO); c.textBaseline = 'alphabetic';
    for (let i = 0; i <= n; i++) { const y = 782 + i * LH - off; if (y < 740 || y > 1520) continue; const line = CODE[i], show = i === n && wrote < CODE.length ? line.slice(0, Math.ceil(line.length * (wrote - n))) : line; c.fillStyle = line.trimStart().startsWith('//') ? NTEXT2 : /^(use|const|struct|impl|\s+fn|\s+for|\s+if)\b/.test(line) ? '#ffb38f' : NTEXT; c.fillText(show, 64, y);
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

// one run: Home, the two presses, the liquid opening, the agent's screen, the app, Home again
function run(c, t) {
  const app = out3((t - B.app) / 0.7), close = smooth((t - B.close) / 0.9);
  if (close > 0) home2(c, smooth((t - B.close - 0.15) / 1.2), t);
  else if (app < 1) { img(c, IM.home);
    // the liquid at the edge answers each press: it swells; after the second it does not go back but opens
    const b1 = Math.sin(clamp((t - B.p1) / 0.3) * Math.PI), b2 = out3((t - B.p2) / 0.3), open = smooth((t - B.open) / 1.0), bulge = Math.max(b1 * 0.7, b2);
    if (bulge > 0.002 && open < 1) { c.fillStyle = '#000'; c.beginPath(); c.ellipse(742, 600, 46 + 54 * bulge, 124 + 22 * bulge, 0, 0, 7); c.fill(); for (let i = -1; i <= 1; i++) dot(c, 706 - 30 * bulge, 600 + i * 15, 3, HOT); }
    if (open > 0) { const r = 60 + Math.pow(open, 1.6) * 1840; c.save(); c.beginPath(); c.ellipse(760, 600, r, r * (1.25 - 0.25 * open), 0, 0, 7); c.clip(); agentScreen(c, t); c.restore(); } }
  if (app > 0 && close < 1) { c.save(); const sc = (0.9 + 0.1 * app) * (1 - 0.1 * close); c.translate(360, 800 - close * H * 1.02); c.scale(sc, sc); c.translate(-360, -800); c.globalAlpha = app; box(c, 0, 0, W, H, 60 * Math.max(1 - app, close)); c.clip(); game(c, t - B.app); c.restore(); c.globalAlpha = 1; }
  toast(c, `${APP} is on Home`, pulse(t, B.home, B.len - 0.6));
}

export function agentDemo(root) {
  let t = still ? B.app + 3.4 : 0, xr = false, on = -1, shown = '';
  try { const v = new URLSearchParams(location.search).get('agent-phone') || localStorage.getItem('violet-agent-phone'); xr = v === 'x-ray'; } catch { /* no store */ }
  const list = $('#agent-steps', root), set = $('.agent-set', root); let keys = [], bars = [], says = [];
  if (list) { list.innerHTML = STEPS.map((p, i) => `<li><button type="button" class="agent-step" data-i="${i}"><i aria-hidden="true">${i + 1}</i><b>${p.name}</b><p><span></span></p><u aria-hidden="true"></u></button></li>`).join('');
    list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) t = STEPS[+b.dataset.i].at + 0.01; }); keys = $$('.agent-step', list); bars = $$('.agent-step u', list); says = $$('.agent-step p span', list); says.forEach((el, i) => { el.textContent = STEPS[i].text(STEPS[i].at); }); }
  const showX = () => { root.dataset.phone = xr ? 'x-ray' : 'built'; if (set) $$('button', set).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.to === 'x-ray') === xr))); };
  if (set) set.addEventListener('click', (e) => { const b = e.target.closest('button[data-to]'); if (!b) return; xr = b.dataset.to === 'x-ray'; try { localStorage.setItem('violet-agent-phone', b.dataset.to); } catch { /* private window */ } showX(); }); showX();
  const step = () => { let i = 0; for (let k = 0; k < STEPS.length; k++) if (t >= STEPS[k].at) i = k; return i; };
  return {
    layout() {},
    tick(dt, go) { if (go && !still) { t += dt; if (t >= B.len) t = 0; } if (!(t >= 0 && t < B.len)) t = 0;
      const i = step(), end = i < STEPS.length - 1 ? STEPS[i + 1].at : B.len, p = clamp((t - STEPS[i].at) / (end - STEPS[i].at));
      if (i !== on) { on = i; keys.forEach((k, j) => { k.classList.toggle('on', j === i); k.classList.toggle('was', j < i); }); }
      const say = STEPS[i].text(t); if (say !== shown && says[i]) { shown = say; says[i].textContent = say; }
      bars.forEach((b, j) => { b.style.transform = `scaleX(${j === i ? p.toFixed(4) : 0})`; }); },
    draw(c) { c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; run(c, t); c.globalAlpha = 1; },
    // built, or seen through: seen through, the two presses send light to the main chip and on, and the screen comes up with it
    view() { if (!xr) return { scan: 0, face: 0, sel: null }; const lit = smooth((t - B.p1) / 0.45) * (1 - smooth((t - B.open - 1.2) / 0.9)); return { scan: 1, face: 0.22 + 0.78 * smooth((t - B.p2) / 1.4), sel: lit > 0.01 ? [4, 1, smooth((t - B.p1 - 0.5) / 1.0), lit] : null }; },
    // for the stage: how near it is to the side key (1 near, 0 the whole handset), how far the key is in, and the two rings of the two presses
    stage() { const near = still ? 0 : (1 - smooth((t - B.far) / 1.3)) * smooth((B.len - 0.9 - t) / 0.9 + 1) , tap = (a) => clamp((t - a) / 0.5), dip = (a) => Math.sin(clamp((t - a) / 0.26) * Math.PI);
      return { near: t > B.len - 1.0 ? smooth((t - (B.len - 1.0)) / 1.0) : near, press: Math.max(dip(B.p1), dip(B.p2)), r1: tap(B.p1), r2: tap(B.p2), hint: t < B.far ? 1 : 0 }; },
  };
}
