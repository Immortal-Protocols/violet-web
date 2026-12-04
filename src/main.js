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
const LS = SECURITY.layers, AT = { kernel: [SOC.x, SOC.y, 1.2], sentinel: [2.1, 5.6, 1], shield: [-1.7, BY - 1.25, 1], rt: [0.9, BY + 0.6, 1] };   // where each layer is looked at, and how near
function poses(HW, narrow) {
  const third = HW / 3, gold = HW * 0.236, lz = narrow ? 1.5 : 2.25, cx = narrow ? 0 : third * 0.95, cy = narrow ? 3.6 : 0.2;
  return {
    // the opening: the handset in little light, large, turned, cut by the foot of the view; scrolled, it comes up and turns its face
    hero: narrow ? { x: 0.3, y: -8.2, s: 1.12, rx: 0.1, ry: PI - 0.42, rz: 0.03, light: 0.45, rim: 1, env: 0.9 } : { x: 0.7, y: -14.4, s: 1.86, rx: 0.1, ry: PI - 0.42, rz: 0.03, light: 0.42, rim: 1, env: 0.9 },
    hero2: narrow ? { x: 0, y: -4.4, s: 1.0, rx: 0.03, ry: 0.3, light: 0.85, env: 0.3 } : { x: 0, y: -7.6, s: 1.6, rx: 0.03, ry: 0.3, rz: 0, light: 0.85, rim: 1, env: 0.3 },
    // the layers: near, at one size; the eye goes from one to the next across the handset, and steps back at the end
    L: LS.map((l) => ({ ...onto(AT[l.key][0], AT[l.key][1], lz * AT[l.key][2], cx, cy), pal: l.pal })),
    end: narrow ? { x: 0, y: 4.8, s: 0.54, ry: PI + 0.1, scan: 1 } : { x: third * 1.05, y: 0, s: 1.16, rx: 0, ry: PI + 0.12, rz: 0, scan: 1 },
    // the layers as keys: all of the handset, turned a little, on the right golden section
    tabs: narrow ? { x: 0, y: 4.9, s: 0.56, rx: 0.03, ry: PI + 0.24, scan: 1 } : { x: gold * 1.75, y: -0.1, s: 1.24, rx: 0.04, ry: PI + 0.3, rz: -0.02, scan: 1 },
  };
}
const HOLD = { layers: [0, 2.72] };   // how long a chapter's words stay before and after its own place in the scroll

function security() {
  const rows = $('#lay-a'), tabs = $('#lay-b'), cards = $('#lay-c');
  rows.innerHTML = LS.map((l) => `<li><b>${l.name}</b><span>${l.what}</span><p>${l.text}</p></li>`).join('');
  tabs.innerHTML = LS.map((l, i) => `<div class="tab" data-i="${i}"><button type="button" role="tab" aria-selected="${i === 0}" id="tab-${l.key}">${l.name}<span>${l.what}</span></button><div class="tab-more" role="tabpanel" aria-labelledby="tab-${l.key}"><div><p>${l.text}</p></div></div></div>`).join('');
  cards.innerHTML = LS.map((l) => `<article class="card rise"><figure><img alt="" loading="lazy" src="/shots/sec-${l.key}.webp" width="1200" height="1200"></figure><div class="card-text"><h3>${l.name}</h3><p>${l.text}</p></div></article>`).join('');
  rise($('#security'));
  const state = { tab: 0, was: 0, since: performance.now(), held: false };
  const set = (i, user) => { if (i === state.tab) return; state.was = state.tab; state.tab = i; state.since = performance.now(); if (user) state.held = true; $$('.tab', tabs).forEach((el, j) => { el.classList.toggle('on', j === i); $('button', el).setAttribute('aria-selected', j === i); }); };
  $$('.tab', tabs).forEach((el, j) => { el.classList.toggle('on', j === 0); $('button', el).addEventListener('click', () => set(j, true)); });
  return { rowEls: $$('li', rows), state, set };
}

function stage() {
  const canvas = $('#stage'), phone = createPhone(canvas); onLook((L) => { phone.setMode(L); phone.pinPalette(SCANS.indexOf(L.scan) - 1); });
  registerLayouts('security', ['a', 'b', 'c']); layoutKeys();
  const sec = security(), hero = $('#hero'), secA = $('#sec-a'), secB = $('#sec-b');
  document.fonts.ready.then(() => phone.repaint());
  let narrow = false, W = 1, H = 1, P = {};
  const size = () => { W = innerWidth; H = innerHeight; narrow = W < 820; phone.resize(W, H); P = poses((VH / 2) * (W / H), narrow); }; addEventListener('resize', size); size();
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') phone.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
  const KEYS = Object.keys(BASE), full = (p) => ({ ...BASE, ...p }), mix = (T, a, b, f) => { for (const k of KEYS) T[k] = lerp(a[k], b[k], f); };
  const poseOf = (n) => full(P[n] || (n.startsWith('layers') ? P.L[0] : {}));
  const acts = [hero, secA, secB].map((el) => { const chs = $$('[data-ch]', el); return { el, chs, names: chs.map((c) => c.dataset.ch), N: chs.length }; });
  let last = performance.now(), live = false, first = true;
  phone.setScreens('os.mp4');

  // the opening: at rest it sways a little; scrolled, it comes up and turns its face to the reader
  acts[0].onTick = (q, T, dt, now) => { if (q < 0) return; const u = smooth(q / 0.9), A = poseOf('hero'), B = poseOf('hero2'); mix(T, A, B, u); T.ry = lerp(A.ry, B.ry + 2 * PI, u) + (still ? 0 : 0.05 * Math.sin(now / 3200) * (1 - u)); T.y = lerp(A.y, B.y, u) + Math.sin(u * PI) * 1.2; };
  // the four layers, by the scroll: the light goes from one to the next and the eye across to it, each with its own colours; at the end the eye steps back
  acts[1].onTick = (q, T, dt, now) => { if (q < 0) return; const Ls = P.L, n = Ls.length, lp = clamp(q / 2.5) * (n - 1), l0 = Math.min(n - 2, Math.floor(lp)), lf = smooth((lp - l0 - 0.2) / 0.6), a = Ls[l0], b = Ls[l0 + 1], active = Math.round(l0 + lf);
    for (const k of KEYS) T[k] = BASE[k]; T.scan = 1; T.x = lerp(a.x, b.x, lf); T.y = lerp(a.y, b.y, lf); T.s = lerp(a.s, b.s, lf); T.ry = PI - 0.06 + (still ? 0 : 0.1 * Math.sin(now / 2600)); T.pal = Ls[active].pal; phone.sel = [LS[l0].id, LS[l0 + 1].id, lf, 1];
    if (q > 2.56) { const u = smooth((q - 2.56) / 0.4), E = poseOf('end'); T.x = lerp(T.x, E.x, u); T.y = lerp(T.y, E.y, u); T.s = lerp(T.s, E.s, u); T.ry = lerp(T.ry, E.ry, u); phone.sel = [LS[n - 1].id, LS[n - 1].id, 0, 1 - u]; if (u > 0.5) T.pal = 0; }
    sec.rowEls.forEach((el, j) => { el.classList.toggle('on', j === active); }); };
  // the four layers, as keys: all of the handset, the chosen layer's parts lit; it goes on by itself until a key is pressed
  acts[2].onTick = (q, T, dt, now) => { if (q < 0) return; const st = sec.state; if (!st.held && !still && now - st.since > 6200) sec.set((st.tab + 1) % LS.length, false);
    const B = poseOf('tabs'); for (const k of KEYS) T[k] = B[k]; T.ry = B.ry + (still ? 0 : 0.1 * Math.sin(now / 3000)); T.pal = 0; phone.sel = [LS[st.was].id, LS[st.tab].id, clamp((now - st.since) / 520), 1]; };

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
