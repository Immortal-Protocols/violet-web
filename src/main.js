import { createPhone, DESIGNS, SOC, TAGS, TW, TH, PLATE } from './phone.js';
import { ground } from './ground.js';
import { onLook, lookPanel, SCANS } from './look.js';
import { specimens } from './specimens.js';
import { createBench } from './bench.js';
import { reel } from './reel.js';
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
const TILES = [
  { name: 'Violet Agent', note: 'Talk to it. It builds your apps.', icon: 'build', wide: true },
  { name: 'Ladybird Browser', icon: 'browser' },
  { name: 'Bitchat', note: 'Mesh chat. No network needed.', icon: 'messages' },
  { name: 'Locomo Music', icon: 'music' },
  { name: 'Settings', icon: 'settings' },
  { name: 'Whatever you ask for', note: 'Say it. It gets a tile here.', icon: 'store', wide: true, ask: true },
];
const CMP = [
  ['Price', '$99', 'about $800 and up', '$100 to $1,300', 'xx', 'price'],
  ['Kernel', 'seL4, mathematically proven', 'XNU, no proof', 'Linux, no proof', 'xx'],
  ['Code you must trust', 'about 10,000 lines', 'millions of lines', 'over 30 million lines', 'xx'],
  ['Source', 'all of it open', 'closed', 'open in part', 'x-'],
  ['A new app', 'ask, and it’s built in seconds', 'what the App Store has', 'what the Play Store has', 'xx'],
  ['Defense', 'an LLM watching, live', 'review before release', 'scans', '--'],
  ['The back', 'your own design, lasered', 'a colour', 'a colour', 'xx'],
];
const BUILD = [
  ['01', 'Phone Internet on the Moto G Play', 'radio', 'open'], ['02', 'Bluetooth on the Moto G Play', 'radio', 'open'], ['03', 'All eight cores', 'kernel', 'open'], ['04', 'A camera app', 'apps', 'open'],
  ['05', 'Verified boot on the handset', 'security', 'open'], ['06', 'Community compute', 'agent', 'in design'], ['07', 'Violet on more phones', 'hardware', 'open'], ['08', 'Whatever you want on it', 'yours', 'yours'],
];
const FAQ = [
  ['Which phone is it?', 'A Motorola Moto G Play 2024 with Violet OS installed and your drawing on its back: a 6.5 inch screen, a Snapdragon 680, a 5000 mAh battery and a fingerprint reader in the power key.'],
  ['Is there Android underneath?', 'No. No Android and no Linux. Violet OS runs directly on seL4, and its apps are ordinary programs in Rust, C, Go or Python.'],
  ['Do I need a Mac?', 'For the agent, today, yes. The agent thinks and builds on your Mac and installs what it made on the phone. What is on the phone keeps working without it.'],
  ['How does it get online?', 'Over Wi-Fi. Away from Wi-Fi it uses reverse tether: it goes online through the phone you already have.'],
  ['What does active defense see?', 'Nothing until you turn the link on. Then the phone reports what its apps do to your own Mac, and the model there warns you when something is off.'],
  ['Can I read the code?', 'All of it. Violet OS is open source under the MIT licence, on GitHub.'],
  ['What goes on the back?', 'Whatever you draw, describe or upload. A laser lightens the surface in that shape. You can see it but you can’t feel it.'],
];
const ICON = { v: '<svg viewBox="0 0 18 18"><path d="M3 9.6l4 4 8-9"/></svg>', x: '<svg viewBox="0 0 18 18"><path d="M4 4l10 10M14 4L4 14"/></svg>', '-': '<svg viewBox="0 0 18 18"><path d="M4 9h10"/></svg>' };

function content() {
  const tiles = $('#tiles');
  TILES.forEach((t, i) => {
    const el = document.createElement('article'); el.className = `tile rise${t.wide ? ' wide' : ''}${t.ask ? ' ask' : ''}`; el.style.setProperty('--d', `${i * 50}ms`);
    el.innerHTML = `<div><p class="tile-name">${t.name}</p>${t.note ? `<p class="tile-note">${t.note}</p>` : ''}</div><canvas aria-hidden="true"></canvas>`;
    tiles.append(el); dotPicture($('canvas', el), t.icon, t.ask ? '--on-accent' : '--on-tile');
  });
  $('#cmp').innerHTML = `<div class="cmp-row cmp-head" role="row"><span role="columnheader"></span><span role="columnheader" class="us">Violet</span><span role="columnheader">iPhone</span><span role="columnheader">Android phone</span></div>` +
    CMP.map(([k, a, b, c, m, cls]) => `<div class="cmp-row ${cls || ''}" role="row"><span role="rowheader">${k}</span><span class="us" role="cell">${ICON.v}${a}</span><span role="cell">${ICON[m[0]]}${b}</span><span role="cell">${ICON[m[1]]}${c}</span></div>`).join('');
  $('#board').innerHTML = BUILD.map(([n, t, a, s], i) => `<li class="rise${s === 'yours' ? ' yours' : ''}" style="--d:${i * 40}ms"><i>${n}</i><b>${t}</b><span>${a}</span><em>${s}</em></li>`).join('');
  $('#faq-list').innerHTML = FAQ.map(([q, a], i) => `<div class="faq-item"><button type="button" class="faq-q" aria-expanded="false" aria-controls="fa${i}"><span>${q}</span><i></i></button><div class="faq-a" id="fa${i}" role="region"><div><p>${a}</p></div></div></div>`).join('');
  $('#faq-list').addEventListener('click', (e) => { const b = e.target.closest('.faq-q'); if (!b) return; const it = b.parentElement, open = !it.classList.contains('open'); it.classList.toggle('open', open); b.setAttribute('aria-expanded', open); });
  $$('.sec-head, .scale, .sub, .use, .flow li, .reel, .panel, .bench, .cmp, .order, .split > h2, .faq').forEach((el) => el.classList.add('rise'));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('.rise').forEach((el) => io.observe(el));
}

// ── The story ───────────────────────────────────────────────────────────────────────────────────────────────
const PI = Math.PI, Z = 2.6;
const POSES = {
  hero: { x: 5.6, y: -2.7, s: 1.34, rx: -0.05, ry: 0, rz: 0.05, spin: 1 },
  kernel: { x: 6.3, y: 0, s: 1.14, rx: 0.06, ry: PI + 0.44, rz: -0.03, glass: 1 },
  // the processor brought to the middle of the right half, its lid lifted away
  chip: { x: 8 + SOC.x * Z * Math.cos(0.1), y: 0.4 - SOC.y * Z * Math.cos(0.2), s: Z, rx: 0.2, ry: PI + 0.1, rz: 0, glass: 1, lift: 1, focus: 1 },
  open: { x: -6.3, y: 0, s: 1.1, rx: 0.04, ry: PI - 0.5, rz: 0.03, glass: 1, spin: 0.45 },
  apps: { x: 6.6, y: -0.1, s: 1.16, rx: 0.02, ry: -0.44, rz: 0 },
  defense: { x: -5.9, y: 0, s: 1.08, rx: 0, ry: PI + 0.3, rz: 0, scan: 1, slab: 0.9, pal: 3 },
  layers: { x: -5.9, y: 0, s: 1.2, rx: 0, ry: PI - 0.12, rz: 0, scan: 1, slab: 0.9, pal: 3 },
  end: { x: -5.9, y: 0, s: 1.2, rx: 0, ry: PI + 0.12, rz: 0, scan: 1, slab: 0.34, pal: 0 },   // the layers are read through to the last before the page moves on
};
const NARROW = { hero: { y: 3.6, s: 0.62 }, kernel: { y: 4.6, s: 0.58 }, chip: { x: SOC.x * 1.5, y: 4.9 - SOC.y * 1.5 * Math.cos(0.2), s: 1.5 }, open: { y: 4.6, s: 0.58 }, apps: { y: 4.9, s: 0.56 }, defense: { y: 4.6, s: 0.56 }, layers: { y: 4.9, s: 0.56 }, end: { y: 4.9, s: 0.56 } };
// the four layers the scan stops at: how deep, and in which colours
const LAYER = [{ slab: 0.93, pal: 3 }, { slab: 0.72, pal: 2 }, { slab: 0.5, pal: 1 }, { slab: 0.34, pal: 0 }];

function story() {
  const sec = $('#story'), pin = $('.pin', sec), stage = $('#stage'), chs = $$('[data-ch]', sec), names = chs.map((c) => c.dataset.ch), N = chs.length;
  const phone = createPhone(stage); onLook((L) => { phone.setMode(L); phone.pinPalette(SCANS.indexOf(L.scan) - 1); });
  const spec = $('.spec'), hint = $('.hint'), links = $$('.bar-links a'), layerEls = $$('#layers li');
  const tags = TAGS.map((T) => { const el = document.createElement('div'); el.className = `tag${T.on ? ' on' : ''}`; el.innerHTML = `<i></i><p><b>${T.name}</b>${T.note ? `<span>${T.note}</span>` : ''}</p>`; $('#tags').append(el); return el; });
  document.fonts.ready.then(() => phone.repaint());

  let narrow = false, W = 1, H = 1;
  const size = () => { W = pin.clientWidth; H = pin.clientHeight; narrow = W < 820; phone.resize(W, H); };
  new ResizeObserver(size).observe(pin); size();
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') phone.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });

  const poseOf = (n) => { const p = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, scan: 0, slab: 0.5, pal: 0, spin: 0, ...POSES[n] }; return narrow ? { ...p, x: 0, ...NARROW[n] } : p; };
  const KEYS = ['x', 'y', 'z', 's', 'rx', 'ry', 'rz', 'glass', 'lift', 'focus', 'scan', 'slab', 'pal', 'spin'];
  const ai = names.indexOf('apps'), di = names.indexOf('defense'), li = names.indexOf('layers');
  let last = performance.now(), cur = -1, inApps = false;
  phone.setScreens('os.mp4');
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const r = sec.getBoundingClientRect(); if (r.bottom < -40 || r.top > innerHeight + 40) return;
    const q = clamp(-r.top / (r.height - innerHeight)) * (N - 1);
    // the handset rests while a chapter is read and moves in the scroll between two
    const i = Math.min(N - 2, Math.floor(q)), f = smooth((q - i - 0.22) / 0.56), A = poseOf(names[i]), B = poseOf(names[i + 1]), T = phone.target;
    for (const k of KEYS) T[k] = lerp(A[k], B[k], f);
    // to the chip: the lid lifts once the camera is near, then the die shows
    if (names[i + 1] === 'chip') { T.lift = smooth((f - 0.35) / 0.5); T.focus = smooth((f - 0.75) / 0.25); }
    if (names[i] === 'chip') { T.focus = 1 - smooth(f / 0.25); T.lift = 1 - smooth((f - 0.1) / 0.5); }
    // the scan: under "Active defense" the slab travels by itself; under the layers the scroll takes it from one to the next
    if (q > di - 0.6 && q < li - 0.45) T.slab = 0.62 + 0.3 * Math.sin(now / 1500);
    const lp = clamp((q - (li - 0.3)) / 1.05) * (LAYER.length - 1), l0 = Math.min(LAYER.length - 2, Math.floor(lp)), lf = smooth((lp - l0 - 0.2) / 0.6);
    if (q >= li - 0.45) { T.slab = lerp(LAYER[l0].slab, LAYER[l0 + 1].slab, lf); T.pal = lerp(LAYER[l0].pal, LAYER[l0 + 1].pal, lf); }
    const active = Math.round(l0 + lf); layerEls.forEach((el, j) => el.classList.toggle('on', j === active));
    T.a = 1;
    // the film of the system starts again as the handset turns its face to you
    const nowApps = q > ai - 0.5 && q < di - 0.4; if (nowApps && !inApps) phone.replay('os.mp4'); inApps = nowApps;
    phone.frame(dt);

    chs.forEach((el, j) => {
      const d0 = q - j, d = j === li && d0 > 0 ? Math.max(0, d0 - 0.62) : d0, o = 1 - smooth((Math.abs(d) - 0.2) / 0.22), centred = !narrow && j > 0;
      el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      el.style.transform = `translate3d(0, calc(${centred ? '-50%' : '0px'} + ${(-d * 70).toFixed(1)}px), 0)`;
    });
    spec.style.opacity = 1 - smooth(q / 0.3); hint.style.opacity = q < 0.06 ? 1 : 0;
    // the names of the parts, once the back is glass
    const st = phone.state, an = TAGS.map((t) => phone.project(...t.at)), e1 = phone.project(-3.75, 0, 0).x, e2 = phone.project(3.75, 0, 0).x, atRight = (e1 + e2) / 2 > W / 2, col = atRight ? Math.max(e1, e2) + 24 : Math.min(e1, e2) - 24;
    const glass = smooth((st.glass - 0.7) / 0.3) * (T.spin > 0.15 ? 0 : 1) * (1 - st.scan), near = st.lift > 0.4;
    tags.forEach((el, j) => { const a = an[j], on = TAGS[j].on, show = glass * (on ? 1 : 1 - smooth(st.lift / 0.25)), dir = near || atRight ? 1 : -1, lead = near ? 150 : Math.max(10, Math.abs(col - a.x));
      el.style.opacity = show; el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`; el.firstChild.style.transform = `scaleX(${(dir * lead / 100).toFixed(3)})`;
      el.lastChild.style.transform = `translate3d(${dir > 0 ? `${(lead + 10).toFixed(1)}px` : `calc(${(-lead - 10).toFixed(1)}px - 100%)`}, -50%, 0)`; el.lastChild.style.textAlign = dir > 0 ? 'left' : 'right'; });
    const at = Math.round(q); if (at !== cur) { cur = at; const id = names[at] === 'chip' ? 'kernel' : names[at] === 'layers' || names[at] === 'end' ? 'defense' : names[at]; links.forEach((l) => l.toggleAttribute('aria-current', l.getAttribute('href') === `#${id}`)); }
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
  const spanOf = (d) => { if (spans.has(d)) return spans.get(d); const px = d.getContext('2d').getImageData(0, 0, TW, TH).data, s = new Array(TH); for (let y = 0; y < TH; y++) { let a = -1, b = -1; for (let x = 0; x < TW; x += 2) if (px[(y * TW + x) * 4] > 60) { if (a < 0) a = x; b = x; } if (a >= 0 && y < 1180) s[y] = [a, b + 2]; } spans.set(d, s); return s; };
  let i = 0, y = 0, rest = 0, last = performance.now();
  (function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!seen) return;
    const list = own() ? [own(), ...DESIGNS.map((_, k) => phone.designCanvas(k))] : DESIGNS.map((_, k) => phone.designCanvas(k)), d = list[i % list.length], sp = spanOf(d);
    hc.globalCompositeOperation = 'destination-out'; hc.fillStyle = `rgba(0,0,0,${clamp(dt * 4)})`; hc.fillRect(0, 0, TW, TH); hc.globalCompositeOperation = 'source-over';
    let lit = false, sx = 0;
    if (y < TH) { let rows = still ? TH : Math.max(1, Math.round(150 * dt)); while (rows > 0 && y < TH) { const s = sp[y]; if (s) { hc.fillStyle = 'rgba(255,120,40,0.95)'; hc.fillRect(s[0], y, s[1] - s[0], 1.5); sx = s[0] + (s[1] - s[0]) * (0.5 + 0.5 * Math.sin(y * 0.9)); lit = true; rows--; } y++; } }
    else { rest += dt; if (rest > 2.4) { rest = 0; y = 0; i++; hc.clearRect(0, 0, TW, TH); } }
    c.globalCompositeOperation = 'source-over'; c.fillStyle = PLATE; c.fillRect(0, 0, TW, TH); c.drawImage(d, 0, 0, TW, Math.min(TH, y), 0, 0, TW, Math.min(TH, y)); if (y < TH) { c.fillStyle = PLATE; c.fillRect(0, Math.min(TH, y), TW, TH); }
    c.globalCompositeOperation = 'lighter'; c.drawImage(heat, 0, 0); c.globalCompositeOperation = 'source-over'; bench.back.touch();
    bench.setLaser(sx / TW, y / TH, lit); rState.textContent = lit ? 'writing' : y >= TH ? 'done' : 'moving'; rLine.textContent = `${String(Math.min(TH, y)).padStart(4, '0')} / ${TH}`;
    bench.frame(dt); })(performance.now());
}

function cart() {
  let n = 1; const show = () => { for (const id of ['#price', '#sub', '#total', '#pay-total']) $(id).textContent = 99 * n; $('#qty').textContent = n; };
  $$('.qty button').forEach((b) => b.addEventListener('click', () => { n = clamp(n + +b.dataset.q, 1, 9); show(); }));
  $('#checkout').addEventListener('click', () => { $('#checkout').hidden = true; $('#pay').hidden = false; $('#pay input').focus({ preventScroll: true }); });
  // nothing is sent anywhere yet: the form is here so the way to order can be seen and judged
  $('#pay').addEventListener('submit', (e) => { e.preventDefault(); $('#pay-note').textContent = 'This is a preview of the order. Nothing was sent and nothing was charged.'; });
}

ground(); lookPanel(); content();
const phone = story(); cart();
const sp = specimens(onLook);
reel($('#reel'), ['community', 'family', 'friends', 'church', 'company'], onLook);
$('#scale') && new IntersectionObserver(([e], io) => { if (e.isIntersecting) { $('#scale').classList.add('in'); io.disconnect(); } }, { threshold: 0.4 }).observe($('#scale'));
// a back made on the laser page comes with you: onto the handset, into the order, under the laser
let ownBack = null;
try { const kept = localStorage.getItem('violet-back'); if (kept) { const im = new Image(); im.onload = () => { const i = phone.addDesign(im); phone.setDesign(i, { user: true }); ownBack = phone.designCanvas(i); sp.order?.setBack(ownBack); $('#cart-back').textContent = 'your own'; }; im.src = kept; } } catch { /* nothing kept */ }
document.fonts.ready.then(() => { if (!ownBack) sp.order?.setBack(phone.designCanvas(0)); laserLoop(phone, () => ownBack); });
