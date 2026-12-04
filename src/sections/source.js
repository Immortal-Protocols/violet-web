// The project: an operating system built by a crowd.
// The globe is a flat disc (the sea) with the land on it as flat shapes one step stronger, after the owner's reference
// (research/refs/round6/globe-pills.png); for the feel of a map sheet (maps.jpg) three fine contour lines run inside the
// coasts and a very faint graticule lies over it every 30°. The land is the project's own land mask (src/land.json, a
// point for every 2° of land): it is painted once into a picture of the whole Earth (longitude across, latitude down),
// smoothed, and a second, more smoothed copy gives the contour lines; a small shader then draws the ball from that
// picture, each frame, only while it is seen. It sways slowly, can be dragged, and eases back to the side where you are.
// On it lie small pills, as in the reference: a dot and a count. True ones only: one where each contributor's GitHub
// profile says they are (a known city), and one for you: an accent dot and "you". The quiet key "as it could look" adds
// about twenty example pills.
// The numbers (live from GitHub, kept for the visit, counting up once) stand in one sentence, each on a pill of its own.
// The three who have written the most stand in a container each, and a fourth, in the accent, asks: you?
// Layouts: a "statement" (the words centred, the sentence, one wide card with the half globe rising from its foot, the
// row of contributors), b "columns" (left the headline, the sentence and the contributors as a column; right a tall card
// with the whole globe), c "backdrop" (a very large half disc across the section, the headline and the sentence set
// over it, the contributors under it).
import './source.css';
import LAND from '../land.json';
import { SOURCE } from '../content.js';
import { $, $$, clamp, lerp, smooth, still, css, frame, seen, REPO } from '../kit.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2, GH = 'https://api.github.com', API = GH + '/repos/Immortal-Protocols/VioletOS';
const unit = (lat, lon) => { const k = Math.cos(lat * RAD); return [k * Math.sin(lon * RAD), Math.sin(lat * RAD), k * Math.cos(lon * RAD)]; };

// where you are, as near as the clock's zone says
const ZONES = { 'Europe/Berlin': [52.5, 13.4, 'Berlin'], 'Europe/London': [51.5, -0.1, 'London'], 'Europe/Paris': [48.9, 2.4, 'Paris'], 'Europe/Amsterdam': [52.4, 4.9, 'Amsterdam'], 'Europe/Brussels': [50.8, 4.4, 'Brussels'], 'Europe/Madrid': [40.4, -3.7, 'Madrid'], 'Europe/Rome': [41.9, 12.5, 'Rome'], 'Europe/Zurich': [47.4, 8.5, 'Zurich'], 'Europe/Vienna': [48.2, 16.4, 'Vienna'], 'Europe/Prague': [50.1, 14.4, 'Prague'], 'Europe/Budapest': [47.5, 19, 'Budapest'], 'Europe/Copenhagen': [55.7, 12.6, 'Copenhagen'], 'Europe/Oslo': [59.9, 10.8, 'Oslo'], 'Europe/Stockholm': [59.3, 18.1, 'Stockholm'], 'Europe/Helsinki': [60.2, 24.9, 'Helsinki'], 'Europe/Dublin': [53.3, -6.3, 'Dublin'], 'Europe/Lisbon': [38.7, -9.1, 'Lisbon'], 'Europe/Athens': [38, 23.7, 'Athens'], 'Europe/Warsaw': [52.2, 21, 'Warsaw'], 'Europe/Kyiv': [50.5, 30.5, 'Kyiv'], 'Europe/Kiev': [50.5, 30.5, 'Kyiv'], 'Europe/Istanbul': [41, 29, 'Istanbul'], 'Europe/Moscow': [55.8, 37.6, 'Moscow'],
  'America/New_York': [40.7, -74, 'New York'], 'America/Chicago': [41.9, -87.6, 'Chicago'], 'America/Denver': [39.7, -105, 'Denver'], 'America/Phoenix': [33.4, -112.1, 'Phoenix'], 'America/Los_Angeles': [34.1, -118.2, 'Los Angeles'], 'America/Anchorage': [61.2, -149.9, 'Anchorage'], 'Pacific/Honolulu': [21.3, -157.9, 'Honolulu'], 'America/Toronto': [43.7, -79.4, 'Toronto'], 'America/Vancouver': [49.3, -123.1, 'Vancouver'], 'America/Mexico_City': [19.4, -99.1, 'Mexico City'], 'America/Sao_Paulo': [-23.6, -46.6, 'São Paulo'], 'America/Bogota': [4.7, -74.1, 'Bogotá'], 'America/Lima': [-12, -77, 'Lima'], 'America/Santiago': [-33.4, -70.7, 'Santiago'], 'America/Argentina/Buenos_Aires': [-34.6, -58.4, 'Buenos Aires'],
  'Asia/Tokyo': [35.7, 139.7, 'Tokyo'], 'Asia/Seoul': [37.6, 127, 'Seoul'], 'Asia/Shanghai': [31.2, 121.5, 'Shanghai'], 'Asia/Hong_Kong': [22.3, 114.2, 'Hong Kong'], 'Asia/Taipei': [25, 121.6, 'Taipei'], 'Asia/Singapore': [1.4, 103.8, 'Singapore'], 'Asia/Kolkata': [19.1, 72.9, 'Mumbai'], 'Asia/Calcutta': [19.1, 72.9, 'Mumbai'], 'Asia/Karachi': [24.9, 67, 'Karachi'], 'Asia/Dhaka': [23.8, 90.4, 'Dhaka'], 'Asia/Dubai': [25.2, 55.3, 'Dubai'], 'Asia/Riyadh': [24.7, 46.7, 'Riyadh'], 'Asia/Jerusalem': [32.1, 34.8, 'Tel Aviv'], 'Asia/Tehran': [35.7, 51.4, 'Tehran'], 'Asia/Jakarta': [-6.2, 106.8, 'Jakarta'], 'Asia/Bangkok': [13.8, 100.5, 'Bangkok'], 'Asia/Ho_Chi_Minh': [10.8, 106.7, 'Ho Chi Minh City'], 'Asia/Manila': [14.6, 121, 'Manila'],
  'Africa/Lagos': [6.5, 3.4, 'Lagos'], 'Africa/Cairo': [30, 31.2, 'Cairo'], 'Africa/Nairobi': [-1.3, 36.8, 'Nairobi'], 'Africa/Johannesburg': [-26.2, 28, 'Johannesburg'], 'Australia/Sydney': [-33.9, 151.2, 'Sydney'], 'Australia/Melbourne': [-37.8, 145, 'Melbourne'], 'Australia/Brisbane': [-27.5, 153, 'Brisbane'], 'Australia/Perth': [-31.9, 115.9, 'Perth'], 'Pacific/Auckland': [-36.8, 174.8, 'Auckland'] };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* no zone */ }
const HERE = ZONES[zone] || [28, -new Date().getTimezoneOffset() / 4, ''], YOU = unit(HERE[0], HERE[1]);
// how it could look when many build it: places and counts made up for the picture, shown only when asked for
// (a place without a count is a lone dot, as in the reference)
const EX = [[37.8, -122.4, '100+'], [40.7, -74, '50+'], [51.5, -0.1, '100+'], [52.5, 13.4, '25+'], [40.4, -3.7, '10+'], [59.3, 18.1, '4'], [41, 29, '9'], [6.5, 3.4, '3'], [-1.3, 36.8, ''], [19.1, 72.9, '25+'], [12.97, 77.6, '50+'], [1.4, 103.8, '10+'], [35.7, 139.7, '25+'], [37.6, 127, '10+'], [-33.9, 151.2, '6'], [-23.6, -46.6, '10+'], [19.4, -99.1, '4'], [43.7, -79.4, '25+'], [30, 31.2, '2'], [55.8, 37.6, ''], [31.2, 121.5, '10+'], [-34.6, -58.4, ''], [-26.2, 28, '4'], [64.1, -21.9, '']]
  .map(([a, b, n]) => ({ p: unit(a, b), n, ex: true })).filter((e) => e.p[0] * YOU[0] + e.p[1] * YOU[1] + e.p[2] * YOU[2] < 0.9986); // not the one where you are

// what stays as the layout is changed: how far the ball has been turned by hand, and whether the example pills show
const T = { a: 0, b: 0, va: 0, idle: 9, demo: false };
// how the ball has to be turned so that your place stands at (hx, hy) on it (the ball's radius is 1, up is +)
const home = (hx, hy, lo = -0.3, hi = 0.6) => { const cl = Math.cos(HERE[0] * RAD), at = Math.asin(clamp(hx / Math.max(cl, 0.2), -0.95, 0.95)), y = Math.sin(HERE[0] * RAD), z = cl * Math.cos(at), rho = Math.hypot(y, z) || 1;
  return { lon: at - HERE[1] * RAD, tilt: clamp(Math.atan2(y, z) - Math.asin(clamp(hy / rho, -1, 1)), lo, hi) }; };

// ── the numbers. What is counted is listed in content.js (SOURCE.live), with the numbers that stand until GitHub answers.
const live = Object.fromEntries(SOURCE.live.map(([k, n]) => [k, n])), fmt = (n) => Math.round(n).toLocaleString('en-US');
// the words beside a number, for one and for many
const WORDS = { contributors: ['person has', 'people have'], commits: ['commit', 'commits'], pulls: ['pull request', 'pull requests'], issues: ['thing is', 'things are'] };
// one question to GitHub, kept for the visit (ten minutes; an older answer is used again if the new one does not come).
// read(response, json) → the small thing that is kept. long: kept on the device for a week (where somebody lives).
// may: false = answer only from what is kept (when few questions are left for the hour, the numbers come first)
const get = (url, read, long = false, may = true) => { const k = 'violet-gh3:' + url.slice(GH.length); let old = null, box = null;
  try { box = long ? localStorage : sessionStorage; old = JSON.parse(box.getItem(k) || 'null'); if (old && Date.now() - old.t < (long ? 6048e5 : 6e5)) return Promise.resolve(old.d); } catch { /* no store */ }
  if (!may) return Promise.resolve(old ? old.d : null);
  return fetch(url, { headers: { Accept: 'application/vnd.github+json' } }).then((r) => (r.ok ? r.json().then((j) => read(r, j)) : null))
    .then((d) => { if (d == null) return old ? old.d : null; try { box.setItem(k, JSON.stringify({ t: Date.now(), d })); } catch { /* full */ } return d; }).catch(() => (old ? old.d : null)); };
// how many there are of something asked for one at a time: the number of the last page in the Link header; without it, 0 or 1
const pages = (r, j) => { const m = /[?&]page=(\d+)>;\s*rel="last"/.exec(r.headers.get('Link') || ''); return m ? +m[1] : Array.isArray(j) ? j.length : null; };
const num = (v) => (typeof v === 'number' && v >= 0 ? v : null);
// the people (programs that commit are left out), in GitHub's order: the one with the most commits first
const crowd = (r, j) => { const men = Array.isArray(j) ? j.filter((c) => c && c.login && c.type !== 'Bot') : []; return men.length ? { n: men.length, top: men.slice(0, 5).map((c) => [String(c.login), +c.contributions || 0]), left: +(r.headers.get('X-RateLimit-Remaining') || 0) } : null; };
let counts = null, places = null, men = null, people = [];
const askGitHub = () => (counts = counts || Promise.all([
  get(API, (r, j) => ({ issues: num(j.open_issues_count), stars: num(j.stargazers_count), forks: num(j.forks_count) })),
  get(API + '/contributors?per_page=100', crowd), get(API + '/pulls?state=all&per_page=1', pages), get(API + '/commits?per_page=1', pages),
]).then(([repo, c, pulls, commits]) => { men = c; const got = { ...(repo || {}), contributors: c && c.n, pulls, commits }; for (const k in live) if (num(got[k]) != null) live[k] = got[k]; }).catch(() => {}));
// where the contributors are: what each one's GitHub profile gives as a location, if it names a city of the list above
const plain = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const CITIES = Object.values(ZONES).map(([la, lo, n]) => [plain(n), la, lo]).concat([['san francisco', 37.8, -122.4], ['bay area', 37.8, -122.4], ['nyc', 40.7, -74], ['seattle', 47.6, -122.3], ['boston', 42.4, -71.1], ['austin', 30.3, -97.7], ['bangalore', 12.97, 77.6], ['bengaluru', 12.97, 77.6], ['delhi', 28.6, 77.2], ['beijing', 39.9, 116.4], ['munich', 48.1, 11.6], ['hamburg', 53.6, 10], ['barcelona', 41.4, 2.2], ['montreal', 45.5, -73.6]]);
const askPlaces = () => (places = places || (!men ? Promise.resolve() : Promise.all(men.top.map(([login]) => get(`${GH}/users/${encodeURIComponent(login)}`, (r, j) => ({ at: typeof j.location === 'string' ? j.location : '' }), true, men.left > 20)))
  .then((list) => { const by = new Map(); for (const d of list) { const s = plain(d && d.at), c = s && CITIES.find(([n]) => s.includes(n)); if (c) by.set(c[0], [c[1], c[2], (by.get(c[0]) || [0, 0, 0])[2] + 1]); }
    people = [...by.values()].map(([la, lo, n]) => ({ p: unit(la, lo), n: String(n) })); }).catch(() => {})));
// a number counts up once, when it first comes into view (600 ms, eased); an answer that comes later moves it on from
// where it stands. Each number's pill has the width of the number it will end on, so the sentence does not move.
function counter(root) {
  const list = $$('[data-n]', root).map((n) => ({ n, k: n.dataset.n, v: 0, to: still ? null : 0, seen: still, stop: null }));
  const words = () => { list.forEach((e) => { e.n.previousElementSibling.textContent = fmt(live[e.k]); }); $$('[data-w]', root).forEach((w) => { w.textContent = WORDS[w.dataset.w][live[w.dataset.w] === 1 ? 0 : 1]; }); };
  const show = (e) => { e.n.textContent = fmt(e.v); };
  const put = (e) => { const to = live[e.k]; if (!e.seen || e.to === to) return; e.to = to; if (e.stop) e.stop(); if (still) { e.v = to; return show(e); }
    const from = e.v, t0 = performance.now(); e.stop = frame(() => { const u = clamp((performance.now() - t0) / 600); e.v = u < 1 ? lerp(from, to, 1 - (1 - u) ** 3) : to; show(e); if (u >= 1) { e.stop(); e.stop = null; } }); };
  const io = new IntersectionObserver((es) => es.forEach((x) => { if (!x.isIntersecting) return; io.unobserve(x.target); const e = list.find((l) => l.n === x.target); e.seen = true; put(e); }), { threshold: 0.5 });
  list.forEach((e) => (still ? put(e) : io.observe(e.n)));
  return { set() { words(); list.forEach(put); }, stop() { io.disconnect(); list.forEach((e) => e.stop && e.stop()); } };
}

// ── the land as a picture of the whole Earth, 1024 × 512: red = the land, smoothed (the coast is where it crosses one
//    half, a little under it, so that thin land stays); green = the land smoothed much further (its levels are lines that run inside the coasts, parallel to them)
const TW = 1024, TH = 512;
// three passes of an even box: close to a Gaussian of the given width (in points of the picture at the equator).
// Along the parallels it widens toward the poles, so that it is even on the ball, and it goes round the whole cylinder.
function blur(src, sigma) {
  const rr = (Math.sqrt(4 * sigma * sigma + 1) - 1) / 2, a = Float32Array.from(src), b = new Float32Array(a.length), acc = new Float32Array(TW), rv = Math.max(1, Math.round(rr)), nv = 1 / (2 * rv + 1), row = (j) => clamp(j, 0, TH - 1) * TW;
  for (let pass = 0; pass < 3; pass++) {
    for (let j = 0; j < TH; j++) { const o = j * TW, rw = Math.min(TW / 4, rr / Math.max(0.1, Math.cos((90 - ((j + 0.5) * 180) / TH) * RAD))), r = Math.floor(rw), fr = rw - r, nrm = 1 / (2 * rw + 1); let s = 0;
      for (let d = -r; d <= r; d++) s += a[o + ((d + TW) % TW)];
      for (let x = 0; x < TW; x++) { const l = a[o + ((x - r - 1 + TW) % TW)], g = a[o + ((x + r + 1) % TW)]; b[o + x] = (s + fr * (l + g)) * nrm; s += g - a[o + ((x - r + TW) % TW)]; } }
    acc.fill(0); for (let d = -rv; d <= rv; d++) { const o = row(d); for (let x = 0; x < TW; x++) acc[x] += b[o + x]; }
    for (let j = 0; j < TH; j++) { const o = j * TW, add = row(j + rv + 1), sub = row(j - rv); for (let x = 0; x < TW; x++) { a[o + x] = acc[x] * nv; acc[x] += b[add + x] - b[sub + x]; } }
  }
  return a;
}
function landMap() {
  // the rows of the mask (tools/landdots.py made them): row r is latitude -90 + 2r, its points 2° / cos(latitude) apart,
  // every other row set half a step along; south of the data all is land (Antarctica), north of it all is sea
  const rows = []; for (let la = -90; la <= 90; la += 2) { const n = Math.max(1, Math.round(180 * Math.cos(la * RAD))); rows.push(new Uint8Array(n).fill(la < -84 ? 1 : 0)); }
  for (let i = 0; i < LAND.length; i += 2) { const r = Math.round((LAND[i] / 10 + 90) / 2), row = rows[r], n = row.length; row[((Math.round((LAND[i + 1] / 10 + 180) / (360 / n) - (r % 2 ? 0.5 : 0)) % n) + n) % n] = 1; }
  // the field at every point of the picture: between the two points of a row, and between the two rows
  const m = new Float32Array(TW * TH), inRow = (row, lo, off) => { const n = row.length, x = lo / (360 / n) - off, i = Math.floor(x), f = x - i; return row[((i % n) + n) % n] * (1 - f) + row[(((i + 1) % n) + n) % n] * f; };
  // (the rows at 66° and 68° north are faulty in the file: a run of land half round the Earth. They are left out, and
  // the field there is taken from the rows at 64° and 70°.)
  for (let j = 0; j < TH; j++) { const y = (180 - ((j + 0.5) * 180) / TH) / 2; let r = Math.min(rows.length - 2, Math.floor(y)), q = r + 1; if (r === 78 || r === 79) r = 77; if (q === 78 || q === 79) q = 80;
    const f = (y - r) / (q - r), A = rows[r], B = rows[q];
    for (let i = 0; i < TW; i++) { const lo = ((i + 0.5) * 360) / TW; m[j * TW + i] = inRow(A, lo, r % 2 ? 0.5 : 0) * (1 - f) + inRow(B, lo, q % 2 ? 0.5 : 0) * f; } }
  const soft = blur(m, 1.5), deep = blur(soft.map((v) => clamp((v - 0.47) * 6 + 0.5)), 5.6), px = new Uint8Array(TW * TH * 4);
  for (let i = 0; i < soft.length; i++) { px[i * 4] = Math.round(clamp(soft[i]) * 255); px[i * 4 + 1] = Math.round(clamp(deep[i]) * 255); px[i * 4 + 3] = 255; }
  return px;
}

// ── the ball, drawn by a small shader over one triangle. Every strength is a part of the ink, so it follows every look:
//    the sea 9 % (--soft-2), the land 14 %, the contour lines 20 %, the graticule 6 % more.
const FRAG = `#extension GL_OES_standard_derivatives : enable
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D map; uniform vec3 at; uniform vec4 turn; uniform vec3 ink; uniform float px;
const vec2 TS = vec2(${TW}.0, ${TH}.0);
vec4 cub(float v) { vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v, s = n * n * n; float x = s.x, y = s.y - 4.0 * s.x, z = s.z - 4.0 * s.y + 6.0 * s.x; return vec4(x, y, z, 6.0 - x - y - z) / 6.0; }
// the picture read smoothly (a cubic through sixteen points, in four readings), so that its levels are clean curves
vec4 land(vec2 uv) { vec2 t = uv * TS - 0.5, f = fract(t); t -= f; vec4 xc = cub(f.x), yc = cub(f.y), c = t.xxyy + vec2(-0.5, 1.5).xyxy, s = vec4(xc.xz + xc.yw, yc.xz + yc.yw), o = (c + vec4(xc.yw, yc.yw) / s) / TS.xxyy;
  float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
  return mix(mix(texture2D(map, o.yw), texture2D(map, o.xw), sx), mix(texture2D(map, o.yz), texture2D(map, o.xz), sx), sy); }
// a line of the width w (in points of the screen), d away from its middle
float hair(float d, float w) { return 1.0 - smoothstep(w * 0.5 - 0.5, w * 0.5 + 0.5, d); }
void main() {
  vec2 p = (gl_FragCoord.xy - at.xy) / at.z; float r = length(p), z = sqrt(max(0.0, 1.0 - r * r)), z1 = z * turn.w - p.y * turn.z;
  vec3 v = vec3(p.x * turn.y - z1 * turn.x, p.y * turn.w + z * turn.z, p.x * turn.x + z1 * turn.y);
  float lat = asin(clamp(v.y, -1.0, 1.0)), lon = atan(v.x, v.z), face = smoothstep(0.02, 0.32, z);
  vec4 m = land(vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.14159265));
  // the land: flat, with a soft edge
  float ld = smoothstep(-1.1, 1.1, (m.r - 0.47) / (max(length(vec2(dFdx(m.r), dFdy(m.r))), 1e-5) * px));
  // the graticule, every 30 degrees; gone where its lines would crowd (at the rim and at the poles)
  vec3 dx = dFdx(v), dy = dFdy(v); float c2 = max(1e-4, v.x * v.x + v.z * v.z), k = 6.0 / 3.14159265;
  float wl = length(vec2(v.z * dx.x - v.x * dx.z, v.z * dy.x - v.x * dy.z)) / c2 * k, wp = length(vec2(dx.y, dy.y)) / sqrt(c2) * k;
  float g = max(hair(abs(fract(lon * k - 0.5) - 0.5) / max(wl, 1e-6), px) * (1.0 - smoothstep(0.03, 0.12, wl)), hair(abs(fract(lat * k - 0.5) - 0.5) / max(wp, 1e-6), px) * (1.0 - smoothstep(0.03, 0.12, wp)) * step(abs(lat), 1.4));
  // three lines inside the coasts
  float fb = max(length(vec2(dFdx(m.g), dFdy(m.g))), 0.0012), c = max(max(hair(abs(m.g - 0.7196) / fb, px), hair(abs(m.g - 0.8608) / fb, px)), hair(abs(m.g - 0.9510) / fb, px));
  float a = mix(mix(0.09, 0.14, ld) + 0.06 * g * face, 0.2, c * ld * face) * clamp((1.0 - r) * at.z + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(ink * a, a);
}`;
// the one canvas of the globe, kept as the layout is changed (so there is one WebGL context, whatever is chosen)
const G = { cv: null, gl: null, u: null, ok: false, tried: false, Rc: 200, down: false };
function canvas() {
  if (G.cv) return G.cv; const cv = (G.cv = document.createElement('canvas')); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The Earth as a flat disc, the land a little stronger than the sea, turning slowly. Drag to turn it.');
  // while the finger is down the ball is the finger; let go, it runs on and dies out
  let lx = 0, ly = 0, lt = 0;
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; G.down = true; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; T.va = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* gone */ } });
  cv.addEventListener('pointermove', (e) => { if (!G.down) return; const dx = e.clientX - lx, dy = e.clientY - ly, dt = Math.max(4, e.timeStamp - lt) / 1000, a = dx / G.Rc; lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
    T.a += a; T.va = lerp(T.va, clamp(a / dt, -5, 5), 0.5); if (e.pointerType === 'mouse') T.b = clamp(T.b + dy / G.Rc, -0.9, 0.9); });
  const up = (e) => { if (!G.down) return; G.down = false; T.idle = 0; if (still || e.timeStamp - lt > 90) T.va = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G.ok = false; }); cv.addEventListener('webglcontextrestored', () => paint());
  return cv;
}
// the picture of the land and the shader, made once, shortly before the globe is first seen
function paint() {
  G.tried = true; G.ok = false; const gl = (G.gl = G.gl || G.cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, depth: false, stencil: false })); if (!gl || !gl.getExtension('OES_standard_derivatives')) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, (G.map = G.map || landMap()));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  G.u = Object.fromEntries(['at', 'turn', 'ink', 'px'].map((n) => [n, gl.getUniformLocation(pr, n)])); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); G.ok = true;
}
const ready = () => { if (!G.tried && G.cv) paint(); };
// a colour of the look as three parts of one
const tint = (s) => { const c = (tint.c = tint.c || document.createElement('canvas').getContext('2d', { willReadFrequently: true })); c.canvas.width = c.canvas.height = 1; c.fillStyle = '#888'; c.fillStyle = s; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255]; };

// ── the globe in its place. host: the card (or the stage) it fills; o.at(w, h) → [centre x, centre y, radius] in CSS
//    pixels; o.home: where on the ball your place stands when it is left alone; o.low: how far the ball may be tipped
//    back to bring your place up; o.clear() → a rectangle [left, top, right, bottom] in which no pill may lie (words).
function globe(host, el, o) {
  const cv = canvas(), layer = $('.source-pins', host), on = seen(host, '160px'), low = o.low || -0.3, H = home(o.home[0], o.home[1], low, 0.6); let ink = null, pin = [], disc = null, keep = null, kw = 0;
  host.prepend(cv);
  const stop = frame((t, dt) => {
    if (!host.isConnected) return stop(); if (!on()) return; ready(); const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    const [cx, cy, R] = o.at(w, h); G.Rc = R;
    // left alone for a while, it eases back to the side where you are (one soft spring, no bounce)
    if (!G.down) { T.idle += dt; const g = still ? 0 : smooth((T.idle - 1.4) / 2.6); T.va += (-1.3 * g * T.a - 2.3 * T.va) * dt; T.a += T.va * dt; T.b *= Math.exp(-1.1 * g * dt);
      if (T.a > Math.PI) T.a -= TAU; else if (T.a < -Math.PI) T.a += TAU; }
    const lon = H.lon + T.a + (still ? 0 : 0.3 * Math.sin((t * TAU) / 52)), tilt = clamp(H.tilt + T.b, low - 0.4, 1.1), sl = Math.sin(lon), cl = Math.cos(lon), st = Math.sin(tilt), ct = Math.cos(tilt);
    if (G.ok) { const gl = G.gl, d = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(4e6 / (w * h)))), W = Math.round(w * d), Hh = Math.round(h * d); if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
      if (!ink) ink = tint(css('--ink', el));
      gl.viewport(0, 0, W, Hh); gl.uniform3f(G.u.at, cx * d, Hh - cy * d, R * d); gl.uniform4f(G.u.turn, sl, cl, st, ct); gl.uniform3f(G.u.ink, ink[0], ink[1], ink[2]); gl.uniform1f(G.u.px, d); gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (G.tried) { if (!disc) { disc = document.createElement('i'); disc.className = 'source-disc'; host.prepend(disc); } disc.style.cssText = `left:${cx - R}px;top:${cy - R}px;width:${2 * R}px;height:${2 * R}px`; } // without WebGL: the plain disc
    // the pills: each lies where its place is on the ball now; on the far side, off the card and over the words it is gone
    if (o.clear && kw !== w) { kw = w; keep = o.clear(); }
    for (const e of pin) { if (e.k < 1 && (e.wait -= dt) <= 0) e.k = Math.min(1, e.k + dt * 5);
      const p = e.p, z1 = -p[0] * sl + p[2] * cl, X = cx + (p[0] * cl + p[2] * sl) * R, Y = cy - (p[1] * ct - z1 * st) * R; let a = clamp((p[1] * st + z1 * ct - 0.1) * 6) * e.k * e.k * (3 - 2 * e.k);
      if (X < -40 || Y < -16 || X > w + 16 || Y > h + 16) a = 0; else if (keep && a > 0) a *= clamp(Math.max(keep[0] - X - 40, X - keep[2] - 14, keep[1] - Y - 14, Y - keep[3] - 14) / 12 + 1);
      if (a < 0.01) { if (e.on) { e.on = false; e.el.style.opacity = 0; } continue; }
      e.on = true; e.el.style.opacity = a.toFixed(2); e.el.style.transform = `translate(${(X - e.o).toFixed(1)}px, ${(Y - e.o).toFixed(1)}px)`; }
  });
  const pins = () => { const list = [...(T.demo ? EX : []), ...people, { p: YOU, n: 'you', you: true }];
    layer.innerHTML = list.map((e) => `<span class="source-pin${e.you ? ' you' : e.n ? '' : ' lone'}">${e.n ? `<i></i>${e.n}` : ''}</span>`).join('');
    pin = list.map((e, i) => ({ p: e.p, el: layer.children[i], o: e.n ? 12 : 5, k: e.ex && !still ? 0 : 1, wait: i * 0.03, on: false })); };
  pins();
  return { stop, pins, look() { ink = null; } };
}

// ── the parts every layout is made of
const H2 = `<h2>${SOURCE.head}</h2>`, KEYS = '<div class="layouts" data-layouts="source"></div>', BODY = `<p class="body">${SOURCE.body}</p>`, PINS = '<div class="source-pins" aria-hidden="true"></div>';
// a number on its pill (under it, unseen, the number it ends on: that gives the pill its width), with its words
const part = (k) => `<span class="source-nw"><b class="source-n"><i>${fmt(live[k])}</i><span data-n="${k}">${still ? fmt(live[k]) : 0}</span></b> <span data-w="${k}">${WORDS[k][live[k] === 1 ? 0 : 1]}</span></span>`;
const sum = (cls = ' rise') => `<p class="source-sum${cls}">${part('contributors')} written it, in ${part('commits')} and ${part('pulls')}. ${part('issues')} open to build.</p>`;
const demo = () => `<button type="button" class="chip source-demo" aria-pressed="${T.demo}">as it could look</button>`;
const repo = (cls = 'key') => `<a class="${cls}" href="${REPO}" rel="noopener">open the repo on github</a>`;
// who has written the most: a container each (a round mark with the first letter, the name, the commits), then you
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const who = () => (!men || !men.top.length ? '' : men.top.slice(0, 3).map(([login, n]) => `<a class="cbox source-one" href="https://github.com/${encodeURIComponent(login)}" rel="noopener"><i class="source-mark" aria-hidden="true">${esc(login[0])}</i><b>${esc(login)}</b><span>${fmt(n)} ${n === 1 ? 'commit' : 'commits'}</span></a>`).join('')
  + `<a class="cbox source-one source-next" href="${REPO}" rel="noopener"><i class="source-mark" aria-hidden="true"></i><b>you?</b><span>be the next</span></a>`);
const WHO = '<div class="source-who rise" hidden></div>';

const build = {
  // statement: the words centred; the sentence with the numbers; one wide card with the half globe rising from its
  // foot, the pills on it and the key laid over its lower right; the contributors in a row
  a: () => `<div class="source-a"><header class="source-say rise">${H2}${BODY}${KEYS}</header>${sum()}
    <div class="media source-card source-globe rise">${PINS}${demo()}${repo('key source-key')}</div>${WHO}</div>`,
  // columns: left the headline, the text, the sentence and the contributors as a column; right a tall card, the globe whole
  b: () => `<div class="source-b"><div class="source-left"><header class="source-say rise">${H2}${BODY}${KEYS}</header>${sum()}${WHO}</div>
    <div class="media source-card source-globe rise">${PINS}${demo()}${repo('key source-key')}</div></div>`,
  // backdrop: a very large half disc across the section; the headline and the sentence over it; the contributors under it
  c: () => `<div class="source-c"><div class="source-stage source-globe rise">${PINS}<div class="source-over">${H2}${sum('')}${KEYS}</div>${demo()}${repo('key source-key')}</div>${WHO}</div>`,
};
// where the ball lies in its card (centre and radius from the card's width and height), and where on it you stand
const phone = () => matchMedia('(max-width: 560px)').matches;
const SET = {
  // the card is low and wide: the ball rises into it, large, and the card's foot cuts it just under its middle
  // (on a phone the card is tall and the ball stands whole in it, above the key)
  a: () => ({ at: (w, h) => (w > 1.6 * h ? [w / 2, 0.93 * h, 0.81 * h] : [w / 2, 0.09 * h + 0.44 * w, 0.44 * w]), home: phone() ? [-0.3, 0.3] : [-0.16, 0.5] }),
  // the ball whole, a little above the card's middle (the key lies at its foot)
  b: () => ({ at: (w, h) => [w / 2, 0.47 * h, Math.min(0.44 * w, 0.4 * h)], home: [-0.2, 0.36] }),
  // a half disc as wide as the section (on a phone as tall as its card, and cut at the sides): you stand in the part
  // above the words, and no pill lies over them
  c: (el) => ({ at: (w, h) => { const R = Math.max(w / 2, h); return [w / 2, R, R]; }, home: [0, 0.72], low: -0.75,
    clear: () => { const s = $('.source-stage', el).getBoundingClientRect(), r = $('.source-over', el).getBoundingClientRect(); return [r.left - s.left, r.top - s.top, r.right - s.left, r.bottom - s.top]; } }),
};

export default {
  id: 'source',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    let g = null, nums = null, near = false;
    const fill = () => { const w = $('.source-who', el), h = who(); if (w) { w.innerHTML = h; w.hidden = !h; } };
    const ask = () => askGitHub().then(() => { if (nums) nums.set(); fill(); return askPlaces(); }).then(() => g && g.pins());
    ctx.onLayout((v) => {
      if (g) g.stop(); if (nums) nums.stop(); if (!build[v]) v = 'a'; el.innerHTML = build[v]();
      g = globe($('.source-globe', el), el, SET[v](el));
      $('.source-demo', el).addEventListener('click', (e) => { T.demo = !T.demo; e.currentTarget.setAttribute('aria-pressed', T.demo); g.pins(); });
      nums = counter(el); fill(); if (near) ask();
    });
    // GitHub is asked, and the land painted, only when the section is about to be seen (GitHub's public API allows few
    // calls an hour; the painting takes a few hundredths of a second)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; io.disconnect(); ask(); (window.requestIdleCallback || setTimeout)(ready); } }, { rootMargin: '100% 0px' }); io.observe(el);
    ctx.onLook(() => { if (g) g.look(); });
  },
};
