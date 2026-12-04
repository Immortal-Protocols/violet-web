// The project: Violet is built in the open. How to take part, and the world with the people who build it.
// The globe is drawn in one fine line (coastlines from src/coast.json, made by tools/coast.mjs from the land mask),
// turns slowly and can be dragged. Where you are is an empty square with your city beside it: nobody builds there yet.
// Layouts: a "sheet" (a tall, mostly empty view, small print at the foot), b "horizon" (the top of a very large globe
// rising from the foot), c "log" (the last six commits beside a smaller globe), d "centred" (the headline over the globe).
import './source.css';
import COAST from '../coast.json';
import { SOURCE } from '../content.js';
import { $, $$, clamp, lerp, still, css, frame, seen, fit, REPO } from '../kit.js';

const RAD = Math.PI / 180, API = 'https://api.github.com/repos/Immortal-Protocols/VioletOS';
const unit = (lat, lon) => { const k = Math.cos(lat * RAD); return [k * Math.sin(lon * RAD), Math.sin(lat * RAD), k * Math.cos(lon * RAD)]; };
const RINGS = COAST.map((r) => { const a = new Float32Array(r.length * 3); r.forEach(([lo, la], i) => a.set(unit(la / 10, lo / 10), i * 3)); return a; });

// where you are, as near as the clock's zone says
const ZONES = { 'Europe/Berlin': [52.5, 13.4, 'Berlin'], 'Europe/London': [51.5, -0.1, 'London'], 'Europe/Paris': [48.9, 2.4, 'Paris'], 'Europe/Amsterdam': [52.4, 4.9, 'Amsterdam'], 'Europe/Brussels': [50.8, 4.4, 'Brussels'], 'Europe/Madrid': [40.4, -3.7, 'Madrid'], 'Europe/Rome': [41.9, 12.5, 'Rome'], 'Europe/Zurich': [47.4, 8.5, 'Zurich'], 'Europe/Vienna': [48.2, 16.4, 'Vienna'], 'Europe/Prague': [50.1, 14.4, 'Prague'], 'Europe/Budapest': [47.5, 19, 'Budapest'], 'Europe/Copenhagen': [55.7, 12.6, 'Copenhagen'], 'Europe/Oslo': [59.9, 10.8, 'Oslo'], 'Europe/Stockholm': [59.3, 18.1, 'Stockholm'], 'Europe/Helsinki': [60.2, 24.9, 'Helsinki'], 'Europe/Dublin': [53.3, -6.3, 'Dublin'], 'Europe/Lisbon': [38.7, -9.1, 'Lisbon'], 'Europe/Athens': [38, 23.7, 'Athens'], 'Europe/Warsaw': [52.2, 21, 'Warsaw'], 'Europe/Kyiv': [50.5, 30.5, 'Kyiv'], 'Europe/Kiev': [50.5, 30.5, 'Kyiv'], 'Europe/Istanbul': [41, 29, 'Istanbul'], 'Europe/Moscow': [55.8, 37.6, 'Moscow'],
  'America/New_York': [40.7, -74, 'New York'], 'America/Chicago': [41.9, -87.6, 'Chicago'], 'America/Denver': [39.7, -105, 'Denver'], 'America/Phoenix': [33.4, -112.1, 'Phoenix'], 'America/Los_Angeles': [34.1, -118.2, 'Los Angeles'], 'America/Anchorage': [61.2, -149.9, 'Anchorage'], 'Pacific/Honolulu': [21.3, -157.9, 'Honolulu'], 'America/Toronto': [43.7, -79.4, 'Toronto'], 'America/Vancouver': [49.3, -123.1, 'Vancouver'], 'America/Mexico_City': [19.4, -99.1, 'Mexico City'], 'America/Sao_Paulo': [-23.6, -46.6, 'São Paulo'], 'America/Bogota': [4.7, -74.1, 'Bogotá'], 'America/Lima': [-12, -77, 'Lima'], 'America/Santiago': [-33.4, -70.7, 'Santiago'], 'America/Argentina/Buenos_Aires': [-34.6, -58.4, 'Buenos Aires'],
  'Asia/Tokyo': [35.7, 139.7, 'Tokyo'], 'Asia/Seoul': [37.6, 127, 'Seoul'], 'Asia/Shanghai': [31.2, 121.5, 'Shanghai'], 'Asia/Hong_Kong': [22.3, 114.2, 'Hong Kong'], 'Asia/Taipei': [25, 121.6, 'Taipei'], 'Asia/Singapore': [1.4, 103.8, 'Singapore'], 'Asia/Kolkata': [19.1, 72.9, 'Mumbai'], 'Asia/Calcutta': [19.1, 72.9, 'Mumbai'], 'Asia/Karachi': [24.9, 67, 'Karachi'], 'Asia/Dhaka': [23.8, 90.4, 'Dhaka'], 'Asia/Dubai': [25.2, 55.3, 'Dubai'], 'Asia/Riyadh': [24.7, 46.7, 'Riyadh'], 'Asia/Jerusalem': [32.1, 34.8, 'Tel Aviv'], 'Asia/Tehran': [35.7, 51.4, 'Tehran'], 'Asia/Jakarta': [-6.2, 106.8, 'Jakarta'], 'Asia/Bangkok': [13.8, 100.5, 'Bangkok'], 'Asia/Ho_Chi_Minh': [10.8, 106.7, 'Ho Chi Minh City'], 'Asia/Manila': [14.6, 121, 'Manila'],
  'Africa/Lagos': [6.5, 3.4, 'Lagos'], 'Africa/Cairo': [30, 31.2, 'Cairo'], 'Africa/Nairobi': [-1.3, 36.8, 'Nairobi'], 'Africa/Johannesburg': [-26.2, 28, 'Johannesburg'], 'Australia/Sydney': [-33.9, 151.2, 'Sydney'], 'Australia/Melbourne': [-37.8, 145, 'Melbourne'], 'Australia/Brisbane': [-27.5, 153, 'Brisbane'], 'Australia/Perth': [-31.9, 115.9, 'Perth'], 'Pacific/Auckland': [-36.8, 174.8, 'Auckland'] };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* no zone */ }
const HERE = ZONES[zone] || [28, -new Date().getTimezoneOffset() / 4, ''], YOU = unit(HERE[0], HERE[1]), CITY = HERE[2].toLowerCase();
// how it could look when many build it: places only, for judging the picture
const EX = [[37.8, -122.4], [40.7, -74], [51.5, -0.1], [52.5, 13.4], [48.9, 2.4], [59.3, 18.1], [41, 29], [6.5, 3.4], [-1.3, 36.8], [19.1, 72.9], [12.97, 77.6], [1.4, 103.8], [35.7, 139.7], [37.6, 127], [-33.9, 151.2], [-23.6, -46.6], [19.4, -99.1], [43.7, -79.4], [30, 31.2], [55.8, 37.6], [31.2, 121.5], [-34.6, -58.4]].map(([a, b], i) => ({ p: unit(a, b), ph: (i * 0.37) % 1 })).filter((e) => e.p[0] * YOU[0] + e.p[1] * YOU[1] + e.p[2] * YOU[2] < 0.9986); // not the one where you are: nobody is there yet

// what stays as the layout is changed: how the ball is turned, and whether the example places show
const T = { lon: -HERE[1] * RAD - 0.45, tilt: 0.32, vel: 0, demo: false,
  // the horizon shows only a band of the ball: it is tipped so that your own latitude is in it
  cap: clamp(-12, HERE[0] - 72, HERE[0] - 45) * RAD };

// the numbers and the last commits, as the repository has them now (kept for the visit, so a reload does not ask again)
const live = { people: SOURCE.counts.people[0], open: SOURCE.counts.open[0] };
const get = (path) => { const k = 'violet-gh:' + path; try { const s = JSON.parse(sessionStorage.getItem(k) || 'null'); if (s && Date.now() - s.t < 6e5) return Promise.resolve(s.d); } catch { /* no store */ }
  return fetch(API + path, { headers: { Accept: 'application/vnd.github+json' } }).then((r) => (r.ok ? r.json() : null)).then((d) => { try { if (d) sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), d: Array.isArray(d) ? d.map(slim) : { open_issues_count: d.open_issues_count } })); } catch { /* full */ } return d; }).catch(() => null); };
const slim = (x) => (x && x.commit ? { sha: x.sha, html_url: x.html_url, author: x.author && { login: x.author.login }, commit: { message: x.commit.message, author: x.commit.author, committer: x.commit.committer } } : { login: x && x.login });
let counts = null, commits = null;
const ago = (iso) => { const s = (Date.now() - Date.parse(iso)) / 1000; if (!(s >= 0)) return ''; for (const [n, w] of [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']]) if (s >= n) { const k = Math.floor(s / n); return `${k} ${w}${k > 1 ? 's' : ''} ago`; } return 'just now'; };

// ── the globe on a 2D canvas. o.horizon: only its top shows (the canvas is the cap). o.label: the element that names your city.
//    o.knock: a headline lying over the ball; the drawing is left out round its letters.
function globe(cv, el, o = {}) {
  const c = cv.getContext('2d'), on = seen(cv, '120px'); let col = null, down = false, lx = 0, ly = 0, lt = 0, R = 200, knock = null;
  cv.addEventListener('pointerdown', (e) => { down = true; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; T.vel = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* gone */ } });
  cv.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - lx, dy = e.clientY - ly, dt = Math.max(4, e.timeStamp - lt) / 1000, a = dx / R; lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
    T.lon += a; T.vel = lerp(T.vel, clamp(a / dt, -5, 5), 0.5); if (!o.horizon && e.pointerType === 'mouse') T.tilt = clamp(T.tilt + dy / R, -0.6, 1); });
  const up = (e) => { if (down && e.timeStamp - lt > 90) T.vel = 0; down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // the lines of a headline over the ball, where they are on the canvas (found again when anything is resized)
  const measure = () => { knock = null; const h = o.knock, node = h && h.firstChild; if (!node || node.nodeType !== 3 || !('letterSpacing' in c)) return; const st = getComputedStyle(h), base = cv.getBoundingClientRect(), r = document.createRange(), text = node.textContent, lines = [];
    for (const m of text.matchAll(/\S+/g)) { r.setStart(node, m.index); r.setEnd(node, m.index + m[0].length); const b = r.getBoundingClientRect(), last = lines[lines.length - 1]; if (last && Math.abs(last.top - b.top) < b.height / 2) last.to = m.index + m[0].length; else lines.push({ from: m.index, to: m.index + m[0].length, left: b.left - base.left, top: b.top - base.top }); }
    knock = { size: parseFloat(st.fontSize), font: (px) => `${st.fontWeight} ${px}px ${st.fontFamily}`, space: parseFloat(st.letterSpacing) || 0, lines: lines.map((l) => ({ text: text.slice(l.from, l.to), left: l.left, top: l.top })) }; };
  if (o.knock) { new ResizeObserver(measure).observe(o.knock); new ResizeObserver(measure).observe(cv); document.fonts?.ready.then(measure); }
  const stop = frame((t, dt) => {
    if (!cv.isConnected) return stop(); if (!on()) return; const { w, h, d } = fit(cv); if (!w || !h) return;
    if (!col) col = { ink: css('--ink', el), acc: css('--accent', el) };
    const Rp = o.horizon ? h / 0.42 : Math.min(w, h) / 2 - d, cx = w / 2, cy = o.horizon ? Rp + d : h / 2, tilt = o.horizon ? T.cap : T.tilt; R = Rp / d;
    if (!down) { T.lon += ((still ? 0 : Math.min(0.07, 20 / R)) + T.vel) * dt; T.vel *= Math.exp(-dt * 2.4); }
    const sl = Math.sin(T.lon), cl = Math.cos(T.lon), st = Math.sin(tilt), ct = Math.cos(tilt);
    c.clearRect(0, 0, w, h); c.globalAlpha = 1; c.strokeStyle = col.ink; c.lineWidth = 1; c.lineJoin = 'round';
    // the ball's edge: one circle
    c.beginPath(); c.arc(cx, cy, Rp, 0, 6.2832); c.stroke();
    // the coasts: each ring as far as it is on the side that faces you, ending on the edge where it goes round
    c.beginPath();
    for (const P of RINGS) { const n = P.length / 3; let px = 0, py = 0, pz = 0;
      for (let i = 0; i <= n; i++) { const k = (i % n) * 3, x = P[k], y = P[k + 1], z = P[k + 2], x1 = x * cl + z * sl, z1 = -x * sl + z * cl, X = cx + x1 * Rp, Y = cy - (y * ct - z1 * st) * Rp, Z = y * st + z1 * ct;
        if (i && (pz > 0) !== (Z > 0)) { const f = pz / (pz - Z), ex = px + (X - px) * f - cx, ey = py + (Y - py) * f - cy, s = Rp / (Math.hypot(ex, ey) || 1); if (Z > 0) { c.moveTo(cx + ex * s, cy + ey * s); c.lineTo(X, Y); } else c.lineTo(cx + ex * s, cy + ey * s); }
        else if (Z > 0) { if (i && pz > 0) c.lineTo(X, Y); else c.moveTo(X, Y); }
        px = X; py = Y; pz = Z; } }
    c.stroke();
    // the people: a small square where each is; now and then a square ring goes out from it, slowly. You: an empty square.
    const box = (X, Y, s, wd) => { const x0 = Math.round(X - s / 2), y0 = Math.round(Y - s / 2); s = Math.round(s); c.fillRect(x0, y0, s, wd); c.fillRect(x0, y0 + s - wd, s, wd); c.fillRect(x0, y0 + wd, wd, s - 2 * wd); c.fillRect(x0 + s - wd, y0 + wd, wd, s - 2 * wd); };
    const mark = (p, ph, you) => { const x1 = p[0] * cl + p[2] * sl, z1 = -p[0] * sl + p[2] * cl, Z = p[1] * st + z1 * ct, X = cx + x1 * Rp, Y = cy - (p[1] * ct - z1 * st) * Rp, a = clamp((Z - 0.08) * 5);
      if (you && o.label) { const la = clamp((Z - (o.horizon ? 0.16 : 0.42)) * 5); o.label.style.opacity = la; if (la > 0) o.label.style.transform = `translate(${(X / d + 13).toFixed(1)}px, ${(Y / d).toFixed(1)}px) translateY(-50%)`; }
      if (a <= 0) return; const s = Math.round((you ? 9 : 5) * d); c.fillStyle = col.acc; c.globalAlpha = a;
      if (you) box(X, Y, s, Math.max(1, Math.round(1.5 * d))); else c.fillRect(Math.round(X - s / 2), Math.round(Y - s / 2), s, s);
      if (!still) { const u = ((t / 10 + ph) % 1) / 0.26; if (u < 1) { const e = 1 - (1 - u) ** 3; c.globalAlpha = a * (1 - u) * 0.75; box(X, Y, s * (1.6 + e * (you ? 2.4 : 3.2)), Math.max(1, Math.round(d))); } } };
    if (T.demo) for (const e of EX) mark(e.p, e.ph, false); mark(YOU, 0, true); c.globalAlpha = 1;
    // a headline over the ball: the drawing gives way round its letters, and between them from the baseline to the capitals' height
    if (knock) { c.save(); c.globalCompositeOperation = 'destination-out'; c.font = knock.font(knock.size * d); c.letterSpacing = `${knock.space * d}px`; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = knock.size * d * 0.36;
      const mH = c.measureText('H'), up2 = mH.fontBoundingBoxAscent, cap = mH.actualBoundingBoxAscent, air = knock.size * d * 0.18;
      for (const l of knock.lines) { const x = l.left * d, y = l.top * d + up2; c.strokeText(l.text, x, y); c.fillText(l.text, x, y); c.fillRect(x - air, y - cap - air, c.measureText(l.text).width + 2 * air, cap + 2 * air); } c.restore(); }
  });
  return { stop, look() { col = null; } };
}

// ── the parts every layout is made of
const H2 = `<h2>${SOURCE.head}</h2>`, KEYS = '<div class="layouts" data-layouts="source"></div>', BODY = `<p class="body">${SOURCE.body}</p>`;
const ways = (as) => `<ul class="source-ways ${as} rise">${SOURCE.ways.map(([n, s]) => `<li><b>${n}</b><span>${s}</span></li>`).join('')}</ul>`;
const count = (k) => `<p class="print source-print"><b data-n="${k}">${live[k]}</b> ${SOURCE.counts[k][1]}</p>`;
const you = () => `<p class="print source-print">where you are: ${CITY ? `<b>${CITY}</b>, ` : ''}nobody yet</p>`;
const demo = () => `<button type="button" class="print source-demo" aria-pressed="${T.demo}">as it could look</button>`;
const repo = (as = '') => `<a class="key ${as}" href="${REPO}" rel="noopener">open the repo on github</a>`;
const CANVAS = '<canvas role="img" aria-label="The Earth, drawn in line and turning. Drag to turn it."></canvas>', NAME = `<span class="print source-here" aria-hidden="true">${CITY}</span>`;
const ball = `<div class="source-ball">${CANVAS}${NAME}</div>`;

const build = {
  // sheet: the headline and the words at the top left, the globe on the right golden line, small print on one baseline at the foot
  a: () => `<div class="source-a">${H2.replace("<h2", "<h2 class=\"rise\"")}${KEYS}
    <div class="source-col">${BODY}${ways('rows')}<div class="keys">${repo()}</div></div>${ball}
    <div class="source-foot">${you()}${count('people')}${count('open')}${demo()}</div></div>`,
  // horizon: the top of a very large globe rises from the foot; the ways stand over it on one baseline
  b: () => `<div class="source-b"><div class="sec-head keyed rise">${H2}${KEYS}<div class="source-intro">${BODY}${repo()}</div></div>${ways('cols')}
    <div class="source-land"><div class="source-cap">${CANVAS}${NAME}</div><div class="source-end left">${count('people')}${you()}</div><div class="source-end right">${count('open')}${demo()}</div></div></div>`,
  // log: what was written last, live, beside a smaller globe
  c: () => `<div class="source-c"><div class="sec-head keyed rise">${H2}${KEYS}${BODY}</div>
    <div class="source-grid"><div class="source-log"><p class="print">what was written last</p><ol></ol></div>
      <div class="source-side">${ball}<div class="source-under">${count('people')}${count('open')}${you()}${demo()}</div></div>${ways('cols')}<div class="source-go">${repo('wide')}</div></div></div>`,
  // centred: the headline over the upper part of a very large globe, the numbers at its equator
  d: () => `<div class="source-d"><div class="source-stage">${KEYS}${ball}${H2}
      <div class="source-eq left">${count('people')}</div><div class="source-eq right">${count('open')}</div><div class="source-foot">${you()}${demo()}</div></div>
    <div class="source-after">${BODY}${ways('cols')}<div class="keys">${repo()}</div></div></div>`,
};

// the last six commits, each a plain row; if they cannot be had, nothing stands in their place and the layout closes up
function log(root) {
  const list = $('.source-log ol', root); if (!list) return; commits = commits || (/[?&]nolog/.test(location.search) ? Promise.resolve(null) : get('/commits?per_page=6'));
  commits.then((d) => { if (!list.isConnected) return; const rows = (Array.isArray(d) ? d : []).filter((x) => x && x.commit && x.commit.message).slice(0, 6); if (!rows.length) { root.classList.add('nolog'); return; }
    for (const x of rows) { const li = document.createElement('li'), a = document.createElement('a'), m = document.createElement('span'), w = document.createElement('span'), s = document.createElement('span');
      a.href = String(x.html_url || '').startsWith('https://github.com/') ? x.html_url : REPO; a.rel = 'noopener'; m.className = 'source-msg'; m.textContent = x.commit.message.split('\n')[0].trim();
      w.className = 'print source-print'; w.textContent = [(x.author && x.author.login) || (x.commit.author && x.commit.author.name) || '', ago((x.commit.committer || x.commit.author || {}).date)].filter(Boolean).join(' · ');
      s.className = 'print source-sha'; s.textContent = String(x.sha || '').slice(0, 7); a.append(m, s, w); li.append(a); list.append(li); }
    root.classList.add('haslog'); });
}

export default {
  id: 'source',
  layouts: ['a', 'b', 'c', 'd'],
  mount(el, ctx) {
    let g = null, near = false;
    const numbers = () => { for (const k of ['people', 'open']) $$(`[data-n="${k}"]`, el).forEach((n) => { n.textContent = live[k]; }); };
    ctx.onLayout((v) => {
      if (g) g.stop(); el.innerHTML = (build[v] || build.a)(); const root = el.firstElementChild, cv = $('canvas', el), land = $('.source-land', el);
      g = globe(cv, el, { horizon: v === 'b', label: $('.source-here', el), knock: v === 'd' ? $('h2', el) : null });
      $('.source-demo', el).addEventListener('click', (e) => { T.demo = !T.demo; e.currentTarget.setAttribute('aria-pressed', T.demo); });
      // horizon: the small print at each end stands just over the ball's edge, wherever that is at this width
      if (land) { const place = () => { const w = land.clientWidth, R = cv.clientHeight / 0.42, m = parseFloat(getComputedStyle(el).paddingLeft) || 0;
        const ends = $$('.source-end', land), bw = Math.max(...ends.map((b) => b.offsetWidth)), bh = Math.max(...ends.map((b) => b.offsetHeight)), u = Math.min(R, Math.max(0, w / 2 - m - bw));
        land.style.setProperty('--y', `${Math.max(0, Math.round(R - Math.sqrt(R * R - u * u) - bh - 28))}px`); };
        new ResizeObserver(place).observe(land); document.fonts?.ready.then(place); }
      if (near) ask();
    });
    // GitHub is asked only when the section is about to be seen (its public API allows few calls an hour)
    const ask = () => { const root = el.firstElementChild; if (root && root.classList.contains('source-c') && !root.dataset.log) { root.dataset.log = '1'; log(root); }
      counts = counts || Promise.all([get(''), get('/contributors?per_page=100')]).then(([d, p]) => { if (d && d.open_issues_count != null) live.open = d.open_issues_count; if (Array.isArray(p) && p.length) live.people = p.length; });
      counts.then(numbers); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; io.disconnect(); ask(); } }, { rootMargin: '100% 0px' }); io.observe(el);
    ctx.onLook(() => { if (g) g.look(); });
  },
};
