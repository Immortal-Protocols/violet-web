// raid.js
// A shooter in dots. Sixteen raiders fly in,
// take their places and dive at your ship.
// The whole game is worked out once, so it
// plays the same every time.

const W = 660, H = 1020;        // the field
const STEP = 1 / 120;           // one tick
const SHIP_Y = H - 96;
const SHOT = 1900;              // px a second
const BOMB = 760, LAST = 1000;
const SPEED = 1000, GAP = 0.075;
const DIVE = 1.9, END = 4.4;
const MID = W / 2, TOP = 150;
const DX = 88, DY = 76;

// the places: four above, two rows of six
const slot = [];
for (let i = 0; i < 4; i++) {
  slot.push([i - 1.5, 0]);
}
for (let r = 1; r <= 2; r++) {
  for (let i = 0; i < 6; i++) {
    slot.push([i - 2.5, r]);
  }
}
const N = slot.length, FINAL = 15;
const side = (i) => (slot[i][0] < 0 ? -1 : 1);

// who flies in first on each side
const before = (a, b) =>
  a[1] < b[1] ||
  (a[1] === b[1] &&
    Math.abs(a[0]) < Math.abs(b[0]));
const rank = slot.map((s, i) =>
  slot.filter((o, j) =>
    side(j) === side(i) && before(o, s),
  ).length);
const wait = (i) => 0.05 + rank[i] * GAP;

// in place the formation breathes and sways
function home(i, t) {
  const br = 1 + 0.07 * Math.sin(t * 2.1);
  const sway = 30 * Math.sin(t * 1.15);
  const tall = DY * (0.93 + 0.07 * br);
  return [
    MID + slot[i][0] * DX * br + sway,
    TOP + slot[i][1] * tall,
  ];
}

// a point on a curve drawn by four points
function curve(a, b, c, d, u) {
  const v = 1 - u;
  const at = (k) =>
    v * v * v * a[k] + 3 * v * v * u * b[k] +
    3 * v * u * u * c[k] + u * u * u * d[k];
  return [at(0), at(1)];
}

// the way in for the right-hand line (the
// left one is its mirror): a smooth line
// through these points, walked at one speed
const WAY = [
  [45, -190], [45, -70], [58, 70],
  [108, 185], [178, 290], [226, 400],
  [238, 520], [217, 570], [168, 590],
  [119, 570], [98, 520], [102, 440],
  [104, 360],
];
const path = [];
for (let k = 1; k < WAY.length - 2; k++) {
  const [a, b, c, d] = WAY.slice(k - 1, k + 3);
  for (let n = k === 1 ? 0 : 1; n <= 10; n++) {
    const u = n / 10;
    path.push([0, 1].map((m) => 0.5 * (
      2 * b[m] + (c[m] - a[m]) * u +
      (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) *
        u * u +
      (3 * b[m] - a[m] - 3 * c[m] + d[m]) *
        u * u * u)));
  }
}
const sum = [0];
for (let k = 1; k < path.length; k++) {
  sum.push(sum[k - 1] + Math.hypot(
    path[k][0] - path[k - 1][0],
    path[k][1] - path[k - 1][1]));
}
const LENGTH = sum[sum.length - 1];
const T_IN = LENGTH / SPEED;
const GATE = path[path.length - 1];

function along(l) {
  let k = 1;
  while (k < sum.length - 1 && sum[k] < l) k++;
  const span = sum[k] - sum[k - 1];
  const u = Math.max(0, Math.min(1,
    (l - sum[k - 1]) / span));
  const p = path[k - 1], q = path[k];
  return [
    p[0] + (q[0] - p[0]) * u,
    p[1] + (q[1] - p[1]) * u,
  ];
}

// from the end of that way each one flies to
// its own place, slowing as it gets there
const far = slot.map((s) => Math.hypot(
  Math.abs(s[0]) * DX - GATE[0],
  TOP + s[1] * DY - GATE[1]));
const fly = far.map((d) => (1.6 * d) / SPEED);
const arrive = slot.map((_, i) =>
  wait(i) + T_IN + fly[i]);

// three of them dive at the ship; what the
// last one drops ends the game
const divers = [
  { i: 12, t0: 1.85, tx: null },
  { i: 10, t0: 2.2, tx: null },
  { i: FINAL, t0: 2.5, tx: null },
];
// these drop something on their way in
const drops = [
  { i: 0, l: 300 }, { i: 8, l: 380 },
  { i: 11, l: 320 },
];

// a dive is a swoop: down and across to where
// the ship stood, round a turn well above it,
// and up again to its own place
function swoop(d, i, t, s, h) {
  const w = (t - d.t0) / DIVE;
  const from = home(i, d.t0);
  const LOW = SHIP_Y - 260;
  const turn = [d.tx - s * 30, LOW];
  if (w < 0.55) {
    const u = w / 0.55;
    const p = curve(from,
      [from[0] + s * 40, from[1] + 170],
      [d.tx - s * 170, LOW - 190], turn,
      u * u * 0.35 + u * 0.65);
    return [p[0], p[1], Math.min(1, u * 8)];
  }
  const u = (w - 0.55) / 0.45;
  const p = curve(turn,
    [d.tx + s * 72, LOW + 141],
    [h[0] + s * 150, h[1] + 260], h,
    1 - Math.pow(1 - u, 1.5));
  return [p[0], p[1], 1 - u * u];
}

// where a raider is: [x, y, how much it flies]
function pos(i, t) {
  const s = side(i), h = home(i, t);
  const d = divers.find((v) => v.i === i &&
    v.tx != null && t >= v.t0 &&
    t < v.t0 + DIVE);
  if (d) return swoop(d, i, t, s, h);
  const tau = t - wait(i);
  if (t >= arrive[i]) return [h[0], h[1], 0];
  if (tau <= 0) {
    return [MID + s * path[0][0], path[0][1], 1];
  }
  if (tau < T_IN) {
    const p = along(tau * SPEED);
    return [MID + s * p[0], p[1], 1];
  }
  const u = (tau - T_IN) / fly[i];
  const g = [MID + s * GATE[0], GATE[1]];
  const p = curve(g,
    [g[0], g[1] - far[i] / 3],
    [h[0], h[1] + far[i] * 0.3], h,
    1 - Math.pow(1 - u, 1.6));
  return [p[0], p[1], 1 - u * u];
}

// ── the game, worked out once ──────────────
const dead = new Array(N).fill(1e9);
const alive = (i) => dead[i] > 1e8;
const shots = [], bombs = [], ship = [];
let fatal = null, over = END;

// it is not shot at while it starts a dive
// or still has something to drop
const busy = (i, t, grace) =>
  divers.some((d) =>
    d.i === i && t < d.t0 + grace) ||
  drops.some((e) => e.i === i && !e.done);

// a diver leaves its place; a third of the
// way down it lets something fall
function dive(t, x) {
  for (const d of divers) {
    const here = alive(d.i);
    if (d.tx == null && t >= d.t0 && here) {
      d.tx = x;
    }
    const w = (t - d.t0) / DIVE;
    if (d.tx == null || d.dropped) continue;
    if (!(w >= 0.3) || !here) continue;
    d.dropped = true;
    const p = pos(d.i, t);
    const b = { t0: t, x: p[0], y: p[1] + 20 };
    if (d.i !== FINAL) {
      bombs.push({ ...b, vx: 0 });
      continue;
    }
    // the last one falls fast, and it lands
    fatal = b;
    const fall = (SHIP_Y - 8 - fatal.y) / LAST;
    over = Math.min(END, t + fall);
  }
}

// thrown toward where the ship is right now
function drop(t, x) {
  for (const e of drops) {
    const due = wait(e.i) + e.l / SPEED;
    if (e.done || !(t >= due)) continue;
    e.done = true;
    if (!alive(e.i)) continue;
    const p = pos(e.i, t);
    const fall = (SHIP_Y - p[1] - 20) / BOMB;
    const vx = (x - p[0]) / fall;
    bombs.push({
      t0: t, x: p[0], y: p[1] + 20,
      vx: Math.max(-230, Math.min(230, vx)),
    });
  }
}

// what the ship goes after: a diver first,
// else the nearest (never the last diver)
function choose(t, x, flying) {
  let target = -1, best = 1e9;
  for (let i = 0; i < N; i++) {
    if (!alive(i) || i === FINAL) continue;
    if (!(t > wait(i) + 0.12)) continue;
    if (flying.some((f) => f.i === i)) continue;
    if (busy(i, t, 0.5)) continue;
    const p = pos(i, t);
    const diving = divers.some((d) =>
      d.i === i && d.tx != null);
    const k = Math.abs(p[0] - x) - p[1] * 0.25 -
      (diving ? 3000 : 0);
    const inField = p[1] > 20 &&
      p[1] < SHIP_Y - 150;
    if (inField && k < best) {
      best = k;
      target = i;
    }
  }
  return target;
}

// it aims where its shot will meet the raider
function lead(i, t) {
  let q = pos(i, t);
  for (let n = 0; n < 3; n++) {
    q = pos(i, t + (SHIP_Y - q[1]) / SHOT);
  }
  return q[0];
}

// it gets out of the way of what falls
function dodge(want, x, t) {
  const low = [];
  for (const b of bombs) {
    const y = b.y + (t - b.t0) * BOMB;
    if (y < SHIP_Y + 30 && SHIP_Y - y < 250) {
      const fall = (SHIP_Y - b.y) / BOMB;
      low.push(b.x + b.vx * fall);
    }
  }
  const near = (a, b) => Math.abs(a - b) < 78;
  if (low.some((b) => near(b, x))) {
    let least = 1e9;
    for (let p = 40; p <= W - 40; p += 6) {
      const free = low.every((b) => !near(b, p));
      if (free && Math.abs(p - x) < least) {
        least = Math.abs(p - x);
        want = p;
      }
    }
    return want;
  }
  for (const b of low) {
    const cross = (want - b) * (x - b) < 0;
    if (near(want, b) || cross) {
      want = b + (x >= b ? 78 : -78);
    }
  }
  return want;
}

// a shot goes up until it meets a raider
function hit(f, t) {
  const y = SHIP_Y - 22 - (t - f.t0) * SHOT;
  if (y < -30) {
    f.t1 = t;
    return true;
  }
  for (let i = 0; i < N; i++) {
    if (!alive(i) || i === FINAL) continue;
    if (busy(i, t, 0.35)) continue;
    const p = pos(i, t);
    const dx = Math.abs(p[0] - f.x);
    const dy = Math.abs(p[1] - y);
    if (dx < 30 && dy < 26) {
      f.t1 = t;
      dead[i] = t;
      return true;
    }
  }
  return false;
}

function play() {
  let t = 0, x = MID, cool = 0.3, flying = [];
  while (t < over + 0.02) {
    t += STEP;
    dive(t, x);
    drop(t, x);
    const lost = fatal != null &&
      t > over - 0.26;
    const target = choose(t, x, flying);
    let want = x;
    if (target >= 0) want = lead(target, t);
    const aim = want;
    want = dodge(want, x, t);
    if (!lost) {
      const move = 980 * STEP;
      x += Math.max(-move,
        Math.min(move, want - x));
      x = Math.max(40, Math.min(W - 40, x));
      cool -= STEP;
      const ready = target >= 0 && cool <= 0;
      if (ready && Math.abs(aim - x) < 8) {
        cool = 0.3;
        const shot = {
          t0: t, x, i: target, t1: 1e9,
        };
        shots.push(shot);
        flying.push(shot);
      }
    }
    flying = flying.filter((f) => !hit(f, t));
    ship.push(x);
  }
  return x;
}
const end = play();

// ── drawing: everything is dots ────────────
const RAIDER = [
  ['.#.#.', '#####', '#.#.#', '.#.#.'],
  ['#...#', '.###.', '##.##', '#...#'],
  ['.###.', '#####', '#.#.#', '#.#.#'],
];
const FEET = ['#.#.#', '.#.#.', '.#.#.'];
const RAIDER_ALT = RAIDER.map((r, i) => [r[0], r[1], r[2], FEET[i]]);
const SHIP = ['..#..', '.###.', '#####', '##.##'];
let ART = null; export function setRaidArt(f) { ART = f; }
let BLAST = null; export function setRaidBlast(f) { BLAST = f; }   // (violet-site round 206: the ship's end drawn by the same hand as the ships, when one is set)
const GREY = ['#f3f2ed', '#c9c7c1', '#a9a7a2'];
const rnd = (k, n) => {
  const v = Math.sin(k * 127.1 + n * 311.7);
  return v * 43758.5453 -
    Math.floor(v * 43758.5453);
};
const STARS = Array.from({ length: 34 },
  (_, k) => [
    rnd(k, 1) * W, rnd(k, 2) * H,
    22 + rnd(k, 3) * 70, 1.6 + rnd(k, 4) * 1.4,
  ]);
const ease = (u) => 1 - Math.pow(1 - u, 5);

function dot(c, x, y, r, colour) {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}

// a figure: rows of '#', a dot for each
function figure(c, rows, x, y, gap, r, colour,
  turn = 0) {
  if (ART && ART(c, rows, x, y, gap, colour, turn)) return;   // (violet-site round 203: drawn by another hand, the OS's marker, when one is set)
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  c.fillStyle = colour;
  c.beginPath();
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '#') continue;
      const px = (i - (row.length - 1) / 2) * gap;
      const py = (j - (rows.length - 1) / 2) * gap;
      c.moveTo(px + r, py);
      c.arc(px, py, r, 0, 7);
    }
  });
  c.fill();
  c.restore();
}

// a ring of dots going out, in two colours
function ring(c, x, y, n, r, size, turn, ink) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + turn;
    dot(c, x + Math.cos(a) * r,
      y + Math.sin(a) * r, size,
      k % 2 ? ink.hot : ink.pale);
  }
}

// one raider: flying, standing, or just shot.
// It gives back the points it has brought.
function raider(c, i, t, A, ink) {
  const row = slot[i][1], p = pos(i, t);
  const u = (t - dead[i]) / 0.36;
  if (u >= 1) return 30;
  if (u > 0) {
    const q = pos(i, dead[i]);
    c.globalAlpha = A * (1 - u);
    ring(c, q[0], q[1], 10, 40 * ease(u),
      5 * (1 - u) + 1, i, ink);
    c.globalAlpha = A;
    return 30;
  }
  if (p[1] < -40 || p[1] > H + 60) return 0;
  // on a path it leans into its way; in its
  // place it stands upright and steps
  let turn = 0;
  if (p[2] > 0.02) {
    const q = pos(i, t + 0.02);
    turn = -Math.atan2(q[0] - p[0], q[1] - p[1]) *
      Math.min(1, p[2]);
  }
  const step = Math.floor(t * 3.4) % 2;
  const rows = step || p[2] > 0.5
    ? RAIDER[row] : RAIDER_ALT[row];
  // it swells a little as it lands
  const land = (t - arrive[i]) / 0.22;
  const big = land > 0 && land < 1
    ? 1 + 0.17 * (1 - land) * (1 - land) : 1;
  figure(c, rows, p[0], p[1], 11 * big,
    4.3 * big, GREY[row], turn);
  return 0;
}

// the ship's own end: three rings, in steps,
// on the ship's grid
function blast(c, x, late, A, ink) {
  const at = Math.floor(late * 16) / 16;
  for (let n = 0; n < 3; n++) {
    const u = (at - n * 0.125) / 0.5;
    if (u <= 0 || u >= 1) continue;
    const r = [56, 96, 136][n] * ease(u);
    const count = [10, 14, 18][n];
    c.globalAlpha = A * (1 - u);
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + n * 0.4;
      dot(c,
        x + Math.round((Math.cos(a) * r) / 12) * 12,
        SHIP_Y +
          Math.round((Math.sin(a) * r) / 12) * 12,
        5.4 * (1 - u) + 1.2,
        (k + n) % 2 ? ink.hot : ink.pale);
    }
  }
  c.globalAlpha = A;
}

// one moment of the game, drawn on the field.
// late: seconds since the ship was hit (below
// zero until then). It gives back the score.
function draw(c, t, late, ink) {
  const A = c.globalAlpha;
  const tick = Math.floor(t / STEP);
  const x = ship[Math.min(ship.length - 1, tick)];
  let score = 0;
  // far dots that drift down
  c.fillStyle = '#34332f';
  c.beginPath();
  for (const [sx, sy, v, r] of STARS) {
    const y = (sy + v * t) % H;
    c.moveTo(sx + r, y);
    c.arc(sx, y, r, 0, 7);
  }
  c.fill();
  for (let i = 0; i < N; i++) {
    score += raider(c, i, t, A, ink);
  }
  for (const f of shots) {
    if (t < f.t0 || t >= f.t1) continue;
    const y = SHIP_Y - 22 - (t - f.t0) * SHOT;
    dot(c, f.x, y, 4.5, ink.shot);
    dot(c, f.x, y + 13, 3.6, ink.shot);
    dot(c, f.x, y + 25, 2.6, ink.tail);
  }
  for (const b of bombs) {
    const y = b.y + (t - b.t0) * BOMB;
    const bx = b.x + b.vx * (t - b.t0);
    if (t < b.t0 || y > H + 20) continue;
    dot(c, bx + 4 * Math.sin(t * 26), y, 6,
      ink.hot);
    dot(c, bx - b.vx * 0.019, y - 14, 3.6,
      ink.hot);
  }
  if (fatal && t >= fatal.t0 && late <= 0) {
    const k = Math.max(0, Math.min(1,
      (t - fatal.t0) / (over - fatal.t0)));
    const bx = fatal.x + (end - fatal.x) * k +
      6 * Math.sin(t * 26);
    const y = fatal.y +
      (SHIP_Y - 8 - fatal.y) * k;
    dot(c, bx, y, 7, ink.hot);
    dot(c, bx, y - 15, 4.5, ink.hot);
  }
  if (late > 0 && late < 0.9) {
    if (!(BLAST && BLAST(c, x, SHIP_Y, late, A))) blast(c, x, late, A, ink);
  }
  // hit: pale for one step, then it is gone
  if (late <= (BLAST ? 0 : 0.07)) {
    figure(c, SHIP, x, SHIP_Y, 12, 4.8,
      late > 0 ? ink.pale : ink.hot);
  }
  return score;
}

export const raid = {
  W, H, N, STEP, SHIP_Y, SHOT, BOMB,
  slot, dead, shots, bombs, ship, arrive,
  fatal, over, end, pos, draw,
};
