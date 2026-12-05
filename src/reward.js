// The points being earned, shown (round 63; the owner: "it should feel very rewarding"). For every five points a dot leaves the
// handset at the place where the thing was just done, flies in an arc and lands in the counter beside it: the counter goes up by
// what has landed (agent.js counts the same landings), and when the last one is in, a ring of dots goes out from the figure.
// Everything is a pure function of the run's clock, so it is right after a seek, a pause or a pressed pill. One 2D canvas over
// the pinned view; it is drawn only while dots are in the air.
import { SW, SH, SY, D } from './model.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const ease = (u) => u * u * (3 - 2 * u), out = (u) => 1 - (1 - u) ** 3;

export function reward(pin, phone, points) {
  if (!pin || !points || calm) return () => {};
  const cv = document.createElement('canvas'); cv.className = 'agent-fx'; cv.setAttribute('aria-hidden', 'true'); pin.append(cv);
  const c = cv.getContext('2d'); let w = 0, h = 0, dpr = 1, dirty = false, ink = '#d0342c';
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = pin.clientWidth; h = pin.clientHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); dirty = false; };
  size(); addEventListener('resize', size);
  const dot = (x, y, r, a) => { if (a <= 0.01) return; c.globalAlpha = a; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
  return (t) => {
    const live = points.bursts.filter((b) => t > b.at && t < b.end + 0.8);
    if (!live.length) { if (dirty) { c.clearRect(0, 0, cv.width, cv.height); dirty = false; } return; }
    const el = pin.querySelector('.agent-step.has-pts .odo'); if (!el) return;
    const box = pin.getBoundingClientRect(), tr = el.getBoundingClientRect(); if (!tr.width) return;
    const small = w < 821, tx = tr.left - box.left + tr.width / 2, ty = tr.top - box.top + tr.height / 2, R = small ? 2.6 : 3.4;
    ink = getComputedStyle(pin).getPropertyValue('--accent').trim() || ink;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.fillStyle = ink; dirty = true;
    for (const b of live) {
      const k = points.bursts.indexOf(b), o = phone.project((b.from[0] / 720 - 0.5) * SW, SY + (0.5 - b.from[1] / 1600) * SH, D / 2), ox = o.x - box.left, oy = o.y - box.top;
      const dx = tx - ox, dy = ty - oy, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      b.lands.forEach((land, j) => {
        const u = (t - (land - points.fly)) / points.fly; if (u <= 0 || u >= 1) return;
        // an arc of its own for each dot: it leaves to one side and is drawn in to the figure
        const bend = (rnd(j, k) - 0.5) * len * 0.7, lift = -len * (0.1 + 0.16 * rnd(j, k + 9)), mx = ox + dx * 0.45 + nx * bend, my = oy + dy * 0.45 + ny * bend + lift;
        for (let s = 0; s < 4; s++) { const e = ease(Math.max(0, u - s * 0.045)), q = 1 - e, x = q * q * ox + 2 * q * e * mx + e * e * tx, y = q * q * oy + 2 * q * e * my + e * e * ty; dot(x, y, R * (1 - 0.16 * s) * (1 - 0.25 * e), (1 - s * 0.26) * Math.min(1, u * 8)); }
      });
      // the last one is in: a ring of dots goes out from the figure and is gone
      const x = (t - b.end) / 0.75; if (x > 0 && x < 1) { const n = b.v >= 200 ? 26 : 14, r0 = tr.width * 0.5 + 12, r1 = r0 + (b.v >= 200 ? 96 : 44);
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + k, r = r0 + (r1 - r0) * out(x) * (0.82 + 0.36 * rnd(i, k + 3)); dot(tx + Math.cos(a) * r * 1.25, ty + Math.sin(a) * r * 0.8, R * 0.9 * (1 - 0.5 * x), (1 - x) ** 1.6); } }
    }
    c.globalAlpha = 1;
  };
}
