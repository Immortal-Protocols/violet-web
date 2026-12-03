import { createPhone, DESIGNS, SOC, TAGS, TW, TH, PLATE, ALERTS } from './phone.js';
import { ground } from './ground.js';
import { onLook, lookPanel, SCANS } from './look.js';
import { scenes } from './scenes.js';
import { createBench } from './bench.js';
import DOTS from './dots.json';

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
const CMP = { cols: [['Violet', '$99'], ['iPhone', 'from $799'], ['Android phone', '$100 to $1,300']], rows: [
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
  const c = CMP; $('#cmp').innerHTML = `<div class="cmp-row cmp-head" role="row"><span role="columnheader"></span>${c.cols.map(([n, p], i) => `<span role="columnheader" class="${i ? '' : 'us'}"><b>${n}</b><em>${p}</em></span>`).join('')}</div>` +
    c.rows.map(([k, ...cells]) => `<div class="cmp-row" role="row"><span role="rowheader">${k}</span>${cells.map(([v, note], i) => `<span role="cell" class="${i ? '' : 'us'}"><b>${v}</b>${note ? `<i>${note}</i>` : ''}</span>`).join('')}</div>`).join('');
  const ms = $('#missions');
  MISSIONS.forEach(([name, area, icon], i) => { const a = document.createElement('a'); a.className = `mission rise${area === 'yours' ? ' yours' : ''}`; a.href = REPO; a.rel = 'noopener'; a.style.setProperty('--d', `${i * 40}ms`);
    a.innerHTML = `<canvas aria-hidden="true"></canvas><span class="mission-area">${area}</span><b>${name}</b><em>${area === 'yours' ? 'start it' : 'take it'}</em>`; ms.append(a); dotPicture($('canvas', a), icon, area === 'yours' ? '--on-accent' : '--ink'); });
  $('#faq-list').innerHTML = FAQ.map(([q, a], i) => `<div class="faq-item"><button type="button" class="faq-q" aria-expanded="false" aria-controls="fa${i}"><span>${q}</span><i></i></button><div class="faq-a" id="fa${i}" role="region"><div><p>${a}</p></div></div></div>`).join('');
  $('#faq-list').addEventListener('click', (e) => { const b = e.target.closest('.faq-q'); if (!b) return; const it = b.parentElement, open = !it.classList.contains('open'); it.classList.toggle('open', open); b.setAttribute('aria-expanded', open); });
  $$('.sec-head, .proof-box, .sub, .use, .try, .commons, .panel, .bench, .cmp, .order, .split > h2, .faq').forEach((el) => el.classList.add('rise'));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('.rise').forEach((el) => io.observe(el));
}

// ── The kernel, line by line: two boxes at one scale, each holding 10,000 lines of code. In theirs the lines keep
//    coming (it is one box of 3,000) and none is proven; in ours they are all there is, and each turns as it is checked.
function proof() {
  const COLS = 40, ROWS = 250, N = COLS * ROWS, rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const lines = (seed) => { const r = rnd(seed), a = new Float32Array(N * 2); let ind = 0; for (let i = 0; i < N; i++) { if (r() > 0.7) ind = Math.max(0, Math.min(3, ind + (r() > 0.5 ? 1 : -1))); const blank = r() < 0.1; a[i * 2] = ind * 0.09; a[i * 2 + 1] = blank ? 0 : 0.18 + r() * (0.78 - ind * 0.09); } return a; };
  const boxes = [1, 2, 3].map((s) => lines(s * 977)), mine = lines(4242);
  const setup = (cv) => { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; } return false; };
  const draw = (c, w, h, L, col, from = 0, to = N, oy = 0) => { const cw = w / COLS, rh = h / ROWS, th = Math.max(1, rh * 0.5); c.fillStyle = col; for (let i = from; i < to; i++) { const len = L[i * 2 + 1]; if (!len) continue; const cx = Math.floor(i / ROWS), ry = i % ROWS; c.fillRect(cx * cw + (0.08 + L[i * 2]) * cw, oy + ry * rh, len * cw * 0.84, th); } };
  const wall = $('canvas[data-lines="wall"]'), ours = $('canvas[data-lines="ours"]'), wn = $('#wall-n'), on = $('#ours-n'), wc = wall.getContext('2d'), oc = ours.getContext('2d');
  let seen = false, p = 0, done = 0, scroll = 0, last = performance.now(), dirty = true, tiles = []; onLook(() => { dirty = true; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: '80px' }).observe($('#proof')); $('.proof-box.us').addEventListener('click', () => { p = 0; done = 0; dirty = true; });
  (function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!seen) return;
    const faint = css('--ink-3'), acc = css('--accent');
    if (setup(wall) || dirty) { tiles = boxes.map((L) => { const t = document.createElement('canvas'); t.width = wall.width; t.height = wall.height; draw(t.getContext('2d'), t.width, t.height, L, faint); return t; }); }
    if (setup(ours) || dirty) { oc.clearRect(0, 0, ours.width, ours.height); draw(oc, ours.width, ours.height, mine, faint); draw(oc, ours.width, ours.height, mine, acc, 0, done); dirty = false; }
    // theirs: the next box, and the next
    if (!still) scroll += dt * wall.height * 0.16; const hgt = wall.height, k = Math.floor(scroll / hgt), off = scroll - k * hgt; wc.clearRect(0, 0, wall.width, hgt); wc.globalAlpha = 0.75; wc.drawImage(tiles[k % 3], 0, -off); wc.drawImage(tiles[(k + 1) % 3], 0, hgt - off); wc.globalAlpha = 1;
    const txt = `box ${String(1 + (k % 3000)).padStart(4, '0')} of 3,000 · proven 0`; if (wn.textContent !== txt) wn.textContent = txt;
    // ours: checked line by line, once, and then it stands
    if (p < N) { p = still ? N : Math.min(N, p + dt * N / 9); const to = Math.floor(p); draw(oc, ours.width, ours.height, mine, acc, done, to); done = to; on.textContent = `proven ${to.toLocaleString('en-US')} of 10,000`; }
  })(performance.now());
}

// ── Try it: ask for an app, watch it made on the handset, share it to the store ─────────────────────────────────
function tryIt(sp) {
  const view = sp.make; if (!view) return;
  const picks = $$('.try-picks button'), go = $('#try-go'), words = $('#try-words'), steps = $$('#try-steps li'), clockEl = $('#try-clock'), share = $('#try-share'), store = $('#try-store');
  let pick = picks[0], film = null, running = false, made = false, typing = 0;
  const row = ([icon, name, by, n], mine) => { const li = document.createElement('li'); if (mine) li.className = 'mine'; li.innerHTML = `<canvas aria-hidden="true"></canvas><b>${name}</b><span>by ${by}</span><em>${n.toLocaleString('en-US')}</em>`; dotPicture($('canvas', li), icon, mine ? '--accent' : '--ink'); return li; };
  STORE.forEach((r) => store.append(row(r)));
  const reset = () => { running = false; made = false; steps.forEach((s) => s.classList.remove('on', 'now')); clockEl.textContent = '00.0 s'; share.disabled = true; share.textContent = 'share it'; go.textContent = 'make it'; view.rest(); $('#try').classList.remove('done'); };
  const type = (text) => { clearInterval(typing); let i = 0; words.textContent = ''; if (still) { words.textContent = text; return; } typing = setInterval(() => { words.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(typing); }, 26); };
  picks.forEach((b) => b.addEventListener('click', () => { pick = b; picks.forEach((x) => x.setAttribute('aria-pressed', x === b)); type(b.dataset.say); reset(); }));
  go.addEventListener('click', () => { reset(); film = view.play(pick.dataset.film); running = true; go.textContent = 'making…'; });
  share.addEventListener('click', () => { if (!made) return; share.disabled = true; share.textContent = 'shared'; const li = row(['build', pick.dataset.name, 'you', 1], true); store.prepend(li); li.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2,0,0,1)' });
    let n = 1; const em = $('em', li), up = setInterval(() => { n += 1 + Math.floor(Math.random() * 4); em.textContent = n.toLocaleString('en-US'); if (n > 240 || !li.isConnected) clearInterval(up); }, 420); while (store.children.length > 5) store.lastElementChild.remove(); });
  (function tick() { requestAnimationFrame(tick); if (!running || !film) return; const tm = film.currentTime; clockEl.textContent = `${clamp(tm - 0.9, 0, MAKE - 0.9).toFixed(1).padStart(4, '0')} s`;
    let n = -1; steps.forEach((s, i) => { const live = tm >= +s.dataset.at; s.classList.toggle('on', live); if (live) n = i; }); steps.forEach((s, i) => s.classList.toggle('now', i === n && tm < MAKE));
    if (tm >= MAKE && !made) { made = true; share.disabled = false; go.textContent = 'make it again'; $('#try').classList.add('done'); } if (film.ended) running = false; })();
}

// ── The story ───────────────────────────────────────────────────────────────────────────────────────────────
const PI = Math.PI, Z = 2.6;
const BASE = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, pulse: 0, scan: 0, xr: 1, band: 0, hl: 0, pal: 0, sl: 0, mind: 1, alert: 0, spin: 0 };
const POSES = {
  hero: { x: 0, y: 0.25, s: 1.1, rx: -0.03, ry: 0, rz: 0, spin: 1 },
  kernel: { x: 6.3, y: 0, s: 1.14, rx: 0.06, ry: PI + 0.44, rz: -0.03, glass: 1, pulse: 0.45 },
  // the processor brought to the middle of the right half, its lid lifted away
  chip: { x: 8 + SOC.x * Z * Math.cos(0.1), y: 0.4 - SOC.y * Z * Math.cos(0.2), s: Z, rx: 0.2, ry: PI + 0.1, rz: 0, glass: 1, lift: 1, focus: 1, pulse: 1 },
  // taken apart, every layer of it in the open
  open: { x: -5.4, y: 0, s: 0.9, rx: 0.14, ry: PI - 1.0, rz: 0.02, glass: 1, ex: 1, pulse: 0.7 },
  apps: { x: 6.6, y: -0.1, s: 1.16, rx: 0.02, ry: -0.44, rz: 0 },
  // the model that watches: slices of a brain, which mould into the handset
  mind: { x: -5.9, y: 0, s: 1.04, rx: 0, ry: PI, rz: 0, scan: 1, xr: 0, sl: 1, mind: 0, pal: 3 },
  defense: { x: -5.9, y: 0, s: 1.08, rx: 0, ry: PI + 0.3, rz: 0, scan: 1, band: 1, alert: 1, pal: 3 },
  layers: { x: -5.9, y: 0, s: 1.2, rx: 0, ry: PI - 0.12, rz: 0, scan: 1, hl: 1, pal: 2 },
  end: { x: -5.9, y: 0, s: 1.2, rx: 0, ry: PI + 0.12, rz: 0, scan: 1, hl: 4, pal: 0 },   // the layers are read through to the last before the page moves on
};
const NARROW = { hero: { y: 2.9, s: 0.68 }, kernel: { y: 4.6, s: 0.58 }, chip: { x: SOC.x * 1.5, y: 4.9 - SOC.y * 1.5 * Math.cos(0.2), s: 1.5 }, open: { x: 1.2, y: 4.8, s: 0.5 }, apps: { y: 5.2, s: 0.52 }, mind: { y: 4.8, s: 0.5 }, defense: { y: 4.6, s: 0.56 }, layers: { y: 5.2, s: 0.52 }, end: { y: 5.2, s: 0.52 } };
// the four layers: each lights its own parts of the handset, in its own colours
const LAYER = [2, 1, 3, 0];
// how long a chapter's words stay before and after its own place in the scroll
const HOLD = { defense: [0.95, 0], layers: [0, 0.62] };
const MAKE = 15.2;   // seconds in the film from the words to the app on Home

function story() {
  const sec = $('#story'), pin = $('.pin', sec), stage = $('#stage'), chs = $$('[data-ch]', sec), names = chs.map((c) => c.dataset.ch), N = chs.length;
  const phone = createPhone(stage); onLook((L) => { phone.setMode(L); phone.pinPalette(SCANS.indexOf(L.scan) - 1); });
  const hint = $('.hint'), links = $$('.bar-links a'), layerEls = $$('#layers li'), alertEl = $('#alert');
  const partEls = phone.apart().map((p) => { const el = document.createElement('div'); el.className = 'part'; el.textContent = p.name; $('#tags').append(el); return el; });
  const tags = TAGS.map((T) => { const el = document.createElement('div'); el.className = `tag${T.on ? ' on' : ''}`; el.innerHTML = `<i></i><p><b>${T.name}</b>${T.note ? `<span>${T.note}</span>` : ''}</p>`; $('#tags').append(el); return el; });
  document.fonts.ready.then(() => phone.repaint());

  let narrow = false, W = 1, H = 1;
  const size = () => { W = pin.clientWidth; H = pin.clientHeight; narrow = W < 820; phone.resize(W, H); };
  new ResizeObserver(size).observe(pin); size();
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') phone.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });

  const poseOf = (n) => { const p = { ...BASE, ...POSES[n] }; return narrow ? { ...p, x: 0, ...NARROW[n] } : p; };
  const KEYS = Object.keys(BASE), at = (n) => names.indexOf(n), ai = at('apps'), mi = at('mind'), di = at('defense'), li = at('layers');
  let last = performance.now(), cur = -1, inApps = false, clock = 0, shown = -1;
  phone.setScreens('os.mp4');
  // how an app is made, beside the handset: the lines arrive as the film on the screen reaches them
  const rows = $$('#making li[data-at]'), mClock = $('#making-clock'), mBar = $('#making-bar');
  function making(dt, on) {
    const film = phone.film('build.mp4'), len = MAKE + 6.8;
    if (film && film.readyState > 1 && !film.paused) clock = film.currentTime; else if (on) clock = (clock + dt) % len;
    const tm = clamp(clock - 0.9, 0, MAKE - 0.9); mClock.textContent = `${tm.toFixed(1).padStart(4, '0')} s`; mBar.style.transform = `scaleX(${(tm / (MAKE - 0.9)).toFixed(4)})`;
    let n = 0; rows.forEach((r, i) => { const live = clock >= +r.dataset.at; r.classList.toggle('on', live); if (live) n = i; }); rows.forEach((r, i) => r.classList.toggle('now', i === n && clock < MAKE)); $('#making').classList.toggle('done', clock >= MAKE);
  }
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const r = sec.getBoundingClientRect(); if (r.bottom < -40 || r.top > innerHeight + 40) return;
    const q = clamp(-r.top / (r.height - innerHeight)) * (N - 1);
    // the handset rests while a chapter is read and moves in the scroll between two
    const i = Math.min(N - 2, Math.floor(q)), f = smooth((q - i - 0.22) / 0.56), A = poseOf(names[i]), B = poseOf(names[i + 1]), T = phone.target;
    for (const k of KEYS) T[k] = lerp(A[k], B[k], f);
    T.a = 1;
    // to the chip: the lid lifts once the camera is near, then the die shows
    if (names[i + 1] === 'chip') { T.lift = smooth((f - 0.35) / 0.5); T.focus = smooth((f - 0.75) / 0.25); }
    if (names[i] === 'chip') { T.focus = 1 - smooth(f / 0.25); T.lift = 1 - smooth((f - 0.1) / 0.5); }
    // from the system on the screen to the slices: the handset leaves where it stands, the slices arrive where they stay
    if (i === ai) { const P2 = f < 0.45 ? A : B; for (const k of KEYS) T[k] = P2[k]; T.a = f < 0.45 ? 1 - smooth(f / 0.4) : smooth((f - 0.5) / 0.4); }
    // a brain moulds into the handset, the stack closes, and the handset's own scan takes its place
    if (i === mi) { T.mind = smooth(f / 0.86); T.sl = 1 - smooth((f - 0.8) / 0.2); T.xr = smooth((f - 0.76) / 0.24); T.band = T.alert = f > 0.97 ? 1 : 0; }
    // the layers: the scroll takes the light from one to the next
    const lp = clamp((q - (li - 0.3)) / 1.05) * (LAYER.length - 1), l0 = Math.min(LAYER.length - 2, Math.floor(lp)), lf = smooth((lp - l0 - 0.2) / 0.6);
    if (q >= li - 0.45) { T.hl = 1 + l0 + lf; T.pal = lerp(LAYER[l0], LAYER[l0 + 1], lf); T.band = 0; T.alert = 0; }
    const active = q >= li - 0.45 ? Math.round(l0 + lf) : -1; layerEls.forEach((el, j) => el.classList.toggle('on', j === active));
    // the film of the making starts again as the handset turns its face to you
    const nowApps = q > ai - 0.5 && q < ai + 0.42; if (nowApps && !inApps) { const f = phone.film('build.mp4'); phone.setScreens(f && f.readyState > 1 ? 'build.mp4' : 'os.mp4'); phone.replay('build.mp4'); phone.replay('os.mp4'); clock = 0; } inApps = nowApps; making(dt, nowApps);
    phone.frame(dt);

    chs.forEach((el, j) => {
      const d0 = q - j, [hb, ha] = HOLD[names[j]] || [0, 0], d = d0 < 0 ? Math.min(0, d0 + hb) : Math.max(0, d0 - ha), o = 1 - smooth((Math.abs(d) - 0.2) / 0.22), centred = !narrow && j > 0;
      el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      el.style.transform = `translate3d(0, calc(${centred ? '-50%' : '0px'} + ${(-d * 70).toFixed(1)}px), 0)`;
    });
    hint.style.opacity = q < 0.06 ? 1 : 0;
    // the names of the parts, once the back is glass
    const st = phone.state, an = TAGS.map((t) => phone.project(...t.at)), e1 = phone.project(-3.75, 0, 0).x, e2 = phone.project(3.75, 0, 0).x, atRight = (e1 + e2) / 2 > W / 2, col = atRight ? Math.max(e1, e2) + 24 : Math.min(e1, e2) - 24;
    const glass = smooth((st.glass - 0.7) / 0.3) * (T.spin > 0.15 ? 0 : 1) * (1 - st.scan) * (1 - smooth(st.ex * 4)), near = st.lift > 0.4;
    tags.forEach((el, j) => { const a = an[j], on = TAGS[j].on, show = glass * (on ? 1 : 1 - smooth(st.lift / 0.25)), dir = near || atRight ? 1 : -1, lead = near ? 150 : Math.max(10, Math.abs(col - a.x));
      el.style.opacity = show; el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`; el.firstChild.style.transform = `scaleX(${(dir * lead / 100).toFixed(3)})`;
      el.lastChild.style.transform = `translate3d(${dir > 0 ? `${(lead + 10).toFixed(1)}px` : `calc(${(-lead - 10).toFixed(1)}px - 100%)`}, -50%, 0)`; el.lastChild.style.textAlign = dir > 0 ? 'left' : 'right'; });
    // the names of the layers, while it is apart
    const exo = smooth((st.ex - 0.75) / 0.25) * (1 - st.scan); if (exo > 0.01 || partEls[0].style.opacity > 0) phone.apart().forEach((p, j) => { partEls[j].style.opacity = exo; partEls[j].classList.toggle('up', p.side > 0); partEls[j].style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, ${p.side > 0 ? '-100%' : '0'})`; });
    // what the defence caught, said beside the place
    const al = phone.alert; alertEl.classList.toggle('on', al.on && st.alert > 0.6); alertEl.dataset.phase = al.phase;
    if (al.on) { alertEl.style.transform = `translate3d(${al.x.toFixed(1)}px, ${al.y.toFixed(1)}px, 0)`; alertEl.style.setProperty('--lead', `${Math.max(40, Math.max(e1, e2) - al.x + 18).toFixed(0)}px`); if (shown !== al.i) { shown = al.i; const A2 = ALERTS[al.i]; $('b', alertEl).textContent = A2.app; $('span', alertEl).textContent = A2.did; $('em', alertEl).textContent = A2.end; } }
    const atN = Math.round(q); if (atN !== cur) { cur = atN; const n = names[atN], id = n === 'chip' ? 'kernel' : n === 'layers' || n === 'end' || n === 'mind' ? 'defense' : n; links.forEach((l) => l.toggleAttribute('aria-current', l.getAttribute('href') === `#${id}`)); }
  }
  requestAnimationFrame(tick);

  // a link to a chapter goes to the place in the scroll where that chapter is read
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const j = names.indexOf(a.getAttribute('href').slice(1)); if (j < 1) return; e.preventDefault();
    scrollTo({ top: sec.offsetTop + (j / (N - 1)) * (sec.offsetHeight - innerHeight), behavior: still ? 'auto' : 'smooth' });
  }));
  return phone;
}

// ── The laser on the page: it writes our drawings one after another, line by line, only where there is something ──
function laserLoop(phone, own) {
  const cv = $('#bench'), bench = createBench(cv), c = bench.back.ctx, rState = $('#bench-state'), rLine = $('#bench-line');
  onLook((L) => bench.setAccent(L.pure)); new ResizeObserver(() => bench.resize(cv.clientWidth, cv.clientHeight)).observe(cv);
  let seen = false; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: '100px' }).observe(cv);
  const heat = document.createElement('canvas'); heat.width = TW; heat.height = TH; const hc = heat.getContext('2d'), spans = new Map();
  const spanOf = (d) => { if (spans.has(d)) return spans.get(d); const px = d.getContext('2d').getImageData(0, 0, TW, TH).data, s = new Array(TH); for (let y = 0; y < TH; y++) { let a = -1, b = -1; for (let x = 0; x < TW; x += 2) if (px[(y * TW + x) * 4] > 60) { if (a < 0) a = x; b = x; } if (a >= 0) s[y] = [a, b + 2]; } spans.set(d, s); return s; };
  let i = 0, y = 0, rest = 0, last = performance.now();
  (function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!seen) return;
    const list = own() ? [own(), ...DESIGNS.map((_, k) => phone.designCanvas(k))] : DESIGNS.map((_, k) => phone.designCanvas(k)), d = list[i % list.length], sp = spanOf(d);
    hc.globalCompositeOperation = 'destination-out'; hc.fillStyle = `rgba(0,0,0,${clamp(dt * 4)})`; hc.fillRect(0, 0, TW, TH); hc.globalCompositeOperation = 'source-over';
    let lit = false, sx = 0;
    if (y < TH) { let rows = still ? TH : Math.max(1, Math.round(150 * dt)); while (rows > 0 && y < TH) { const s = sp[y]; if (s) { hc.fillStyle = 'rgba(255,120,40,0.95)'; hc.fillRect(s[0], y, s[1] - s[0], 1.5); sx = s[0] + (s[1] - s[0]) * (0.5 + 0.5 * Math.sin(y * 0.9)); lit = true; rows--; } y++; } }
    else { rest += dt; if (rest > 2.4) { rest = 0; y = 0; i++; hc.clearRect(0, 0, TW, TH); } }
    c.globalCompositeOperation = 'source-over'; c.fillStyle = PLATE; c.fillRect(0, 0, TW, TH); c.drawImage(d, 0, 0, TW, Math.min(TH, y), 0, 0, TW, Math.min(TH, y)); if (y < TH) { c.fillStyle = PLATE; c.fillRect(0, Math.min(TH, y), TW, TH); }
    c.globalCompositeOperation = 'lighter'; c.drawImage(heat, 0, 0); c.globalCompositeOperation = 'source-over'; bench.back.touch();
    bench.setLaser(sx / TW, y / TH, lit); rState.textContent = lit ? 'writing' : y >= TH ? 'done' : 'moving'; rLine.textContent = `${String(Math.min(TH, y)).padStart(4, '0')} / ${TH}`; if (!still && lit === false && y < TH) bench.setLaser(sx / TW, y / TH, false);
    bench.frame(dt); })(performance.now());
}

function cart() {
  let n = 1; const show = () => { for (const id of ['#price', '#sub', '#total', '#pay-total']) $(id).textContent = 99 * n; $('#qty').textContent = n; };
  $$('.qty button').forEach((b) => b.addEventListener('click', () => { n = clamp(n + +b.dataset.q, 1, 9); show(); }));
  $('#checkout').addEventListener('click', () => { $('#checkout').hidden = true; $('#pay').hidden = false; $('#pay input').focus({ preventScroll: true }); });
  // nothing is sent anywhere yet: the form is here so the way to order can be seen and judged
  $('#pay').addEventListener('submit', (e) => { e.preventDefault(); $('#pay-note').textContent = 'This is a preview of the order. Nothing was sent and nothing was charged.'; });
}

ground(); lookPanel(); content(); proof();
const phone = story(); cart(); window.violet = { phone };
const sp = scenes(onLook); tryIt(sp);
// the bar: clear over the story, on a little of the ground's colour over everything after it, and in the tones of the part under it
{ const bar = $('.bar'), tone = $('.tone'), st = $('#story'); let was = ''; const set = () => { const r = tone.getBoundingClientRect(), k = `${st.getBoundingClientRect().bottom < 60 ? 1 : 0}${r.top < 30 && r.bottom > 30 ? 'grey' : ''}`; if (k === was) return; was = k; bar.classList.toggle('over', k[0] === '1'); bar.dataset.tone = k.slice(1); }; addEventListener('scroll', set, { passive: true }); set(); }
$$('#commons-keys button').forEach((b) => b.addEventListener('click', () => { $$('#commons-keys button').forEach((x) => x.setAttribute('aria-pressed', x === b)); sp.commons?.group(+b.dataset.n); $('#cm-phones').textContent = b.dataset.n; }));
// a back made on the laser page comes with you: onto the handset, into the order, under the laser
let ownBack = null;
try { const kept = localStorage.getItem('violet-back'); if (kept) { const im = new Image(); im.onload = () => { const i = phone.addDesign(im); phone.setDesign(i, { user: true }); ownBack = phone.designCanvas(i); sp.order?.setBack(ownBack); $('#cart-back').textContent = 'your own'; }; im.src = kept; } } catch { /* nothing kept */ }
document.fonts.ready.then(() => laserLoop(phone, () => ownBack));
