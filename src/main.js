import { createPhone, SOC } from './phone.js';
import { BY, BW, BH } from './inside.js';
import { W as PW, H as PH, FH, IX, IY, RY } from './model.js';
import { ground } from './ground.js';
import { onLook, lookPanel, SCANS, MODES, registerLayouts, layoutKeys } from './look.js';
import { scenes } from './scenes.js';
import { mountSections } from './sections/index.js';
import { SECURITY } from './content.js';
import { sky } from './sky.js';
import { sectionSettings } from './settings.js';
import { $, $$, clamp, smooth, lerp, still, rise, liquid } from './kit.js';

// ── The stage and its acts ───────────────────────────────────────────────────────────────────────────────────
// One handset, fixed behind the page. An act is a tall part of the page with a pinned view: while it is on screen it
// tells the stage what to show. The acts: the opening (the handset in little light, turning to its face as the page
// is scrolled), and the two settings of the security section that use the handset (the four layers by the scroll;
// the four layers as keys). Places are composed on the thirds of the view and on the golden section.
const PI = Math.PI, VH = 2 * 46 * Math.tan((14 * PI) / 180);   // what the camera sees from top to bottom, in the handset's measures
const BASE = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, wire: 0, edge: 0, pulse: 0, scan: 0, xr: 1, band: 0, hl: 0, pal: 0, sl: 0, lv: 0.42, melt: 0, chipl: 0, alert: 0, light: 1, rim: 1, env: 0, laser: 0, spin: 0, face: 0 };
// a place on the handset's back (in its own measures) brought to a place in the view, at a size
const onto = (lx, ly, s, cx, cy) => ({ x: cx + lx * s, y: cy - ly * s, s, ry: PI });
const LS = SECURITY.layers;
function poses(HW, narrow, secV, W, heroV) {
  const third = HW / 3, gold = HW * 0.236;
  // the opening: the handset near, its back in little light, as large as the view (it stands in for the owner's picture)
  const H = narrow ? [{ x: 0.3, y: -4.2, s: 1.2, rx: 0.1, ry: PI - 0.42, rz: 0.03, light: 0.45, rim: 1, env: 0.9 }, { x: 0.2, y: -2.8, s: 1.2, rx: 0.08, ry: PI - 0.2, rz: 0.02, light: 0.5, rim: 1, env: 1.0 }]
    : [{ x: 0.6, y: -3.6, s: 2.0, rx: 0.1, ry: PI - 0.44, rz: 0.03, light: 0.42, rim: 1, env: 0.9 }, { x: 0.3, y: -1.4, s: 2.0, rx: 0.07, ry: PI - 0.2, rz: 0.02, light: 0.5, rim: 1, env: 1.1 }];
  // the security section: the handset whole and held still, in the middle of what is free beside the boxes
  const boxes = Math.min(38 * 16, 0.42 * W) + Math.max(16, Math.min(36, 0.024 * W)), sx = narrow ? 0 : ((boxes + W) / 2 / W - 0.5) * 2 * HW;
  return {
    // the opening's other settings: b the handset seen through, whole, turned as in the owner's picture of it; c and d the handset aloft in a sky
    hero: heroV === 'b' ? (narrow ? { x: 0, y: 2.3, s: 0.92, rx: 0.02, ry: PI + 0.3, scan: 1 } : { x: 0, y: 3.2, s: 0.9, rx: 0.03, ry: PI + 0.34, rz: -0.02, scan: 1 }) : heroV === 'c' || heroV === 'd' ? { x: 0, y: narrow ? 0.9 : 1.5, s: narrow ? 0.9 : 0.9, rx: narrow ? 0.06 : 0.1, ry: narrow ? -0.2 : -0.24, rz: narrow ? 0.02 : 0.05, scan: heroV === 'd' ? 1 : 0, light: 1.05, rim: 1, env: 0.4 } : H[0],
    hero2: heroV === 'b' ? (narrow ? { x: 0, y: 2.5, s: 0.92, rx: 0.02, ry: PI - 0.2, scan: 1 } : { x: 0, y: 3.2, s: 0.9, rx: 0.03, ry: PI - 0.2, scan: 1 }) : heroV === 'c' || heroV === 'd' ? { x: 0, y: narrow ? 1.1 : 1.7, s: narrow ? 0.9 : 0.9, rx: narrow ? 0.1 : 0.2, ry: 0.0, rz: narrow ? 0.04 : 0.12, scan: heroV === 'd' ? 1 : 0, light: 1.05, rim: 1, env: 0.8 } : H[1],
    // in the security section: near and held at the right (a, b, c); or whole in the middle of the large card (d)
    still: narrow ? ('defghi'.includes(secV) ? { x: 0, y: -1.2, s: 1.16, rx: 0.02, ry: PI + 0.06, scan: 1 } : { x: 0, y: 2.6, s: 0.86, rx: 0.02, ry: PI + 0.12, scan: 1 }) : secV === 'e' || secV === 'g' ? { x: HW * 0.36, y: -5.4, s: 1.78, rx: 0.02, ry: PI + 0.16, rz: 0, scan: 1 } : secV === 'f' || secV === 'h' ? { x: 0, y: -0.7, s: 1.0, rx: 0.02, ry: PI + 0.1, rz: 0, scan: 1 } : secV === 'd' || secV === 'i' ? { x: 0, y: -8.1, s: 2.0, rx: 0.02, ry: PI + 0.08, rz: 0, scan: 1 } : { x: sx, y: -4.4, s: 1.72, rx: 0.03, ry: PI + 0.14, rz: 0, scan: 1 },
  };
}
const HOLD = { layers: [0, 3.2] };   // how long a chapter's words stay before and after its own place in the scroll

function security() {
  const rows = $('#lay-a');
  rows.innerHTML = LS.map((l) => `<li class="cbox"><b>${l.name}</b><span class="chip">${l.what}</span><p>${l.text}</p></li>`).join('');
  const names = $('#lay-names'), panel = $('#lay-panel'); names.innerHTML = LS.map((l, i) => `<span class="chip${i ? '' : ' on'}">${l.name}</span>`).join(''); let shown = -1, timer = 0;
  const pill = $('#lay-pill'), cap = $('#lay-cap'), list = $('#lay-list'), boxes = $('#lay-boxes');
  boxes.innerHTML = LS.map((l, i) => `<li class="${i ? '' : 'on'}"><button type="button"><b>${l.name}</b><span class="chip">${l.what}</span></button><div><p>${l.text}</p></div></li>`).join('');
  pill.innerHTML = LS.map((l, i) => `<button type="button" class="chip${i ? '' : ' on'}">${l.name}</button>`).join('');
  list.innerHTML = LS.map((l, i) => `<li${i ? '' : ' class="on"'}><button type="button">${l.name}</button></li>`).join('');
  // a key goes to its layer's place in the scroll
  const go = (i, now = false) => { const el = $('#sec-a'), r = el.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + ((i * 1.3) / 3) * (r.height - innerHeight) + 2, behavior: still || now ? 'auto' : 'smooth' }); };
  [...$$('button', pill), ...$$('button', list), ...$$('button', boxes)].forEach((b, j) => b.addEventListener('click', () => go(j % LS.length)));
  const slideTo = liquid(pill, (i) => go(i, true));
  const put = (i) => { $('b', panel).textContent = LS[i].name; $('p', panel).textContent = LS[i].text; $('b', cap).textContent = LS[i].name; $('p', cap).textContent = LS[i].text; };
  const show = (i) => { if (i === shown) return; shown = i; slideTo(i); for (const box of [names, pill]) $$('.chip', box).forEach((c, j) => c.classList.toggle('on', j === i)); for (const box of [list, boxes]) $$('li', box).forEach((c, j) => c.classList.toggle('on', j === i));
    panel.classList.add('swap'); cap.classList.add('swap'); clearTimeout(timer); timer = setTimeout(() => { put(i); panel.classList.remove('swap'); cap.classList.remove('swap'); }, 200); };
  put(0); shown = 0;
  return { rowEls: $$('li', rows), show };
}

function stage() {
  const canvas = $('#stage'), phone = createPhone(canvas); onLook((L) => { phone.setMode(L); phone.pinPalette(SCANS.indexOf(L.scan) - 1); });
  registerLayouts('hero', ['a', 'b', 'c', 'd']); registerLayouts('sky', ['a', 'b', 'c', 'd']); registerLayouts('words', ['a', 'b', 'c', 'd', 'e']); registerLayouts('security', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']); layoutKeys();
  const sec = security(), hero = $('#hero'), secA = $('#sec-a'), media = $('#hero-media'), air = sky(media); let secV = 'a', heroV = 'a', spin = 0, born = performance.now(), hold = 1, turns = 0, vel = 0, held = false, lastX = 0, wasFront = true, clipR = '', wordsV = 'a', skyV = 'a', idle = 9, vx = 0, vy = 0, lastY = 0, wasOver = false, ptx = 0, pty = 0, mx = 0, my = 0, dir = 1, moused = false, flips = 0, mat = 1, maskR = '';
  // the film's grain lies over the sky and the handset alike: one small tile of noise, laid over both and moved 24 times a second
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="smear" x="-5%" y="-25%" width="110%" height="150%"><feGaussianBlur stdDeviation="0 0"/></filter></svg>'); const smear = $('#smear feGaussianBlur'); let smeared = false;
  // the lines of the drawings, less plain (a setting of the look): rough: their edges a little broken; wiggle: drawn by a slow hand; texture: as a soft pencil leaves them, with gaps
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ln-rough" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.2" xChannelSelector="R" yChannelSelector="G"/></filter>'
    + '<filter id="ln-wiggle" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.6" xChannelSelector="R" yChannelSelector="G"/></filter>'
    + '<filter id="ln-texture" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.1" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.5" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></svg>');
  const grain = document.createElement('div'); grain.className = 'hero-grain'; grain.setAttribute('aria-hidden', 'true'); canvas.after(grain);
  { const sl = $('#grain'); let g = 26; try { g = +(localStorage.getItem('violet-grain') ?? 26); } catch { /* private window */ } const put = () => { grain.style.setProperty('--g', (g / 100).toFixed(2)); }; if (sl) { sl.value = g; sl.addEventListener('input', () => { g = +sl.value; put(); try { localStorage.setItem('violet-grain', g); } catch { /* private window */ } }); } put(); }
  { const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), d = im.data, r = () => (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
    for (let i = 0; i < d.length; i += 4) { const l = r() * 150; d[i] = 128 + l + r() * 46; d[i + 1] = 128 + l + r() * 30; d[i + 2] = 128 + l + r() * 52; d[i + 3] = 255; } c.putImageData(im, 0, 0); grain.style.backgroundImage = `url(${cv.toDataURL('image/png')})`;
    if (!still) setInterval(() => { if (grain.classList.contains('on') && !document.hidden && hero.getBoundingClientRect().bottom > 0) grain.style.backgroundPosition = `${Math.round(Math.random() * 256)}px ${Math.round(Math.random() * 256)}px`; }, 1000 / 24); }
  const panel = $('.sec-panel'); let night = null; onLook((L) => { const b = MODES.find((x) => x.id === 'black'); night = { ...L, dark: true, ground: b.v.ground, v: b.v }; });
  // the opening's four settings: a the owner's picture; b the handset seen through; c the handset aloft in a sky; d the same, seen through
  document.body.insertBefore(media, canvas);   // the opening's picture or sky lies under the stage, so the handset can stand in front of it
  const heroSet = () => { document.documentElement.dataset.hero = heroV; const photo = heroV === 'a' && media.dataset.src; media.style.setProperty('--photo', photo ? `url(${media.dataset.src})` : 'none'); media.classList.toggle('photo', !!photo); media.classList.toggle('on', !!photo || heroV === 'c' || heroV === 'd' || wordsV === 'e'); grain.classList.toggle('on', heroV === 'c' || heroV === 'd'); air.set(heroV === 'c' || heroV === 'd'); born = performance.now(); spin = 0; flips = 0; mat = 1; };
  document.fonts.ready.then(() => phone.repaint());
  let narrow = false, W = 1, H = 1, P = {};
  const lay = () => { P = poses((VH / 2) * (W / H), narrow, secV, W, heroV); };
  const coarse = matchMedia('(pointer: coarse)'), tall = () => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100lvh;visibility:hidden'; document.body.append(d); const h = d.offsetHeight; d.remove(); return h; }; let sizedW = 0;
  const size = () => { const touch = coarse.matches; if (touch && innerWidth === sizedW) return; sizedW = innerWidth; W = innerWidth; H = touch ? Math.max(innerHeight, tall()) : innerHeight; narrow = W < 820; canvas.style.height = touch ? `${H}px` : ''; phone.resize(W, H); lay(); }; addEventListener('resize', size); size();
  onLook((L) => { secV = L.layouts.security; heroV = L.layouts.hero; wordsV = L.layouts.words; document.documentElement.dataset.words = wordsV; document.documentElement.dataset.type = L.layouts.type; document.documentElement.dataset.lines = L.layouts.lines; if (L.layouts.sky !== skyV) { skyV = L.layouts.sky; born = performance.now(); } air.mode('abcd'.indexOf(skyV)); clipR = ''; lay(); heroSet(); });
  // the handset aloft can be turned by hand: a drag across the opening turns it, and it keeps a little of the push
  hero.addEventListener('pointerdown', (e) => { if (heroV === 'a' || e.target.closest('a, button')) return; held = true; lastX = e.clientX; lastY = e.clientY; vx = vy = 0; hero.classList.add('held'); });
  addEventListener('pointermove', (e) => { if (!held) return; const dx = (e.clientX - lastX) * 0.0085; idle = 0; lastX = e.clientX; lastY = e.clientY; spin += dx; vx = clamp(dx * 60, -2.4, 2.4) * 0.5; dir = dx > 0 ? Math.abs(dir) || 0.6 : dx < 0 ? -(Math.abs(dir) || 0.6) : dir; }, { passive: true });
  const drop = () => { held = false; hero.classList.remove('held'); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { moused = true; ptx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1); pty = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1); } if (e.pointerType === 'mouse') phone.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
  const KEYS = Object.keys(BASE), full = (p) => ({ ...BASE, ...p }), mix = (T, a, b, f) => { for (const k of KEYS) T[k] = lerp(a[k], b[k], f); };
  const poseOf = (n) => full(P[n] || {});
  const acts = [hero, secA].map((el) => { const chs = $$('[data-ch]', el); return { el, chs, names: chs.map((c) => c.dataset.ch), N: chs.length }; });
  let last = performance.now(), live = false, first = true;
  phone.setScreens('os.mp4');

  // the opening: at rest it sways a little; scrolled, it comes up and turns its face to the reader
  acts[0].onTick = (q, T, dt, now) => { if (q < 0) return; const u = smooth(q / 0.9), A = poseOf('hero'), B = poseOf('hero2'); mix(T, A, B, u);
    if (heroV === 'a') { T.ry += still ? 0 : 0.04 * Math.sin(now / 3200); if (media.dataset.src) T.a = 0; return; }
    if (wordsV === 'c' && !narrow) T.x += (VH / 2) * (W / H) * 0.24 * (1 - u);
    const t = (now - born) / 1000;
    // the pointer steers it: it leans to where the pointer is at once, and turns toward that side, faster the further out the pointer is
    { const ks = 1 - Math.exp(-dt / 0.12), on = moused && !held && scrollY < innerHeight * 0.6; mx += ((on ? ptx : 0) - mx) * ks; my += ((on ? pty : 0) - my) * ks;
      const want = !moused ? 1 : Math.abs(ptx) < 0.05 ? (dir < 0 ? -0.6 : 0.6) : clamp(ptx * 3.2, -1, 1) * (0.8 + 2.6 * Math.abs(ptx)); dir += (want - dir) * (1 - Math.exp(-dt / 0.35)); }
    if (!held && !still) { idle += dt; spin += dt * (heroV === 'b' ? 0.2 : 0.14) * dir * hold * smooth((idle - 0.3) / 0.9); if (T === phone.target || hold < 1) { spin += vx * dt; vx *= Math.exp(-dt * 3.2); } }
    // seen through and whole: it turns about its own length, slowly, so the face and the back both come round
    if (heroV === 'b') { T.ry += spin; if (!still) T.rx += 0.06 * Math.sin(t * 0.4); }
    // aloft: thrown up into the picture tilted and edge-on, then it settles nearly upright and turns slowly, staying longest on its face and on its back
    else { const k = still ? 0.3 : 0.3 + 0.7 * Math.exp(-t / 3.2), f = T.ry + spin; T.ry = f - 0.32 * Math.sin(2 * f) + mx * 0.46; T.rx = T.rx * k + my * 0.24 + (still ? 0 : (narrow ? 0.03 : 0.07) * Math.sin(t * 0.23)); T.rz = T.rz * k + (still ? 0 : (narrow ? 0.02 : 0.06) * Math.sin(t * 0.17 + 1)); if (!still) T.y += Math.sin(t * 0.5) * 0.25 - (skyV === 'c' || skyV === 'd' ? 4 : 17) * Math.exp(-t * 1.25); }
    // which way its face looks; seen through, the screen shows only while the face is toward the reader; solid, its back carries another drawing each time it has come round
    const front = phone.front > 0.25; if (front && !wasFront) { flips++; if (heroV === 'c' || flips % 2) phone.setDesign(phone.design + 1); } wasFront = front;
    // d: by the way it is turned (so the hand decides): at an angle the built phone with its apps; straight on, the scanner's picture; from behind, the built phone's engraved back
    if (heroV === 'd') T.scan = still ? 1 : smooth((phone.front - 0.8) / 0.16);   // by the way it is turned: its face toward you, the phone as it is built; its back, the scanner's picture
    T.face = heroV === 'c' ? 0 : smooth((phone.front - 0.3) / 0.35); };
  // the four layers, by the scroll: the handset is held still, whole; the light goes from one layer's parts to the next's, each with its own colours
  acts[1].onTick = (q, T, dt, now) => { if (q < 0) return; const n = LS.length, lp = clamp(q / 2.6) * (n - 1), l0 = Math.min(n - 2, Math.floor(lp)), lf = smooth((lp - l0 - 0.25) / 0.5), active = Math.round(l0 + lf), S = poseOf('still');
    for (const k of KEYS) T[k] = S[k]; T.pal = LS[active].pal; phone.sel = [LS[l0].id, LS[l0 + 1].id, lf, 1];
    // the scroll is felt on the handset: it turns a little and goes a little way down as the layers pass
    const u = clamp(q / 3) - 0.5, far = 'defghi'.includes(secV); T.ry = S.ry + u * 0.34; T.rx = S.rx + u * 0.08; T.y = S.y + u * (narrow || far ? 0.5 : 2.2);
    sec.rowEls.forEach((el, j) => { el.classList.toggle('on', j === active); }); sec.show(active); if (T === phone.target) calls(active, q > 0.02 ? 1 : 0); };

  // where the security section's headline lies over the handset, the handset is faint, so the words read
  const headEl = $('.sec-head h2'), pillEl = $('#lay-pill'); const under = () => { return 1; const r = headEl.getBoundingClientRect(); if (!r.height) return 1; const a = phone.project(0, PH / 2, 0).y, b = phone.project(0, -PH / 2, 0).y, top = Math.min(a, b), bot = Math.max(a, b), ov = Math.min(bot, r.bottom + 40) - Math.max(top, r.top - 40); return 1 - 0.78 * smooth(ov / (r.height * 0.7)); };
  // the lines that name the lit parts (setting i): from the part out to the side it lies on
  const CALL = [[[SOC.x, SOC.y, SOC.z, 'main chip', 'seL4 runs here'], [0.42, BY + 1.0, -0.1, 'storage', 'answers to the kernel']], [[IX, IY + RY, -0.3, 'camera', 'only with your yes'], [0.5, BY - 1.58, -0.1, 'microphone', 'only with your yes'], [-2.45, BY + 1.22, -0.1, 'files', 'app by app']], [[-2.5, BY - 1.3, -0.1, 'wi-fi, bluetooth', 'watched'], [-0.72, BY - 1.3, -0.1, 'cellular', 'watched'], [2.3, BY + 1.95, -0.05, 'antenna', 'what leaves, what enters']]];
  const callBox = document.createElement('div'); callBox.className = 'sec-calls'; callBox.setAttribute('aria-hidden', 'true'); callBox.innerHTML = '<svg></svg>' + CALL.map((set, i) => set.map((c, j) => `<p data-l="${i}" data-j="${j}"><b>${c[3]}</b><span>${c[4]}</span></p>`).join('')).join(''); $('#sec-a .pin').append(callBox);
  const callSvg = $('svg', callBox), callPs = $$('p', callBox); let callOn = -2;
  const calls = (active, amt) => { const pr0 = panel.getBoundingClientRect(), show = secV === 'i' && !narrow && amt > 0.5 && pr0.bottom > innerHeight - 40 && pr0.top < 90 && phone.state.a > 0.6 ? active : -1; if (show !== callOn) { callOn = show; callBox.dataset.on = show; callPs.forEach((p) => p.classList.toggle('on', +p.dataset.l === show)); } if (show < 0) { if (callSvg.childNodes.length) callSvg.innerHTML = ''; return; }
    const pr = panel.getBoundingClientRect(), box = callBox.getBoundingClientRect(), mid = (pr.left + pr.right) / 2, pad = Math.max(28, pr.width * 0.045); let d = '', ys = { l: [], r: [] };
    callPs.forEach((p) => { if (+p.dataset.l !== show) return; const c = CALL[show][+p.dataset.j], at = phone.project(c[0], c[1], c[2]), left = at.x < mid, side = left ? 'l' : 'r'; let y = at.y; for (const o of ys[side]) if (Math.abs(o - y) < 54) y = o + 54; ys[side].push(y);
      const ex = left ? pr.left + pad : pr.right - pad, w = p.offsetWidth, tx = left ? ex + w + 12 : ex - w - 12, bx = left ? Math.min(at.x - 40, mid - pr.width * 0.24) : Math.max(at.x + 40, mid + pr.width * 0.24);
      p.style.transform = `translate3d(${(left ? ex : ex - w) - box.left}px, ${y - box.top - p.offsetHeight / 2}px, 0)`;
      d += `<circle cx="${(at.x - box.left).toFixed(1)}" cy="${(at.y - box.top).toFixed(1)}" r="3.2"/><path d="M${(at.x - box.left).toFixed(1)} ${(at.y - box.top).toFixed(1)} L${(bx - box.left).toFixed(1)} ${(y - box.top).toFixed(1)} L${(tx - box.left).toFixed(1)} ${(y - box.top).toFixed(1)}"/>`; });
    callSvg.innerHTML = d; };

  // the words of an act's chapters: in place while their chapter is read, drifting up and out between
  const words = (A, q) => A.chs.forEach((el, j) => { const d0 = q - j, [hb, ha] = HOLD[A.names[j]] || [0, 0], d = d0 < 0 ? Math.min(0, d0 + hb) : Math.max(0, d0 - ha), o = 1 - smooth((Math.abs(d) - 0.2) / 0.22), mid = !narrow && el.dataset.side;
    el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; el.style.transform = `translate3d(0, calc(${mid ? '-50%' : '0px'} + ${(-d * 70 - (A === acts[0] ? Math.min(scrollY, innerHeight) * 0.42 : 0)).toFixed(1)}px), 0)`; });

  // the large word behind the handset has a hole of the handset's own outline (as it stood a frame ago): seen through or not, the word is never read through it
  const wordEl = $('.hero-word'), OUT = (() => { const pts = [], w = PW / 2 - 0.06, h = PH / 2 - 0.06, r = 1.0; for (const [cx, cy, a0] of [[w - r, h - r, 0], [-(w - r), h - r, 90], [-(w - r), -(h - r), 180], [w - r, -(h - r), 270]]) for (let k = 0; k <= 5; k++) { const a = ((a0 + k * 18) * PI) / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return pts; })(); let holeWas = '';
  const hole = () => { let v = ''; if (wordsV === 'e' && heroV !== 'a' && live && phone.state.a > 0.03 && hero.getBoundingClientRect().bottom > 0) { const b = wordEl.getBoundingClientRect(), p = OUT.map(([x, y]) => { const q = phone.project(x, y, 0); return `${(q.x - b.left).toFixed(1)}px ${(q.y - b.top).toFixed(1)}px`; }); v = `polygon(evenodd, -20% -20%, 120% -20%, 120% 120%, -20% 120%, -20% -20%, ${p.join(', ')}, ${p[0]}, -20% -20%)`; } if (v !== holeWas) { holeWas = v; wordEl.style.clipPath = v; } };

  function tick(now) {
    requestAnimationFrame(tick); hole();
    const dt = Math.min(0.05, (now - last) / 1000), T = phone.target; last = now;
    { const hb = hero.getBoundingClientRect().bottom, gone = clamp((innerHeight - hb) / innerHeight); media.style.visibility = hb > 0 ? 'visible' : 'hidden';
      // a camera on a long lens, held by hand: the whole picture trembles a little, most while it follows the throw; and what moves fast through the open shutter is smeared along its way
      const aloft = (heroV === 'c' || heroV === 'd') && !still && !narrow && hb > 0, t = (now - born) / 1000, amp = 0;   // the camera's tremble is taken out (the owner did not like it); the rest stays in case it is wanted again, weaker
      const sx = amp * (0.5 * Math.sin(t * 5.3) + 0.3 * Math.sin(t * 8.9 + 1.3) + 0.2 * Math.sin(t * 14.1 + 2.2)), sy = amp * (0.5 * Math.sin(t * 4.7 + 0.6) + 0.3 * Math.sin(t * 9.7 + 2.1) + 0.2 * Math.sin(t * 13.3 + 0.4)), sr = amp * 0.016 * Math.sin(t * 3.1 + 1.7);
      media.style.transform = `translate3d(0, ${Math.min(0, hb - innerHeight).toFixed(1)}px, 0)`; air.el.style.transform = amp > 0.02 ? `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) rotate(${sr.toFixed(3)}deg) scale(1.04)` : '';
      canvas.style.transform = amp > 0.02 ? `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) rotate(${sr.toFixed(3)}deg)` : '';
      { const blur = aloft ? (skyV === 'c' || skyV === 'd' ? 5 : 21) * Math.exp(-t * 1.25) * (innerHeight / VH) / 48 / 2.2 : 0, on = blur > 0.35; if (on) smear.setAttribute('stdDeviation', `0 ${blur.toFixed(2)}`); if (on !== smeared) { smeared = on; canvas.style.filter = on ? 'url(#smear)' : ''; } }
      // as the opening leaves, its lower edge melts into the page; the picture of the hand drifts a little slower than the page; the scanner's picture is the light one while the sky is behind it
      media.style.setProperty('--fade', smooth(gone / 0.22).toFixed(3)); hero.style.setProperty('--fade', smooth(gone / 0.16).toFixed(3)); media.style.setProperty('--wy', `${(-Math.min(scrollY, innerHeight) * 0.22).toFixed(1)}px`); grain.style.transform = media.style.transform; grain.style.visibility = media.style.visibility; media.style.setProperty('--par', `${(clamp(scrollY / innerHeight, 0, 2) * 46).toFixed(1)}px`); phone.sky(heroV === 'c' || heroV === 'd' ? 1 - smooth((gone - 0.3) / 0.4) : 0, night); }
    { const want = !narrow && 'eg'.includes(secV) && panel && secA.getBoundingClientRect().top <= 0 ? (() => { const r = panel.getBoundingClientRect(); return `inset(${r.top.toFixed(1)}px ${(innerWidth - r.right).toFixed(1)}px ${(innerHeight - r.bottom + (r.bottom < innerHeight - 22 ? 40 : 0)).toFixed(1)}px ${r.left.toFixed(1)}px round ${getComputedStyle(panel).borderTopLeftRadius})`; })() : ''; if (want !== clipR) { clipR = want; canvas.style.clipPath = want; }
      // in the settings with the words at the panel's foot the handset goes out softly above them: no line where it ends
      const pt = narrow || 'di'.includes(secV) ? pillEl.getBoundingClientRect().top : 0, fadeM = pt <= 40 && pillEl.offsetHeight ? 'linear-gradient(transparent, transparent)' : pt > 0 ? `linear-gradient(to bottom, #000 0, #000 ${(pt - innerHeight * 0.3).toFixed(0)}px, rgba(0, 0, 0, 0.5) ${(pt - innerHeight * 0.13).toFixed(0)}px, transparent ${(pt - 14).toFixed(0)}px)` : '';
      if (fadeM !== maskR) { maskR = fadeM; canvas.style.maskImage = fadeM; canvas.style.webkitMaskImage = fadeM; } }
    // which act is on the page, and how far through it the scroll is
    let A = null, r = null; for (const a of acts) { const b = a.el.getBoundingClientRect(); if (b.height > 0 && b.top < innerHeight && b.bottom > 0) { A = a; r = b; break; } }
    // from the opening to the security section the handset is handed on: it leaves its place in the opening and comes to rest in its place there
    { const sr = secA.getBoundingClientRect(), hb = hero.getBoundingClientRect().bottom;
      if (sr.height > 0 && hb < innerHeight && sr.top > 0) { const g = smooth(1 - sr.top / (innerHeight + sr.top - hb)), Ha = { ...BASE }, Sa = { ...BASE }; hold = 1 - g;
        if (!live) { live = true; canvas.style.visibility = 'visible'; }
        acts[0].onTick(1, Ha, dt, now); acts[1].onTick(0, Sa, dt, now);
        // on the way in, whole turns are taken out of the count (and out of where the handset is), so it never has a turn too many to undo
        if (!wasOver) { wasOver = true; const k = Math.round((Ha.ry - Sa.ry) / (2 * PI)); if (k) { spin -= k * 2 * PI; Ha.ry -= k * 2 * PI; phone.state.ry -= k * 2 * PI; } }
        phone.orientAmt = 0;
        mix(T, Ha, Sa, g); T.scan = Math.max(T.scan, smooth(g / 0.3)); T.a = (heroV === 'a' && media.dataset.src ? g : 1) * under(); calls(0, 0); if (phone.sel) phone.sel[3] = g;
        if (first) { first = false; phone.snap(); phone.skipIntro(); } phone.frame(dt); words(acts[0], 1); words(acts[1], 0); return; }
      hold = 1; wasOver = false; }
    phone.orientAmt = 0;
    if (!A) { if (live) { T.a = 0; phone.frame(dt); if (phone.state.a < 0.01) { live = false; canvas.style.visibility = 'hidden'; } } return; }
    if (!live) { live = true; canvas.style.visibility = 'visible'; }
    const N = A.N, q = N > 1 ? clamp(-r.top / (r.height - innerHeight)) * (N - 1) : 0;
    // the stage comes and goes with the act: up as its view arrives, out as it leaves
    // in the settings where it goes out softly above the caption it stays to the end: the caption takes it along as the panel leaves
    T.a = smooth(1 - r.top / (innerHeight * 0.7)) * (A === acts[1] && (narrow || 'di'.includes(secV)) ? (pillEl.getBoundingClientRect().top < 60 ? 0 : 1) : 1 - smooth((innerHeight - r.bottom) / (innerHeight * (A === acts[1] && 'eg'.includes(secV) ? 0.14 : 0.5))));
    if (A === acts[1]) T.a *= under(); else calls(0, 0);
    phone.sel = null; A.onTick(q, T, dt, now);
    if (first) { first = false; phone.snap(); phone.skipIntro(); }
    phone.frame(dt); words(A, q);
  }
  requestAnimationFrame(tick);
  return Object.assign(phone, { acts });
}

ground(); lookPanel();
const phone = stage(); window.violet = { phone };
const views = scenes(onLook);
mountSections({ views, phone }).then(sectionSettings);
// the bar: clear over the opening, on a little of the ground's colour over everything after it, and in the tones of the part under it
{ const bar = $('.bar'), tone = $('.tone'), st = $('#hero'); let was = ''; const set = () => { const r = tone ? tone.getBoundingClientRect() : { top: 9e9, bottom: 9e9 }, k = `${st.getBoundingClientRect().bottom < 60 ? 1 : 0}${r.top < 30 && r.bottom > 30 ? 'grey' : st.getBoundingClientRect().bottom >= 60 ? `hero-${st.dataset.v || 'a'}` : ''}`; if (k === was) return; was = k; bar.classList.toggle('over', k[0] === '1'); bar.dataset.tone = k.slice(1); }; addEventListener('scroll', set, { passive: true }); set(); }
// the laser editor is a page of its own, shown here in a frame: it is only loaded when it comes near
{ const f = $('#laser iframe'); if (f) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { f.src = f.dataset.src; io.disconnect(); } }, { rootMargin: '600px' }).observe(f); }
// a back made in the editor comes with you: onto the handset
try { const kept = localStorage.getItem('violet-back'); if (kept) { const im = new Image(); im.onload = () => { const i = phone.addDesign(im); phone.setDesign(i, { user: true }); }; im.src = kept; } } catch { /* nothing kept */ }
