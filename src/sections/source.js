// The project: Violet is built in the open. Its three parts (the apps, the OS, the hardware), the numbers as the
// repository has them now, and the world with the people who build it.
// The globe is made of dots, like the phone system's own pictures: the land as round dots on an even grid over the
// sphere (src/land.json), the sea empty, nothing drawn round it. It sways slowly, can be dragged, and comes back to the
// side where you are. Where you are is an empty ring with your city on a chip: nobody builds there yet.
// Layouts, all from the design system's parts: a "card" (one very large picture card with the globe, three boxes under
// it), b "tall" (the words at the left, a tall card at the right that cuts the globe to an arc), c "parts" (three tall
// cards with a dot drawing each, the globe small in a round card beside the headline).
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
const home = (hx, hy) => { const cl = Math.cos(HERE[0] * RAD), at = Math.asin(clamp(hx / Math.max(cl, 0.2), -0.95, 0.95)), y = Math.sin(HERE[0] * RAD), z = cl * Math.cos(at), rho = Math.hypot(y, z) || 1;
  return { lon: at - HERE[1] * RAD, tilt: clamp(Math.atan2(y, z) - Math.asin(clamp(hy / rho, -1, 1)), -0.3, 0.6) }; };

// the numbers, as the repository has them now (kept for the visit, so a reload does not ask again)
const live = { people: SOURCE.counts.people[0], open: SOURCE.counts.open[0] };
const get = (path) => { const k = 'violet-gh:' + path; try { const s = JSON.parse(sessionStorage.getItem(k) || 'null'); if (s && Date.now() - s.t < 6e5) return Promise.resolve(s.d); } catch { /* no store */ }
  return fetch(API + path, { headers: { Accept: 'application/vnd.github+json' } }).then((r) => (r.ok ? r.json() : null)).then((d) => { try { if (d) sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), d: Array.isArray(d) ? d.map((x) => ({ login: x && x.login })) : { open_issues_count: d.open_issues_count } })); } catch { /* full */ } return d; }).catch(() => null); };
let counts = null;

// ── the globe on a 2D canvas that fills its card. o.at(w, h) → [centre x, centre y, radius] in CSS pixels;
//    o.home: where on the ball your place stands when it is left alone; o.label: the chip that names your city;
//    o.ball: the ball is drawn as a soft round shape under the dots.
function globe(cv, el, o) {
  const c = cv.getContext('2d'), on = seen(cv, '120px'), H = home(o.home[0], o.home[1]); let col = null, down = false, lx = 0, ly = 0, lt = 0, Rc = 200;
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
    const lon = H.lon + T.a + (still ? 0 : 0.3 * Math.sin((t * TAU) / 52)), tilt = clamp(H.tilt + T.b, -0.7, 1.1);
    const sl = Math.sin(lon), cl = Math.cos(lon), st = Math.sin(tilt), ct = Math.cos(tilt);
    c.clearRect(0, 0, w, h);
    // the ball: a soft round shape, no line round it (in the round card the card itself is the ball)
    if (o.ball) { c.globalAlpha = 0.05; c.fillStyle = col.ink; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); }
    // the land: a round dot for each point, smaller and fainter toward the edge of the ball. Four strengths, one path each.
    const pitch = R * 2 * RAD, r0 = clamp(pitch * 0.23, 1.15 * d, 4.2 * d), far = r0 + 1, P = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < DOTS.length; i += 3) { const x = DOTS[i], y = DOTS[i + 1], z = DOTS[i + 2], z1 = -x * sl + z * cl, Z = y * st + z1 * ct; if (Z < 0.04) continue;
      const X = cx + (x * cl + z * sl) * R, Y = cy - (y * ct - z1 * st) * R; if (X < -far || Y < -far || X > w + far || Y > h + far) continue;
      const r = r0 * (0.32 + 0.68 * Z), p = P[Math.min(3, (Z * 4) | 0)]; p.moveTo(X + r, Y); p.arc(X, Y, r, 0, TAU); }
    c.fillStyle = col.ink; for (let k = 0; k < 4; k++) { c.globalAlpha = 0.16 + 0.1 * k; c.fill(P[k]); }
    // the people and you: where each is on the ball now
    const see = (p) => { const z1 = -p[0] * sl + p[2] * cl; return [cx + (p[0] * cl + p[2] * sl) * R, cy - (p[1] * ct - z1 * st) * R, p[1] * st + z1 * ct]; };
    const rp = Math.max(r0 * 1.7, 3 * d), ry = Math.max(r0 * 2.7, 6 * d), marks = [];
    if (T.demo) for (const e of EX) { const [X, Y, Z] = see(e.p), a = clamp((Z - 0.06) * 5); if (a > 0) marks.push([X, Y, a, rp * (0.5 + 0.5 * Z), e.ph]); }
    const [yx, yy, yz] = see(YOU), ya = clamp((yz - 0.1) * 5);
    if (o.label) { const la = clamp((yz - 0.3) * 5); o.label.style.opacity = la; if (la > 0) o.label.style.transform = `translate(${((yx + ry) / d + 8).toFixed(1)}px, ${(yy / d).toFixed(1)}px) translateY(-50%)`; }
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

// ── the small drawings of the three parts, made of the same dots: a field of 26 × 26 places, a dot where the picture is
const N = 26, round = (u, v) => (u - 2) ** 2 + (v - 2) ** 2 <= 5, body = (x, y) => { if (x < 0 || y < 0 || x > 11 || y > 25) return false; const u = Math.min(x, 11 - x), v = Math.min(y, 25 - y); return u >= 3 || v >= 3 || (3 - u) ** 2 + (3 - v) ** 2 <= 10; };
const FIG = {
  // the apps: four by four round tiles
  apps: (x, y) => x % 7 < 5 && y % 7 < 5 && round(x % 7, y % 7),
  // the OS: bars lying on one another, the ends round
  os: (x, y) => y % 7 < 5 && round(Math.min(x, N - 1 - x, 2), y % 7),
  // the hardware: the outline of the phone, 75 : 164
  hardware: (x, y) => body(x, y) && !(body(x - 1, y) && body(x + 1, y) && body(x, y - 1) && body(x, y + 1)),
};
function figure(cv, el) {
  const c = cv.getContext('2d'), is = FIG[cv.dataset.fig];
  const draw = () => { const { w } = fit(cv); if (!w) return; const p = w / N, r = p * 0.31; c.clearRect(0, 0, w, w); c.fillStyle = css('--ink', el); c.globalAlpha = 0.46; c.beginPath();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (is(x, y)) { const X = (x + 0.5) * p, Y = (y + 0.5) * p; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU); } c.fill(); };
  new ResizeObserver(draw).observe(cv); return draw;
}

// ── the parts every layout is made of
const H2 = `<h2>${SOURCE.head}</h2>`, KEYS = '<div class="layouts" data-layouts="source"></div>', BODY = `<p class="body">${SOURCE.body}</p>`;
const FIGS = ['apps', 'os', 'hardware'];
const parts = (as) => `<ul class="source-parts ${as}">${SOURCE.ways.map(([n, s], i) => (as === 'cards'
  ? `<li class="media rise" style="--d:${i * 70}ms"><canvas data-fig="${FIGS[i]}" aria-hidden="true"></canvas><h3>${n}</h3><p>${s}</p></li>`
  : `<li class="cbox"><h3>${n}</h3><p>${s}</p></li>`)).join('')}</ul>`;
const count = (k) => `<span class="chip"><span><b data-n="${k}">${live[k]}</b> ${SOURCE.counts[k][1]}</span></span>`;
const you = () => `<span class="chip"><span>${CITY ? `you: <b>${CITY}</b>, nobody yet` : 'near you: nobody yet'}</span></span>`;
const demo = () => `<button type="button" class="chip source-demo" aria-pressed="${T.demo}">as it could look</button>`;
const nums = (more = '') => `<div class="source-nums">${count('people')}${count('open')}${you()}${more}</div>`;
const repo = () => `<a class="key" href="${REPO}" rel="noopener">open the repo on github</a>`;
const CANVAS = '<canvas role="img" aria-label="The Earth, made of dots and turning slowly. Drag to turn it."></canvas>', NAME = `<span class="chip source-here" aria-hidden="true">${CITY || 'you'}</span>`;

const build = {
  // card: the headline and the text, then one very large card with the globe (the numbers lie on it), three boxes, the key
  a: () => `<div class="source-a"><div class="sec-head keyed rise">${H2}${KEYS}${BODY}</div>
    <div class="media source-card rise">${CANVAS}${NAME}${nums()}${demo()}</div>${parts('row')}<div class="source-go">${repo()}</div></div>`,
  // tall: the words and the three boxes at the left; at the right a tall card that cuts the globe to a large arc
  b: () => `<div class="source-b"><div class="source-words"><h2 class="rise">${SOURCE.head}</h2>${BODY}${parts('stack')}<div class="source-go">${repo()}${KEYS}</div></div>
    <div class="source-pic rise"><div class="media source-card">${CANVAS}${NAME}${nums()}${demo()}</div></div></div>`,
  // parts: the three parts as tall cards with a dot drawing each; the globe small, in a round card beside the headline
  c: () => `<div class="source-c"><div class="source-top"><div class="source-words rise">${H2}${nums(demo())}${BODY}</div>
      <div class="source-round rise"><div class="media source-card">${CANVAS}</div>${NAME}</div></div>
    ${parts('cards')}<div class="source-tabs">${SOURCE.ways.map(([n], i) => `<button type="button" class="chip" aria-pressed="${!i}">${n.toLowerCase()}</button>`).join('')}</div>
    <div class="source-go">${repo()}${KEYS}</div></div>`,
};
// where the ball lies in its card (centre and radius from the card's width and height), and where on it you stand
const SET = {
  a: { at: (w, h) => [w / 2, w < h ? h * 0.415 : h / 2, Math.min(w, h) * (w < h ? 0.41 : 0.42)], home: [-0.16, 0.36], ball: true },
  // the card shows the ball's upper left quarter: its centre is in the card's lower right corner
  b: { at: (w, h) => [w, h - w * 0.1, w * 1.02], home: [-0.5, 0.45], ball: true },
  c: { at: (w, h) => [w / 2, h / 2, Math.min(w, h) / 2], home: [-0.14, 0.34] },
};

export default {
  id: 'source',
  layouts: ['a', 'b', 'c'],
  mount(el, ctx) {
    let g = null, figs = [], near = false;
    const numbers = () => { for (const k of ['people', 'open']) $$(`[data-n="${k}"]`, el).forEach((n) => { n.textContent = live[k]; }); };
    ctx.onLayout((v) => {
      if (g) g.stop(); if (!build[v]) v = 'a'; el.innerHTML = build[v]();
      g = globe($('.source-card canvas', el), el, { ...SET[v], label: $('.source-here', el) });
      figs = $$('canvas[data-fig]', el).map((cv) => figure(cv, el));
      $('.source-demo', el).addEventListener('click', (e) => { T.demo = !T.demo; e.currentTarget.setAttribute('aria-pressed', T.demo); });
      // on a phone the three cards are a row moved sideways: the chips under it name them, the one in view is on
      const row = $('.source-parts.cards', el), tabs = $$('.source-tabs .chip', el);
      if (row) { const cards = [...row.children], io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && row.scrollWidth > row.clientWidth + 2) tabs.forEach((b, i) => b.setAttribute('aria-pressed', cards[i] === e.target)); }), { root: row, threshold: 0.7 });
        cards.forEach((li) => io.observe(li)); tabs.forEach((b, i) => b.addEventListener('click', () => row.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: still ? 'auto' : 'smooth' }))); }
      numbers(); if (near) ask();
    });
    // GitHub is asked only when the section is about to be seen (its public API allows few calls an hour)
    const ask = () => { counts = counts || Promise.all([get(''), get('/contributors?per_page=100')]).then(([d, p]) => { if (d && d.open_issues_count != null) live.open = d.open_issues_count; if (Array.isArray(p) && p.length) live.people = p.length; });
      counts.then(numbers); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; io.disconnect(); ask(); } }, { rootMargin: '100% 0px' }); io.observe(el);
    ctx.onLook(() => { if (g) g.look(); requestAnimationFrame(() => figs.forEach((f) => f())); });
  },
};
