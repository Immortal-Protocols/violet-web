// The navigation line of /one/ (round 106 · round 121: at the right edge drawn as the arc is · round 122: its looks, its bend, a pull to the
// pointer · round 124: the lines keep pointing out of the arc while they grow, a magnet, the names on hover, its weight, length and height).
// A line for every stage and, at the right edge, three finer ones between two stages; a mark for where the page is.
// The pointer need not be on it: as it comes near, the lines beside it answer it, most where it is nearest: they reach out to it, or (the
// magnet) turn towards it as filings turn to a magnet. Close to a stage's line the answer settles on that line (the pull) and the stage is
// named. A press goes to that stage; a drag goes through the page with the pointer (scrubbing), and lets go on the nearest stage if it is
// close. It lies along the foot or the head of the window, or stands at its right edge (the setting "navline"). At the right edge the lines
// lie on an arc (its bend is a setting, down to none), each turned so it points out of the arc's middle; the mark goes with the page, and
// the name of the stage the page is at stands beside it (or, as a setting, only the name of the stage pointed at).
// (round 124, the owner: "on bend the hover makes a super wide wave … the lines should still point correctly, not try to stay horizontal")
// a line's growth was the CSS property scale, which comes after its transform: it stretched the line's place on the arc as well as the line
// (the wave) and flattened its turn. Now the growth is part of the line's own transform, after its turn.
// The page is moved here only by the reader's own hand on the line (a press, a drag, the arrow keys), never by itself.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function navLine(host, { names, sections, still = false }) {
  const N = names.length, PER = 4;
  host.innerHTML = `<i class="ln-track"></i><i class="ln-fill"></i>${names.map((_, k) => '<i class="ln-t"></i>' + (k < N - 1 ? '<i class="ln-m"></i>'.repeat(PER - 1) : '')).join('')}<b class="ln-ghost"></b><b class="ln-now"></b><span class="ln-name"></span><span class="ln-name ln-hover"></span>`;
  host.setAttribute('role', 'slider'); host.tabIndex = 0; host.setAttribute('aria-label', 'Stages of the page'); host.setAttribute('aria-valuemin', '0'); host.setAttribute('aria-valuemax', String(N - 1));
  const fill = host.querySelector('.ln-fill'), ticks = [...host.querySelectorAll('.ln-t')], minors = [...host.querySelectorAll('.ln-m')], now = host.querySelector('.ln-now'), ghost = host.querySelector('.ln-ghost'), nameEl = host.querySelector('.ln-name'), hovEl = host.querySelector('.ln-hover');
  let follow = null, snapP = -1e4, tops = [], last = 1, len = 1, vert = false, hover = -1, near = 0, nearNow = 0, over = false, held = false, moved = 0, downAt = 0, named = -1, hnamed = -1, shownAt = -1, valueWas = -1, R = Infinity, bendAmt = 0.6, pull = 0.7, hp = -1e4, hpTo = -1e4, mode = 'magnet', reach = 22, qx = 0, qy = 0, dots = false;
  const at = (k) => tops[k] / last, atM = (q) => { const k = Math.floor(q / (PER - 1)), j = (q % (PER - 1)) + 1; return (tops[k] + ((tops[k + 1] - tops[k]) * j) / PER) / last; };
  // every line: where it stands along (p), how far in from the edge and how it is turned there (dx, a), how much it reaches (g), how far it
  // is turned towards the pointer (t)
  const lines = [...ticks.map((el, k) => ({ el, of: () => at(k), major: true })), ...minors.map((el, q) => ({ el, of: () => atM(q), major: false }))].map((L) => ({ ...L, p: 0, dx: 0, a: 0, g: 0, t: 0 }));
  const api = { follow(v) { follow = v; }, scrubbing: false, frame, measure, set };

  // at the right edge: a place on the arc (how far in from the edge, and how much the line there is turned); no bend, no arc
  const bend = (p) => { if (!vert || !Number.isFinite(R)) return [0, 0]; const y = p - len / 2, h = len / 2; return [-(Math.sqrt(R * R - y * y) - Math.sqrt(R * R - h * h)), Math.asin(clamp(y / R, -1, 1))]; };
  const put = (el, p) => { const [dx, a] = bend(p); el.style.transform = vert ? `translate3d(${dx.toFixed(1)}px, ${p.toFixed(1)}px, 0) rotate(${a.toFixed(4)}rad)` : `translate3d(${p.toFixed(1)}px, 0, 0)`; };
  // a line: its place, its turn out of the arc and towards the pointer, then its length (so it grows along itself)
  const write = (L) => { L.el.style.transform = vert ? `translate3d(${L.dx.toFixed(1)}px, ${L.p.toFixed(1)}px, 0) rotate(${(L.a + (dots ? 0 : L.t)).toFixed(4)}rad)${dots ? '' : ` scaleX(${(1 + L.g * (L.major ? 1.5 : 2.2)).toFixed(3)})`}` : `translate3d(${L.p.toFixed(1)}px, 0, 0)`; };
  // where the stages begin, as parts of the whole way (the stages are not equally long)
  function measure() { sizeChanged = false; tops = sections.map((s) => s.getBoundingClientRect().top + scrollY); last = Math.max(1, tops[N - 1]); vert = host.dataset.at === 'right'; dots = host.dataset.look === 'dots'; len = Math.max(1, vert ? host.clientHeight : host.clientWidth);
    const bulge = host.dataset.look === 'line' ? 0 : bendAmt * len * 0.07; R = bulge > 0.5 ? Math.max(len * 0.52, (len * len) / (8 * bulge)) : Infinity;
    for (const L of lines) { L.p = L.of() * len; [L.dx, L.a] = bend(L.p); write(L); } shownAt = -1; }
  function set(o) { if (o.bend !== undefined) bendAmt = clamp(o.bend); if (o.pull !== undefined) pull = clamp(o.pull); if (o.hover) mode = o.hover; if (o.reach) reach = o.reach; if (tops.length) measure(); }
  const partAt = (e) => { const r = host.getBoundingClientRect(); return clamp(vert ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width); };
  const stageAt = (u) => { let best = 0, d = 9; for (let k = 0; k < N; k++) { const dk = Math.abs(at(k) - u); if (dk < d) { d = dk; best = k; } } return [best, d]; };
  const go = (k) => window.scrollTo({ top: tops[clamp(k, 0, N - 1)], behavior: 'instant' });   // (round 155: straight to the stage; the page eases the handset there, it does not run through the stages between)

  // the pointer anywhere near the line: how near (0…1), where along it, and where it is (from the line's right edge and head, for the magnet)
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || host.dataset.at === 'off' || !tops.length) return; const r = host.getBoundingClientRect(), REACH = 150;
    const off = vert ? r.left - e.clientX : host.dataset.at === 'top' ? e.clientY - r.bottom : r.top - e.clientY, along = vert ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width, past = vert ? e.clientX - r.right : host.dataset.at === 'top' ? r.top - e.clientY : e.clientY - r.bottom;
    qx = e.clientX - r.right; qy = e.clientY - r.top;
    const inside = along > -0.05 && along < 1.05 && off < REACH && past < 24; near = inside ? clamp(1 - Math.max(0, off) / REACH) : 0; if (!held) hover = inside ? clamp(along) : -1; }, { passive: true });
  addEventListener('pointerleave', () => { if (!held) { hover = -1; near = 0; } });
  host.addEventListener('pointerenter', () => { over = true; });
  host.addEventListener('pointerleave', () => { over = false; });
  host.addEventListener('pointermove', (e) => { const u = partAt(e); if (held) { hover = u; near = 1; moved += Math.abs(u - downAt); downAt = u; if (moved > 0.004) { api.scrubbing = true; window.scrollTo(0, mode === 'snap' ? tops[stageAt(u)[0]] : u * last); }   /* (round 145, snap: stage by stage under the finger) */ } });
  host.addEventListener('pointerdown', (e) => { if (e.button) return; held = true; moved = 0; downAt = hover = partAt(e); near = 1; try { host.setPointerCapture(e.pointerId); } catch { /* not held */ } host.classList.add('held'); });
  const up = (e) => { if (!held) return; held = false; host.classList.remove('held'); const u = partAt(e), [k, d] = stageAt(u);
    if (moved <= 0.004) go(k); else if (d * len < 14) go(k);          // a press: to that stage · a drag let go near a line: onto it
    setTimeout(() => { api.scrubbing = false; }, 420); if (!over || e.pointerType !== 'mouse') { hover = -1; near = 0; } };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('keydown', (e) => { const here = stageAt(clamp(scrollY / last))[0], k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? here + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? here - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : null; if (k === null) return; e.preventDefault(); go(k); });
  addEventListener('resize', () => requestAnimationFrame(measure));
  // (round 144) its size is watched, not read every frame (reading it made the browser lay the page out again in every frame)
  let sizeChanged = false; new ResizeObserver(() => { sizeChanged = true; }).observe(host);

  // every frame: the mark where the page is, the line filled up to it, the lines near the pointer answering it, the names
  function frame(dt) { if (!tops.length || sizeChanged || vert !== (host.dataset.at === 'right') || dots !== (host.dataset.look === 'dots')) measure();
    const u0 = follow && tops.length > follow[0] + 1 ? (tops[follow[0]] + follow[1] * (tops[follow[0] + 1] - tops[follow[0]])) / last : clamp(scrollY / last), p0 = u0 * len;   /* (round 158: a stage's own time, when the page asks) */ let pq = p0, bd = 1e9; for (const L of lines) { const d = Math.abs(L.p - p0); if (d < bd) { bd = d; pq = L.p; } }
    // (round 137, the owner: "the thick line … should snap to each of the individual lines … it shouldn't roam freely") the mark is always on a line: the one nearest
    // the page's place, and it goes to the next quickly and softly
    snapP = snapP < -1e3 || still ? pq : snapP + (pq - snapP) * (1 - Math.exp(-dt * 18)); if (Math.abs(snapP - pq) < 0.05) snapP = pq; const p = snapP, u = p / len;
    if (Math.abs(p - shownAt) > 0.05) { shownAt = p; put(now, p); fill.style.transform = vert ? `scaleY(${u.toFixed(4)})` : `scaleX(${u.toFixed(4)})`; }
    const k0 = stageAt(u)[0]; if (k0 !== valueWas) { valueWas = k0; host.setAttribute('aria-valuenow', String(k0)); host.setAttribute('aria-valuetext', names[k0]); }
    // the pull: close to a stage's line the answer settles on that line; in between it is under the pointer. It goes there softly
    const pointed = hover >= 0 && (near > 0.02 || held), rate = still ? 1 : 1 - Math.exp(-dt * 14); nearNow += ((pointed ? Math.max(near, held ? 1 : 0) : 0) - nearNow) * (still ? 1 : 1 - Math.exp(-dt * 10));
    let ks = -1; if (pointed) { const [k, d] = stageAt(hover), dpx = d * len, grab = 6 + 22 * pull, w = mode === 'snap' ? 1 : dpx < grab ? 1 - (dpx / grab) ** 2 : 0;   /* (round 135, snap: the pointer's mark is always on the nearest stage) */ ks = k; hpTo = hover * len + (at(k) * len - hover * len) * w * (held && mode !== 'snap' ? 0 : 1); if (hp < -1e3) hp = hpTo; hp += (hpTo - hp) * (still ? 1 : 1 - Math.exp(-dt * (mode === 'snap' ? 9 : 22))); } else if (nearNow < 0.01) hp = -1e4;
    // reach: the lines beside the pointer grow along themselves · magnet: they turn towards the pointer (and grow a little), the nearest most
    const mag = vert && mode === 'magnet' && !dots, amp = mode === 'off' ? 0 : mode === 'snap' ? nearNow : nearNow * (0.45 + 0.55 * pull), wide = mode === 'snap' ? 5 : reach * (mag ? 1.4 : 1);   /* (snap: only the line under the gliding mark grows) */
    for (const L of lines) { if (!vert && !L.major) continue; const d = L.p - hp, f = hp < -1e3 ? 0 : Math.exp(-(d * d) / (2 * wide * wide)) * amp;
      const wantG = f * (mag ? 0.5 : 1); let wantT = 0; if (mag && f > 0.002) { const vx = qx - L.dx, vy = qy - L.p; let dA = Math.atan2(-vy, -vx) - L.a; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); wantT = clamp(dA, -1.1, 1.1) * Math.min(1, f * 1.25); }
      let g = L.g + (wantG - L.g) * rate, t = L.t + (wantT - L.t) * rate; if (wantG === 0 && g < 0.003) g = 0; if (wantT === 0 && Math.abs(t) < 0.0008) t = 0;
      if (Math.abs(g - L.g) > 0.0015 || Math.abs(t - L.t) > 0.0005 || (g === 0 && L.g !== 0) || (t === 0 && L.t !== 0)) { const gw = Math.abs(g - L.g) > 0.0015 || g === 0; L.g = g; L.t = t; if (gw) L.el.style.setProperty('--g', g.toFixed(3)); if (vert) write(L); } }
    // names: at the right edge the stage the page is at, beside the mark; the stage pointed at, beside its own line, when it is another one.
    // With the names on hover (nvname: hover) only the stage pointed at is named, whichever it is
    const hov = host.dataset.names === 'hover', show = vert ? !hov : pointed, kn = vert ? k0 : pointed ? ks : k0; if (show) { if (kn !== named) { named = kn; nameEl.textContent = names[kn]; }
      if (vert) { const [dx] = bend(p); nameEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${p.toFixed(1)}px, 0) translate(-100%, -50%)`; } else { const tp = at(kn) * len; nameEl.style.transform = `translate3d(${clamp(tp, 30, len - 30).toFixed(1)}px, 0, 0) translate(-50%, 0)`; } }
    const other = vert && pointed && ks >= 0 && (hov || (ks !== k0 && Math.abs(at(ks) * len - p) > 16)); if (other) { if (ks !== hnamed) { hnamed = ks; hovEl.textContent = names[ks]; } hovEl.classList.toggle('cur', ks === k0); const tp = mode === 'snap' && hp > -1e3 ? hp : at(ks) * len, [dx] = bend(tp); hovEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${tp.toFixed(1)}px, 0) translate(-100%, -50%)`; }
    if (pointed && !vert) put(ghost, hp);
    const cl = host.classList; if (pointed !== cl.contains('on')) cl.toggle('on', pointed); if (show !== cl.contains('named')) cl.toggle('named', show); if (other !== cl.contains('other')) cl.toggle('other', other); }
  return api;
}
