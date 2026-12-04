// The agent, shown at work: a scripted run that is drawn onto the handset's own screen (720 by 1600) and told beside
// it in four steps. You call the agent and say what you want; it plans, writes, compiles and installs; the app opens
// and is played; you say what should be different and the running app changes. Then it begins again.
// The app is a small game of our own, in the system's manner (blocks and dots on the pale ground): a maze of dots to
// collect, with two chasers. It is played by a plan made once (the nearest dot, again and again), so it never ends badly.
// Everything here is a simulation: nothing is built while you watch. The times on the clock are made up and say so.
import { $, $$, clamp, smooth, lerp, still } from './kit.js';

const W = 720, H = 1600, G = '#e0dfd9', CARD = '#f3f2ee', INK = '#1c1b19', INK2 = '#77756f', SOFT = '#c9c7c0', HOT = '#ff6200', FONT = '"Space Grotesk Variable", system-ui, sans-serif';
const HOME = Object.assign(new Image(), { src: '/screens/home-many.png' }), had = () => HOME.complete && HOME.naturalWidth > 0;
const ASK = 'Make me a maze game where I collect dots', FIX = 'Faster. And make the walls orange';
// the script, in seconds of the loop
const T = { call: 1.0, say: 1.7, said: 4.3, build: 4.8, built: 9.4, play: 10.0, call2: 14.4, say2: 15.0, said2: 17.0, change: 17.4, changed: 18.9, end: 24.6, loop: 25.6 };
export const STEPS = [
  { at: 0, to: T.build, name: 'Ask for it', text: 'Call the agent from anywhere and say what you want.' },
  { at: T.build, to: T.built, name: 'It builds it', text: 'It plans the app, writes it and compiles it.' },
  { at: T.built, to: T.call2, name: 'Play it', text: 'The app opens on your phone as soon as it is built.' },
  { at: T.call2, to: T.loop, name: 'Change it by talking', text: 'Say what should be different. The running app changes.' },
];
// the clock beside the steps: made-up minutes and seconds for each part of the run
const CLOCK = [[0, 0], [T.say, 0], [T.build, 6], [T.built, 72], [T.call2, 78], [T.change, 82], [T.changed, 91], [T.loop, 97]];
const clock = (t) => { for (let i = 1; i < CLOCK.length; i++) if (t <= CLOCK[i][0]) { const [a, x] = CLOCK[i - 1], [b, y] = CLOCK[i]; return lerp(x, y, (t - a) / (b - a)); } return 97; };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const state = (t) => (t < T.call ? 'ready' : t < T.build ? 'listening' : t < T.built ? 'building' : t < T.call2 ? 'running' : t < T.change ? 'listening' : t < T.changed ? 'changing' : 'running');

// ── the game: a maze, the dots in it, the way through it
const MAZE = ['###########', '#....#....#', '#.##.#.##.#', '#.........#', '#.##.#.##.#', '#....#....#', '###.###.###', '#....#....#', '#.##.#.##.#', '#.........#', '#.##.#.##.#', '#....#....#', '###########'];
const free = (x, y) => !!MAZE[y] && MAZE[y][x] === '.', id = (x, y) => y * 16 + x, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// the shortest way from a cell to the nearest cell that `want` says yes to (the first step keeps the way it came, if it can)
function way(from, want, first = 0) {
  const q = [from], prev = new Map([[id(...from), null]]);
  while (q.length) { const c = q.shift(); if (c !== from && want(c[0], c[1])) { const out = []; for (let k = c; k !== from; k = prev.get(id(...k))) out.unshift(k); return out; }
    for (let i = 0; i < 4; i++) { const d = DIRS[(i + first) % 4], n = [c[0] + d[0], c[1] + d[1]]; if (free(n[0], n[1]) && !prev.has(id(...n))) { prev.set(id(...n), c); q.push(n); } } }
  return [];
}
const GAME = (() => {
  const path = [[1, 1]], eaten = new Map([[id(1, 1), 0]]); let dir = 0;
  while (path.length < 150) { const at = path[path.length - 1], next = way(at, (x, y) => !eaten.has(id(x, y)), dir); if (!next.length) break;
    for (const c of next) { const p = path[path.length - 1]; dir = DIRS.findIndex((d) => d[0] === c[0] - p[0] && d[1] === c[1] - p[1]); path.push(c); if (!eaten.has(id(...c))) eaten.set(id(...c), path.length - 1); } }
  // two chasers at half the pace, each a step behind what it wants: they come near and never arrive
  const chase = (start, lag) => { const out = [start]; for (let i = 1; i < path.length; i++) { let c = out[i - 1]; if (i % 2 === lag) { const goal = path[Math.max(0, i - 3)], n = way(c, (x, y) => x === goal[0] && y === goal[1])[0], me = path[i], soon = path[Math.min(path.length - 1, i + 1)];
        if (n && Math.abs(n[0] - me[0]) + Math.abs(n[1] - me[1]) > 1 && Math.abs(n[0] - soon[0]) + Math.abs(n[1] - soon[1]) > 1) c = n; } out.push(c); } return out; };
  const dots = []; MAZE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') dots.push([x, y, eaten.get(id(x, y)) ?? 1e9]); }));
  return { path, dots, a: chase([9, 11], 0), b: chase([9, 1], 1) };
})();
const at = (list, s) => { const i = Math.min(list.length - 2, Math.floor(s)), f = smooth(Math.min(1, s - i)), a = list[i], b = list[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };
// how many steps of the game have been played at a time of the loop: five cells a second, eight once it was asked to be faster
const TC = T.changed - 0.2, steps = (t) => Math.min(GAME.path.length - 1.01, t < T.play ? 0 : t < TC ? (t - T.play) * 5 : (TC - T.play) * 5 + (t - TC) * 8);

// ── drawing
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mixc = (a, b, k) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(', ')})`; };
const out3 = (x) => 1 - Math.pow(1 - clamp(x), 3), box = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
const font = (c, px, weight = 400) => { c.font = `${weight} ${px}px ${FONT}`; };
function lines(c, text, max) { const out = []; let line = ''; for (const w of text.split(' ')) { const next = line ? line + ' ' + w : w; if (c.measureText(next).width > max && line) { out.push(line); line = w; } else line = next; } if (line) out.push(line); return out; }
// words as they are said: so many letters of the whole, set in lines that do not move as it grows
function typed(c, text, part, x, y, px, max, colour = INK) { font(c, px, 300); c.fillStyle = colour; c.textBaseline = 'alphabetic'; const all = lines(c, text, max); let left = Math.floor(text.length * clamp(part));
  all.forEach((l, i) => { const show = l.slice(0, Math.max(0, left)); left -= l.length + 1; if (show) c.fillText(show, x, y + i * px * 1.18); }); return all.length; }
const dot = (c, x, y, r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const tick = (c, x, y, k) => { c.strokeStyle = CARD; c.lineWidth = 4.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 9, y + 1); c.lineTo(x - 2.5, y + 7.5); c.lineTo(x - 2.5 + 12.5 * k, y + 7.5 - 15 * k); c.stroke(); };

function game(c, t, k) {
  const s = steps(t), orange = smooth((t - T.changed + 0.5) / 0.7), C = 60, X = 30, Y = 300, score = GAME.dots.filter((d) => d[2] <= s).length;
  c.fillStyle = G; c.fillRect(0, 0, W, H); if (had()) c.drawImage(HOME, 0, 0, 720, 62, 0, 0, 720, 62);
  font(c, 62, 300); c.fillStyle = INK; c.textBaseline = 'alphabetic'; c.fillText('Dot maze', 40, 214);
  font(c, 30); c.fillStyle = INK2; c.textAlign = 'right'; c.fillText(`${String(score).padStart(2, '0')} of ${GAME.dots.length}`, 680, 210); c.textAlign = 'left';
  const wall = mixc(SOFT, HOT, orange);
  MAZE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '#') return; c.fillStyle = wall; box(c, X + x * C + 5, Y + y * C + 5, C - 10, C - 10, 13); c.fill(); }));
  for (const [x, y, when] of GAME.dots) { const gone = clamp((s - when + 0.5) * 3); if (gone < 1) dot(c, X + (x + 0.5) * C, Y + (y + 0.5) * C, 6.5 * (1 - gone), INK2); }
  for (const [list, ph] of [[GAME.a, 0], [GAME.b, 2]]) { const [x, y] = at(list, s), px = X + (x + 0.5) * C, py = Y + (y + 0.5) * C, r = 17 + 1.6 * Math.sin(t * 5 + ph); c.save(); c.translate(px, py); c.rotate(Math.PI / 4); c.strokeStyle = INK; c.lineWidth = 5; box(c, -r, -r, 2 * r, 2 * r, 6); c.stroke(); c.restore(); }
  for (let i = 3; i >= 1; i--) { const [x, y] = at(GAME.path, Math.max(0, s - i * 0.42)); c.globalAlpha = k * (0.3 - i * 0.07); dot(c, X + (x + 0.5) * C, Y + (y + 0.5) * C, 21 - i * 4, INK); } c.globalAlpha = k;
  { const [x, y] = at(GAME.path, s), [x2, y2] = at(GAME.path, Math.min(GAME.path.length - 1.01, s + 0.4)), px = X + (x + 0.5) * C, py = Y + (y + 0.5) * C, dx = Math.sign(Math.round((x2 - x) * 10)), dy = Math.sign(Math.round((y2 - y) * 10)); dot(c, px, py, 22, INK); dot(c, px + dx * 8, py + dy * 8, 6, G); }
  // under the maze: two figures in cards, as the system sets them (the pace is the one that changes when it is asked to)
  { const fast = smooth((t - TC) / 0.5); for (const [i, name, val, hot] of [[0, 'collected', `${score}`, 0], [1, 'pace', `${(1 + 0.6 * fast).toFixed(1)}×`, fast]]) { const bx = 30 + i * 336; c.fillStyle = CARD; box(c, bx, 1116, 324, 190, 34); c.fill(); font(c, 30); c.fillStyle = INK2; c.fillText(name, bx + 30, 1172); font(c, 72, 300); c.fillStyle = mixc(INK, HOT, hot); c.fillText(val, bx + 28, 1268); } }
  font(c, 30); c.fillStyle = INK2; c.textAlign = 'center'; c.fillText('swipe to steer', 360, 1380); c.textAlign = 'left';
}

// the agent's sheet: it rises from the foot of the screen; what is in it depends on where the run is
function sheet(c, t) {
  const first = t < T.call2, t0 = first ? T.call : T.call2, tb = first ? T.build : T.change, done = first ? T.built : T.changed, said = first ? T.said : T.said2, say = first ? T.say : T.say2, text = first ? ASK : FIX;
  const up = out3((t - t0) / 0.55), away = first ? smooth((t - done) / 0.5) : smooth((t - done - 0.9) / 0.5); if (up <= 0 || away >= 1) return;
  const grow = first ? out3((t - tb) / 0.7) : 0, h = lerp(first ? 360 : 336, 1010, grow), y = H - 24 - h + (1 - up) * (h + 60) + away * (h + 60);
  c.save(); c.fillStyle = CARD; box(c, 24, y, W - 48, h, 54); c.fill(); c.beginPath(); c.rect(24, y, W - 48, h); c.clip();
  const building = t >= tb, ok = t >= done, label = !building ? 'listening' : ok ? (first ? 'built' : 'changed') : first ? 'building' : 'changing';
  // the mark: it breathes while it listens, goes round while it works, is whole when it is done
  if (!building) dot(c, 82, y + 78, 13 + 3 * Math.sin(t * 6), HOT); else if (ok) { dot(c, 82, y + 78, 17, HOT); tick(c, 82, y + 78 - 3, out3((t - done) / 0.3)); } else { c.strokeStyle = HOT; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(82, y + 78, 14, t * 7, t * 7 + 4.2); c.stroke(); }
  font(c, 32); c.fillStyle = INK2; c.textBaseline = 'alphabetic'; c.fillText(label, 118, y + 89);
  if (building) { c.textAlign = 'right'; c.fillStyle = ok ? INK : INK2; c.fillText(mmss(clock(t) - (first ? 6 : 82)), W - 66, y + 89); c.textAlign = 'left'; }
  typed(c, text, (t - say) / (said - say), 62, y + 174, first ? 50 : 44, 590, INK);
  // while it is said: the voice as a row of bars
  const voice = smooth((t - say) / 0.3) * (1 - smooth((t - said) / 0.3)); if (voice > 0.01) for (let i = 0; i < 26; i++) { const a = (8 + 30 * Math.abs(Math.sin(t * 9 + i * 1.7) * Math.sin(t * 3.1 + i * 0.6))) * voice; c.fillStyle = INK; c.globalAlpha = 0.85 * voice; box(c, 62 + i * 23, y + (first ? 300 : 244) - a / 2, 9, a, 4.5); c.fill(); } c.globalAlpha = 1;
  if (first && grow > 0.02) {
    // what it does, one after the other; under it the code as it is written
    const rows = [['plan', 'maze, player, two chasers', 0.3, 1.0], ['write', '214 lines', 1.0, 2.9], ['compile', 'no errors', 2.9, 3.9], ['install', 'on Home', 3.9, 4.5]]; c.globalAlpha = grow;
    rows.forEach(([name, what, a, b], i) => { const ry = y + 330 + i * 78, on = smooth((t - tb - a) / 0.3), fin = t - tb >= b; if (on <= 0) return; c.globalAlpha = grow * on;
      if (fin) { dot(c, 82, ry, 15, INK); tick(c, 82, ry - 3, out3((t - tb - b) / 0.25)); } else { c.strokeStyle = INK2; c.lineWidth = 4; c.beginPath(); c.arc(82, ry, 13, t * 7, t * 7 + 4.4); c.stroke(); }
      font(c, 36); c.fillStyle = INK; c.fillText(name, 120, ry + 12); font(c, 30); c.fillStyle = INK2; c.textAlign = 'right'; c.fillText(what, W - 66, ry + 11); c.textAlign = 'left'; });
    c.globalAlpha = grow; c.fillStyle = G; box(c, 54, y + 640, W - 108, 270, 30); c.fill(); c.save(); box(c, 54, y + 640, W - 108, 270, 30); c.clip();
    const wrote = clamp((t - tb - 1.0) / 1.9), n = Math.floor(wrote * 30), off = Math.max(0, n - 5) * 40 + (n > 5 ? (wrote * 30 - n) * 40 : 0);
    for (let i = 0; i <= n; i++) { const ly = y + 678 + i * 40 - off, seed = Math.sin(i * 12.9898) * 43758.5453, r = seed - Math.floor(seed), ind = (i * 7) % 3, w = (0.25 + 0.6 * r) * 430 * (i === n ? wrote * 30 - n : 1); c.fillStyle = i % 5 === 2 ? HOT : INK2; c.globalAlpha = grow * (i % 5 === 2 ? 0.9 : 0.5); box(c, 86 + ind * 34, ly, w, 12, 6); c.fill(); }
    c.restore(); c.globalAlpha = 1;
    const p = clamp((t - tb) / (done - tb)); c.fillStyle = SOFT; box(c, 54, y + h - 62, W - 108, 10, 5); c.fill(); c.fillStyle = HOT; box(c, 54, y + h - 62, (W - 108) * p, 10, 5); c.fill();
  }
  if (!first && building) { const p = clamp((t - tb) / (done - tb)); c.fillStyle = SOFT; box(c, 62, y + h - 58, W - 124, 10, 5); c.fill(); c.fillStyle = HOT; box(c, 62, y + h - 58, (W - 124) * p, 10, 5); c.fill(); }
  c.restore();
}
function toast(c, text, k) { if (k <= 0) return; font(c, 30); const w = c.measureText(text).width + 76; c.globalAlpha = k; c.fillStyle = INK; box(c, 360 - w / 2, 96 - (1 - k) * 30, w, 68, 34); c.fill(); c.fillStyle = CARD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 360, 131 - (1 - k) * 30); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha = 1; }

export function agentDemo(root) {
  let t = still ? 12 : 0;
  const list = $('#agent-steps', root), segs = $('#agent-segs', root), stateEl = $('#agent-state', root), clockEl = $('#agent-clock', root); let on = -1, was = '';
  if (list) { list.innerHTML = STEPS.map((s, i) => `<li><button type="button" class="cbox agent-step" data-i="${i}"><b>${s.name}</b><span>${mmss(clock(s.at === 0 ? 0 : s.at))}</span><p>${s.text}</p><i aria-hidden="true"></i></button></li>`).join('');
    list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) t = STEPS[+b.dataset.i].at + 0.01; }); }
  if (segs) segs.innerHTML = STEPS.map(() => '<i><b></b></i>').join('');
  const bars = list ? $$('.agent-step i', list) : [], keys = list ? $$('.agent-step', list) : [], fills = segs ? $$('b', segs) : [];
  return {
    tick(dt, run) { if (run && !still) { t += dt; if (t >= T.loop) t = 0; }
      if (!(t >= 0 && t < T.loop)) t = 0; const i = Math.max(0, STEPS.findIndex((s) => t >= s.at && t < s.to)), p = clamp((t - STEPS[i].at) / (STEPS[i].to - STEPS[i].at));
      if (i !== on) { on = i; keys.forEach((k, j) => { k.classList.toggle('on', j === i); k.classList.toggle('was', j < i); }); }
      bars.forEach((b, j) => { b.style.transform = `scaleX(${j < i ? 1 : j === i ? p.toFixed(4) : 0})`; }); fills.forEach((b, j) => { b.style.transform = `scaleX(${j < i ? 1 : j === i ? p.toFixed(4) : 0})`; });
      const txt = `${state(t)}|${mmss(clock(t))}`; if (txt !== was) { was = txt; if (stateEl) stateEl.textContent = state(t); if (clockEl) clockEl.textContent = mmss(clock(t)); root.dataset.state = state(t); } },
    // onto the handset's screen
    draw(c) {
      c.globalAlpha = 1; if (had()) c.drawImage(HOME, 0, 0, W, H); else { c.fillStyle = G; c.fillRect(0, 0, W, H); }
      const open = out3((t - T.built) / 0.7) * (1 - smooth((t - T.end) / 0.8));
      if (open > 0.004) { c.save(); c.translate(360, 800); c.scale(0.9 + 0.1 * open, 0.9 + 0.1 * open); c.translate(-360, -800); c.globalAlpha = open; c.beginPath(); c.rect(0, 0, W, H); c.clip(); game(c, t, open); c.restore(); c.globalAlpha = 1; }
      sheet(c, t);
      toast(c, 'built in 1:06', smooth((t - T.built - 0.5) / 0.4) * (1 - smooth((t - T.built - 2.6) / 0.4)));
      toast(c, 'changed in 0:09', smooth((t - T.changed - 0.2) / 0.4) * (1 - smooth((t - T.changed - 2.4) / 0.4)));
      toast(c, 'Dot maze is on Home', smooth((t - T.end - 0.5) / 0.3) * (1 - smooth((t - T.loop + 0.3) / 0.3)));
    },
  };
}
