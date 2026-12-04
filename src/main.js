import { createPhone, SOC } from './phone.js';
import { BY } from './inside.js';
import { ground } from './ground.js';
import { onLook, lookPanel, SCANS, registerLayouts, layoutKeys } from './look.js';
import { scenes } from './scenes.js';
import { mountSections } from './sections/index.js';
import { SECURITY } from './content.js';
import { $, $$, clamp, smooth, lerp, still, rise } from './kit.js';

// ── The stage and its acts ───────────────────────────────────────────────────────────────────────────────────
// One handset, fixed behind the page. An act is a tall part of the page with a pinned view: while it is on screen it
// tells the stage what to show. The acts: the opening (the handset in little light, turning to its face as the page
// is scrolled), and the two settings of the security section that use the handset (the four layers by the scroll;
// the four layers as keys). Places are composed on the thirds of the view and on the golden section.
const PI = Math.PI, VH = 2 * 46 * Math.tan((14 * PI) / 180);   // what the camera sees from top to bottom, in the handset's measures
const BASE = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, wire: 0, edge: 0, pulse: 0, scan: 0, xr: 1, band: 0, hl: 0, pal: 0, sl: 0, lv: 0.42, melt: 0, chipl: 0, alert: 0, light: 1, rim: 1, env: 0, laser: 0, spin: 0 };
// a place on the handset's back (in its own measures) brought to a place in the view, at a size
const onto = (lx, ly, s, cx, cy) => ({ x: cx + lx * s, y: cy - ly * s, s, ry: PI });
const LS = SECURITY.layers;
function poses(HW, narrow, hero, W) {
  const third = HW / 3, gold = HW * 0.236;
  // the opening, four settings: a the name over the handset coming up from the foot, its back in little light; b the words at the left,
  // the handset whole on the right golden section, its face lit; c the handset very near, cut by the right and the foot, the words at
  // the foot left; d the name over the handset whole and upright, turning. Scrolled, every one of them shows all of the handset.
  const whole = { x: gold * 1.75, y: -0.3, s: 1.2, rx: 0.03, rz: 0, rim: 1 };
  const H = narrow ? [{ x: 0.3, y: -8.2, s: 1.12, rx: 0.1, ry: PI - 0.42, rz: 0.03, light: 0.45, rim: 1, env: 0.9 }, { x: 0, y: -2.6, s: 0.86, rx: 0.03, ry: 0.3, light: 0.85, env: 0.3 }] : {
    a: [{ x: 0.7, y: -14.4, s: 1.86, rx: 0.1, ry: PI - 0.42, rz: 0.03, light: 0.42, rim: 1, env: 0.9 }, { x: 0, y: -0.4, s: 1.16, rx: 0.03, ry: 0.3, rz: 0, light: 0.85, rim: 1, env: 0.3 }],
    b: [{ ...whole, ry: -0.4, light: 0.85, env: 0.3 }, { ...whole, ry: PI - 0.4, light: 0.6, env: 0.8 }],
    c: [{ x: HW * 0.5, y: -7.4, s: 2.6, rx: 0.14, ry: PI - 0.55, rz: 0.05, light: 0.4, rim: 1, env: 1.0 }, { ...whole, ry: PI - 0.4, light: 0.6, env: 0.8 }],
    d: [{ x: 0, y: -5.0, s: 0.86, rx: 0.02, ry: -0.3, rz: 0, light: 0.85, rim: 1, env: 0.3, spin: 1 }, { x: 0, y: -0.4, s: 1.16, rx: 0.03, ry: PI - 0.36, rz: 0, light: 0.6, rim: 1, env: 0.8 }],
  }[hero] || [];
  // the security section: the handset whole and held still, in the middle of what is free beside the boxes
  const boxes = Math.min(31 * 16, 0.36 * W) + Math.max(16, Math.min(36, 0.024 * W)), sx = narrow ? 0 : ((boxes + W) / 2 / W - 0.5) * 2 * HW;
  return {
    hero: H[0], hero2: H[1],
    still: narrow ? { x: 0, y: 2.6, s: 0.86, rx: 0.02, ry: PI + 0.12, scan: 1 } : { x: sx, y: -4.4, s: 1.72, rx: 0.03, ry: PI + 0.14, rz: 0, scan: 1 },
  };
}
const HOLD = { layers: [0, 3.2] };   // how long a chapter's words stay before and after its own place in the scroll

function security() {
  const rows = $('#lay-a'), cards = $('#lay-c');
  rows.innerHTML = LS.map((l) => `<li class="cbox"><b>${l.name}</b><span class="chip">${l.what}</span><p>${l.text}</p></li>`).join('');
  cards.innerHTML = LS.map((l) => `<article class="card media rise"><figure><img alt="" loading="lazy" src="/shots/sec-${l.key}.webp" width="1200" height="1200"></figure><div class="card-text"><h3>${l.name}</h3><p>${l.text}</p></div></article>`).join('');
  rise($('#security'));
  const names = $('#lay-names'), panel = $('#lay-panel'); names.innerHTML = LS.map((l, i) => `<span class="chip${i ? '' : ' on'}">${l.name}</span>`).join(''); let shown = -1, timer = 0;
  const show = (i) => { if (i === shown) return; shown = i; $$('.chip', names).forEach((c, j) => c.classList.toggle('on', j === i)); panel.classList.add('swap'); clearTimeout(timer); timer = setTimeout(() => { $('b', panel).textContent = LS[i].name; $('p', panel).textContent = LS[i].text; panel.classList.remove('swap'); }, 240); };
  $('b', panel).textContent = LS[0].name; $('p', panel).textContent = LS[0].text; shown = 0;
  return { rowEls: $$('li', rows), show };
}

function stage() {
  const canvas = $('#stage'), phone = createPhone(canvas); onLook((L) => { phone.setMode(L); phone.pinPalette(SCANS.indexOf(L.scan) - 1); });
  registerLayouts('hero', ['a', 'b', 'c', 'd']); registerLayouts('security', ['a', 'b', 'c', 'd']); layoutKeys();
  const sec = security(), hero = $('#hero'), secA = $('#sec-a'), heroCh = $('.ch-hero'); let heroV = 'a';
  document.fonts.ready.then(() => phone.repaint());
  let narrow = false, W = 1, H = 1, P = {};
  const lay = () => { P = poses((VH / 2) * (W / H), narrow, heroV, W); heroCh.dataset.side = !narrow && heroV === 'b' ? 'left' : ''; if (heroCh.dataset.side === '') delete heroCh.dataset.side; };
  const size = () => { W = innerWidth; H = innerHeight; narrow = W < 820; phone.resize(W, H); lay(); }; addEventListener('resize', size); size();
  onLook((L) => { heroV = L.layouts.hero; lay(); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') phone.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
  const KEYS = Object.keys(BASE), full = (p) => ({ ...BASE, ...p }), mix = (T, a, b, f) => { for (const k of KEYS) T[k] = lerp(a[k], b[k], f); };
  const poseOf = (n) => full(P[n] || {});
  const acts = [hero, secA].map((el) => { const chs = $$('[data-ch]', el); return { el, chs, names: chs.map((c) => c.dataset.ch), N: chs.length }; });
  let last = performance.now(), live = false, first = true;
  phone.setScreens('os.mp4');

  // the opening: at rest it sways a little; scrolled, it comes up and turns its face to the reader
  acts[0].onTick = (q, T, dt, now) => { if (q < 0) return; const u = smooth(q / 0.9), A = poseOf('hero'), B = poseOf('hero2'); mix(T, A, B, u); const turn = Math.abs(B.ry - A.ry) < 1.2 ? 2 * PI : 0; T.ry = lerp(A.ry, B.ry + turn, u) + (still ? 0 : 0.05 * Math.sin(now / 3200) * (1 - u)); T.spin = (A.spin || 0) * (1 - smooth(q / 0.25)); T.y = lerp(A.y, B.y, u) + Math.sin(u * PI) * 0.8; };
  // the four layers, by the scroll: the handset is held still, whole; the light goes from one layer's parts to the next's, each with its own colours
  acts[1].onTick = (q, T, dt, now) => { if (q < 0) return; const n = LS.length, lp = clamp(q / 2.6) * (n - 1), l0 = Math.min(n - 2, Math.floor(lp)), lf = smooth((lp - l0 - 0.25) / 0.5), active = Math.round(l0 + lf), S = poseOf('still');
    for (const k of KEYS) T[k] = S[k]; T.pal = LS[active].pal; phone.sel = [LS[l0].id, LS[l0 + 1].id, lf, 1];
    // the scroll is felt on the handset: it turns a little and goes a little way down as the layers pass
    const u = clamp(q / 3) - 0.5; T.ry = S.ry + u * 0.34; T.rx = S.rx + u * 0.08; T.y = S.y + u * (narrow ? 0.6 : 2.2);
    sec.rowEls.forEach((el, j) => { el.classList.toggle('on', j === active); }); sec.show(active); };

  // the words of an act's chapters: in place while their chapter is read, drifting up and out between
  const words = (A, q) => A.chs.forEach((el, j) => { const d0 = q - j, [hb, ha] = HOLD[A.names[j]] || [0, 0], d = d0 < 0 ? Math.min(0, d0 + hb) : Math.max(0, d0 - ha), o = 1 - smooth((Math.abs(d) - 0.2) / 0.22), mid = !narrow && el.dataset.side;
    el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; el.style.transform = `translate3d(0, calc(${mid ? '-50%' : '0px'} + ${(-d * 70).toFixed(1)}px), 0)`; });

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000), T = phone.target; last = now;
    // which act is on the page, and how far through it the scroll is
    let A = null, r = null; for (const a of acts) { const b = a.el.getBoundingClientRect(); if (b.height > 0 && b.top < innerHeight && b.bottom > 0) { A = a; r = b; break; } }
    if (!A) { if (live) { T.a = 0; phone.frame(dt); if (phone.state.a < 0.01) { live = false; canvas.style.visibility = 'hidden'; } } return; }
    if (!live) { live = true; canvas.style.visibility = 'visible'; }
    const N = A.N, q = N > 1 ? clamp(-r.top / (r.height - innerHeight)) * (N - 1) : 0;
    // the stage comes and goes with the act: up as its view arrives, out as it leaves
    T.a = smooth(1 - r.top / (innerHeight * 0.7)) * (1 - smooth((innerHeight - r.bottom) / (innerHeight * 0.5)));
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
mountSections({ views, phone });
// the bar: clear over the opening, on a little of the ground's colour over everything after it, and in the tones of the part under it
{ const bar = $('.bar'), tone = $('.tone'), st = $('#hero'); let was = ''; const set = () => { const r = tone ? tone.getBoundingClientRect() : { top: 9e9, bottom: 9e9 }, k = `${st.getBoundingClientRect().bottom < 60 ? 1 : 0}${r.top < 30 && r.bottom > 30 ? 'grey' : ''}`; if (k === was) return; was = k; bar.classList.toggle('over', k[0] === '1'); bar.dataset.tone = k.slice(1); }; addEventListener('scroll', set, { passive: true }); set(); }
// the laser editor is a page of its own, shown here in a frame: it is only loaded when it comes near
{ const f = $('#laser iframe'); if (f) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { f.src = f.dataset.src; io.disconnect(); } }, { rootMargin: '600px' }).observe(f); }
// a back made in the editor comes with you: onto the handset
try { const kept = localStorage.getItem('violet-back'); if (kept) { const im = new Image(); im.onload = () => { const i = phone.addDesign(im); phone.setDesign(i, { user: true }); }; im.src = kept; } } catch { /* nothing kept */ }
