// The pixel pictures (rounds 75 and 76; the owner: away from the dotted pictures, to blocks, as pixel art is drawn, "and I want all to work,
// all animations"). The same pictures the system has (dots.json: sixteen by sixteen with their frames, and nine by nine stills for small
// sizes), set in square blocks. Four ways, and the dots as they were:
//   block  the sixteen-by-sixteen picture in solid squares that touch, with its dotted lines closed into whole ones; every frame of it, so
//          every picture moves as it did (the first choice)
//   bold   the nine-by-nine picture in solid squares: heavy, few cells, still (after the owner's picture of the letter)
//   cells  the sixteen-by-sixteen picture, every cell a square of its own with a fine gap between (after his picture of the editor); it moves
//   line   the nine-by-nine picture three times as fine and hollow: only the edge of every shape is left (after his picture of the flower); still
//   dots   round dots (the system as it was); it moves
// Everything is put on whole device pixels, so a block has hard edges at every size.
import DOTS from './dots.json';

export const ICONS = ['block', 'bold', 'cells', 'line', 'dots'];
export const iconStyle = () => { const v = document.documentElement.dataset.icons; return ICONS.includes(v) ? v : 'block'; };   // (round 181: the OS's own films, stencil · slit lit · marker rough, are drawn on the handset's Home by src/articons.js; everywhere else they stand as block)
export const moves = (style = iconStyle()) => style === 'block' || style === 'cells' || style === 'dots';
const SMALL = DOTS.small.icons, BIG = DOTS.icons;

// a dotted line closed into a whole one: a cell is filled when it lies between two lit cells of a line one cell wide (to its left and
// right, or above and below) and nothing else touches it; two bars with a gap between them (an equals sign) stay two bars
const solids = new Map();
export function solid(rows) {
  const key = rows.join('|'); if (solids.has(key)) return solids.get(key);
  const n = rows.length, m = rows[0].length, on = (x, y) => y >= 0 && y < n && x >= 0 && x < m && rows[y][x] === '#', out = [];
  for (let y = 0; y < n; y++) { let line = ''; for (let x = 0; x < m; x++) { let lit = on(x, y);
    if (!lit) { const row = on(x - 1, y) && on(x + 1, y) && !on(x, y - 1) && !on(x, y + 1) && !on(x - 1, y - 1) && !on(x + 1, y - 1) && !on(x - 1, y + 1) && !on(x + 1, y + 1);
      const col = on(x, y - 1) && on(x, y + 1) && !on(x - 1, y) && !on(x + 1, y) && !on(x - 1, y - 1) && !on(x + 1, y - 1) && !on(x - 1, y + 1) && !on(x + 1, y + 1); lit = row || col; }
    line += lit ? '#' : '.'; } out.push(line); }
  solids.set(key, out); return out;
}
// a hollow copy of a bitmap, k times as fine: of every shape only the cells on its edge
const hollowed = new Map();
export function hollow(rows, k = 3) {
  const key = k + rows.join('|'); if (hollowed.has(key)) return hollowed.get(key);
  const n = rows.length, m = rows[0].length, lit = (x, y) => y >= 0 && y < n * k && x >= 0 && x < m * k && rows[Math.floor(y / k)][Math.floor(x / k)] === '#', out = [];
  for (let y = 0; y < n * k; y++) { let line = ''; for (let x = 0; x < m * k; x++) line += lit(x, y) && !(lit(x - 1, y) && lit(x + 1, y) && lit(x, y - 1) && lit(x, y + 1) && lit(x - 1, y - 1) && lit(x + 1, y - 1) && lit(x - 1, y + 1) && lit(x + 1, y + 1)) ? '#' : '.'; out.push(line); }
  hollowed.set(key, out); return out;
}
// any bitmap (the handset's own glyphs too) made ready for a style
export function styled(rows, style = iconStyle()) { return !rows ? null : style === 'line' ? hollow(rows, rows.length > 12 ? 2 : 3) : style === 'block' ? solid(rows) : rows; }
// the still picture of a name in a style: rows of '#' and '.'
export function still(name, style = iconStyle()) {
  const small = SMALL[name], big = BIG[name] ? BIG[name].frames[0] : null;
  if (style === 'cells' || style === 'dots') return big || small || null;
  if (style === 'block') return big ? solid(big) : small || null;
  const rows = small || big; if (!rows) return null;
  return style === 'line' ? hollow(rows, rows.length > 12 ? 2 : 3) : rows;
}
export const frames = (name) => (BIG[name] ? BIG[name].frames : null), fps = (name) => (BIG[name] ? BIG[name].fps : 10);
// frame i of a name in a style (a style that stands still gives its still picture for every i)
export function frame(name, i, style = iconStyle()) { const f = frames(name); if (!f || !moves(style)) return still(name, style); const rows = f[((i % f.length) + f.length) % f.length]; return style === 'block' ? solid(rows) : rows; }

// rows drawn into a square of `size` at (x, y), in the context's fill style
export function drawRows(c, rows, x, y, size, style = iconStyle()) {
  if (!rows) return; const n = rows.length, p = size / n;
  if (style === 'dots') { const r = p * DOTS.dot.round.radius; c.beginPath(); for (let j = 0; j < n; j++) for (let i = 0; i < rows[j].length; i++) if (rows[j][i] === '#') { c.moveTo(x + (i + 0.5) * p + r, y + (j + 0.5) * p); c.arc(x + (i + 0.5) * p, y + (j + 0.5) * p, r, 0, 6.2832); } c.fill(); return; }
  const gap = style === 'cells' ? Math.max(0.5, p * 0.14) : 0, e = (v) => Math.round(v);
  c.beginPath();
  for (let j = 0; j < n; j++) { const row = rows[j]; for (let i = 0; i < row.length; i++) { if (row[i] !== '#') continue; let k = i; if (!gap) while (k + 1 < row.length && row[k + 1] === '#') k++;   // a run of cells is one rectangle, so no seam shows in it
    const x0 = e(x + i * p + gap / 2), x1 = e(x + (k + 1) * p - gap / 2), y0 = e(y + j * p + gap / 2), y1 = e(y + (j + 1) * p - gap / 2); c.rect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)); i = k; } }
  c.fill();
}
// a name drawn whole: the still picture of the style
export function drawIcon(c, name, x, y, size, style = iconStyle()) { drawRows(c, still(name, style), x, y, size, style); }
