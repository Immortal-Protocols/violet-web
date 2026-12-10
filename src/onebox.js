// The way "box" of /one/ (rounds 84 to 87). The owner: "use these almost like computer algorithm recognition squares to guide the viewer's
// attention to where to look … focus on specific actions like the double tap … and have these transparent boxes where we also type in the
// text … white boxes with white text inside describing what's happening, popping up super smoothly, with the soft blur appearing … no
// black background, just the line around it".
// One mark follows a part of the handset (the side key while it is pressed, the agent, the code, a mission's row, the chip in the handset
// seen through …): its corners are that part's corners on the window, found anew every frame, and when the stage changes it glides and
// reshapes to the next part. Its name stands over it. A second box carries the stage's words.
// Round 87, after the owner's review: the mark as a whole box, as corners, or as corners with a cross; a joining line as an option again,
// straight or with two right angles; the words typed letter by letter, word by word, decoded or simply there; and where the words stand:
// at the sides (as before), by the mark itself (it goes with the part like a tag), or as a log at the window's foot, a line a stage, the
// earlier ones fading above the one that is being written.
import { $, $$, clamp, still } from './kit.js';
const GLIDE = 1.1, GRATE = 4, GEND = Math.exp(-GRATE * GLIDE), LEAVE = 0.26, ease5 = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };   // (ease5: a way of a set length, eased at both ends, round 124)
const UNDER = ['missionFeed', 'head'];   // (round 136, the owner: "the Your app label is sitting next to it and not above": over it again)
// (round 128, the owner: "the biggest fix … the finding window moving with it and not reappearing … it butter smoothly resizes and repositions", as on the
// team's page) going to another part, what is left of the way shrinks as theirs does: by e^-3t for a second and a half, then quicker; it is measured from where
// the part is NOW, so the frame stays on a handset that moves meanwhile
const chase = (t) => (t < 1.5 ? Math.exp(-3 * t) : Math.exp(-4.5 - 11 * (t - 1.5)));   // (round 124: parts at the screen's head, whose name would lie over the status line: the name stands under the box)
// (GLIDE   // (round 116: quicker, so the mark is round the new part before the view has come to rest; LEAVE: seconds the mark takes to leave, for "appear")   // the mark's way to another part: seconds, and what an untimed glide would still have left then
import { W, H, D, SW, SH, SY } from './model.js';
import { SOC } from './inside.js';

// a part of the handset as a box in its own measures: [x0, y0, x1, y1, z]. scr(…): a part of the screen, in parts of its width and height
const scr = (u0, v0, u1, v1) => [-SW / 2 + SW * u0, SY + SH / 2 - SH * v1, -SW / 2 + SW * u1, SY + SH / 2 - SH * v0, D / 2];
export const PARTS = {
  all: [-W / 2, -H / 2, W / 2, H / 2, 0], key: [W / 2 - 0.5, 0.45, W / 2 + 0.35, 2.05, 0], screen: scr(0, 0, 1, 1),
  missionFeed: scr(47 / 720, 110 / 1600, 320 / 720, 168 / 1600), missionApps: scr(0.033, 620 / 1600, 0.967, 1030 / 1600), missionOS: scr(0.033, 895 / 1600, 0.967, 1304 / 1600), missionSecurity: scr(0.033, 1138 / 1600, 0.967, 1548 / 1600),   // (round 123: the missions screen, as the team's page marks it)
  agent: scr(0.24, 0.26, 0.76, 0.5), app: scr(0.02, 0.048, 0.98, 0.152), menu: scr(0.33, 0.105, 0.985, 0.28), menuS: scr(0.118, 0.161, 0.882, 0.32), code: scr(0.05, 0.44, 0.95, 0.94), game: scr(0.05, 0.1, 0.95, 0.8), add: scr(0.03, 0.5, 0.97, 0.705), head: scr(0.04, 0.085, 0.96, 0.2), list: scr(0.04, 0.27, 0.96, 0.86), row: scr(0.04, 0.268, 0.96, 0.362), rowS: scr(0.033, 0.245, 0.967, 0.3525), board: scr(0.025, 0.09, 0.975, 0.985), you: scr(0.03, 0.326, 0.97, 0.515), bstart: scr(0.033, 0.9, 0.967, 0.975), addkey: scr(0.05, 0.612, 0.95, 0.7),
  chip: [SOC.x - 1.15, SOC.y - 1.15, SOC.x + 1.15, SOC.y + 1.15, SOC.z],
};
const GLYPHS = 'abcdefghkmnopqrstuvwxyz0123456789/_';

export function boxWay(host, CH, phone) {
  host.innerHTML = `<svg class="bx-wire" aria-hidden="true" style="opacity: 0"><polyline fill="none"/><rect width="5" height="5"/></svg><div class="bx-t" aria-hidden="true"><b></b><i></i><i></i><i></i><i></i><u></u></div><span class="bx-kernel-tag" aria-hidden="true" hidden>seL4</span><div class="bx-says">${CH.map((c, i) => `<div class="bx-say"${c.bp != null ? ' data-sub="1"' : ''} data-i="${i}" data-side="${c.say[0] < 0.5 ? 'l' : 'r'}" style="--fx:${c.say[0]};--fy:${c.say[1]}"><${i ? 'h2' : 'h1'} aria-label="${c.bh || c.h}"></${i ? 'h2' : 'h1'}><p>${c.bp ?? c.p}</p>${c.key ? `<a class="key ${c.key[2] || ''}" href="${c.key[1]}">${c.key[0]}</a>` : ''}</div>`).join('')}</div>`;
  const tEl = $('.bx-t', host), name = $('b', tEl), kernelTag = $('.bx-kernel-tag', host), wire = $('.bx-wire polyline', host), dot = $('.bx-wire rect', host), says = $$('.bx-say', host), heads = says.map((s) => s.querySelector('h1, h2'));
  let off = null, gt = 0, snap = 0, out = -1, came = 9, partAt = -1, jKey = -1, jT = 9, jWas = null, jOff = [0, 0, 0, 0], on = -1, part = '', r = null, typed = 0, shown = '', sayRect = null, fine = null, studioSettled = false, age = 0, born = 0, label = '', at = '', by = null, tick = 0, tail = '', gd = 0, gb = 0, lk = -1, tr = 0, place = '';
  const rectOf = (p) => { if (p === 'mac') { const fr = window.__macRect && window.__macRect(); if (fr && fr.width) return [fr.left - 6, fr.top - 6, fr.right + 6, fr.bottom + 6]; const e = document.querySelector('.st-macwin .st-win-shots'); if (e) { const q = e.getBoundingClientRect(), F = (window.__macFocus || [])[+(e.parentNode.dataset.step || 0)] || [0, 0, 1, 1], w = q.width, h = q.height; if (w) return [q.left + F[0] * w - 6, q.top + F[1] * h - 6, q.left + F[2] * w + 6, q.top + F[3] * h + 6]; } }   /* (round 205: in the Mac app's window, the part of its screen the stage is about) */
    const [x0, y0, x1, y1, z] = PARTS[p] || PARTS.all, zs = p === 'all' ? [-D / 2, D / 2] : [z]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const zz of zs) for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { const q = phone.project(x, y, zz); a = Math.min(a, q.x); b = Math.min(b, q.y); c = Math.max(c, q.x); d = Math.max(d, q.y); } return [a - 7, b - 7, c + 7, d + 7]; };
  return {
    // every frame: the stage, which part the mark is on now and what it is called, and how it is set (o.at where the words stand ·
    // o.type how they come · o.line the joining line · o.cps letters a second)
    frame(i, dt, want, wantName, o) {
      if (o.at !== at || (o.place || '') !== place) { at = o.at; place = o.place || ''; on = -1; by = null; says.forEach((s) => { s.style.translate = ''; s.style.transform = ''; s.style.removeProperty('width'); s.style.removeProperty('max-width'); delete s.dataset.fw; }); }
      age += dt; born += dt; if (on === -1 && i === 0 && document.documentElement.dataset.design === 'studio') born = Math.max(born, 2);   /* (round 221: the opening's line is there at once) */ if (i !== on) { on = i; jKey = -1; lk = -1; typed = 0; shown = ''; by = null; sayRect = null; fine = null; studioSettled = false; age = 0;
        says.forEach((s, k) => { const d = i - k, past = at === 'log' && k < i; s.classList.toggle('on', k === i); s.dataset.d = d >= 0 && d < 4 ? d : ''; s.classList.toggle('typed', past); heads[k].textContent = past ? CH[k].bh || CH[k].h : ''; }); }
      // (round 116, a choice, "go: appear") on a new stage that is about another part the mark leaves softly where it was and appears on the new part;
      // otherwise, and always with "glide", the same mark goes there
      if (want === part) { partAt = i; if (out >= 0) { out = -1; tEl.style.opacity = ''; } }
      if (want !== part || wantName !== label) { const fresh = o.go === 'appear' && !still && want !== part && !!r && i !== partAt; if (fresh && out < 0) out = LEAVE;
        if (!fresh || out === 0) { let shr = false; if (want !== part && r) { if (fresh) { r = null; off = null; came = 0; } else { const nt = rectOf(want); if (o.g && o.g[2] === 'shrink') { const p = Math.max(nt[2] - nt[0], nt[3] - nt[1]) * 0.85; off = [-p, -p * 0.6, p, p * 0.6]; shr = true; } else if (o.g) off = r.map((v, j) => v - nt[j]); else { off = null; tr = 1.5; }   /* (round 134, the owner: "he does resize and move to it, just way more smoothly, satisfyingly": the team's own way, below) */   /* (round 133, the owner, of the side key: "make it appear and then smoothly scale down until it fits") */ gt = 0; gd = (o.g && o.g[0]) || 0; gb = (o.g && o.g[1]) || 0; if (o.glide && !shr) { off = r.map((v, j) => v - nt[j]); tr = 0; gd = o.glide; gb = 0; } } }   /* (round 178: on a phone one eased way of a set length to where the part is now, never a chase that trails the springing handset) */ part = want; tEl.dataset.under = UNDER.includes(want) ? '1' : ''; partAt = i; const nc = wantName !== label; label = wantName; name.textContent = wantName; if (out >= 0) { out = -1; tEl.style.opacity = ''; } if (!r || shr) { tEl.classList.remove('lock'); void tEl.offsetWidth; tEl.classList.add('lock'); } else if (nc) { name.classList.remove('nm'); void name.offsetWidth; name.classList.add('nm'); } } }   /* (round 128: the frame comes in once; going on to another part it only moves and takes its size, and its name changes softly) */
      if (out > 0) { out = Math.max(0, out - dt); tEl.style.opacity = (out / LEAVE).toFixed(3); } came += dt; const wo = (out >= 0 ? out / LEAVE : 1) * clamp((came - 0.12) / 0.5);
      // the headline comes: typed letter by letter, word by word, decoded out of other letters, or there at once; then the sentence
      const full = CH[i].bh || CH[i].h, hd = heads[i];   /* (bh: a headline for the box alone, where the mark already says the name) */
      if (typed < full.length) { typed = still || o.type === 'fade' ? full.length : Math.min(full.length, typed + dt * (o.type === 'words' ? o.cps * 0.7 : o.cps)); let n = Math.floor(typed);
        if (o.type === 'words' && typed < full.length) n = Math.max(0, full.lastIndexOf(' ', n));
        let txt = full.slice(0, n); if (o.type === 'decode' && n < full.length) { if (++tick % 4 === 0 || !tail) tail = Array.from({ length: 3 }, () => GLYPHS[(Math.random() * GLYPHS.length) | 0]).join(''); txt += [...tail].map((g, q) => (n + q >= full.length ? '' : full[n + q] === ' ' ? ' ' : g)).join(''); }
        if (typed >= full.length) { txt = full; says[i].classList.add('typed'); sayRect = null; } if (txt !== shown) { hd.textContent = txt; shown = txt; } }
      // the mark goes to its part: nearly at once while it stays on it (the handset moves), gliding when the part changes
      // (round 109, the owner: "sometimes it lags too much behind") the mark is exactly on its part, every frame; it trailed a moving handset by up to
      // 55 px. Going to another part it keeps its way of round 97 (quick off, long soft arrival, seen to grow or to close on it), but as what is
      // left of the distance to the new part where that part is NOW, so a handset that moves meanwhile is not run after
      snap = Math.max(0, snap - dt); const to = rectOf(part), k = r && snap <= 0 ? 1 - Math.exp(-dt * 11) : 1; let left = 0;   /* (k: only the words that stand by the mark go softly; snap: not while the window is resized) */
      if (off) { gt += dt; left = (gd && gt >= gd) || snap > 0 || still ? 0 : gd ? 1 - ease5(gt / gd) : chase(gt); if (left <= 0 || (!gd && left * Math.max(...off.map(Math.abs)) < 0.25)) off = null; }
         /* (round 97: slowly from one part to the next, so the box is seen to grow or to close on it) */ const trWas = tr; tr = Math.max(0, tr - dt);
      if (off) r = to.map((v, j) => v + off[j] * left);
      else if (tr > 0 && r && !still && snap <= 0) { const kk = 1 - Math.exp(-dt * 3 * (o.fr || 1) * (0.25 + 0.75 * ease5((1.5 - tr) / 0.3)));   /* (round 135, the owner: "after the double tap the tracker should smoothly move to the agent": it sets off softly) */ r = r.map((v, j) => v + (to[j] - v) * kk); }   // (round 134: as on the team's page, after the part where it is now on the window)
      else if (trWas > 0 && r && !still && snap <= 0) { off = r.map((v, j) => v - to[j]); gt = 0; gd = 0.4; gb = 0; }   // (what is left settles, eased, and the frame is locked on its part again)
      else r = to;
      // (round 124) a way with a swing: the box goes out to the side on its way, most half way (the scoop up to the side key)
      if (off && gb && left > 0) { const ox = (off[0] + off[2]) / 2, oy = (off[1] + off[3]) / 2, dd = Math.hypot(ox, oy) || 1, sw = gb * 0.24 * dd * Math.sin(Math.PI * (1 - left)), f = oy > 0 ? 1 : -1, px = (oy / dd) * f, py = (-ox / dd) * f; r = r.map((v, j) => v + (j % 2 ? py : px) * sw); }
      tEl.style.translate = `${r[0].toFixed(1)}px ${r[1].toFixed(1)}px`; tEl.style.width = `${Math.max(8, r[2] - r[0]).toFixed(1)}px`; tEl.style.height = `${Math.max(8, r[3] - r[1]).toFixed(1)}px`;
      { const vis = o.vis === 0 ? 0 : still ? 1 : o.vis ?? 1; tEl.style.visibility = vis <= 0.001 ? 'hidden' : ''; if (vis < 0.999) { tEl.style.filter = `blur(${((1 - vis) * 10).toFixed(2)}px) opacity(${vis.toFixed(3)})`; tEl.style.scale = (0.94 + 0.06 * vis).toFixed(4); } else if (tEl.style.filter) { tEl.style.filter = ''; tEl.style.scale = ''; } }   /* (round 165: the frame comes in growing out of a blur, o.vis 0 … 1) */
      // the words by the mark: at the side of it that the stage's words are on, going with it
      if (at === 'by') { const el = says[i], w = el.offsetWidth, hh = el.offsetHeight, right = CH[i].say[0] >= 0.5, x = clamp(right ? r[2] + 30 : r[0] - 30 - w, 16, innerWidth - w - 16), y = clamp(r[1], 84, Math.max(84, innerHeight - hh - 70));
        by = by ? [by[0] + (x - by[0]) * k, by[1] + (y - by[1]) * k] : [x, y]; el.style.translate = `${by[0].toFixed(1)}px ${by[1].toFixed(1)}px`; sayRect = [by[0], by[1], by[0] + w, by[1] + hh]; }
      // (on a phone, round 110) the words by the part: under it, over it when there is no room under, at the foot when the mark is round most of the handset
      // (round 126) mix: a wide box (a key, a list) at the foot instead · above: right on top of the frame, touching it (under it where there is no room) · over: lying
      // over the frame, at its top
      if (at === 'under' && (o.place === 'mix' || o.place === 'above') && says[i].classList.contains('wide')) { if (says[i].style.transform) says[i].style.transform = ''; by = null; sayRect = null; }
      // (round 127, the owner: "with over I meant a box above the frame but stuck to it, not free-form but combined") over: as wide as the frame, its lower
      // edge the frame's upper edge, going with the frame exactly; under it where there is no room above, inside its top when there is none under either
      else if (at === 'under' && o.place === 'over') { const el = says[i], lim = o.limit || innerHeight, fw = Math.round(Math.min(innerWidth - 24, Math.max(150, r[2] - r[0]))); if (el.dataset.fw !== String(fw)) { el.dataset.fw = String(fw); el.style.setProperty('width', `${fw}px`, 'important'); el.style.setProperty('max-width', `${fw}px`, 'important'); }
        const hh = el.offsetHeight, x = clamp(r[0], 12, Math.max(12, innerWidth - fw - 12)), y = r[1] - hh + 1 >= 64 ? r[1] - hh + 1 : r[3] - 1 + hh <= lim ? r[3] - 1 : r[1]; by = [x, y]; el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; sayRect = [x, y, x + fw, y + hh]; }
      else if (at === 'under') { const el = says[i], w = el.offsetWidth, hh = el.offsetHeight, lim = o.limit || innerHeight, big = r[3] - r[1] > lim * 0.5, pl = o.place, xl = clamp((pl === 'over' ? r[0] + 10 : r[0]), 12, Math.max(12, innerWidth - w - 12)), x = pl === 'above' || pl === 'over' || pl === 'tag' ? xl : clamp((r[0] + r[2]) / 2 - w / 2, 12, Math.max(12, innerWidth - w - 12)),
        y = pl === 'above' || pl === 'tag' ? clamp(r[1] - hh + 1 >= 64 ? r[1] - hh + 1 : r[3] - 1, 64, Math.max(64, lim - hh)) : pl === 'over' ? clamp(r[1] + 10, 64, Math.max(64, lim - hh)) : big ? lim - hh : clamp(r[3] + 10 + hh <= lim ? r[3] + 10 : r[1] - hh - 10, 64, Math.max(64, lim - hh)), k2 = 1 - Math.exp(-dt * 7);
        by = by && pl !== 'tag' && pl !== 'above' ? [by[0] + (x - by[0]) * k2, by[1] + (y - by[1]) * k2] : [x, y];   /* (round 179: above sticks to the frame too, it does not follow it on its own) */   /* (tag, round 145: on the frame exactly) */ el.style.transform = `translate3d(${by[0].toFixed(1)}px, ${by[1].toFixed(1)}px, 0)`; sayRect = [by[0], by[1], by[0] + w, by[1] + hh]; }
      // the joining line: from the mark to the words' box. Straight, corner to corner; or out of the mark's side, across, and into the box
      const labelLine = o.line === 'label';
      tEl.classList.toggle('bx-t-callout', labelLine);
      wire.parentNode.classList.toggle('bx-wire-callout', labelLine);
      kernelTag.hidden = !labelLine;
      if (labelLine) {
        const origin = host.getBoundingClientRect();
        const headline = says[i].getBoundingClientRect();
        const headlineBottom = headline.bottom - origin.top;
        const phoneTop = rectOf('all')[1];
        const gap = phoneTop - headlineBottom;
        const width = kernelTag.offsetWidth, height = kernelTag.offsetHeight;
        const targetX = (r[0] + r[2]) / 2;
        const x = clamp(targetX + (targetX < origin.width / 2 ? 1 : -1) * 105,
          width / 2 + 12, origin.width - width / 2 - 12);
        const y = headlineBottom + gap * 0.44;
        kernelTag.style.left = `${x}px`;
        kernelTag.style.top = `${y}px`;
        const fits = gap >= height + 8;
        kernelTag.style.visibility = fits ? '' : 'hidden';
        if (!fits) { wire.parentNode.style.opacity = 0; return; }
        sayRect = [x - width / 2, y - height / 2, x + width / 2, y + height / 2];
      }
      if (o.line === 'off') { wire.parentNode.style.opacity = 0; return; }
      // (the words' box where it is laid out, not where its entrance has it at this moment: the line met a box that was still coming in)
      if (!labelLine && at !== 'by' && (!sayRect || typed < full.length || (age > 0.95 && !fine))) { const el = o.sayEl || says[i];   /* cached per chapter/resize instead of forcing layout every 8th frame */ let x = 0, y = 0, n = el; while (n && n !== host) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } sayRect = el.offsetWidth ? [x, y, x + el.offsetWidth, y + el.offsetHeight] : null;
        if (sayRect && age > 0.95 && !fine) { const q = el.getBoundingClientRect(), hq = host.getBoundingClientRect(), f = [q.left - hq.left - sayRect[0], q.top - hq.top - sayRect[1], q.right - hq.left - sayRect[2], q.bottom - hq.top - sayRect[3]]; fine = f.every((v) => Math.abs(v) < 1.5) ? f : [0, 0, 0, 0]; }
        if (sayRect && fine) sayRect = sayRect.map((v, j) => v + fine[j]); }
      if (!labelLine && sayRect && (o.sayEl || says[i]) && document.documentElement.dataset.design === 'studio' && (age < 0.78 || !studioSettled)) { const q = (o.sayEl || says[i]).getBoundingClientRect(), hq = host.getBoundingClientRect(); if (q.width > 4) { sayRect = [q.left - hq.left, q.top - hq.top, q.right - hq.left, q.bottom - hq.top]; if (age >= 0.78) studioSettled = true; } }   /* (round 221 + perf: track during entrance animation, cache once settled without corrupting subpixel fine delta) */
      if (sayRect) { const hm = lk >= 0, sx = (sayRect[0] + sayRect[2]) / 2 > (r[0] + r[2]) / 2 + (hm ? (lk & 1 ? -36 : 36) : 0),   /* (round 129, the owner: "it should not hastily jump around … it should not swing": a side is left only past a margin) */ sy = (sayRect[1] + sayRect[3]) / 2 > (r[1] + r[3]) / 2, bx = sx ? sayRect[0] + 0.5 : sayRect[2] - 0.5; let ax = sx ? r[2] - 0.5 : r[0] + 0.5, ay, pts;
        if (o.line === 'elbow') { ay = (r[1] + r[3]) / 2; const yb = clamp(sayRect[1] + 22, sayRect[1], sayRect[3]), xm = (ax + bx) / 2; pts = `${ax.toFixed(1)},${ay.toFixed(1)} ${xm.toFixed(1)},${ay.toFixed(1)} ${xm.toFixed(1)},${yb.toFixed(1)} ${bx.toFixed(1)},${yb.toFixed(1)}`; }
        else { const below = sayRect[1] > r[3] + (hm ? (lk & 2 ? -24 : 24) : 0), above = labelLine || sayRect[3] < r[1] - (hm ? (lk & 4 ? -24 : 24) : 0); const clear = sx ? sayRect[0] > r[2] + (hm ? (lk & 8 ? -12 : 12) : 0) : sayRect[2] < r[0] - (hm ? (lk & 8 ? -12 : 12) : 0);   /* (round 160: a box clear beside the frame is joined from the frame's top corner, low or not) */
          lk = (sx ? 1 : 0) + (below ? 2 : 0) + (above ? 4 : 0) + (clear ? 8 : 0); ay = below && !clear ? r[3] - 0.5 : r[1] + 0.5; let yb = above ? sayRect[3] - 0.5 : sayRect[1] + 0.5, bx2 = bx;
          // (round 116, a choice, "line's ends: glide") when the corners the line joins change, as they do while the window is resized, its ends go to the new corners
          if (o.join === 'glide' && !still) { const key = (sx ? 1 : 0) + (below ? 2 : 0) + (above ? 4 : 0) + (clear ? 8 : 0); if (jKey >= 0 && key !== jKey && jWas) { jOff = [jWas[0] - ax, jWas[1] - ay, jWas[2] - bx2, jWas[3] - yb]; jT = 0; } jKey = key; jT += dt; const je = jT < 0.9 ? 1 - ease5(jT / 0.9) : 0;   /* (round 129: eased at both ends, no quick start) */    /* (round 131, the owner: "I don't like the gliding on the right side box at all": the line's ends are always on their corners) */   /* (round 130, the owner: "the line on the window is not fixed on the corner": the frame's end is always on its corner; the box's end glides) */ jWas = [ax, ay, bx2, yb]; }
          pts = `${ax.toFixed(1)},${ay.toFixed(1)} ${bx2.toFixed(1)},${yb.toFixed(1)}`; }
        wire.setAttribute('points', pts); dot.setAttribute('x', (ax - 2.5).toFixed(1)); dot.setAttribute('y', (ay - 2.5).toFixed(1)); wire.parentNode.style.opacity = (says[i].classList.contains('typed') || (i === 0 && document.documentElement.dataset.design === 'studio') ? 1 : 0.4) * clamp((born - 0.75) / 0.5) * wo * (still ? 1 : o.vis ?? 1);   /* (born: the line comes after its boxes have come) */ }
    },
    resize() { sayRect = null; fine = null; studioSettled = false; snap = 0.3; off = null; }, reset() { on = -1; r = null; off = null; at = ''; born = 0; studioSettled = false; }, rect() { return r; },   // (rect: where the mark is now, for the phone's focus box)
  };
}
