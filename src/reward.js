// The points being earned, shown (the setting "points"; agent.js counts by the same landings, so what is seen and what is counted agree).
// For every five points a dot leaves the handset where the thing was done and goes to the counter beside it. Three ways to fly:
//   scatter  every dot has an arc of its own, to one side or the other, and they come in from all round (round 63's flight; the owner on
//            round 67's one arc: "the fly we had before was definitely more smooth … it should have more scatter"). No ring, no tag.
//   swarm    the dots first leave the spot to all sides and slow, as thrown; then the figure draws them in, faster and faster
//   stream   all on one arc, one after the other (round 67)
// roll and track draw nothing here: the counter alone, or the line under it (styles).
// A dot is drawn with what is behind it on its way: a streak that is long while it is fast and a dot again when it is slow.
// Everything is a pure function of the run's clock, so it is right after a seek, a pause or a pressed pill. One 2D canvas over the pinned
// view; it is drawn only while something is in the air.
import { SW, SH, SY, D } from './model.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const out = (u) => 1 - (1 - u) ** 3, clamp = (x) => Math.max(0, Math.min(1, x)), soft = (u) => u * u * (3 - 2 * u);
const inOut = (u) => (u < 0.5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2);   // slow, then fast, then slow: with no speed at either end

export function reward(pin, phone, points) {
  if (!pin || !points || calm) return () => {};
  const cv = document.createElement('canvas'); cv.className = 'agent-fx'; cv.setAttribute('aria-hidden', 'true'); pin.append(cv);
  const c = cv.getContext('2d'); let w = 0, h = 0, dpr = 1, dirty = false, ink = '#d0342c';
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = pin.clientWidth; h = pin.clientHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); dirty = false; };
  size(); addEventListener('resize', size);
  const dot = (x, y, r, a) => { if (a <= 0.01) return; c.globalAlpha = a; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
  const wipe = () => { if (dirty) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); dirty = false; } };
  return (t) => {
    const mode = document.documentElement.dataset.ptsfx || 'scatter'; if (mode === 'roll' || mode === 'track') return wipe();
    const live = points.bursts.filter((b) => t > b.at && t < b.end + 0.2);
    if (!live.length) return wipe();
    const el = pin.querySelector('.agent-step.has-pts .odo'); if (!el) return wipe();
    const box = pin.getBoundingClientRect(), tr = el.getBoundingClientRect(); if (!tr.width) return wipe();
    const small = w < 821, tx = tr.left - box.left + tr.width / 2, ty = tr.top - box.top + tr.height / 2, R = small ? 2.4 : 3.1;
    ink = getComputedStyle(pin).getPropertyValue('--accent').trim() || ink;
    let clear = ink; try { clear = `color-mix(in srgb, ${ink} 0%, transparent)`; c.createLinearGradient(0, 0, 1, 1).addColorStop(0, clear); } catch { clear = ink; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.fillStyle = ink; c.lineCap = 'round'; dirty = true;
    for (const b of live) {
      const k = points.bursts.indexOf(b), o = phone.project((b.from[0] / 720 - 0.5) * SW, SY + (0.5 - b.from[1] / 1600) * SH, D / 2), ox = o.x - box.left, oy = o.y - box.top;
      const dx = tx - ox, dy = ty - oy, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      b.lands.forEach((land, j) => {
        const u = (t - (land - points.fly)) / points.fly; if (u <= 0 || u >= 1) return;
        const ex = tx + (rnd(j, k + 2) - 0.5) * tr.width * 0.5, ey = ty + (rnd(j, k + 3) - 0.5) * tr.height * 0.28; let at;
        if (mode === 'stream') {
          // the one arc, bowing downward (it comes to the figure from under the pills' words); each dot's own arc is that one moved by a hair
          const sgn = ny < 0 ? -1 : 1, bow = len * 0.24, off = (rnd(j, k + 7) - 0.5) * len * 0.07, qx = ox + dx * 0.5 + sgn * nx * (bow + off), qy = oy + dy * 0.5 + sgn * ny * (bow + off), a0 = rnd(j, k) * 6.2832, push = 6 + 9 * rnd(j, k + 4), sx = ox + Math.cos(a0) * push, sy = oy + Math.sin(a0) * push;
          at = (uu) => { if (uu <= 0) return [ox, oy]; const po = out(Math.min(1, uu / 0.2)), m = uu <= 0.12 ? 0 : inOut((uu - 0.12) / 0.88), q = 1 - m, x0 = ox + (sx - ox) * po, y0 = oy + (sy - oy) * po; return [q * q * x0 + 2 * q * m * qx + m * m * ex, q * q * y0 + 2 * q * m * qy + m * m * ey]; };
        } else if (mode === 'swarm') {
          // thrown out of the spot to all sides (it has gone its way out after a third of the time and nearly stands), then drawn in: slowly at first, at the end fast
          const a0 = (j / b.n) * 6.2832 * 2.4 + rnd(j, k) * 1.2, far = (small ? 34 : 58) * (0.55 + 0.75 * rnd(j, k + 4)), sx = ox + Math.cos(a0) * far, sy = oy + Math.sin(a0) * far * 0.8, side = (rnd(j, k + 7) - 0.5) * len * 0.3, qx = (sx + ex) / 2 + nx * side, qy = (sy + ey) / 2 + ny * side;
          at = (uu) => { if (uu <= 0) return [ox, oy]; const po = out(Math.min(1, uu / 0.36)), m = uu <= 0.26 ? 0 : ((uu - 0.26) / 0.74) ** 2.6, q = 1 - m, x0 = ox + (sx - ox) * po, y0 = oy + (sy - oy) * po; return [q * q * x0 + 2 * q * m * qx + m * m * ex, q * q * y0 + 2 * q * m * qy + m * m * ey]; };
        } else {
          // scatter: an arc of its own for each dot, bent to one side or the other and lifted; it goes its way with no speed at either end
          const bend = (rnd(j, k) - 0.5) * len * 0.7, lift = -len * (0.1 + 0.16 * rnd(j, k + 9)), qx = ox + dx * 0.45 + nx * bend, qy = oy + dy * 0.45 + ny * bend + lift;
          at = (uu) => { const m = soft(clamp(uu)), q = 1 - m; return [q * q * ox + 2 * q * m * qx + m * m * ex, q * q * oy + 2 * q * m * qy + m * m * ey]; };
        }
        const [hx, hy] = at(u), [lx, ly] = at(u - 0.085), born = Math.min(1, u * 8), gone = 1 - clamp((u - 0.9) / 0.1), r = (j ? R : R * 1.25) * (0.55 + 0.45 * born) * (1 - 0.3 * clamp((u - 0.82) / 0.18)) * (0.82 + 0.36 * rnd(j, k + 11)), a = born * gone;
        if (Math.hypot(hx - lx, hy - ly) > r * 1.2) { const g = c.createLinearGradient(lx, ly, hx, hy); g.addColorStop(0, clear); g.addColorStop(1, ink); c.globalAlpha = a * 0.85; c.strokeStyle = g; c.lineWidth = r * 1.7; c.beginPath(); c.moveTo(lx, ly); c.lineTo(hx, hy); c.stroke(); }
        dot(hx, hy, r, a);
      });
    }
    c.globalAlpha = 1;
  };
}
