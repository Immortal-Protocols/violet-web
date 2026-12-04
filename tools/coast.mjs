// The coastlines of the globe in the "source" section, drawn in line: node tools/coast.mjs [step] → src/coast.json
// There is no coastline file. src/land.json is a land mask: a point for each piece of land on rows 2° apart, the points
// of a row 2° / cos(latitude) apart ([lat, lon, …] in tenths of a degree). This rebuilds the mask as a field on an
// even grid, traces where it crosses one half (marching squares, round the whole cylinder so nothing breaks at 180°),
// joins the pieces into rings, rounds them (Chaikin, twice, on the ball itself) and writes rings of [lon, lat] in
// tenths of a degree. The result is rough and blobby, as a hand would draw it from memory.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const LAND = JSON.parse(await readFile(resolve(root, 'land.json'), 'utf8'));
const STEP = +(process.argv[2] || 1), RAD = Math.PI / 180;

// the rows of the mask: row r is latitude -90 + 2r; south of the data all is land (Antarctica), north of it all is sea
// (tools/landdots.py made them: every other row is set half a step along)
const rows = [], OFF = (r) => (r % 2 ? 0.5 : 0); for (let la = -90; la <= 90; la += 2) { const n = Math.max(1, Math.round(180 * Math.cos(la * RAD))); rows.push(new Uint8Array(n).fill(la < -84 ? 1 : 0)); }
for (let i = 0; i < LAND.length; i += 2) { const la = LAND[i] / 10, lo = LAND[i + 1] / 10, r = Math.round((la + 90) / 2), row = rows[r], n = row.length; row[((Math.round((lo + 180) / (360 / n) - OFF(r)) % n) + n) % n] = 1; }
// the field at any place: between the two points of a row, and between the two rows
const inRow = (row, lo, off) => { const n = row.length, x = (lo + 180) / (360 / n) - off, i = Math.floor(x), f = x - i; return row[((i % n) + n) % n] * (1 - f) + row[(((i + 1) % n) + n) % n] * f; };
const field = (la, lo) => { const y = (la + 90) / 2, j = Math.min(rows.length - 2, Math.floor(y)), f = y - j; return inRow(rows[j], lo, OFF(j)) * (1 - f) + inRow(rows[j + 1], lo, OFF(j + 1)) * f; };

const NX = Math.round(360 / STEP), NY = Math.round(180 / STEP) + 1, G = new Float32Array(NX * NY);
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) G[j * NX + i] = field(-90 + j * STEP, -180 + i * STEP);
// soften it a little, so that single points become round islands and not diamonds
const B = new Float32Array(G.length);
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let s = 0, w = 0; for (let dj = -1; dj <= 1; dj++) { const jj = j + dj; if (jj < 0 || jj >= NY) continue; for (let di = -1; di <= 1; di++) { const k = (dj ? 1 : 2) * (di ? 1 : 2); s += k * G[jj * NX + ((i + di + NX) % NX)]; w += k; } } B[j * NX + i] = s / w; }
const at = (j, i) => B[j * NX + (i % NX)] - 0.5;

// marching squares: the crossing on each edge of the grid has a name, so the pieces join exactly
const P = new Map(), segs = [];
const cross = (j0, i0, j1, i1) => { const key = `${j0},${i0 % NX},${j1},${i1 % NX}`; if (!P.has(key)) { const a = at(j0, i0), b = at(j1, i1), t = a / (a - b); P.set(key, [-180 + (i0 + (i1 - i0) * t) * STEP, -90 + (j0 + (j1 - j0) * t) * STEP]); } return key; };
for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX; i++) {
  const a = at(j, i) > 0, b = at(j, i + 1) > 0, c = at(j + 1, i + 1) > 0, d = at(j + 1, i) > 0, n = a + b + c + d; if (n === 0 || n === 4) continue;
  const S = () => cross(j, i, j, i + 1), E = () => cross(j, i + 1, j + 1, i + 1), N = () => cross(j + 1, i, j + 1, i + 1), W = () => cross(j, i, j + 1, i);
  const code = a | (b << 1) | (c << 2) | (d << 3), mid = (at(j, i) + at(j, i + 1) + at(j + 1, i + 1) + at(j + 1, i)) / 4 > 0;
  switch (code) {
    case 1: case 14: segs.push([W(), S()]); break; case 2: case 13: segs.push([S(), E()]); break; case 4: case 11: segs.push([E(), N()]); break; case 8: case 7: segs.push([N(), W()]); break;
    case 3: case 12: segs.push([W(), E()]); break; case 6: case 9: segs.push([S(), N()]); break;
    case 5: if (mid) segs.push([W(), N()], [S(), E()]); else segs.push([W(), S()], [E(), N()]); break;
    case 10: if (mid) segs.push([W(), S()], [E(), N()]); else segs.push([W(), N()], [S(), E()]); break;
  }
}
// join the pieces into rings
const by = new Map(); segs.forEach((s, k) => s.forEach((p) => { if (!by.has(p)) by.set(p, []); by.get(p).push(k); }));
const used = new Uint8Array(segs.length), rings = [];
for (let k = 0; k < segs.length; k++) { if (used[k]) continue; used[k] = 1; const ring = [segs[k][0]]; let cur = segs[k][1];
  while (cur !== ring[0]) { ring.push(cur); const next = by.get(cur).find((q) => !used[q]); if (next == null) break; used[next] = 1; cur = segs[next][0] === cur ? segs[next][1] : segs[next][0]; }
  rings.push(ring.map((p) => P.get(p))); }

// round them on the ball (so nothing happens at 180° or at the poles), then thin out what is closer than it can be seen
const unit = ([lo, la]) => { const k = Math.cos(la * RAD); return [k * Math.sin(lo * RAD), Math.sin(la * RAD), k * Math.cos(lo * RAD)]; };
const norm = (v) => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
const chaikin = (r) => { const o = []; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; o.push(norm([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25, a[2] * 0.75 + b[2] * 0.25]), norm([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75, a[2] * 0.25 + b[2] * 0.75])); } return o; };
const MIN = Math.cos(0.3 * RAD); // points nearer than 0.3° to the one before are left out
const out = [];
for (const ring of rings) { if (ring.length < 4) continue; let r = chaikin(chaikin(ring.map(unit)));
  const thin = [r[0]]; for (let i = 1; i < r.length; i++) { const a = thin[thin.length - 1], b = r[i]; if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < MIN) thin.push(b); }
  if (thin.length < 6) continue;
  out.push(thin.map(([x, y, z]) => [Math.round(Math.atan2(x, z) / RAD * 10), Math.round(Math.asin(y) / RAD * 10)])); }
out.sort((a, b) => b.length - a.length);
const text = '[\n' + out.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n';
await writeFile(resolve(root, 'coast.json'), text);
console.log(`${out.length} rings, ${out.reduce((s, r) => s + r.length, 0)} points, ${(text.length / 1024).toFixed(0)} KiB`);
