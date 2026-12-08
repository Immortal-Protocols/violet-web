// Dot icons: the animated application icons of the system, and its dot-matrix numerals.
//
// A dot icon is a small film on a 16 × 16 grid of dots. Each frame is 16 rows of 16 characters,
// '#' for a lit dot and '.' for none. Frame 0 is the rest pose: what the icon shows when nothing moves.
// The frames are plain bitmaps, so any renderer that can draw a filled circle can show them.
//
//   dotIcons.compass = { fps: 12, frames: [[ '................', … 16 rows ], …] }
//
// Rules (docs/iconography.md › Dot icons):
//   · 16 × 16 dots; the outer row and column stay empty except for round figures that need the full width
//   · one figure, drawn in dots only: no outlines of other weight, no grey dots
//   · 8 to 24 frames at 8–12 frames per second; the last frame leads back into frame 0
//   · the movement shows what the application does (a needle settling, faders moving, a level changing)
//   · an icon plays once when it appears and once when it is pressed; it loops only while its application is doing something
const N = 16;
const blank = () => Array.from({ length: N }, () => new Array(N).fill(false));
const put = (g, x, y) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = true; };
const rows = (g) => g.map((r) => r.map((v) => (v ? '#' : '.')).join(''));
const line = (g, x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1; for (let i = 0; i <= n; i++) put(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); };
const rect = (g, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j); };
const each = (fn) => { const g = blank(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fn(x, y, Math.hypot(x - 7.5, y - 7.5))) g[y][x] = true; return g; };
const film = (count, draw) => Array.from({ length: count }, (_, f) => rows(draw(f)));

// music — a loudspeaker grille. The cone thumps (the disc draws in and springs back) and a ring of silence
// runs out through the holes after it, then a fainter second one.
const music = film(16, (f) => {
  const r = [7.7, 6.9, 6.0, 5.6, 6.4, 7.4, 7.9, 7.7, 7.7, 7.7, 7.7, 7.7, 7.7, 7.7, 7.7, 7.7][f], ring = f >= 4 ? (f - 4) * 0.95 : -9, echo = f >= 9 ? (f - 9) * 1.1 : -9;
  return each((x, y, d) => d <= r && !(Math.abs(d - ring) < 0.62) && !(Math.abs(d - echo) < 0.36));
});

// calculator — the four operations; each one is shown alone in turn
const ops = [
  (g) => { line(g, 2, 4, 6, 4); line(g, 4, 2, 4, 6); },
  (g) => { line(g, 9, 4, 13, 4); },
  (g) => { line(g, 2, 9, 6, 13); line(g, 6, 9, 2, 13); },
  (g) => { line(g, 9, 10, 13, 10); line(g, 9, 12, 13, 12); },
];
const calculator = film(10, (f) => { const g = blank(); const only = f === 0 || f === 9 ? -1 : Math.floor((f - 1) / 2); ops.forEach((o, i) => { if (only < 0 || only === i) o(g); }); return g; });

// compass — a ring, and inside it a needle that never reaches the ring: a slim rhombus, its north half solid,
// its south half only an edge, as a real needle is painted on one end. It leans to either side and settles.
const compass = film(11, (f) => {
  const a = ((40 + [0, 7, 13, 16, 12, 5, -3, -7, -5, -2, 0][f]) * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
  return each((x, y, d) => {
    if (Math.abs(d - 7.2) < 0.55) return true;
    const dx = x - 7.5, dy = y - 7.5, u = dx * s - dy * c, v = dx * c + dy * s, w = 1.55 * (1 - Math.abs(u) / 5); // u along the needle (north positive), v across it
    if (Math.abs(u) > 4.6 || Math.abs(v) > w + 0.05) return false;
    return u > -0.35 || Math.abs(v) > w - 0.85; // south of the pivot only the edge is drawn
  });
});

// settings — two faders whose knobs move against each other
const settings = film(16, (f) => {
  const g = blank(), t = (f / 16) * Math.PI * 2, k1 = Math.round(4 + 3 * (1 - Math.cos(t))), k2 = Math.round(10 - 3 * (1 - Math.cos(t)));
  line(g, 4, 1, 4, 14); line(g, 11, 1, 11, 14);
  rect(g, 2, k1 - 1, 5, 3); rect(g, 9, k2 - 1, 5, 3);
  return g;
});

// recorder — a level meter. A voice passes through it: a swell that travels from the first bar to the last,
// each bar rising as it comes and sinking after it, and a smaller one behind it.
const rest = [2, 6, 10, 14, 8, 4, 6];
const recorder = film(20, (f) => {
  const g = blank(), c = -2.5 + (f / 19) * 12, c2 = c - 5;
  rest.forEach((h0, i) => { const h = f === 0 ? h0 : 2 + 12 * Math.exp(-((i - c) ** 2) / 3.4) + 6 * Math.exp(-((i - c2) ** 2) / 2.4), even = Math.max(2, Math.min(14, Math.round(h / 2) * 2)); rect(g, 1 + i * 2, 8 - even / 2, 1, even); });
  return g;
});

// a few still figures, so new applications have something to start from
const still = (draw) => [rows(draw())];
// clock — the long hand goes round once
const clock = film(13, (f) => { const g = each((x, y, d) => Math.abs(d - 7.2) < 0.55), a = ((f % 12) / 12) * Math.PI * 2; line(g, 7.5, 7.5, 7.5 + Math.sin(a) * 4.6, 7.5 - Math.cos(a) * 4.6); line(g, 7.5, 7.5, 10.4, 9.2); return g; });
// store — an arrow drops into a tray, with weight: it draws back, falls faster than it rose, the tray gives
// under it and throws it up a little, and it comes to rest. One dot wide throughout.
const store = film(15, (f) => { const g = blank(), o = [0, -1, -2, -3, -3, -1, 1, 3, 3, 2, 1, 1, 2, 1, 0][f], give = f === 7 || f === 8 ? 1 : 0;
  line(g, 8, 1 + o, 8, 9 + o); line(g, 5, 6 + o, 8, 9 + o); line(g, 11, 6 + o, 8, 9 + o);
  line(g, 3, 11, 3, 13); line(g, 13, 13, 13, 11); if (give) { line(g, 3, 13, 6, 13); line(g, 10, 13, 13, 13); line(g, 6, 14, 10, 14); } else line(g, 3, 13, 13, 13); // the tray sags in the middle as the arrow lands
  return g; });
// trail — a line of dots winds through the field toward the dot it will eat
const loop = []; for (let x = 2; x <= 13; x++) loop.push([x, 3]); for (let y = 4; y <= 7; y++) loop.push([13, y]); for (let x = 12; x >= 2; x--) loop.push([x, 7]); for (let y = 8; y <= 11; y++) loop.push([2, y]); for (let x = 3; x <= 9; x++) loop.push([x, 11]);
const trail = film(14, (f) => { const g = blank(), head = Math.min(loop.length - 1, 25 + f), tail = f === 0 ? 0 : Math.min(f, 12); rect(g, 12, 11, 2, 2); for (let i = tail; i <= head; i++) put(g, loop[i][0], loop[i][1]); return g; });
// notes — five pictures to choose from (Settings › Look). Each writes.
// page: a sheet with its corner turned down; three lines are written on it, one after the other
const notes = film(14, (f) => { const g = blank(), p = f === 0 ? 3 : Math.min(3, ((f - 1) / 10) * 3);
  line(g, 3, 1, 9, 1); line(g, 9, 1, 12, 4); line(g, 9, 1, 9, 4); line(g, 9, 4, 12, 4); line(g, 12, 4, 12, 14); line(g, 12, 14, 3, 14); line(g, 3, 14, 3, 1);
  [[7, 5], [9, 5], [11, 3]].forEach(([y, w], k) => { const n = Math.round(Math.max(0, Math.min(1, p - k)) * w); if (n > 0) line(g, 5, y, 5 + n, y); }); return g; });
// what a picture writes: a line along the foot that grows behind the point, and fades from its beginning on the way back
const written = (g, f, n, go, nibX, far) => { const from = f <= go ? 1 : 1 + Math.round(((f - go) / (n - go)) * (far - 1)), to = f <= go ? nibX : far; for (let x = from; x < to; x++) put(g, x, 15); };
const travel = (f, n, go) => { const k = f <= go ? f / go : 1 - (f - go) / (n - go); return k * k * (3 - 2 * k); };
// pencil: lying at 45°, its point on the paper, drawing a line
const notesPencil = film(18, (f) => { const g = blank(), go = 11, k = travel(f, 18, go), lift = f > go ? Math.sin(((f - go) / 7) * Math.PI) * 1.2 : 0;
  const T = [2 + k * 4, 14 - lift], d = [0.7071, -0.7071], n = [0.7071, 0.7071], at = (a, b) => [T[0] + d[0] * a + n[0] * b, T[1] + d[1] * a + n[1] * b];
  const A = at(3, 1.5), B = at(3, -1.5), C = at(13, 1.5), D = at(13, -1.5), E = at(11, 1.5), F = at(11, -1.5);
  line(g, ...A, ...C); line(g, ...B, ...D); line(g, ...C, ...D); line(g, ...E, ...F); line(g, ...A, ...T); line(g, ...B, ...T);
  written(g, f, 18, go, T[0], 6); return g; });
// nib: the nib of a pen, seen from above: its shoulders, its slit and the hole the slit ends in; it presses, and a stroke runs out to both sides
const NIB = ['................', '.....######.....', '.....#....#.....', '.....######.....', '....#......#....', '...#........#...', '...#...##...#...', '...#...##...#...', '....#..##..#....', '....#..##..#....', '.....#.##.#.....', '.....#.##.#.....', '......####......', '.......##.......'];
const notesNib = film(12, (f) => { const g = blank(), down = [0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0][f], w = [0, 0, 1, 2, 3, 4, 5, 5, 5, 3, 1, 0][f];
  NIB.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') put(g, x, y + down); })); for (let i = 0; i < w; i++) { put(g, 7 - i, 15); put(g, 8 + i, 15); } return g; });
// caret: lines of writing and the mark that shows where the next letter goes
const notesCaret = film(16, (f) => { const g = blank(), l2 = [6, 7, 8, 9, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11][f], l3 = f < 8 ? 0 : Math.min(6, f - 7), on = f < 6 || (f >= 8 && f < 13) || f % 2 === 0;
  line(g, 2, 3, 12, 3); line(g, 2, 8, 2 + l2 - 2, 8); if (l3) line(g, 2, 13, 2 + l3, 13);
  if (on) { const cx = l3 ? 4 + l3 : 2 + l2, cy = l3 ? 13 : 8; line(g, cx, cy - 2, cx, cy + 2); } return g; });
// quill: a feather as one solid shape, parted along its shaft, on a bare quill. It writes and sways.
const notesQuill = film(18, (f) => { const g = blank(), go = 11, k = travel(f, 18, go), lift = f > go ? Math.sin(((f - go) / 7) * Math.PI) * 1.3 : 0, sway = Math.sin((f / 18) * Math.PI * 4) * 0.5;
  const nib = [1 + k * 4, 14 - lift], base = [nib[0] + 3, nib[1] - 3.6], tip = [nib[0] + 10 + sway, nib[1] - 13.4], ax = tip[0] - base[0], ay = tip[1] - base[1], len = Math.hypot(ax, ay);
  line(g, nib[0], nib[1], base[0], base[1]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const px = x - base[0], py = y - base[1], u = (px * ax + py * ay) / (len * len), v = (px * -ay + py * ax) / len; if (u < 0 || u > 1) continue;
    const w = 3.1 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) ** 0.75; if (Math.abs(v) <= w && Math.abs(v) > 0.42 && !(v < 0 && u > 0.4 && u < 0.5)) g[y][x] = true; }
  written(g, f, 18, go, nib[0], 5); return g; });
const globe = still(() => { const g = each((x, y, d) => Math.abs(d - 7.2) < 0.55); line(g, 1, 7.5, 14, 7.5); line(g, 7.5, 1, 7.5, 14); line(g, 3, 4, 12, 4); line(g, 3, 11, 12, 11); return g; });
const files = still(() => { const g = blank(); line(g, 2, 4, 6, 4); line(g, 6, 4, 8, 6); line(g, 8, 6, 13, 6); line(g, 13, 6, 13, 12); line(g, 13, 12, 2, 12); line(g, 2, 12, 2, 4); return g; });

// browser — the world: a globe turning. Its meridians travel across the face and are narrower toward the rim,
// which is all that is needed to see a ball.
const browser = film(8, (f) => {
  const g = each((x, y, d) => Math.abs(d - 7.2) < 0.55), R = 6.7, phase = (30 + f * 7.5) % 60;
  for (const y of [5, 10]) { const w = Math.sqrt(R * R - (y - 7.5) ** 2); line(g, 7.5 - w, y, 7.5 + w, y); }
  for (let k = 0; k < 3; k++) { const deg = -90 + phase + k * 60; if (Math.abs(deg) > 74) continue; const lon = (deg * Math.PI) / 180; for (let y = 1; y <= 14; y++) { const w = Math.sqrt(Math.max(0, R * R - (y - 7.5) ** 2)); put(g, 7.5 + w * Math.sin(lon), y); } }
  return g;
});
// open — an arrow leaves its frame: this can be opened
const openIcon = film(9, (f) => { const g = blank(), o = [0, 0, 1, 2, 3, 2, 1, 0, 0][f]; line(g, 7, 4, 3, 4); line(g, 3, 4, 3, 12); line(g, 3, 12, 11, 12); line(g, 11, 12, 11, 8); line(g, 6, 9, 9 + o, 6 - o); line(g, 9 + o, 6 - o, 6 + o, 6 - o); line(g, 9 + o, 6 - o, 9 + o, 9 - o); return g; });
// weather — the sun: a disc, and eight straight rays that grow by a dot at their outer end and shrink back
const weather = film(9, (f) => { const g = blank(), k = [2, 2, 3, 3, 4, 4, 3, 3, 2][f]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x - 8, y - 8) <= 2.3) g[y][x] = true;
  for (let i = 0; i < k; i++) { put(g, 8, 4 - i); put(g, 8, 12 + i); put(g, 4 - i, 8); put(g, 12 + i, 8); if (i < 3) { put(g, 11 + i, 5 - i); put(g, 5 - i, 5 - i); put(g, 11 + i, 11 + i); put(g, 5 - i, 11 + i); } } return g; });
// camera — a lens, and nothing around it. What makes it a lens and not a ring: the glass is a full disc; in it
// the iris is a six-sided opening, as blades make it, and it turns a little as it closes down and opens; a
// point of light is caught on the glass, up and to the left.
const camera = film(12, (f) => {
  const open = [2.6, 3.3, 4.1, 4.5, 4.1, 3.3, 2.6, 1.9, 1.3, 1.3, 1.9, 2.6][f], turn = (f / 12) * (Math.PI / 3);
  return each((x, y, d) => {
    if (d > 7.3) return false;
    const dx = x - 7.5, dy = y - 7.5; let far = 0; for (let k = 0; k < 3; k++) { const a = turn + (k * Math.PI) / 3; far = Math.max(far, Math.abs(dx * Math.cos(a) + dy * Math.sin(a))); }
    if (far <= open) return false; // through the iris
    return !(Math.hypot(x - 4.2, y - 4.2) < 1.1); // the light on the glass
  });
});
// messages — a speech bubble in one line of dots, its tail at the lower left; three points are typed into it
const messages = film(9, (f) => { const g = blank(), n = [0, 1, 1, 2, 2, 3, 3, 3, 0][f];
  line(g, 2, 3, 14, 3); line(g, 2, 3, 2, 10); line(g, 14, 3, 14, 10); line(g, 2, 10, 3, 10); line(g, 6, 10, 14, 10); // the gap in the foot is where the tail leaves
  line(g, 3, 11, 5, 11); line(g, 3, 12, 4, 12); put(g, 3, 13);
  for (let k = 0; k < n; k++) put(g, 5 + k * 3, 7); return g; });
// calendar — a leaf with its head; one day moves along the week
const calendar = film(9, (f) => { const g = blank(); line(g, 2, 3, 13, 3); line(g, 13, 3, 13, 13); line(g, 13, 13, 2, 13); line(g, 2, 13, 2, 3); line(g, 2, 4, 13, 4); put(g, 5 + [0, 0, 2, 2, 4, 4, 6, 6, 0][f], 9.5); return g; });
// maps — a pin: a round head with its eye, and a point. It hops and lands.
// maps — a folded map, three leaves; a place on it is marked, leaf after leaf
const maps = film(8, (f) => { const g = blank(), at = [1, 0, 0, 1, 1, 2, 2, 1][f];
  for (const [x, top] of [[2, 5], [6, 3], [10, 5], [14, 3]]) line(g, x, top, x, top + 8);
  for (const [x0, y0, x1, y1] of [[2, 5, 6, 3], [6, 3, 10, 5], [10, 5, 14, 3], [2, 13, 6, 11], [6, 11, 10, 13], [10, 13, 14, 11]]) line(g, x0, y0, x1, y1);
  rect(g, 3 + at * 4, at === 1 ? 6 : 8, 2, 2); return g; });
// chess — a pawn; it steps to the next square and back
const chess = film(7, (f) => { const g = blank(), o = [0, 1, 2, 3, 2, 1, 0][f]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x - 7.5 - o, y - 3.5) <= 2.6) g[y][x] = true;
  rect(g, 6 + o, 7, 4, 1); rect(g, 7 + o, 8, 2, 2); rect(g, 6 + o, 10, 4, 1); rect(g, 5 + o, 11, 6, 2); rect(g, 3 + o, 13, 10, 2); return g; });
// health — a lifter, drawn in single dots and moving through the whole lift: the bar on the shoulders, a dip,
// the drive, and the split with the bar locked out overhead (the rest pose). The figure is a skeleton of
// joints; every frame lies between two poses, so the limbs travel instead of jumping.
const POSE = { // head, shoulders, hips, knees (left, right), feet, hands, and the height of the bar
  floor: { head: [9.6, 7.4], sh: [8.8, 9.2], hip: [6.4, 11.6], kl: [7, 13.2], kr: [9.4, 13.2], fl: [6, 15], fr: [9, 15], hl: [5.2, 13], hr: [11.6, 13], bar: 13 },
  hang:  { head: [7.5, 3.6], sh: [7.5, 6], hip: [7.5, 10.2], kl: [6.6, 12.6], kr: [8.4, 12.6], fl: [6, 15], fr: [9, 15], hl: [4.6, 10], hr: [10.4, 10], bar: 10 },
  rack:  { head: [7.5, 3.4], sh: [7.5, 6], hip: [7.5, 10.2], kl: [6.6, 12.6], kr: [8.4, 12.6], fl: [6, 15], fr: [9, 15], hl: [4.4, 6], hr: [10.6, 6], bar: 6 },
  dip:   { head: [7.5, 4.5], sh: [7.5, 7], hip: [7.5, 11.2], kl: [5.2, 13.2], kr: [9.8, 13.2], fl: [6, 15], fr: [9, 15], hl: [4.4, 7], hr: [10.6, 7], bar: 7 },
  split: { head: [8, 5], sh: [8, 7.6], hip: [7.6, 11], kl: [4.8, 13], kr: [10.6, 12.6], fl: [2, 15], fr: [11, 15], hl: [4, 2.4], hr: [12, 2.4], bar: 2 },
  stand: { head: [7.5, 4.6], sh: [7.5, 7.2], hip: [7.5, 10.8], kl: [6.6, 13], kr: [8.4, 13], fl: [6, 15], fr: [9, 15], hl: [3.8, 2.4], hr: [11.2, 2.4], bar: 2 },
};
const between2 = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : [a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t]]));
const lifter = (p) => { const g = blank(), bar = Math.round(p.bar);
  line(g, 1, bar, 14, bar); for (const x of [1, 14]) line(g, x, Math.max(0, bar - 2), x, Math.min(15, bar + 2)); // the bar and its plates
  const sl = [p.sh[0] - 2, p.sh[1]], sr = [p.sh[0] + 2, p.sh[1]]; line(g, sl[0], sl[1], sr[0], sr[1]); // shoulders
  line(g, sl[0], sl[1], p.hl[0], bar + 0.6); line(g, sr[0], sr[1], p.hr[0], bar + 0.6); // arms, from the shoulders to the bar
  line(g, p.sh[0], p.sh[1], p.hip[0], p.hip[1]); // back
  line(g, p.hip[0], p.hip[1], p.kl[0], p.kl[1]); line(g, p.kl[0], p.kl[1], p.fl[0], p.fl[1]); line(g, p.hip[0], p.hip[1], p.kr[0], p.kr[1]); line(g, p.kr[0], p.kr[1], p.fr[0], p.fr[1]); // legs
  const hx = Math.round(p.head[0] - 0.5), hy = Math.round(p.head[1] - 0.5); rect(g, hx, hy, 2, 2); // the head
  return g; };
// the whole lift, from the floor: down with the bar (overhead, to the chest, to the hips, to the floor), a breath,
// then the pull, the turn under the bar, the dip and the drive up into the split. Slow where a lifter is slow.
const lift = [['split', 0], ['split', 'stand', 0.5], ['stand', 0], ['stand', 'rack', 0.5], ['rack', 0], ['rack', 'hang', 0.5], ['hang', 0], ['hang', 'floor', 0.5], ['floor', 0], ['floor', 0],
  ['floor', 'hang', 0.35], ['floor', 'hang', 0.8], ['hang', 'rack', 0.6], ['rack', 0], ['rack', 'dip', 0.7], ['dip', 0], ['dip', 'split', 0.4], ['dip', 'split', 0.8], ['split', 0], ['split', 0]];
const health = lift.map(([a, b, t]) => rows(lifter(typeof b === 'string' ? between2(POSE[a], POSE[b], t) : POSE[a])));
// build — what could be made: one form turns into the next without a seam, each a simple idea (a seed, a
// ring, four tiles, a single tile, a cross, a diamond), and the whole turns slowly as it changes. The forms are
// distance fields; between two of them the field is mixed, so the edge flows instead of jumping. The film closes
// on itself. Drawn "soft" (dots larger inside a form than at its edge) it looks grown rather than switched.
const build = (() => {
  const box = (x, y, w, h) => Math.max(Math.abs(x) - w, Math.abs(y) - h);
  const forms = [
    (x, y) => Math.hypot(x, y) - 2.2,                                                   // a seed
    (x, y) => Math.abs(Math.hypot(x, y) - 4.8) - 1.3,                                    // a ring
    (x, y) => Math.min(...[[-3, -3], [3, -3], [-3, 3], [3, 3]].map(([a, b]) => box(x - a, y - b, 2.1, 2.1))), // four tiles
    (x, y) => box(x, y, 5.6, 5.6) - 0.4,                                                 // one tile
    (x, y) => Math.min(box(x, y, 1.3, 6), box(x, y, 6, 1.3)),                            // a cross
    (x, y) => Math.abs(x) + Math.abs(y) - 6.6,                                           // a diamond
    (x, y) => Math.hypot(x, y) - 6.2,                                                   // a disc
  ];
  const frames = [], per = 7, total = forms.length * per;
  for (let f = 0; f < total; f++) {
    const i = Math.floor(f / per), t = (f % per) / per, e = t * t * (3 - 2 * t), a = forms[i], b = forms[(i + 1) % forms.length], turn = (f / total) * (Math.PI / 2), c = Math.cos(turn), sn = Math.sin(turn);
    frames.push(rows(each((x, y) => { const px = x - 7.5, py = y - 7.5, rx = px * c - py * sn, ry = px * sn + py * c; return a(rx, ry) * (1 - e) + b(rx, ry) * e < 0; })));
  }
  return { fps: 12, frames };
})();

// Icons (the editor for your own pictures): nine fields, five of them lit as a checker. The film sets them one after
// another, as if they were being drawn, and rests with all five.
const PIXELS = [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]];
const pixels = film(8, (f) => { const g = blank(); PIXELS.slice(0, f === 0 ? 5 : Math.min(5, f)).forEach(([cx, cy]) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g[1 + cy * 5 + y][1 + cx * 5 + x] = true; }); return g; });

export const dotIcons = {
  music: { fps: 13, frames: music }, calculator: { fps: 6, frames: calculator }, compass: { fps: 9, frames: compass }, settings: { fps: 10, frames: settings }, recorder: { fps: 14, frames: recorder },
  maps: { fps: 12, frames: maps }, store: { fps: 14, frames: store }, notes: { fps: 10, frames: notes },
  'notes-pencil': { fps: 11, frames: notesPencil }, 'notes-nib': { fps: 9, frames: notesNib }, 'notes-caret': { fps: 7, frames: notesCaret }, 'notes-quill': { fps: 11, frames: notesQuill }, open: { fps: 10, frames: openIcon }, build,
  chess: { fps: 7, frames: chess }, health: { fps: 10, frames: health },
  weather: { fps: 7, frames: weather }, browser: { fps: 9, frames: browser }, camera: { fps: 9, frames: camera }, messages: { fps: 6, frames: messages }, calendar: { fps: 5, frames: calendar },
  trail: { fps: 12, frames: trail }, clock: { fps: 8, frames: clock }, globe: { fps: 1, frames: globe }, files: { fps: 1, frames: files }, pixels: { fps: 9, frames: pixels },
};
// The same applications at their smallest: a 9 × 9 matrix, one still picture each. In a bar, a row or a search
// result an icon is 32 px high; sixteen dots across that are too fine to read, nine are not. So the small
// picture is not the large one made smaller but the same idea drawn again with fewer, larger dots.
const nine = (str) => str.split(' ');
export const dotIconsSmall = {
  pixels: nine('##....##. ##....##. ......... ...##.... ...##.... ......... ##....##. ##....##. .........'),
  music: nine('...###... .#######. .#######. ######### ######### ######### .#######. .#######. ...###...'),
  recorder: nine('......... ....#.... ....#.... ..#.#.#.. #.#.#.#.# ..#.#.#.. ....#.... ....#.... .........'),
  calculator: nine('......... .#....... ###...### .#....... ......... #.#...### .#....... #.#...### .........'),
  compass: nine('..#####.. .#.....#. #.......# #....#..# #...#...# #..#....# #.......# .#.....#. ..#####..'),
  settings: nine('......... ..##..... ######### ..##..... ......... .....##.. ######### .....##.. .........'),
  maps: nine('......... ...#....# .##.##.## #..#..#.# #..#..#.# #..#..#.# #..#..### #.##.##.. ##..#....'),
  store: nine('....#.... ....#.... ....#.... .#..#..#. ..#.#.#.. ...###... ....#.... ......... .#######.'),
  notes: nine('.#####... .#....#.. .#.....#. .#.###.#. .#.....#. .#.###.#. .#.....#. .#######. .........'),
  'notes-pencil': nine('......##. .....#..# ....#..#. ...#..#.. ..#..#... .#..#.... .###..... .##...... .........'),
  'notes-nib': nine('..#####.. ..#...#.. .#.....#. .#..#..#. .#..#..#. ..#.#.#.. ..#.#.#.. ...###... ....#....'),
  'notes-caret': nine('......... .#######. ......... ......#.. .####.#.. ......#.. ......... ......... .........'),
  'notes-quill': nine('.......## .....##.# ....#..#. ...#..#.. ...#.#... ...##.... ..#...... .#....... #........'),
  weather: nine('....#.... .#.....#. ...###... ..#####.. #.#####.# ..#####.. ...###... .#.....#. ....#....'),
  browser: nine('..#####.. .#.#.#.#. #.#...#.# #.#...#.# ######### #.#...#.# #.#...#.# .#.#.#.#. ..#####..'),
  camera: nine('..#####.. .#######. ##.###### ###...### ##.....## ###...### ######### .#######. ..#####..'),
  messages: nine('......... .#######. .#.....#. .#.....#. .#.....#. .##.####. ..##..... ..#...... .........'),
  calendar: nine('......... ######### ######### #.......# #.#.....# #.......# #.......# ######### .........'),
  open: nine('.....#### .......## ###...#.# #....#..# #...#.... #.......# #.......# #.......# #########'),
};
dotIconsSmall.chess = nine('......... ....#.... ...###... ...###... ....#.... ...###... ..#####.. .#######. .#######.');
dotIconsSmall.health = nine('#.......# ######### #.#...#.# ...#.#... ....#.... ....#.... ...#.#... ..#...#.. .#....#..');
dotIconsSmall.build = nine('....#.... ..#.#.#.. .#######. ..#####.. ######### ..#####.. .#######. ..#.#.#.. ....#....');

// Films at the smallest size. A small picture is a still (dotIconsSmall); the one that must move even there is
// build, because it only ever appears while something is being made: the same forms, drawn again on nine dots.
export const dotFilmsSmall = {
  build: (() => {
    const box = (x, y, w, h) => Math.max(Math.abs(x) - w, Math.abs(y) - h);
    const forms = [
      (x, y) => Math.hypot(x, y) - 1.3,                                                    // a seed
      (x, y) => Math.abs(Math.hypot(x, y) - 3.2) - 0.75,                                    // a ring
      (x, y) => Math.min(...[[-2, -2], [2, -2], [-2, 2], [2, 2]].map(([a, b]) => box(x - a, y - b, 1.1, 1.1))), // four tiles
      (x, y) => box(x, y, 3.2, 3.2) - 0.3,                                                  // one tile
      (x, y) => Math.min(box(x, y, 1.2, 3.6), box(x, y, 3.6, 1.2)),                         // a cross
      (x, y) => Math.abs(x) + Math.abs(y) - 3.9,                                            // a diamond
      (x, y) => Math.hypot(x, y) - 3.7,                                                    // a disc
    ];
    const frames = [], per = 7, total = forms.length * per;
    for (let f = 0; f < total; f++) {
      const i = Math.floor(f / per), t = (f % per) / per, e = t * t * (3 - 2 * t), a = forms[i], b = forms[(i + 1) % forms.length], turn = (f / total) * (Math.PI / 2), c = Math.cos(turn), sn = Math.sin(turn);
      const g = []; for (let y = 0; y < 9; y++) { let r = ''; for (let x = 0; x < 9; x++) { const px = x - 4, py = y - 4, rx = px * c - py * sn, ry = px * sn + py * c; r += a(rx, ry) * (1 - e) + b(rx, ry) * e < 0 ? '#' : '.'; } g.push(r); }
      frames.push(g);
    }
    return { fps: 12, frames };
  })(),
};

// How each icon's dots melt into lines when the system is set to "chosen": by what the picture shows.
// A grille is slots, a level meter slats, a barbell a bar; a ring, a globe, a feather and a sun stay dots.
export const dotJoinFor = {
  music: 'slots', recorder: 'slats', calculator: 'lines', settings: 'lines', maps: 'strokes', store: 'strokes', chess: 'slots', health: 'strokes',
  messages: 'strokes', calendar: 'strokes', notes: 'strokes', 'notes-caret': 'strokes', 'notes-pencil': 'strokes', open: 'strokes', files: 'strokes', clock: 'strokes', trail: 'lines',
};
export const dotIconNames = Object.keys(dotIcons);
export const DOT_GRID = N;

// ---------- dot numerals: 5 × 7, for timers and counters
const G = {
  0: '.###.#...##..###.#.###..##...#.###.', 1: '..#...##....#....#....#....#...###.', 2: '.###.#...#....#...#...#...#...#####', 3: '.###.#...#....#..##.....##...#.###.',
  4: '...#...##..#.#.#..#.#####...#....#.', 5: '######....####.....#....##...#.###.', 6: '..##..#...#....####.#...##...#.###.', 7: '#####....#...#...#...#....#....#...',
  8: '.###.#...##...#.###.#...##...#.###.', 9: '.###.#...##...#.####....#...#..##..',
  '-': '.........###.........', ':': '..#.#..', '.': '......#', ' ': '.......',
};
const WIDTH = { ':': 1, '.': 1, '-': 3, ' ': 1 };
/** Rows of a string set in dot numerals: { width, height: 7, rows: ['#..#…', …] }. Unknown characters are skipped. */
export function dotText(str) {
  const out = Array.from({ length: 7 }, () => '');
  for (const ch of String(str)) {
    const g = G[ch]; if (!g) continue;
    const w = WIDTH[ch] || 5;
    for (let r = 0; r < 7; r++) out[r] += (out[r] ? '.' : '') + (w === 1 ? g[r] : g.slice(r * w, r * w + w));
  }
  return { width: out[0].length, height: 7, rows: out };
}

/**
 * A picture drawn in dots, set on a grid twice as fine. Every dot becomes one pixel at (2x, 2y). Between two
 * dots that touch, one more pixel is lit: side by side, one above the other, or corner to corner where no dot
 * stands beside them. So a line of dots becomes a line one pixel wide and a diagonal stays a diagonal. A dot
 * deep inside a form (all eight round it lit) is not joined to anything: the inside of a large filled form is a
 * screen of single pixels inside its outline, as the holes of a loudspeaker grille; a small filled form (two or
 * three dots across) stays solid. Every frame of a film keeps its place. 16 × 16 becomes 31 × 31; the small
 * pictures, 9 × 9, become 17 × 17.
 */
const fine = new Map();
export function fineGrid(rows) {
  const key = rows.join('|'); if (fine.has(key)) return fine.get(key);
  const h = rows.length, w = rows[0].length, lit = (x, y) => x >= 0 && y >= 0 && x < w && y < h && rows[y][x] === '#';
  const deep = (x, y) => lit(x, y) && lit(x - 1, y - 1) && lit(x, y - 1) && lit(x + 1, y - 1) && lit(x - 1, y) && lit(x + 1, y) && lit(x - 1, y + 1) && lit(x, y + 1) && lit(x + 1, y + 1);
  const edge = (x, y) => lit(x, y) && !deep(x, y);
  const out = Array.from({ length: 2 * h - 1 }, () => Array(2 * w - 1).fill('.'));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!lit(x, y)) continue; out[2 * y][2 * x] = '#'; if (deep(x, y)) continue;
    const r = edge(x + 1, y), d = edge(x, y + 1);
    if (r) out[2 * y][2 * x + 1] = '#'; if (d) out[2 * y + 1][2 * x] = '#';
    if (edge(x + 1, y + 1) && r === d && lit(x + 1, y) === lit(x, y + 1)) out[2 * y + 1][2 * x + 1] = '#';   // a filled square, or a diagonal step down to the right
    if (edge(x - 1, y + 1) && !lit(x, y + 1) && !lit(x - 1, y)) out[2 * y + 1][2 * x - 1] = '#';             // a diagonal step down to the left
  }
  const res = out.map((r) => r.join('')); fine.set(key, res); return res;
}
