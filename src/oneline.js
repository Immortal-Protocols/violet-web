// The navigation line of /one/ (round 106; round 121: at the right edge it is drawn as the arc is: thin level lines).
// A tick for every stage and, at the right edge, three finer ones between two stages; a mark for where the page is. Pointing at it names the
// stage there and lets the ticks near the pointer grow; a press goes to that stage; a drag goes through the page with the pointer (scrubbing),
// and lets go on the nearest stage if it is close. It lies along the foot or the head of the window, or stands at its right edge (the setting
// "navline"). At the right edge the lines lie on a shallow arc, each turned a little towards its middle, the mark is a longer line in the
// accent that goes with the page, and the name of the stage the page is at stands beside it.
// The page is moved here only by the reader's own hand on the line (a press, a drag, the arrow keys), never by itself.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function navLine(host, { names, sections, still = false }) {
  const N = names.length, PER = 4;
  host.innerHTML = `<i class="ln-track"></i><i class="ln-fill"></i>${names.map((_, k) => '<i class="ln-t"></i>' + (k < N - 1 ? '<i class="ln-m"></i>'.repeat(PER - 1) : '')).join('')}<b class="ln-ghost"></b><b class="ln-now"></b><span class="ln-name"></span>`;
  host.setAttribute('role', 'slider'); host.tabIndex = 0; host.setAttribute('aria-label', 'Stages of the page'); host.setAttribute('aria-valuemin', '0'); host.setAttribute('aria-valuemax', String(N - 1));
  const fill = host.querySelector('.ln-fill'), ticks = [...host.querySelectorAll('.ln-t')], minors = [...host.querySelectorAll('.ln-m')], now = host.querySelector('.ln-now'), ghost = host.querySelector('.ln-ghost'), nameEl = host.querySelector('.ln-name');
  let tops = [], last = 1, len = 1, vert = false, hover = -1, over = false, held = false, moved = 0, downAt = 0, named = -1, shownAt = -1, valueWas = -1, R = 1;
  const grow = ticks.map(() => 0), growM = minors.map(() => 0), at = (k) => tops[k] / last, atM = (q) => { const k = Math.floor(q / (PER - 1)), j = (q % (PER - 1)) + 1; return (tops[k] + ((tops[k + 1] - tops[k]) * j) / PER) / last; };
  const api = { scrubbing: false, frame, measure };

  // at the right edge: a place on the shallow arc (how far in from the edge, and how much the line there is turned)
  const bend = (p) => { if (!vert) return [0, 0]; const y = p - len / 2, h = len / 2; return [-(Math.sqrt(R * R - y * y) - Math.sqrt(R * R - h * h)), Math.asin(clamp(y / R, -1, 1))]; };
  const put = (el, p, extra = '') => { const [dx, a] = bend(p); el.style.transform = vert ? `translate3d(${dx.toFixed(1)}px, ${p.toFixed(1)}px, 0) rotate(${a.toFixed(4)}rad)${extra}` : `translate3d(${p.toFixed(1)}px, 0, 0)${extra}`; };
  // where the stages begin, as parts of the whole way (the stages are not equally long)
  function measure() { tops = sections.map((s) => s.getBoundingClientRect().top + scrollY); last = Math.max(1, tops[N - 1]); vert = host.dataset.at === 'right'; len = Math.max(1, vert ? host.clientHeight : host.clientWidth); R = Math.max(len, (len * len) / 96);
    ticks.forEach((t, k) => put(t, at(k) * len)); minors.forEach((t, q) => put(t, atM(q) * len)); shownAt = -1; }
  const partAt = (e) => { const r = host.getBoundingClientRect(); return clamp(vert ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width); };
  const stageAt = (u) => { let best = 0, d = 9; for (let k = 0; k < N; k++) { const dk = Math.abs(at(k) - u); if (dk < d) { d = dk; best = k; } } return [best, d]; };
  const go = (k, soft = true) => window.scrollTo({ top: tops[clamp(k, 0, N - 1)], behavior: soft && !still ? 'smooth' : 'auto' });

  host.addEventListener('pointerenter', () => { over = true; });
  host.addEventListener('pointerleave', () => { over = false; if (!held) hover = -1; });
  host.addEventListener('pointermove', (e) => { const u = partAt(e); hover = u; if (held) { moved += Math.abs(u - downAt); downAt = u; if (moved > 0.004) { api.scrubbing = true; window.scrollTo(0, u * last); } } });
  host.addEventListener('pointerdown', (e) => { if (e.button) return; held = true; moved = 0; downAt = hover = partAt(e); try { host.setPointerCapture(e.pointerId); } catch { /* not held */ } host.classList.add('held'); });
  const up = (e) => { if (!held) return; held = false; host.classList.remove('held'); const u = partAt(e), [k, d] = stageAt(u);
    if (moved <= 0.004) go(k); else if (d * len < 14) go(k);          // a press: to that stage · a drag let go near a tick: onto it
    setTimeout(() => { api.scrubbing = false; }, 420); if (!over || e.pointerType !== 'mouse') hover = -1; };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('keydown', (e) => { const here = stageAt(clamp(scrollY / last))[0], k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? here + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? here - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : null; if (k === null) return; e.preventDefault(); go(k); });
  addEventListener('resize', () => requestAnimationFrame(measure));

  // every frame: the mark where the page is, the line filled up to it, the ticks near the pointer longer, the name of the stage (the one pointed
  // at; at the right edge, without a pointer, the one the page is at)
  function frame(dt) { if (!tops.length || (vert ? host.clientHeight : host.clientWidth) !== len || vert !== (host.dataset.at === 'right')) measure();
    const u = clamp(scrollY / last), p = u * len; if (Math.abs(p - shownAt) > 0.05) { shownAt = p; put(now, p); fill.style.transform = vert ? `scaleY(${u.toFixed(4)})` : `scaleX(${u.toFixed(4)})`; }
    const k0 = stageAt(u)[0]; if (k0 !== valueWas) { valueWas = k0; host.setAttribute('aria-valuenow', String(k0)); host.setAttribute('aria-valuetext', names[k0]); }
    const hp = hover < 0 ? -1e4 : hover * len, rate = still ? 1 : 1 - Math.exp(-dt * 16), wide = vert ? 26 : 30;
    const ease = (list, g, pos) => { for (let k = 0; k < list.length; k++) { const d = pos(k) * len - hp, want = hover < 0 ? 0 : Math.exp(-(d * d) / (2 * wide * wide)), v = g[k] + (want - g[k]) * rate; if (Math.abs(v - g[k]) > 0.002 || (want === 0 && g[k] !== 0 && v < 0.004)) { g[k] = v < 0.004 && want === 0 ? 0 : v; list[k].style.setProperty('--g', g[k].toFixed(3)); } } };
    ease(ticks, grow, at); if (vert) ease(minors, growM, atM);
    const pointed = hover >= 0 || held, show = pointed || vert, k = pointed ? stageAt(hover)[0] : k0; if (show) { if (k !== named) { named = k; nameEl.textContent = names[k]; }
      if (vert) { const tp = pointed ? at(k) * len : p, [dx] = bend(tp); nameEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${tp.toFixed(1)}px, 0) translate(-100%, -50%)`; } else { const tp = at(k) * len; nameEl.style.transform = `translate3d(${clamp(tp, 30, len - 30).toFixed(1)}px, 0, 0) translate(-50%, 0)`; }
      if (pointed) put(ghost, hp); }
    if (pointed !== host.classList.contains('on')) host.classList.toggle('on', pointed); if (show !== host.classList.contains('named')) host.classList.toggle('named', show); }
  return api;
}
