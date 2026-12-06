// A slide-through (round 82; it was a part of v2.js): large cards to push through, a headline and a sentence for the one that is on, a pill
// with a name for every card, a key to hold it. The owner on the first one: "only when you land on the thing, they activate … I want them
// as you scroll to become the focal point. And same for the small things (ask, build, store, missions): these should also be responsively
// sliding and not just actively switching". So everything follows the row's place with every step between: a card comes into focus as it
// nears the middle (--f on it: 0 away … 1 in the middle), and the pill's mark slides from name to name with it.
//   swipe(section, cards, { card(s, i): the card's inside as HTML · len(s): seconds a card stays · first(cards): once, when first seen ·
//                           draw(i, seconds): every frame for the card that is on · progress: the mark fills as the card's time goes ·
//                           linger: seconds at a card's end before the next · cap: a headline and sentence under the row (s.h, s.p) })
import { $, $$, clamp, lerp, still, frame } from './kit.js';

export function swipe(sec, SL, { card, len = () => 6, first = null, draw = null, progress = false, linger = 0.1, cap = true, ctl = true, auto = true, onPlace = null } = {}) {   // (ctl: the pill and the key · auto: the next card comes by itself · onPlace(f): told the row's place)
  sec.innerHTML = `<div class="v-row">${SL.map((s, i) => `<figure class="v-card" data-i="${i}">${card(s, i)}</figure>`).join('')}</div>
    ${cap ? '<div class="v-cap" aria-live="polite"><h3 class="v-h"></h3><p class="v-p"></p></div>' : ''}
    <div class="v-ctl"${ctl ? '' : ' hidden'}><div class="v-pill" role="group" aria-label="Choose a card"><i class="v-slide" aria-hidden="true"></i>${SL.map((s, i) => `<button type="button" data-i="${i}">${s.name}</button>`).join('')}</div><button type="button" class="v-pause" aria-pressed="false" aria-label="Hold the cards"><i></i><i></i></button></div>`;
  const row = $('.v-row', sec), cards = $$('.v-card', row), keys = $$('.v-pill button', sec), mark = $('.v-slide', sec), pause = $('.v-pause', sec), hEl = $('.v-h', sec), pEl = $('.v-p', sec);
  let cur = -1, clock = 0, hold = 0, paused = still || !auto, seen = false, byHand = 0, did = false, at = '';
  const show = (i, move = true) => { i = (i + SL.length) % SL.length; if (i === cur) return; cur = i; clock = 0; hold = 0; cards.forEach((c, k) => c.classList.toggle('on', k === i)); keys.forEach((b, k) => b.classList.toggle('on', k === i)); if (hEl) { hEl.textContent = SL[i].h; pEl.innerHTML = SL[i].p; }
    if (move && row.clientWidth) { byHand = performance.now() + 900; const c = cards[i]; row.scrollTo({ left: c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); } };
  // the row's place as a card's number with every step between; the cards and the pill's mark follow it
  const place = () => { const w = row.clientWidth, key = `${row.scrollLeft.toFixed(1)} ${w} ${keys[0].offsetWidth}`; if (!w || key === at) return; at = key;
    const m = row.scrollLeft + w / 2, c0 = cards[0].offsetLeft + cards[0].offsetWidth / 2, step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1, f = clamp((m - c0) / step, 0, SL.length - 1);
    cards.forEach((c, k) => c.style.setProperty('--f', (1 - Math.min(1, Math.abs(k - f))).toFixed(3)));
    const a = Math.floor(f), b = Math.min(SL.length - 1, a + 1), t = f - a; mark.style.transform = `translateX(${lerp(keys[a].offsetLeft, keys[b].offsetLeft, t).toFixed(1)}px)`; mark.style.width = `${lerp(keys[a].offsetWidth, keys[b].offsetWidth, t).toFixed(1)}px`;
    if (onPlace) onPlace(f); if (performance.now() > byHand) show(Math.round(f), false); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !did) { did = true; if (first) first(cards); } }, { threshold: 0.15 }).observe(row);
  show(0, false);
  keys.forEach((b, i) => b.addEventListener('click', () => show(i))); cards.forEach((c, i) => c.addEventListener('click', () => show(i)));
  pause.addEventListener('click', () => { paused = !paused; pause.setAttribute('aria-pressed', String(paused)); });
  frame((time, dt) => { if (!seen || cur < 0 || !row.clientWidth) return; place(); const L = len(SL[cur]);
    if (!paused) { clock += dt; if (clock >= L) { clock = L; hold += dt; if (hold > linger) { show(cur + 1); return; } } }
    if (progress) mark.style.setProperty('--p', (clock / L).toFixed(3)); if (draw) draw(cur, clock); });
  return { show };
}
