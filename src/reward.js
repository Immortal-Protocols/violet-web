// The points being earned, shown (the setting "points"; agent.js counts by the same landings, so what is seen and what is counted agree):
//   fly     for every five points a dot leaves the handset where the thing was done and goes to the counter beside it (round 63, drawn anew in
//           round 67: the owner liked it but not how the dots flew, nor what came with them)
//   ticks   every five points a small "+5" rises from the figure and is gone (round 65)
//   roll, track  nothing is drawn here: the counter alone, or the line under it (styles)
// fly, as it is now. Cast: the figure is what is to be seen; the dots only bring the eye to it. So they all go one way: one arc from the spot
// to the figure, a little apart where they start, together where they end, one after the other and closer together toward the end (the times
// are agent.js's). A dot first comes out of the spot (a short push outward that slows), then goes along the arc: slowly at first, fast through the
// middle, slowing into the figure. It is drawn as a streak along its own way, so it is long while it is fast and a dot again when it lands.
// Nothing else happens: no ring when the last is in, no tag beside the figure.
// Everything is a pure function of the run's clock, so it is right after a seek, a pause or a pressed pill. One 2D canvas over the pinned
// view; it is drawn only while something is in the air.
import { SW, SH, SY, D } from './model.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const out = (u) => 1 - (1 - u) ** 3, clamp = (x) => Math.max(0, Math.min(1, x));
const inOut = (u) => (u < 0.5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2);   // slow, then fast, then slow: with no speed at either end

export function reward(pin, phone, points) {
  if (!pin || !points || calm) return () => {};
  const cv = document.createElement('canvas'); cv.className = 'agent-fx'; cv.setAttribute('aria-hidden', 'true'); pin.append(cv);
  const c = cv.getContext('2d'); let w = 0, h = 0, dpr = 1, dirty = false, ink = '#d0342c', fam = 'sans-serif';
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = pin.clientWidth; h = pin.clientHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); dirty = false; };
  size(); addEventListener('resize', size);
  const dot = (x, y, r, a) => { if (a <= 0.01) return; c.globalAlpha = a; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
  const wipe = () => { if (dirty) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); dirty = false; } };
  return (t) => {
    const mode = document.documentElement.dataset.ptsfx || 'fly'; if (mode === 'roll' || mode === 'track') return wipe();
    const lead = points.lead || 0, live = points.bursts.filter((b) => t > b.at - lead && t < b.end + 0.8);
    if (!live.length) return wipe();
    const el = pin.querySelector('.agent-step.has-pts .odo'); if (!el) return wipe();
    const box = pin.getBoundingClientRect(), tr = el.getBoundingClientRect(); if (!tr.width) return wipe();
    const small = w < 821, tx = tr.left - box.left + tr.width / 2, ty = tr.top - box.top + tr.height / 2, R = small ? 2.4 : 3;
    const cs = getComputedStyle(pin); ink = cs.getPropertyValue('--accent').trim() || ink; fam = cs.fontFamily || fam;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.fillStyle = ink; dirty = true;
    for (const b of live) {
      const k = points.bursts.indexOf(b);
      if (mode === 'ticks') {
        // a "+5" for each landing (every second one says "+10" when they come fast): it rises beside the figure, each a little to one side of the last
        const step = b.n > 20 ? 2 : 1, say = `+${(b.v / b.n) * step}`; c.font = `400 ${small ? 13 : 17}px ${fam}`; c.textAlign = 'left'; c.textBaseline = 'middle';
        b.lands.forEach((land, j) => { if (j % step) return; const x = (t - (land - lead)) / 0.62; if (x <= 0 || x >= 1) return; c.globalAlpha = Math.min(1, x * 7) * (1 - x) ** 1.4;
          c.fillText(say, small ? tr.left - box.left - 4 + (rnd(j, k) - 0.5) * 40 : tr.right - box.left + 30 + rnd(j, k) * 44, (small ? tr.top - box.top - 16 : ty + 12) - out(x) * (small ? 26 : 24)); });
        continue; }
      // fly: the one arc. It bows to the side that lies downward, so it comes to the figure from under the pills' words, not across them; each dot's own arc is that one moved by a hair
      const o = phone.project((b.from[0] / 720 - 0.5) * SW, SY + (0.5 - b.from[1] / 1600) * SH, D / 2), ox = o.x - box.left, oy = o.y - box.top;
      const dx = tx - ox, dy = ty - oy, len = Math.hypot(dx, dy) || 1; let nx = -dy / len, ny = dx / len; if (ny < 0) { nx = -nx; ny = -ny; }
      const bow = len * 0.24, cx = ox + dx * 0.5 + nx * bow, cy = oy + dy * 0.5 + ny * bow; let clear = ink; try { clear = `color-mix(in srgb, ${ink} 0%, transparent)`; c.createLinearGradient(0, 0, 1, 1).addColorStop(0, clear); } catch { clear = ink; }
      c.lineCap = 'round';
      b.lands.forEach((land, j) => {
        const u = (t - (land - points.fly)) / points.fly; if (u <= 0 || u >= 1) return;
        const a0 = rnd(j, k) * 6.2832, push = 6 + 9 * rnd(j, k + 4), sx = ox + Math.cos(a0) * push, sy = oy + Math.sin(a0) * push, off = (rnd(j, k + 7) - 0.5) * len * 0.07, qx = cx + nx * off, qy = cy + ny * off;
        const ex = tx + (rnd(j, k + 2) - 0.5) * tr.width * 0.5, ey = ty + (rnd(j, k + 3) - 0.5) * tr.height * 0.28;
        const at = (uu) => { if (uu <= 0) return [ox, oy]; const po = out(Math.min(1, uu / 0.2)), m = uu <= 0.12 ? 0 : inOut((uu - 0.12) / 0.88), q = 1 - m, x0 = ox + (sx - ox) * po, y0 = oy + (sy - oy) * po; return [q * q * x0 + 2 * q * m * qx + m * m * ex, q * q * y0 + 2 * q * m * qy + m * m * ey]; };
        const [hx, hy] = at(u), [lx, ly] = at(u - 0.07), born = Math.min(1, u * 8), gone = 1 - clamp((u - 0.9) / 0.1), r = (j ? R : R * 1.3) * (0.5 + 0.5 * born) * (1 - 0.3 * clamp((u - 0.8) / 0.2)), a = born * gone;
        if (Math.hypot(hx - lx, hy - ly) > r) { const g = c.createLinearGradient(lx, ly, hx, hy); g.addColorStop(0, clear); g.addColorStop(1, ink); c.globalAlpha = a * 0.9; c.strokeStyle = g; c.lineWidth = r * 1.7; c.beginPath(); c.moveTo(lx, ly); c.lineTo(hx, hy); c.stroke(); }
        dot(hx, hy, r, a);
      });
    }
    c.globalAlpha = 1;
  };
}
