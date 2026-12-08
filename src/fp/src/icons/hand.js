// Hand (round 38 j; the owner, of bold, tone and chunk: "they look AI image generated … I like the ones we had originally with the
// dots, I just want them translated to this pixel style"). The dot icons on their own 16 × 16 grid as square pixels that touch,
// every pixel placed by hand: no shape is drawn and then cut into pixels. Where an original is kept, its frames are the original's,
// pixel for pixel; where the owner asked for something else it is drawn here, frame by frame:
//   music      a black record, nothing more; a glint goes round (bold's record, made simple)
//   recorder   the original's lines, every line broken into single pixels
//   calculator the original equation (chunk's was liked); compass, notes (the fountain pen), store (the download that bounces),
//              arcade: the originals
//   maps       the folded map alone, no marker on it; it folds up and opens again
//   health     the lifter of the original, drawn again: the bar from the hips to the chest to overhead
//   settings   the original's faders, three of them, chunky, moving like a mixing desk
//   browser    the original globe, its far side in half tone (tone's globe, which the owner liked)
//   community  three ideas away from little people: a flock (birds in a V, flapping), a fire (people gather round it), cheers
//              (two glasses that clink)
// Everything else is the round 38 d block set (the dots squared, dotted lines closed).
//   import { handFilm, HAND_NAMES } from './hand.js'   handFilm('music') → { w, h, x0, y0, touch, idle, tap, fidget } (as blockFilm)
import { dotIcons } from './dots.js';
import { blockFilm, hopFilm } from './blocks.js';
import { bitFrames } from './bits.js';

const G = (s) => s.trim().split(/\s+/); // a picture written as rows
const blank = () => Array.from({ length: 16 }, () => '.'.repeat(16));
const put = (rows, cells, c = '#') => rows.map((r, y) => [...r].map((v, x) => (cells.some(([X, Y]) => X === x && Y === y) ? c : v)).join(''));
const or = (...pics) => pics[0].map((r, y) => [...r].map((v, x) => (pics.some((p) => p[y][x] === '#') ? '#' : '.')).join(''));
const shift = (rows, dx, dy = 0) => blank().map((_, y) => [...'.'.repeat(16)].map((_, x) => rows[y - dy]?.[x - dx] === '#' ? '#' : '.').join(''));

// ---------- music: a black record; a glint goes round it, two turns
const DISC = G(`
.....######.....
...##########...
..############..
.##############.
.##############.
################
################
#######..#######
#######..#######
################
################
.##############.
.##############.
..############..
...##########...
.....######.....`);
const GLINT = [[[11, 3], [12, 4]], [[13, 7], [13, 8]], [[12, 11], [11, 12]], [[8, 13], [7, 13]], [[4, 12], [3, 11]], [[2, 8], [2, 7]], [[3, 4], [4, 3]], [[7, 2], [8, 2]]];
const MUSIC = { fps: 10, frames: Array.from({ length: 16 }, (_, f) => put(DISC, GLINT[f % 8], '.')) };

// ---------- recorder: the original's lines, each broken into single pixels (every other row; the two middle rows both kept)
const keepRow = (y) => (y < 8 ? y % 2 === 1 : y % 2 === 0);
const RECORDER = { fps: dotIcons.recorder.fps, frames: dotIcons.recorder.frames.map((f) => f.map((r, y) => (keepRow(y) ? r : '.'.repeat(16)))) };

// ---------- maps: the folded map alone; it folds up into one panel and opens again
const MAP = G(`
................
................
.....##......##.
...###.##..##.#.
.##..#...##...#.
.#...#....#...#.
.#...#....#...#.
.#...#....#...#.
.#...#....#...#.
.#...#....#...#.
.#...#....#...#.
.#...#....#...#.
.#...##...#..##.
.#.##..##.###...
.##......##.....
................`);
const cols = (rows, a, b, dx) => shift(rows.map((r) => [...r].map((v, x) => (x >= a && x <= b ? v : '.')).join('')), dx);
const MAP2 = cols(MAP, 1, 10, 2), MAP1 = cols(MAP, 1, 5, 5);
const MAPS = { fps: 8, frames: [MAP, MAP, MAP2, MAP1, MAP1, MAP1, MAP2, MAP, MAP, MAP] };

// ---------- health: the lifter. A pictogram: the head apart from the body, a bar with two plates
const BODY = G(`
................
................
................
.......##.......
.......##.......
................
......####......
......####......
.......##.......
.......##.......
......####......
......#..#......
.....#....#.....
.....#....#.....
....##....##....
................`);
// the bar at row `y` (its plates a row above and below), the hands at x 5 and 10, the arms from the shoulders (row 6) to it
const bar = (y) => { const c = []; for (let x = 1; x <= 14; x++) c.push([x, y]); for (const x of [1, 2, 13, 14]) c.push([x, y - 1], [x, y + 1]); return c; };
const arms = (y) => { const c = []; const [a, b] = y < 6 ? [y + 1, 6] : [7, y - 1]; for (let r = a; r <= b; r++) c.push([5, r], [10, r]); return c; };
const lift = (y, squat = false) => { let b = BODY; if (squat) b = put(put(b, [[5, 11], [10, 11], [6, 11], [9, 11]], '.'), [[5, 12], [10, 12]]); return put(b, [...bar(y), ...arms(y)]); };
const LIFT = { fps: 7, frames: [lift(2), lift(2), lift(2), lift(5), lift(8), lift(10), lift(10), lift(10), lift(8), lift(6), lift(5), lift(3), lift(2), lift(2)] };

// ---------- settings: three faders; each knob is three wide with a notch, and they move like hands on a mixing desk
const fader = (pos) => { let r = blank(); const tracks = [2, 7, 12];
  tracks.forEach((x) => { for (let y = 1; y <= 14; y++) r = put(r, [[x, y]]); });
  tracks.forEach((x, k) => { const t = pos[k]; const c = []; for (let y = t; y < t + 3; y++) for (let i = x - 1; i <= x + 1; i++) c.push([i, y]); r = put(r, c); r = put(r, [[x, t + 1]], '.'); });
  return r; };
const KNOBS = [[9, 3, 6], [8, 4, 6], [7, 5, 7], [5, 6, 8], [4, 7, 9], [3, 8, 10], [3, 9, 9], [4, 9, 8], [6, 8, 6], [8, 6, 5], [9, 4, 5], [10, 3, 6], [9, 3, 6]];
const SETTINGS = { fps: 10, frames: KNOBS.map(fader) };

// ---------- browser: the original globe, its far side (right of the middle meridian) in half tone
const shade = (rows) => { const inside = (x, y) => { const r = rows[y], a = r.indexOf('#'), b = r.lastIndexOf('#'); return a >= 0 && x > a && x < b; };
  return rows.map((r, y) => [...r].map((v, x) => (v === '.' && x >= 9 && inside(x, y) && y > 0 && y < 15 && (x + y) % 2 === 0 ? '#' : v)).join('')); };
const BROWSER = { fps: dotIcons.browser.fps, frames: dotIcons.browser.frames.map(shade) };

// ---------- community, three ideas
// a flock in a V: three birds, each flapping on its own beat (wings up, level, down, level)
const UP = G('#.....# .#...#. ..#.#.. ...#...'), MID = G('....... ###.### ...#... .......'), DOWN = G('...#... ..###.. .#...#. #.....#');
const bird = (rows, x, y, k) => { const p = [UP, MID, DOWN, MID][k % 4]; const c = []; p.forEach((r, j) => [...r].forEach((v, i) => v === '#' && c.push([x + i, y + j]))); return put(rows, c); };
const FLOCK = { fps: 8, frames: Array.from({ length: 16 }, (_, f) => [[4, 2, 0], [0, 9, 2], [9, 9, 2]].reduce((r, [x, y, o]) => bird(r, x, y, f + o), blank())) };
// a fire with two logs; its flames flicker and a spark rises
const FLAMES = [G(`
................
................
................
.......#........
.......##.......
......###.......
......####..#...
.....#####..#...
....###.###.##..
....##..####.#..
....##..###..#..
.....##.##..##..
......######....
..##..........##
....##########..
..##..........##`), G(`
................
................
........#.......
........#.......
.......##.......
......###.......
...#..####......
...#.######.....
..##.###.###....
..#.####..##....
..#..###..##....
..##..##.##.....
....######......
..##..........##
....##########..
..##..........##`), G(`
................
................
................
................
.......#........
......###.......
......####......
.....######.....
....###..###....
....###..###....
....##....##....
.....##..##.....
.....######.....
..##..........##
....##########..
..##..........##`)];
const SPARK = [[12, 3], [11, 1], [12, 0]];
const FIRE = { fps: 6, frames: Array.from({ length: 12 }, (_, f) => { const fl = FLAMES[[0, 1, 2, 1, 0, 2][f % 6]]; return f % 4 === 3 ? put(fl, [SPARK[(f >> 2) % 3]]) : fl; }) };
// two glasses that come together and clink
const GLASS = G(`
#####
#...#
#####
#####
#####
.###.
..#..
..#..
.###.`);
const glass = (rows, x, y) => { const c = []; GLASS.forEach((r, j) => [...r].forEach((v, i) => v === '#' && c.push([x + i, y + j]))); return put(rows, c); };
const cheers = (gap, lift = 0, spark = false) => { let r = glass(glass(blank(), 7 - gap - 5 + 1 - 1, 5 - lift), 9 + gap - 1, 5 - lift); if (spark) r = put(r, [[7, 1], [8, 1], [6, 2], [9, 2], [7, 0]].slice(0, 4)); return r; };
const CHEERS = { fps: 8, frames: [cheers(1), cheers(1), cheers(2), cheers(3), cheers(2), cheers(0, 1), cheers(0, 2, true), cheers(0, 2, true), cheers(0, 1), cheers(1), cheers(1)] };
export const COMMUNITY_HAND = { flock: FLOCK, fire: FIRE, cheers: CHEERS };

// ---------- the set
const ORIGINAL = (name) => ({ fps: dotIcons[name].fps, frames: dotIcons[name].frames });
const OWN = {
  music: () => MUSIC, recorder: () => RECORDER, maps: () => MAPS, health: () => LIFT, settings: () => SETTINGS, browser: () => BROWSER,
  calculator: () => ORIGINAL('calculator'), compass: () => ORIGINAL('compass'), notes: () => ORIGINAL('notes-nib'), store: () => ORIGINAL('store'),
  arcade: () => (dotIcons.arcade ? ORIGINAL('arcade') : null), pixels: () => bitFrames('pixels', 'chunk'), community: () => FLOCK,
};
export const HAND_NAMES = Object.keys(OWN);
const ALIAS = { 'notes-pencil': 'notes', 'notes-nib': 'notes', 'notes-caret': 'notes', 'notes-quill': 'notes', globe: 'browser' };
const cache = new Map();
export function handFrames(name) { name = ALIAS[name] || name; return OWN[name]?.() || null; }
export function handFilm(name) {
  const key = ALIAS[name] || name; if (cache.has(key)) return cache.get(key);
  const fr = handFrames(key), out = fr ? hopFilm(fr.frames, fr.fps, true) : blockFilm(key, 'block');
  cache.set(key, out); return out;
}
