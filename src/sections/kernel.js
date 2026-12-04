// The kernel and what stands on it: seL4, Sentinel, Violet Shield. In each card the handset seen through, near, with
// that layer's own parts lit; beside or under it the name, what it is on a chip, and its sentence.
// Layouts:
//   a  one large card in the middle of the page, the next ones looking in from the sides; arrows and dots under it
//   b  the three side by side, in a narrower page (nothing to push)
//   c  as a, and after the three the four other places the kernel is used, as cards of the same row (the section
//      "where our kernel is used" under it is then not shown)
//   d  one narrow card, and under it a pill of the three names: the card changes
// The handset is the shared scanner's picture (xray.js): each card gives it a pose and says which parts are lit.
// The other machines are the line drawings of the uses section (ctx.views draws a named one into a canvas).
import './kernel.css';
import { SECURITY, USES } from '../content.js';
import { xrayView } from '../xray.js';
import { $, $$, still, liquid } from '../kit.js';

const LS = SECURITY.layers, PI = Math.PI, OTHER = USES.list.filter((u) => u.spec !== 'phone');
const pad = (d) => `<button type="button" class="paddle${d < 0 ? ' back' : ''}" aria-label="${d < 0 ? 'the card before' : 'the next card'}" data-d="${d}"></button>`;
const head = `<header class="sec-head keyed rise"><h2>${SECURITY.head}</h2><div class="layouts" data-layouts="kernel"></div></header>`;
const layer = (l, i) => `<article class="media kernel-card" data-layer="${i}"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-text"><div class="kernel-name"><h3>${l.name}</h3><span class="chip">${l.what}</span></div><p>${l.text}</p></div></article>`;
const use = (u) => `<article class="media kernel-card kernel-use" data-use="${u.spec}"><div class="kernel-pic"><canvas aria-hidden="true"></canvas></div><div class="kernel-text"><div class="kernel-name"><h3>${u.name}</h3><span class="chip">runs on seL4</span></div><p>${u.text}</p></div></article>`;
const nav = (n) => `<div class="kernel-nav"><div class="kernel-dots" aria-hidden="true">${Array.from({ length: n }, () => '<i></i>').join('')}</div><div class="kernel-pads">${pad(-1)}${pad(1)}</div></div>`;
const MARKUP = {
  a: () => `${head}<div class="kernel-row">${LS.map(layer).join('')}</div>${nav(LS.length)}`,
  b: () => `${head}<div class="kernel-three">${LS.map(layer).join('')}</div>`,
  c: () => `${head}<div class="kernel-row">${LS.map(layer).join('')}${OTHER.map(use).join('')}</div>${nav(LS.length + OTHER.length)}`,
  d: () => `${head}<div class="kernel-one">${layer(LS[0], 0)}</div><div class="kernel-tabs"><div class="kernel-pill">${LS.map((l) => `<button type="button" class="chip">${l.name}</button>`).join('')}</div></div>`,
};

export default {
  id: 'kernel',
  layouts: ['a', 'b', 'c', 'd'],
  mount(el, ctx) {
    let off = [];
    ctx.onLayout((v) => {
      for (const f of off) f(); off = []; if (!MARKUP[v]) v = 'a';
      el.innerHTML = MARKUP[v]();
      // the handset's upper half, near, turning a very little; one layer's parts lit (in d the layer is the chosen one)
      let chosen = 0;
      $$('.kernel-card[data-layer] canvas', el).forEach((cv) => { const i = +cv.closest('[data-layer]').dataset.layer; let view = null;
        view = xrayView(cv, { pose: (t) => { const L = LS[v === 'd' ? chosen : i]; view.phone.sel = [L.id, L.id, 0, 1]; return { x: 0, y: v === 'b' ? -7.4 : -6.6, s: v === 'b' ? 1.9 : 1.74, rx: 0.02, ry: PI + (still ? 0.08 : 0.08 + 0.1 * Math.sin(t * 0.3 + i * 2)), scan: 1, xr: 1, pal: 0, face: 0 }; } });
        const real = view.ctx; view.ctx = { clearRect: (...a) => real.clearRect(...a), drawImage: (...a) => { real.drawImage(...a); view.phone.sel = null; } }; off.push(() => view.remove()); });
      $$('.kernel-use canvas', el).forEach((cv) => { ctx.views.add(cv, cv.closest('[data-use]').dataset.use); off.push(() => ctx.views.remove(cv)); });
      const row = $('.kernel-row', el);
      if (row) {
        // the card in the middle of the view is the one that is read; the others are quieter. The arrows go one card on.
        const cards = $$('.kernel-card', row), dots = $$('.kernel-dots i', el), pads = $$('.paddle', el); let on = -1;
        const mid = () => { const m = row.scrollLeft + row.clientWidth / 2; let best = 0, d = 1e9; cards.forEach((c, i) => { const x = Math.abs(c.offsetLeft + c.offsetWidth / 2 - m); if (x < d) { d = x; best = i; } }); return best; };
        const mark = () => { const i = mid(); if (i !== on) { on = i; cards.forEach((c, j) => c.classList.toggle('on', j === i)); dots.forEach((d, j) => d.classList.toggle('on', j === i)); } pads[0].disabled = i === 0; pads[1].disabled = i === cards.length - 1; };
        const to = (i) => { const c = cards[Math.max(0, Math.min(cards.length - 1, i))]; row.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - row.clientWidth / 2, behavior: still ? 'auto' : 'smooth' }); };
        row.addEventListener('scroll', mark, { passive: true }); const ro = new ResizeObserver(mark); ro.observe(row); off.push(() => ro.disconnect()); mark();
        pads.forEach((b) => b.addEventListener('click', () => to(on + +b.dataset.d))); cards.forEach((c, i) => c.addEventListener('click', () => { if (i !== on) to(i); }));
      }
      if (v === 'd') {
        // the pill chooses the layer; the card's words go out and come back as the other layer's
        const card = $('.kernel-card', el), keys = $$('.kernel-pill button', el); let timer = 0;
        const pick = (i) => { if (i === chosen) return; chosen = i; card.classList.add('swap'); clearTimeout(timer); timer = setTimeout(() => { const L = LS[i]; $('h3', card).textContent = L.name; $('.chip', card).textContent = L.what; $('p', card).textContent = L.text; card.classList.remove('swap'); }, 180); };
        const set = liquid($('.kernel-pill', el), (i) => pick(i)); keys.forEach((b, i) => b.addEventListener('click', () => { pick(i); set(i); })); set(0);
      }
    });
  },
};
