// The way "box" of /one/ (round 84). The owner: "use these almost like computer algorithm recognition squares to guide the viewer's
// attention to where to look … focus on specific actions like the double tap … and have these transparent boxes where we also type in the
// text … white boxes with white text inside describing what's happening, popping up super smoothly, with the soft blur appearing … no
// black background, just the line around it".
// One box follows a part of the handset (the side key while it is pressed, the agent, the code, a mission's row, the chip in the handset
// seen through …): its corners are that part's corners on the window, found anew every frame, and when the stage changes it glides and
// reshapes to the next part. Its name stands over it. A second box carries the stage's words, typed; a line joins the two, corner to corner.
import { $, $$, clamp, still } from './kit.js';
import { W, H, D, SW, SH, SY } from './model.js';
import { SOC } from './inside.js';

// a part of the handset as a box in its own measures: [x0, y0, x1, y1, z]. scr(…): a part of the screen, in parts of its width and height
const scr = (u0, v0, u1, v1) => [-SW / 2 + SW * u0, SY + SH / 2 - SH * v1, -SW / 2 + SW * u1, SY + SH / 2 - SH * v0, D / 2];
export const PARTS = {
  all: [-W / 2, -H / 2, W / 2, H / 2, 0], key: [W / 2 - 0.5, 0.45, W / 2 + 0.35, 2.05, 0], screen: scr(0, 0, 1, 1),
  agent: scr(0.24, 0.26, 0.76, 0.5), code: scr(0.05, 0.44, 0.95, 0.94), game: scr(0.05, 0.1, 0.95, 0.8), add: scr(0.05, 0.598, 0.95, 0.7), head: scr(0.04, 0.085, 0.96, 0.2), list: scr(0.04, 0.27, 0.96, 0.86), row: scr(0.04, 0.268, 0.96, 0.362),
  chip: [SOC.x - 1.15, SOC.y - 1.15, SOC.x + 1.15, SOC.y + 1.15, SOC.z],
};

export function boxWay(host, CH, phone) {
  host.innerHTML = `<div class="bx-t" aria-hidden="true"><b></b></div><i class="bx-line" aria-hidden="true"></i>${CH.map((c, i) => `<div class="bx-say" data-i="${i}" data-side="${c.say[0] < 0.5 ? 'l' : 'r'}" style="--fx:${c.say[0]};--fy:${c.say[1]}"><${i ? 'h2' : 'h1'} aria-label="${c.h}"></${i ? 'h2' : 'h1'}><p>${c.p}</p>${c.key ? `<a class="key ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : ''}</div>`).join('')}`;
  const tEl = $('.bx-t', host), name = $('b', tEl), line = $('.bx-line', host), says = $$('.bx-say', host), heads = says.map((s) => s.firstElementChild);
  let on = -1, part = '', r = null, typed = 0, sayRect = null, label = '';
  const rectOf = (p) => { const [x0, y0, x1, y1, z] = PARTS[p] || PARTS.all, zs = p === 'all' ? [-D / 2, D / 2] : [z]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const zz of zs) for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { const q = phone.project(x, y, zz); a = Math.min(a, q.x); b = Math.min(b, q.y); c = Math.max(c, q.x); d = Math.max(d, q.y); } return [a - 7, b - 7, c + 7, d + 7]; };
  return {
    // every frame: the stage, its clock, which part the box is on now and what it is called
    frame(i, dt, want, wantName) {
      if (i !== on) { on = i; typed = 0; says.forEach((s, k) => s.classList.toggle('on', k === i)); heads.forEach((h, k) => { if (k !== i) h.textContent = ''; }); says[i].classList.remove('typed'); sayRect = null; }
      if (want !== part || wantName !== label) { part = want; label = wantName; name.textContent = wantName; tEl.classList.remove('lock'); void tEl.offsetWidth; tEl.classList.add('lock'); }
      // the headline is typed (some thirty letters a second), then the sentence comes
      const full = CH[i].h; if (typed < full.length) { typed = still ? full.length : Math.min(full.length, typed + dt * 34); heads[i].textContent = full.slice(0, Math.floor(typed)); if (typed >= full.length) { heads[i].textContent = full; says[i].classList.add('typed'); sayRect = null; } }
      // the box goes to its part: nearly at once while it stays on it (the handset moves), gliding when the part changes
      const to = rectOf(part), k = r ? 1 - Math.exp(-dt * 11) : 1; r = r ? r.map((v, j) => v + (to[j] - v) * k) : to;
      tEl.style.transform = `translate(${r[0].toFixed(1)}px, ${r[1].toFixed(1)}px)`; tEl.style.width = `${Math.max(8, r[2] - r[0]).toFixed(1)}px`; tEl.style.height = `${Math.max(8, r[3] - r[1]).toFixed(1)}px`;
      // the line: from the box's corner nearest the words to the words' corner nearest the box
      if (!sayRect) { const b = says[i].getBoundingClientRect(); if (b.width) sayRect = [b.left, b.top, b.right, b.bottom]; }
      if (sayRect) { const sx = (sayRect[0] + sayRect[2]) / 2 > (r[0] + r[2]) / 2, sy = (sayRect[1] + sayRect[3]) / 2 > (r[1] + r[3]) / 2, ax = sx ? r[2] : r[0], ay = sy ? r[3] : r[1], bx = sx ? sayRect[0] : sayRect[2], by = clamp(ay, sayRect[1], sayRect[3]) === ay ? ay : (sy ? sayRect[1] : sayRect[3]);
        const dx = bx - ax, dy = by - ay; line.style.transform = `translate(${ax.toFixed(1)}px, ${ay.toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(4)}rad) scaleX(${Math.hypot(dx, dy).toFixed(1)})`; line.style.opacity = says[i].classList.contains('typed') ? 1 : 0.4; }
    },
    resize() { sayRect = null; }, reset() { on = -1; r = null; },
  };
}
