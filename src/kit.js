// Small things every part of the page uses.
import DOTS from './dots.json';
import { onLook } from './look.js';
import { iconStyle, drawRows, frame as frameOf, moves } from './pixels.js';

export const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const css = (n, el = document.documentElement) => getComputedStyle(el).getPropertyValue(n).trim();
export const REPO = 'https://github.com/Immortal-Protocols/VioletOS';
export const OUT = 'cubic-bezier(0.2, 0, 0, 1)';

// one loop for everything that moves: fn(t seconds, dt seconds). Returns a function that stops it.
// Callbacks may return 'sleep' (0Hz until wake()) or 'slow' (~10Hz timer instead of 60Hz rAF).
const loops = new Set(); let last = performance.now(), T = 0, rafId = 0, slowTimer = 0, sleeping = true, inTick = false, wakeReq = false;
// (round 189, the owner: "on the phone it is kind of unsmooth right now") on a phone everything that moves is drawn 60 times a second, not 120:
// a phone's 120 Hz screen gave the page half the time for each frame and it missed many; a steady 60 reads smoother. ?hz=120 lets it run free
const HZ = (() => { try { const v = new URLSearchParams(location.search).get('hz'); return v === '120' ? 0 : v === '60' ? 60 : innerWidth < 821 ? 60 : 0; } catch { return 0; } })();
function tick(now) {
  rafId = 0;
  if (slowTimer) { clearTimeout(slowTimer); slowTimer = 0; }
  if (!loops.size) { sleeping = true; return; }
  if (HZ && now - last < 1000 / HZ - 3) { rafId = requestAnimationFrame(tick); return; }
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; T += dt;
  inTick = true; wakeReq = false;
  let anyActive = false, anySlow = false;
  for (const fn of loops) {
    const r = fn(T, dt);
    if (r === 'slow') anySlow = true;
    else if (r !== 'sleep') anyActive = true;
  }
  inTick = false;
  if (!loops.size) { sleeping = true; return; }
  if (anyActive || wakeReq) {
    sleeping = false;
    if (!rafId) rafId = requestAnimationFrame(tick);
  } else if (anySlow) {
    sleeping = false;
    if (!slowTimer && !rafId) slowTimer = setTimeout(() => { slowTimer = 0; if (!rafId && loops.size) rafId = requestAnimationFrame(tick); }, 85);
  } else {
    sleeping = true;
  }
}
export function wake() {
  if (inTick) { wakeReq = true; return; }
  if (slowTimer) { clearTimeout(slowTimer); slowTimer = 0; }
  if (sleeping) { sleeping = false; last = performance.now(); }
  if (!rafId && loops.size) rafId = requestAnimationFrame(tick);
}
export function frame(fn) { loops.add(fn); wake(); return () => { loops.delete(fn); }; }

// is it on screen: seen(el) → () => true | false
export function seen(el, margin = '80px') { let on = false; new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { rootMargin: margin }).observe(el); return () => on; }

// a canvas kept at the size it is shown, in device pixels: returns { w, h, d, changed }
export function fit(cv, max = 2) { const d = Math.min(devicePixelRatio || 1, max), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d), changed = cv.width !== w || cv.height !== h; if (changed && w && h) { cv.width = w; cv.height = h; } return { w, h, d, changed }; }

// how far the scroll is through a tall section whose view is pinned (position: sticky; height: 100vh): 0 at its start, 1 at its end
export function progress(el) { const r = el.getBoundingClientRect(), room = r.height - innerHeight; return room > 0 ? clamp(-r.top / room) : clamp(1 - r.bottom / (innerHeight + r.height)); }

// things that arrive as they are scrolled to: give them the class "rise" (and --d for a delay), then call rise(root)
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
export function rise(root = document) { $$('.rise:not(.in)', root).forEach((el) => io.observe(el)); }

// The system's own dot pictures (from the phone's design system), playing as they do on Home.
// names: music calculator compass settings recorder maps store notes open build chess health weather browser camera messages calendar trail clock globe files pixels
export function dotPicture(cv, name, inkVar = '--ink') {
  const ic = DOTS.icons[name]; if (!ic) return; const frames = ic.frames, N = DOTS.grid, c = cv.getContext('2d');
  let size = 0, f = 0, timer = 0, on = false;
  function draw(i = f) {
    const s = Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (!s) return; if (s !== size) { cv.width = cv.height = size = s; }
    c.clearRect(0, 0, s, s); c.fillStyle = css(inkVar, cv); const st = iconStyle(); drawRows(c, frameOf(name, i, st), 0, 0, s, st);   // (round 75: in the look's way of drawing: blocks and lines stand still, cells and dots move)
  }
  function play() { clearTimeout(timer); if (!on || still || frames.length < 2 || !moves()) return draw(0); f = (f + 1) % frames.length; draw(f);
    const n = frames.length, hold = (1000 / ic.fps) * (1 + 2.2 * Math.pow(f / n, 3)); timer = setTimeout(play, f === 0 ? 2600 : hold); }
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) play(); else clearTimeout(timer); }, { threshold: 0.2 }).observe(cv);
  new ResizeObserver(() => draw()).observe(cv); onLook(() => requestAnimationFrame(() => draw()));
}
// the frames of a dot picture, for anything that wants to draw the dots itself: { frames: [rows of '#' and '.'], fps, grid }
export function dotFrames(name) { const ic = DOTS.icons[name]; return ic ? { frames: ic.frames, fps: ic.fps, grid: DOTS.grid, radius: DOTS.dot.round.radius } : null; }

// A pill of keys with one dark mark under the chosen key. The mark follows the finger (or the pointer) while it is
// dragged along the pill, a little longer the faster it goes, and the key it is over is chosen as it passes; let go, it
// settles on that key. pick(i, dragging) is called when another key is reached. Returns set(i): put the mark on a key
// (ignored while a finger holds it). Only the mark's transform and width change, on an element with nothing inside.
// (words: true, round 65: the mark lies over the keys and carries their words in the ground's colour itself, each where its key stands, so a word
// changes colour exactly where the mark's edge is; without it a word turned dark or light a moment before or after the mark was there)
export function liquid(box, pick, { words = false } = {}) {
  const keys = [...box.querySelectorAll('button')], mark = document.createElement('i'); mark.className = 'liq'; mark.setAttribute('aria-hidden', 'true'); box.prepend(mark); box.classList.add('liquid');
  let inner = null; const copy = () => { if (!inner) return; inner.innerHTML = keys.map((k) => `<span style="left:${k.offsetLeft}px;width:${k.offsetWidth}px;font-size:${getComputedStyle(k).fontSize}">${k.textContent}</span>`).join(''); };
  if (words) { box.classList.add('liq-words'); inner = document.createElement('span'); inner.className = 'liq-in'; mark.append(inner); copy(); new ResizeObserver(copy).observe(box); }
  let cur = 0, held = false, moved = false, x = 0, w = 0, tx = 0, tw = 0, vx = 0, raf = 0, last = 0, px = 0, placed = false;
  const at = (i) => [keys[i].offsetLeft, keys[i].offsetWidth];
  const paint = () => { const more = Math.min(26, Math.abs(vx) * 0.045), ww = w + more, xx = x - (vx < 0 ? more : 0); mark.style.transform = `translate3d(${xx.toFixed(2)}px, 0, 0)`; mark.style.width = `${ww.toFixed(2)}px`; if (inner) inner.style.transform = `translate3d(${(-xx).toFixed(2)}px, 0, 0)`; };
  const step = (now) => { raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; const k = 1 - Math.exp(-dt / (held ? 0.05 : 0.11)), ox = x; x += (tx - x) * k; w += (tw - w) * k; vx += ((x - ox) / dt - vx) * (1 - Math.exp(-dt / 0.06)); paint();
    if (held || Math.abs(tx - x) > 0.2 || Math.abs(tw - w) > 0.2 || Math.abs(vx) > 4) raf = requestAnimationFrame(step); else { x = tx; w = tw; vx = 0; paint(); } };
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const rest = (i, jump) => { cur = i; [tx, tw] = at(i); if (jump || still || !placed) { placed = tw > 0; x = tx; w = tw; vx = 0; paint(); } else run(); keys.forEach((b, j) => b.classList.toggle('liq-on', j === i)); };
  const under = (cx) => { const r = box.getBoundingClientRect(), lx = cx - r.left; let best = 0, d = 1e9; keys.forEach((b, i) => { const m = Math.abs(b.offsetLeft + b.offsetWidth / 2 - lx); if (m < d) { d = m; best = i; } }); return [best, lx]; };
  box.addEventListener('pointerdown', (e) => { if (e.button > 0) return; held = true; moved = false; px = e.clientX; });
  box.addEventListener('pointermove', (e) => { if (!held) return; if (!moved && Math.abs(e.clientX - px) < 6) return; if (!moved) { try { box.setPointerCapture(e.pointerId); } catch { /* cannot be held */ } } moved = true; const [i, lx] = under(e.clientX), [, kw] = at(i), lo = keys[0].offsetLeft, hi = keys[keys.length - 1].offsetLeft + keys[keys.length - 1].offsetWidth; tw = kw; tx = Math.max(lo, Math.min(hi - kw, lx - kw / 2));
    if (i !== cur) { cur = i; keys.forEach((b, j) => b.classList.toggle('liq-on', j === i)); pick(i, true); } run(); });
  const up = () => { if (!held) return; held = false; if (moved) { rest(cur); box.dataset.slid = '1'; setTimeout(() => delete box.dataset.slid, 60); } };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  // a slide ends in a click on whatever key the finger left: that click is not a choice of its own
  box.addEventListener('click', (e) => { if (box.dataset.slid) { e.stopPropagation(); e.preventDefault(); } }, true);
  new ResizeObserver(() => rest(cur, true)).observe(box); document.fonts.ready.then(() => rest(cur, true));
  return (i) => { if (held && moved) return; if (i >= 0 && i < keys.length && (i !== cur || !placed)) rest(i); };
}
