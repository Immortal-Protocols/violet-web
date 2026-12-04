import { createPhone, SOC, TAGS, TH, ALERTS } from './phone.js';
import { BY } from './inside.js';
import { ground } from './ground.js';
import { onLook, lookPanel, SCANS, registerLayouts, layoutKeys } from './look.js';
import { scenes } from './scenes.js';
import { mountSections } from './sections/index.js';
import { backAct } from './back.js';
import { $, $$, clamp, smooth, lerp, still } from './kit.js';

// ── The stage and its acts ───────────────────────────────────────────────────────────────────────────────────
// One handset, fixed behind the page. An act is a tall section with a pinned view: while it is on screen it tells the
// stage what to show. Each chapter of an act is a pose; the handset rests while a chapter is read and moves between two.
// Places are composed on the thirds of the view (and the golden section), never whole-and-centred by default.
const PI = Math.PI, VH = 2 * 46 * Math.tan((14 * PI) / 180);   // what the camera sees from top to bottom, in the handset's measures
const BASE = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, glass: 0, lift: 0, focus: 0, ex: 0, wire: 0, edge: 0, pulse: 0, scan: 0, xr: 1, band: 0, hl: 0, pal: 0, sl: 0, lv: 0.42, melt: 0, chipl: 0, alert: 0, light: 1, rim: 1, env: 0, laser: 0, spin: 0 };
// a place on the handset's back (in its own measures) brought to a place in the view, at a size
const onto = (lx, ly, s, cx, cy) => ({ x: cx + lx * s, y: cy - ly * s, s, ry: PI });
const BRAIN = 1.373;                                             // the head's height in the opening's picture, in the handset's measures
function poses(HW, narrow, hero, apps, end) {
  const third = HW / 3, gold = HW * 0.236;                       // the right third line and the golden section, from the middle
  if (narrow) { const sb = (1.6 * HW * 0.86) / 1.165;
    return { brain: { ...onto(SOC.x, SOC.y, sb, 0, 1.4), scan: 1, xr: 0, sl: 1 }, mid: { ...onto(SOC.x, SOC.y, sb * 1.08, 0, 1.4), scan: 1, xr: 0, sl: 1 },
      kernel: { ...onto(SOC.x, SOC.y, 2.3, 0, 3.4), scan: 1, hl: 4 }, xwhole: { x: 0, y: 3.4, s: 0.6, ry: PI, scan: 1, hl: 4 },
      whole: { x: 0, y: -4.6, s: 1.16, rx: 0.1, ry: PI - 0.42, rz: 0.03, light: 0.45, rim: 1, env: 0.9 }, glass: { x: 0, y: 3.2, s: 0.92, rx: 0.06, ry: PI + 0.34, glass: 1, pulse: 0.6, light: 0.85 },
      open: { x: 0.4, y: 4.4, s: 0.4, rx: 0.3, ry: PI - 0.98, ex: 1, edge: 0.6, light: 0.8, env: 0.4 }, apps: { x: 0, y: 5.2, s: 0.52, ry: -0.3, light: 0.9 },
      defense: { x: 0, y: 4.6, s: 0.56, ry: -PI + 0.28, scan: 1, band: 1, alert: 1, pal: 3 }, layers: { x: 0, y: 5.4, s: 0.5, ry: PI - 0.1, scan: 1, hl: 1, pal: 2 }, end: { x: 0, y: 5.4, s: 0.5, ry: PI + 0.1, scan: 1, pal: 0 },
      plate: { x: 0, y: 4.6, s: 0.56, rx: 0.04, ry: PI - 0.34, light: 0.6, env: 0.6 }, last: { x: 0, y: -5.6, s: 1.1, rx: 0.1, ry: PI - 0.4, light: 0.45, env: 0.9 } }; }
  const H = { a: [0, -0.3, 0.72], b: [gold * 1.45, -0.2, 0.78], c: [0, -3.6, 0.92] }[hero] || [0, -0.3, 0.72], sb = (H[2] * VH) / BRAIN;
  const A = { a: { x: third * 1.08, y: 0, s: 1.24, rx: 0.02, ry: -0.36 }, b: { x: 0, y: -0.2, s: 1.22, rx: 0, ry: 0 }, c: { x: -third * 1.08, y: 0, s: 1.24, rx: 0.02, ry: 0.36 } }[apps] || {};
  const lz = 2.25, lx = third * 0.95;
  return {
    // the opening: a real head, cut across, large; the cut travels down through it and it becomes the processor
    brain: { ...onto(SOC.x, SOC.y, sb, H[0], H[1]), scan: 1, xr: 0, sl: 1 },
    mid: { ...onto(SOC.x, SOC.y, (0.64 * VH) / BRAIN, 0, -1.1), scan: 1, xr: 0, sl: 1 },
    // the eye pulls back: the chip is on the board of the handset; it stands on the right third, the words on the left
    kernel: { ...onto(SOC.x, SOC.y, 2.5, HW * 0.5, 0.4), scan: 1, hl: 4 },
    xwhole: { x: 0, y: -0.9, s: 1.12, ry: PI, scan: 1, hl: 4 },
    // the handset itself, in little light: large, turned, cut by the foot of the view
    whole: { x: 0.6, y: -7.9, s: 1.62, rx: 0.1, ry: PI - 0.42, rz: 0.03, light: 0.42, rim: 1, env: 0.9 },
    // its back turned to glass: near, the boards in the upper two thirds of the view, on the right golden section
    glass: { x: gold * 1.55, y: -4.4, s: 1.86, rx: 0.06, ry: PI + 0.4, rz: -0.03, glass: 1, pulse: 0.6, light: 0.85, env: 0.3 },
    // taken apart: it stands turned away, and its layers come off one behind another across the view
    open: { x: HW * 0.27, y: -0.3, s: 0.84, rx: 0.2, ry: PI - 1.1, rz: 0, ex: 1, edge: 0.55, light: 0.3, rim: 0.22, env: 2.0 },
    apps: { ...A, light: 0.9, env: 0.2 },
    defense: { x: -third * 1.05, y: 0, s: 1.14, rx: 0, ry: -PI + 0.28, rz: 0, scan: 1, band: 1, alert: 1, pal: 3 },
    // the layers: near, at one size; the eye goes from one to the next across the handset, and steps back at the end
    layers: { ...onto(0.9, BY + 0.6, lz, lx, 0.2), ry: PI - 0.06, scan: 1, hl: 1, pal: 2 },
    L: [{ ...onto(0.9, BY + 0.6, lz, lx, 0.2), pal: 2 }, { ...onto(2.1, 5.6, lz, lx, 0.4), pal: 1 }, { ...onto(-1.7, BY - 1.25, lz, lx, 0.2), pal: 3 }, { ...onto(SOC.x, SOC.y, lz * 1.25, lx, 0.2), pal: 0 }],
    end: { x: third * 1.05, y: 0, s: 1.16, rx: 0, ry: PI + 0.12, rz: 0, scan: 1, hl: 0, pal: 0 },
    // the back to be designed: whole, turned a little, in the right two thirds
    plate: { x: gold * 1.6, y: 0, s: 1.2, rx: 0.05, ry: PI - 0.36, rz: 0.02, light: 0.62, rim: 1, env: 0.7 },
    // the close of the page: as it came in, rising into little light
    last: { a: { x: 0.6, y: -12.9, s: 1.7, rx: 0.12, ry: PI - 0.4, rz: 0.03, light: 0.45, rim: 1, env: 1.1 }, b: { x: gold * 1.7, y: 0, s: 1.22, rx: 0.04, ry: PI - 0.5, light: 0.6, rim: 1, env: 0.8, spin: 1 }, c: { x: HW * 0.52, y: -1.0, s: 1.34, rx: 0.03, ry: -0.34, light: 0.85, env: 0.3 } }[end] || {},
  };
}
// how long a chapter's words stay before and after its own place in the scroll
const HOLD = { brain: [0, 0.2], apps: [0, 3.05], layers: [0, 2.1] };
const MAKE = 15.2, FILM = 17.6;   // seconds in the film from the words to the app on Home; and to its end
const LOG = [[0.9, 'you', 'make me a simple scorekeeper'], [2.6, 'agent', 'looks in the store for “scorekeeper”'], [3.6, 'agent', 'nothing fits. starts a build'], [5.4, 'writes', 'scorekeeper/main.py'], [7.6, 'writes', 'the screen, the state, what a tap does'], [9.6, 'builds', './build scorekeeper'], [12.2, 'builds', 'done. no errors'], [13.2, 'installs', 'checked against its sha-256'], [14.9, 'phone', 'Scorekeeper is on Home']];

function stage() {
  const canvas = $('#stage'), phone = createPhone(canvas); onLook((L) => { phone.setMode(L); phone.pinPalette(SCANS.indexOf(L.scan) - 1); });
  registerLayouts('hero', ['a', 'b', 'c']); registerLayouts('apps', ['a', 'b', 'c']); registerLayouts('end', ['a', 'b', 'c']); layoutKeys();
  const story = $('#story'), back = $('#back'), close = $('#end'), hint = $('.hint'), word = $('#word'), word2 = $('#word2'), layerEls = $$('#layers li'), alertEl = $('#alert'), appsEl = $('#apps'), logEl = $('#apps-log');
  const tags = TAGS.map((T) => { const el = document.createElement('div'); el.className = `tag${T.on ? ' on' : ''}`; el.innerHTML = `<i></i><p><b>${T.name}</b>${T.note ? `<span>${T.note}</span>` : ''}</p>`; $('#tags').append(el); return el; });
  const partEls = phone.apart().map((p) => { const el = document.createElement('div'); el.className = 'part'; el.textContent = p.name; $('#tags').append(el); return el; });
  document.fonts.ready.then(() => phone.repaint());
  let narrow = false, W = 1, H = 1, P = {}, looks = { hero: 'a', apps: 'a', end: 'a' };
  const lay = () => { P = poses((VH / 2) * (W / H), narrow, looks.hero, looks.apps, looks.end); };
  const size = () => { W = innerWidth; H = innerHeight; narrow = W < 820; phone.resize(W, H); lay(); }; addEventListener('resize', size); size();
  onLook((L) => { looks = { hero: L.layouts.hero, apps: L.layouts.apps, end: L.layouts.end }; document.documentElement.dataset.hero = looks.hero; document.documentElement.dataset.end = looks.end; lay(); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') phone.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
  const KEYS = Object.keys(BASE), full = (p) => ({ ...BASE, ...p }), mix = (T, a, b, f) => { for (const k of KEYS) T[k] = lerp(a[k], b[k], f); };
  const poseOf = (n) => full(P[n] || P[n.replace(/\d+$/, '')] || {});
  const acts = [story, back, close].filter(Boolean).map((el) => { const chs = $$('[data-ch]', el); return { el, chs, names: chs.map((c) => c.dataset.ch), N: chs.length }; });
  const at = (n) => acts[0].names.indexOf(n), ki = at('kernel'), wi = at('whole'), ai = at('apps'), di = at('defense'), li = at('layers'), ei = at('end');
  let last = performance.now(), live = false, shown = -1, filmOn = false, first = true;
  backAct(phone, acts.find((a) => a.el === back));
  phone.setScreens('os.mp4');
  // how an app is made, beside the handset: the scroll is the film's clock; the steps arrive as the film reaches them
  const rows = $$('#making li[data-at]'), mClock = $('#making-clock'), mBar = $('#making-bar');
  function making(tm) {
    const u = clamp(tm - 0.9, 0, MAKE - 0.9); mClock.textContent = `${u.toFixed(1).padStart(4, '0')} s`; mBar.style.transform = `scaleX(${(u / (MAKE - 0.9)).toFixed(4)})`;
    let n = -1; rows.forEach((r, i) => { const on = tm >= +r.dataset.at; r.classList.toggle('done', on); if (on) n = i; }); rows.forEach((r, i) => r.classList.toggle('on', i === n)); $('.steps-clock').classList.toggle('done', tm >= MAKE);
    const lg = LOG.filter((l) => tm >= l[0]).map((l) => `${l[1].padEnd(9)}${l[2]}`).join('\n'); if (logEl.textContent !== lg) logEl.textContent = lg;
  }
  // the words of an act's chapters: in place while their chapter is read, drifting up and out between
  const words = (A, q) => A.chs.forEach((el, j) => { const d0 = q - j, [hb, ha] = HOLD[A.names[j]] || [0, 0], d = d0 < 0 ? Math.min(0, d0 + hb) : Math.max(0, d0 - ha), o = 1 - smooth((Math.abs(d) - 0.2) / 0.22), mid = !narrow && el.dataset.side;
    el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; el.style.transform = `translate3d(0, calc(${mid ? '-50%' : '0px'} + ${(-d * 70).toFixed(1)}px), 0)`; });

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000), T = phone.target; last = now;
    // which act is on the page, and how far through it the scroll is
    let A = null, r = null; for (const a of acts) { const b = a.el.getBoundingClientRect(); if (b.top < innerHeight && b.bottom > 0) { A = a; r = b; break; } }
    if (!A) { word.style.visibility = 'hidden'; word2.style.visibility = 'hidden'; if (live) { T.a = 0; phone.frame(dt); if (phone.state.a < 0.01) { live = false; canvas.style.visibility = 'hidden'; } } return; }
    if (!live) { live = true; canvas.style.visibility = 'visible'; }
    const N = A.N, names = A.names, q = N > 1 ? clamp(-r.top / (r.height - innerHeight)) * (N - 1) : 0;
    const i = Math.max(0, Math.min(N - 2, Math.floor(q))), f = N > 1 ? smooth((q - i - 0.22) / 0.56) : 0, P0 = poseOf(names[i]), P1 = poseOf(names[Math.min(N - 1, i + 1)]);
    mix(T, P0, P1, f);
    // the stage comes and goes with the act: up as its view arrives, out as it leaves
    T.a = smooth(1 - r.top / (innerHeight * 0.7)) * (1 - smooth((innerHeight - r.bottom) / (innerHeight * 0.5)));
    if (A.el === story) {
      // ── the opening, one unbroken move: down through the head; the head becomes the chip; through the chip to its solder balls;
      //    then the eye pulls back and the chip is on the handset's board
      if (q < ki) {
        const B = poseOf('brain'), M = poseOf('mid'), K = poseOf('kernel'), g = q / ki;                                   // g: 0 the head at rest … 1 the chip on the board
        mix(T, B, M, smooth(g / 0.34)); { const k = 0.12 * smooth((g - 0.3) / 0.44), s0 = T.s; T.s = s0 * (1 + k); T.x += SOC.x * s0 * k; T.y -= SOC.y * s0 * k; }   // a slow push in while it changes
        if (g > 0.74) { const N2 = { ...T }; mix(T, full(N2), K, smooth((g - 0.74) / 0.2)); }
        T.lv = 0.42 + 0.58 * smooth(g / 0.56); T.melt = smooth((g - 0.36) / 0.34); T.chipl = 3 * smooth((g - 0.66) / 0.2);
        T.xr = smooth((g - 0.76) / 0.1); T.sl = 1 - smooth((g - 0.84) / 0.08); T.hl = 4; T.scan = 1; T.ry = PI; T.rx = 0; T.rz = 0;
      }
      // out of the scan, the handset: the eye goes on back until all of it is seen, then the picture gives way to the thing itself, turning into little light
      if (i === ki) { const X = poseOf('xwhole'), Wp = poseOf('whole'), u = f;
        if (u < 0.5) mix(T, P0, X, smooth(u / 0.5)); else { mix(T, X, Wp, smooth((u - 0.5) / 0.5)); T.scan = 1 - smooth((u - 0.52) / 0.22); T.light = Wp.light * smooth((u - 0.6) / 0.4); }
        T.hl = 4 * (1 - smooth((u - 0.3) / 0.2)); }
      // taken apart: first it turns away, then the layers come off
      if (names[i + 1] === 'open') { T.ex = smooth((f - 0.4) / 0.6); T.edge = P1.edge * smooth((f - 0.5) / 0.5); T.glass = P0.glass * (1 - smooth(f / 0.35)); T.pulse = P0.pulse * (1 - smooth(f / 0.3)); }
      if (names[i] === 'open') { T.ex = 1 - smooth(f / 0.55); T.edge = P0.edge * (1 - smooth(f / 0.4)); }
      // the app being made: the scroll is the film's clock
      const inApps = q > ai - 0.6 && q < di - 0.35, tm = clamp((q - (ai - 0.02)) / (di - 1 - ai + 0.04)) * FILM;
      if (inApps !== filmOn) { filmOn = inApps; phone.setScreens(inApps ? 'build.mp4' : 'os.mp4'); if (!inApps) phone.replay('os.mp4'); }
      if (inApps) { phone.scrub('build.mp4', tm); making(tm); }
      if (q >= ai && q <= di - 1) for (const k of KEYS) T[k] = P0[k];
      // from the film to the defence, in one turn: the handset crosses the view turning its back; edge-on, the scan takes its place
      if (i === di - 1) { const u = smooth((q - i - 0.12) / 0.76); mix(T, P0, P1, u); T.ry = lerp(P0.ry, P1.ry, u); const edge = (-PI / 2 - P0.ry) / (P1.ry - P0.ry);
        T.pal = P1.pal; T.scan = smooth((u - edge + 0.07) / 0.14); T.band = P1.band * smooth((u - edge) / 0.3); T.alert = u > 0.9 ? 1 : 0; T.y = lerp(P0.y, P1.y, u) + Math.sin(u * PI) * 0.6; T.s = lerp(P0.s, P1.s, u) * (1 - 0.08 * Math.sin(u * PI)); }
      // the layers: at one size; the scroll takes the light from one to the next and the eye across to it; at the end the eye steps back
      if (q >= li - 0.5 && !narrow) { const Ls = P.L, lp = clamp((q - li) / (ei - 1 - li + 0.6)) * (Ls.length - 1), l0 = Math.min(Ls.length - 2, Math.floor(lp)), lf = smooth((lp - l0 - 0.2) / 0.6);
        const a = Ls[l0], b = Ls[l0 + 1], here = { x: lerp(a.x, b.x, lf), y: lerp(a.y, b.y, lf), s: lerp(a.s, b.s, lf) }, active = Math.round(l0 + lf);
        if (q >= li && q < ei - 1) { T.x = here.x; T.y = here.y; T.s = here.s; T.hl = 1 + l0 + lf; T.pal = Ls[active].pal; T.band = 0; T.alert = 0; T.ry = PI - 0.06 + 0.1 * Math.sin(now / 2600); }
        else if (q >= ei - 1) { const u = smooth((q - (ei - 1) - 0.15) / 0.7), E = poseOf('end'); T.x = lerp(here.x, E.x, u); T.y = lerp(here.y, E.y, u); T.s = lerp(here.s, E.s, u); T.hl = 4 * (1 - u); T.pal = u > 0.5 ? E.pal : Ls[3].pal; T.ry = lerp(PI - 0.06, E.ry, u); }
        layerEls.forEach((el, j) => { el.classList.toggle('on', q >= li - 0.3 && j === active); el.classList.toggle('done', j < active); }); }
      else if (narrow && q >= li - 0.4) { const lp = clamp((q - li) / (ei - 1 - li + 0.6)) * 3, active = Math.round(lp); T.hl = 1 + lp; T.pal = [2, 1, 3, 0][active]; T.band = 0; T.alert = 0; layerEls.forEach((el, j) => { el.classList.toggle('on', j === active); el.classList.toggle('done', j < active); }); }
      hint.style.opacity = q < 0.05 ? 1 : 0;
      // the name behind the head: there while the head is at rest, gone as the cut begins to travel
      const wo = (1 - smooth((q - 0.06) / 0.3)) * T.a; word.style.visibility = wo > 0.01 ? 'visible' : 'hidden'; word.style.opacity = wo; word.style.transform = `translate3d(0, ${(-q * 90).toFixed(1)}px, 0)`;
    } else { word.style.visibility = 'hidden'; }
    { const on = A.el === close && looks.end === 'c' ? T.a : 0; word2.style.visibility = on > 0.01 ? 'visible' : 'hidden'; word2.style.opacity = on; }
    if (A.el === close) phone.setScreens('os.mp4');
    acts.forEach((a) => a.onTick?.(a === A ? q : -1, T, dt));
    phone.veil = looks.hero === 'a' ? 0.22 : 0; if (first) { first = false; phone.snap(); phone.skipIntro(); }
    phone.frame(dt); words(A, q);
    // the names of the parts, once the back is glass
    const st = phone.state, an = TAGS.map((t) => phone.project(...t.at)), e1 = phone.project(-3.75, 0, 0).x, e2 = phone.project(3.75, 0, 0).x, atRight = (e1 + e2) / 2 > W / 2, col = atRight ? Math.max(e1, e2) + 24 : Math.min(e1, e2) - 24;
    const glass = smooth((st.glass - 0.7) / 0.3) * (1 - st.scan) * (1 - smooth(st.ex * 4)) * st.a * (A.el === story ? 1 : 0);
    tags.forEach((el, j) => { const a = an[j], dir = atRight ? 1 : -1, lead = Math.max(10, Math.abs(col - a.x)), vis = a.y > 70 && a.y < H - 40 ? glass : 0;
      el.style.opacity = vis; el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`; el.firstChild.style.transform = `scaleX(${(dir * lead / 100).toFixed(3)})`;
      el.lastChild.style.transform = `translate3d(${dir > 0 ? `${(lead + 10).toFixed(1)}px` : `calc(${(-lead - 10).toFixed(1)}px - 100%)`}, -50%, 0)`; el.lastChild.style.textAlign = dir > 0 ? 'left' : 'right'; });
    // the names of the layers, under each, while it is apart
    const exo = smooth((st.ex - 0.8) / 0.2) * st.a * (1 - st.scan); if (exo > 0.01 || +partEls[0].style.opacity > 0) phone.apart().forEach((p, j) => { partEls[j].style.opacity = exo; partEls[j].style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, 0)`; });
    // what the defence caught, said beside the place
    const al = phone.alert; alertEl.classList.toggle('on', al.on && st.alert > 0.6); alertEl.dataset.phase = al.phase;
    if (al.on) { alertEl.style.transform = `translate3d(${al.x.toFixed(1)}px, ${al.y.toFixed(1)}px, 0)`; alertEl.style.setProperty('--lead', `${Math.max(40, Math.max(e1, e2) - al.x + 18).toFixed(0)}px`); if (shown !== al.i) { shown = al.i; const A2 = ALERTS[al.i]; $('b', alertEl).textContent = A2.app; $('span', alertEl).textContent = A2.did; $('em', alertEl).textContent = A2.end; } }
  }
  requestAnimationFrame(tick);

  // a link to a chapter goes to the place in the scroll where that chapter is read
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const j = acts[0].names.indexOf(a.getAttribute('href').slice(1)); if (j < 1) return; e.preventDefault();
    scrollTo({ top: story.offsetTop + (j / (acts[0].N - 1)) * (story.offsetHeight - innerHeight), behavior: still ? 'auto' : 'smooth' });
  }));
  return Object.assign(phone, { acts, poseOf });
}

ground(); lookPanel();
const phone = stage(); window.violet = { phone };
const views = scenes(onLook);
mountSections({ views, phone });
// the bar: clear over the story, on a little of the ground's colour over everything after it, and in the tones of the part under it
{ const bar = $('.bar'), tone = $('.tone'), st = $('#story'); let was = ''; const set = () => { const r = tone ? tone.getBoundingClientRect() : { top: 9e9, bottom: 9e9 }, k = `${st.getBoundingClientRect().bottom < 60 ? 1 : 0}${r.top < 30 && r.bottom > 30 ? 'grey' : ''}`; if (k === was) return; was = k; bar.classList.toggle('over', k[0] === '1'); bar.dataset.tone = k.slice(1); }; addEventListener('scroll', set, { passive: true }); set(); }
// a back made on the laser page comes with you: onto the handset and into the order
try { const kept = localStorage.getItem('violet-back'); if (kept) { const im = new Image(); im.onload = () => { const i = phone.addDesign(im); phone.setDesign(i, { user: true }); }; im.src = kept; } } catch { /* nothing kept */ }
