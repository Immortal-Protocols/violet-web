// The project: an operating system built by a crowd. The numbers are the picture: how many people have written it, how
// many pull requests, commits, open things, stars and forks, asked live from GitHub (kept for the visit; the numbers in
// content.js stand until the answer comes, and stay if it does not). They count up once, when they come into view.
// The globe is made of dots, like the phone system's own pictures: the land as round dots on an even grid over the
// sphere (src/land.json), the sea empty. It sways slowly, can be dragged, and comes back to the side where you are.
// Where you are is an empty ring with a chip beside it: you are not on it yet. The next section says "We need you."
// Layouts: a "statement" (the words centred, six boxes with a number each, a low wide card with the globe as a horizon),
// b "globe" (one very large card: the headline in it, the ball whole, the numbers as pills at its right edge),
// c "type" (no globe: the six numbers as very large type, three chips that open the three parts).
import './source.css';
import LAND from '../land.json';
import { SOURCE } from '../content.js';
import { $, $$, clamp, lerp, smooth, still, css, frame, seen, fit, REPO } from '../kit.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2, API = 'https://api.github.com/repos/Immortal-Protocols/VioletOS';
const unit = (lat, lon) => { const k = Math.cos(lat * RAD); return [k * Math.sin(lon * RAD), Math.sin(lat * RAD), k * Math.cos(lon * RAD)]; };
// the land: one point for every 2° of the sphere that is not sea (tenths of a degree: latitude, longitude)
const DOTS = new Float32Array((LAND.length / 2) * 3); for (let i = 0; i < LAND.length; i += 2) DOTS.set(unit(LAND[i] / 10, LAND[i + 1] / 10), (i / 2) * 3);

// where you are, as near as the clock's zone says
const ZONES = { 'Europe/Berlin': [52.5, 13.4, 'Berlin'], 'Europe/London': [51.5, -0.1, 'London'], 'Europe/Paris': [48.9, 2.4, 'Paris'], 'Europe/Amsterdam': [52.4, 4.9, 'Amsterdam'], 'Europe/Brussels': [50.8, 4.4, 'Brussels'], 'Europe/Madrid': [40.4, -3.7, 'Madrid'], 'Europe/Rome': [41.9, 12.5, 'Rome'], 'Europe/Zurich': [47.4, 8.5, 'Zurich'], 'Europe/Vienna': [48.2, 16.4, 'Vienna'], 'Europe/Prague': [50.1, 14.4, 'Prague'], 'Europe/Budapest': [47.5, 19, 'Budapest'], 'Europe/Copenhagen': [55.7, 12.6, 'Copenhagen'], 'Europe/Oslo': [59.9, 10.8, 'Oslo'], 'Europe/Stockholm': [59.3, 18.1, 'Stockholm'], 'Europe/Helsinki': [60.2, 24.9, 'Helsinki'], 'Europe/Dublin': [53.3, -6.3, 'Dublin'], 'Europe/Lisbon': [38.7, -9.1, 'Lisbon'], 'Europe/Athens': [38, 23.7, 'Athens'], 'Europe/Warsaw': [52.2, 21, 'Warsaw'], 'Europe/Kyiv': [50.5, 30.5, 'Kyiv'], 'Europe/Kiev': [50.5, 30.5, 'Kyiv'], 'Europe/Istanbul': [41, 29, 'Istanbul'], 'Europe/Moscow': [55.8, 37.6, 'Moscow'],
  'America/New_York': [40.7, -74, 'New York'], 'America/Chicago': [41.9, -87.6, 'Chicago'], 'America/Denver': [39.7, -105, 'Denver'], 'America/Phoenix': [33.4, -112.1, 'Phoenix'], 'America/Los_Angeles': [34.1, -118.2, 'Los Angeles'], 'America/Anchorage': [61.2, -149.9, 'Anchorage'], 'Pacific/Honolulu': [21.3, -157.9, 'Honolulu'], 'America/Toronto': [43.7, -79.4, 'Toronto'], 'America/Vancouver': [49.3, -123.1, 'Vancouver'], 'America/Mexico_City': [19.4, -99.1, 'Mexico City'], 'America/Sao_Paulo': [-23.6, -46.6, 'São Paulo'], 'America/Bogota': [4.7, -74.1, 'Bogotá'], 'America/Lima': [-12, -77, 'Lima'], 'America/Santiago': [-33.4, -70.7, 'Santiago'], 'America/Argentina/Buenos_Aires': [-34.6, -58.4, 'Buenos Aires'],
  'Asia/Tokyo': [35.7, 139.7, 'Tokyo'], 'Asia/Seoul': [37.6, 127, 'Seoul'], 'Asia/Shanghai': [31.2, 121.5, 'Shanghai'], 'Asia/Hong_Kong': [22.3, 114.2, 'Hong Kong'], 'Asia/Taipei': [25, 121.6, 'Taipei'], 'Asia/Singapore': [1.4, 103.8, 'Singapore'], 'Asia/Kolkata': [19.1, 72.9, 'Mumbai'], 'Asia/Calcutta': [19.1, 72.9, 'Mumbai'], 'Asia/Karachi': [24.9, 67, 'Karachi'], 'Asia/Dhaka': [23.8, 90.4, 'Dhaka'], 'Asia/Dubai': [25.2, 55.3, 'Dubai'], 'Asia/Riyadh': [24.7, 46.7, 'Riyadh'], 'Asia/Jerusalem': [32.1, 34.8, 'Tel Aviv'], 'Asia/Tehran': [35.7, 51.4, 'Tehran'], 'Asia/Jakarta': [-6.2, 106.8, 'Jakarta'], 'Asia/Bangkok': [13.8, 100.5, 'Bangkok'], 'Asia/Ho_Chi_Minh': [10.8, 106.7, 'Ho Chi Minh City'], 'Asia/Manila': [14.6, 121, 'Manila'],
  'Africa/Lagos': [6.5, 3.4, 'Lagos'], 'Africa/Cairo': [30, 31.2, 'Cairo'], 'Africa/Nairobi': [-1.3, 36.8, 'Nairobi'], 'Africa/Johannesburg': [-26.2, 28, 'Johannesburg'], 'Australia/Sydney': [-33.9, 151.2, 'Sydney'], 'Australia/Melbourne': [-37.8, 145, 'Melbourne'], 'Australia/Brisbane': [-27.5, 153, 'Brisbane'], 'Australia/Perth': [-31.9, 115.9, 'Perth'], 'Pacific/Auckland': [-36.8, 174.8, 'Auckland'] };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* no zone */ }
const HERE = ZONES[zone] || [28, -new Date().getTimezoneOffset() / 4, ''], YOU = unit(HERE[0], HERE[1]), CITY = HERE[2].toLowerCase();
// how it could look when many build it: places only, for judging the picture
const EX = [[37.8, -122.4], [40.7, -74], [51.5, -0.1], [52.5, 13.4], [48.9, 2.4], [59.3, 18.1], [41, 29], [6.5, 3.4], [-1.3, 36.8], [19.1, 72.9], [12.97, 77.6], [1.4, 103.8], [35.7, 139.7], [37.6, 127], [-33.9, 151.2], [-23.6, -46.6], [19.4, -99.1], [43.7, -79.4], [30, 31.2], [55.8, 37.6], [31.2, 121.5], [-34.6, -58.4]].map(([a, b], i) => ({ p: unit(a, b), ph: (i * 0.37) % 1 })).filter((e) => e.p[0] * YOU[0] + e.p[1] * YOU[1] + e.p[2] * YOU[2] < 0.9986); // not the one where you are: nobody is there yet

// what stays as the layout is changed: how far the ball has been turned by hand, and whether the example places show
const T = { a: 0, b: 0, va: 0, idle: 9, demo: false };
// how the ball has to be turned so that your place stands at (hx, hy) on it (the ball's radius is 1, up is +)
const home = (hx, hy, lo = -0.3, hi = 0.6) => { const cl = Math.cos(HERE[0] * RAD), at = Math.asin(clamp(hx / Math.max(cl, 0.2), -0.95, 0.95)), y = Math.sin(HERE[0] * RAD), z = cl * Math.cos(at), rho = Math.hypot(y, z) || 1;
  return { lon: at - HERE[1] * RAD, tilt: clamp(Math.atan2(y, z) - Math.asin(clamp(hy / rho, -1, 1)), lo, hi) }; };

// ── the numbers. What is counted is listed in content.js (SOURCE.live), with the numbers that stand until GitHub answers.
const LIVE = SOURCE.live, live = Object.fromEntries(LIVE.map(([k, n]) => [k, n])), fmt = (n) => Math.round(n).toLocaleString('en-US');
// one question to GitHub, kept for the visit (ten minutes; an older answer is used again if the new one does not come).
// read(response, json) → the small thing that is kept
const get = (path, read) => { const k = 'violet-gh2:' + path; let old = null;
  try { old = JSON.parse(sessionStorage.getItem(k) || 'null'); if (old && Date.now() - old.t < 6e5) return Promise.resolve(old.d); } catch { /* no store */ }
  return fetch(API + path, { headers: { Accept: 'application/vnd.github+json' } }).then((r) => (r.ok ? r.json().then((j) => read(r, j)) : null))
    .then((d) => { if (d == null) return old ? old.d : null; try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), d })); } catch { /* full */ } return d; }).catch(() => (old ? old.d : null)); };
// how many there are of something asked for one at a time: the number of the last page in the Link header; without it, 0 or 1
const pages = (r, j) => { const m = /[?&]page=(\d+)>;\s*rel="last"/.exec(r.headers.get('Link') || ''); return m ? +m[1] : Array.isArray(j) ? j.length : null; };
const num = (v) => (typeof v === 'number' && v >= 0 ? v : null);
let counts = null;
const askGitHub = () => (counts = counts || Promise.all([
  get('', (r, j) => ({ issues: num(j.open_issues_count), stars: num(j.stargazers_count), forks: num(j.forks_count) })),
  get('/contributors?per_page=100', (r, j) => (Array.isArray(j) && j.length ? j.length : null)),
  get('/pulls?state=all&per_page=1', pages), get('/commits?per_page=1', pages),
]).then(([repo, contributors, pulls, commits]) => { const got = { ...(repo || {}), contributors, pulls, commits }; for (const k in live) if (num(got[k]) != null) live[k] = got[k]; }).catch(() => {}));
// a number counts up once, when it first comes into view (600 ms, eased); an answer that comes later moves it on from where it stands
function counter(root) {
  const list = $$('[data-n]', root).map((n) => ({ n, k: n.dataset.n, v: 0, to: still ? null : 0, seen: still, stop: null }));
  // the longest number, in digits, for type that is sized to fit its column
  const len = () => root.style.setProperty('--len', Math.max(3, ...list.map((e) => { const s = fmt(live[e.k]); return s.replace(/,/g, '').length + 0.4 * (s.length - s.replace(/,/g, '').length); })));
  // (a number that begins with a 1 is marked, so that its thin flag, not its air, stands on the left edge)
  const show = (e) => { const s = fmt(e.v); e.n.textContent = s; e.n.classList.toggle('one', s[0] === '1'); };
  const put = (e) => { const to = live[e.k]; if (!e.seen || e.to === to) return; e.to = to; if (e.stop) e.stop(); if (still) { e.v = to; return show(e); }
    const from = e.v, t0 = performance.now(); e.stop = frame(() => { const u = clamp((performance.now() - t0) / 600); e.v = u < 1 ? lerp(from, to, 1 - (1 - u) ** 3) : to; show(e); if (u >= 1) { e.stop(); e.stop = null; } }); };
  const io = new IntersectionObserver((es) => es.forEach((x) => { if (!x.isIntersecting) return; io.unobserve(x.target); const e = list.find((l) => l.n === x.target); e.seen = true; put(e); }), { threshold: 0.5 });
  list.forEach((e) => (still ? put(e) : io.observe(e.n))); len();
  return { set() { len(); list.forEach(put); }, stop() { io.disconnect(); list.forEach((e) => e.stop && e.stop()); } };
}

// ── the globe on a 2D canvas that fills its card. o.at(w, h) → [centre x, centre y, radius] in CSS pixels;
//    o.home: where on the ball your place stands when it is left alone; o.label: the chip that lies beside your place;
//    o.ball: the ball is drawn as a soft round shape under the dots; o.max: the largest a dot of land gets (4.2 px);
//    o.low: how far the ball may be tipped back to bring your place up (for a card that shows only the ball's top).
function globe(cv, el, o) {
  const c = cv.getContext('2d'), on = seen(cv, '120px'), low = o.low || -0.3, H = home(o.home[0], o.home[1], low, 0.6); let col = null, down = false, lx = 0, ly = 0, lt = 0, Rc = 200, lw = 0;
  // while the finger is down the ball is the finger; let go, it runs on and dies out
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; down = true; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; T.va = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* gone */ } });
  cv.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - lx, dy = e.clientY - ly, dt = Math.max(4, e.timeStamp - lt) / 1000, a = dx / Rc; lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
    T.a += a; T.va = lerp(T.va, clamp(a / dt, -5, 5), 0.5); if (e.pointerType === 'mouse') T.b = clamp(T.b + dy / Rc, -0.9, 0.9); });
  const up = (e) => { if (!down) return; down = false; T.idle = 0; if (still || e.timeStamp - lt > 90) T.va = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const stop = frame((t, dt) => {
    if (!cv.isConnected) return stop(); if (!on()) return; const { w, h, d } = fit(cv); if (!w || !h) return;
    if (!col) col = { ink: css('--ink', el), acc: css('--accent', el) };
    const [ax, ay, ar] = o.at(w / d, h / d), cx = ax * d, cy = ay * d, R = ar * d; Rc = ar;
    // left alone for a while, it eases back to the side where you are (one soft spring, no bounce)
    if (!down) { T.idle += dt; const g = still ? 0 : smooth((T.idle - 1.4) / 2.6); T.va += (-1.3 * g * T.a - 2.3 * T.va) * dt; T.a += T.va * dt; T.b *= Math.exp(-1.1 * g * dt);
      if (T.a > Math.PI) T.a -= TAU; else if (T.a < -Math.PI) T.a += TAU; }
    const lon = H.lon + T.a + (still ? 0 : 0.3 * Math.sin((t * TAU) / 52)), tilt = clamp(H.tilt + T.b, low - 0.4, 1.1);
    const sl = Math.sin(lon), cl = Math.cos(lon), st = Math.sin(tilt), ct = Math.cos(tilt);
    c.clearRect(0, 0, w, h);
    // the ball: a soft round shape, no line round it (in the round card the card itself is the ball)
    if (o.ball) { c.globalAlpha = 0.05; c.fillStyle = col.ink; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); }
    // the land: a round dot for each point, smaller and fainter toward the edge of the ball. Four strengths, one path each.
    const pitch = R * 2 * RAD, r0 = clamp(pitch * 0.23, 1.15 * d, (o.max || 4.2) * d), far = r0 + 1, P = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < DOTS.length; i += 3) { const x = DOTS[i], y = DOTS[i + 1], z = DOTS[i + 2], z1 = -x * sl + z * cl, Z = y * st + z1 * ct; if (Z < 0.04) continue;
      const X = cx + (x * cl + z * sl) * R, Y = cy - (y * ct - z1 * st) * R; if (X < -far || Y < -far || X > w + far || Y > h + far) continue;
      const r = r0 * (0.32 + 0.68 * Z), p = P[Math.min(3, (Z * 4) | 0)]; p.moveTo(X + r, Y); p.arc(X, Y, r, 0, TAU); }
    c.fillStyle = col.ink; for (let k = 0; k < 4; k++) { c.globalAlpha = 0.16 + 0.1 * k; c.fill(P[k]); }
    // the people and you: where each is on the ball now
    const see = (p) => { const z1 = -p[0] * sl + p[2] * cl; return [cx + (p[0] * cl + p[2] * sl) * R, cy - (p[1] * ct - z1 * st) * R, p[1] * st + z1 * ct]; };
    const rp = Math.max(r0 * 1.7, 3 * d), ry = Math.max(r0 * 2.7, 6 * d), marks = [];
    if (T.demo) for (const e of EX) { const [X, Y, Z] = see(e.p), a = clamp((Z - 0.06) * 5); if (a > 0) marks.push([X, Y, a, rp * (0.5 + 0.5 * Z), e.ph]); }
    const [yx, yy, yz] = see(YOU), ya = clamp((yz - 0.1) * 5);
    // the chip beside your ring: at its right, or at its left where the card ends
    if (o.label) { const la = clamp((yz - 0.3) * 5), x = (yx + ry) / d + 8; lw = lw || o.label.offsetWidth; o.label.style.opacity = la;
      if (la > 0) o.label.style.transform = `translate(${clamp(x + lw > w / d - 12 && (yx - ry) / d - 8 - lw >= 8 ? (yx - ry) / d - 8 - lw : x, 8, Math.max(8, w / d - lw - 8)).toFixed(1)}px, ${(yy / d).toFixed(1)}px) translateY(-50%)`; }
    // each stands in a small clearing of its own, so that no dot of land touches it
    c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.beginPath();
    for (const [X, Y, , r] of marks) { c.moveTo(X + r + 2 * d, Y); c.arc(X, Y, r + 2 * d, 0, TAU); } if (ya > 0) { c.moveTo(yx + ry + 2.5 * d, yy); c.arc(yx, yy, ry + 2.5 * d, 0, TAU); } c.fill();
    c.globalCompositeOperation = 'source-over'; c.fillStyle = c.strokeStyle = col.acc;
    // a person: a disc in the accent; now and then one soft ring goes out from it, slowly
    for (const [X, Y, a, r, ph] of marks) { c.globalAlpha = a; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill();
      if (!still) { const u = (((t / 12 + ph) % 1) * 12) / 3.6; if (u < 1) { const e = 1 - (1 - u) ** 3; c.globalAlpha = a * (1 - u) ** 2 * 0.5; c.lineWidth = 1.25 * d; c.beginPath(); c.arc(X, Y, r * (1.5 + 3.4 * e), 0, TAU); c.stroke(); } } }
    // you: an empty ring
    if (ya > 0) { c.globalAlpha = ya; c.lineWidth = 1.5 * d; c.beginPath(); c.arc(yx, yy, ry - 0.75 * d, 0, TAU); c.stroke(); }
    c.globalAlpha = 1;
  });
  return { stop, look() { col = null; } };
}

// ── the parts every layout is made of
const H2 = `<h2>${SOURCE.head}</h2>`, KEYS = '<div class="layouts" data-layouts="source"></div>', BODY = `<p class="body">${SOURCE.body}</p>`;
const facts = (cls, box = '') => `<ul class="${cls}">${LIVE.map(([k, , words]) => `<li${box}><b data-n="${k}">${still ? fmt(live[k]) : 0}</b><span>${words}</span></li>`).join('')}</ul>`;
const demo = () => `<button type="button" class="chip source-demo" aria-pressed="${T.demo}">as it could look</button>`;
const repo = (cls = 'key') => `<a class="${cls}" href="${REPO}" rel="noopener">open the repo on github</a>`;
const CANVAS = '<canvas role="img" aria-label="The Earth, made of dots and turning slowly. Drag to turn it."></canvas>';
const YOURS = `<span class="chip source-here" aria-hidden="true">${CITY ? `you: ${CITY}, not on it yet` : 'you: not on it yet'}</span>`;

const build = {
  // statement: the words centred; six boxes in a row, a number each; one low, wide card with the globe as a horizon,
  // your place on it, and the key laid over its lower right
  a: () => `<div class="source-a"><header class="source-say rise">${H2}${BODY}${KEYS}</header>
    ${facts('source-facts rise', ' class="cbox"')}
    <div class="media source-card rise">${CANVAS}${YOURS}${demo()}${repo('key source-key')}</div></div>`,
  // globe: one very large card with the headline in it at the upper left, the ball whole, and the six numbers as
  // pills down its right edge; the text and the key under it
  b: () => `<div class="source-b"><div class="media source-card rise">${CANVAS}${H2}${YOURS}${demo()}${facts('source-pills')}</div>
    <div class="source-under">${BODY}<div class="source-go">${KEYS}${repo()}</div></div></div>`,
  // type: the headline small; the six numbers as very large type, three to a row; three chips that open the three parts
  c: () => `<div class="source-c"><header class="source-small rise">${H2}${KEYS}</header>
    ${facts('source-big')}
    <div class="source-ways"><div class="source-tabs">${SOURCE.ways.map(([n]) => `<button type="button" class="chip" aria-pressed="false">${n.toLowerCase()}</button>`).join('')}${repo('key quiet small')}</div>
      <div class="source-open" aria-live="polite"><div><div class="cbox"><p></p></div></div></div></div></div>`,
};
// where the ball lies in its card (centre and radius from the card's width and height), and where on it you stand
const SET = {
  // the card is low and wide: the ball rises into it, large, and the card's foot cuts it below its middle
  // (on a phone the card is tall and the ball stands whole in it, above the key)
  a: () => ({ at: (w, h) => (w > 1.6 * h ? [w / 2, 0.14 * h + 0.3 * w, 0.3 * w] : [w / 2, 0.09 * h + 0.44 * w, 0.44 * w]), home: matchMedia('(max-width: 560px)').matches ? [-0.42, 0.3] : [-0.2, 0.42], ball: true }),
  // the ball whole: on a wide card left of the middle, clear of the pills; on a tall one between the headline and the pills
  b: (el) => { const h2 = $('.source-card h2', el), pills = $('.source-pills', el);
    return { at: (w, h) => { if (w > 1.2 * h) return [w * 0.44, h * 0.57, h * 0.37]; const a = h2.offsetTop + h2.offsetHeight, b = pills.offsetTop; return [w / 2, (a + b) / 2, Math.min(w * 0.44, (b - a) / 2 - 20)]; }, home: matchMedia('(max-width: 560px)').matches ? [-0.42, 0.3] : [-0.16, 0.36], ball: true }; },
};

export default {
  id: 'source',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    let g = null, nums = null, near = false;
    const ask = () => askGitHub().then(() => nums && nums.set());
    ctx.onLayout((v) => {
      if (g) g.stop(); g = null; if (nums) nums.stop(); if (!build[v]) v = 'a'; el.innerHTML = build[v]();
      const cv = $('.source-card canvas', el);
      if (cv) { g = globe(cv, el, { ...SET[v](el), label: $('.source-here', el) });
        $('.source-demo', el).addEventListener('click', (e) => { T.demo = !T.demo; e.currentTarget.setAttribute('aria-pressed', T.demo); }); }
      // c: a chip opens its part's sentence in the box under the row; pressed again, it closes
      const tabs = $$('.source-tabs .chip', el), fold = $('.source-open', el);
      tabs.forEach((b, i) => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') === 'true'; tabs.forEach((t) => t.setAttribute('aria-pressed', t === b && !on));
        if (!on) $('p', fold).textContent = SOURCE.ways[i][1]; fold.classList.toggle('on', !on); }));
      nums = counter(el); if (near) ask();
    });
    // GitHub is asked only when the section is about to be seen (its public API allows few calls an hour)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; io.disconnect(); ask(); } }, { rootMargin: '100% 0px' }); io.observe(el);
    ctx.onLook(() => { if (g) g.look(); });
  },
};
