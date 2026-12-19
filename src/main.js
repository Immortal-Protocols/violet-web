import { violetOS } from './violet-os/violet-os.js';
import { createPhone, SOC } from './phone.js';
import { BY, BW, BH } from './inside.js';
import { W as PW, H as PH, FH, IX, IY, RY } from './model.js';
import { ground } from './ground.js';
import { onLook, lookPanel, SCANS, MODES, registerLayouts, layoutKeys, osTheme } from './look.js';
import { scenes } from './scenes.js';
import { mountSections } from './sections/index.js';
import { mountV2 } from './v2.js';
import { mountV3 } from './v3.js';
import { mountV4 } from './v4.js';
import { SECURITY } from './content.js';
import { sky } from './sky.js';
import { reward } from './reward.js';
import { sectionSettings } from './settings.js';
import { agentDemo, setAccent , setThemed, setStudio } from './agent.js';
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
function poses(HW, narrow, secV, W, heroV, agentV, narrowV, pstepsV) {
  const third = HW / 3, gold = HW * 0.236;
  // the opening: the handset near, its back in little light, as large as the view (it stands in for the owner's picture)
  const H = narrow ? [{ x: 0.3, y: -4.2, s: 1.2, rx: 0.1, ry: PI - 0.42, rz: 0.03, light: 0.45, rim: 1, env: 0.9 }, { x: 0.2, y: -2.8, s: 1.2, rx: 0.08, ry: PI - 0.2, rz: 0.02, light: 0.5, rim: 1, env: 1.0 }]
    : [{ x: 0.6, y: -3.6, s: 2.0, rx: 0.1, ry: PI - 0.44, rz: 0.03, light: 0.42, rim: 1, env: 0.9 }, { x: 0.3, y: -1.4, s: 2.0, rx: 0.07, ry: PI - 0.2, rz: 0.02, light: 0.5, rim: 1, env: 1.1 }];
  // the security section: the handset whole and held still, in the middle of what is free beside the boxes
  const boxes = Math.min(38 * 16, 0.42 * W) + Math.max(16, Math.min(36, 0.024 * W)), sx = narrow ? 0 : ((boxes + W) / 2 / W - 0.5) * 2 * HW;
  return {
    // the opening's other settings: b the handset seen through, whole, turned as in the owner's picture of it; c and d the handset aloft in a sky
    hero: heroV === 'b' ? (narrow ? { x: 0, y: 2.3, s: 0.92, rx: 0.02, ry: PI + 0.3, scan: 1 } : { x: 0, y: 3.2, s: 0.9, rx: 0.03, ry: PI + 0.34, rz: -0.02, scan: 1 }) : heroV === 'c' || heroV === 'd' ? { x: 0, y: narrow ? 0.9 : 1.2, s: narrow ? 1.0 : 1.12, rx: narrow ? 0.06 : 0.1, ry: narrow ? -0.2 : -0.24, rz: narrow ? 0.02 : 0.05, scan: heroV === 'd' ? 1 : 0, light: 1.05, rim: 1, env: 0.4 } : H[0],
    hero2: heroV === 'b' ? (narrow ? { x: 0, y: 2.5, s: 0.92, rx: 0.02, ry: PI - 0.2, scan: 1 } : { x: 0, y: 3.2, s: 0.9, rx: 0.03, ry: PI - 0.2, scan: 1 }) : heroV === 'c' || heroV === 'd' ? { x: 0, y: narrow ? 1.1 : 1.4, s: narrow ? 1.0 : 1.12, rx: narrow ? 0.1 : 0.2, ry: 0.0, rz: narrow ? 0.04 : 0.12, scan: heroV === 'd' ? 1 : 0, light: 1.05, rim: 1, env: 0.8 } : H[1],
    // with the agent: built, its face to the reader, at the right of the words (on a phone: above them)
    agent: narrow ? (narrowV === 'before' ? { x: 0, y: 3.9, s: 0.72, rx: 0.02, ry: -0.08, rz: 0 } : pstepsV === 'top' ? { x: 0, y: -1.45, s: 1.06, rx: 0.02, ry: -0.08, rz: 0 } : { x: 0, y: 1.3, s: 0.97, rx: 0.02, ry: -0.08, rz: 0 }) : agentV === 'd' ? { x: 0, y: -0.5, s: 0.8, rx: 0.02, ry: -0.2, rz: 0 } : agentV === 'a' ? { x: HW * 0.1, y: -0.3, s: 1.12, rx: 0.02, ry: -0.14, rz: 0 } : agentV === 'b' ? { x: -HW * 0.02, y: -0.3, s: 1.12, rx: 0.02, ry: -0.14, rz: 0 } : { x: 0, y: -0.3, s: 1.08, rx: 0.02, ry: -0.12, rz: 0 },
  };
}
const HOLD = { layers: [0, 3.2] };   // how long a chapter's words stay before and after its own place in the scroll

function stage() {
  const canvas = $('#stage'), phone = createPhone(canvas); onLook((L) => { phone.setMode(L); phone.pinPalette(SCANS.indexOf(L.scan) - 1); });
  registerLayouts('hero', ['c', 'd']); registerLayouts('words', ['a', 'e']); registerLayouts('game', ['maze', 'snake', 'raid', 'breaker', 'rings']);   /* (round 49: the choices the owner keeps; the others are still in the code, without a key) */ registerLayouts('steps', ['b', 'a', 'e']); registerLayouts('flow', ['run', 'guide', 'push']); registerLayouts('share', ['both', 'pills', 'head']); registerLayouts('makers', ['photo', 'name', 'both', 'none']); registerLayouts('cam', ['still', 'moves', 'roam']); registerLayouts('boxes', ['dim', 'ahead', 'plain']); registerLayouts('drive', ['time', 'scroll']); registerLayouts('talk', ['left', 'centre']); registerLayouts('security', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']); layoutKeys();
  // the page goes to a place by a movement of its own: slowly, fast, slowly (the browser's own smooth scroll was uneven here, where the section it leaves is
  // being shortened at the same moment). Where it is going is asked for again in every frame; any touch of the reader's ends it.
  const glideTo = (el) => { const y0 = scrollY, t0 = performance.now(), far = Math.abs(el.getBoundingClientRect().top), dur = Math.min(2000, Math.max(1100, far * 1.3)); let done = false; const end = () => { done = true; }; for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(ev, end, { once: true, passive: true });
    const step = (now) => { if (done) return; const u = Math.min(1, (now - t0) / dur), e = u < 0.5 ? 16 * u ** 5 : 1 - (-2 * u + 2) ** 5 / 2; scrollTo({ top: y0 + (el.getBoundingClientRect().top + scrollY - y0) * e, behavior: 'instant' }); if (u < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
  const boardEl70 = document.getElementById('board');
  const BACKQ = parseFloat(new URLSearchParams(location.search).get('skyback') ?? '-1');   // (for tuning: ?skyback=0.4 holds the sky that far back toward the opening's dark)
  let missAt = 0, wentOn = false, userAt = 0; const calmPage = matchMedia('(prefers-reduced-motion: reduce)').matches; for (const ev of ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown']) addEventListener(ev, () => { userAt = performance.now(); }, { passive: true });
  const hero = $('#hero'), secA = $('#agent'), demo = agentDemo(secA), fx = reward($('#agent .pin'), phone, demo.points), media = $('#hero-media'), air = sky(media); let secV = 'a', heroV = 'a', spin = 0, born = performance.now(), hold = 1, turns = 0, vel = 0, held = false, lastX = 0, wasFront = true, clipR = '', wordsV = 'a', skyV = 'a', idle = 9, vx = 0, vy = 0, lastY = 0, wasOver = false, ptx = 0, pty = 0, mx = 0, my = 0, dir = 1, moused = false, flips = 0, mat = 1, ax = 0, ay = 0, agentV = 'a', agentIn = 0, entryV = 'zoom', headV = 'say', boxesV = 'first', driveV = 'time', phMax = 0, liftWas = '', lead = -1, nearCap = 1, gTap = -1, flowV = 'run', groundV = 'page', camV = 'still', pills = 0, gateMin = 0, pushV = false, actWas = 0, afterV = 'veil', pushY = -1, scrollV = 0;
  // the film's grain lies over the sky and the handset alike: one small tile of noise, laid over both and moved 24 times a second
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="smear" x="-5%" y="-25%" width="110%" height="150%"><feGaussianBlur stdDeviation="0 0"/></filter></svg>'); const smear = $('#smear feGaussianBlur'); let smeared = false;
  // the lines of the drawings, less plain (a setting of the look): rough: their edges a little broken; wiggle: drawn by a slow hand; texture: as a soft pencil leaves them, with gaps
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ln-rough" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.2" xChannelSelector="R" yChannelSelector="G"/></filter>'
    + '<filter id="ln-wiggle" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.6" xChannelSelector="R" yChannelSelector="G"/></filter>'
    + '<filter id="ln-texture" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.1" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.5" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></svg>');
  const grain = document.createElement('div'); grain.className = 'hero-grain'; grain.setAttribute('aria-hidden', 'true'); canvas.after(grain);
  { const sl = $('#grain'); let g = 26; try { g = +(localStorage.getItem('violet-grain') ?? 26); } catch { /* private window */ } const put = () => { grain.style.setProperty('--g', (g / 100 * 0.8).toFixed(3)); };   /* (round 54: a fifth weaker at the same setting) */ if (sl) { sl.value = g; sl.addEventListener('input', () => { g = +sl.value; put(); try { localStorage.setItem('violet-grain', g); } catch { /* private window */ } }); } put(); }
  { const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), im = c.createImageData(n, n), d = im.data, r = () => (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
    for (let i = 0; i < d.length; i += 4) { const l = r() * 150; d[i] = 128 + l + r() * 46; d[i + 1] = 128 + l + r() * 30; d[i + 2] = 128 + l + r() * 52; d[i + 3] = 255; } c.putImageData(im, 0, 0); grain.style.setProperty('--grain-img', `url(${cv.toDataURL('image/png')})`);
    /* (round 54) it is moved by a stepped animation in the styles, 24 times a second, which the compositor runs: a timer here stopped while the page was scrolled */ }
  const panel = $('.sec-panel'); let night = null; onLook((L) => { const b = MODES.find((x) => x.id === 'black'); night = { ...L, dark: true, ground: b.v.ground, v: b.v }; });
  // the opening's four settings: a the owner's picture; b the handset seen through; c the handset aloft in a sky; d the same, seen through
  document.body.insertBefore(media, canvas);   // the opening's picture or sky lies under the stage, so the handset can stand in front of it
  const heroSet = () => { document.documentElement.dataset.hero = heroV; const photo = heroV === 'a' && media.dataset.src; media.style.setProperty('--photo', photo ? `url(${media.dataset.src})` : 'none'); media.classList.toggle('photo', !!photo); media.classList.toggle('on', !!photo || heroV === 'c' || heroV === 'd' || wordsV === 'e'); grain.classList.toggle('on', heroV === 'c' || heroV === 'd'); air.set(heroV === 'c' || heroV === 'd'); born = performance.now(); spin = 0; flips = 0; mat = 1; };
  document.fonts.ready.then(() => phone.repaint());
  let narrow = false, W = 1, H = 1, P = {};
  // the key out of the run stands in the pinned view, or (its place "under") is the last thing in the column of the steps, so it comes and goes with them
  const placeSkip = () => { const sk = $('#agent-skip'), side = $('#agent .agent-side'); if (!sk || !side) return; const inSide = skipAt === 'under' && (innerWidth > 820 || (narrowV === 'new' && pstepsV !== 'top')), to = inSide ? side : side.closest('.pin'); if (sk.parentNode !== to) to.appendChild(sk); const v = inSide ? 'side' : 'pin'; if (secA.dataset.skipin !== v) secA.dataset.skipin = v; };
  let narrowV = 'new', pstepsV = 'foot', skipV = 'key', skipAt = 'under', skipped = false, cut = 0; const lay = () => { P = poses((VH / 2) * (W / H), narrow, secV, W, heroV, agentV, narrowV, pstepsV); };
  const coarse = matchMedia('(pointer: coarse)'), tall = () => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100lvh;visibility:hidden'; document.body.append(d); const h = d.offsetHeight; d.remove(); return h; }; let sizedW = 0;
  const size = () => { const touch = coarse.matches; if (touch && innerWidth === sizedW) return; sizedW = innerWidth; W = innerWidth; H = touch ? Math.max(innerHeight, tall()) : innerHeight; narrow = W < 820; canvas.style.height = touch ? `${H}px` : ''; phone.resize(W, H); lay(); }; addEventListener('resize', size); size();
  onLook((L) => { setAccent(L.accent, L.ground); phone.osTheme(osTheme()?.studio ? null : osTheme()); setThemed(!!osTheme() && !osTheme()?.studio);   /* (round 203: Studio is drawn in its own colours, the OS's pictures as they are: no grade) */ setStudio(!!osTheme()?.studio); phone.light = L.layouts.light || 'studio'; phone.frost = L.layouts.xray === 'glass' ? 1 : 0;   /* (round 75) */ document.documentElement.dataset.narrow = L.layouts.narrow; demo.opt({ says: L.layouts.says, ptsfx: L.layouts.ptsfx }); for (const k of ['says', 'ptsfx', 'psteps', 'skip', 'skipat', 'herosub', 'pbuild', 'pboard']) if (L.layouts[k]) document.documentElement.dataset[k] = L.layouts[k]; skipV = L.layouts.skip; skipAt = L.layouts.skipat || 'under'; { const sk = $('#agent-skip span'); if (sk) sk.textContent = skipV === 'end' ? 'skip to the end' : 'skip the demo'; } if (narrowV !== L.layouts.narrow || pstepsV !== L.layouts.psteps) { narrowV = L.layouts.narrow; pstepsV = L.layouts.psteps; lay(); } placeSkip(); agentV = 'b'; secA.dataset.v = agentV;   /* settled in round 44: layout b, a plain line, entry "focus", no headline, the sky as the ground, the glass finger (their settings are gone) */ secA.dataset.steps = L.layouts.steps === 'e' ? 'b' : L.layouts.steps || 'a'; secA.dataset.timeline = L.layouts.steps === 'e' ? 'always' : 'flow'; secA.dataset.share = L.layouts.share; secA.dataset.makers = L.layouts.makers; secA.dataset.line = 'plain'; secA.dataset.finger = 'glass'; secA.dataset.clock = 'right'; entryV = 'focus'; headV = 'never'; boxesV = L.layouts.boxes; driveV = L.layouts.drive; pushV = L.layouts.flow === 'push'; flowV = pushV ? 'guide' : L.layouts.flow;   /* ("push" is laid out and staged as "guide" is; only what leads the run differs) */ groundV = 'sky'; secA.dataset.flow = flowV; camV = L.layouts.cam; secA.dataset.ground = groundV === 'sky' && (L.layouts.hero === 'c' || L.layouts.hero === 'd') ? 'sky' : 'page'; pills = 0; secA.dataset.boxes = boxesV; secA.dataset.drive = driveV; phMax = 0; demo.opt({ talk: L.layouts.talk, clear: true, game: L.layouts.game }); demo.layout(agentV); secV = L.layouts.security; heroV = L.layouts.hero; wordsV = L.layouts.words; document.documentElement.dataset.words = wordsV; document.documentElement.dataset.type = L.layouts.type; document.documentElement.dataset.lines = L.layouts.lines; if (L.layouts.sky !== skyV) { skyV = L.layouts.sky; born = performance.now(); } air.mode('abcdefghijklm_opqr'.indexOf(skyV)); air.curve(L.layouts.curve === 'on'); afterV = L.layouts.washAfter || 'veil';   /* (n, the planet's edge, is gone; its place in the list is kept so o and p keep theirs) */ air.move(L.layouts.skymove !== 'off'); document.documentElement.dataset.skytone = 'ik'.includes(skyV) ? 'light' : skyV === 'm' ? 'split' : 'dark'; /* (i and k are light grounds: what is written and drawn on them is dark) */ clipR = ''; lay(); heroSet(); });
  // the handset aloft can be turned by hand: a drag across the opening turns it, and it keeps a little of the push
  hero.addEventListener('pointerdown', (e) => { if (heroV === 'a' || e.target.closest('a, button')) return; held = true; lastX = e.clientX; lastY = e.clientY; vx = vy = 0; hero.classList.add('held'); });
  addEventListener('pointermove', (e) => { if (!held) return; const dx = (e.clientX - lastX) * 0.0085; idle = 0; lastX = e.clientX; lastY = e.clientY; spin += dx; vx = clamp(dx * 60, -2.4, 2.4) * 0.5; dir = dx > 0 ? Math.abs(dir) || 0.6 : dx < 0 ? -(Math.abs(dir) || 0.6) : dir; }, { passive: true });
  const drop = () => { held = false; hero.classList.remove('held'); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { moused = true; ptx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1); pty = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1); } if (e.pointerType === 'mouse') phone.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
  // put(el, k, v): a style is only set when it is not that already (most of what the frame sets stays the same from one frame to the next)
  const putWas = new WeakMap(), put = (el, k, v) => { let m = putWas.get(el); if (!m) putWas.set(el, m = {}); if (m[k] === v) return; m[k] = v; if (k[0] === '-') el.style.setProperty(k, v); else el.style[k] = v; };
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
  // the agent: the handset is held, built, its face to the reader; on its screen the agent's run is drawn; the pointer leans it a little
  const tapEl = $('#agent-tap'), orderEl = $('#order'); let tapWas = '';
  // What stands beside the handset comes in stages, as the run goes (ph, from the run): the headline from the stage the
  // setting "headline" names, the steps from the stage "boxes" names ("first": the first step when the agent has been called,
  // the others and the clock a moment later). What has come stays until the reader is back at the opening.
  const NEED = { start: 0, call: 1, say: 2, build: 3 }, staging = (ph) => { phMax = Math.max(phMax, ph); const d = secA.dataset, h = headV !== 'before' && headV !== 'never' && phMax >= NEED[headV] ? '1' : '0', s = '1', r = '1';   /* (boxes: "dim" one step comes at a time and the ones whose turn it is not stand back; "ahead": all are there from the start, dim, and can be pressed; "plain": one at a time, none dim) */ if (d.headOn !== h) d.headOn = h; if (d.sideOn !== s) d.sideOn = s; if (d.restOn !== r) d.restOn = r; };
  // headline "before": it is said once on the way from the opening, large at the left, and is gone before the handset stands
  const preEl = Object.assign(document.createElement('p'), { className: 'agent-pre', textContent: 'Any app you want.' }); preEl.setAttribute('aria-hidden', 'true'); document.body.append(preEl); let preWas = -1;
  const pre = (o) => { o = Math.round(o * 100) / 100; if (o === preWas) return; preWas = o; preEl.style.opacity = o; preEl.style.filter = o < 0.99 && o > 0 ? `blur(${((1 - o) * 10).toFixed(1)}px)` : ''; preEl.style.transform = `translate3d(0, ${((1 - o) * 14).toFixed(1)}px, 0)`; preEl.style.visibility = o > 0.01 ? 'visible' : 'hidden'; };
  const CAM = [{ s: 1, x: 0, y: 0, ry: 0, rx: 0 }, { s: 1.05, x: 0, y: 0, ry: 0.05, rx: 0 }, { s: 1.09, x: 0, y: 0, ry: 0.1, rx: 0.01 }, { s: 1.13, x: -0.07, y: 0, ry: 0.36, rx: 0.04 }, { s: 1.06, x: -0.02, y: 0, ry: 0.14, rx: 0 }, { s: 1.34, x: -0.02, y: -3.0, ry: 0.14, rx: 0 }, { s: 1.04, x: 0, y: 0, ry: 0.08, rx: 0 }, { s: 1.2, x: 0, y: 1.5, ry: 0.06, rx: 0 }, { s: 1.24, x: -0.01, y: -1.9, ry: 0.1, rx: 0 }, { s: 1, x: 0, y: 0, ry: 0.03, rx: 0 }], cam = { ...CAM[0] }, camVel = {},   // (the last: Home. Close on its top row; it keeps the app's angle, it does not turn)
    // "roam": nearer and from more sides, into the room at the left: the ring, the words, then close on the code as it is written (the handset high), the game straight, and Home from the other side, close on its top where the new app stands
    ROAM = [CAM[0], { s: 1.14, x: -0.1, y: 0.1, ry: 0.24, rx: 0.03 }, { s: 1.2, x: -0.13, y: 0.3, ry: 0.18, rx: 0.02 }, { s: 1.36, x: -0.18, y: 1.5, ry: 0.46, rx: 0.06 }, { s: 1.1, x: -0.05, y: 0, ry: 0.12, rx: 0 }, { s: 1.4, x: -0.05, y: -3.2, ry: 0.12, rx: 0 }, { s: 1.06, x: -0.03, y: 0, ry: -0.1, rx: 0 }, { s: 1.26, x: -0.02, y: 1.7, ry: -0.06, rx: -0.02 }, { s: 1.3, x: -0.04, y: -2.0, ry: 0.14, rx: 0.02 }, { s: 1, x: 0, y: 0, ry: 0.03, rx: 0 }];
  // keep(p, done, most): while the run is not done and the reader is at the section's end, the section is made as much longer
  // as they scroll (most: how many screens at the most), so what is pinned stays and nothing below comes up
  // (only a hand's scrolling is taken up: a jump (a link to another part of the page, a key, the scroll bar) goes where it was sent)
  let extra = 0, keptY = scrollY, ranOnce = false, freeUntil = 0, handAt = -1e9; addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a[href^="#"]')) freeUntil = performance.now() + 3500; }, true);
  for (const ev of ['wheel', 'touchmove']) addEventListener(ev, () => { handAt = performance.now(); }, { passive: true });   // a hand is scrolling (a scroll the page makes itself, smooth or not, sends neither)
  // (there is no limit to it any more: with one, a fast hand got past the run. What the section grew by is taken away again once the
  // reader is well past it, with the page set back by the same amount in the same frame, so nothing is seen to move.)
  const keep = (p, done) => { const dy = scrollY - keptY; keptY = scrollY; if (done || p < 0.95 || dy <= 0 || dy > innerHeight * 0.6 || performance.now() < freeUntil || performance.now() - handAt > 1400) return; extra += dy; secA.style.setProperty('--extra', `${extra.toFixed(0)}px`); };
  let scrolledAt = 0; addEventListener('scroll', () => { scrolledAt = performance.now(); }, { passive: true });   // (only while the page is at rest: a scroll still on its way keeps the place it was sent to, and would run on by what was taken away)
  const unkeep = () => { if (extra <= 0 || performance.now() - scrolledAt < 600) return; const b = secA.getBoundingClientRect(); if (b.bottom > -innerHeight * 0.5) return; const mark = secA.nextElementSibling, y0 = mark ? mark.getBoundingClientRect().top : 0; extra = 0; secA.style.removeProperty('--extra'); const y1 = mark ? mark.getBoundingClientRect().top : 0; if (Math.abs(y1 - y0) > 1) { scrollBy(0, y1 - y0); keptY = scrollY; } };
  demo.onStep = (i) => { gateMin = Math.max(gateMin, Math.min(4, i + 1)); };
  // the way out (round 58). key: the key is a link to the next section, so the page goes there because the reader said so; the run is not held any more.
  // end: the key takes the run to its last moments; the page stays where it is and is free once those have passed.
  addEventListener('resize', placeSkip);
  { const sk = $('#agent-skip'); if (sk) sk.addEventListener('click', (e) => { if (skipV === 'end') { e.preventDefault(); demo.end(); } else { skipped = true; ranOnce = true; } }); }
  // the frozen stretch (the audit of 5 Dec): the section is six screens tall, the run goes by the clock, so a reader who watched it to its end still had
  // about five screens to scroll in which nothing moved. When the run has ended the section is cut to a third of a screen below where the reader is. What
  // is pinned holds its place (the section's top does not move); only what comes after is nearer. It is whole again when the reader is back at the opening.
  const trim = () => { if (cut || !ranOnce || skipped) return; const b = secA.getBoundingClientRect(); if (b.top > 0 || b.bottom < innerHeight) return; const left = b.bottom - innerHeight * 1.34; if (left > 60) { cut = left; secA.style.setProperty('--cut', `${cut.toFixed(0)}px`); } else cut = 0.001; };   // a step's plate was pressed: its part is open, wherever the reader's scroll is
  const tapSet = (z) => { if (!tapEl) return; const k = phone.project(PW / 2 + 0.06, 1.25, 0), css = z.hint || z.r1 < 1 || z.r2 < 1 ? `translate3d(${k.x.toFixed(1)}px, ${k.y.toFixed(1)}px, 0)` : ''; if (css !== tapWas) { tapWas = css; tapEl.style.transform = css; tapEl.style.visibility = css ? 'visible' : 'hidden'; } put(tapEl, '--r1', z.r1.toFixed(3)); put(tapEl, '--r2', z.r2.toFixed(3)); put(tapEl, '--dip', z.press.toFixed(3)); put(tapEl, '--hint', String(z.hint)); put(tapEl, '--finger', z.finger.toFixed(3)); };
  { const ol = $('#agent-steps', secA), tm = $('#agent-time', secA); let upWas = null;
    const sized = new WeakSet(), ro = new ResizeObserver(() => follow());   // (a step's plate grows and shrinks as its turn comes and goes: the measure is taken again whenever one changes its size)
    const follow = () => { if (!ol || !tm) return; let up = 0; for (const li of ol.children) if (!sized.has(li)) { sized.add(li); ro.observe(li); } if (secA.dataset.timeline === 'always') { let low = 0; for (const li of ol.children) if (getComputedStyle(li).pointerEvents !== 'none') low = Math.max(low, li.offsetTop + li.offsetHeight); up = low > 0 ? Math.max(0, ol.offsetHeight - low) : 0; } const v = `${-Math.round(up)}px`; if (v !== upWas) { upWas = v; tm.style.setProperty('--up', v); } };
    new MutationObserver(follow).observe(secA, { attributes: true, subtree: true, childList: true, attributeFilter: ['class', 'data-pills', 'data-rest-on', 'data-side-on', 'data-timeline', 'data-steps', 'data-boxes', 'data-flow'] }); addEventListener('resize', follow); document.fonts.ready.then(follow); follow(); }
  acts[1].onTick = (q, T, dt, now) => { if (q < 0) return; const S = poseOf('agent'), w = demo.view(), z = demo.stage(); for (const k of KEYS) T[k] = S[k]; T.scan = w.scan; T.face = w.face;
    // for the two presses the stage comes near the side key: the handset larger, turned so its right edge shows, the key in the middle of the view
    // (how large, and where the key comes to stand, is chosen so that the handset does not lie over the words beside it)
    if (z.near > 0.001 && (narrow || agentV !== 'd')) { const HWn = (VH / 2) * (W / H), zs = lerp(S.s, narrow ? (narrowV === 'before' ? 1.9 : 1.55) : agentV === 'a' ? 2.0 : agentV === 'd' ? 2.2 : 1.7, z.zoom), keyX = narrow ? 3.0 : agentV === 'a' ? HWn * 0.3 : 4, n = Math.min(z.near, nearCap); T.s = lerp(S.s, zs, n); T.ry = lerp(S.ry, -0.62, n); T.x = lerp(S.x, keyX - 3.05 * zs, n); T.y = lerp(S.y, (narrow ? 2.6 : agentV === 'd' ? 1.0 : 0) - 1.25 * zs, n); }
    if (T !== phone.target) return; const k = 1 - Math.exp(-dt / 0.2); ax += ((moused ? ptx : 0) - ax) * k; ay += ((moused ? pty : 0) - ay) * k; T.ry += ax * 0.14; T.rx += ay * 0.07;
    // it is alive: it sways a very little all the time. And the view goes with what is shown (flow "guide", or the setting "camera":
    // moves): a little nearer for the ring and the words, turned the other way and set to the left while it builds, straight for the app
    { const tt = now / 1000; T.ry += 0.03 * Math.sin(tt * 0.62); T.rx += 0.012 * Math.sin(tt * 0.47 + 1.3); T.y += 0.05 * Math.sin(tt * 0.8 + 0.4);
      const want = (flowV === 'guide' || camV === 'moves') && z.near < 0.5 ? (camV === 'roam' ? ROAM : CAM)[z.sc] || CAM[0] : CAM[0], om = 3.4; for (const n in cam) { camVel[n] = (camVel[n] || 0) + (om * om * (want[n] - cam[n]) - 2 * om * (camVel[n] || 0)) * dt; cam[n] += camVel[n] * dt; }   /* (a spring without bounce, about a second and a half from rest to rest) */
      { const near = narrow && narrowV !== 'before';   /* (the new phone layout: the handset fills the window already, so the view goes in less and hardly up or down) */ T.s *= near ? 1 + (cam.s - 1) * 0.4 : cam.s; T.x += cam.x * (narrow ? 0 : (VH / 2) * (W / H)); T.y += cam.y * (near ? 0.16 : narrow ? 0.4 : 1); } T.ry += cam.ry; T.rx += cam.rx; }
    // it comes seen through and is the built phone only once it stands in its place; the run begins when it is
    agentIn += dt; if (!w.scan) { const land = smooth(agentIn / 0.4); T.scan = 0.3 * (1 - land); T.face = 1; }
    // entry "focus": it stays seen through, its side key lit, until that key is pressed: the first press wakes it
    { const focus = (entryV === 'focus' || flowV === 'guide') && !w.scan && z.wake < 0.995; if (focus) { T.scan = Math.max(T.scan, 1 - z.wake); T.face = Math.max(lerp(0.3, 1, z.wake), z.lit || 0); } phone.keyTint = focus ? 1 - z.wake : 0; phone.soft = focus ? (1 - z.wake) * (secA.dataset.ground === 'sky' ? 0.35 : 1) : 0; phone.solid = focus ? z.lit || 0 : 0; phone.pale = 1; }
    // the words beside it can wait until the agent has been called (a setting); once they are there they stay
    if (z.act !== actWas) { actWas = z.act; pills = 0; }
    if (flowV === 'guide') {
      // Flow "guide": led by the scroll all the way. The reader's scroll opens one part after the other (gate 0 the side view
      // and the first step; 1 the two presses, the agent opening, its ring alone; 2 you speak; 3 it builds; 4 the app, Home);
      // each part then plays by the clock, smoothly. Two things keep it whole: when the reader is a part ahead of the run, the
      // clock goes faster until it is with them again; and the section cannot be left with the run unfinished: at its end it
      // grows under the reader's scroll (the view stays as it is) until the last part has been seen.
      const b = secA.getBoundingClientRect(), p = clamp(-b.top / Math.max(1, b.height - innerHeight)), M = demo.marks(), gate = Math.max(gateMin, p < 0.1 ? 0 : p < 0.27 ? 1 : p < 0.46 ? 2 : p < 0.78 ? 3 : 4);
      if (pushV) {
        // Flow "push": the run always plays, by the clock, from the moment the handset stands. The reader's scroll does not hold
        // it or open it part by part: it only hurries it. Where they are in the section stands for a moment of the run; as far as
        // they are ahead of it, it goes faster (softly, up to two and a half times), and at its own pace again once it is with them.
        // The steps come as the run reaches them. The first time through the section cannot be left before the end; then it plays on.
        const K = [[0, 0], [0.06, M.far], [0.14, M.g1], [0.25, M.g2], [0.42, M.g3], [0.52, M.home], [0.6, M.menu], [0.72, M.typed], [0.8, M.mine], [0.86, M.others], [1, M.end]]; let want = M.end; for (let i = 1; i < K.length; i++) if (p <= K[i][0]) { want = lerp(K[i - 1][1], K[i][1], (p - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); break; }
        if (z.t >= M.end - 0.06 || still) ranOnce = true; { const inst = pushY < 0 || performance.now() - handAt > 260 ? 0 : Math.max(0, scrollY - pushY) / Math.max(0.004, dt); pushY = scrollY; scrollV += (Math.min(inst, innerHeight * 6) - scrollV) * (1 - Math.exp(-dt / 0.14)); }
        demo.seek(null); demo.hold(M.end); demo.pace(ranOnce || z.t < M.far + 0.35 ? 1 : 1 + clamp(scrollV / (innerHeight * 1.6)) * 2.6);   // (as fast as the hand is scrolling now, up to three and a half times; at rest it goes at its own pace)   // (up to four times as fast: the owner: "you don't have to be a maniac to scroll through this")
        pills = Math.max(pills, z.act ? z.pills : z.t >= M.g3 - 0.05 ? 4 : z.t >= M.g2 - 0.05 ? 3 : z.t >= M.g1 - 0.05 ? 2 : 1); nearCap = 1; keep(p, ranOnce);
        // the way out "push": at the section's end the reader's scrolling fills a line (three screens of it), and then the run lets go
        if (skipV === 'push' && !ranOnce && p >= 0.95) { const f = clamp(extra / (innerHeight * 3)); put(secA, '--skip', f.toFixed(3)); if (secA.dataset.pushing !== '1') secA.dataset.pushing = '1'; if (f >= 1) ranOnce = true; } else if (secA.dataset.pushing === '1') secA.dataset.pushing = '0';
        trim(); { const on = ranOnce || z.t < M.far + 0.4 ? '0' : '1'; if (secA.dataset.skipon !== on) secA.dataset.skipon = on; }
      } else {
      const part = z.t < M.g0 - 0.01 ? 0 : z.t < M.g1 - 0.01 ? 1 : z.t < M.g2 - 0.01 ? 2 : z.t < M.g3 - 0.01 ? 3 : 4, done = z.t >= M.end - 0.06;
      demo.seek(null); demo.hold([M.g0, M.g1, M.g2, M.g3, M.end][gate]); demo.pace(gate > part && z.t >= M.far + 0.35 ? 1.5 : 1);   // a reader ahead of the run: it goes half as fast again, no more: it is there to be watched
      pills = Math.max(pills, z.act ? z.pills : gate >= 4 && z.t >= M.g3 - 0.05 ? 4 : gate >= 3 && z.t >= M.g2 - 0.05 ? 3 : gate >= 2 && z.t >= M.g1 - 0.05 ? 2 : 1); nearCap = 1; keep(p, done); }
      const d = secA.dataset; if (d.pills !== String(pills)) d.pills = pills; if (d.headOn !== '0') d.headOn = '0'; if (d.sideOn !== '1') d.sideOn = '1'; if (d.restOn !== '1') d.restOn = '1';
    } else { staging(z.ph); demo.hold(demo.marks().end); demo.pace(1); if (nearCap < 1 && z.near < 0.02) nearCap = 1;
      // flow "run" plays by itself; the reader is kept in the section (it grows under their scroll, up to two and a half screens) until it has been seen once to its end
      if (z.t >= demo.marks().end - 0.06) ranOnce = true; if (z.act) { pills = Math.max(pills, z.pills); const d = secA.dataset; if (d.pills !== String(pills)) d.pills = pills; } else if (secA.dataset.pills !== '4') secA.dataset.pills = '4'; if (driveV !== 'scroll') { const b = secA.getBoundingClientRect(); keep(clamp(-b.top / Math.max(1, b.height - innerHeight)), ranOnce); } }
    // drive "scroll": the section is tall and the reader's scroll leads the run through its parts; "time": the clock does
    if (flowV === 'guide') { /* led above */ } else if (driveV === 'scroll') { const b = secA.getBoundingClientRect(), p = clamp(-b.top / Math.max(1, b.height - innerHeight)), M = demo.marks(), K = [[0, 0], [0.12, M.far], [0.3, M.send], [0.62, M.app], [0.86, M.close], [1, M.end]]; let tt = M.end; for (let i = 1; i < K.length; i++) if (p <= K[i][0]) { tt = lerp(K[i - 1][1], K[i][1], (p - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); break; } demo.seek(tt); } else demo.seek(null);
    demo.tick(dt, lead >= 0 || agentIn > 0.3); phone.onScreen = demo.draw; phone.redrawScreen(); phone.sel = w.sel; phone.glare = 0.1; phone.rawScreen(true); phone.press(z.press);
    // where the key is on the page: the two rings of the two presses are set there
    // round 68 (the owner: "it should automatically scroll to the next section after that, for like after 4 seconds … if the user doesn't scroll themselves").
    // Four seconds after Missions was pressed in the Store the page goes on to the missions, once, and only if the reader has not touched the page since.
    // It is the one place where the page moves without the reader.
    { const at = demo.marks().miss; if (z.t < at - 1) missAt = 0; else if (!missAt && z.t >= at) missAt = performance.now();
      if (missAt && !wentOn && z.t >= demo.marks().mpick + 0.9 && userAt < missAt && !calmPage) { const b = secA.getBoundingClientRect(), to = document.documentElement.dataset.web === 'kit' ? document.getElementById('k-missions') : ['grid', 'dark', 'truffle'].includes(document.documentElement.dataset.web) ? document.getElementById('v-missions') : ['mix', 'pocket'].includes(document.documentElement.dataset.web) ? document.getElementById('t-missions') : document.getElementById('build'); wentOn = true;   /* (in an identity of round 80 the missions are a part of their own) */ if (to && b.top <= 0 && b.bottom >= innerHeight) { ranOnce = true; trim(); requestAnimationFrame(() => glideTo(to)); } } }
    fx(z.t); tapSet(z); };

  // the words of an act's chapters: in place while their chapter is read, drifting up and out between
  const words = (A, q) => A.chs.forEach((el, j) => { const d0 = q - j, [hb, ha] = HOLD[A.names[j]] || [0, 0], d = d0 < 0 ? Math.min(0, d0 + hb) : Math.max(0, d0 - ha), o = 1 - smooth((Math.abs(d) - 0.2) / 0.22), mid = !narrow && el.dataset.side;
    put(el, 'opacity', o.toFixed(3)); put(el, 'visibility', o < 0.01 ? 'hidden' : 'visible'); put(el, 'transform', `translate3d(0, calc(${mid ? '-50%' : '0px'} + ${(-d * 70 - (A === acts[0] ? Math.min(scrollY, innerHeight) * 0.42 : 0)).toFixed(1)}px), 0)`); });

  // the large word behind the handset has a hole of the handset's own outline (as it stood a frame ago): seen through or not, the word is never read through it
  const wordEl = $('.hero-word'), OUT = (() => { const pts = [], w = PW / 2 - 0.06, h = PH / 2 - 0.06, r = 1.0; for (const [cx, cy, a0] of [[w - r, h - r, 0], [-(w - r), h - r, 90], [-(w - r), -(h - r), 180], [w - r, -(h - r), 270]]) for (let k = 0; k <= 5; k++) { const a = ((a0 + k * 18) * PI) / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return pts; })(); let holeWas = '';
  const hole = () => { let v = ''; if (wordsV === 'e' && heroV !== 'a' && live && phone.state.a > 0.03 && hero.getBoundingClientRect().bottom > 0) { const b = wordEl.getBoundingClientRect(), p = OUT.map(([x, y]) => { const q = phone.project(x, y, 0); return `${(q.x - b.left).toFixed(1)}px ${(q.y - b.top).toFixed(1)}px`; }); v = `polygon(evenodd, -20% -20%, 120% -20%, 120% 120%, -20% 120%, -20% -20%, ${p.join(', ')}, ${p[0]}, -20% -20%)`; } if (v !== holeWas) { holeWas = v; wordEl.style.clipPath = v; } };

  function tick(now) {
    requestAnimationFrame(tick); hole();
    { const st = secA.getBoundingClientRect().top, here = st < 2 ? '1' : st > innerHeight * 0.3 ? '0' : secA.dataset.here || '0'; if (secA.dataset.here !== here) secA.dataset.here = here; }
    const dt = Math.min(0.05, (now - last) / 1000), T = phone.target; last = now;
    { const hb0 = hero.getBoundingClientRect().bottom, skyOn = secA.dataset.ground === 'sky', hb = skyOn ? secA.getBoundingClientRect().bottom : hb0, gone = clamp((innerHeight - hb) / innerHeight), gone0 = clamp((innerHeight - hb0) / innerHeight); const wash = document.documentElement.dataset.wash === 'sky' && (heroV === 'c' || heroV === 'd'); put(media, 'visibility', wash || hb > 0 ? 'visible' : 'hidden');
      // a camera on a long lens, held by hand: the whole picture trembles a little, most while it follows the throw; and what moves fast through the open shutter is smeared along its way
      const aloft = (heroV === 'c' || heroV === 'd') && !still && !narrow && hb > 0, t = (now - born) / 1000, amp = 0;   // the camera's tremble is taken out (the owner did not like it); the rest stays in case it is wanted again, weaker
      const sx = amp * (0.5 * Math.sin(t * 5.3) + 0.3 * Math.sin(t * 8.9 + 1.3) + 0.2 * Math.sin(t * 14.1 + 2.2)), sy = amp * (0.5 * Math.sin(t * 4.7 + 0.6) + 0.3 * Math.sin(t * 9.7 + 2.1) + 0.2 * Math.sin(t * 13.3 + 0.4)), sr = amp * 0.016 * Math.sin(t * 3.1 + 1.7);
      const mtr = wash ? '' : `translate3d(0, ${Math.min(0, hb - innerHeight).toFixed(1)}px, 0)`; put(media, 'transform', mtr); put(air.el, 'transform', amp > 0.02 ? `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) rotate(${sr.toFixed(3)}deg) scale(1.04)` : '');
      // where the agent's section ends the handset is let go: it stays where it is in that section and goes up with it, like the rest of the page (it used to stay in the window and fade out over the next section)
      { const lift = Math.min(0, secA.getBoundingClientRect().bottom - innerHeight), css = lift < -0.5 ? `translate3d(0, ${lift.toFixed(1)}px, 0)` : ''; if (css !== liftWas) { liftWas = css; canvas.style.transform = css;
        /* its lower edge is the section's lower edge now: it ends softly there, as the sky does (the soft part grows from nothing, so nothing changes at the moment it is let go) */
        const m = css ? `linear-gradient(to bottom, #000 calc(100% - ${Math.min(-lift, innerHeight * 0.24).toFixed(0)}px), transparent 100%)` : ''; canvas.style.webkitMaskImage = m; canvas.style.maskImage = m; } }
      { const blur = aloft ? (skyV === 'c' || skyV === 'd' ? 5 : 21) * Math.exp(-t * 1.25) * (innerHeight / VH) / 48 / 2.2 : 0, on = blur > 0.35; if (on) smear.setAttribute('stdDeviation', `0 ${blur.toFixed(2)}`); if (on !== smeared) { smeared = on; canvas.style.filter = on ? 'url(#smear)' : ''; } }
      // as the opening leaves, its lower edge melts into the page; the picture of the hand drifts a little slower than the page; the scanner's picture is the light one while the sky is behind it
      put(media, '--fade', smooth(gone / 0.22).toFixed(3)); put(hero, '--fade', smooth(gone0 / 0.16).toFixed(3)); put(media, '--wy', `${(-Math.min(scrollY, innerHeight) * 0.22 + (skyOn ? Math.min(0, hb0 - innerHeight) : 0)).toFixed(1)}px`); put(grain, 'transform', mtr); put(grain, 'visibility', wash || hb > 0 ? 'visible' : 'hidden');
      if (wash && afterV !== 'veil') { const ob = orderEl ? orderEl.getBoundingClientRect() : null, here = ob ? clamp((innerHeight * 1.9 - ob.top) / (innerHeight * 0.9)) * clamp(ob.bottom / (innerHeight * 0.6)) : 0, f = smooth(gone / 0.7), near = ob ? clamp((innerHeight * 0.9 - ob.top) / (innerHeight * 0.7)) * clamp(ob.bottom / (innerHeight * 0.6)) : 0, bd = boardEl70 ? boardEl70.getBoundingClientRect() : null, come = bd ? clamp((innerHeight * 1.6 - bd.top) / (innerHeight * 0.9)) * clamp(ob ? ob.bottom / (innerHeight * 0.6) : 1) : here, back = BACKQ >= 0 ? BACKQ : afterV === 'return' ? 0.45 * smooth(come) + 0.05 * smooth(near) : smooth(here);   /* ("return", measured on the owner's screenshot of 6 Dec: by the time the leaderboard's heading comes into the window the sky is 0.45 of the way back to the opening's dark, and it stays there; at the order 0.5: no further) */ air.after(afterV === 'flat' ? f : f * (1 - back), afterV === 'flip' ? smooth(here) * f : 0); } else air.after(0, 0); put(media, '--par', `${(clamp(scrollY / innerHeight, 0, 2) * 46).toFixed(1)}px`); air.scroll(scrollY / innerHeight); phone.lightAt = 0.5 - 0.5 * Math.cos(Math.min(scrollY / innerHeight, 9) * 1.3);   /* (round 75, light "sweep": the pool of light goes down the handset and up again as the page is scrolled) */ phone.sky((heroV === 'c' || heroV === 'd') && !'ik'.includes(skyV) ? 1 - smooth((gone - 0.3) / 0.4) : 0, night); }
    // which act is on the page, and how far through it the scroll is
    const staged = true; let A = null, r = null; for (const a of acts) { if (a === acts[1] && !staged) continue; const b = a.el.getBoundingClientRect(); if (b.height > 0 && b.top < innerHeight && b.bottom > 0) { A = a; r = b; break; } }
    // from the opening to the agent the handset is handed on: it leaves its place in the opening and comes to rest in its place there
    { const sr = secA.getBoundingClientRect(), hb = hero.getBoundingClientRect().bottom;
      if (staged && sr.height > 0 && hb < innerHeight && sr.top > 0) { const g = smooth(1 - sr.top / (innerHeight + sr.top - hb)), Ha = { ...BASE }, Sa = { ...BASE }; hold = 1 - g;
        if (!live) { live = true; canvas.style.visibility = 'visible'; }
        acts[0].onTick(1, Ha, dt, now); acts[1].onTick(0, Sa, dt, now);
        // on the way in, whole turns are taken out of the count (and out of where the handset is), so it never has a turn too many to undo
        if (!wasOver) { wasOver = true; const k = Math.round((Ha.ry - Sa.ry) / (2 * PI)); if (k) { spin -= k * 2 * PI; Ha.ry -= k * 2 * PI; phone.state.ry -= k * 2 * PI; } }
        phone.orientAmt = 0;
        // on the way it is the scanner's picture; as it comes to rest it is the built phone again, and its screen is on
        // entry "focus": the run does not wait for the section to arrive. As soon as the marked key is seen (halfway down) the
        // clock leads: the key is pressed twice in that view, the page is brought the rest of the way by itself, and the
        // handset goes to its place by the clock, not by the scroll
        if (entryV === 'focus' && flowV !== 'guide' && driveV !== 'scroll' && lead < 0 && phMax === 0 && g > 0.5 && !demo.view().scan) { lead = 0; demo.restart(); }   // (the page is never moved for the reader: that, and the handset rushing to its place, read as everything suddenly speeding up)
        // After the two presses the handset's way back (turning to the reader, drawing away from the key, coming to its place) is
        // the reader's again: it follows the scroll from where the key was pressed (gTap) to where the section stands. And the
        // run waits, the agent open and listening, until the handset is there: nothing is said while it is still travelling.
        if (lead >= 0) { lead += dt; if (gTap < 0 && demo.stage().tapped) gTap = g; nearCap = gTap < 0 ? 1 : 1 - smooth((g - gTap) / Math.max(0.06, 0.985 - gTap)); demo.hold(demo.marks().hold); } const gg = g;   // after the two presses the handset goes on to its place by itself, slowly; the scroll can always take it there sooner
        { const w = demo.view(); mix(T, Ha, Sa, gg); T.scan = lerp(Ha.scan, 1, smooth(g / 0.22)) * (w.scan ? 1 : 1 - 0.7 * smooth((g - 0.5) / 0.5)); T.face = smooth((g - 0.45) / 0.3) * (w.scan ? w.face : 1); T.a = heroV === 'a' && media.dataset.src ? g : 1; phone.glare = lerp(1, 0.1, g); agentIn = 0; phone.pale = smooth(g / 0.45);
          // entry "focus": seen through all the way; it has turned its key to the reader well before it arrives, and the key is lit
          const zz = demo.stage(); if ((entryV === 'focus' || flowV === 'guide') && !w.scan && zz.wake < 0.995) { T.scan = lerp(Ha.scan, 1, smooth(g / 0.22)); T.face = smooth((g - 0.45) / 0.3) * 0.3; T.ry = lerp(Ha.ry, Sa.ry, flowV === 'guide' ? smooth(g / 0.52) : smooth(g / 0.6)); phone.keyTint = smooth((g - 0.2) / 0.35) * (1 - zz.wake); phone.soft = smooth(g / 0.5) * (1 - zz.wake) * (secA.dataset.ground === 'sky' ? 0.35 : 1); } else { phone.keyTint = 0; phone.soft = 0; }
          if (lead >= 0 && !w.scan) { T.scan = 1 - zz.wake; T.face = Math.max(lerp(0.3, 1, zz.wake), zz.lit || 0); T.ry = Sa.ry + (Ha.ry - Sa.ry) * (1 - smooth(g / 0.6)); phone.keyTint = 1 - zz.wake; phone.soft = 1 - zz.wake; }
          if (flowV === 'guide') { const d = secA.dataset; if (g > 0.7) pills = Math.max(pills, 1); if (d.pills !== String(pills)) d.pills = pills; if (d.headOn !== '0') d.headOn = '0'; if (d.sideOn !== '1') d.sideOn = '1'; } else staging(lead >= 0 ? zz.ph : 0); pre(headV === 'before' && lead < 0 ? smooth((g - 0.16) / 0.22) * (1 - smooth((g - 0.62) / 0.22)) : 0); }
        if (lead >= 0) { const zz = demo.stage(); demo.tick(dt, true); phone.onScreen = demo.draw; phone.redrawScreen(); phone.rawScreen(true); phone.press(zz.press); fx(zz.t); tapSet(zz); }
        else { phone.press(0); if (tapEl && tapWas) { tapWas = ''; tapEl.style.visibility = 'hidden'; } if (g > 0.4) { demo.tick(0, false); phone.onScreen = demo.draw; phone.redrawScreen(); phone.rawScreen(true); } else { phone.onScreen = null; phone.rawScreen(false); } }
        if (first) { first = false; phone.snap(); phone.skipIntro(); } phone.frame(dt); words(acts[0], 1); words(acts[1], 0); return; }
      hold = 1; wasOver = false; pre(0); }
    phone.orientAmt = 0;
    if (!A) { unkeep(); phone.keyTint = 0; phone.soft = 0; if (tapEl && tapWas) { tapWas = ''; tapEl.style.visibility = 'hidden'; } if (live) { T.a = 0; phone.frame(dt); if (phone.state.a < 0.01) { live = false; canvas.style.visibility = 'hidden'; } } return; }
    if (!live) { live = true; canvas.style.visibility = 'visible'; }
    const N = A.N, q = N > 1 ? clamp(-r.top / (r.height - innerHeight)) * (N - 1) : 0;
    // the stage comes and goes with the act: up as its view arrives, out as it leaves
    T.a = smooth(1 - r.top / (innerHeight * 0.7)) * (A === acts[1] ? 1 : 1 - smooth((innerHeight - r.bottom) / (innerHeight * 0.5)));
    if (A === acts[0]) { phone.onScreen = null; phone.glare = 1; phone.rawScreen(false); phone.press(0); agentIn = 0; phone.keyTint = 0; phone.soft = 0; phone.solid = 0; phone.melt = 0; phone.pale = 0; phMax = 0; lead = -1; ranOnce = false; skipped = false; wentOn = false; missAt = 0; if (cut) { cut = 0; secA.style.removeProperty('--cut'); } if (secA.dataset.skipon === '1') secA.dataset.skipon = '0'; if (extra) { extra = 0; secA.style.removeProperty('--extra'); } nearCap = 1; gTap = -1; pills = 0; gateMin = 0; demo.hold(null); demo.restart(); } if (A !== acts[1] && tapEl && tapWas) { tapWas = ''; tapEl.style.visibility = 'hidden'; }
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
document.getElementById('v2').before(violetOS);
const openingHash = location.hash;
mountSections({ views, phone }).then(sectionSettings).then(async () => {
  if (openingHash !== '#about' && openingHash !== '#violet-os') return;
  // Section controls move into the settings menu after the modules mount.
  await new Promise(requestAnimationFrame);
  await document.fonts.ready;
  if (location.hash === openingHash) document.getElementById(openingHash.slice(1))?.scrollIntoView({ behavior: 'instant' });
});
mountV2(document.getElementById('v2')); mountV3(document.getElementById('v3')); mountV4(document.getElementById('v2'));
// the bar: clear over the opening, on a little of the ground's colour over everything after it, and in the tones of the part under it
{ const bar = $('.bar'), tone = $('.tone'), st = $('#hero'), ag = $('#agent'); let was = ''; const set = () => { const r = tone ? tone.getBoundingClientRect() : { top: 9e9, bottom: 9e9 }, sb = ag && ag.dataset.ground === 'sky' ? ag.getBoundingClientRect().bottom : st.getBoundingClientRect().bottom,   /* (the sky goes on behind the agent's section: the bar stays as it is over the opening until that section has passed) */
  k = `${sb < 60 ? 1 : 0}${r.top < 30 && r.bottom > 30 ? 'grey' : sb >= 60 ? `hero-${st.dataset.v || 'a'}` : ''}`; if (k === was) return; was = k; bar.classList.toggle('over', k[0] === '1'); bar.dataset.tone = k.slice(1); }; addEventListener('scroll', set, { passive: true }); set(); }
// the laser editor is a page of its own, shown here in a frame: it is only loaded when it comes near
{ const f = $('#laser iframe'); if (f) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { f.src = f.dataset.src; io.disconnect(); } }, { rootMargin: '600px' }).observe(f); }
// a back made in the editor comes with you: onto the handset
try { const kept = localStorage.getItem('violet-back'); if (kept) { const im = new Image(); im.onload = () => { const i = phone.addDesign(im); phone.setDesign(i, { user: true }); }; im.src = kept; } } catch { /* nothing kept */ }
