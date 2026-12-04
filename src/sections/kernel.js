// The kernel and what stands on it: three large cards in one row to push sideways (dots at the left, arrows at the
// right, as in the cards of the apps): seL4, Sentinel, Violet Shield. In each the handset seen through, near, with that
// layer's own parts lit; under it the name, what it is on a chip, and its sentence.
// The handset is the shared scanner's picture (xray.js): each card gives it a pose and says which parts are lit.
import './kernel.css';
import { SECURITY } from '../content.js';
import { xrayView } from '../xray.js';
import { $, $$, still } from '../kit.js';

const LS = SECURITY.layers, PI = Math.PI;
const pad = (d) => `<button type="button" class="paddle${d < 0 ? ' back' : ''}" aria-label="${d < 0 ? 'the card before' : 'the next card'}" data-d="${d}"></button>`;

export default {
  id: 'kernel',
  mount(el) {
    el.innerHTML = `<header class="sec-head rise"><h2>${SECURITY.head}</h2></header>
      <div class="kernel-row">${LS.map((l) => `<article class="media kernel-card"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-text"><div class="kernel-name"><h3>${l.name}</h3><span class="chip">${l.what}</span></div><p>${l.text}</p></div></article>`).join('')}</div>
      <div class="kernel-nav"><div class="kernel-dots" aria-hidden="true">${LS.map(() => '<i></i>').join('')}</div><div class="kernel-pads">${pad(-1)}${pad(1)}</div></div>`;
    const row = $('.kernel-row', el), cards = $$('.kernel-card', el), dots = $$('.kernel-dots i', el), pads = $$('.paddle', el);
    // each card's picture: the handset's upper half, near, turning a very little; that layer's parts lit
    $$('canvas', el).forEach((cv, i) => { const L = LS[i]; let v = null;
      v = xrayView(cv, { pose: (t) => { v.phone.sel = [L.id, L.id, 0, 1]; return { x: 0, y: -7.4, s: 1.9, rx: 0.02, ry: PI + (still ? 0.08 : 0.08 + 0.1 * Math.sin(t * 0.3 + i * 2)), scan: 1, xr: 1, pal: 0, face: 0 }; } });
      const real = v.ctx; v.ctx = { clearRect: (...a) => real.clearRect(...a), drawImage: (...a) => { real.drawImage(...a); v.phone.sel = null; } }; });
    // where the row stands: the dot of the card nearest its left edge is the long one; the arrows go one card on
    let on = -1;
    const mark = () => { const x = row.scrollLeft, w = cards[0].offsetWidth + 8, i = Math.max(0, Math.min(cards.length - 1, Math.round(x / w))), end = row.scrollWidth - row.clientWidth;
      if (i !== on) { on = i; dots.forEach((d, j) => d.classList.toggle('on', j === i)); } pads[0].disabled = x < 4; pads[1].disabled = x > end - 4; el.classList.toggle('kernel-fits', end < 4); };
    row.addEventListener('scroll', mark, { passive: true }); new ResizeObserver(mark).observe(row); mark();
    pads.forEach((b) => b.addEventListener('click', () => row.scrollBy({ left: +b.dataset.d * (cards[0].offsetWidth + 8), behavior: still ? 'auto' : 'smooth' })));
  },
};
