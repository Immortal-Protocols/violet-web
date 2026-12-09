// Art (round 38 k; the owner, of the twelve studies of round 38 j: "LCD, stencil (the design, not the pressed look), slit, marker
// and ascii: these are the ones worth developing; make them available with animations, and let me see them on Home").
// Five icon themes. Every picture is a film of drawings (SVG markup), drawn by hand: pixels placed one by one, pieces and points
// placed one by one, characters typed one by one. Nothing is a shape cut into pixels.
//   lcd      pixels on a toy's grey-green glass: the air between them shows, the unlit ones are a ghost. Its own drawings for
//            Recorder (a microphone that sends waves), Calculator (a sum typed in), Compass (a needle that swings), Notes (a line
//            written) and Maps (a pin that bobs); for the rest the hand set's films (Music the black record that turns, as asked)
//   lcdlit   lcd with only the lit pixels, no grey ones round them (asked after, 7 Dec)
//   slit     only upright bars on one pitch; the dark bars a ghost. The hand set's films set in bars (Recorder the original lines)
//   lit      slit with only the lit bars, no dark bars round them (asked after, 7 Dec)
//   stencil  pieces of one width, level, upright or at 45°, broken wherever they would meet; in plain ink, no pressed paper
//   pressed  stencil's pieces pressed into the tile, as the reference is (round 38 k, asked after): a shade on the upper edge of
//            each piece and light on its lower, the piece itself a shade darker than its tile; only the icon's own pieces
//   marker   a thick line drawn by hand, things seen as odd jobs (a parrot, a snail, a hand that points); it draws itself and its
//            line boils, as a drawn film does
//   sketch, rough, scrawl  the marker drawn more roughly (asked after, 7 Dec): a thin line traced over itself three times; a fat
//            line with a torn edge and a second pass; a quick line gone over again part of the way. Each draws itself and boils
//   stamp    (round 38 n) pieces cut with a knife and printed, filmed in stop motion: the same pieces moved a step at a time
//            (src/icons/studies/stamp.js; all 22 drawn). stampclean: no grain, the ink solid; stamplive: the grain printed
//            anew all the time (asked after, 7 Dec)
//   ascii    the keys of a terminal, a few lines of them; small enough for Home, each with a turn of its own (the reels turn)
// Pictures the five do not draw themselves (the applications below the first screen of Home) take the hand set (lcd, slit) or
// the dot film set in the set's own way.
//   import { artFilm, ART_SETS } from './art.js'   artFilm('music', 'lcd') → { vb: [w, h], fps, frames: [markup], fidget }
import { INTERACTIONS } from '../../os/interactions.js';
import { dotIcons } from './dots.js';
import { handFrames } from './hand.js';
import { MARKER } from './studies/vector.js';
import { stampFilm } from './studies/stamp.js';

export const ART_SETS = ['stamp', 'stampclean', 'stamplive', 'lcd', 'lcdlit', 'slit', 'lit', 'stencil', 'pressed', 'marker', 'sketch', 'rough', 'scrawl', 'ascii'];
const A = () => INTERACTIONS.artIcons;
const G = (s) => s.trim().split(/\s+/);
const f2 = (v) => +v.toFixed(2);
const edit = (rows, cells, c = '#') => rows.map((r, y) => [...r].map((v, x) => (cells.some(([X, Y]) => X === x && Y === y) ? c : v)).join(''));
const shiftY = (rows, dy) => rows.map((_, y) => rows[y - dy] ?? '.'.repeat(rows[0].length));

// ---------- drawing frames
// lcd: every pixel a square with air round it; the unlit ones a ghost
function lcd(rows, bare = false) {
  const { gap, ghost } = A().lcd, n = rows.length, s = 1 - gap; let on = '', off = '';
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const p = `M${f2(x + gap / 2)} ${f2(y + gap / 2)}h${s}v${s}h${-s}z`; if (r[x] === '#') on += p; else off += p; } });
  return { vb: [n, n], m: `${bare ? '' : `<path d="${off}" fill="currentColor" fill-opacity="${ghost}"/>`}<path d="${on}" fill="currentColor"/>` };
}
// slit: every column a bar; lit where the picture is, a ghost elsewhere
function slit(rows, bare = false) {
  const { bar, ghost } = A().slit, n = rows.length; let lit = '', dark = '';
  for (let x = 0; x < rows[0].length; x++) { const X = f2(x + (1 - bar) / 2); dark += `M${X} 0h${bar}v${n}h${-bar}z`;
    let y = 0; while (y < n) { if (rows[y][x] === '#') { let k = y; while (k < n && rows[k][x] === '#') k++; lit += `M${X} ${f2(y + 0.06)}h${bar}v${f2(k - y - 0.12)}h${-bar}z`; y = k; } else y++; } }
  return { vb: [rows[0].length, n], m: `${bare ? '' : `<path d="${dark}" fill="currentColor" fill-opacity="${ghost}"/>`}<path d="${lit}" fill="currentColor"/>` };
}
// stencil: pieces [x0, y0, x1, y1] on 24
const stencil = (segs) => ({ vb: [24, 24], m: `<path d="${segs.map(([a, b, c, d]) => `M${f2(a)} ${f2(b)}L${f2(c)} ${f2(d)}`).join('')}" fill="none" stroke="currentColor" stroke-width="${A().stencil.width}" stroke-linecap="round"/>` });
// the rough markers: several passes of one drawing, each wandering its own way; rough tears the edge of its line
const passes = (d, dots, list, width, draw, seed, extra = '') => ({ vb: [100, 100], m: `${extra}<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"${extra ? ' filter="url(#tear)"' : ''}>${list.map(([amp, part, w = width], i) => { const k = Math.min(1, draw / part); return `<path d="${boil(d, seed * 7 + i * 3 + 1, amp)}" pathLength="1" stroke-width="${w}" stroke-dasharray="${k < 1 ? `${f2(k * part)} 1` : part < 1 ? `${part} 1` : 'none'}"/>`; }).join('')}</g>${draw < 0.85 ? '' : dots.map(([x, y, r]) => `<circle cx="${boil(String(x), seed, 0.8)}" cy="${y}" r="${r}" fill="${r > 4 ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="${r > 4 ? width : 0}"/>`).join('')}` });
const TEAR = () => { const { edge, grain } = A().rough; return `<defs><filter id="tear" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="${grain}" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="${edge}" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`; };
const ROUGH = {
  sketch: (d, dots, draw, seed) => passes(d, dots, A().sketch.passes, A().sketch.width, draw, seed),
  rough: (d, dots, draw, seed) => { const R = A().rough; return passes(d, dots, [[1.1, 1, R.width], [R.again[0], 0.9, R.again[1]]], R.width, draw, seed, TEAR()); },
  scrawl: (d, dots, draw, seed) => passes(d, dots, A().scrawl.passes, A().scrawl.width, draw, seed),
};
// pressed: the same pieces sunk into the tile
const pressed = (segs) => { const { width } = A().stencil, { shade, light, hole, shift: [a, b] } = A().pressed, d = (dx, dy) => segs.map(([x0, y0, x1, y1]) => `M${f2(x0 + dx)} ${f2(y0 + dy)}L${f2(x1 + dx)} ${f2(y1 + dy)}`).join('');
  return { vb: [24, 24], m: `<g fill="none" stroke-width="${width}" stroke-linecap="round"><path d="${d(b * 0.5, b)}" stroke="#ffffff" stroke-opacity="${light}"/><path d="${d(-a * 0.5, -a)}" stroke="currentColor" stroke-opacity="${shade}"/><path d="${d(0, 0)}" style="stroke: var(--fp-key)"/><path d="${d(0, 0)}" stroke="currentColor" stroke-opacity="${hole}"/></g>` }; };
// marker: a path on 100, drawn to `draw` (0…1) of its length, and dots
const marker = (d, dots = [], draw = 1) => ({ vb: [100, 100], m: `<path d="${d}" pathLength="1" stroke-dasharray="${draw < 1 ? `${f2(draw)} 1` : 'none'}" fill="none" stroke="currentColor" stroke-width="${A().marker.width}" stroke-linecap="round" stroke-linejoin="round"/>${draw < 0.85 ? '' : dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${r > 4 ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="${r > 4 ? 4.4 : 0}"/>`).join('')}` });
// ascii: lines of characters in the monospaced face
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function ascii(lines) {
  const { advance, line } = A().ascii, w = Math.max(...lines.map((l) => l.length)) * advance, h = lines.length * line;
  return { vb: [f2(w), f2(h)], m: `<g font-size="1" font-weight="700" fill="currentColor" stroke="none">${lines.map((l, i) => `<text x="0" y="${f2((i + 0.82) * line)}" xml:space="preserve">${esc(l)}</text>`).join('')}</g>` };
}

// ---------- lcd: its own drawings
const MIC = G(`
................
................
.....####.......
....#....#......
....#.##.#......
....#.##.#......
....#.##.#......
....#....#......
.....####.......
......##........
......##........
....######......
................
................
................
................`);
const INNER = [[11, 4], [12, 5], [12, 6], [11, 7]], OUTER = [[13, 3], [14, 4], [15, 5], [15, 6], [14, 7], [13, 8]];
const micAt = (k) => shiftY(edit(MIC, [...(k > 0 ? INNER : []), ...(k > 1 ? OUTER : [])]), 1);
const CALC = G(`
................
..############..
..#..........#..
..#.########.#..
..#.#......#.#..
..#.#......#.#..
..#.########.#..
..#..........#..
..#.##.##.##.#..
..#..........#..
..#.##.##.##.#..
..#..........#..
..#.##.##.##.#..
..#..........#..
..############..
................`);
const SCREEN = ['......', '.....#', '....##', '...#.#', '.#.#.#', '......', '.####.', '.####.'], KEYS = [null, [4, 8], [7, 10], [10, 12], [10, 8], null, null, null];
const calcAt = (f) => { let r = CALC.map((row, y) => (y === 5 ? row.slice(0, 5) + SCREEN[f] + row.slice(11) : row)); const k = KEYS[f]; if (k) r = edit(r, [[k[0], k[1]], [k[0] + 1, k[1]]], '.'); return r; };
const RING = G(`
................
.....######.....
...##......##...
..#..........#..
..#..........#..
.#............#.
.#............#.
.#............#.
.#............#.
.#............#.
.#............#.
..#..........#..
..#..........#..
...##......##...
.....######.....
................`);
const NEEDLE = { n: [[7, 3], [8, 3], [6, 4], [7, 4], [8, 4], [9, 4], [7, 5], [8, 5], [7, 6], [8, 6], [7, 7], [8, 7], [7, 9], [8, 9], [7, 11], [8, 11]],
  ne: [[10, 3], [11, 3], [11, 4], [10, 4], [9, 5], [10, 5], [8, 6], [9, 6], [7, 7], [8, 7], [6, 9], [4, 11]] };
NEEDLE.nw = NEEDLE.ne.map(([x, y]) => [15 - x, y]);
const COMPASS_SEQ = ['ne', 'n', 'nw', 'nw', 'n', 'ne', 'ne', 'n', 'ne'];
const PAGE = G(`
................
..###########...
..#.........#...
..#.#######.#...
..#.........#...
..#.#####...#...
..#.........#...
..#.#######.#.##
..#.........##.#
..#.........#.#.
..#........#.#..
..#######.#.#...
.........##.....
................
................
................`);
const pageAt = (L) => shiftY(PAGE.map((row, y) => (y === 9 ? row.slice(0, 4) + '#'.repeat(L) + row.slice(4 + L) : row)), 1);
const PIN = G(`
................
................
.....#####......
....#.....#.....
....#.###.#.....
....#.#.#.#.....
....#.###.#.....
.....#...#......
......#.#.......
.......#........
................
..###########...
.#...........#..
................
................
................`);
const pinAt = (dy) => PIN.map((row, y) => (y <= 10 ? PIN[y - dy] ?? '.'.repeat(16) : row));
const LCD_OWN = {
  recorder: { fps: 6, frames: [2, 0, 1, 2, 2, 1, 0, 1, 2].map(micAt) },
  calculator: { fps: 5, frames: [7, 0, 1, 2, 3, 4, 5, 6, 7].map((f) => calcAt(f)) },
  compass: { fps: 6, frames: COMPASS_SEQ.map((k) => edit(RING, NEEDLE[k])) },
  notes: { fps: 5, frames: [4, 0, 1, 2, 3, 4, 4].map(pageAt) },
  maps: { fps: 7, frames: [0, 1, 2, 2, 1, 0, 1, 0].map(pinAt) },
};
// (a frame with far fewer pixels than the picture at rest is a flash in the dot film; on glass and in bars it reads as broken, so it is left out)
const ink = (rows) => rows.join('').split('#').length - 1;
const handOr = (name) => { const fr = handFrames(name) || (dotIcons[name] ? { fps: dotIcons[name].fps, frames: dotIcons[name].frames } : null); if (!fr) return null; const n0 = ink(fr.frames[0]); return { fps: fr.fps, frames: fr.frames.filter((f) => ink(f) >= n0 * 0.6) }; };

// ---------- stencil: pieces, frame by frame
const STEN = {
  music: { n: 6, at: (f) => { const a = f % 2 === 1 ? -1 : 0, b = f % 2 === 0 && f ? -1 : 0; return [[8, 6 + a, 8, 16 + a], [4, 18 + a, 6, 18 + a], [17, 5 + b, 17, 14 + b], [13, 16 + b, 15, 16 + b], [10, 4 + Math.min(a, b), 15, 4 + Math.min(a, b)]]; } },
  recorder: { n: 8, at: (f) => { const r1 = [10, 8, 6, 8, 10, 11, 10, 9][f]; return [0, 45, 90, 135, 180, 225, 270, 315].map((d) => { const a = (d * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [12 + c * 4.5, 12 + s * 4.5, 12 + c * r1, 12 + s * r1]; }); } },
  // (round 38 m, the owner: "more spacing between the calculator icons": each sign smaller in its quarter, four apart)
  calculator: { n: 7, at: (f) => { const S = [[[6, 2.5, 6, 4.7], [6, 7.3, 6, 9.5], [2.5, 6, 4.7, 6], [7.3, 6, 9.5, 6]], [[14.5, 6, 21.5, 6]], [[3, 15, 4.6, 16.6], [7.4, 19.4, 9, 21], [9, 15, 7.4, 16.6], [4.6, 19.4, 3, 21]], [[14.5, 16, 21.5, 16], [14.5, 20, 21.5, 20]]];
    return f === 0 || f >= 5 ? S.flat() : S.slice(0, f).flat(); } },
  compass: { n: 6, at: (f) => { const dy = [0, -1, -2, -1, 0, 0][f]; return [[12, 6 + dy, 12, 10.5 + dy], [12, 14.5, 12, 22], [7, 8 + dy, 10.5, 4.5 + dy], [13.5, 4.5 + dy, 17, 8 + dy], [3, 12.5, 10, 12.5], [14, 12.5, 21, 12.5]]; } },
  notes: { n: 6, at: (f) => { const k = f === 0 ? 4 : f - 1; return [[19, 3, 14, 8], [12, 10, 6.5, 15.5], [5, 17, 4, 20], [6.5, 19.5, 4, 20], ...[[3, 22, 6, 22], [8, 22, 11, 22], [13, 22, 16, 22], [18, 22, 21, 22]].slice(0, k)]; } },
  // (round 38 m, the owner: "the maps don't really look like a map": the folded map of the other sets, three panels, the middle
  // one set higher; every edge a piece of its own, broken where it meets the next)
  maps: { n: 8, at: (f) => { const all = [[3, 6.2, 3, 17.8], [9, 4.2, 9, 19.8], [15, 4.2, 15, 19.8], [21, 6.2, 21, 17.8], [4.2, 5, 7.8, 5], [10.2, 3, 13.8, 3], [16.2, 5, 19.8, 5], [4.2, 19, 7.8, 19], [10.2, 21, 13.8, 21], [16.2, 19, 19.8, 19]]; return f === 0 ? all : all.slice(0, Math.min(all.length, f + 3)); } },
  health: { n: 7, at: (f) => { const dy = [0, -1, -3, -4, -3, -1, 0][f]; return [[4, 12, 20, 12], [7, 4, 7, 9.5], [7, 14.5, 7, 20], [17, 4, 17, 9.5], [17, 14.5, 17, 20], [3, 8, 3, 9.5], [21, 8, 21, 9.5], [3, 14.5, 3, 16], [21, 14.5, 21, 16]].map(([a, b, c, d]) => [a, b + dy, c, d + dy]); } },
  settings: { n: 9, at: (f) => { const K = [[16, 8, 12], [14, 10, 12], [12, 12, 10], [10, 14, 8], [8, 16, 8], [10, 14, 10], [12, 12, 12], [14, 10, 12], [16, 8, 12]][f]; const s = [];
    [6, 12, 18].forEach((x, i) => { const k = K[i]; if (k - 3 > 3) s.push([x, 3, x, k - 3]); if (k + 3 < 21) s.push([x, k + 3, x, 21]); s.push([x - 3, k, x + 3, k]); }); return s; } },
  arcade: { n: 7, at: (f) => { const t = [0, -1, -1, 0, 1, 1, 0][f], top = t ? [12 + 3 * t, 11] : [12, 10], c = t ? [12 + 5 * t, 9] : [12, 7], r = 2.4;
    return [[4, 16, 20, 16], [3, 17.5, 3, 19.5], [21, 17.5, 21, 19.5], [4, 21, 20, 21], [12, 14, ...top], [c[0] - r, c[1] - 0.4, c[0] - 0.4, c[1] - r], [c[0] + 0.4, c[1] - r, c[0] + r, c[1] - 0.4], [c[0] + r, c[1] + 0.4, c[0] + 0.4, c[1] + r], [c[0] - 0.4, c[1] + r, c[0] - r, c[1] + 0.4]]; } },
  pixels: { n: 12, at: (f) => { const P = ['.#.###.#.', '#.#.#.#.#', '###...###', '####.####'][Math.floor(f / 3) % 4]; const s = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (P[j * 3 + i] === '#') s.push([4 + i * 6, 6 + j * 6, 8 + i * 6, 6 + j * 6]); return s; } },
  store: { n: 6, at: (f) => { const dy = [0, 1, 2, 3, 1, 0][f], ty = f === 3 ? 1 : 0; return [[12, 2 + dy, 12, 10 + dy], [8, 8 + dy, 11, 11 + dy], [16, 8 + dy, 13, 11 + dy], [4, 15 + ty, 4, 18 + ty], [20, 15 + ty, 20, 18 + ty], [6, 20 + ty, 18, 20 + ty]]; } },
  community: { n: 8, at: (f) => { const bird = (cx, cy, k) => { const s = ['up', 'mid', 'down', 'mid'][k % 4];
      if (s === 'up') return [[cx - 3, cy - 3, cx - 0.7, cy - 0.7], [cx + 0.7, cy - 0.7, cx + 3, cy - 3]];
      if (s === 'down') return [[cx - 3, cy + 1.6, cx - 0.7, cy - 0.7], [cx + 0.7, cy - 0.7, cx + 3, cy + 1.6]];
      return [[cx - 3.6, cy - 0.7, cx - 0.9, cy - 0.7], [cx + 0.9, cy - 0.7, cx + 3.6, cy - 0.7]]; };
    return [...bird(12, 7, f), ...bird(5, 15, f + 2), ...bird(19, 15, f + 2)]; } },
  browser: { n: 6, at: (f) => { const m = [12, 14, 16, 8, 10, 12][f]; return [[9, 3, 15, 3], [9, 21, 15, 21], [3, 9, 3, 15], [21, 9, 21, 15], [4.5, 7.5, 7.5, 4.5], [16.5, 4.5, 19.5, 7.5], [19.5, 16.5, 16.5, 19.5], [7.5, 19.5, 4.5, 16.5], [5, 12, m - 1.6, 12], [m + 1.6, 12, 19, 12], [m, 5.5, m, 10.4], [m, 13.6, m, 18.5]]; } },
};

// ---------- marker: the studies' drawings and five more, drawn here
const bird = (x, y) => `M${x - 9} ${y - 3} C${x - 10} ${y - 14} ${x + 2} ${y - 19} ${x + 7} ${y - 12} C${x + 11} ${y - 13} ${x + 12} ${y - 9} ${x + 9} ${y - 7} C${x + 8} ${y - 2} ${x + 2} ${y} ${x - 9} ${y - 3} Z M${x - 9} ${y - 3} L${x - 15} ${y + 1}`;
// (round 38 m, the owner: "music looks like a pot … just make it more like the ones we like, but in this new sketch style": the
// record, the voice lines, + − × =, the folded map, the download, the gear, the globe, the lifter; and pictures for weather,
// messages and the rest, which had none. The pointing hand, the quill, the joystick, the palette and the birds stay.)
// a gear by hand: eight teeth, each a little off from the next
const gear = () => { let d = ''; const T = 8, wob = [0, 1.2, -0.8, 0.6, -1.1, 0.9, -0.4, 1]; for (let i = 0; i < T; i++) { const a = (i / T) * Math.PI * 2, w = Math.PI / T * 0.55, r1 = 25 + wob[i] * 0.6, r2 = 35 + wob[(i + 3) % T];
    const p = (ang, r) => `${f2(50 + Math.cos(ang) * r)} ${f2(50 + Math.sin(ang) * r)}`; d += `${i ? 'L' : 'M'}${p(a - w * 1.7, r1)} L${p(a - w, r2)} L${p(a + w, r2)} L${p(a + w * 1.7, r1)} `; } return d + 'Z M50 39 C57 39 61 44 61 50 C61 57 56 61 50 61 C43 61 39 56 39 50 C39 44 44 39 50 39 Z'; };
const MARK = {
  music: { d: 'M50 13 C72 12 88 29 87 50 C87 72 70 88 49 87 C27 87 12 71 13 49 C14 28 29 13 50 13 Z M50 36 C58 36 64 43 64 50 C64 58 57 64 49 64 C42 64 36 57 36 50 C36 42 43 36 50 36 Z M25 39 C28 30 36 23 45 21 M75 61 C72 70 64 77 55 79', dots: [[50, 50, 3]] }, // a record
  recorder: { d: 'M15 43 L16 57 M26 33 L26 67 M37 21 L38 80 M49 30 L49 71 M60 14 L61 86 M72 27 L71 73 M84 40 L85 61', dots: [] }, // the voice, as lines
  calculator: { d: 'M21 33 L46 32 M33 21 L34 45 M56 33 L80 34 M23 57 L44 77 M44 56 L23 78 M56 61 L81 60 M57 72 L81 71', dots: [] }, // + − × =
  compass: { d: MARKER.compass.d, dots: MARKER.compass.dots }, // the hand that knows the way
  notes: { d: MARKER.notes.d, dots: MARKER.notes.dots }, // the quill
  maps: { d: 'M13 29 L37 19 L62 28 L87 18 L87 73 L63 83 L38 74 L13 84 Z M37 19 L38 74 M62 28 L63 83', dots: [] }, // the map, folded in three
  health: { d: 'M50 38 L50 62 M50 62 L39 85 M50 62 L62 85 M50 44 L33 27 M50 44 L67 26 M13 24 C35 25 62 25 87 23 M18 13 L19 35 M82 12 L83 34 M25 17 L25 30 M76 16 L76 30 M50 21 C55 21 58 25 58 29 C58 34 54 37 50 37 C45 37 42 33 42 29 C42 24 46 21 50 21 Z', dots: [] }, // the lifter
  store: { d: 'M50 13 L50 59 M34 44 L50 61 L66 44 M15 57 L16 81 L84 81 L85 57', dots: [] }, // the download
  settings: { d: gear(), dots: [] }, // the gear
  browser: { d: 'M50 13 C72 12 88 29 87 50 C87 72 70 88 49 87 C27 87 12 71 13 49 C14 28 29 13 50 13 Z M13 49 C38 54 62 54 87 50 M50 13 C35 30 35 70 49 87 M50 13 C65 30 65 70 49 87 M20 31 C40 35 60 35 80 31 M20 69 C40 65 60 65 80 69', dots: [] }, // the globe
  arcade: { d: 'M21 70 C40 68 62 68 80 70 C81 75 82 80 82 85 C60 87 40 87 19 85 C20 80 20 75 21 70 Z M51 69 C51 59 50 50 50 41 M50 20 C62 20 62 40 50 40 C38 40 38 20 50 20', dots: [[68, 77, 3.4]] }, // a joystick
  pixels: { d: 'M31 30 C50 17 81 26 85 46 C89 66 71 81 55 77 C47 75 51 64 42 64 C30 64 18 58 20 46 C22 38 26 33 31 30 Z', dots: [[40, 51, 5.4], [56, 34, 4], [70, 41, 4], [72, 57, 4]] }, // a palette
  community: { d: `M5 57 C30 63 70 63 95 54 ${bird(26, 60)} ${bird(52, 62)} ${bird(77, 59)}`, dots: [[30, 48, 2], [56, 50, 2], [81, 47, 2]] }, // birds on a wire
  weather: { d: 'M37 22 C45 22 51 28 51 36 C51 44 45 50 37 50 C29 50 23 44 23 36 C23 28 29 22 37 22 Z M37 9 L37 15 M15 36 L9 36 M21 20 L17 16 M53 20 L57 16 M21 52 L17 56 M34 79 C21 80 18 64 31 62 C31 49 50 44 56 56 C63 47 80 51 78 64 C88 64 88 79 77 79 Z', dots: [] }, // sun and cloud
  messages: { d: 'M17 23 C17 18 21 16 26 16 L76 16 C81 16 84 19 84 24 L84 58 C84 63 80 65 76 65 L41 65 L24 81 L28 65 L26 65 C21 65 17 63 17 58 Z', dots: [[34, 41, 3.4], [50, 41, 3.4], [66, 41, 3.4]] }, // a speech bubble, someone typing
  camera: { d: 'M13 35 L32 34 L38 24 L62 24 L68 34 L87 35 L86 78 L14 79 Z M50 41 C59 41 65 48 65 56 C65 65 58 71 50 71 C41 71 35 64 35 56 C35 47 42 41 50 41 Z', dots: [[77, 44, 3]] }, // a camera
  clock: { d: 'M50 13 C72 12 88 29 87 50 C87 72 70 88 49 87 C27 87 12 71 13 49 C14 28 29 13 50 13 Z M50 50 L50 27 M50 50 L65 59 M50 18 L50 22 M82 50 L78 50 M50 82 L50 78 M18 50 L22 50', dots: [] }, // a clock
  calendar: { d: 'M15 24 L85 23 L86 85 L16 86 Z M15 40 L85 39 M32 13 L32 30 M68 13 L68 30', dots: [[30, 54, 3], [45, 54, 3], [60, 54, 3], [74, 54, 3], [30, 70, 3], [45, 70, 3], [60, 70, 6]] }, // a month, today ringed
  chess: { d: 'M50 17 C57 17 61 22 61 28 C61 34 56 38 50 38 C44 38 39 34 39 28 C39 22 44 17 50 17 Z M38 41 L62 41 M43 42 C45 54 41 66 34 74 L66 74 C59 66 55 54 57 42 M27 76 L73 76 L75 86 L25 86 Z', dots: [] }, // a pawn
  dice: { d: 'M22 17 L79 16 C83 16 85 19 85 23 L84 80 C84 84 81 86 77 86 L22 85 C18 85 16 82 16 78 L16 23 C16 19 18 17 22 17 Z', dots: [[34, 33, 4], [66, 33, 4], [50, 51, 4], [34, 68, 4], [66, 68, 4]] }, // a die, five up
  meld: { d: 'M35 31 C47 31 55 40 55 51 C55 62 46 71 35 71 C24 71 15 62 15 51 C15 40 24 31 35 31 Z M65 31 C77 31 85 40 85 51 C85 62 76 71 65 71 C54 71 45 62 45 51 C45 40 54 31 65 31 Z', dots: [] }, // two spheres that meet
  missions: { d: 'M31 64 L69 64 L64 86 L36 86 Z M50 64 L50 26 M50 47 C40 37 29 40 29 46 C37 51 45 51 50 47 M50 37 C60 27 72 31 72 37 C64 42 56 42 50 37', dots: [[50, 22, 4]] }, // a plant growing
};
// a line that boils: every number moved a little, the same way for a given frame
const boil = (d, seed, amp) => { let k = seed * 9973; return d.replace(/-?\d+(\.\d+)?/g, (n) => { k = (k * 16807) % 2147483647; return f2(+n + ((k / 2147483647) * 2 - 1) * amp); }); };

// ---------- ascii: a few lines each, frame by frame
const ASC = {
  music: { fps: 6, frames: ['o', '-', '\\', '|', '/', '-', 'o'].map((c) => [' _________ ', `|(${c})===(${c})|`, '|  _____  |', '|_/_____\\_|']) },
  recorder: { fps: 4, frames: [2, 0, 1, 2, 1, 0, 2].map((w) => ['  .---.' + (w > 1 ? '   )' : '    '), ' |:::::|' + (w > 0 ? ' )' : '  ') + (w > 1 ? ')' : ' '), "  '---'" + (w > 1 ? '   )' : '    '), '    |      ', '  __|__    ']) },
  calculator: { fps: 4, frames: ['12+3', '1', '12', '12+', '12+3', '=15', '=15', '12+3'].map((d) => ['.-------.', '|' + d.padStart(6) + ' |', '|-------|', '| 7 8 9 |', '| 4 5 6 |', "'-------'"]) },
  compass: { fps: 5, frames: ['/', '|', '\\', '\\', '|', '/', '/', '|', '/'].map((c) => { const at = { '|': [4, 4], '/': [5, 3], '\\': [3, 5] }[c], l1 = [...' /     \\ '], l3 = [...' \\     / ']; l1[at[0]] = c; l3[at[1]] = c; return ['  .-N-.  ', l1.join(''), '|   o   |', l3.join(''), "  '-S-'  "]; }) },
  notes: { fps: 4, frames: ['~~~', '', '~', '~~', '~~~', '~~~~', '~~~~~', '~~~'].map((l) => [' ______  ', '|~~~~~ | ', '|~~~~  | ', '|' + l.padEnd(6) + '|/', "|______/'"]) },
  maps: { fps: 3, frames: [5, 2, 5, 8, 8, 5].map((x) => ['.--.--.--.', '|  |  |  |', [...'|  |  |  |'].map((c, i) => (i === x ? 'x' : c)).join(''), "'--'--'--'"]) },
  arcade: { fps: 5, frames: [0, -1, -1, 0, 1, 1, 0].map((t) => (t === 0 ? ['   _   ', '  (_)  ', '   |   ', ' __|__ ', '|_o_o_|'] : t < 0 ? ['  _    ', ' (_)   ', '   \\   ', ' __\\__ ', '|_o_o_|'] : ['    _  ', '   (_) ', '   /   ', ' __/__ ', '|_o_o_|'])) },
  health: { fps: 4, frames: ['top', 'chest', 'hips', 'hips', 'chest', 'top', 'top'].map((p) => ({ top: ['[]-----[]', '  \\ o /  ', "   '|'   ", '   / \\   '], chest: ['    o    ', '[]-----[]', "   '|'   ", '   / \\   '], hips: ['    o    ', '   /|\\   ', '[]--+--[]', '   / \\   '] }[p])) },
  pixels: { fps: 3, frames: [0, 0, 1, 1, 2, 2, 3, 3, 0].map((k) => [[' _  _ ', '( \\/ )', ' \\  / ', '  \\/  '], [' .--. ', '| ^^ |', '| \\/ |', " '--' "], ['  /\\  ', '<    >', '  \\/  ', '      '], ['  /\\  ', ' /  \\ ', ' |[]| ', ' |__| ']][k]) },
  store: { fps: 6, frames: [0, 1, 2, 2, 1, 0].map((dy) => { const L = Array(7).fill('       '); ['   |   ', '   |   ', ' \\ | / ', '  \\|/  '].forEach((r, i) => { L[i + dy] = r; }); L[5] = dy === 2 ? '|  V  |'.replace('V', ' ') : '|     |'; L[6] = '|_____|'; if (dy === 2) L[5] = '| \\|/ |'; return L; }) },
  settings: { fps: 5, frames: [[3, 1, 2], [2, 1, 3], [1, 2, 3], [1, 3, 2], [2, 3, 1], [3, 2, 1], [3, 1, 2]].map((K) => [0, 1, 2, 3, 4].map((r) => K.map((k) => (k === r ? '[=]' : ' | ')).join(''))) },
  community: { fps: 5, frames: [0, 1, 2, 3, 0, 1, 2, 3].map((k) => { const w = (j) => ['\\/', '--', '/\\', '--'][(k + j) % 4]; return ['    ' + w(0) + '    ', '          ', ' ' + w(2) + '    ' + w(2) + ' ']; }) },
  browser: { fps: 4, frames: [3, 4, 2, 3, 4, 3].map((p) => { const inner = (ch, fill) => [0, 1, 2, 3, 4].map((i) => (i + 2 === p || i + 2 === p + 2 ? ch : fill)).join(''); return ['  .---.  ', ' /' + inner('|', ' ') + '\\ ', '|-' + inner('+', '-') + '-|', ' \\' + inner('|', ' ') + '/ ', "  '---'  "]; }) },
};

// ---------- the dot film in each set's own way, for the pictures not drawn here
const runs = (rows) => { const out = []; rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') { let k = x; while (r[k + 1] === '#') k++; out.push([x, y, k]); x = k; } }); return out; };
const fallback = {
  stencil: (rows) => stencil(runs(rows).map(([x, y, k]) => [x * 1.5 + 0.9, y * 1.5 + 0.9, k * 1.5 + 0.9, y * 1.5 + 0.9])),
  marker: (rows) => marker(runs(rows).map(([x, y, k]) => `M${x * 6.25 + 3} ${y * 6.25 + 3}L${k * 6.25 + 3.4} ${y * 6.25 + 3.2}`).join(' ')),
  ascii: (rows) => ascii(Array.from({ length: rows.length / 2 }, (_, j) => Array.from({ length: rows[0].length / 2 }, (_, i) => { const c = [rows[2 * j][2 * i], rows[2 * j][2 * i + 1], rows[2 * j + 1][2 * i], rows[2 * j + 1][2 * i + 1]].filter((v) => v === '#').length; return ' ..o8'[c]; }).join(''))),
};

// ---------- the films
const ALIAS = { 'notes-pencil': 'notes', 'notes-nib': 'notes', 'notes-caret': 'notes', 'notes-quill': 'notes', globe: 'browser' };
const cache = new Map();
const pack = (frames, fps) => { const vb = frames[0].vb; return { vb, fps, frames: frames.map((x) => x.m), fidget: A().fidget }; };
export function artFilm(name, set) {
  if (!ART_SETS.includes(set)) return null; name = ALIAS[name] || name;
  const key = `${set}:${name}`; if (cache.has(key)) return cache.get(key);
  let out = null; const S = A()[set];
  if (set === 'lcd' || set === 'lcdlit') { const fr = LCD_OWN[name] || handOr(name); if (fr) out = pack(fr.frames.map((r) => lcd(r, set === 'lcdlit')), fr.fps); }
  else if (set === 'slit' || set === 'lit') { const fr = name === 'recorder' ? dotIcons.recorder : handOr(name); if (fr) out = pack(fr.frames.map((r) => slit(r, set === 'lit')), fr.fps); }
  else if (ROUGH[set]) { const m = MARK[name], S2 = A().marker; if (m) { const [n] = S2.boil, draw = Array.from({ length: S2.draw - 1 }, (_, i) => ROUGH[set](m.d, m.dots, (i + 1) / S2.draw, 0)), b = Array.from({ length: n }, (_, i) => ROUGH[set](m.d, m.dots, 1, i + 1));
      out = pack([ROUGH[set](m.d, m.dots, 1, 0), ...draw, ...b, ROUGH[set](m.d, m.dots, 1, 0)], S2.fps); } else { const fr = handOr(name); if (fr) out = pack([fallback.marker(fr.frames[0])], 1); } }
  else if (set === 'stencil') { const s = STEN[name]; if (s) out = pack(Array.from({ length: s.n }, (_, f) => stencil(s.at(f))), S.fps); else { const fr = handOr(name); if (fr) out = pack(fr.frames.map(fallback.stencil), fr.fps); } }
  else if (set === 'pressed') { const s = STEN[name]; if (s) out = pack(Array.from({ length: s.n }, (_, f) => pressed(s.at(f))), A().stencil.fps); else { const fr = handOr(name); if (fr) out = pack(fr.frames.map((r) => pressed(runs(r).map(([x, y, k]) => [x * 1.5 + 0.9, y * 1.5 + 0.9, k * 1.5 + 0.9, y * 1.5 + 0.9]))), fr.fps); } }
  else if (set === 'marker') { const m = MARK[name]; if (m) { const [n, amp] = S.boil, draw = Array.from({ length: S.draw }, (_, i) => marker(m.d, m.dots, (i + 1) / S.draw)), b = Array.from({ length: n }, (_, i) => marker(boil(m.d, i + 1, amp), m.dots));
      out = pack([marker(m.d, m.dots), ...draw.slice(0, -1), ...b, marker(m.d, m.dots)], S.fps); } else { const fr = handOr(name); if (fr) out = pack([fallback.marker(fr.frames[0])], 1); } }
  else if (set.startsWith('stamp')) { const fr = stampFilm(name, { stampclean: 'off', stamplive: 'live' }[set] || 'on'); if (fr) out = { vb: fr.vb, fps: fr.fps, frames: fr.frames, fidget: A().fidget }; } // (round 38 n) cut paper, filmed in stop motion
  else if (set === 'ascii') { const a = ASC[name]; if (a) out = pack(a.frames.map(ascii), a.fps); else { const fr = handOr(name); if (fr) out = pack(fr.frames.map(fallback.ascii), fr.fps); } }
  cache.set(key, out); return out;
}
export const ART_NAMES = ['music', 'recorder', 'calculator', 'compass', 'notes', 'maps', 'arcade', 'health', 'pixels', 'store', 'settings', 'community', 'browser', 'weather', 'messages', 'camera', 'clock', 'calendar', 'chess', 'dice', 'meld', 'missions'];

// (violet-site, round 184: the one addition to this copy) any bitmap of '#' and '.' rows in a set, through the set's own drawing functions
// above: stencil's pieces, slit's bars (lit: only the lit ones), rough's torn marker passes. For the pictures the films do not have
// (an application's own picture, the Dots game). Returns { vb, m } (one frame) or null.
export function artRows(rows, set) {
  if (!rows || !rows.length) return null; const n = rows.length, k = 24 / n, run = runs(rows);
  if (set === 'stencil') return stencil(run.map(([x, y, e]) => [x * k + k / 2, y * k + k / 2, e * k + k / 2, y * k + k / 2]));
  if (set === 'slit' || set === 'lit') return slit(rows, set === 'lit');
  if (set === 'rough') { const s = 100 / n, d = run.map(([x, y, e]) => `M${f2(x * s + s / 2)} ${f2(y * s + s / 2)}L${f2(e * s + s / 2 + 0.4)} ${f2(y * s + s / 2 + 0.2)}`).join(' '); return ROUGH.rough(d, [], 1, 0); }
  return null;
}
// (violet-site, round 185, part of the same addition) a marker path on 100 through rough's own passes and torn edge
export const artMarker = (d, dots = []) => ROUGH.rough(d, dots, 1, 0);
// (violet-site round 220) the rough marker with a seed of its own, for a picture's boil frames outside the named set (the bar's tree)
export const artMarkerSeed = (d, dots = [], seed = 0) => ROUGH.rough(d, dots, 1, seed);
