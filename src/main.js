import { createPhone, SOC, TAGS, TH, ALERTS } from './phone.js';
import { BY } from './inside.js';
import { ground } from './ground.js';
import { onLook, lookPanel, SCANS } from './look.js';
import { scenes } from './scenes.js';
import DOTS from './dots.json';
import LAND from './land.json';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// ── The system's own dot pictures (from the phone's design system), playing as they do on Home ─────────────────
function dotPicture(cv, name, inkVar) {
  const ic = DOTS.icons[name]; if (!ic) return; const frames = ic.frames, N = DOTS.grid, c = cv.getContext('2d');
  let size = 0, f = 0, timer = 0, seen = false;
  function draw(i = f) {
    const s = Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (!s) return; if (s !== size) { cv.width = cv.height = size = s; }
    c.clearRect(0, 0, s, s); c.fillStyle = css(inkVar); const p = s / N, r = p * DOTS.dot.round.radius, fr = frames[i];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fr[y][x] === '#') { c.beginPath(); c.arc((x + 0.5) * p, (y + 0.5) * p, r, 0, 7); c.fill(); }
  }
  function play() { clearTimeout(timer); if (!seen || still || frames.length < 2) return draw(0); f = (f + 1) % frames.length; draw(f);
    const n = frames.length, hold = (1000 / ic.fps) * (1 + 2.2 * Math.pow(f / n, 3)); timer = setTimeout(play, f === 0 ? 2600 : hold); }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) play(); else clearTimeout(timer); }, { threshold: 0.2 }).observe(cv);
  new ResizeObserver(() => draw()).observe(cv); onLook(() => requestAnimationFrame(() => draw()));
}

// ── Content that is data ─────────────────────────────────────────────────────────────────────────────────────
const REPO = 'https://github.com/Immortal-Protocols/VioletOS';
const CMP = { cols: [['Violet', '$99', 'with Violet OS installed and your drawing on its back'], ['iPhone', 'from $799', ''], ['Android phone', '$100 to $1,300', '']], rows: [
  ['kernel', ['seL4', 'mathematically proven'], ['XNU', 'tested, not proven'], ['Linux', 'tested, not proven']],
  ['code you must trust', ['10,000 lines', 'every one checked'], ['millions of lines', 'nobody has read them all'], ['30,000,000 lines', 'nobody has read them all']],
  ['source', ['open', 'all of it'], ['closed', ''], ['open in part', '']],
  ['a new app', ['ask for it', 'built in seconds'], ['the App Store', 'what is in it'], ['the Play Store', 'what is in it']],
  ['defense', ['an LLM, live', 'watching while you use it'], ['review', 'before release'], ['scans', 'now and then']],
  ['the back', ['yours', 'your design, lasered'], ['a colour', ''], ['a colour', '']],
] };
const MISSIONS = [
  ['Phone Internet on the Moto G Play', 'radio', 'browser'], ['Bluetooth on the Moto G Play', 'radio', 'recorder'], ['All eight cores', 'kernel', 'pixels'], ['A camera app', 'apps', 'camera'],
  ['Verified boot on the handset', 'security', 'settings'], ['Community compute', 'agent', 'globe'], ['Violet on more phones', 'hardware', 'compass'], ['Whatever you want on it', 'yours', 'build'],
];
const STORE = [['weather', 'Weather', 'the agent', 18420], ['browser', 'Browser', 'LadybirdBrowser', 15210], ['camera', 'Camera', 'the agent', 12980], ['calendar', 'Calendar', 'the agent', 7310]];
const PICTURES = [['back', 'the back, with your drawing'], ['front', 'Violet OS'], ['agent', 'your agent, asked for an app'], ['inside', 'under the back'], ['apart', 'every layer of it'], ['scan', 'seen through'], ['camera', 'the camera'], ['edge', '8.3 mm']];
const FAQ = [
  ['Which phone is it?', 'A Motorola Moto G Play 2024 with Violet OS installed and your drawing on its back: a 6.5 inch screen, a Snapdragon 680, a 5000 mAh battery and a fingerprint reader in the power key.'],
  ['Is there Android underneath?', 'No. No Android and no Linux. Violet OS runs directly on seL4, and its apps are ordinary programs in Rust, C, Go or Python.'],
  ['Do I need a Mac?', 'For the agent, today, yes. The agent thinks and builds on your Mac and installs what it made on the phone. What is on the phone keeps working without it.'],
  ['How does it get online?', 'Over Wi-Fi. Away from Wi-Fi it uses reverse tether: it goes online through the phone you already have.'],
  ['What does active defense see?', 'Nothing until you turn the link on. Then the phone reports what its apps do to your own Mac, and the model there warns you when something is off.'],
  ['Can I read the code?', 'All of it. Violet OS is open source under the MIT licence, on GitHub.'],
  ['What goes on the back?', 'Whatever you draw, describe or upload. A laser lightens the surface in that shape, over the whole back. You can see it but you can’t feel it.'],
];

function content() {
  const c = CMP; $('#cmp').innerHTML = c.cols.map(([name, price, note], i) => `<article class="box cmp-card${i ? '' : ' us'}"><header><p class="cmp-name">${name}</p><p class="cmp-price">${price}</p>${note ? `<p class="cmp-note">${note}</p>` : ''}</header><dl>${c.rows.map(([k, ...cells]) => `<div><dt>${k}</dt><dd><b>${cells[i][0]}</b>${cells[i][1] ? `<span>${cells[i][1]}</span>` : ''}</dd></div>`).join('')}</dl></article>`).join('');
  const ms = $('#missions');
  MISSIONS.forEach(([name, area, icon], i) => { const a = document.createElement('a'); a.className = `mission rise${area === 'yours' ? ' yours' : ''}`; a.href = REPO; a.rel = 'noopener'; a.style.setProperty('--d', `${i * 40}ms`);
    a.innerHTML = `<b>${name}</b><span class="mission-area">${area}</span><canvas aria-hidden="true"></canvas>`; ms.append(a); dotPicture($('canvas', a), icon, area === 'yours' ? '--on-accent' : '--ink'); });
  // the pictures of the phone: one large, the rest to choose from
  const shot = $('#shot img'), cap = $('#shot-name'), list = $('#shot-list');
  PICTURES.forEach(([id, name], i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', i === 0); b.setAttribute('aria-label', name); b.innerHTML = `<img alt="" loading="lazy" src="/shots/${id}.webp">`;
    b.addEventListener('click', () => { $$('button', list).forEach((x) => x.setAttribute('aria-pressed', x === b)); shot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out' }).onfinish = () => { shot.src = `/shots/${id}.webp`; cap.textContent = name; shot.animate([{ opacity: 0, transform: 'scale(0.985)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(0.2,0,0,1)' }); }; }); list.append(b); });
  $('#faq-list').innerHTML = FAQ.map(([q, a], i) => `<div class="faq-item"><button type="button" class="faq-q" aria-expanded="false" aria-controls="fa${i}"><span>${q}</span><i></i></button><div class="faq-a" id="fa${i}" role="region"><div><p>${a}</p></div></div></div>`).join('');
  $('#faq-list').addEventListener('click', (e) => { const b = e.target.closest('.faq-q'); if (!b) return; const it = b.parentElement, open = !it.classList.contains('open'); it.classList.toggle('open', open); b.setAttribute('aria-expanded', open); });
  $$('.sec-head, .box, .uses, .split > h2, .faq').forEach((el) => el.classList.add('rise'));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rise').forEach((el) => io.observe(el));
}

// ── The globe: the Earth as fine dots and lines, turning; where you are; and (to see how it would look) where others are
function globe() {
  const cv = $('#globe'), c = cv.getContext('2d'), RAD = Math.PI / 180, N = LAND.length / 2, P = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const la = LAND[i * 2] / 10 * RAD, lo = LAND[i * 2 + 1] / 10 * RAD, k = Math.cos(la); P.set([k * Math.sin(lo), Math.sin(la), k * Math.cos(lo)], i * 3); }
  const unit = (lat, lon) => { const k = Math.cos(lat * RAD); return [k * Math.sin(lon * RAD), Math.sin(lat * RAD), k * Math.cos(lon * RAD)]; };
  // where you are, as near as the clock's zone says
  const ZONES = { 'Europe/Berlin': [52.5, 13.4, 'Berlin'], 'Europe/London': [51.5, -0.1, 'London'], 'Europe/Paris': [48.9, 2.4, 'Paris'], 'Europe/Amsterdam': [52.4, 4.9, 'Amsterdam'], 'Europe/Madrid': [40.4, -3.7, 'Madrid'], 'Europe/Rome': [41.9, 12.5, 'Rome'], 'Europe/Zurich': [47.4, 8.5, 'Zurich'], 'Europe/Vienna': [48.2, 16.4, 'Vienna'], 'Europe/Stockholm': [59.3, 18.1, 'Stockholm'], 'Europe/Lisbon': [38.7, -9.1, 'Lisbon'], 'Europe/Warsaw': [52.2, 21, 'Warsaw'], 'Europe/Istanbul': [41, 29, 'Istanbul'], 'Europe/Moscow': [55.8, 37.6, 'Moscow'],
    'America/New_York': [40.7, -74, 'New York'], 'America/Chicago': [41.9, -87.6, 'Chicago'], 'America/Denver': [39.7, -105, 'Denver'], 'America/Los_Angeles': [34.1, -118.2, 'Los Angeles'], 'America/Toronto': [43.7, -79.4, 'Toronto'], 'America/Vancouver': [49.3, -123.1, 'Vancouver'], 'America/Mexico_City': [19.4, -99.1, 'Mexico City'], 'America/Sao_Paulo': [-23.6, -46.6, 'São Paulo'], 'America/Bogota': [4.7, -74.1, 'Bogotá'], 'America/Argentina/Buenos_Aires': [-34.6, -58.4, 'Buenos Aires'],
    'Asia/Tokyo': [35.7, 139.7, 'Tokyo'], 'Asia/Seoul': [37.6, 127, 'Seoul'], 'Asia/Shanghai': [31.2, 121.5, 'Shanghai'], 'Asia/Hong_Kong': [22.3, 114.2, 'Hong Kong'], 'Asia/Singapore': [1.4, 103.8, 'Singapore'], 'Asia/Kolkata': [19.1, 72.9, 'Mumbai'], 'Asia/Dubai': [25.2, 55.3, 'Dubai'], 'Asia/Tehran': [35.7, 51.4, 'Tehran'], 'Asia/Jakarta': [-6.2, 106.8, 'Jakarta'], 'Asia/Bangkok': [13.8, 100.5, 'Bangkok'], 'Asia/Manila': [14.6, 121, 'Manila'],
    'Africa/Lagos': [6.5, 3.4, 'Lagos'], 'Africa/Cairo': [30, 31.2, 'Cairo'], 'Africa/Nairobi': [-1.3, 36.8, 'Nairobi'], 'Africa/Johannesburg': [-26.2, 28, 'Johannesburg'], 'Australia/Sydney': [-33.9, 151.2, 'Sydney'], 'Australia/Melbourne': [-37.8, 145, 'Melbourne'], 'Pacific/Auckland': [-36.8, 174.8, 'Auckland'] };
  let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* no zone */ }
  const here = ZONES[zone] || [28, -new Date().getTimezoneOffset() / 4, ''], you = unit(here[0], here[1]); $('#gh-you').textContent = here[2] ? `${here[2]}: nobody yet` : 'nobody yet';
  // how it could look when many build it: places only, for judging the picture
  const EX = [[37.8, -122.4], [40.7, -74], [51.5, -0.1], [52.5, 13.4], [48.9, 2.4], [59.3, 18.1], [41, 29], [6.5, 3.4], [-1.3, 36.8], [19.1, 72.9], [12.97, 77.6], [1.4, 103.8], [35.7, 139.7], [37.6, 127], [-33.9, 151.2], [-23.6, -46.6], [19.4, -99.1], [43.7, -79.4], [30, 31.2], [55.8, 37.6], [31.2, 121.5], [-34.6, -58.4]].map(([a, b], i) => ({ p: unit(a, b), ph: (i * 0.37) % 1 }));
  let demo = false; $('#globe-demo').addEventListener('click', (e) => { demo = !demo; e.currentTarget.setAttribute('aria-pressed', demo); });
  // the numbers, as the repository has them now
  fetch('https://api.github.com/repos/Immortal-Protocols/VioletOS').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && d.open_issues_count != null) $('#gh-open').textContent = d.open_issues_count; }).catch(() => {});
  fetch('https://api.github.com/repos/Immortal-Protocols/VioletOS/contributors?per_page=100').then((r) => (r.ok ? r.json() : null)).then((d) => { if (Array.isArray(d) && d.length) $('#gh-people').textContent = d.length; }).catch(() => {});
  let lon = -here[1] * RAD - 0.5, tilt = 0.32, vel = 0, down = false, lx = 0, seen = false, last = performance.now(), size = 0;
  cv.addEventListener('pointerdown', (e) => { down = true; lx = e.clientX; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - lx; lx = e.clientX; lon += dx * 0.006; vel = dx * 0.006 * 60; });
  const up = () => { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: '80px' }).observe(cv);
  (function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!seen) return;
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return; if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; }
    if (!down) { lon += (still ? 0 : 0.07 * dt) + vel * dt; vel *= Math.exp(-dt * 2.4); }
    const R = Math.min(w, h) * 0.43, cx = w / 2, cy = h / 2, sl = Math.sin(lon), cl = Math.cos(lon), st = Math.sin(tilt), ct = Math.cos(tilt), ink = css('--ink'), faint = css('--ink-3'), acc = css('--accent'), t = now / 1000;
    const turn = (x, y, z) => { const x1 = x * cl + z * sl, z1 = -x * sl + z * cl; return [x1, y * ct - z1 * st, y * st + z1 * ct]; };
    c.clearRect(0, 0, w, h);
    // the ball's edge, and its lines of latitude and longitude on the side that faces you
    c.strokeStyle = faint; c.lineWidth = d * 0.6; c.globalAlpha = 0.7; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke(); c.globalAlpha = 0.28;
    for (let la = -60; la <= 60; la += 30) { c.beginPath(); let pen = false; for (let lo = 0; lo <= 360; lo += 4) { const [x, y, z] = turn(...unit(la, lo)); if (z > 0) { pen ? c.lineTo(cx + x * R, cy - y * R) : c.moveTo(cx + x * R, cy - y * R); pen = true; } else pen = false; } c.stroke(); }
    for (let lo = 0; lo < 360; lo += 30) { c.beginPath(); let pen = false; for (let la = -90; la <= 90; la += 4) { const [x, y, z] = turn(...unit(la, lo)); if (z > 0) { pen ? c.lineTo(cx + x * R, cy - y * R) : c.moveTo(cx + x * R, cy - y * R); pen = true; } else pen = false; } c.stroke(); }
    // the land: fine dots, clearest where the ball faces you
    c.fillStyle = ink; const s0 = Math.max(1, d * 1.15);
    for (let i = 0; i < N; i++) { const [x, y, z] = turn(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (z <= 0.02) continue; c.globalAlpha = 0.18 + 0.62 * z; const s = s0 * (0.6 + 0.4 * z); c.fillRect(cx + x * R - s / 2, cy - y * R - s / 2, s, s); }
    // the people: a square where each is; a ring goes out from it now and then
    const mark = (p, ph, big) => { const [x, y, z] = turn(...p); if (z <= 0.04) return; const X = cx + x * R, Y = cy - y * R, s = d * (big ? 7 : 5); c.globalAlpha = 0.35 + 0.65 * z; c.fillStyle = acc; c.fillRect(X - s / 2, Y - s / 2, s, s); const u = (t * 0.45 + ph) % 1; if (!still) { c.strokeStyle = acc; c.lineWidth = d; c.globalAlpha = (1 - u) * 0.7 * z; const q = s * (1 + u * (big ? 5 : 3.2)); c.strokeRect(X - q / 2, Y - q / 2, q, q); } };
    if (demo) for (const e of EX) mark(e.p, e.ph, false); mark(you, 0, true); c.globalAlpha = 1;
  })(performance.now());
}

// ── The kernel's size, to one scale. Theirs: 3,000 squares, each 10,000 lines of code. Ours: one square of the same
//    size, and beside it the same square brought near, where its 10,000 lines are seen and proven one after another.
function proof() {
  const COLS = 75, ROWS = 40, N = 10000, LC = 40, LR = 250, rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const lines = (() => { const r = rnd(4242), a = new Float32Array(N * 2); let ind = 0; for (let i = 0; i < N; i++) { if (r() > 0.7) ind = Math.max(0, Math.min(3, ind + (r() > 0.5 ? 1 : -1))); a[i * 2] = ind * 0.09; a[i * 2 + 1] = r() < 0.1 ? 0 : 0.18 + r() * (0.78 - ind * 0.09); } return a; })();
  const wall = $('canvas[data-lines="wall"]'), ours = $('canvas[data-lines="ours"]'), wn = $('#wall-n'), on = $('#ours-n'), wc = wall.getContext('2d'), oc = ours.getContext('2d');
  const fit = (cv) => { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; } return false; };
  let seen = false, shown = 0, p = 0, done = 0, last = performance.now(), dirty = true, cell = 8, r2 = rnd(9), tw = new Float32Array(COLS * ROWS).map(() => r2());
  onLook(() => { dirty = true; }); new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: '60px' }).observe($('#proof'));
  $('.scale-ours').addEventListener('click', () => { p = 0; done = 0; dirty = true; });
  // one of their squares: a little of what is in it shows, three faint strokes
  const square = (c, x, y, s, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.fillRect(x, y, s, s); };
  (function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!seen) return;
    const faint = css('--ink-3'), ink = css('--ink'), acc = css('--accent'), box2 = css('--box-2');
    // theirs: the squares arrive in a few seconds, row after row; then they stand, a few of them flickering as work goes on in them
    if (fit(wall) || dirty) shown = Math.min(shown, 0);
    const W = wall.width, H = wall.height, gap = Math.max(1, Math.round(W / COLS * 0.16)), s = Math.floor((W - gap * (COLS - 1)) / COLS); cell = s; const x0 = Math.floor((W - (COLS * s + (COLS - 1) * gap)) / 2), total = COLS * ROWS;
    const want = still ? total : Math.min(total, shown + dt * total / 2.6), from = Math.floor(shown), to = Math.floor(want);
    if (shown === 0) wc.clearRect(0, 0, W, H);
    for (let i = from; i < to; i++) square(wc, x0 + (i % COLS) * (s + gap), Math.floor(i / COLS) * (s + gap), s, faint, 0.3 + 0.5 * tw[i]); wc.globalAlpha = 1; shown = want;
    if (to >= total && !still) for (let k = 0; k < 6; k++) { const i = Math.floor(Math.random() * total), x = x0 + (i % COLS) * (s + gap), y = Math.floor(i / COLS) * (s + gap); wc.clearRect(x, y, s, s); square(wc, x, y, s, faint, 0.3 + 0.5 * Math.random()); wc.globalAlpha = 1; }
    const tx = `${Math.round(to * 10000).toLocaleString('en-US')} lines · proven 0`; if (wn.textContent !== tx) wn.textContent = tx;
    // ours: the one square at their size, and the same square near
    if (fit(ours) || dirty) { done = 0; dirty = false; oc.clearRect(0, 0, ours.width, ours.height); }
    const OW = ours.width, OH = ours.height, pad = Math.round(OW * 0.04), bx = pad + s + Math.round(OW * 0.1), bw = OW - bx, bh = OH, cw = bw / LC, rh = bh / LR, th = Math.max(1, rh * 0.5);
    if (done === 0) { oc.clearRect(0, 0, OW, OH); oc.fillStyle = acc; oc.fillRect(pad, pad, s, s); oc.strokeStyle = faint; oc.lineWidth = 1; oc.globalAlpha = 0.6; oc.beginPath(); oc.moveTo(pad + s, pad); oc.lineTo(bx, 0); oc.moveTo(pad + s, pad + s); oc.lineTo(bx, bh); oc.stroke(); oc.globalAlpha = 1;
      oc.fillStyle = faint; oc.globalAlpha = 0.55; for (let i = 0; i < N; i++) { const len = lines[i * 2 + 1]; if (len) oc.fillRect(bx + Math.floor(i / LR) * cw + (0.08 + lines[i * 2]) * cw, (i % LR) * rh, len * cw * 0.84, th); } oc.globalAlpha = 1; }
    if (p < N) { p = still ? N : Math.min(N, p + dt * N / 8); const t2 = Math.floor(p); oc.fillStyle = acc; for (let i = done; i < t2; i++) { const len = lines[i * 2 + 1]; if (len) oc.fillRect(bx + Math.floor(i / LR) * cw + (0.08 + lines[i * 2]) * cw, (i % LR) * rh, len * cw * 0.84, th); } done = Math.max(1, t2); on.textContent = `proven ${t2.toLocaleString('en-US')} of 10,000`; }
  })(performance.now());
}

// ── Where the kernel is used: five drawings (ours first). Three ways of laying them out; in the first, one is chosen and shown large.
function uses(sp) {
  const list = $('#uses-list'), items = $$('.use', list); let on = 0, hold = 0, layout = 'a';
  const small = matchMedia('(max-width: 900px)'), pick = (i) => { on = i; items.forEach((el, j) => { el.classList.toggle('on', j === i); $('canvas', el).hidden = layout === 'a' && j !== i && !small.matches; }); }; small.addEventListener('change', () => pick(on));
  onLook((L) => { layout = L.layouts.uses; pick(on); });
  items.forEach((el, i) => { el.addEventListener('pointerenter', () => { if (layout !== 'c') { pick(i); hold = performance.now() + 9000; } }); el.addEventListener('click', () => { pick(i); hold = performance.now() + 14000; }); });
  let seen = false; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.3 }).observe(list);
  if (!still) setInterval(() => { if (seen && layout === 'a' && performance.now() > hold) pick((on + 1) % items.length); }, 5200);
}

// ── Try it: say what you want (in your own words), watch it made on the handset, share it to the store ────────────
function tryIt(sp) {
  const view = sp.make; if (!view) return;
  const input = $('#try-input'), picks = $$('#try .picks button'), go = $('#try-go'), said = $('#try-said'), steps = $$('#try-steps li'), clockEl = $('#try-clock'), bar = $('#try-bar'), share = $('#try-share'), store = $('#try-store'), log = $('#try-log'), box = $('#try');
  let running = false, made = false, words = null;
  // a name for the app out of what was asked for: "a simple habit tracker for my dog" → Habit Tracker
  const nameOf = (t) => { let w = t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean); const cut = w.findIndex((x, i) => i > 0 && ['i', 'that', 'to', 'for', 'with', 'which', 'so', 'where', 'when', 'and'].includes(x)); if (cut > 0) w = w.slice(0, cut);
    w = w.filter((x) => !['a', 'an', 'the', 'some', 'my', 'me', 'simple', 'small', 'little', 'quick', 'nice', 'app', 'game', 'please'].includes(x)).slice(0, 3); return w.length ? w.map((x) => x[0].toUpperCase() + x.slice(1)).join(' ') : 'Your App'; };
  const row = ([icon, name, by, n], mine) => { const li = document.createElement('li'); if (mine) li.className = 'mine'; li.innerHTML = `<canvas aria-hidden="true"></canvas><b>${name}</b><span>by ${by}</span><em>${n.toLocaleString('en-US')}</em>`; dotPicture($('canvas', li), icon, mine ? '--accent' : '--ink'); return li; };
  STORE.forEach((r) => store.append(row(r)));
  const LOG = (w) => { const slug = w.name.toLowerCase().replace(/ /g, '_'); return [[0.9, 'you', w.say.toLowerCase()], [2.6, 'agent', `looks in the store for “${w.name.toLowerCase()}”`], [3.6, 'agent', 'nothing fits. starts a build'], [5.4, 'writes', `${slug}/main.py`], [7.6, 'writes', 'the screen, the state, what a tap does'], [9.6, 'builds', `./build ${slug}`], [12.2, 'builds', 'done. no errors'], [13.2, 'installs', 'checked against its sha-256'], [14.9, 'phone', `${w.name} is on Home`]]; };
  const reset = () => { running = false; made = false; steps.forEach((s) => s.classList.remove('on', 'done')); clockEl.textContent = '00.0 s'; bar.style.transform = 'scaleX(0)'; share.disabled = true; share.textContent = 'share it'; go.textContent = 'make it'; view.rest(); box.classList.remove('done', 'run'); log.textContent = ''; };
  const sync = () => { const t = input.value.trim() || 'a simple scorekeeper'; words = { say: `Make me ${t}`, name: nameOf(t) }; said.textContent = `“${words.say}”`; };
  input.addEventListener('input', () => { sync(); if (running || made) reset(); }); input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go.click(); });
  picks.forEach((b) => b.addEventListener('click', () => { input.value = b.dataset.say; sync(); reset(); }));
  go.addEventListener('click', () => { reset(); sync(); view.play(words); running = true; go.textContent = 'making…'; box.classList.add('run'); });
  share.addEventListener('click', () => { if (!made) return; share.disabled = true; share.textContent = 'shared'; const li = row(['build', words.name, 'you', 1], true); store.prepend(li); li.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2,0,0,1)' });
    let n = 1; const em = $('em', li), up = setInterval(() => { n += 1 + Math.floor(Math.random() * 4); em.textContent = n.toLocaleString('en-US'); if (n > 240 || !li.isConnected) clearInterval(up); }, 420); while (store.children.length > 5) store.lastElementChild.remove(); });
  sync();
  (function tick() { requestAnimationFrame(tick); if (!running) return; const film = view.film, tm = film.currentTime; clockEl.textContent = `${clamp(tm - 0.9, 0, MAKE - 0.9).toFixed(1).padStart(4, '0')} s`; bar.style.transform = `scaleX(${(clamp(tm - 0.9, 0, MAKE - 0.9) / (MAKE - 0.9)).toFixed(4)})`;
    let n = -1; steps.forEach((s, i) => { const live = tm >= +s.dataset.at; s.classList.toggle('done', live); if (live) n = i; }); steps.forEach((s, i) => s.classList.toggle('on', i === n));
    const lg = LOG(words).filter((l) => tm >= l[0]).map((l) => `${l[1].padEnd(9)}${l[2]}`).join('\n'); if (log.textContent !== lg) log.textContent = lg;
    if (tm >= MAKE && !made) { made = true; share.disabled = false; go.textContent = 'make it again'; box.classList.add('done'); } if (film.ended) running = false; })();
}

// ── The stage and its two acts ────────────────────────────────────────────────────────────────────────────────
// One handset, fixed behind the page. An act is a tall section with a pinned view: while it is on screen it tells the
// stage what to show. Each chapter of an act is a pose; the handset rests while a chapter is read and moves between two.
const PI = Math.PI, Z = 2.6;
const BASE = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, wire: 0, pulse: 0, scan: 0, xr: 1, band: 0, hl: 0, pal: 0, sl: 0, mind: 1, alert: 0, light: 1, rim: 1, env: 0, laser: 0, spin: 0 };
// a place on the handset's back (as it lies in its own measures) brought to a place on the page, at a size
const toBack = (lx, ly, s, cx, cy) => ({ x: cx + lx * s, y: cy - ly * s, s });
const POSES = {
  // the opening: one slice of a real head, the cut travelling through it
  brain: { x: 0, y: -0.2, s: 1, ry: PI, scan: 1, xr: 0, sl: 1, mind: 0 },
  mould: { x: 0, y: -1.3, s: 0.8, ry: PI, scan: 1, xr: 0, sl: 1, mind: 1 },
  // the handset itself, come up from below into little light: the lamps behind it draw its edges, the rest is slow to show
  reveal: { x: 0, y: -9.6, s: 1.72, rx: 0.1, ry: PI - 0.44, rz: 0.03, light: 0.42, rim: 1, env: 0.9 },
  kernel: { x: 6.0, y: -2.4, s: 1.46, rx: 0.06, ry: PI + 0.42, rz: -0.03, glass: 1, pulse: 0.45, light: 0.9 },
  // the processor brought to the middle of the right half, its lid lifted away
  chip: { x: 8 + SOC.x * Z * Math.cos(0.1), y: 0.4 - SOC.y * Z * Math.cos(0.2), s: Z, rx: 0.2, ry: PI + 0.1, rz: 0, glass: 1, lift: 1, focus: 1, pulse: 1, light: 0.9 },
  // laid down and taken apart, layer over layer, as a drawing of itself
  open: { x: -6.6, y: -1.6, s: 0.78, rx: -1.02, ry: PI, rz: 0.5, glass: 1, ex: 1, wire: 1 },
  apps: { x: 6.8, y: -0.1, s: 1.16, rx: 0.02, ry: -0.4, rz: 0, light: 0.85 },
  defense: { x: -6.2, y: 0, s: 1.12, rx: 0, ry: PI + 0.28, rz: 0, scan: 1, band: 1, alert: 1, pal: 3 },
  layers: { x: 6.2, y: 0, s: 1.16, rx: 0, ry: PI - 0.1, rz: 0, scan: 1, hl: 1, pal: 2 },
  layers2: { x: 6.2, y: 0, s: 1.16, rx: 0, ry: PI - 0.1, rz: 0, scan: 1, hl: 3, pal: 3 },
  end: { x: 6.2, y: 0, s: 1.16, rx: 0, ry: PI + 0.1, rz: 0, scan: 1, hl: 4, pal: 0 },
  // the second act: the bare back, the laser writing it, the finished surface seen close and low
  plate: { x: 6.4, y: 0, s: 1.14, rx: 0.04, ry: PI - 0.34, rz: 0.02, laser: 0.003, light: 0.7 },
  write: { x: 5.6, y: 0, s: 1.75, rx: 0.1, ry: PI - 0.2, rz: 0, laser: 1, light: 0.5 },
  feel: { x: 4.6, y: 3.4, s: 2.5, rx: 0.52, ry: PI - 0.5, rz: 0.1, laser: 1, light: 0.5, env: 1.6 },
};
const NARROW = { brain: { s: 0.62, y: 1.6 }, mould: { s: 0.64, y: 1.6 }, reveal: { y: -5.8, s: 1.2 }, kernel: { y: 4.6, s: 0.58 }, chip: { x: SOC.x * 1.5, y: 4.9 - SOC.y * 1.5 * Math.cos(0.2), s: 1.5 }, open: { x: 0.6, y: 5.6, s: 0.34 }, apps: { y: 5.4, s: 0.5 }, defense: { y: 4.6, s: 0.56 }, layers: { y: 5.4, s: 0.5 }, layers2: { y: 5.4, s: 0.5 }, end: { y: 5.4, s: 0.5 }, plate: { y: 4.6, s: 0.56 }, write: { y: 4.4, s: 0.8 }, feel: { y: 4.2, s: 1.2 } };
// the four layers: where the handset is looked at for each, and in which colours
const LAYER = [{ ...toBack(0.9, BY + 0.6, 2.0, 6.4, 0.6), pal: 2 }, { x: 6.2, y: 0, s: 1.16, pal: 1 }, { ...toBack(-1.7, BY - 1.25, 2.1, 6.4, 0.2), pal: 3 }, { ...toBack(SOC.x, SOC.y, 2.7, 6.4, 0.2), pal: 0 }];
// how long a chapter's words stay before and after its own place in the scroll
const HOLD = { brain: [0, 0.34], layers: [0, 1.7] };
const MAKE = 15.2;   // seconds in the film from the words to the app on Home
// where the handset's face is looked at as the app is made: [second, a place on the screen (0 to 1 across and down), size]
const SHOTS = [[0, 0.5, 0.5, 1.16], [1.2, 0.62, 0.72, 2.1], [4.6, 0.5, 0.74, 1.7], [12.8, 0.5, 0.74, 1.7], [13.9, 0.6, 0.9, 2.2], [17.4, 0.6, 0.9, 2.2], [19, 0.5, 0.5, 1.16]];

function stage() {
  const canvas = $('#stage'), phone = createPhone(canvas); onLook((L) => { phone.setMode(L); phone.pinPalette(SCANS.indexOf(L.scan) - 1); });
  const story = $('#story'), back = $('#back'), hint = $('.hint'), links = $$('.bar-links a'), layerEls = $$('#layers li'), alertEl = $('#alert'), lineEl = $('#laser-line');
  const tags = TAGS.map((T) => { const el = document.createElement('div'); el.className = `tag${T.on ? ' on' : ''}`; el.innerHTML = `<i></i><p><b>${T.name}</b>${T.note ? `<span>${T.note}</span>` : ''}</p>`; $('#tags').append(el); return el; });
  const partEls = phone.apart().map((p) => { const el = document.createElement('div'); el.className = 'part'; el.textContent = p.name; $('#tags').append(el); return el; });
  document.fonts.ready.then(() => phone.repaint());
  let narrow = false, W = 1, H = 1;
  const size = () => { W = innerWidth; H = innerHeight; narrow = W < 820; phone.resize(W, H); }; addEventListener('resize', size); size();
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') phone.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
  const poseOf = (n) => { const p = { ...BASE, ...POSES[n] }; return narrow ? { ...p, x: 0, ...NARROW[n] } : p; }, KEYS = Object.keys(BASE);
  const acts = [story, back].map((el) => { const chs = $$('[data-ch]', el); return { el, chs, names: chs.map((c) => c.dataset.ch), N: chs.length }; });
  const at = (n) => acts[0].names.indexOf(n), ai = at('apps'), di = at('defense'), li = at('layers'), ri = at('reveal'), mi = at('mould');
  let last = performance.now(), cur = -1, inApps = false, clock = 0, shown = -1, live = false;
  phone.setScreens('os.mp4');
  // how an app is made, beside the handset: the steps arrive as the film on the screen reaches them
  const rows = $$('#making li[data-at]'), mClock = $('#making-clock'), mBar = $('#making-bar');
  function making(dt, on) {
    const film = phone.film('build.mp4'), len = MAKE + 6.8;
    if (film && film.readyState > 1 && !film.paused) clock = film.currentTime; else if (on) clock = (clock + dt) % len;
    const tm = clamp(clock - 0.9, 0, MAKE - 0.9); mClock.textContent = `${tm.toFixed(1).padStart(4, '0')} s`; mBar.style.transform = `scaleX(${(tm / (MAKE - 0.9)).toFixed(4)})`;
    let n = -1; rows.forEach((r, i) => { const on2 = clock >= +r.dataset.at; r.classList.toggle('done', on2); if (on2) n = i; }); rows.forEach((r, i) => r.classList.toggle('on', i === n)); $('.steps-clock').classList.toggle('done', clock >= MAKE);
  }
  // the words of an act's chapters: in place while their chapter is read, drifting up and out between
  const words = (A, q) => A.chs.forEach((el, j) => { const d0 = q - j, [hb, ha] = HOLD[A.names[j]] || [0, 0], d = d0 < 0 ? Math.min(0, d0 + hb) : Math.max(0, d0 - ha), o = 1 - smooth((Math.abs(d) - 0.2) / 0.22), mid = !narrow && el.dataset.side;
    el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; el.style.transform = `translate3d(0, calc(${mid ? '-50%' : '0px'} + ${(-d * 70).toFixed(1)}px), 0)`; });

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000), T = phone.target; last = now;
    // which act is on the page, and how far through it the scroll is
    let A = null, r = null; for (const a of acts) { const b = a.el.getBoundingClientRect(); if (b.top < innerHeight && b.bottom > 0) { A = a; r = b; break; } }
    if (!A) { if (live) { T.a = 0; phone.frame(dt); if (phone.state.a < 0.01) { live = false; canvas.style.visibility = 'hidden'; } } return; }
    if (!live) { live = true; canvas.style.visibility = 'visible'; }
    const N = A.N, names = A.names, q = clamp(-r.top / (r.height - innerHeight)) * (N - 1);
    const i = Math.min(N - 2, Math.floor(q)), f = smooth((q - i - 0.22) / 0.56), P0 = poseOf(names[i]), P1 = poseOf(names[i + 1]);
    for (const k of KEYS) T[k] = lerp(P0[k], P1[k], f);
    // the stage comes and goes with the act: up as its view arrives, out as it leaves
    T.a = smooth(1 - r.top / (innerHeight * 0.7)) * (1 - smooth((innerHeight - r.bottom) / (innerHeight * 0.5)));
    if (A.el === story) {
      // a head moulds into the handset; the cut closes into the handset's whole scan
      if (i === mi - 1) { T.mind = smooth((q - (mi - 1) - 0.12) / 0.8); }
      // out of the scan, the handset: the scan goes, and it comes up from below into little light
      if (i === mi) { const g = (q - mi); T.sl = 1 - smooth((g - 0.06) / 0.16); T.xr = smooth((g - 0.04) / 0.18) * (1 - smooth((g - 0.3) / 0.14)); T.mind = 1; for (const k of ['x', 'y', 's', 'rx', 'rz']) T[k] = P0[k]; T.ry = P0.ry;
        if (g > 0.44) { const u = smooth((g - 0.44) / 0.5); for (const k of KEYS) T[k] = P1[k]; T.y = lerp(P1.y - 17, P1.y, 1 - Math.pow(1 - u, 3)); T.light = P1.light * smooth((g - 0.6) / 0.4); T.ry = P1.ry - (1 - u) * 0.5; } T.scan = g > 0.44 ? 0 : 1; T.a = g > 0.36 && g < 0.5 ? Math.abs(g - 0.44) / 0.07 : T.a; }
      // to the chip: the lid lifts once the camera is near, then the die shows
      if (names[i + 1] === 'chip') { T.lift = smooth((f - 0.35) / 0.5); T.focus = smooth((f - 0.75) / 0.25); }
      if (names[i] === 'chip') { T.focus = 1 - smooth(f / 0.25); T.lift = 1 - smooth((f - 0.1) / 0.5); }
      // taken apart: first it lies down, then the layers rise, then they are drawn
      if (names[i + 1] === 'open') { T.ex = smooth((f - 0.45) / 0.55); T.wire = smooth((f - 0.6) / 0.4); }
      if (names[i] === 'open') { T.ex = 1 - smooth(f / 0.5); T.wire = 1 - smooth(f / 0.35); }
      // the app being made: the camera goes where the film is
      const nowApps = q > ai - 0.5 && q < ai + 0.42; if (nowApps && !inApps) { const fm = phone.film('build.mp4'); phone.setScreens(fm && fm.readyState > 1 ? 'build.mp4' : 'os.mp4'); phone.replay('build.mp4'); phone.replay('os.mp4'); clock = 0; } inApps = nowApps; making(dt, nowApps);
      if (!narrow && Math.abs(q - ai) < 0.3) { let k = 0; while (k < SHOTS.length - 2 && clock > SHOTS[k + 1][0]) k++; const a = SHOTS[k], b = SHOTS[k + 1], u = smooth((clock - a[0]) / Math.max(0.01, Math.min(1.6, b[0] - a[0]))), sx = lerp(a[1], b[1], u), sy = lerp(a[2], b[2], u), sc = lerp(a[3], b[3], u), w = 1 - smooth((Math.abs(q - ai) - 0.16) / 0.14);
        const lx = (sx - 0.5) * 6.74, ly = (0.5 - sy) * 14.98 + 0.15, c = Math.cos(0.4); T.s = lerp(T.s, sc, w); T.x = lerp(T.x, 6.8 - lx * sc * c + (sc - 1.16) * 0.8, w); T.y = lerp(T.y, -0.1 - ly * sc, w); }
      // out of the film into the scan
      if (i === ai) { const P2 = f < 0.45 ? P0 : P1; for (const k of KEYS) T[k] = P2[k]; T.a = f < 0.45 ? 1 - smooth(f / 0.4) : smooth((f - 0.5) / 0.4); }
      // the layers: the scroll takes the light from one to the next, and the eye to where it is
      const lp = clamp((q - (li - 0.25)) / 1.9) * (LAYER.length - 1), l0 = Math.min(LAYER.length - 2, Math.floor(lp)), lf = smooth((lp - l0 - 0.25) / 0.5);
      if (q >= li - 0.4) { const a = LAYER[l0], b = LAYER[l0 + 1], w = smooth((q - (li - 0.4)) / 0.35); T.hl = 1 + l0 + lf; T.pal = lerp(a.pal, b.pal, lf); T.band = 0; T.alert = 0; if (!narrow) { T.x = lerp(T.x, lerp(a.x, b.x, lf), w); T.y = lerp(T.y, lerp(a.y, b.y, lf), w); T.s = lerp(T.s, lerp(a.s, b.s, lf), w); } T.ry = PI - 0.1 + 0.16 * Math.sin(now / 2600); }
      const active = q >= li - 0.4 ? Math.round(l0 + lf) : -1; layerEls.forEach((el, j) => { el.classList.toggle('on', j === active); el.classList.toggle('done', j < active); });
      hint.style.opacity = q < 0.06 ? 1 : 0;
    } else {
      // the laser: the scroll is the writing
      const wi = names.indexOf('write'); T.laser = clamp(0.003 + smooth((q - 0.3) / (wi + 0.45)) * 1.0, 0.003, 1); lineEl.textContent = String(Math.round(Math.min(1, T.laser) * TH)).padStart(4, '0');
      if (!narrow && q < wi + 0.5) T.y = lerp(T.y, (T.laser - 0.5) * 9, smooth((q - 0.3) / 0.5) * (1 - smooth((q - wi - 0.1) / 0.4)));
    }
    phone.frame(dt); words(A, q);
    // the names of the parts, once the back is glass
    const st = phone.state, an = TAGS.map((t) => phone.project(...t.at)), e1 = phone.project(-3.75, 0, 0).x, e2 = phone.project(3.75, 0, 0).x, atRight = (e1 + e2) / 2 > W / 2, col = atRight ? Math.max(e1, e2) + 24 : Math.min(e1, e2) - 24;
    const glass = smooth((st.glass - 0.7) / 0.3) * (1 - st.scan) * (1 - smooth(st.ex * 4)) * st.a * (A.el === story ? 1 : 0), near = st.lift > 0.4;
    tags.forEach((el, j) => { const a = an[j], on = TAGS[j].on, show = glass * (on ? 1 : 1 - smooth(st.lift / 0.25)), dir = near || atRight ? 1 : -1, lead = near ? 150 : Math.max(10, Math.abs(col - a.x));
      el.style.opacity = show; el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`; el.firstChild.style.transform = `scaleX(${(dir * lead / 100).toFixed(3)})`;
      el.lastChild.style.transform = `translate3d(${dir > 0 ? `${(lead + 10).toFixed(1)}px` : `calc(${(-lead - 10).toFixed(1)}px - 100%)`}, -50%, 0)`; el.lastChild.style.textAlign = dir > 0 ? 'left' : 'right'; });
    // the names of the layers, while it is apart
    const exo = smooth((st.wire - 0.7) / 0.3) * st.a; if (exo > 0.01 || +partEls[0].style.opacity > 0) phone.apart().forEach((p, j) => { partEls[j].style.opacity = exo; partEls[j].style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-100%, -50%)`; });
    // what the defence caught, said beside the place
    const al = phone.alert; alertEl.classList.toggle('on', al.on && st.alert > 0.6); alertEl.dataset.phase = al.phase;
    if (al.on) { alertEl.style.transform = `translate3d(${al.x.toFixed(1)}px, ${al.y.toFixed(1)}px, 0)`; alertEl.style.setProperty('--lead', `${Math.max(40, Math.max(e1, e2) - al.x + 18).toFixed(0)}px`); if (shown !== al.i) { shown = al.i; const A2 = ALERTS[al.i]; $('b', alertEl).textContent = A2.app; $('span', alertEl).textContent = A2.did; $('em', alertEl).textContent = A2.end; } }
    if (A.el === story) { const atN = Math.round(q); if (atN !== cur) { cur = atN; const n = names[atN], id = n === 'chip' ? 'kernel' : n.startsWith('layers') || n === 'end' ? 'defense' : n; links.forEach((l) => l.toggleAttribute('aria-current', l.getAttribute('href') === `#${id}`)); } }
  }
  requestAnimationFrame(tick);

  // a link to a chapter goes to the place in the scroll where that chapter is read
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const j = acts[0].names.indexOf(a.getAttribute('href').slice(1)); if (j < 1) return; e.preventDefault();
    scrollTo({ top: story.offsetTop + (j / (acts[0].N - 1)) * (story.offsetHeight - innerHeight), behavior: still ? 'auto' : 'smooth' });
  }));
  return phone;
}

function cart() {
  let n = 1; const show = () => { for (const id of ['#sub', '#total', '#pay-total']) $(id).textContent = 99 * n; $('#qty').textContent = n; };
  $$('.qty button').forEach((b) => b.addEventListener('click', () => { n = clamp(n + +b.dataset.q, 1, 9); show(); }));
  $('#checkout').addEventListener('click', () => { $('#checkout').hidden = true; $('#pay').hidden = false; $('#pay input').focus({ preventScroll: true }); });
  // nothing is sent anywhere yet: the form is here so the way to order can be seen and judged
  $('#pay').addEventListener('submit', (e) => { e.preventDefault(); $('#pay-note').textContent = 'This is a preview of the order. Nothing was sent and nothing was charged.'; });
}

ground(); lookPanel(); content(); proof(); globe();
const phone = stage(); cart(); window.violet = { phone };
const sp = scenes(onLook); tryIt(sp); uses(sp);
$$('#commons-keys button').forEach((b) => b.addEventListener('click', () => { $$('#commons-keys button').forEach((x) => x.setAttribute('aria-pressed', x === b)); const cm = sp.commons; if (cm) { cm.count = +b.dataset.n; cm.group?.(cm.count); } $('#cm-phones').textContent = b.dataset.n; }));
// the bar: clear over the story, on a little of the ground's colour over everything after it, and in the tones of the part under it
{ const bar = $('.bar'), tone = $('.tone'), st = $('#story'); let was = ''; const set = () => { const r = tone ? tone.getBoundingClientRect() : { top: 9e9, bottom: 9e9 }, k = `${st.getBoundingClientRect().bottom < 60 ? 1 : 0}${r.top < 30 && r.bottom > 30 ? 'grey' : ''}`; if (k === was) return; was = k; bar.classList.toggle('over', k[0] === '1'); bar.dataset.tone = k.slice(1); }; addEventListener('scroll', set, { passive: true }); set(); }
// a back made on the laser page comes with you: onto the handset and into the order
try { const kept = localStorage.getItem('violet-back'); if (kept) { const im = new Image(); im.onload = () => { const i = phone.addDesign(im); phone.setDesign(i, { user: true }); const cb = $('#cart-back'); if (cb) cb.innerHTML = 'lasered in your own drawing · <a class="link" href="/laser/">change it</a>'; }; im.src = kept; } } catch { /* nothing kept */ }
