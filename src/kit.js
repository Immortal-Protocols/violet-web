// Small things every part of the page uses.
import DOTS from './dots.json';
import { onLook } from './look.js';

export const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const css = (n, el = document.documentElement) => getComputedStyle(el).getPropertyValue(n).trim();
export const REPO = 'https://github.com/Immortal-Protocols/VioletOS';
export const OUT = 'cubic-bezier(0.2, 0, 0, 1)';

// one loop for everything that moves: fn(t seconds, dt seconds). Returns a function that stops it.
const loops = new Set(); let last = performance.now(), T = 0;
(function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; for (const fn of loops) fn(T, dt); })(last);
export function frame(fn) { loops.add(fn); return () => loops.delete(fn); }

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
    c.clearRect(0, 0, s, s); c.fillStyle = css(inkVar, cv); const p = s / N, r = p * DOTS.dot.round.radius, fr = frames[i];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fr[y][x] === '#') { c.beginPath(); c.arc((x + 0.5) * p, (y + 0.5) * p, r, 0, 7); c.fill(); }
  }
  function play() { clearTimeout(timer); if (!on || still || frames.length < 2) return draw(0); f = (f + 1) % frames.length; draw(f);
    const n = frames.length, hold = (1000 / ic.fps) * (1 + 2.2 * Math.pow(f / n, 3)); timer = setTimeout(play, f === 0 ? 2600 : hold); }
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) play(); else clearTimeout(timer); }, { threshold: 0.2 }).observe(cv);
  new ResizeObserver(() => draw()).observe(cv); onLook(() => requestAnimationFrame(() => draw()));
}
// the frames of a dot picture, for anything that wants to draw the dots itself: { frames: [rows of '#' and '.'], fps, grid }
export function dotFrames(name) { const ic = DOTS.icons[name]; return ic ? { frames: ic.frames, fps: ic.fps, grid: DOTS.grid, radius: DOTS.dot.round.radius } : null; }
