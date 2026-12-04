// The project: an operating system built by a crowd.
// The head is the same in every layout: the headline, then four figures in one calm row (commits, pull requests, things
// open to build, contributors; live from GitHub, kept for the visit, counting up once), then the globe in its card, then
// the three who have written the most, and a fourth container, in the accent, that asks: you?
// "things open to build" is a link: it scrolls to the list in the next section (#build).
// The globe shows, by default, how it could look when many build it (made-up places and people, and a plain note says
// so); a quiet key switches to how it is today. The three under the globe lie on it too, as named survey marks.
// The globe is drawn in the manner of a survey sheet (the owner's references, research/refs/round13): the land as fine
// contour lines with heavier index contours, a grid, section lines in the accent with the degrees in their squares,
// summits marked × with their heights, the oceans in spaced leaning capitals. The land is the project's own land mask
// (src/land.json, a point for every 2° of land); the heights are generalised (see "the relief" below). All of it is
// painted once into a small picture of the whole Earth; a shader draws the ball from it, only while it is seen and only
// when something has changed. It turns by itself (once in 105 s; not for reduced motion) and can be dragged.
// Two choices, apart from each other. The layout (how the parts are composed):
//   a  the headline, the four figures in a soft box each, the half globe rising from the foot of a wide card
//   b  the figures inside the headline: one large sentence, each number in a soft box of its own; then the half globe
//   c  two columns: the headline and a 2 × 2 grid of figure boxes at the left, the whole globe in a tall card at the right
//   d  the whole globe in a large card, the figure boxes laid over its foot as a row of translucent boxes
//   e  b's sentence set on the globe's own card, at its head, the half globe rising from the card's foot; the keys under the card
// and the style of the globe (STYLES below; a small switch beside the layout keys; ?globe=…): survey, contours, relief,
// every dot. Any globe in any layout.
import './source.css';
import LAND from '../land.json';
import { SOURCE } from '../content.js';
import { $, $$, clamp, lerp, still, css, frame, seen, REPO } from '../kit.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2, GH = 'https://api.github.com', API = GH + '/repos/Immortal-Protocols/VioletOS';
const unit = (lat, lon) => { const k = Math.cos(lat * RAD); return [k * Math.sin(lon * RAD), Math.sin(lat * RAD), k * Math.cos(lon * RAD)]; };

// where you are, as near as the clock's zone says
const ZONES = { 'Europe/Berlin': [52.5, 13.4, 'Berlin'], 'Europe/London': [51.5, -0.1, 'London'], 'Europe/Paris': [48.9, 2.4, 'Paris'], 'Europe/Amsterdam': [52.4, 4.9, 'Amsterdam'], 'Europe/Brussels': [50.8, 4.4, 'Brussels'], 'Europe/Madrid': [40.4, -3.7, 'Madrid'], 'Europe/Rome': [41.9, 12.5, 'Rome'], 'Europe/Zurich': [47.4, 8.5, 'Zurich'], 'Europe/Vienna': [48.2, 16.4, 'Vienna'], 'Europe/Prague': [50.1, 14.4, 'Prague'], 'Europe/Budapest': [47.5, 19, 'Budapest'], 'Europe/Copenhagen': [55.7, 12.6, 'Copenhagen'], 'Europe/Oslo': [59.9, 10.8, 'Oslo'], 'Europe/Stockholm': [59.3, 18.1, 'Stockholm'], 'Europe/Helsinki': [60.2, 24.9, 'Helsinki'], 'Europe/Dublin': [53.3, -6.3, 'Dublin'], 'Europe/Lisbon': [38.7, -9.1, 'Lisbon'], 'Europe/Athens': [38, 23.7, 'Athens'], 'Europe/Warsaw': [52.2, 21, 'Warsaw'], 'Europe/Kyiv': [50.5, 30.5, 'Kyiv'], 'Europe/Kiev': [50.5, 30.5, 'Kyiv'], 'Europe/Istanbul': [41, 29, 'Istanbul'], 'Europe/Moscow': [55.8, 37.6, 'Moscow'],
  'America/New_York': [40.7, -74, 'New York'], 'America/Chicago': [41.9, -87.6, 'Chicago'], 'America/Denver': [39.7, -105, 'Denver'], 'America/Phoenix': [33.4, -112.1, 'Phoenix'], 'America/Los_Angeles': [34.1, -118.2, 'Los Angeles'], 'America/Anchorage': [61.2, -149.9, 'Anchorage'], 'Pacific/Honolulu': [21.3, -157.9, 'Honolulu'], 'America/Toronto': [43.7, -79.4, 'Toronto'], 'America/Vancouver': [49.3, -123.1, 'Vancouver'], 'America/Mexico_City': [19.4, -99.1, 'Mexico City'], 'America/Sao_Paulo': [-23.6, -46.6, 'São Paulo'], 'America/Bogota': [4.7, -74.1, 'Bogotá'], 'America/Lima': [-12, -77, 'Lima'], 'America/Santiago': [-33.4, -70.7, 'Santiago'], 'America/Argentina/Buenos_Aires': [-34.6, -58.4, 'Buenos Aires'],
  'Asia/Tokyo': [35.7, 139.7, 'Tokyo'], 'Asia/Seoul': [37.6, 127, 'Seoul'], 'Asia/Shanghai': [31.2, 121.5, 'Shanghai'], 'Asia/Hong_Kong': [22.3, 114.2, 'Hong Kong'], 'Asia/Taipei': [25, 121.6, 'Taipei'], 'Asia/Singapore': [1.4, 103.8, 'Singapore'], 'Asia/Kolkata': [19.1, 72.9, 'Mumbai'], 'Asia/Calcutta': [19.1, 72.9, 'Mumbai'], 'Asia/Karachi': [24.9, 67, 'Karachi'], 'Asia/Dhaka': [23.8, 90.4, 'Dhaka'], 'Asia/Dubai': [25.2, 55.3, 'Dubai'], 'Asia/Riyadh': [24.7, 46.7, 'Riyadh'], 'Asia/Jerusalem': [32.1, 34.8, 'Tel Aviv'], 'Asia/Tehran': [35.7, 51.4, 'Tehran'], 'Asia/Jakarta': [-6.2, 106.8, 'Jakarta'], 'Asia/Bangkok': [13.8, 100.5, 'Bangkok'], 'Asia/Ho_Chi_Minh': [10.8, 106.7, 'Ho Chi Minh City'], 'Asia/Manila': [14.6, 121, 'Manila'],
  'Africa/Lagos': [6.5, 3.4, 'Lagos'], 'Africa/Cairo': [30, 31.2, 'Cairo'], 'Africa/Nairobi': [-1.3, 36.8, 'Nairobi'], 'Africa/Johannesburg': [-26.2, 28, 'Johannesburg'], 'Australia/Sydney': [-33.9, 151.2, 'Sydney'], 'Australia/Melbourne': [-37.8, 145, 'Melbourne'], 'Australia/Brisbane': [-27.5, 153, 'Brisbane'], 'Australia/Perth': [-31.9, 115.9, 'Perth'], 'Pacific/Auckland': [-36.8, 174.8, 'Auckland'] };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* no zone */ }
const HERE = ZONES[zone] || [28, -new Date().getTimezoneOffset() / 4, ''], YOU = unit(HERE[0], HERE[1]);
// how it could look when many build it: made up for the picture, and said so beside it.
// the three who would have written the most (a name, where, commits): they stand under the globe and on it
const EXTOP = [['emre.k', 41, 29, 'Istanbul', 212], ['maya-r', 41.9, -87.6, 'Chicago', 148], ['anika.s', 28.6, 77.2, 'Delhi', 97]];
// where the real ones stand while their profile names no place of the list
const FIX = [[37.8, -122.4], [51.5, -0.1], [35.7, 139.7]];
const near = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > 0.9986;
// places with a count, as in the reference (a place without a count is a lone dot)
const EX = [[37.8, -122.4, '100+'], [40.7, -74, '50+'], [51.5, -0.1, '100+'], [52.5, 13.4, '25+'], [40.4, -3.7, '10+'], [59.3, 18.1, '4'], [6.5, 3.4, '3'], [-1.3, 36.8, ''], [19.1, 72.9, '25+'], [12.97, 77.6, '50+'], [1.4, 103.8, '10+'], [35.7, 139.7, '25+'], [37.6, 127, '10+'], [-33.9, 151.2, '6'], [-23.6, -46.6, '10+'], [19.4, -99.1, '4'], [47.6, -122.3, '25+'], [30, 31.2, '2'], [55.8, 37.6, ''], [31.2, 121.5, '10+'], [-34.6, -58.4, ''], [-26.2, 28, '4'], [64.1, -21.9, ''], [4.7, -74.1, '5']]
  .map(([a, b, n]) => ({ p: unit(a, b), n, ex: true })).filter((e) => !near(e.p, YOU)); // not the one where you are
// layout b: everybody a dot. Where they gather (a place and how many), a few more scattered over the land
const HUBS = [[37.8, -122.4, 40], [47.6, -122.3, 14], [34.1, -118.2, 12], [30.3, -97.7, 10], [41.9, -87.6, 8], [40.7, -74, 30], [42.4, -71.1, 10], [43.7, -79.4, 14], [19.4, -99.1, 8], [4.7, -74.1, 5], [-23.6, -46.6, 14], [-34.6, -58.4, 6], [51.5, -0.1, 34], [48.9, 2.4, 15], [52.4, 4.9, 12], [52.5, 13.4, 30], [48.1, 11.6, 10], [40.4, -3.7, 8], [41.9, 12.5, 6], [59.3, 18.1, 8], [52.2, 21, 8], [50.5, 30.5, 6], [41, 29, 9], [55.8, 37.6, 5], [32.1, 34.8, 6], [30, 31.2, 5], [6.5, 3.4, 8], [-1.3, 36.8, 6], [-26.2, 28, 6], [25.2, 55.3, 4], [19.1, 72.9, 14], [28.6, 77.2, 10], [12.97, 77.6, 25], [1.4, 103.8, 10], [-6.2, 106.8, 8], [13.8, 100.5, 5], [22.3, 114.2, 6], [31.2, 121.5, 12], [39.9, 116.4, 10], [37.6, 127, 14], [35.7, 139.7, 22], [-33.9, 151.2, 10], [-37.8, 145, 6], [-36.8, 174.8, 3]];
let CROWD = null;
function crowdDots() {
  if (CROWD) return CROWD; const map = G.map; if (!map) return []; let s = 20261204;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const bell = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73;
  const land = (la, lo) => map[3 + 4 * (clamp(Math.floor(((90 - la) / 180) * TH), 0, TH - 1) * TW + (((Math.floor(((lo + 180) / 360) * TW) % TW) + TW) % TW))] > 128;
  const out = [], put = (la, lo, c) => out.push({ p: unit(la, lo), r: 1.2 + 1.5 * Math.log10(c) });
  for (const [la, lo, n] of HUBS) { const sp = 1.4 + 0.06 * n; for (let k = 0; k < n; k++) for (let tr = 0; tr < 8; tr++) { const a = la + bell() * sp, b = lo + (bell() * sp) / Math.max(0.3, Math.cos(la * RAD)); if (Math.abs(a) < 80 && land(a, b)) { put(a, b, Math.min(400, Math.floor(Math.max(rnd(), 1e-4) ** -1.15))); break; } } }
  for (let k = 0; k < 70; k++) { const i = 2 * Math.floor(rnd() * (LAND.length / 2)), la = LAND[i] / 10; if (la < -45 || la > 58) continue; put(la + rnd() - 0.5, LAND[i + 1] / 10 + rnd() - 0.5, 1 + Math.floor(rnd() * 3)); }
  return (CROWD = out);
}

// what stays as the layout is changed: how far the ball has been turned by hand and by itself, and whether the example shows
const T = { a: 0, b: 0, va: 0, spin: 0, demo: true };
// how the ball has to be turned so that your place stands at (hx, hy) on it (the ball's radius is 1, up is +)
const home = (hx, hy, lo = -0.3, hi = 0.6) => { const cl = Math.cos(HERE[0] * RAD), at = Math.asin(clamp(hx / Math.max(cl, 0.2), -0.95, 0.95)), y = Math.sin(HERE[0] * RAD), z = cl * Math.cos(at), rho = Math.hypot(y, z) || 1;
  return { lon: at - HERE[1] * RAD, tilt: clamp(Math.atan2(y, z) - Math.asin(clamp(hy / rho, -1, 1)), lo, hi) }; };

// ── the numbers. What is counted is listed in content.js (SOURCE.live), with the numbers that stand until GitHub answers.
const live = Object.fromEntries(SOURCE.live.map(([k, n]) => [k, n])), fmt = (n) => Math.round(n).toLocaleString('en-US');
// the word under a number, for one and for many
const ONE = { commits: 'commit', pulls: 'pull request', issues: 'thing open to build', contributors: 'contributor' }, MANY = Object.fromEntries(SOURCE.live.map(([k, , w]) => [k, w]));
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
const where = {};
const askPlaces = () => (places = places || (!men ? Promise.resolve() : Promise.all(men.top.slice(0, 3).map(([login]) => get(`${GH}/users/${encodeURIComponent(login)}`, (r, j) => ({ at: typeof j.location === 'string' ? j.location : '' }), true, men.left > 20)))
  .then((list) => { list.forEach((d, i) => { const s = plain(d && d.at), c = s && CITIES.find(([n]) => s.includes(n)); if (c) where[men.top[i][0]] = [c[1], c[2]]; }); }).catch(() => {})));
// the three who have written the most, with a place each: the example ones, or the real ones
const tops = () => (T.demo ? EXTOP.map(([name, la, lo, at, n]) => ({ name, la, lo, at, n }))
  : !men ? [] : men.top.slice(0, 3).map(([login, n], i) => { const w = where[login] || FIX[i]; return { name: login, la: w[0], lo: w[1], n, url: 'https://github.com/' + encodeURIComponent(login) }; }));
// a number counts up once, when it first comes into view (600 ms, eased); an answer that comes later moves it on from
// where it stands. Each number's pill has the width of the number it will end on, so the sentence does not move.
function counter(root) {
  const list = $$('[data-n]', root).map((n) => ({ n, k: n.dataset.n, v: 0, to: still ? null : 0, seen: still, stop: null }));
  const words = () => { list.forEach((e) => { e.n.previousElementSibling.textContent = fmt(live[e.k]); }); $$('[data-w]', root).forEach((w) => { const t = (live[w.dataset.w] === 1 ? ONE : MANY)[w.dataset.w]; if ('icons' in w.dataset) { if (w.dataset.t !== t) { w.dataset.t = t; w.innerHTML = letters(t); } } else w.textContent = t; });
    $$('a.source-in.source-go', root).forEach((a) => a.setAttribute('aria-label', `${fmt(live.issues)} ${(live.issues === 1 ? ONE : MANY).issues}`)); };
  const show = (e) => { e.n.textContent = fmt(e.v); };
  // one more: the figures that change come up from under the line (the commits go on being counted while the page is open)
  const roll = (e) => { const s = fmt(e.v), old = e.n.textContent; e.n.previousElementSibling.textContent = s; e.n.innerHTML = [...s].map((c, i) => `<em class="source-dg${old.length === s.length && old[i] === c ? '' : ' in'}">${c}</em>`).join(''); };
  const creep = (e) => { clearTimeout(e.more); if (still || e.k !== 'commits') return; e.more = setTimeout(() => { if (!e.stop) { e.extra = (e.extra || 0) + 1; e.v = e.to = live[e.k] + e.extra; if (!document.hidden) roll(e); } creep(e); }, 2400 + Math.random() * 3800); };
  const put = (e) => { const to = live[e.k] + (e.extra || 0); if (!e.seen || e.to === to) return; e.to = to; if (e.stop) e.stop(); if (still) { e.v = to; return show(e); }
    // a long run that is slow at its end: the last figures are seen counting
    const from = e.v, t0 = performance.now(), ms = to - from > 40 ? 2600 : 900; e.stop = frame(() => { const u = clamp((performance.now() - t0) / ms); e.v = u < 1 ? lerp(from, to, 1 - (1 - u) ** 5) : to; show(e); if (u >= 1) { e.stop(); e.stop = null; creep(e); } }); };
  const io = new IntersectionObserver((es) => es.forEach((x) => { if (!x.isIntersecting) return; io.unobserve(x.target); const e = list.find((l) => l.n === x.target); e.seen = true; put(e); }), { threshold: 0.5 });
  list.forEach((e) => (still ? put(e) : io.observe(e.n)));
  return { set() { words(); list.forEach(put); }, stop() { io.disconnect(); list.forEach((e) => { clearTimeout(e.more); if (e.stop) e.stop(); }); } };
}

// ── the relief. The project holds the land (src/land.json) but no measured heights, so the heights are drawn
//    generalised, as on a small map of the world: the great ranges and highlands as rows of soft hills where they
//    really stand, the lowlands rising gently from the coasts, and a layered noise that lets the lines wander. The
//    summits marked × are real ones with their real heights; the drawing stays under them.
//    The picture of the whole Earth is 1024 × 512: red and green = the height in steps (16 bits; a line is drawn at
//    every whole step), blue = the shade of the slopes lit from the north-west, alpha = the land, smoothed.
//    The steps: every 100 m up to 500 m, every 200 m up to 1,500 m, every 500 m up to 4,000 m, then every 1,000 m. So
//    every fifth line (the index contour) stands at 500, 1,500 and 4,000 m. Under the sea three lines follow the coasts.
const TW = 1024, TH = 512;
const lev = (e) => (e < 500 ? e / 100 : e < 1500 ? 5 + (e - 500) / 200 : e < 4000 ? 10 + (e - 1500) / 500 : 15 + (e - 4000) / 1000);
// crest height in metres, half width in degrees, then the places along it (latitude, longitude …)
const RANGES = [
  // North America
  [3200, 1.6, 63, -151, 61, -141, 60, -137], [1500, 1.3, 68, -152, 68.5, -145], [1900, 1.2, 57, -131, 52, -126, 48, -121.5, 44, -122, 41, -122], [2800, 1, 38.5, -119.8, 36.6, -118.4],
  [2900, 1.8, 58, -125, 53, -118, 49, -114.5, 45, -110.5, 42, -108.5, 39.5, -106.2, 37, -106, 34.5, -106], [1800, 2.8, 40, -115, 37, -111], [1100, 5, 41, -103],
  [2400, 1.6, 29, -107.5, 25, -105.5, 21, -102.5, 19.2, -98.5, 17, -96.5], [1700, 1, 15, -90.5, 10, -84], [900, 1.1, 35.5, -82.5, 38.5, -79.5, 41.5, -76, 44.3, -71.5], [500, 4, 52, -72],
  [2800, 5, 77, -42, 72, -40, 66, -44], [1300, 2, 70, -72], [1500, 2.5, 80, -75],
  // South America
  [4200, 1.3, 10, -73, 7, -73, 4, -74.5, 0, -78.3, -4, -78.8, -9, -77.5, -13, -74.5, -16, -70, -19, -68, -23, -67.3, -27, -68.3, -32, -70, -36, -70.6, -41, -71.6, -46, -73, -50, -73.3],
  [3900, 2.2, -18, -68], [1300, 2, 5, -62, 3, -65], [950, 3.5, -13, -42, -18, -45, -23, -47], [700, 2.5, -44, -69],
  // Europe
  [2700, 1, 45.2, 6.6, 46.3, 9.5, 47, 12.5, 47.3, 14.5], [1900, 0.9, 42.5, -1, 42.7, 0.5, 42.5, 2], [1400, 1.6, 59.5, 7.5, 62, 9, 65, 13.5, 68, 17.5], [1300, 1, 49, 20, 47.5, 25, 45.5, 25, 45.3, 23],
  [1400, 1.2, 43.5, 18.5, 41.5, 21, 42.5, 24], [1200, 0.8, 44, 10.5, 42.3, 13.6, 40, 16], [800, 2.2, 40.5, -4], [2000, 0.8, 37.1, -3.2], [900, 1.2, 45, 3], [700, 1, 57, -4.8],
  [3300, 1, 43.3, 42.5, 42.5, 45.5, 41.5, 47.5], [800, 1.2, 66, 60, 61, 59.3, 56, 59, 53, 58.5], [1700, 1.8, 39, 30, 39, 35, 39.5, 40, 38.5, 43.5], [900, 1.2, 64.8, -18],
  // Africa
  [2100, 1.2, 31, -7.8, 33, -4, 35, 1, 35.5, 6], [1900, 1.6, 23.3, 5.6], [2200, 1.5, 20.5, 17.5], [1000, 1.2, 18, 8.7], [1700, 1.3, 13, 24.3], [2600, 2, 13, 38.5, 10, 39, 8, 38, 6.5, 39.5],
  [1700, 2.4, 0, 36.5, -3, 36, -7, 32.5, -10, 34], [1700, 2.2, -1.5, 30], [3600, 0.7, -3.07, 37.35], [3200, 0.7, 0.4, 29.9], [3300, 0.6, -0.15, 37.3], [1700, 1.2, 5.5, 10.5],
  [1150, 4.5, -13, 28, -15, 18, -20, 22, -22, 30, -26, 26], [2600, 1.1, -29.5, 29.3, -31, 27.5], [1700, 1.6, -22.5, 16.5], [1700, 2, -12.5, 16], [1300, 1.2, -15, 49, -19, 47, -23, 46.5], [900, 1.5, 10.5, -11],
  // Asia
  [2500, 1.4, 37, 46, 34, 48, 31.5, 51, 29.5, 53.5], [2600, 0.9, 36, 51.5, 36.5, 54.5], [1300, 3, 32, 56], [4400, 1.4, 35.5, 69.5, 36.5, 72.5, 38.5, 73],
  [5900, 1.1, 35.8, 76.5, 33.5, 78.5, 31, 79.5, 29.5, 82.5, 28.3, 85, 27.9, 87.5, 27.8, 90, 28, 93, 29.5, 95], [4700, 2.4, 34, 82, 33, 87, 33.5, 92, 34, 97], [4700, 2.4, 31.5, 88, 31.5, 94], [4700, 2, 36, 90],
  [4800, 1.2, 36.5, 80, 36.3, 88, 38.5, 98], [3600, 1.3, 42, 72, 42, 77, 42.5, 82, 43.3, 87], [2500, 1.5, 49.5, 87.5, 47, 92, 51.5, 95, 52.5, 99.5], [1700, 3.5, 47, 100, 46, 107],
  [3300, 1.6, 30, 100.5, 27, 100, 25, 101.5], [1500, 2, 53.5, 113, 56, 120], [1500, 2, 65, 129, 67, 134], [1800, 2, 65.5, 144, 63, 150], [2100, 1.2, 56, 160, 53.5, 158], [1200, 2, 62, 170],
  [700, 4, 67, 98, 63, 104], [1100, 1.5, 69, 94], [1100, 1.5, 46, 136.5], [1300, 0.9, 19, 73.8, 15, 74.3, 11, 76.8], [600, 3, 17, 78], [2100, 1.4, 24.5, 39, 19.5, 42, 15.5, 44], [800, 3, 24, 45], [1800, 0.9, 23.2, 57.5],
  [1300, 1.6, 20, 103.5, 16, 107.5], [2000, 1.3, 34, 108.5], [1300, 2.5, 37.5, 109], [900, 2.2, 26, 117], [2600, 0.6, 23.6, 121], [1500, 0.9, 33, 131, 36, 138, 38.5, 140.3, 43.3, 142.8], [1000, 0.9, 38, 128.3],
  [1400, 0.9, 2, 99, -2.5, 101.5], [1500, 0.7, -7.3, 109.5, -7.8, 112.8], [1600, 1.3, 2, 114.5, 6, 116.5], [1500, 0.9, -2, 120.5], [3300, 1, -3.8, 137, -5, 141, -6, 145], [1300, 0.8, 16.5, 121], [1300, 0.9, 8, 125],
  // Australia, New Zealand
  [950, 1.1, -36.5, 148.3, -32, 150.5, -28, 152, -23, 148.5, -18.5, 145.5], [800, 1.8, -23.7, 133], [800, 1.6, -22.8, 118], [450, 5, -26, 123], [900, 0.8, -42, 146.3], [2200, 0.8, -45, 168.3, -43.6, 170.3, -41.8, 172.8], [1300, 0.8, -39.2, 175.6],
  // Antarctica
  [3700, 9, -80, 75], [3200, 7, -76, 110], [3100, 8, -78, 30], [2000, 6, -80, -100], [2800, 2, -84, 170, -78, 162], [1700, 1, -70, -64, -66, -63], [2800, 1.2, -78.5, -85.6],
];
// summits and their heights in metres: the × on the drawing. The last figure: 1 = shown on a small globe too
const SPOTS = [[45.83, 6.86, 4808, 1], [43.35, 42.44, 5642, 1], [27.99, 86.93, 8849, 1], [35.88, 76.51, 8611, 0], [-3.07, 37.35, 5895, 1], [63.07, -151, 6190, 1], [36.58, -118.29, 4421, 1], [39.12, -106.45, 4401, 0],
  [19.03, -97.27, 5636, 1], [-32.65, -70.01, 6961, 1], [-9.12, -77.6, 6768, 0], [61.64, 8.31, 2469, 1], [31.06, -7.92, 4167, 1], [0.39, 29.87, 5109, 0], [-29.47, 29.27, 3482, 1], [49.81, 86.59, 4506, 1], [35.36, 138.73, 3776, 1],
  [6.07, 116.56, 4095, 0], [-4.08, 137.16, 4884, 1], [-36.46, 148.26, 2228, 1], [-43.6, 170.14, 3724, 0], [-78.53, -85.62, 4892, 1], [68.92, -29.9, 3694, 1], [65.03, 60.12, 1895, 0], [65.18, 146, 3003, 1], [35.76, -82.27, 2037, 0],
  [0.8, -66, 2995, 0], [23.29, 5.53, 2908, 1], [29.6, 101.88, 7556, 0], [39.7, 44.3, 5137, 0]];
// the oceans, written along a parallel in spaced capitals: the words, the middle (latitude, longitude), degrees from letter to letter
const SEAS = [['NORTH ATLANTIC', 34, -42, 2.7], ['SOUTH ATLANTIC', -27, -14, 2.6], ['NORTH PACIFIC', 36, -170, 3], ['SOUTH PACIFIC', -24, -125, 3], ['INDIAN OCEAN', -22, 78, 3], ['SOUTHERN OCEAN', -58, 20, 4.4]];

// a noise that is the same every time (Perlin's, in three dimensions, so that it goes round the ball without a seam)
const PERM = (() => { const p = Array.from({ length: 256 }, (_, i) => i), P = new Uint8Array(512); let s = 20261204; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1), t = p[i]; p[i] = p[j]; p[j] = t; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; return P; })();
const grad = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const P = PERM, u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
  const xi = X & 255, yi = Y & 255, zi = Z & 255, A = P[xi] + yi, AA = P[A] + zi, AB = P[A + 1] + zi, B = P[xi + 1] + yi, BA = P[B] + zi, BB = P[B + 1] + zi;
  const a = lerp(lerp(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u), lerp(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v), b = lerp(lerp(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u), lerp(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u), v);
  return lerp(a, b, w);
}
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
// a place for a word or a figure on the ball: where it stands, the way its line runs (turned by ang from due east) and its upright
const label = (k, text, la, lo, ang = 0, big = 1) => { const f = la * RAD, l = lo * RAD, e = [Math.cos(l), 0, -Math.sin(l)], n = [-Math.sin(f) * Math.sin(l), Math.cos(f), -Math.sin(f) * Math.cos(l)], c = Math.cos(ang), s = Math.sin(ang);
  return { k, text, big, p: unit(la, lo), t: [c * e[0] + s * n[0], s * n[1], c * e[2] + s * n[2]], u: [c * n[0] - s * e[0], c * n[1], c * n[2] - s * e[2]] }; };
// (made in short turns, so that the page does not stand still while it is made: about a fifth of a second of work in all)
const pause = () => new Promise((r) => setTimeout(r));
async function landMap() {
  // the rows of the mask (tools/landdots.py made them): row r is latitude -90 + 2r, its points 2° / cos(latitude) apart,
  // every other row set half a step along; south of the data all is land (Antarctica), north of it all is sea
  const rows = []; for (let la = -90; la <= 90; la += 2) { const n = Math.max(1, Math.round(180 * Math.cos(la * RAD))); rows.push(new Uint8Array(n).fill(la < -84 ? 1 : 0)); }
  for (let i = 0; i < LAND.length; i += 2) { const r = Math.round((LAND[i] / 10 + 90) / 2), row = rows[r], n = row.length; row[((Math.round((LAND[i + 1] / 10 + 180) / (360 / n) - (r % 2 ? 0.5 : 0)) % n) + n) % n] = 1; }
  // the field at every point of the picture: between the two points of a row, and between the two rows
  const N = TW * TH, m = new Float32Array(N), inRow = (row, lo, off) => { const n = row.length, x = lo / (360 / n) - off, i = Math.floor(x), f = x - i; return row[((i % n) + n) % n] * (1 - f) + row[(((i + 1) % n) + n) % n] * f; };
  // (the rows at 66° and 68° north are faulty in the file: a run of land half round the Earth. They are left out, and
  // the field there is taken from the rows at 64° and 70°.)
  for (let j = 0; j < TH; j++) { const y = (180 - ((j + 0.5) * 180) / TH) / 2; let r = Math.min(rows.length - 2, Math.floor(y)), q = r + 1; if (r === 78 || r === 79) r = 77; if (q === 78 || q === 79) q = 80;
    const f = (y - r) / (q - r), A = rows[r], B = rows[q];
    for (let i = 0; i < TW; i++) { const lo = ((i + 0.5) * 360) / TW; m[j * TW + i] = inRow(A, lo, r % 2 ? 0.5 : 0) * (1 - f) + inRow(B, lo, q % 2 ? 0.5 : 0) * f; } }
  // the land smoothed (the coast is where it crosses 0.47), and smoothed much further, three times: how far inland a place is
  await pause(); const soft = blur(m, 1.5), sharp = soft.map((v) => clamp((v - 0.47) * 6 + 0.5)), deep = blur(sharp, 5.6); await pause(); const far = blur(sharp, 15), core = blur(sharp, 40); await pause();
  // the ranges: every place along a range is a soft hill; where hills meet, the higher one counts (a sum of fourth powers)
  const M = new Float32Array(N), DEG = 360 / TW;
  const hill = (la, lo, H, s) => { const j0 = Math.max(0, Math.floor((90 - la - 3.2 * s) / DEG)), j1 = Math.min(TH - 1, Math.ceil((90 - la + 3.2 * s) / DEG)), ic = (lo + 180) / DEG, k = 1 / (2 * s * s), i0 = Math.floor(ic);
    for (let j = j0; j <= j1; j++) { const lat = 90 - (j + 0.5) * DEG, c = Math.max(0.05, Math.cos(lat * RAD)), dy = lat - la, half = Math.min(TW / 2, Math.ceil((3.2 * s) / c / DEG)), o = j * TW;
      for (let d = -half; d <= half; d++) { const i = i0 + d, dx = (i + 0.5 - ic) * DEG * c, g = (H / 1000) * Math.exp(-(dx * dx + dy * dy) * k); if (g > 0.03) { const g2 = g * g; M[o + (((i % TW) + TW) % TW)] += g2 * g2; } } } };
  for (const [H, s, ...at] of RANGES) for (let i = 0; i < at.length; i += 2) { hill(at[i], at[i + 1], H, s); if (i + 3 < at.length) { const n = Math.ceil(Math.hypot(at[i + 2] - at[i], (at[i + 3] - at[i + 1]) * Math.cos(at[i] * RAD)) / (1.1 * s)); for (let q = 1; q < n; q++) hill(lerp(at[i], at[i + 2], q / n), lerp(at[i + 1], at[i + 3], q / n), H, s); } }
  // the height at every place, in metres (E) and in steps (v). The lowland rises with the way inland (so its lines run
  // along the coasts) and rolls a little (so they close into hills far from the sea); the ranges stand on it. Both are
  // read a little beside the place, by a slow noise, so that no line runs as straight as the rule that made it.
  const E = new Float32Array(N), v = new Float32Array(N), inl = (x) => clamp((x - 0.5) * 2);
  const read = (F, x, y) => { const i = Math.floor(x), j = clamp(Math.floor(y), 0, TH - 2), fx = x - i, fy = clamp(y - j), a = j * TW + (((i % TW) + TW) % TW), b = j * TW + ((((i + 1) % TW) + TW) % TW); return lerp(lerp(F[a], F[b], fx), lerp(F[a + TW], F[b + TW], fx), fy); };
  for (let j = 0; j < TH; j++) { if (j % 40 === 39) await pause(); const lat = (90 - (j + 0.5) * DEG) * RAD, cl = Math.cos(lat), y = Math.sin(lat), wide = 1 / Math.max(0.2, cl);
    for (let i = 0; i < TW; i++) { const q = j * TW + i, s0 = soft[q];
      if (s0 < 0.47) { const t = clamp((0.47 - s0) / 0.3); v[q] = -(0.3 * (0.47 - s0) / 0.47 + t * t * (3 - 2 * t) * (0.35 + 3.2 * clamp((0.62 - deep[q]) / 0.55))); continue; }
      const lon = ((i + 0.5) * DEG - 180) * RAD, x = cl * Math.sin(lon), z = cl * Math.cos(lon), L = clamp((s0 - 0.47) / 0.3), L2 = L * L * (3 - 2 * L);
      const n1 = 1.1 * (noise(x * 2.6 + 11, y * 2.6 + 7, z * 2.6 + 3) + 0.5 * noise(x * 5.4 + 5, y * 5.4 + 1, z * 5.4 + 9) + 0.25 * noise(x * 11 + 2, y * 11 + 8, z * 11 + 4));
      const n2 = noise(x * 19 + 4, y * 19 + 6, z * 19 + 1) + 0.5 * noise(x * 39 + 8, y * 39 + 3, z * 39 + 5), rg = 1 - Math.min(1, 1.7 * Math.abs(noise(x * 8.5 + 13, y * 8.5 + 2, z * 8.5 + 6) + 0.5 * noise(x * 18 + 6, y * 18 + 9, z * 18 + 12)));
      const wx = i + (7 * noise(x * 6 + 21, y * 6 + 17, z * 6 + 13) + 2.5 * noise(x * 15 + 31, y * 15 + 27, z * 15 + 23)) * wide, wy = j + 7 * noise(x * 6 + 41, y * 6 + 37, z * 6 + 33) + 2.5 * noise(x * 15 + 51, y * 15 + 47, z * 15 + 43);
      const low = 20 + 200 * inl(read(deep, wx, wy)) + 240 * inl(read(far, wx, wy)) + 260 * inl(read(core, wx, wy)) + 75 * n1 + 45 * n2, mt = Math.sqrt(Math.sqrt(read(M, wx, wy))) * 1000 * (0.62 + 0.44 * rg + 0.16 * n2);
      E[q] = (28 * (s0 - 0.47)) / 0.53 + L2 * Math.max(5, low + mt); v[q] = lev(E[q]); } }
  // the same field as the shader reads it (a cubic through the points), for the shade and for placing the figures
  await pause(); const vs = new Float32Array(N), tmp = new Float32Array(N);
  for (let j = 0; j < TH; j++) { const o = j * TW; for (let i = 0; i < TW; i++) tmp[o + i] = (v[o + ((i + TW - 1) % TW)] + 4 * v[o + i] + v[o + ((i + 1) % TW)]) / 6; }
  for (let j = 0; j < TH; j++) { const o = j * TW, up = Math.max(0, j - 1) * TW, dn = Math.min(TH - 1, j + 1) * TW; for (let i = 0; i < TW; i++) vs[o + i] = (tmp[up + i] + 4 * tmp[o + i] + tmp[dn + i]) / 6; }
  // the slope at a point: steps per point of the picture, to the east and to the north
  const slope = (i, j) => { const o = j * TW, c = Math.max(0.1, Math.cos((90 - (j + 0.5) * DEG) * RAD)); return [(vs[o + ((i + 1) % TW)] - vs[o + ((i + TW - 1) % TW)]) / (2 * c), (vs[Math.max(0, j - 1) * TW + i] - vs[Math.min(TH - 1, j + 1) * TW + i]) / 2]; };
  const px = new Uint8Array(N * 4);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const q = j * TW + i, h = Math.round(clamp((v[q] + 4) / 26) * 65535), g = v[q] > 0 ? slope(i, j) : null;
    px[q * 4] = h >> 8; px[q * 4 + 1] = h & 255; px[q * 4 + 2] = g ? Math.round(128 + 127 * clamp(0.9 * (g[1] - g[0]), -1, 1) * clamp(v[q])) : 128; px[q * 4 + 3] = Math.round(clamp(soft[q]) * 255); }
  // what is written on it. The summits first: only where the drawing has land, and only where the drawn height stays under the real one
  await pause(); const labs = [], spots = [], at = (la, lo) => clamp(Math.floor((90 - la) / DEG), 0, TH - 1) * TW + (((Math.floor((lo + 180) / DEG) % TW) + TW) % TW);
  // would a summit's figure and the figure in the middle of a square (at a, b) run into each other?
  const meet = (la, lo, a, b) => { const dlo = (((lo - b + 540) % 360) - 180) * Math.cos(la * RAD); return Math.abs(la - a) < 3.2 && dlo > -8.2 && dlo < 4.2; };
  const mid = (la, lo) => [Math.round((la - 15) / 30) * 30 + 15, Math.round((lo - 15) / 30) * 30 + 15];
  for (const [la, lo, H, big] of SPOTS) { const q = at(la, lo), c = mid(la, lo); if (soft[q] > 0.62 && E[q] < H && (big || !meet(la, lo, c[0], c[1]))) { labs.push(label('spot', String(H), la, lo, 0, big)); spots.push([la, lo, big]); } }
  // the squares of the section lines (every 30°): in the middle of each, in turn, its latitude or its longitude (left out where a great summit stands there)
  for (let la = -45; la <= 45; la += 30) for (let lo = -165; lo < 180; lo += 30) if (!spots.some(([a, b, big]) => big && meet(a, b, la, lo))) labs.push(label('sq', ((la + 45) / 30 + (lo + 165) / 30) % 2 ? `${Math.abs(lo)}° ${lo < 0 ? 'W' : 'E'}` : `${Math.abs(la)}° ${la < 0 ? 'S' : 'N'}`, la, lo, 0, Math.abs(la) < 30 ? 1 : 0));
  for (const [text, la, lo, step] of SEAS) [...text].forEach((ch, i) => { if (ch !== ' ') labs.push(label('sea', ch, la, lo + (i - (text.length - 1) / 2) * step)); });
  // the figures along the index contours: at most one in a field of 20° for each height, where the lines are neither
  // crowded nor far apart, turned with the line and never upside down
  const taken = new Set(), figs = [], clear = (la, lo) => !figs.some(([a, b]) => Math.abs(a - la) < 9 && Math.abs(((b - lo + 540) % 360) - 180) * Math.cos(la * RAD) < 11) && !spots.some(([a, b]) => Math.abs(a - la) < 3.5 && Math.abs(((b - lo + 540) % 360) - 180) * Math.cos(la * RAD) < 6) && Math.hypot(((la + 300) % 30) - 15, ((((lo + 360) % 30) - 15) * Math.cos(la * RAD))) > 6;
  for (const [lv, text] of [[5, '500'], [10, '1500'], [15, '4000']]) for (let j = 40; j < TH - 40; j++) { const la = 90 - (j + 0.5) * DEG, o = j * TW;
    for (let i = 0; i < TW; i++) { const a = vs[o + i] - lv, b = vs[o + ((i + 1) % TW)] - lv; if (a < 0 === b < 0) continue; const key = lv * 1e4 + Math.floor((la + 90) / 20) * 100 + Math.floor((i * DEG * Math.max(0.3, Math.cos(la * RAD))) / 20); if (taken.has(key) || PERM[(i * 7 + j * 13) & 255] > 40) continue;
      const g = slope(i, j), gm = Math.hypot(g[0], g[1]), lo = (i + 0.5 + a / (a - b)) * DEG - 180; if (gm < 0.06 || gm > 0.45 || !clear(la, lo)) continue;
      let tx = -g[1], ty = g[0]; if (tx < 0 || (tx === 0 && ty < 0)) { tx = -tx; ty = -ty; } taken.add(key); figs.push([la, lo]); labs.push(label('fig', text, la, lo, Math.atan2(ty, tx))); } }
  G.labs = labs;
  return px;
}

// ── the ball, drawn by a small shader over one triangle, as a survey sheet. Every line is found from the fields where
//    it is drawn, so it is as fine at any size: its width is given in CSS pixels and it is smoothed over one point of
//    the screen. Every strength is a part of the ink (or of the accent), so it follows every look.
//    sa: how strong the fine contours, the index contours, the coast and the lines under the sea are
//    sw: how wide the fine contours, the index contours, the coast and the grid are (CSS pixels)
//    so: the tint of the land, the shade of its slopes, lines per step, and how close (CSS pixels) fine lines may come before they are left out
//    sg: how strong the grid every 10° is, the section lines every 30° with their crosses (in the accent), the small
//        crosses where the lines of ten degrees meet, and the dashed tropics and polar circles
const FRAG = `#extension GL_OES_standard_derivatives : enable
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D map; uniform vec3 at; uniform vec4 turn; uniform vec3 ink; uniform vec3 acc; uniform vec3 cf; uniform vec3 ci; uniform vec3 cg; uniform vec3 cp; uniform vec3 cs; uniform float px; uniform float dark; uniform vec4 sa; uniform vec4 sw; uniform vec4 so; uniform vec4 sg;
const vec2 TS = vec2(${TW}.0, ${TH}.0); const float PI = 3.14159265;
vec4 cub(float v) { vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v, s = n * n * n; float x = s.x, y = s.y - 4.0 * s.x, z = s.z - 4.0 * s.y + 6.0 * s.x; return vec4(x, y, z, 6.0 - x - y - z) / 6.0; }
// the picture read smoothly (a cubic through sixteen points, in four readings), so that its levels are clean curves
vec4 land(vec2 uv) { vec2 t = uv * TS - 0.5, f = fract(t); t -= f; vec4 xc = cub(f.x), yc = cub(f.y), c = t.xxyy + vec2(-0.5, 1.5).xyxy, s = vec4(xc.xz + xc.yw, yc.xz + yc.yw), o = (c + vec4(xc.yw, yc.yw) / s) / TS.xxyy;
  float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
  return mix(mix(texture2D(map, o.yw), texture2D(map, o.xw), sx), mix(texture2D(map, o.yz), texture2D(map, o.xz), sx), sy); }
// a line of the width w (CSS pixels), d points of the screen away from its middle; under one point wide it is one point, fainter
float hair(float d, float w) { float u = max(w * px, 1.0); return (1.0 - smoothstep(u * 0.5 - 0.5, u * 0.5 + 0.5, d)) * min(w * px, 1.0); }
float over(float a, float b) { return a + (1.0 - a) * b; }
// a layer of the colour c at the strength b laid over what is there (colours kept multiplied by their strength)
void lay(inout vec4 o, vec3 c, float b) { o = vec4(o.rgb * (1.0 - b) + c * b, o.a + (1.0 - o.a) * b); }
void main() {
  vec2 p = (gl_FragCoord.xy - at.xy) / at.z; float r = length(p), z = sqrt(max(0.0, 1.0 - r * r)), z1 = z * turn.w - p.y * turn.z;
  vec3 v = vec3(p.x * turn.y - z1 * turn.x, p.y * turn.w + z * turn.z, p.x * turn.x + z1 * turn.y);
  float lat = asin(clamp(v.y, -1.0, 1.0)), lon = atan(v.x, v.z), al = abs(lat), face = smoothstep(0.0, 0.3, z), edge = clamp((1.0 - r) * at.z + 0.5, 0.0, 1.0);
  vec4 m = land(vec2(lon / (2.0 * PI) + 0.5, 0.5 - lat / PI));
  // the height in steps, and how fast it changes from one point of the screen to the next
  float h = (m.r * 65280.0 + m.g * 255.0) * (26.0 / 65535.0) - 4.0, g0 = length(vec2(dFdx(h), dFdy(h))), g = max(g0, 0.0025 / px), ld = smoothstep(-1.0, 1.0, h / g), slope = smoothstep(0.0025 / px, 0.007 / px, g0);   // slope: no line where the ground is all but level
  // the contours: a fine line at every step (left out where they would crowd), every fifth one heavier, the coast firmer still
  float k = so.z, gap = 1.0 / (g * k * px), face2 = face * slope;
  float fine = hair(abs(fract(h * k - 0.5) - 0.5) / (g * k), sw.x) * smoothstep(so.w, so.w * 2.0, gap) * step(0.5, h * k);
  float index = hair(abs(fract(h / 5.0 - 0.5) - 0.5) * 5.0 / g, sw.y) * smoothstep(1.2, 2.6, 5.0 * gap * k) * step(2.5, h);
  float coast = hair(abs(h) / g, sw.z);
  float sea = hair(abs(fract(h - 0.5) - 0.5) / g, sw.x) * step(h, -0.5) * smoothstep(3.0, 6.0, 1.0 / (g * px));
  // the grid: how far, in points of the screen, the nearest meridian and parallel of ten degrees are, and those of thirty
  vec3 dx = dFdx(v), dy = dFdy(v); float c2 = max(1e-4, v.x * v.x + v.z * v.z), gm = max(length(vec2(v.z * dx.x - v.x * dx.z, v.z * dy.x - v.x * dy.z)) / c2, 1e-6), gp = max(length(vec2(dx.y, dy.y)) / sqrt(c2), 1e-6);
  float K = 18.0 / PI, K3 = 6.0 / PI, dm = abs(fract(lon * K - 0.5) - 0.5) / (gm * K), dp = abs(fract(lat * K - 0.5) - 0.5) / (gp * K), dm3 = abs(fract(lon * K3 - 0.5) - 0.5) / (gm * K3), dp3 = abs(fract(lat * K3 - 0.5) - 0.5) / (gp * K3);
  float grid = max(hair(dm, sw.w) * (1.0 - smoothstep(1.3, 1.32, al)), hair(dp, sw.w) * step(al, 1.5));
  float sec = max(hair(dm3, 0.5) * (1.0 - smoothstep(1.047, 1.052, al)), hair(dp3, 0.5) * step(al, 1.2)), arm = 4.5 * px;
  float cross = max(hair(dm3, 0.8) * (1.0 - smoothstep(arm - 0.5, arm + 0.5, dp3)), hair(dp3, 0.8) * (1.0 - smoothstep(arm - 0.5, arm + 0.5, dm3))) * step(al, 1.1);
  float arm2 = 3.0 * px, plus = max(hair(dm, 0.6) * (1.0 - smoothstep(arm2 - 0.5, arm2 + 0.5, dp)), hair(dp, 0.6) * (1.0 - smoothstep(arm2 - 0.5, arm2 + 0.5, dm))) * step(al, 1.25);
  float dash = hair(min(abs(al - 0.4091), abs(al - 1.1617)) / gp, sw.w) * step(fract(lon * cos(lat) * at.z / (7.0 * px)), 0.56);
  // the paper: the land a faint tint, its slopes shaded as if lit from the north-west (on a dark ground the lit side is the one that shows, and much fainter, so that nothing glows)
  float sh = (m.b - 0.5) * 2.0 * (dark > 0.5 ? -0.4 : 1.0), a = ld * clamp(so.x + so.y * sh, 0.0, 1.0); vec4 o = vec4(cp * a, a);
  lay(o, cs, sa.w * sea * face2); lay(o, cf, sa.x * fine * ld * face2); lay(o, ci, sa.y * index * face2); lay(o, ci, sa.z * coast * mix(0.5, 1.0, face));
  float lineS = sg.y * max(0.72 * sec, cross) * face;
  lay(o, cg, sg.x * grid * face * (1.0 - step(0.01, sg.y) * sec)); lay(o, cg, sg.z * plus * face); lay(o, cg, sg.w * dash * face);
  // the rim of the ball: one fine line
  lay(o, ink, 0.5 * hair(abs((1.0 - r) * at.z - 0.5 * px), 0.6));
  gl_FragColor = vec4(o.rgb * (1.0 - lineS) + acc * lineS, o.a + lineS - o.a * lineS) * edge;
}`;
// the one canvas of the globe, kept as the layout is changed (so there is one WebGL context, whatever is chosen)
const G = { cv: null, gl: null, u: null, ok: false, tried: false, fail: false, Rc: 200, down: false, labs: [] };
function canvas() {
  if (G.cv) return G.cv; const cv = (G.cv = document.createElement('canvas')); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The Earth as a survey drawing, turning slowly, with the places of the people who build Violet. Drag to turn it.');
  // while the finger is down the ball is the finger; let go, it runs on and dies out
  let lx = 0, ly = 0, lt = 0;
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; G.down = true; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; T.va = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* gone */ } });
  cv.addEventListener('pointermove', (e) => { if (!G.down) return; const dx = e.clientX - lx, dy = e.clientY - ly, dt = Math.max(4, e.timeStamp - lt) / 1000, a = dx / G.Rc; lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
    T.a += a; T.va = lerp(T.va, clamp(a / dt, -5, 5), 0.5); if (e.pointerType === 'mouse') T.b = clamp(T.b + dy / G.Rc, -0.9, 0.9); });
  const up = (e) => { if (!G.down) return; G.down = false; if (still || e.timeStamp - lt > 90) T.va = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G.ok = false; }); cv.addEventListener('webglcontextrestored', () => paint());
  return cv;
}
// the picture of the land and the shader, made once, shortly before the globe is first seen (G.fail: no WebGL here; the plain disc is shown)
async function paint() {
  G.tried = true; G.ok = false; const gl = (G.gl = G.gl || G.cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, depth: false, stencil: false })); if (!gl || !gl.getExtension('OES_standard_derivatives')) { G.fail = true; return; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { G.fail = true; return; }
  G.map = G.map || (await (G.making = G.making || landMap())); if (gl.isContextLost()) return; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, G.map);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  G.u = Object.fromEntries(['at', 'turn', 'ink', 'acc', 'cf', 'ci', 'cg', 'cp', 'cs', 'px', 'dark', 'sa', 'sw', 'so', 'sg'].map((n) => [n, gl.getUniformLocation(pr, n)])); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); G.ok = true;
}
const ready = () => { if (!G.tried && G.cv) paint(); };
// a colour of the look as three parts of one
const tint = (s) => { const c = (tint.c = tint.c || document.createElement('canvas').getContext('2d', { willReadFrequently: true })); c.canvas.width = c.canvas.height = 1; c.fillStyle = '#888'; c.fillStyle = s; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255]; };

// ── what is written on the ball (the degrees in the squares, the summits, the figures on the index contours, the
//    oceans): each word is drawn once, at twice the screen's fineness, into one sheet; every frame the words in view are
//    laid on the ball from that sheet, turned and shortened as the ball's surface is there. The figures of heights and
//    the oceans lean (the page's sans has no italic, so the lean is given to it here).
//    show: how strong each kind is (0 = left out). Sizes follow the ball's radius R (CSS pixels); d = points per pixel.
//    A small ball carries less: no figures on the contours, only the great summits, and, smaller still, no degrees.
function sheet(R, d, inkS, accS, fam, show) {
  const u = clamp(R / 480, 0.5, 1.12), q = d * 2, small = R < 290, f = { sq: Math.max(12, 22 * u), spot: Math.max(8.5, 9.5 * u), fig: Math.max(8, 8.5 * u), sea: Math.max(9, 11 * u) }, W = 2048;
  const font = (k) => `${k === 'sq' ? 300 : 400} ${(f[k] * q).toFixed(2)}px ${fam}`, mc = document.createElement('canvas').getContext('2d'), sp = new Map(), list = []; let x = 0, y = 0, rowH = 0;
  for (const L of G.labs) { if (!show[L.k] || (small && (L.k === 'fig' || !L.big)) || (R < 200 && L.k === 'sq')) continue; const key = L.k + L.text; let s = sp.get(key);
    if (!s) { mc.font = font(L.k); const tw = mc.measureText(L.text).width / q, fs = f[L.k], lead = L.k === 'spot' ? 8 : 0, w = Math.ceil((tw + lead + 6 + 0.3 * fs) * q), h = Math.ceil(1.4 * fs * q);
      if (x + w > W) { x = 0; y += rowH; rowH = 0; } s = { x, y, w, h, k: L.k, text: L.text, lead, ax: L.k === 'spot' ? 5.5 : 3 + tw / 2, ay: 0.7 * fs }; x += w; rowH = Math.max(rowH, h); sp.set(key, s); }
    list.push({ p: L.p, t: L.t, u: L.u, s, a: show[L.k] }); }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.max(1, y + rowH); const c = cv.getContext('2d');
  for (const s of sp.values()) { const fs = f[s.k], up = s.k === 'sq', by = s.y + 1.05 * fs * q, tx = s.x + (3 + s.lead) * q;   // the middle of a figure stands 0.7 of its size under the top of its field
    c.fillStyle = c.strokeStyle = up ? accS : inkS; c.font = font(s.k); c.textBaseline = 'alphabetic';
    if (s.k === 'spot') { const mx = s.x + 5.5 * q, my = s.y + 0.7 * fs * q, a = 2.3 * q; c.lineWidth = 0.9 * q; c.beginPath(); c.moveTo(mx - a, my - a); c.lineTo(mx + a, my + a); c.moveTo(mx + a, my - a); c.lineTo(mx - a, my + a); c.stroke(); }
    if (up) c.fillText(s.text, tx, by); else { c.save(); c.transform(1, 0, -0.2, 1, 0.2 * by, 0); c.fillText(s.text, tx, by); c.restore(); } }
  return { cv, q, list, R };
}

// ── the styles of the globe: a choice of its own, apart from the layout (any globe in any layout). Kept in the address
//    (?globe=relief) and on the device. id, the word on its key, what the drawing needs to know.
//    survey    a survey sheet: fine contours, index contours with their heights, a grid every 10°, section lines every
//              30° in the accent with crosses where they meet and the degrees in the squares, summits, the oceans
//    contours  ink only: twice as many contours, the index contours three times as heavy, small crosses where the
//              lines of ten degrees meet, the tropics and the polar circles dashed; nothing written
//    relief    the land tinted and shaded, four times as many contours, so close on the slopes that they read as a tone; the grid, summits, the oceans
//    every dot the survey sheet, quieter, and on it everybody as a dot
const STYLES = [
  ['survey', 'survey', { sa: [0.62, 0.6, 0.78, 0.3], sw: [0.42, 0.8, 0.8, 0.4], so: [0.025, 0.04, 1, 2.4], sg: [0.56, 0.7, 0, 0], show: { sq: 0.5, spot: 0.92, fig: 0.66, sea: 0.5 } }],
  ['lines', 'contours', { sa: [0.62, 0.92, 0.92, 0.36], sw: [0.4, 0.8, 0.9, 0.4], so: [0, 0, 2, 2.4], sg: [0, 0, 0.6, 0.42], show: {}, marks: true }],
  ['relief', 'relief', { sa: [0.42, 0.64, 0.8, 0.24], sw: [0.35, 0.7, 0.8, 0.4], so: [0.07, 0.17, 4, 1.25], sg: [0.26, 0, 0, 0], show: { spot: 0.92, sea: 0.5 } }],
  ['dots', 'every dot', { sa: [0.32, 0.32, 0.62, 0.18], sw: [0.42, 0.8, 0.8, 0.4], so: [0.025, 0.03, 1, 2.4], sg: [0.22, 0.45, 0, 0], show: { sq: 0.32 }, dots: true }]];
const GK = 'violet-globe-2', known = (v) => STYLES.some((s) => s[0] === v);
T.globe = (() => { let v = null; try { v = new URLSearchParams(location.search).get('globe'); if (!known(v)) v = localStorage.getItem(GK); } catch { /* no store */ } return known(v) ? v : 'survey'; })();
function setGlobe(v) { if (!known(v)) return; T.globe = v; try { localStorage.setItem(GK, v); } catch { /* private window */ }
  try { const u = new URL(location.href); u.searchParams.set('globe', v); history.replaceState(history.state, '', u); } catch { /* no history */ } }

// ── the tone of the globe: which colour the fine contours, the index contours (and the coast), the grid, the paper of the
//    land and the depth lines of the sea take. Each is [a fixed hue or 'acc' or null (the ink), how much of it]; the rest
//    is the look's ink, and on a dark look the hue is first lightened toward the ink, so every tone holds in every look.
const SEPIA = [124, 88, 56], SLATE = [74, 98, 120], MOSS = [92, 110, 78];
const TONES = [
  ['ink', 'ink', { f: [null, 0], i: [null, 0], g: [null, 0], p: [null, 0], s: [null, 0] }],
  ['sepia', 'sepia', { f: [SEPIA, 0.8], i: [SEPIA, 0.62], g: [SEPIA, 0.45], p: [SEPIA, 0.85], s: [SEPIA, 0.7] }],
  ['slate', 'slate', { f: [SLATE, 0.82], i: [SLATE, 0.62], g: [SLATE, 0.5], p: [SLATE, 0.85], s: [SLATE, 0.8] }],
  ['moss', 'moss', { f: [MOSS, 0.82], i: [MOSS, 0.62], g: [MOSS, 0.45], p: [MOSS, 0.85], s: [MOSS, 0.7] }],
  ['rust', 'rust', { f: ['acc', 0.62], i: ['acc', 0.78], g: [null, 0], p: ['acc', 0.5], s: ['acc', 0.4] }],
  ['two', 'two-tone', { f: [SEPIA, 0.82], i: [SEPIA, 0.64], g: [null, 0], p: [SEPIA, 0.85], s: [SLATE, 0.9] }]];
const TK = 'violet-globe-tone', knownT = (v) => TONES.some((s) => s[0] === v);
T.tone = (() => { let v = null; try { v = new URLSearchParams(location.search).get('tone'); if (!knownT(v)) v = localStorage.getItem(TK); } catch { /* no store */ } return knownT(v) ? v : 'ink'; })();
function setTone(v) { if (!knownT(v)) return; T.tone = v; try { localStorage.setItem(TK, v); } catch { /* private window */ }
  try { const u = new URL(location.href); u.searchParams.set('tone', v); history.replaceState(history.state, '', u); } catch { /* no history */ } }
const toneOf = (ink, acc, dark) => { const t = (TONES.find((s) => s[0] === T.tone) || TONES[0])[2], out = {};
  for (const k of 'figps') { const [hue, n] = t[k]; let c = hue === 'acc' ? acc : hue ? hue.map((x) => x / 255) : ink; if (hue && hue !== 'acc' && dark) c = c.map((x, j) => x + (ink[j] - x) * 0.3); out[k] = c.map((x, j) => ink[j] + (x - ink[j]) * n); }
  return out; };

// ── the globe in its place. host: the card it fills; o.at(w, h) → [centre x, centre y, radius] in CSS pixels; o.home:
//    where on the ball your place stands at the start; o.sa, o.sw, o.so, o.sg: how the shader draws it; o.show: what is
//    written on it; o.dots: everybody a dot.
function globe(host, el, o) {
  const cv = canvas(), layer = $('.source-pins', host), on = seen(host, '160px'), low = o.low || -0.3, H = home(o.home[0], o.home[1], low, 0.6), oc = document.createElement('canvas'), fam = getComputedStyle(el).fontFamily;
  let ink = null, acc = null, tone = null, inkS = '', accS = '', dark = 0, pin = [], disc = null, S = null, last = '';
  host.prepend(cv); oc.className = 'source-dots'; oc.setAttribute('aria-hidden', 'true'); cv.after(oc);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { S = null; last = ''; });   // the words are drawn again once the page's type has come
  const stop = frame((t, dt) => {
    if (!host.isConnected) return stop(); if (!on()) return; ready(); const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    const [cx, cy, R] = o.at(w, h); G.Rc = R;
    // it turns by itself, once in 105 s; a push by hand runs on and dies out; a tip by hand eases back
    if (!G.down) { T.va -= 2.3 * T.va * dt; T.a += T.va * dt; T.b *= Math.exp(-0.6 * dt); if (!still) T.spin = (T.spin + (dt * TAU) / 105) % TAU; }
    const lon = H.lon + T.a + T.spin, tilt = clamp(H.tilt + T.b, low - 0.4, 1.1), sl = Math.sin(lon), cl = Math.cos(lon), st = Math.sin(tilt), ct = Math.cos(tilt);
    if (!ink) { inkS = css('--ink', el); accS = css('--accent', el); ink = tint(inkS); acc = tint(accS); dark = 0.3 * ink[0] + 0.59 * ink[1] + 0.11 * ink[2] > 0.5 ? 1 : 0; tone = toneOf(ink, acc, dark); host.dataset.dark = dark; S = null; last = ''; }   // a light ink: a dark look
    const d = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(4e6 / (w * h)))), W = Math.round(w * d), Hh = Math.round(h * d), now = `${lon.toFixed(5)} ${tilt.toFixed(5)} ${W} ${Hh} ${R.toFixed(1)} ${T.demo} ${G.ok}`;
    // the drawing is made again only when something has changed
    if (now !== last && G.tried) { last = now;   // (while the picture is being made, and if the drawing is lost, nothing is written either)
      if (G.ok) { const gl = G.gl; if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
        gl.viewport(0, 0, W, Hh); gl.uniform3f(G.u.at, cx * d, Hh - cy * d, R * d); gl.uniform4f(G.u.turn, sl, cl, st, ct); gl.uniform3f(G.u.ink, ink[0], ink[1], ink[2]); gl.uniform3f(G.u.acc, acc[0], acc[1], acc[2]); gl.uniform3fv(G.u.cf, tone.f); gl.uniform3fv(G.u.ci, tone.i); gl.uniform3fv(G.u.cg, tone.g); gl.uniform3fv(G.u.cp, tone.p); gl.uniform3fv(G.u.cs, tone.s); gl.uniform1f(G.u.px, d); gl.uniform1f(G.u.dark, dark);
        gl.uniform4fv(G.u.sa, o.sa); gl.uniform4fv(G.u.sw, o.sw); gl.uniform4fv(G.u.so, o.so); gl.uniform4f(G.u.sg, o.sg[0] * clamp(R / 300, 0.55, 1), o.sg[1] * clamp(R / 260, 0.6, 1), o.sg[2], o.sg[3]); gl.drawArrays(gl.TRIANGLES, 0, 3);   // (on a small ball the grid is fainter)
      } else if (G.fail) { if (!disc) { disc = document.createElement('i'); disc.className = 'source-disc'; host.prepend(disc); } disc.style.cssText = `left:${cx - R}px;top:${cy - R}px;width:${2 * R}px;height:${2 * R}px`; } // without WebGL: the plain disc
      if (oc.width !== W || oc.height !== Hh) { oc.width = W; oc.height = Hh; } const c = oc.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, Hh);
      // what is written on the ball
      if (G.ok) { if (!S || Math.abs(S.R - R) > 0.06 * R || S.q !== d * 2) S = sheet(R, d, inkS, accS, fam, o.show);
        for (const e of S.list) { const p = e.p, z1 = -p[0] * sl + p[2] * cl, zz = p[1] * st + z1 * ct; if (zz < 0.16) continue; const X = cx + (p[0] * cl + p[2] * sl) * R, Y = cy - (p[1] * ct - z1 * st) * R; if (X < -80 || X > w + 80 || Y < -40 || Y > h + 40) continue;
          const a = e.t, b = e.u, s = e.s; c.setTransform(d * (a[0] * cl + a[2] * sl), -d * (a[1] * ct - (-a[0] * sl + a[2] * cl) * st), -d * (b[0] * cl + b[2] * sl), d * (b[1] * ct - (-b[0] * sl + b[2] * cl) * st), d * X, d * Y);
          c.globalAlpha = e.a * clamp((zz - 0.16) * 4); c.drawImage(S.cv, s.x, s.y, s.w, s.h, -s.ax, -s.ay, s.w / S.q, s.h / S.q); }
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; }
      // everybody a dot (the example crowd): a small disc where each one is, larger for more commits
      if (o.dots && T.demo) { c.fillStyle = inkS; const s = d * clamp(Math.sqrt(R / 520), 0.7, 1.15);
        for (const e of crowdDots()) { const p = e.p, z1 = -p[0] * sl + p[2] * cl, zz = p[1] * st + z1 * ct; if (zz < 0.04) continue; const X = cx + (p[0] * cl + p[2] * sl) * R, Y = cy - (p[1] * ct - z1 * st) * R; if (Y > h + 8 || X < -8 || X > w + 8) continue;
          c.globalAlpha = 0.9 * clamp(zz * 5); c.beginPath(); c.arc(X * d, Y * d, e.r * s, 0, 7); c.fill(); } c.globalAlpha = 1; } }
    // the survey marks: each lies where its place is on the ball now; on the far side and off the card it is gone
    for (const e of pin) { if (e.k < 1 && (e.wait -= dt) <= 0) e.k = Math.min(1, e.k + dt * 5);
      const p = e.p, z1 = -p[0] * sl + p[2] * cl, X = cx + (p[0] * cl + p[2] * sl) * R, Y = cy - (p[1] * ct - z1 * st) * R; let a = clamp((p[1] * st + z1 * ct - 0.22) * 30) * e.k * e.k * (3 - 2 * e.k);
      if (X < -40 || Y < -16 || X > w + 16 || Y > h + 16) a = 0;
      if (a < 0.01) { if (e.on) { e.on = false; e.el.style.opacity = 0; } continue; }
      e.on = true; e.el.style.opacity = a.toFixed(2); e.el.style.transform = `translate(${(X - 6).toFixed(1)}px, ${(Y - 10).toFixed(1)}px)`; }
  });
  const pins = () => { const named = tops().map((e) => ({ p: unit(e.la, e.lo), n: esc(e.name), who: true })), you = { p: YOU, n: 'you', you: true };
    const list = [...(T.demo && !o.dots ? EX.filter((e) => !named.some((m) => near(m.p, e.p))) : []), ...named, you];
    // a mark at the place (a small cross; yours a ring), and beside it, in a small pill, the count or the name
    layer.innerHTML = list.map((e) => `<span class="source-pin${e.you ? ' you' : e.who ? ' who' : e.n ? '' : ' lone'}"><i></i>${e.n ? `<b>${e.n}</b>` : ''}</span>`).join('');
    pin = list.map((e, i) => ({ p: e.p, el: layer.children[i], k: e.ex && !still ? 0 : 1, wait: i * 0.03, on: false })); last = ''; };
  pins();
  return { pins, look() { ink = null; }, end() { stop(); oc.remove(); if (disc) disc.remove(); layer.innerHTML = ''; } };
}

// ── the parts every layout is made of
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const HEAD = `<header class="source-say rise"><h2>${SOURCE.head}</h2></header>`, PINS = '<div class="source-pins" aria-hidden="true"></div>';
// the two switches: the layout (the loader fills it) and, beside it, the style of the globe
// when the letters of "things open to build" stand as icons: always (the owner's choice), when the sentence comes into sight, or only under the pointer
const IK = 'violet-icons', IM = ['always', 'on scroll', 'hover']; let icons = (() => { let v = null; try { v = new URLSearchParams(location.search).get('icons') || localStorage.getItem(IK); } catch { /* no store */ } return IM.includes(v) ? v : 'always'; })();
const ICONKEYS = () => `<div class="layouts source-styles source-icons" role="group" aria-label="When the letters are icons"><span>icons</span>${IM.map((m) => `<button type="button" data-icons="${m}" aria-pressed="${m === icons}">${m}</button>`).join('')}</div>`;
const KEYS = () => `<div class="source-keys"><div class="layouts" data-layouts="source"></div><div class="layouts source-styles" role="group" aria-label="Style of the globe"><span>globe</span>${STYLES.map(([id, name]) => `<button type="button" data-globe="${id}" aria-pressed="${id === T.globe}">${name}</button>`).join('')}</div><div class="layouts source-styles source-tones" role="group" aria-label="Tone of the globe"><span>tone</span>${TONES.map(([id, name]) => `<button type="button" data-tone="${id}" aria-pressed="${id === T.tone}">${name}</button>`).join('')}</div></div>`;
// a number (under it, unseen, the number it ends on: that gives it its width) and its word
const num2 = (k) => `<b class="source-n"><i>${fmt(live[k])}</i><span data-n="${k}">${still ? fmt(live[k]) : 0}</span></b>`, word = (k, icons) => { const t = (live[k] === 1 ? ONE : MANY)[k]; return icons ? `<span class="source-w" data-w="${k}" data-icons data-t="${t}">${letters(t)}</span>` : `<span class="source-w" data-w="${k}">${t}</span>`; };
// "things open to build", in the sentence (b, e): under the pointer or the focus some of its letters turn, one after
// another, into small app icons in the phone system's dot style, each in its letter's own box and on the baseline, and
// turn back when the pointer leaves. The icons are drawn here as dots on a small grid (the system's own pictures are
// 16 × 16 dots: too fine for a letter); the dot is the system's (radius 0.36 of the pitch), the pitch a seventh of the
// x-height, so an icon of seven rows is as tall as an "o" and one of ten as tall as a "d". '#' a dot, 'o' a dot that
// blinks; several frames: the picture turns. drop: rows that hang under the baseline.
const DOT = 0.36, ICON = {
  pin: [['.#.', '#.#', '#.#', '.#.', '.#.', '.#.', '.#.', '.#.', '.#.', '.#.']],
  bank: [['..o..', '.####', '#.#..', '#.#..', '.###.', '..#.#', '..#.#', '####.', '..o..']],
  globe: [['..###..', '.#.#.#.', '#..#..#', '#######', '#..#..#', '.#.#.#.', '..###..'], ['..###..', '.#..##.', '#...#.#', '#######', '#...#.#', '.#..##.', '..###..'], ['..###..', '.##..#.', '#.#...#', '#######', '#.#...#', '.##..#.', '..###..']],
  clock: [['..###..', '.#...#.', '#..#..#', '#..##.#', '#.....#', '.#...#.', '..###..']],
  chat: [['.#####.', '#.....#', '#.....#', '#.....#', '#.....#', '.#####.', '.##....', '.#.....']],
  get: [['...#...', '...#...', '.#.#.#.', '..###..', '...#...', '#.....#', '#######']],
  note: [['...##.', '...#.#', '...#.#', '...#..', '...#..', '...#..', '.###..', '####..', '####..', '.##...']],
}, DROP = { bank: 1 };
// which letter turns into what, in the order they come: i, s, o, o, b, u, d (the second i stays a letter)
const TURN = { i: ['pin'], s: ['bank'], o: ['globe', 'clock'], b: ['chat'], u: ['get'], d: ['note'] };
const icon = (name) => { const fr = ICON[name], w = fr[0][0].length, h = fr[0].length;
  const dots = (rows) => rows.map((r, y) => [...r].map((c, x) => (c === '.' ? '' : `<circle${c === 'o' ? ' class="source-bl"' : ''} cx="${x + 0.5}" cy="${y + 0.5}" r="${DOT}"/>`)).join('')).join('');
  return `<svg viewBox="${0.5 - DOT} ${0.5 - DOT} ${w - 1 + 2 * DOT} ${h - 1 + 2 * DOT}" style="--w:${(w - 1 + 2 * DOT).toFixed(2)};--h:${(h - 1 + 2 * DOT).toFixed(2)};--drop:${DROP[name] || 0}">${fr.length > 1 ? fr.map((rows, k) => `<g class="source-fr" style="--k:${k}">${dots(rows)}</g>`).join('') : dots(fr[0])}</svg>`; };
const letters = (text) => { const left = Object.fromEntries(Object.entries(TURN).map(([k, v]) => [k, [...v]])); let n = 0;
  return [...text].map((c) => { const name = left[c] && left[c].shift(); return name ? `<span class="source-lt" style="--i:${n++}"><span class="source-ch">${c}</span><span class="source-ic" aria-hidden="true">${icon(name)}</span></span>` : c; }).join(''); };
// the four figures, each in a container of its own. "things open to build" is a link to the list of them, with a round mark
const box = (k) => (k === 'issues' ? `<a class="cbox source-box source-go" href="#build">${num2(k)}${word(k)}<i class="source-arrow" aria-hidden="true"></i></a>` : `<div class="cbox source-box">${num2(k)}${word(k)}</div>`);
const boxes = (cls = '') => `<div class="source-boxes ${cls}">${SOURCE.live.map(([k]) => box(k)).join('')}</div>`;
// b: the figures inside the headline: one sentence, the numbers in soft boxes of their own
const line = (cls = ' rise') => `<header class="source-say${cls}"><h2 class="source-line">${SOURCE.head.replace(/\.$/, ':')} ${SOURCE.live.map(([k], i, all) => { const inner = `${num2(k)} ${word(k, k === 'issues')}`, end = i < all.length - 1 ? ',' : '.';
  return k === 'issues' ? `<a class="source-in source-go" href="#build" aria-label="${fmt(live[k])} ${(live[k] === 1 ? ONE : MANY)[k]}">${inner}</a>${end}` : `<span class="source-in">${inner}${end}</span>`; }).join(' ')}</h2></header>`;
// the quiet key that switches between the example and today, and the note that says which it is
const MODE = '<div class="source-mode"><button type="button" class="chip source-demo"></button><span class="source-note">an example of how it could look</span></div>';
const card = (cls = 'rise') => `<div class="media source-card source-globe ${cls}">${PINS}${MODE}<a class="key quiet source-key" href="${REPO}" rel="noopener">open the repo on github</a></div>`;
// who has written the most: a container each (a round mark with the first letter, the name, the commits), then you
const who = () => { const t = tops(); return !t.length ? '' : t.map((e) => { const inner = `<i class="source-mark" aria-hidden="true">${esc(e.name[0])}</i><b>${esc(e.name)}</b><span>${fmt(e.n)} ${e.n === 1 ? 'commit' : 'commits'}${e.at ? ' · ' + e.at : ''}</span>`;
  return e.url ? `<a class="cbox source-one" href="${e.url}" rel="noopener">${inner}</a>` : `<div class="cbox source-one">${inner}</div>`; }).join('')
  + `<a class="cbox source-one source-next" href="${REPO}" rel="noopener"><i class="source-mark" aria-hidden="true"></i><b>you?</b><span>be the next</span></a>`; };
const WHO = '';   // the row of top people under the globe is taken out (round nineteen): they have their own section

const build = {
  // h: the headline with its figures alone (the list of contributors follows it); the globe is there but not shown
  h: () => `<div class="source-b source-h">${line()}${KEYS()}${card()}${WHO}</div>`,
  a: () => `<div class="source-a">${HEAD}${KEYS()}${boxes('rise')}${card()}${WHO}</div>`,
  b: () => `<div class="source-b">${line()}${KEYS()}${card()}${WHO}</div>`,
  c: () => `<div class="source-c"><div class="source-cols"><div class="source-left"><div>${HEAD}<p class="body source-body rise">${SOURCE.body}</p>${KEYS()}</div>${boxes('rise')}</div>${card()}</div>${WHO}</div>`,
  d: () => `<div class="source-d">${HEAD}${KEYS()}<div class="source-stage rise">${card('')}${boxes('source-foot')}</div>${WHO}</div>`,
  // e: b's sentence set on the globe's own card, at its head; the half globe rises from the card's foot under it; the keys under the card
  e: () => `<div class="source-e"><div class="media source-card source-globe rise">${PINS}${line('')}<div class="source-room" aria-hidden="true"></div>${MODE}<a class="key quiet source-key" href="${REPO}" rel="noopener">open the repo on github</a></div>${KEYS()}${WHO}</div>`,
};
// where the ball lies in its card (centre and radius from the card's width and height), and where on it you stand
const phone = () => matchMedia('(max-width: 560px)').matches;
// the card is low and wide: the ball rises into it, large, and the card's foot cuts it just under its middle
// (on a phone the card is tall and the ball stands whole in it, above the key)
const half = (k) => (w, h) => (w > 1.6 * h ? [w / 2, 0.93 * h, k * h] : [w / 2, 0.09 * h + 0.44 * w, 0.44 * w]), stand = () => (phone() ? [-0.3, 0.3] : [-0.16, 0.5]);
const SET = {
  h: () => ({ at: half(0.81), home: stand() }),
  a: () => ({ at: half(0.81), home: stand() }),
  b: () => ({ at: half(0.81), home: stand() }),
  // the ball whole in a tall card
  c: () => ({ at: (w, h) => [w / 2, 0.5 * h, Math.min(0.42 * w, 0.4 * h)], home: [-0.1, 0.3] }),
  // the ball whole and large in a wide card; the row of figures lies over its foot (on a phone the row stands under the card)
  d: () => ({ at: (w, h) => (phone() ? [w / 2, 0.47 * h, Math.min(0.44 * w, 0.4 * h)] : [w / 2, 0.47 * h, Math.min(0.42 * w, 0.42 * h)]), home: [-0.1, 0.36] }),
  // the sentence stands in the card; the ball has the room under it (.source-room): on a wide card it rises large from
  // the foot, a little clear of the words; on a phone it stands whole in that room
  e: (el) => ({ at: (w, h) => { const r = $('.source-room', el), top = r ? r.offsetTop : 0.4 * h, room = h - top; return w > 1.6 * room ? [w / 2, top + 1.2 * room, 1.1 * room] : [w / 2, top + 8 + 0.44 * w, 0.44 * w]; }, home: stand() }),
};

export default {
  id: 'source',
  layouts: ['h', 'b', 'e'],
  mount(el, ctx) {
    let g = null, nums = null, close = false, cur = 'b', seenIO = null;
    const fill = () => { const w = $('.source-who', el), h = who(); if (w) { w.innerHTML = h; w.hidden = !h; } };
    const mode = () => { const b = $('.source-demo', el), n = $('.source-note', el); if (b) b.textContent = T.demo ? 'as it is today' : 'as it could look'; if (n) n.hidden = !T.demo; };
    const ask = () => askGitHub().then(() => { if (nums) nums.set(); fill(); return askPlaces(); }).then(() => g && g.pins());
    // the globe in the chosen style, in the layout that stands (the turning is kept)
    const draw = () => { if (g) g.end(); const host = $('.source-globe', el), st = STYLES.find((s) => s[0] === T.globe) || STYLES[0]; host.dataset.globe = st[0];
      $$('.source-styles button[data-globe]', el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.globe === st[0]))); g = globe(host, el, { ...SET[cur](el), ...st[2] }); };
    ctx.onLayout((v) => {
      if (g) g.end(); g = null; if (nums) nums.stop(); if (!build[v]) v = 'b'; cur = v; el.innerHTML = build[v](); draw();
      $('.source-tones', el).addEventListener('click', (e) => { const b = e.target.closest('button[data-tone]'); if (!b || b.dataset.tone === T.tone) return; setTone(b.dataset.tone); $$('.source-tones button', el).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); if (g) g.look(); });
      $('.source-styles', el).addEventListener('click', (e) => { const b = e.target.closest('button[data-globe]'); if (!b || b.dataset.globe === T.globe) return; setGlobe(b.dataset.globe); draw(); });
      $('.source-demo', el).addEventListener('click', () => { T.demo = !T.demo; mode(); fill(); g.pins(); });
      // "things open to build" goes to the list of them
      $('.source-go', el).addEventListener('click', (e) => { const to = document.getElementById('build'); if (!to) return; e.preventDefault(); to.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); });
      // the icons' setting
      { const go = el.querySelector('.source-go'), keys = el.querySelector('.source-keys'); if (keys && !el.querySelector('.source-icons')) keys.insertAdjacentHTML('beforeend', ICONKEYS());
        const put = () => { if (seenIO) { seenIO.disconnect(); seenIO = null; } go.classList.toggle('icons', icons === 'always'); if (icons === 'on scroll') { seenIO = new IntersectionObserver(([e]) => go.classList.toggle('icons', e.isIntersecting), { rootMargin: '-25% 0px -25% 0px' }); seenIO.observe(go); } };
        const row = el.querySelector('.source-icons'); if (row) row.addEventListener('click', (e) => { const b = e.target.closest('button[data-icons]'); if (!b) return; icons = b.dataset.icons; try { localStorage.setItem(IK, icons); } catch { /* private window */ } row.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); put(); }); put(); }
      nums = counter(el); mode(); fill(); if (close) ask();
    });
    // GitHub is asked, and the land painted, only when the section is about to be seen (GitHub's public API allows few
    // calls an hour; the painting takes a few hundredths of a second)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { close = true; io.disconnect(); ask(); (window.requestIdleCallback || setTimeout)(ready); } }, { rootMargin: '100% 0px' }); io.observe(el);
    ctx.onLook(() => { if (g) g.look(); });
  },
};
