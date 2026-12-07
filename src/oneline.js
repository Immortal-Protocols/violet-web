// The navigation line of /one/ (round 106): a fine line with a tick for every stage and a small square for where the page is.
// Pointing at it names the stage there and lets the ticks near the pointer grow; a press goes to that stage; a drag goes through the
// page with the pointer (scrubbing), and lets go on the nearest stage if it is close. It lies along the foot or the head of the window,
// or stands at its right edge (the setting "navline"); on a phone it lies along the foot.
// The page is moved here only by the reader's own hand on the line (a press, a drag, the arrow keys), never by itself.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function navLine(host, { names, sections, still = false }) {
  const N = names.length;
  host.innerHTML = `<i class="ln-track"></i><i class="ln-fill"></i>${names.map(() => '<i class="ln-t"></i>').join('')}<b class="ln-ghost"></b><b class="ln-now"></b><span class="ln-name"></span>`;
  host.setAttribute('role', 'slider'); host.tabIndex = 0; host.setAttribute('aria-label', 'Stages of the page'); host.setAttribute('aria-valuemin', '0'); host.setAttribute('aria-valuemax', String(N - 1));
  const fill = host.querySelector('.ln-fill'), ticks = [...host.querySelectorAll('.ln-t')], now = host.querySelector('.ln-now'), ghost = host.querySelector('.ln-ghost'), nameEl = host.querySelector('.ln-name');
  let tops = [], last = 1, len = 1, vert = false, hover = -1, over = false, held = false, moved = 0, downAt = 0, grow = ticks.map(() => 0), named = -1, shownAt = -1, valueWas = -1;
  const api = { scrubbing: false, frame, measure };

  // where the stages begin, as parts of the whole way (the stages are not equally long)
  function measure() { tops = sections.map((s) => s.getBoundingClientRect().top + scrollY); last = Math.max(1, tops[N - 1]); vert = host.dataset.at === 'right'; len = Math.max(1, vert ? host.clientHeight : host.clientWidth);
    ticks.forEach((t, k) => { const p = (tops[k] / last) * len; t.style.transform = vert ? `translate3d(0, ${p.toFixed(1)}px, 0)` : `translate3d(${p.toFixed(1)}px, 0, 0)`; }); shownAt = -1; }
  const partAt = (e) => { const r = host.getBoundingClientRect(); return clamp(vert ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width); };
  const stageAt = (u) => { let best = 0, d = 9; for (let k = 0; k < N; k++) { const dk = Math.abs(tops[k] / last - u); if (dk < d) { d = dk; best = k; } } return [best, d]; };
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

  // every frame: the square where the page is, the line filled up to it, the ticks near the pointer longer, the name of the stage pointed at
  function frame(dt) { if (!tops.length || (vert ? host.clientHeight : host.clientWidth) !== len) measure();
    const u = clamp(scrollY / last), p = u * len; if (Math.abs(p - shownAt) > 0.05) { shownAt = p; now.style.transform = vert ? `translate3d(0, ${p.toFixed(1)}px, 0)` : `translate3d(${p.toFixed(1)}px, 0, 0)`; fill.style.transform = vert ? `scaleY(${u.toFixed(4)})` : `scaleX(${u.toFixed(4)})`; }
    const k0 = stageAt(u)[0]; if (k0 !== valueWas) { valueWas = k0; host.setAttribute('aria-valuenow', String(k0)); host.setAttribute('aria-valuetext', names[k0]); }
    const hp = hover < 0 ? -1e4 : hover * len, rate = still ? 1 : 1 - Math.exp(-dt * 16);
    for (let k = 0; k < N; k++) { const d = (tops[k] / last) * len - hp, want = hover < 0 ? 0 : Math.exp(-(d * d) / (2 * 30 * 30)), g = grow[k] + (want - grow[k]) * rate; if (Math.abs(g - grow[k]) > 0.002 || (want === 0 && grow[k] !== 0 && g < 0.004)) { grow[k] = g < 0.004 && want === 0 ? 0 : g; ticks[k].style.setProperty('--g', grow[k].toFixed(3)); } }
    const show = hover >= 0 || held; if (show) { const [k] = stageAt(hover), tp = (tops[k] / last) * len; if (k !== named) { named = k; nameEl.textContent = names[k]; } nameEl.style.transform = vert ? `translate3d(0, ${tp.toFixed(1)}px, 0) translate(-100%, -50%)` : `translate3d(${clamp(tp, 30, len - 30).toFixed(1)}px, 0, 0) translate(-50%, 0)`; ghost.style.transform = vert ? `translate3d(0, ${hp.toFixed(1)}px, 0)` : `translate3d(${hp.toFixed(1)}px, 0, 0)`; }
    if (show !== host.classList.contains('on')) host.classList.toggle('on', show); }
  return api;
}
