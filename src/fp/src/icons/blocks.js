// Blocks (round 38 d; the owner: "I just want exactly the icons we had, in a blocky version ... three new variations of them,
// based on the exact designs we already had in the dotted style, and animate them as beautifully as the gamified ones").
//
// The source is the system's own dot films (src/icons/dots.js and every picture an application registers), drawn exactly as
// they are, frame for frame. Three ways to set them in blocks:
//   block  every dot a square on the 16 × 16 grid, and a dotted line closed into a whole one (bold, chunky)
//   cell   every dot a square of its own with air round it, on the same grid (the editor's glyph)
//   fine   the same picture on a grid twice as fine (31 × 31): lines one pixel wide (thin, exact)
// and in each: the film plays as it was drawn (each frame held as long); the icon fidgets with it now and then; a touch makes
// it hop (squash, stretch, a shadow; the numbers in interactions.playIcons), drawn again at every size so a line stays whole.
// Music is the new speaker (round 38 c's block, which the owner liked), and its film is a beat; Missions is a plant that grows
// slowly from a seed.
//
//   import { blockFilm, BLOCK_SETS } from './blocks.js'
//   blockFilm('health', 'block') → { w, h, x0, y0, touch, idle: { fps, frames }, tap: { fps, frames } } | null
import { dotIcons, fineGrid } from './dots.js';
import { INTERACTIONS } from '../../os/interactions.js';

export const BLOCK_SETS = ['block', 'cell', 'fine'];

// a dotted line closed into a whole one: a cell is filled when it lies between two lit cells of a line one cell wide (left and
// right, or above and below) and nothing else touches it; two bars with a gap between them (an equals sign) stay two bars
export function solid(rows) {
  const n = rows.length, m = rows[0].length, on = (x, y) => y >= 0 && y < n && x >= 0 && x < m && rows[y][x] === '#', out = [];
  for (let y = 0; y < n; y++) { let line = ''; for (let x = 0; x < m; x++) { let lit = on(x, y);
    if (!lit) { const row = on(x - 1, y) && on(x + 1, y) && !on(x, y - 1) && !on(x, y + 1) && !on(x - 1, y - 1) && !on(x + 1, y - 1) && !on(x - 1, y + 1) && !on(x + 1, y + 1);
      const col = on(x, y - 1) && on(x, y + 1) && !on(x - 1, y) && !on(x + 1, y) && !on(x - 1, y - 1) && !on(x + 1, y - 1) && !on(x - 1, y + 1) && !on(x + 1, y + 1); lit = row || col; }
    line += lit ? '#' : '.'; } out.push(line); }
  return out;
}
const style = (rows, set) => (set === 'block' ? solid(rows) : set === 'fine' ? fineGrid(rows) : rows);

// ---------- pictures of its own: drawn on 16 × 16, like the dots
const pic16 = (fn) => Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => (fn(x + 0.5, y + 0.5) ? '#' : '.')).join(''));
// Music: a speaker, its cone beating
const speaker = (R, r) => pic16((x, y) => { const d = Math.hypot(x - 8, y - 8); return d <= R && d > r; });
const MUSIC = { fps: 12, frames: [[7.6, 3.2], [7.95, 3.9], [7.8, 3.55], [7.6, 3.2], [7.6, 3.2], [7.95, 3.9], [7.8, 3.55], [7.6, 3.2], [7.6, 2.8], [7.6, 3.2], [7.95, 3.9], [7.7, 3.4], [7.95, 3.9], [7.8, 3.55], [7.6, 3.2], [7.6, 3.2]].map(([R, r]) => speaker(R, r)) };
// Missions: a plant that grows from a seed: the stem rises, each leaf opens when the stem has passed it, and at the top it flowers
// (after the owner's growing plant). The grown plant is drawn once; every frame is part of it
const PLANT = [
  '......###.......',
  '......#.#.......',
  '......###.......',
  '.......#........',
  '...##..#........',
  '...###.#........',
  '.....###........',
  '.......#..##....',
  '.......#.###....',
  '.......###......',
  '.......#........',
  '.......#........',
  '...##########...',
  '....########....',
  '....########....',
  '.....######.....',
];
const part = (x, y) => (y >= 12 ? 'pot' : y <= 2 ? 'flower' : x === 7 ? 'stem' : x >= 8 ? 'right' : 'left');
// a frame: the stem up to row `top`; a leaf at 0 (shut), 1 (its twig) or 2 (open); the flower at 0, 1 (a bud) or 2 (open)
function plant(top, right, left, flower) {
  return PLANT.map((r, y) => [...r].map((c, x) => { if (c !== '#') return '.'; const k = part(x, y);
    const on = k === 'pot' || (k === 'stem' && y >= top) || (k === 'right' && (right === 2 || (right === 1 && y === 9))) || (k === 'left' && (left === 2 || (left === 1 && y === 6))) || (k === 'flower' && (flower === 2 || (flower === 1 && x === 7 && y === 1)));
    return on ? '#' : '.'; }).join(''));
}
const GROW = [[12, 0, 0, 0], [12, 0, 0, 0], [11, 0, 0, 0], [11, 0, 0, 0], [10, 0, 0, 0], [10, 0, 0, 0], [9, 1, 0, 0], [9, 1, 0, 0], [8, 2, 0, 0], [8, 2, 0, 0], [7, 2, 0, 0], [7, 2, 0, 0],
  [6, 2, 1, 0], [6, 2, 1, 0], [5, 2, 2, 0], [5, 2, 2, 0], [4, 2, 2, 0], [4, 2, 2, 0], [3, 2, 2, 0], [3, 2, 2, 0], [3, 2, 2, 1], [3, 2, 2, 1], [3, 2, 2, 1], [3, 2, 2, 2], [3, 2, 2, 2], [3, 2, 2, 2], [3, 2, 2, 2]];
const MISSIONS = { fps: 5, frames: [plant(3, 2, 2, 2), ...GROW.map((g) => plant(...g))] };
const OWN = { music: MUSIC, missions: MISSIONS };
export const BLOCK_EXTRA = Object.keys(OWN);

// ---------- a sheet for the hop: the grid of n with room above (a hop rises) and at the sides (it widens) and one row below (its shadow)
function sheet(n) {
  const x0 = Math.round(n / 5), y0 = Math.round(n * 0.3), W = n + 2 * x0, H = n + y0 + 1, a = new Uint8Array(W * H);
  let T = [1, 0, 1, 0];
  const raw = (x, y) => { x += x0; y += y0; if (x >= 0 && y >= 0 && x < W && y < H) a[y * W + x] = 1; };
  return {
    x0, y0, W, H,
    with({ dy = 0, sx = 1, sy = 1, ax = n / 2, ay = n } = {}, fn) { const o = T; T = [o[0] * sx, o[0] * (ax - ax * sx) + o[1], o[2] * sy, o[2] * (ay - ay * sy + dy) + o[3]]; fn(); T = o; },
    cell(x, y) { const X0 = Math.round(T[0] * x + T[1]), X1 = Math.max(X0 + 1, Math.round(T[0] * (x + 1) + T[1])), Y0 = Math.round(T[2] * y + T[3]), Y1 = Math.max(Y0 + 1, Math.round(T[2] * (y + 1) + T[3])); for (let j = Y0; j < Y1; j++) for (let i = X0; i < X1; i++) raw(i, j); },
    raw,
    rows() { const out = []; for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) r += a[y * W + x] ? '#' : '.'; out.push(r); } return out; },
  };
}
// a frame of n × n rows laid on a sheet (moved and squashed)
function lay(rows, how) { const n = rows.length, s = sheet(n); s.with(how, () => rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') s.cell(x, y); })); return s; }

const cache = new Map();
export function blockFilm(name, set) {
  if (!BLOCK_SETS.includes(set)) return null;
  const src = OWN[name] || dotIcons[name]; if (!src || !src.frames?.length) return null;
  const key = `${set}:${name}:${src.frames.length}`; if (cache.has(key)) return cache.get(key);
  const out = hopFilm(src.frames.map((f) => style(f, set)), src.fps || 10, set !== 'cell');
  cache.set(key, out); return out;
}
// a film of square frames (rows of '#' and '.') laid on the hop's sheet: { w, h, x0, y0, touch, idle, tap, fidget } (also src/icons/bits.js)
export function hopFilm(frames, fps, touch = true, fidget = INTERACTIONS.playIcons.fidget) {
  const n = frames[0].length, k = n / 24, H = INTERACTIONS.playIcons.hop;
  const idle = { fps, frames: frames.map((f) => lay(f).rows()) };
  const rest = frames[0], tap = { fps: H.fps, frames: H.frames.map(([dy, sx, sy]) => {
    const s = lay(rest, { dy: dy * k, sx, sy });
    if (dy < 0) { const half = Math.max(2, Math.round((n / 2.6) * (1 + dy / 10))); for (let x = Math.round(n / 2) - half; x < Math.round(n / 2) + half; x++) if ((x & 1) === 0) s.raw(x, n); } // a shadow, smaller the higher it is
    return s.rows();
  }) };
  const s0 = sheet(n); return { w: n, h: n, x0: s0.x0, y0: s0.y0, touch, idle, tap, fidget };
}
